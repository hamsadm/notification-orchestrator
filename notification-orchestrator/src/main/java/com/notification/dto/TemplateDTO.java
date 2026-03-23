package com.notification.dto;

import com.notification.model.Notification;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public class TemplateDTO {

    public static class CreateTemplateRequest {
        @NotBlank(message = "Template name is required")
        private String name;

        private String description;

        @NotNull(message = "Channel is required")
        private Notification.NotificationChannel channel;

        private String subject;

        @NotBlank(message = "Template body is required")
        private String body;

        private String placeholderKeys;

        private boolean active = true;

        // Getters and Setters
        public String getName() { return name; }
        public void setName(String name) { this.name = name; }

        public String getDescription() { return description; }
        public void setDescription(String description) { this.description = description; }

        public Notification.NotificationChannel getChannel() { return channel; }
        public void setChannel(Notification.NotificationChannel channel) { this.channel = channel; }

        public String getSubject() { return subject; }
        public void setSubject(String subject) { this.subject = subject; }

        public String getBody() { return body; }
        public void setBody(String body) { this.body = body; }

        public String getPlaceholderKeys() { return placeholderKeys; }
        public void setPlaceholderKeys(String placeholderKeys) { this.placeholderKeys = placeholderKeys; }

        public boolean isActive() { return active; }
        public void setActive(boolean active) { this.active = active; }
    }

    public static class TemplateResponse {
        private Long id;
        private String name;
        private String description;
        private Notification.NotificationChannel channel;
        private String subject;
        private String body;
        private String placeholderKeys;
        private boolean active;
        private String createdAt;
        private String updatedAt;

        // Getters and Setters
        public Long getId() { return id; }
        public void setId(Long id) { this.id = id; }

        public String getName() { return name; }
        public void setName(String name) { this.name = name; }

        public String getDescription() { return description; }
        public void setDescription(String description) { this.description = description; }

        public Notification.NotificationChannel getChannel() { return channel; }
        public void setChannel(Notification.NotificationChannel channel) { this.channel = channel; }

        public String getSubject() { return subject; }
        public void setSubject(String subject) { this.subject = subject; }

        public String getBody() { return body; }
        public void setBody(String body) { this.body = body; }

        public String getPlaceholderKeys() { return placeholderKeys; }
        public void setPlaceholderKeys(String placeholderKeys) { this.placeholderKeys = placeholderKeys; }

        public boolean isActive() { return active; }
        public void setActive(boolean active) { this.active = active; }

        public String getCreatedAt() { return createdAt; }
        public void setCreatedAt(String createdAt) { this.createdAt = createdAt; }

        public String getUpdatedAt() { return updatedAt; }
        public void setUpdatedAt(String updatedAt) { this.updatedAt = updatedAt; }
    }

    public static class PreviewRequest {
        private Long templateId;
        private java.util.Map<String, String> variables;

        public Long getTemplateId() { return templateId; }
        public void setTemplateId(Long templateId) { this.templateId = templateId; }

        public java.util.Map<String, String> getVariables() { return variables; }
        public void setVariables(java.util.Map<String, String> variables) { this.variables = variables; }
    }
}
