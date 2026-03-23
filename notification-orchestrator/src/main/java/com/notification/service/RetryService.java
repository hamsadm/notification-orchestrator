package com.notification.service;

import com.notification.model.Notification;
import com.notification.model.RetryAttempt;
import com.notification.queue.NotificationQueue;
import com.notification.repository.NotificationRepository;
import com.notification.repository.RetryAttemptRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import java.time.LocalDateTime;
import java.util.List;

@Service
public class RetryService {

    private static final Logger logger = LoggerFactory.getLogger(RetryService.class);

    @Value("${notification.retry.initial-delay-ms:5000}")
    private long initialDelayMs;

    @Value("${notification.retry.backoff-multiplier:2}")
    private int backoffMultiplier;

    private final NotificationRepository notificationRepository;
    private final RetryAttemptRepository retryAttemptRepository;
    private final NotificationQueue notificationQueue;

    @Autowired
    public RetryService(
            NotificationRepository notificationRepository,
            RetryAttemptRepository retryAttemptRepository,
            NotificationQueue notificationQueue) {
        this.notificationRepository = notificationRepository;
        this.retryAttemptRepository = retryAttemptRepository;
        this.notificationQueue = notificationQueue;
    }

    public void scheduleRetry(Notification notification, String failureReason) {
        int currentRetry = notification.getRetryCount();
        int maxRetries = notification.getMaxRetries();

        if (currentRetry >= maxRetries) {
            logger.warn("Notification {} exhausted all {} retries. Marking as FAILED.", notification.getId(), maxRetries);
            notification.setStatus(Notification.NotificationStatus.FAILED);
            notification.setErrorMessage("Failed after " + maxRetries + " retries. Last error: " + failureReason);
            notificationRepository.save(notification);
            return;
        }

        int nextAttempt = currentRetry + 1;
        long delayMs = calculateBackoffDelay(nextAttempt);
        LocalDateTime nextRetryAt = LocalDateTime.now().plusNanos(delayMs * 1_000_000L);

        notification.setRetryCount(nextAttempt);
        notification.setStatus(Notification.NotificationStatus.RETRYING);
        notification.setNextRetryAt(nextRetryAt);
        notification.setErrorMessage(failureReason);
        notificationRepository.save(notification);

        // Log retry attempt
        RetryAttempt retryAttempt = new RetryAttempt();
        retryAttempt.setNotificationId(notification.getId());
        retryAttempt.setAttemptNumber(nextAttempt);
        retryAttempt.setScheduledAt(nextRetryAt);
        retryAttempt.setStatus(RetryAttempt.RetryStatus.PENDING);
        retryAttempt.setFailureReason(failureReason);
        retryAttempt.setDelayMs(delayMs);
        retryAttemptRepository.save(retryAttempt);

        logger.info("Notification {} scheduled for retry #{} at {} (delay: {}ms)",
            notification.getId(), nextAttempt, nextRetryAt, delayMs);
    }

    @Scheduled(fixedDelay = 5000)
    public void processRetries() {
        List<Notification> dueRetries = notificationRepository.findDueRetryNotifications(LocalDateTime.now());

        for (Notification notification : dueRetries) {
            if (notification.getStatus() != Notification.NotificationStatus.RETRYING) {
                continue;
            }
            logger.info("Re-queuing notification {} for retry #{}", notification.getId(), notification.getRetryCount());
            notification.setStatus(Notification.NotificationStatus.QUEUED);
            notification.setNextRetryAt(null);
            notificationRepository.save(notification);
            notificationQueue.enqueue(notification);

            // Update retry attempt status
            List<RetryAttempt> attempts = retryAttemptRepository.findByNotificationIdOrderByAttemptNumberAsc(notification.getId());
            attempts.stream()
                .filter(a -> a.getStatus() == RetryAttempt.RetryStatus.PENDING)
                .findFirst()
                .ifPresent(a -> {
                    a.setStatus(RetryAttempt.RetryStatus.EXECUTED);
                    a.setExecutedAt(LocalDateTime.now());
                    retryAttemptRepository.save(a);
                });
        }
    }

    private long calculateBackoffDelay(int attemptNumber) {
        // Exponential backoff: initialDelay * (backoffMultiplier ^ (attemptNumber - 1))
        long delay = initialDelayMs;
        for (int i = 1; i < attemptNumber; i++) {
            delay *= backoffMultiplier;
        }
        return Math.min(delay, 300_000L); // Cap at 5 minutes
    }
}
