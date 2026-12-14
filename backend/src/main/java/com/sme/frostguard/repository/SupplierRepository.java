package com.sme.frostguard.repository;

import com.sme.frostguard.model.*;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;
import java.math.BigDecimal;
import java.time.*;
import java.util.*;

public interface SupplierRepository extends JpaRepository<Supplier, Long> {
    List<Supplier> findAllByOrderByNameAsc();
    Optional<Supplier> findFirstByNameIgnoreCase(String name);
}
