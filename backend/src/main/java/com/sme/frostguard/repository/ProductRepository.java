package com.sme.frostguard.repository;

import com.sme.frostguard.model.*;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;
import java.math.BigDecimal;
import java.time.*;
import java.util.*;

public interface ProductRepository extends JpaRepository<Product, Long> {
    Optional<Product> findByCodeIgnoreCase(String code);
    boolean existsByCodeIgnoreCase(String code);
    List<Product> findAllByOrderByNameAsc();
    List<Product> findByActiveTrueOrderByNameAsc();
    long countByActiveTrue();
    long countByCategory_Id(Long categoryId);
    @Query("select distinct p.brand from Product p where p.brand is not null and p.brand <> '' order by p.brand")
    List<String> findBrands();
}
