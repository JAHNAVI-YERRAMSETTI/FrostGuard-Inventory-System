package com.sme.frostguard.util;

/** SpEL expressions used with @PreAuthorize so rules stay in one place. */
public final class Access {
    private Access() {}
    public static final String OWNER = "hasRole('OWNER')";
    public static final String ADMIN = "hasRole('ADMIN')";
    public static final String OWNER_OR_ADMIN = "hasAnyRole('OWNER','ADMIN')";
    public static final String AUTH = "isAuthenticated()";
    public static final String PRODUCT_VIEW = "hasRole('ADMIN') or hasAuthority('PERM_PRODUCT_VIEW')";
    public static final String STOCK_VIEW = "hasRole('ADMIN') or hasAuthority('PERM_STOCK_VIEW') or hasAuthority('PERM_STOCK_OUT')";
    public static final String BATCH_VIEW = "hasRole('ADMIN') or hasAuthority('PERM_BATCH_VIEW') or hasAuthority('PERM_STOCK_OUT') or hasAuthority('PERM_WASTAGE_REPORT') or hasAuthority('PERM_RETURN_RECORD')";
    public static final String EXPIRY_VIEW = "hasRole('ADMIN') or hasAuthority('PERM_EXPIRY_VIEW')";
    public static final String STOCK_IN = "hasAuthority('PERM_STOCK_IN')";
    public static final String STOCK_OUT = "hasAuthority('PERM_STOCK_OUT')";
    public static final String MOVEMENT_VIEW = "hasRole('ADMIN') or hasAuthority('PERM_MOVEMENT_VIEW')";
    public static final String WASTAGE_REPORT = "hasAuthority('PERM_WASTAGE_REPORT')";
    public static final String WASTAGE_VIEW = "hasRole('ADMIN') or hasAuthority('PERM_WASTAGE_REPORT')";
    public static final String RETURN_RECORD = "hasAuthority('PERM_RETURN_RECORD')";
    public static final String RETURN_VIEW = "hasRole('ADMIN') or hasAuthority('PERM_RETURN_RECORD')";
    public static final String CUSTOMER_VIEW = "hasRole('ADMIN') or hasAuthority('PERM_CUSTOMER_VIEW') or hasAuthority('PERM_STOCK_OUT') or hasAuthority('PERM_RETURN_RECORD')";
    public static final String SUPPLIER_VIEW = "hasRole('ADMIN') or hasAuthority('PERM_SUPPLIER_VIEW') or hasAuthority('PERM_STOCK_IN')";
    public static final String STORAGE_VIEW = "hasRole('ADMIN') or hasAuthority('PERM_STORAGE_VIEW') or hasAuthority('PERM_STOCK_IN') or hasAuthority('PERM_TEMPERATURE_RECORD')";
    public static final String TEMPERATURE_RECORD = "hasAuthority('PERM_TEMPERATURE_RECORD')";
    public static final String REPORT_VIEW = "hasAnyRole('OWNER','ADMIN') or hasAuthority('PERM_REPORT_VIEW')";
}
