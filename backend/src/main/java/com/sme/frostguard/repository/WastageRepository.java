package com.sme.frostguard.repository;

import com.sme.frostguard.model.*;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;
import java.math.BigDecimal;
import java.time.*;
import java.util.*;

public interface WastageRepository extends JpaRepository<Wastage, Long> {
    List<Wastage> findAllByOrderByWastageDateDescIdDesc();
    List<Wastage> findByStatusOrderByWastageDateDesc(Enums.ApprovalStatus status);
    List<Wastage> findByReportedBy_IdOrderByWastageDateDesc(Long userId);
    long countByStatus(Enums.ApprovalStatus status);
    long countByProduct_Id(Long productId);
    List<Wastage> findByStatusAndWastageDateBetween(Enums.ApprovalStatus status, LocalDate from, LocalDate to);
}
