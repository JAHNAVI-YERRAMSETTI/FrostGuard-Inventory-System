package com.sme.frostguard.model;

import com.fasterxml.jackson.annotation.*;
import jakarta.persistence.*;
import lombok.*;
import java.math.BigDecimal;
import java.time.*;
import java.util.*;

public final class Enums {
    private Enums() {}
    public enum RoleName { ADMIN, OWNER, STAFF }
    public enum BatchStatus { ACTIVE, BLOCKED, QUARANTINE, DEPLETED }
    public enum MovementType { STOCK_IN, STOCK_OUT, DAMAGED, EXPIRED, WASTAGE, CUSTOMER_RETURN, SUPPLIER_RETURN, ADJUSTMENT, AUDIT_CORRECTION, TRANSFER_OUT, TRANSFER_IN, SUPPLY_CANCELLED, REVERSAL }
    public enum WastageReason { EXPIRED, DAMAGED_PACKAGING, TEMPERATURE_DAMAGE, THAWED_SPOILED, MISSING_STOCK, OTHER }
    public enum ApprovalStatus { PENDING, APPROVED, REJECTED }
    public enum ReturnType { CUSTOMER, SUPPLIER }
    public enum ReturnStatus { PENDING, APPROVED_RESTOCK, APPROVED_DISCARD, APPROVED, REJECTED }
    public enum TxnStatus { COMPLETED, CANCELLED }
    public enum AuditStatus { DRAFT, COMPLETED, CANCELLED }
    public enum Severity { INFO, WARNING, CRITICAL }
    public enum TicketStatus { OPEN, IN_PROGRESS, RESOLVED, CLOSED }
}
