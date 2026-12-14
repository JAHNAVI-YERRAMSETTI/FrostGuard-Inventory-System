package com.sme.frostguard.repository;

import com.sme.frostguard.model.*;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;
import java.math.BigDecimal;
import java.time.*;
import java.util.*;

public interface SupplyRepository extends JpaRepository<Supply, Long> {
    List<Supply> findAllByOrderBySupplyDateDescIdDesc();
    List<Supply> findByCustomer_IdOrderBySupplyDateDesc(Long customerId);
    List<Supply> findBySupplyDateBetweenOrderBySupplyDateDesc(LocalDate from, LocalDate to);
}
