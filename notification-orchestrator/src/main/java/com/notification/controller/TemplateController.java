package com.notification.controller;

import com.notification.dto.TemplateDTO;
import com.notification.model.NotificationTemplate;
import com.notification.service.TemplateService;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/templates")
@CrossOrigin(origins = "http://localhost:3000")
public class TemplateController {

    private final TemplateService templateService;

    @Autowired
    public TemplateController(TemplateService templateService) {
        this.templateService = templateService;
    }

    // POST /api/templates - Create template
    @PostMapping
    public ResponseEntity<TemplateDTO.TemplateResponse> createTemplate(
            @Valid @RequestBody TemplateDTO.CreateTemplateRequest request) {
        try {
            NotificationTemplate template = templateService.createTemplate(request);
            return ResponseEntity.status(HttpStatus.CREATED).body(templateService.toResponse(template));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().build();
        }
    }

    // GET /api/templates - List all templates
    @GetMapping
    public ResponseEntity<List<TemplateDTO.TemplateResponse>> getAllTemplates(
            @RequestParam(required = false, defaultValue = "false") boolean activeOnly) {
        List<NotificationTemplate> templates = activeOnly
            ? templateService.getActiveTemplates()
            : templateService.getAllTemplates();
        return ResponseEntity.ok(templateService.toResponseList(templates));
    }

    // GET /api/templates/{id} - Get template by ID
    @GetMapping("/{id}")
    public ResponseEntity<TemplateDTO.TemplateResponse> getTemplate(@PathVariable Long id) {
        return templateService.getTemplate(id)
            .map(t -> ResponseEntity.ok(templateService.toResponse(t)))
            .orElse(ResponseEntity.notFound().build());
    }

    // PUT /api/templates/{id} - Update template
    @PutMapping("/{id}")
    public ResponseEntity<TemplateDTO.TemplateResponse> updateTemplate(
            @PathVariable Long id,
            @Valid @RequestBody TemplateDTO.CreateTemplateRequest request) {
        try {
            NotificationTemplate template = templateService.updateTemplate(id, request);
            return ResponseEntity.ok(templateService.toResponse(template));
        } catch (RuntimeException e) {
            return ResponseEntity.notFound().build();
        }
    }

    // DELETE /api/templates/{id} - Delete template
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteTemplate(@PathVariable Long id) {
        try {
            templateService.deleteTemplate(id);
            return ResponseEntity.noContent().build();
        } catch (Exception e) {
            return ResponseEntity.notFound().build();
        }
    }

    // POST /api/templates/preview - Preview rendered template
    @PostMapping("/preview")
    public ResponseEntity<Map<String, String>> previewTemplate(
            @RequestBody TemplateDTO.PreviewRequest request) {
        return templateService.getTemplate(request.getTemplateId())
            .map(template -> {
                Map<String, String> result = new HashMap<>();
                result.put("subject", templateService.resolveSubject(template, request.getVariables()));
                result.put("body", templateService.resolveTemplate(template, request.getVariables()));
                return ResponseEntity.ok(result);
            })
            .orElse(ResponseEntity.notFound().build());
    }
}
