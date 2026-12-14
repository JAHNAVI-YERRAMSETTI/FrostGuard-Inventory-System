package com.sme.frostguard.repository;

import com.sme.frostguard.model.*;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;
import java.math.BigDecimal;
import java.time.*;
import java.util.*;

public interface UserActivityLogRepository extends JpaRepository<UserActivityLog, Long> {
    List<UserActivityLog> findTop500ByOrderByCreatedAtDesc();
    List<UserActivityLog> findTop300ByUserIdOrderByCreatedAtDesc(Long userId);
    List<UserActivityLog> findByCreatedAtBetweenOrderByCreatedAtDesc(LocalDateTime from, LocalDateTime to);
}
