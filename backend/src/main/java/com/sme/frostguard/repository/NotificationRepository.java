package com.sme.frostguard.repository;

import com.sme.frostguard.model.*;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;
import java.math.BigDecimal;
import java.time.*;
import java.util.*;

public interface NotificationRepository extends JpaRepository<Notification, Long> {
    boolean existsByRefKey(String refKey);
    List<Notification> findTop200ByAudienceOrderByCreatedAtDesc(String audience);
    long countByAudienceAndReadFalse(String audience);
    @Modifying
    @Query("update Notification n set n.read = true where n.audience = :audience and n.read = false")
    int markAllRead(@Param("audience") String audience);
}
