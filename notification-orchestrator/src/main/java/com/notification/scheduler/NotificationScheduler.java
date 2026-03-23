package com.notification.scheduler;

import com.notification.model.Notification;
import com.notification.queue.NotificationQueue;
import com.notification.repository.NotificationRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import java.time.LocalDateTime;
import java.util.List;

@Component
public class NotificationScheduler {

    private static final Logger logger = LoggerFactory.getLogger(NotificationScheduler.class);

    private final NotificationRepository notificationRepository;
    private final NotificationQueue notificationQueue;
    private final long pendingDelayMs;

    @Autowired
    public NotificationScheduler(
            NotificationRepository notificationRepository,
            NotificationQueue notificationQueue,
            @Value("${demo.pending-delay-ms:0}") long pendingDelayMs) {
        this.notificationRepository = notificationRepository;
        this.notificationQueue = notificationQueue;
        this.pendingDelayMs = pendingDelayMs;
    }

    @Scheduled(fixedDelay = 10000)
    public void triggerScheduledNotifications() {
        List<Notification> due = notificationRepository.findDueScheduledNotifications(LocalDateTime.now());

        if (!due.isEmpty()) {
            logger.info("Found {} scheduled notification(s) due for delivery", due.size());
        }

        for (Notification notification : due) {
            if (notification.getStatus() != Notification.NotificationStatus.SCHEDULED) {
                continue;
            }
            logger.info("Triggering scheduled notification {} (was due: {})",
                notification.getId(), notification.getScheduledAt());

            notification.setStatus(Notification.NotificationStatus.QUEUED);
            notificationRepository.save(notification);
            notificationQueue.enqueue(notification);
        }

        if (pendingDelayMs > 0) {
            LocalDateTime cutoff = LocalDateTime.now().minusNanos(pendingDelayMs * 1_000_000L);
            List<Notification> pending = notificationRepository.findPendingBefore(cutoff);
            for (Notification notification : pending) {
                if (notification.getStatus() != Notification.NotificationStatus.PENDING) {
                    continue;
                }
                notification.setStatus(Notification.NotificationStatus.QUEUED);
                notificationRepository.save(notification);
                notificationQueue.enqueue(notification);
                logger.info("Moved PENDING notification {} to QUEUED after {} ms", notification.getId(), pendingDelayMs);
            }
        }
    }
}
