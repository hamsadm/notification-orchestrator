package com.notification.service;

public record DispatchOutcome(boolean success, String message) {
    public static DispatchOutcome success(String message) {
        return new DispatchOutcome(true, message);
    }

    public static DispatchOutcome failure(String message) {
        return new DispatchOutcome(false, message);
    }
}
