package com.sme.frostguard.repository;

import com.sme.frostguard.model.*;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;
import java.math.BigDecimal;
import java.time.*;
import java.util.*;

public interface BatchRepository extends JpaRepository<Batch, Long> {
    List<Batch> findAllByOrderByExpiryDateAsc();
    List<Batch> findByProduct_IdOrderByExpiryDateAsc(Long productId);
    List<Batch> findByLocation_IdOrderByExpiryDateAsc(Long locationId);
    List<Batch> findBySupplier_IdOrderByReceivedDateDesc(Long supplierId);
    List<Batch> findByAvailableQuantityGreaterThanOrderByExpiryDateAsc(Integer qty);
    Optional<Batch> findByProduct_IdAndBatchNumberIgnoreCaseAndLocation_Id(Long productId, String batchNumber, Long locationId);
    boolean existsByProduct_IdAndBatchNumberIgnoreCase(Long productId, String batchNumber);
    long countByProduct_Id(Long productId);
    long countByLocation_Id(Long locationId);

    /** FEFO candidates: sellable batches (active, quantity > 0, not expired / not expiring today) earliest expiry first */
    @Query("select b from Batch b where b.product.id = :productId and b.status = com.sme.frostguard.model.Enums.BatchStatus.ACTIVE " +
           "and b.availableQuantity > 0 and b.expiryDate > :today order by b.expiryDate asc, b.receivedDate asc, b.id asc")
    List<Batch> findSellable(@Param("productId") Long productId, @Param("today") LocalDate today);

    @Query("select coalesce(sum(b.availableQuantity),0) from Batch b where b.product.id = :productId and b.status = com.sme.frostguard.model.Enums.BatchStatus.ACTIVE " +
           "and b.availableQuantity > 0 and b.expiryDate > :today")
    Long sumSellable(@Param("productId") Long productId, @Param("today") LocalDate today);
}
