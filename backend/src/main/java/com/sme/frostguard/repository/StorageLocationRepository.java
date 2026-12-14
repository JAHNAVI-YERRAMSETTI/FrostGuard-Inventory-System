package com.sme.frostguard.repository;

import com.sme.frostguard.model.*;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;
import java.math.BigDecimal;
import java.time.*;
import java.util.*;

public interface StorageLocationRepository extends JpaRepository<StorageLocation, Long> {
    List<StorageLocation> findAllByOrderByNameAsc();
    Optional<StorageLocation> findByNameIgnoreCase(String name);
    boolean existsByNameIgnoreCase(String name);
}
