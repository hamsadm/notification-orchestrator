package com.notification.dto;

import com.notification.model.Notification;
import jakarta.validation.constraints.NotNull;
import java.time.LocalDateTime;
import java.util.Map;
import com.fasterxml.jackson.databind.annotation.JsonDeserialize;
import com.notification.util.FlexibleLocalDateTimeDeserializer;

public class NotificationDTO {

    // ============ REQUEST DTOs ============

    public static class CreateNotificationRequest {
        private String recipient;

        @NotNull(message = "Channel is required")
        private Notification.NotificationChannel channel;

        private String subject;

        private String messageContent;

        private Long templateId;

        private Map<String, String> templateVariables;

        @JsonDeserialize(using = FlexibleLocalDateTimeDeserializer.class)
        private LocalDateTime scheduledAt;

        private int priority = 5;

        private int maxRetries = 3;

        // Getters and Setters
        public String getRecipient() { return recipient; }
        public void setRecipient(String recipient) { this.recipient = recipient; }

        public Notification.NotificationChannel getChannel() { return channel; }
        public void setChannel(Notification.NotificationChannel channel) { this.channel = channel; }

        public String getSubject() { return subject; }
        public void setSubject(String subject) { this.subject = subject; }

        public String getMessageContent() { return messageContent; }
        public void setMessageContent(String messageContent) { this.messageContent = messageContent; }

        public Long getTemplateId() { return templateId; }
        public void setTemplateId(Long templateId) { this.templateId = templateId; }

        public Map<String, String> getTemplateVariables() { return templateVariables; }
        public void setTemplateVariables(Map<String, String> templateVariables) { this.templateVariables = templateVariables; }

        public LocalDateTime getScheduledAt() { return scheduledAt; }
        public void setScheduledAt(LocalDateTime scheduledAt) { this.scheduledAt = scheduledAt; }

        public int getPriority() { return priority; }
        public void setPriority(int priority) { this.priority = priority; }

        public int getMaxRetries() { return maxRetries; }
        public void setMaxRetries(int maxRetries) { this.maxRetries = maxRetries; }
    }

    // ============ RESPONSE DTOs ============

    public static class NotificationResponse {
        private Long id;
        private String recipient;
        private Notification.NotificationChannel channel;
        private Notification.NotificationStatus status;
        private String subject;
        private String messageContent;
        private Long templateId;
        private LocalDateTime scheduledAt;
        private LocalDateTime sentAt;
        private LocalDateTime createdAt;
        private int retryCount;
        private int maxRetries;
        private String errorMessage;
        private int priority;

        // Getters and Setters
        public Long getId() { return id; }
        public void setId(Long id) { this.id = id; }

        public String getRecipient() { return recipient; }
        public void setRecipient(String recipient) { this.recipient = recipient; }

        public Notification.NotificationChannel getChannel() { return channel; }
        public void setChannel(Notification.NotificationChannel channel) { this.channel = channel; }

        public Notification.NotificationStatus getStatus() { return status; }
        public void setStatus(Notification.NotificationStatus status) { this.status = status; }

        public String getSubject() { return subject; }
        public void setSubject(String subject) { this.subject = subject; }

        public String getMessageContent() { return messageContent; }
        public void setMessageContent(String messageContent) { this.messageContent = messageContent; }

        public Long getTemplateId() { return templateId; }
        public void setTemplateId(Long templateId) { this.templateId = templateId; }

        public LocalDateTime getScheduledAt() { return scheduledAt; }
        public void setScheduledAt(LocalDateTime scheduledAt) { this.scheduledAt = scheduledAt; }

        public LocalDateTime getSentAt() { return sentAt; }
        public void setSentAt(LocalDateTime sentAt) { this.sentAt = sentAt; }

        public LocalDateTime getCreatedAt() { return createdAt; }
        public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }

        public int getRetryCount() { return retryCount; }
        public void setRetryCount(int retryCount) { this.retryCount = retryCount; }

        public int getMaxRetries() { return maxRetries; }
        public void setMaxRetries(int maxRetries) { this.maxRetries = maxRetries; }

        public String getErrorMessage() { return errorMessage; }
        public void setErrorMessage(String errorMessage) { this.errorMessage = errorMessage; }

        public int getPriority() { return priority; }
        public void setPriority(int priority) { this.priority = priority; }
    }

    public static class DashboardStats {
        private long totalNotifications;
        private long pendingCount;
        private long sentCount;
        private long failedCount;
        private long scheduledCount;
        private long retryingCount;
        private long emailCount;
        private long smsCount;
        private long slackCount;
        private long todayCount;
        private double successRate;

        // Getters and Setters
        public long getTotalNotifications() { return totalNotifications; }
        public void setTotalNotifications(long totalNotifications) { this.totalNotifications = totalNotifications; }

        public long getPendingCount() { return pendingCount; }
        public void setPendingCount(long pendingCount) { this.pendingCount = pendingCount; }

        public long getSentCount() { return sentCount; }
        public void setSentCount(long sentCount) { this.sentCount = sentCount; }

        public long getFailedCount() { return failedCount; }
        public void setFailedCount(long failedCount) { this.failedCount = failedCount; }

        public long getScheduledCount() { return scheduledCount; }
        public void setScheduledCount(long scheduledCount) { this.scheduledCount = scheduledCount; }

        public long getRetryingCount() { return retryingCount; }
        public void setRetryingCount(long retryingCount) { this.retryingCount = retryingCount; }

        public long getEmailCount() { return emailCount; }
        public void setEmailCount(long emailCount) { this.emailCount = emailCount; }

        public long getSmsCount() { return smsCount; }
        public void setSmsCount(long smsCount) { this.smsCount = smsCount; }

        public long getSlackCount() { return slackCount; }
        public void setSlackCount(long slackCount) { this.slackCount = slackCount; }

        public long getTodayCount() { return todayCount; }
        public void setTodayCount(long todayCount) { this.todayCount = todayCount; }

        public double getSuccessRate() { return successRate; }
        public void setSuccessRate(double successRate) { this.successRate = successRate; }
    }
}
