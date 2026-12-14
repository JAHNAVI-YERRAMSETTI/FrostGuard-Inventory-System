package com.sme.frostguard.repository;

import com.sme.frostguard.model.*;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;
import java.math.BigDecimal;
import java.time.*;
import java.util.*;

public interface StockReturnRepository extends JpaRepository<StockReturn, Long> {
    List<StockReturn> findAllByOrderByReturnDateDescIdDesc();
    List<StockReturn> findByCustomer_IdOrderByReturnDateDesc(Long customerId);
    List<StockReturn> findBySupplier_IdOrderByReturnDateDesc(Long supplierId);
    List<StockReturn> findByRecordedBy_IdOrderByReturnDateDesc(Long userId);
    long countByStatus(Enums.ReturnStatus status);
    List<StockReturn> findByReturnDateBetween(LocalDate from, LocalDate to);
    @Query("select coalesce(sum(r.quantity),0) from StockReturn r where r.supplyItem.id = :itemId and r.status <> com.sme.frostguard.model.Enums.ReturnStatus.REJECTED")
    Long sumReturnedForSupplyItem(@Param("itemId") Long itemId);
}
