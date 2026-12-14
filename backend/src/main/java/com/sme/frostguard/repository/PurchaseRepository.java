package com.sme.frostguard.repository;

import com.sme.frostguard.model.*;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;
import java.math.BigDecimal;
import java.time.*;
import java.util.*;

public interface PurchaseRepository extends JpaRepository<Purchase, Long> {
    List<Purchase> findAllByOrderByPurchaseDateDescIdDesc();
    List<Purchase> findBySupplier_IdOrderByPurchaseDateDesc(Long supplierId);
    List<Purchase> findByPurchaseDateBetweenOrderByPurchaseDateDesc(LocalDate from, LocalDate to);
}
