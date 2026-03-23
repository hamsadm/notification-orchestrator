package com.notification.controller;

import com.notification.dto.NotificationDTO;
import com.notification.model.DeliveryLog;
import com.notification.model.Notification;
import com.notification.model.RetryAttempt;
import com.notification.queue.NotificationQueue;
import com.notification.repository.DeliveryLogRepository;
import com.notification.repository.RetryAttemptRepository;
import com.notification.service.NotificationService;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/notifications")
@CrossOrigin(origins = "http://localhost:3000")
public class NotificationController {

    private final NotificationService notificationService;
    private final DeliveryLogRepository deliveryLogRepository;
    private final RetryAttemptRepository retryAttemptRepository;
    private final NotificationQueue notificationQueue;

    @Autowired
    public NotificationController(
            NotificationService notificationService,
            DeliveryLogRepository deliveryLogRepository,
            RetryAttemptRepository retryAttemptRepository,
            NotificationQueue notificationQueue) {
        this.notificationService = notificationService;
        this.deliveryLogRepository = deliveryLogRepository;
        this.retryAttemptRepository = retryAttemptRepository;
        this.notificationQueue = notificationQueue;
    }

    // POST /api/notifications - Create a new notification
    @PostMapping
    public ResponseEntity<?> createNotification(
            @Valid @RequestBody NotificationDTO.CreateNotificationRequest request) {
        try {
            Notification notification = notificationService.createNotification(request);
            return ResponseEntity.status(HttpStatus.CREATED)
                .body(notificationService.toResponse(notification));
        } catch (IllegalArgumentException e) {
            Map<String, String> error = new HashMap<>();
            error.put("message", e.getMessage());
            return ResponseEntity.badRequest().body(error);
        } catch (RuntimeException e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
        }
    }

    // GET /api/notifications - List all recent notifications
    @GetMapping
    public ResponseEntity<List<NotificationDTO.NotificationResponse>> getAllNotifications(
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String channel) {

        List<Notification> notifications;

        if (status != null && !status.isEmpty()) {
            try {
                Notification.NotificationStatus s = Notification.NotificationStatus.valueOf(status.toUpperCase());
                notifications = notificationService.getNotificationsByStatus(s);
            } catch (IllegalArgumentException e) {
                return ResponseEntity.badRequest().build();
            }
        } else if (channel != null && !channel.isEmpty()) {
            try {
                Notification.NotificationChannel c = Notification.NotificationChannel.valueOf(channel.toUpperCase());
                notifications = notificationService.getNotificationsByChannel(c);
            } catch (IllegalArgumentException e) {
                return ResponseEntity.badRequest().build();
            }
        } else {
            notifications = notificationService.getAllNotifications();
        }

        return ResponseEntity.ok(notificationService.toResponseList(notifications));
    }

    // GET /api/notifications/{id} - Get notification by ID
    @GetMapping("/{id}")
    public ResponseEntity<NotificationDTO.NotificationResponse> getNotification(@PathVariable Long id) {
        return notificationService.getNotification(id)
            .map(n -> ResponseEntity.ok(notificationService.toResponse(n)))
            .orElse(ResponseEntity.notFound().build());
    }

    // PUT /api/notifications/{id}/cancel - Cancel a notification
    @PutMapping("/{id}/cancel")
    public ResponseEntity<NotificationDTO.NotificationResponse> cancelNotification(@PathVariable Long id) {
        try {
            Notification notification = notificationService.cancelNotification(id);
            return ResponseEntity.ok(notificationService.toResponse(notification));
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().build();
        }
    }

    // POST /api/notifications/{id}/retry - Manual retry
    @PostMapping("/{id}/retry")
    public ResponseEntity<NotificationDTO.NotificationResponse> retryNotification(@PathVariable Long id) {
        try {
            Notification notification = notificationService.retryNotification(id);
            return ResponseEntity.ok(notificationService.toResponse(notification));
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().build();
        }
    }

    // GET /api/notifications/{id}/logs - Get delivery logs for a notification
    @GetMapping("/{id}/logs")
    public ResponseEntity<List<DeliveryLog>> getDeliveryLogs(@PathVariable Long id) {
        List<DeliveryLog> logs = deliveryLogRepository.findByNotificationIdOrderByAttemptedAtDesc(id);
        return ResponseEntity.ok(logs);
    }

    // GET /api/notifications/{id}/retries - Get retry attempts for a notification
    @GetMapping("/{id}/retries")
    public ResponseEntity<List<RetryAttempt>> getRetryAttempts(@PathVariable Long id) {
        List<RetryAttempt> attempts = retryAttemptRepository.findByNotificationIdOrderByAttemptNumberAsc(id);
        return ResponseEntity.ok(attempts);
    }

    // GET /api/notifications/dashboard/stats - Dashboard statistics
    @GetMapping("/dashboard/stats")
    public ResponseEntity<NotificationDTO.DashboardStats> getDashboardStats() {
        return ResponseEntity.ok(notificationService.getDashboardStats());
    }

    // GET /api/notifications/queue/status - Queue status
    @GetMapping("/queue/status")
    public ResponseEntity<Map<String, Object>> getQueueStatus() {
        Map<String, Object> status = new HashMap<>();
        status.put("queueSize", notificationQueue.size());
        status.put("processedCount", notificationQueue.getProcessedCount());
        status.put("failedCount", notificationQueue.getFailedCount());
        return ResponseEntity.ok(status);
    }

    // GET /api/notifications/logs/recent - Recent delivery logs
    @GetMapping("/logs/recent")
    public ResponseEntity<List<DeliveryLog>> getRecentLogs() {
        return ResponseEntity.ok(deliveryLogRepository.findTop50ByOrderByAttemptedAtDesc());
    }
}
