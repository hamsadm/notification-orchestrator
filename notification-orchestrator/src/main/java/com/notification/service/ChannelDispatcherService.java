package com.notification.service;

import com.notification.model.Notification;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.MailException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.util.StringUtils;
import org.springframework.web.client.HttpStatusCodeException;
import org.springframework.web.client.RestTemplate;
import java.util.Map;
import java.util.Random;

@Service
public class ChannelDispatcherService {

    private static final Logger logger = LoggerFactory.getLogger(ChannelDispatcherService.class);
    private final Random random = new Random();
    private final boolean forceFail;
    private final DispatcherMode dispatcherMode;
    private final JavaMailSender mailSender;
    private final RestTemplate restTemplate = new RestTemplate();

    @Value("${notification.email.from:}")
    private String emailFrom;
    @Value("${spring.mail.username:}")
    private String emailUsername;
    @Value("${notification.sms.twilio.account-sid:}")
    private String twilioAccountSid;
    @Value("${notification.sms.twilio.auth-token:}")
    private String twilioAuthToken;
    @Value("${notification.sms.twilio.from:}")
    private String twilioFrom;
    @Value("${notification.slack.webhook-url:}")
    private String slackWebhookUrl;

    public ChannelDispatcherService(
            JavaMailSender mailSender,
            @Value("${demo.force-fail:false}") boolean forceFail,
            @Value("${notification.dispatcher.mode:SIMULATED}") String dispatcherMode) {
        this.mailSender = mailSender;
        this.forceFail = forceFail;
        this.dispatcherMode = DispatcherMode.from(dispatcherMode);
    }

    public DispatchOutcome dispatch(Notification notification) {
        if (forceFail) {
            logger.warn("[DEMO] Force-fail enabled. Failing notification {} on {}", notification.getId(), notification.getChannel());
            return DispatchOutcome.failure("Force-fail enabled");
        }
        if (!isValidRecipient(notification)) {
            logger.warn("[{}] Invalid recipient format: {}", notification.getChannel(), notification.getRecipient());
            return DispatchOutcome.failure("Invalid recipient format");
        }
        if (!isValidContent(notification)) {
            logger.warn("[{}] Invalid message content for notification {}", notification.getChannel(), notification.getId());
            return DispatchOutcome.failure("Invalid message content");
        }
        return switch (notification.getChannel()) {
            case EMAIL -> sendEmail(notification);
            case SMS -> sendSms(notification);
            case SLACK -> sendSlack(notification);
        };
    }

    private DispatchOutcome sendEmail(Notification notification) {
        logger.info("[EMAIL] Sending to: {} | Subject: {} | Body: {}",
            notification.getRecipient(),
            notification.getSubject(),
            truncate(notification.getMessageContent(), 80));

        if (dispatcherMode == DispatcherMode.SIMULATED) {
            simulateDelay(200, 600);
            logger.info("[EMAIL] ✓ Delivered successfully to {}", notification.getRecipient());
            return DispatchOutcome.success("Delivered successfully via EMAIL");
        }

        String fromAddress = StringUtils.hasText(emailFrom) ? emailFrom : emailUsername;
        if (!StringUtils.hasText(fromAddress)) {
            return DispatchOutcome.failure("Missing email 'from' address (set notification.email.from or spring.mail.username)");
        }

        SimpleMailMessage message = new SimpleMailMessage();
        message.setTo(notification.getRecipient());
        message.setFrom(fromAddress);
        message.setSubject(notification.getSubject() != null ? notification.getSubject() : "(no subject)");
        message.setText(notification.getMessageContent());

        try {
            mailSender.send(message);
            logger.info("[EMAIL] ✓ Delivered successfully to {}", notification.getRecipient());
            return DispatchOutcome.success("Delivered successfully via EMAIL");
        } catch (MailException ex) {
            logger.warn("[EMAIL] ✗ Failed to deliver to {}: {}", notification.getRecipient(), ex.getMessage());
            return DispatchOutcome.failure("Email send failed: " + ex.getMessage());
        }
    }

    private DispatchOutcome sendSms(Notification notification) {
        logger.info("[SMS] Sending to: {} | Message: {}",
            notification.getRecipient(),
            truncate(notification.getMessageContent(), 80));

        if (dispatcherMode == DispatcherMode.SIMULATED) {
            simulateDelay(100, 400);
            logger.info("[SMS] ✓ Delivered successfully to {}", notification.getRecipient());
            return DispatchOutcome.success("Delivered successfully via SMS");
        }

        if (!StringUtils.hasText(twilioAccountSid) || !StringUtils.hasText(twilioAuthToken) || !StringUtils.hasText(twilioFrom)) {
            return DispatchOutcome.failure("Missing Twilio credentials (account-sid/auth-token/from)");
        }

        String url = "https://api.twilio.com/2010-04-01/Accounts/" + twilioAccountSid + "/Messages.json";
        MultiValueMap<String, String> body = new LinkedMultiValueMap<>();
        body.add("To", notification.getRecipient());
        body.add("From", twilioFrom);
        body.add("Body", notification.getMessageContent());

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_FORM_URLENCODED);
        headers.setBasicAuth(twilioAccountSid, twilioAuthToken);

        try {
            ResponseEntity<String> response = restTemplate.postForEntity(url, new HttpEntity<>(body, headers), String.class);
            if (response.getStatusCode().is2xxSuccessful()) {
                logger.info("[SMS] ✓ Delivered successfully to {}", notification.getRecipient());
                return DispatchOutcome.success("Delivered successfully via SMS");
            }
            logger.warn("[SMS] ✗ Failed to deliver to {}: {}", notification.getRecipient(), response.getBody());
            return DispatchOutcome.failure("SMS send failed: HTTP " + response.getStatusCode().value());
        } catch (HttpStatusCodeException ex) {
            logger.warn("[SMS] ✗ Failed to deliver to {}: {}", notification.getRecipient(), ex.getResponseBodyAsString());
            return DispatchOutcome.failure("SMS send failed: HTTP " + ex.getStatusCode().value());
        }
    }

    private DispatchOutcome sendSlack(Notification notification) {
        logger.info("[SLACK] Posting to channel: {} | Message: {}",
            notification.getRecipient(),
            truncate(notification.getMessageContent(), 80));

        if (dispatcherMode == DispatcherMode.SIMULATED) {
            simulateDelay(150, 500);
            logger.info("[SLACK] ✓ Posted successfully to {}", notification.getRecipient());
            return DispatchOutcome.success("Delivered successfully via SLACK");
        }

        if (!StringUtils.hasText(slackWebhookUrl)) {
            return DispatchOutcome.failure("Missing Slack webhook URL");
        }

        Map<String, String> payload = Map.of("text", notification.getMessageContent());
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);

        try {
            ResponseEntity<String> response = restTemplate.postForEntity(slackWebhookUrl, new HttpEntity<>(payload, headers), String.class);
            if (response.getStatusCode().is2xxSuccessful()) {
                logger.info("[SLACK] ✓ Posted successfully to {}", notification.getRecipient());
                return DispatchOutcome.success("Delivered successfully via SLACK");
            }
            logger.warn("[SLACK] ✗ Failed to post to {}: {}", notification.getRecipient(), response.getBody());
            return DispatchOutcome.failure("Slack send failed: HTTP " + response.getStatusCode().value());
        } catch (HttpStatusCodeException ex) {
            logger.warn("[SLACK] ✗ Failed to post to {}: {}", notification.getRecipient(), ex.getResponseBodyAsString());
            return DispatchOutcome.failure("Slack send failed: HTTP " + ex.getStatusCode().value());
        }
    }

    private void simulateDelay(int minMs, int maxMs) {
        try {
            Thread.sleep(minMs + random.nextInt(maxMs - minMs));
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        }
    }

    private String truncate(String text, int maxLength) {
        if (text == null) return "";
        return text.length() > maxLength ? text.substring(0, maxLength) + "..." : text;
    }

    private boolean isValidRecipient(Notification notification) {
        String recipient = notification.getRecipient() == null ? "" : notification.getRecipient().trim();
        if (recipient.isEmpty()) return false;
        return switch (notification.getChannel()) {
            case EMAIL -> recipient.matches("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$");
            case SMS -> recipient.matches("^\\+[1-9]\\d{7,14}$");
            case SLACK -> recipient.matches("^[@#][^@\\s#].+");
        };
    }

    private boolean isValidContent(Notification notification) {
        String message = notification.getMessageContent() == null ? "" : notification.getMessageContent().trim();
        if (message.isEmpty()) return false;
        if (notification.getChannel() == Notification.NotificationChannel.EMAIL) {
            String subject = notification.getSubject() == null ? "" : notification.getSubject().trim();
            return !subject.isEmpty();
        }
        return true;
    }

    private enum DispatcherMode {
        REAL, SIMULATED;

        static DispatcherMode from(String raw) {
            if (!StringUtils.hasText(raw)) return SIMULATED;
            try {
                return DispatcherMode.valueOf(raw.trim().toUpperCase());
            } catch (IllegalArgumentException ex) {
                return SIMULATED;
            }
        }
    }
}
