package com.notification.repository;

import com.notification.model.Notification;
import com.notification.model.NotificationTemplate;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;
import java.util.Optional;

@Repository
public interface NotificationTemplateRepository extends JpaRepository<NotificationTemplate, Long> {

    List<NotificationTemplate> findByActiveTrue();

    List<NotificationTemplate> findByChannel(Notification.NotificationChannel channel);

    List<NotificationTemplate> findByChannelAndActiveTrue(Notification.NotificationChannel channel);

    Optional<NotificationTemplate> findByName(String name);

    boolean existsByName(String name);
}
