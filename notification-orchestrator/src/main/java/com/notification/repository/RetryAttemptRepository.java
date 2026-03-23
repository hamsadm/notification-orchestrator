package com.notification.repository;

import com.notification.model.RetryAttempt;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface RetryAttemptRepository extends JpaRepository<RetryAttempt, Long> {

    List<RetryAttempt> findByNotificationIdOrderByAttemptNumberAsc(Long notificationId);

    long countByNotificationId(Long notificationId);
}
