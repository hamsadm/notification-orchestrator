package com.notification.queue;

import com.notification.model.Notification;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;
import java.util.concurrent.BlockingQueue;
import java.util.concurrent.PriorityBlockingQueue;
import java.util.concurrent.atomic.AtomicInteger;

@Component
public class NotificationQueue {

    private static final Logger logger = LoggerFactory.getLogger(NotificationQueue.class);

    private final BlockingQueue<QueueItem> queue;
    private final AtomicInteger processedCount = new AtomicInteger(0);
    private final AtomicInteger failedCount = new AtomicInteger(0);

    public NotificationQueue() {
        this.queue = new PriorityBlockingQueue<>(100,
            (a, b) -> Integer.compare(b.getPriority(), a.getPriority()));
    }

    public void enqueue(Notification notification) {
        QueueItem item = new QueueItem(notification.getId(), notification.getPriority());
        queue.offer(item);
        logger.info("Notification {} enqueued. Queue size: {}", notification.getId(), queue.size());
    }

    public QueueItem dequeue() {
        return queue.poll();
    }

    public int size() {
        return queue.size();
    }

    public boolean isEmpty() {
        return queue.isEmpty();
    }

    public void incrementProcessed() {
        processedCount.incrementAndGet();
    }

    public void incrementFailed() {
        failedCount.incrementAndGet();
    }

    public int getProcessedCount() {
        return processedCount.get();
    }

    public int getFailedCount() {
        return failedCount.get();
    }

    public static class QueueItem {
        private final Long notificationId;
        private final int priority;
        private final long enqueuedAt;

        public QueueItem(Long notificationId, int priority) {
            this.notificationId = notificationId;
            this.priority = priority;
            this.enqueuedAt = System.currentTimeMillis();
        }

        public Long getNotificationId() { return notificationId; }
        public int getPriority() { return priority; }
        public long getEnqueuedAt() { return enqueuedAt; }
    }
}
