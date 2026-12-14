package com.sme.frostguard.repository;

import com.sme.frostguard.model.*;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;
import java.math.BigDecimal;
import java.time.*;
import java.util.*;

public interface TemperatureLogRepository extends JpaRepository<TemperatureLog, Long> {
    List<TemperatureLog> findTop300ByOrderByRecordedAtDesc();
    List<TemperatureLog> findByLocation_IdOrderByRecordedAtDesc(Long locationId);
    List<TemperatureLog> findByOutOfRangeTrueAndRecordedAtAfterOrderByRecordedAtDesc(LocalDateTime after);
}
