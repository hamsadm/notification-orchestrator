package com.notification.service;

import com.notification.dto.TemplateDTO;
import com.notification.model.NotificationTemplate;
import com.notification.repository.NotificationTemplateRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
public class TemplateService {

    private final NotificationTemplateRepository templateRepository;

    @Autowired
    public TemplateService(NotificationTemplateRepository templateRepository) {
        this.templateRepository = templateRepository;
    }

    public NotificationTemplate createTemplate(TemplateDTO.CreateTemplateRequest request) {
        if (templateRepository.existsByName(request.getName())) {
            throw new IllegalArgumentException("Template with name '" + request.getName() + "' already exists");
        }

        NotificationTemplate template = new NotificationTemplate();
        template.setName(request.getName());
        template.setDescription(request.getDescription());
        template.setChannel(request.getChannel());
        template.setSubject(request.getSubject());
        template.setBody(request.getBody());
        template.setPlaceholderKeys(request.getPlaceholderKeys());
        template.setActive(request.isActive());

        return templateRepository.save(template);
    }

    public NotificationTemplate updateTemplate(Long id, TemplateDTO.CreateTemplateRequest request) {
        NotificationTemplate template = templateRepository.findById(id)
            .orElseThrow(() -> new RuntimeException("Template not found with id: " + id));

        template.setName(request.getName());
        template.setDescription(request.getDescription());
        template.setChannel(request.getChannel());
        template.setSubject(request.getSubject());
        template.setBody(request.getBody());
        template.setPlaceholderKeys(request.getPlaceholderKeys());
        template.setActive(request.isActive());

        return templateRepository.save(template);
    }

    public Optional<NotificationTemplate> getTemplate(Long id) {
        return templateRepository.findById(id);
    }

    public List<NotificationTemplate> getAllTemplates() {
        return templateRepository.findAll();
    }

    public List<NotificationTemplate> getActiveTemplates() {
        return templateRepository.findByActiveTrue();
    }

    public void deleteTemplate(Long id) {
        templateRepository.deleteById(id);
    }

    public String resolveTemplate(NotificationTemplate template, Map<String, String> variables) {
        String body = template.getBody();
        if (variables != null && !variables.isEmpty()) {
            for (Map.Entry<String, String> entry : variables.entrySet()) {
                body = body.replace("{{" + entry.getKey() + "}}", entry.getValue());
                body = body.replace("{" + entry.getKey() + "}", entry.getValue());
            }
        }
        return body;
    }

    public String resolveSubject(NotificationTemplate template, Map<String, String> variables) {
        if (template.getSubject() == null) return null;
        String subject = template.getSubject();
        if (variables != null && !variables.isEmpty()) {
            for (Map.Entry<String, String> entry : variables.entrySet()) {
                subject = subject.replace("{{" + entry.getKey() + "}}", entry.getValue());
                subject = subject.replace("{" + entry.getKey() + "}", entry.getValue());
            }
        }
        return subject;
    }

    public TemplateDTO.TemplateResponse toResponse(NotificationTemplate template) {
        TemplateDTO.TemplateResponse response = new TemplateDTO.TemplateResponse();
        response.setId(template.getId());
        response.setName(template.getName());
        response.setDescription(template.getDescription());
        response.setChannel(template.getChannel());
        response.setSubject(template.getSubject());
        response.setBody(template.getBody());
        response.setPlaceholderKeys(template.getPlaceholderKeys());
        response.setActive(template.isActive());
        response.setCreatedAt(template.getCreatedAt() != null ? template.getCreatedAt().toString() : null);
        response.setUpdatedAt(template.getUpdatedAt() != null ? template.getUpdatedAt().toString() : null);
        return response;
    }

    public List<TemplateDTO.TemplateResponse> toResponseList(List<NotificationTemplate> templates) {
        return templates.stream().map(this::toResponse).collect(Collectors.toList());
    }
}
