package com.notification.queue;

import com.notification.model.Notification;
import com.notification.model.DeliveryLog;
import com.notification.repository.NotificationRepository;
import com.notification.repository.DeliveryLogRepository;
import com.notification.service.ChannelDispatcherService;
import com.notification.service.DispatchOutcome;
import com.notification.service.RetryService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import java.time.LocalDateTime;
import java.util.Optional;

@Component
public class NotificationQueueProcessor {

    private static final Logger logger = LoggerFactory.getLogger(NotificationQueueProcessor.class);

    private final NotificationQueue notificationQueue;
    private final NotificationRepository notificationRepository;
    private final DeliveryLogRepository deliveryLogRepository;
    private final ChannelDispatcherService channelDispatcherService;
    private final RetryService retryService;
    private final long processingDelayMs;
    private final long queuedDelayMs;

    @Autowired
    public NotificationQueueProcessor(
            NotificationQueue notificationQueue,
            NotificationRepository notificationRepository,
            DeliveryLogRepository deliveryLogRepository,
            ChannelDispatcherService channelDispatcherService,
            RetryService retryService,
            @Value("${demo.processing-delay-ms:0}") long processingDelayMs,
            @Value("${demo.queued-delay-ms:0}") long queuedDelayMs) {
        this.notificationQueue = notificationQueue;
        this.notificationRepository = notificationRepository;
        this.deliveryLogRepository = deliveryLogRepository;
        this.channelDispatcherService = channelDispatcherService;
        this.retryService = retryService;
        this.processingDelayMs = processingDelayMs;
        this.queuedDelayMs = queuedDelayMs;
    }

    @Scheduled(fixedDelayString = "${notification.queue.poll-interval-ms:3000}")
    public void processQueue() {
        int batchSize = 10;
        int processed = 0;

        while (!notificationQueue.isEmpty() && processed < batchSize) {
            NotificationQueue.QueueItem item = notificationQueue.dequeue();
            if (item == null) break;

            processNotification(item.getNotificationId());
            processed++;
        }

        if (processed > 0) {
            logger.debug("Processed {} notifications from queue", processed);
        }
    }

    private void processNotification(Long notificationId) {
        Optional<Notification> optionalNotification = notificationRepository.findById(notificationId);
        if (optionalNotification.isEmpty()) {
            logger.warn("Notification {} not found in database", notificationId);
            return;
        }

        Notification notification = optionalNotification.get();

        if (notification.getStatus() == Notification.NotificationStatus.SENT ||
            notification.getStatus() == Notification.NotificationStatus.CANCELLED ||
            notification.getStatus() == Notification.NotificationStatus.FAILED ||
            notification.getStatus() == Notification.NotificationStatus.SCHEDULED) {
            logger.info("Notification {} already in terminal state: {}", notificationId, notification.getStatus());
            return;
        }

        if (notification.getStatus() != Notification.NotificationStatus.QUEUED) {
            notification.setStatus(Notification.NotificationStatus.QUEUED);
            notificationRepository.save(notification);
        }

        if (queuedDelayMs > 0) {
            try {
                Thread.sleep(queuedDelayMs);
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
            }
        }

        notification.setStatus(Notification.NotificationStatus.PROCESSING);
        notificationRepository.save(notification);
        if (processingDelayMs > 0) {
            try {
                Thread.sleep(processingDelayMs);
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
            }
        }

        long startTime = System.currentTimeMillis();
        DispatchOutcome outcome = DispatchOutcome.failure("Delivery failed");
        String responseMessage = "";

        try {
            outcome = channelDispatcherService.dispatch(notification);
            responseMessage = outcome.message();
        } catch (Exception e) {
            responseMessage = "Exception: " + e.getMessage();
            logger.error("Error dispatching notification {}: {}", notificationId, e.getMessage());
        }

        long duration = System.currentTimeMillis() - startTime;

        // Log delivery attempt
        DeliveryLog log = new DeliveryLog();
        log.setNotificationId(notificationId);
        log.setAttemptNumber(notification.getRetryCount() + 1);
        log.setStatus(outcome.success() ? DeliveryLog.DeliveryStatus.SUCCESS : DeliveryLog.DeliveryStatus.FAILED);
        log.setResponseMessage(responseMessage);
        log.setChannel(notification.getChannel());
        log.setRecipient(notification.getRecipient());
        log.setDurationMs(duration);
        deliveryLogRepository.save(log);

        if (outcome.success()) {
            notification.setStatus(Notification.NotificationStatus.SENT);
            notification.setSentAt(LocalDateTime.now());
            notification.setErrorMessage(null);
            notification.setNextRetryAt(null);
            notificationRepository.save(notification);
            notificationQueue.incrementProcessed();
            logger.info("Notification {} delivered successfully via {}", notificationId, notification.getChannel());
        } else {
            notificationQueue.incrementFailed();
            retryService.scheduleRetry(notification, responseMessage);
        }
    }
}
