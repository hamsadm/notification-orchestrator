package com.notification.util;

import com.fasterxml.jackson.core.JsonParser;
import com.fasterxml.jackson.databind.DeserializationContext;
import com.fasterxml.jackson.databind.JsonDeserializer;
import java.io.IOException;
import java.time.LocalDateTime;
import java.time.OffsetDateTime;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeParseException;
import java.util.Locale;

public class FlexibleLocalDateTimeDeserializer extends JsonDeserializer<LocalDateTime> {
    @Override
    public LocalDateTime deserialize(JsonParser p, DeserializationContext ctxt) throws IOException {
        String value = p.getText();
        if (value == null || value.trim().isEmpty()) return null;
        value = value.trim();

        if (value.endsWith("Z") || value.matches(".*[+-]\\d{2}:\\d{2}$")) {
            try { return OffsetDateTime.parse(value).toLocalDateTime(); }
            catch (DateTimeParseException ignore) {}
        }

        DateTimeFormatter[] patterns = new DateTimeFormatter[] {
            DateTimeFormatter.ISO_LOCAL_DATE_TIME,             // 2026-03-20T15:10
            DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm"),
            DateTimeFormatter.ofPattern("dd-MM-yyyy HH:mm"),
            DateTimeFormatter.ofPattern("dd-MM-yyyy hh:mm a", Locale.ENGLISH) // 20-03-2026 03:10 PM
        };

        for (DateTimeFormatter f : patterns) {
            try { return LocalDateTime.parse(value, f); }
            catch (DateTimeParseException ignore) {}
        }

        throw ctxt.weirdStringException(value, LocalDateTime.class, "Invalid datetime format");
    }
}
