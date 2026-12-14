package com.sme.frostguard.repository;

import com.sme.frostguard.model.*;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;
import java.math.BigDecimal;
import java.time.*;
import java.util.*;

public interface SupplyItemRepository extends JpaRepository<SupplyItem, Long> {
    long countByProduct_Id(Long productId);
    long countByBatch_Id(Long batchId);
    @Query("select i from SupplyItem i where i.supply.status = com.sme.frostguard.model.Enums.TxnStatus.COMPLETED and i.supply.supplyDate between :from and :to")
    List<SupplyItem> findCompletedBetween(@Param("from") LocalDate from, @Param("to") LocalDate to);
    @Query("select i from SupplyItem i where i.supply.customer.id = :customerId and i.supply.status = com.sme.frostguard.model.Enums.TxnStatus.COMPLETED order by i.supply.supplyDate desc")
    List<SupplyItem> findByCustomer(@Param("customerId") Long customerId);
}
