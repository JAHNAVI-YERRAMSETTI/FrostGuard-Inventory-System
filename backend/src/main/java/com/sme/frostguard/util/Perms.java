package com.sme.frostguard.util;

import java.util.LinkedHashMap;
import java.util.Map;

/** Configurable Staff permission codes. Owners implicitly hold all of them. */
public final class Perms {
    private Perms() {}
    public static final String PRODUCT_VIEW = "PRODUCT_VIEW";
    public static final String STOCK_VIEW = "STOCK_VIEW";
    public static final String BATCH_VIEW = "BATCH_VIEW";
    public static final String EXPIRY_VIEW = "EXPIRY_VIEW";
    public static final String STOCK_IN = "STOCK_IN";
    public static final String STOCK_OUT = "STOCK_OUT";
    public static final String MANUAL_BATCH_SELECT = "MANUAL_BATCH_SELECT";
    public static final String MOVEMENT_VIEW = "MOVEMENT_VIEW";
    public static final String WASTAGE_REPORT = "WASTAGE_REPORT";
    public static final String RETURN_RECORD = "RETURN_RECORD";
    public static final String CUSTOMER_VIEW = "CUSTOMER_VIEW";
    public static final String SUPPLIER_VIEW = "SUPPLIER_VIEW";
    public static final String STORAGE_VIEW = "STORAGE_VIEW";
    public static final String TEMPERATURE_RECORD = "TEMPERATURE_RECORD";
    public static final String REPORT_VIEW = "REPORT_VIEW";

    /** code -> [module, description] */
    public static final Map<String, String[]> ALL = new LinkedHashMap<>();
    static {
        ALL.put(PRODUCT_VIEW, new String[]{"Products", "View products and categories"});
        ALL.put(STOCK_VIEW, new String[]{"Inventory", "Search and view current stock"});
        ALL.put(BATCH_VIEW, new String[]{"Inventory", "View batch details"});
        ALL.put(EXPIRY_VIEW, new String[]{"Expiry", "View expiry alerts and risk"});
        ALL.put(STOCK_IN, new String[]{"Stock Operations", "Record stock-in (receive stock)"});
        ALL.put(STOCK_OUT, new String[]{"Stock Operations", "Record stock-out (customer supply)"});
        ALL.put(MANUAL_BATCH_SELECT, new String[]{"Stock Operations", "Override FEFO and pick batches manually"});
        ALL.put(MOVEMENT_VIEW, new String[]{"Stock Operations", "View stock movement history"});
        ALL.put(WASTAGE_REPORT, new String[]{"Wastage", "Report wastage / damaged stock"});
        ALL.put(RETURN_RECORD, new String[]{"Returns", "Record customer returns"});
        ALL.put(CUSTOMER_VIEW, new String[]{"Customers", "View customer information"});
        ALL.put(SUPPLIER_VIEW, new String[]{"Suppliers", "View supplier information"});
        ALL.put(STORAGE_VIEW, new String[]{"Storage", "View storage locations"});
        ALL.put(TEMPERATURE_RECORD, new String[]{"Storage", "Record freezer temperatures"});
        ALL.put(REPORT_VIEW, new String[]{"Reports", "Download operational (non-financial) reports"});
    }

    /** sensible defaults for a new Staff account */
    public static final String[] STAFF_DEFAULTS = {PRODUCT_VIEW, STOCK_VIEW, BATCH_VIEW, EXPIRY_VIEW, STOCK_OUT,
            MOVEMENT_VIEW, WASTAGE_REPORT, RETURN_RECORD, CUSTOMER_VIEW, STORAGE_VIEW, TEMPERATURE_RECORD};
}
