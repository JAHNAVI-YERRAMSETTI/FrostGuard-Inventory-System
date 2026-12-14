package com.sme.frostguard.repository;

import com.sme.frostguard.model.*;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;
import java.math.BigDecimal;
import java.time.*;
import java.util.*;

public interface StockMovementRepository extends JpaRepository<StockMovement, Long> {
    List<StockMovement> findTop500ByOrderByCreatedAtDesc();
    List<StockMovement> findByCreatedAtBetweenOrderByCreatedAtDesc(LocalDateTime from, LocalDateTime to);
    List<StockMovement> findByBatch_IdOrderByCreatedAtAsc(Long batchId);
    List<StockMovement> findByUser_IdOrderByCreatedAtDesc(Long userId);
    boolean existsByReversalOf(Long id);
    long countByProduct_Id(Long productId);
    @Query("select coalesce(sum(m.changeQuantity),0) from StockMovement m where m.movementType = :type and m.createdAt between :from and :to")
    Long sumChange(@Param("type") Enums.MovementType type, @Param("from") LocalDateTime from, @Param("to") LocalDateTime to);
}
