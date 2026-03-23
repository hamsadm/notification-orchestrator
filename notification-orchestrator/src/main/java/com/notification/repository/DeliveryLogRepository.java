package com.notification.repository;

import com.notification.model.DeliveryLog;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface DeliveryLogRepository extends JpaRepository<DeliveryLog, Long> {

    List<DeliveryLog> findByNotificationIdOrderByAttemptedAtDesc(Long notificationId);

    List<DeliveryLog> findTop50ByOrderByAttemptedAtDesc();

    long countByStatus(DeliveryLog.DeliveryStatus status);
}
