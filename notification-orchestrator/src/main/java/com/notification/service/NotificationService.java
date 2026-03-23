package com.notification.service;

import com.notification.dto.NotificationDTO;
import com.notification.model.Notification;
import com.notification.model.NotificationTemplate;
import com.notification.queue.NotificationQueue;
import com.notification.repository.DeliveryLogRepository;
import com.notification.repository.NotificationRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
public class NotificationService {

    private static final Logger logger = LoggerFactory.getLogger(NotificationService.class);

    private final NotificationRepository notificationRepository;
    private final DeliveryLogRepository deliveryLogRepository;
    private final NotificationQueue notificationQueue;
    private final TemplateService templateService;
    private final long pendingDelayMs;

    @Autowired
    public NotificationService(
            NotificationRepository notificationRepository,
            DeliveryLogRepository deliveryLogRepository,
            NotificationQueue notificationQueue,
            TemplateService templateService,
            @Value("${demo.pending-delay-ms:0}") long pendingDelayMs) {
        this.notificationRepository = notificationRepository;
        this.deliveryLogRepository = deliveryLogRepository;
        this.notificationQueue = notificationQueue;
        this.templateService = templateService;
        this.pendingDelayMs = pendingDelayMs;
    }

    public Notification createNotification(NotificationDTO.CreateNotificationRequest request) {
        if (request.getChannel() == null) {
            throw new IllegalArgumentException("Channel is required");
        }

        String resolvedSubject = "";
        String resolvedMessage = "";

        // Resolve template if provided
        if (request.getTemplateId() != null) {
            Optional<NotificationTemplate> templateOpt = templateService.getTemplate(request.getTemplateId());
            if (templateOpt.isEmpty()) {
                throw new RuntimeException("Template not found with id: " + request.getTemplateId());
            }
            NotificationTemplate template = templateOpt.get();
            String resolved = templateService.resolveTemplate(template, request.getTemplateVariables());
            resolvedMessage = resolved != null ? resolved : "";
            String subjectFromTemplate = templateService.resolveSubject(template, request.getTemplateVariables());
            resolvedSubject = subjectFromTemplate != null ? subjectFromTemplate : (request.getSubject() != null ? request.getSubject() : "");
        } else {
            resolvedMessage = request.getMessageContent() != null ? request.getMessageContent() : "";
            resolvedSubject = request.getSubject() != null ? request.getSubject() : "";
        }

        Notification notification = new Notification();
        notification.setRecipient(request.getRecipient());
        notification.setChannel(request.getChannel());
        notification.setMaxRetries(request.getMaxRetries());
        notification.setPriority(request.getPriority());
        if (request.getTemplateId() != null) {
            notification.setTemplateId(request.getTemplateId());
        }
        notification.setMessageContent(resolvedMessage);
        notification.setSubject(resolvedSubject);

        // Handle scheduling
        if (request.getScheduledAt() != null && request.getScheduledAt().isAfter(LocalDateTime.now())) {
            notification.setScheduledAt(request.getScheduledAt());
            notification.setStatus(Notification.NotificationStatus.SCHEDULED);
            logger.info("Notification scheduled for: {}", request.getScheduledAt());
        } else {
            notification.setStatus(pendingDelayMs > 0
                ? Notification.NotificationStatus.PENDING
                : Notification.NotificationStatus.QUEUED);
        }

        Notification saved = notificationRepository.save(notification);

        // Enqueue immediately if not scheduled
        if (saved.getStatus() == Notification.NotificationStatus.QUEUED) {
            notificationQueue.enqueue(saved);
            logger.info("Notification {} enqueued for immediate delivery", saved.getId());
        } else if (saved.getStatus() == Notification.NotificationStatus.PENDING) {
            logger.info("Notification {} set to PENDING for {} ms before queueing", saved.getId(), pendingDelayMs);
        }

        return saved;
    }


    public Optional<Notification> getNotification(Long id) {
        return notificationRepository.findById(id);
    }

    public List<Notification> getAllNotifications() {
        return notificationRepository.findTop20ByOrderByIdAsc();
    }

    public List<Notification> getNotificationsByStatus(Notification.NotificationStatus status) {
        return notificationRepository.findByStatus(status);
    }

    public List<Notification> getNotificationsByChannel(Notification.NotificationChannel channel) {
        return notificationRepository.findByChannel(channel);
    }

    public Notification cancelNotification(Long id) {
        Notification notification = notificationRepository.findById(id)
            .orElseThrow(() -> new RuntimeException("Notification not found: " + id));

        if (notification.getStatus() == Notification.NotificationStatus.SENT ||
            notification.getStatus() == Notification.NotificationStatus.PROCESSING) {
            throw new IllegalStateException("Cannot cancel a notification that is already processing or sent");
        }

        notification.setStatus(Notification.NotificationStatus.CANCELLED);
        notification.setNextRetryAt(null);
        notification.setErrorMessage(null);
        return notificationRepository.save(notification);
    }

    public Notification retryNotification(Long id) {
        Notification notification = notificationRepository.findById(id)
            .orElseThrow(() -> new RuntimeException("Notification not found: " + id));

        if (notification.getStatus() != Notification.NotificationStatus.FAILED) {
            throw new IllegalStateException("Only FAILED notifications can be manually retried");
        }

        notification.setStatus(Notification.NotificationStatus.QUEUED);
        notification.setRetryCount(0);
        notification.setErrorMessage(null);
        notification.setNextRetryAt(null);
        Notification saved = notificationRepository.save(notification);
        notificationQueue.enqueue(saved);

        logger.info("Notification {} manually re-queued for retry", id);
        return saved;
    }

    public NotificationDTO.DashboardStats getDashboardStats() {
        NotificationDTO.DashboardStats stats = new NotificationDTO.DashboardStats();

        stats.setTotalNotifications(notificationRepository.count());
        stats.setPendingCount(notificationRepository.countByStatus(Notification.NotificationStatus.PENDING)
            + notificationRepository.countByStatus(Notification.NotificationStatus.QUEUED));
        stats.setSentCount(notificationRepository.countByStatus(Notification.NotificationStatus.SENT));
        stats.setFailedCount(notificationRepository.countByStatus(Notification.NotificationStatus.FAILED));
        stats.setScheduledCount(notificationRepository.countByStatus(Notification.NotificationStatus.SCHEDULED));
        stats.setRetryingCount(notificationRepository.countByStatus(Notification.NotificationStatus.RETRYING));

        stats.setEmailCount(notificationRepository.countByChannel(Notification.NotificationChannel.EMAIL));
        stats.setSmsCount(notificationRepository.countByChannel(Notification.NotificationChannel.SMS));
        stats.setSlackCount(notificationRepository.countByChannel(Notification.NotificationChannel.SLACK));

        LocalDateTime startOfDay = LocalDateTime.now().with(LocalTime.MIDNIGHT);
        stats.setTodayCount(notificationRepository.countTodayNotifications(startOfDay));

        long total = stats.getTotalNotifications();
        if (total > 0) {
            stats.setSuccessRate(Math.round(((double) stats.getSentCount() / total) * 10000.0) / 100.0);
        }

        return stats;
    }

    public NotificationDTO.NotificationResponse toResponse(Notification notification) {
        NotificationDTO.NotificationResponse response = new NotificationDTO.NotificationResponse();
        response.setId(notification.getId());
        response.setRecipient(notification.getRecipient());
        response.setChannel(notification.getChannel());
        response.setStatus(notification.getStatus());
        response.setSubject(notification.getSubject());
        response.setMessageContent(notification.getMessageContent());
        response.setTemplateId(notification.getTemplateId());
        response.setScheduledAt(notification.getScheduledAt());
        response.setSentAt(notification.getSentAt());
        response.setCreatedAt(notification.getCreatedAt());
        response.setRetryCount(notification.getRetryCount());
        response.setMaxRetries(notification.getMaxRetries());
        response.setErrorMessage(notification.getErrorMessage());
        response.setPriority(notification.getPriority());
        return response;
    }

    public List<NotificationDTO.NotificationResponse> toResponseList(List<Notification> notifications) {
        return notifications.stream().map(this::toResponse).collect(Collectors.toList());
    }
}
