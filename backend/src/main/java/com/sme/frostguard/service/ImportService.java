package com.sme.frostguard.service;

import com.sme.frostguard.exception.BusinessException;
import com.sme.frostguard.model.*;
import com.sme.frostguard.repository.*;
import org.apache.poi.ss.usermodel.*;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.*;

/** Excel bulk import of products and opening stock (with downloadable templates). */
@Service
public class ImportService {
    public static final String[] PRODUCT_COLS = {"Code*", "Name*", "Category*", "Brand", "Unit*", "Purchase Price*", "Selling Price*", "Min Stock*", "Description"};
    public static final String[] STOCK_COLS = {"Product Code*", "Batch Number*", "Expiry Date* (YYYY-MM-DD)", "Quantity*", "Unit Cost", "Manufacturing Date", "Received Date", "Storage Location", "Supplier"};

    private final ProductRepository products;
    private final CategoryRepository categories;
    private final UnitRepository units;
    private final StorageLocationRepository locations;
    private final SupplierRepository suppliers;
    private final InventoryService inventory;
    private final ActivityService activity;
    private final NotificationService notifications;

    public ImportService(ProductRepository products, CategoryRepository categories, UnitRepository units, StorageLocationRepository locations,
                         SupplierRepository suppliers, InventoryService inventory, ActivityService activity, NotificationService notifications) {
        this.products = products; this.categories = categories; this.units = units; this.locations = locations;
        this.suppliers = suppliers; this.inventory = inventory; this.activity = activity; this.notifications = notifications;
    }

    public byte[] template(String type) {
        boolean prod = "products".equals(type);
        try (Workbook wb = new XSSFWorkbook(); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            Sheet sh = wb.createSheet(prod ? "Products" : "Opening Stock");
            CellStyle hs = wb.createCellStyle();
            Font f = wb.createFont(); f.setBold(true); hs.setFont(f);
            Row h = sh.createRow(0);
            String[] cols = prod ? PRODUCT_COLS : STOCK_COLS;
            for (int i = 0; i < cols.length; i++) { Cell c = h.createCell(i); c.setCellValue(cols[i]); c.setCellStyle(hs); sh.setColumnWidth(i, 22 * 256); }
            Row ex = sh.createRow(1);
            String[] sample = prod ? new String[]{"VN-001", "Veg Nuggets", "Frozen Vegetarian Products", "Samsara", "Carton", "300", "400", "20", "1 kg x 10 packs"}
                    : new String[]{"VN-001", "B001", LocalDate.now().plusMonths(3).toString(), "50", "300", LocalDate.now().minusMonths(1).toString(), LocalDate.now().toString(), "Freezer 3 - Frozen Snacks", "Vadilal International Ltd."};
            for (int i = 0; i < sample.length; i++) ex.createCell(i).setCellValue(sample[i]);
            Row note = sh.createRow(3);
            note.createCell(0).setCellValue("Delete the example row before importing. Columns marked * are required.");
            wb.write(out);
            return out.toByteArray();
        } catch (Exception e) { throw new BusinessException("Could not create template"); }
    }

    @Transactional
    public Map<String, Object> importProducts(MultipartFile file) {
        List<String> errors = new ArrayList<>();
        int created = 0, updated = 0;
        for (Row r : rows(file)) {
            int n = r.getRowNum() + 1;
            try {
                String code = str(r, 0), name = str(r, 1), cat = str(r, 2), unit = str(r, 4);
                if (code == null && name == null) continue;
                if (code == null || name == null || cat == null || unit == null) throw new BusinessException("Code, name, category and unit are required");
                BigDecimal buy = dec(r, 5), sell = dec(r, 6);
                Integer min = intv(r, 7);
                if (buy == null || sell == null || min == null) throw new BusinessException("Purchase price, selling price and min stock are required");
                if (buy.signum() < 0 || sell.signum() < 0 || min < 0) throw new BusinessException("Prices and min stock cannot be negative");
                Category c = categories.findByNameIgnoreCase(cat).orElseGet(() -> { Category x = new Category(); x.setName(cat); x.setImageKey("other"); return categories.save(x); });
                Unit u = units.findByNameIgnoreCase(unit).or(() -> units.findByAbbreviationIgnoreCase(unit))
                        .orElseThrow(() -> new BusinessException("Unknown unit '" + unit + "'"));
                Optional<Product> ex = products.findByCodeIgnoreCase(code);
                Product p = ex.orElseGet(Product::new);
                p.setCode(code.toUpperCase()); p.setName(name); p.setCategory(c); p.setBrand(str(r, 3)); p.setUnit(u);
                p.setPurchasePrice(buy); p.setSellingPrice(sell); p.setMinStock(min); p.setDescription(str(r, 8));
                products.save(p);
                if (ex.isPresent()) updated++; else created++;
            } catch (Exception e) {
                errors.add("Row " + n + ": " + e.getMessage());
            }
        }
        activity.log("IMPORT_PRODUCTS", "Import", created + " created, " + updated + " updated, " + errors.size() + " error(s)");
        return Map.of("created", created, "updated", updated, "errors", errors);
    }

    @Transactional
    public Map<String, Object> importOpeningStock(MultipartFile file) {
        List<String> errors = new ArrayList<>();
        int created = 0;
        long units = 0;
        Set<Long> touched = new HashSet<>();
        for (Row r : rows(file)) {
            int n = r.getRowNum() + 1;
            try {
                String code = str(r, 0), batch = str(r, 1);
                if (code == null && batch == null) continue;
                if (code == null || batch == null) throw new BusinessException("Product code and batch number are required");
                Product p = products.findByCodeIgnoreCase(code).orElseThrow(() -> new BusinessException("Unknown product code '" + code + "'"));
                LocalDate exp = date(r, 2);
                Integer qty = intv(r, 3);
                if (exp == null || qty == null || qty <= 0) throw new BusinessException("Expiry date and a positive quantity are required");
                String locName = str(r, 7), supName = str(r, 8);
                StorageLocation loc = locName == null ? null : locations.findByNameIgnoreCase(locName).orElseThrow(() -> new BusinessException("Unknown storage location '" + locName + "'"));
                Supplier sup = supName == null ? null : suppliers.findFirstByNameIgnoreCase(supName).orElseThrow(() -> new BusinessException("Unknown supplier '" + supName + "'"));
                inventory.receive(p, batch, sup, date(r, 5), date(r, 6) == null ? LocalDate.now() : date(r, 6), exp, qty, dec(r, 4), loc, null,
                        "Imported opening stock", "IMPORT", null, "Opening stock (Excel import)");
                created++; units += qty; touched.add(p.getId());
            } catch (Exception e) {
                errors.add("Row " + n + ": " + e.getMessage());
            }
        }
        touched.forEach(notifications::checkProduct);
        activity.log("IMPORT_OPENING_STOCK", "Import", created + " batch row(s), " + units + " units, " + errors.size() + " error(s)");
        return Map.of("created", created, "units", units, "errors", errors);
    }

    private List<Row> rows(MultipartFile file) {
        if (file == null || file.isEmpty()) throw new BusinessException("Please choose an Excel (.xlsx) file");
        try (InputStream in = file.getInputStream(); Workbook wb = WorkbookFactory.create(in)) {
            Sheet sh = wb.getSheetAt(0);
            List<Row> list = new ArrayList<>();
            for (Row r : sh) if (r.getRowNum() > 0) list.add(r);
            return list;
        } catch (BusinessException e) { throw e; }
        catch (Exception e) { throw new BusinessException("Could not read the Excel file. Use the provided template (.xlsx)."); }
    }

    private static final DataFormatter FMT = new DataFormatter();

    private static String str(Row r, int i) {
        Cell c = r.getCell(i);
        if (c == null) return null;
        String v = FMT.formatCellValue(c).trim();
        return v.isEmpty() ? null : v;
    }

    private static BigDecimal dec(Row r, int i) {
        String s = str(r, i);
        if (s == null) return null;
        try { return new BigDecimal(s.replace(",", "")); } catch (Exception e) { throw new BusinessException("Column " + (i + 1) + " must be a number"); }
    }

    private static Integer intv(Row r, int i) {
        BigDecimal d = dec(r, i);
        return d == null ? null : d.intValue();
    }

    private static LocalDate date(Row r, int i) {
        Cell c = r.getCell(i);
        if (c == null) return null;
        try {
            if (c.getCellType() == CellType.NUMERIC && DateUtil.isCellDateFormatted(c))
                return c.getDateCellValue().toInstant().atZone(ZoneId.systemDefault()).toLocalDate();
            String s = str(r, i);
            return s == null ? null : LocalDate.parse(s);
        } catch (Exception e) { throw new BusinessException("Column " + (i + 1) + " must be a date (YYYY-MM-DD)"); }
    }
}
