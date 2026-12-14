package com.sme.frostguard.service;

import com.lowagie.text.*;
import com.lowagie.text.pdf.*;
import com.sme.frostguard.service.ReportService.ReportData;
import org.apache.poi.ss.usermodel.Cell;
import org.apache.poi.ss.usermodel.CellStyle;
import org.apache.poi.ss.usermodel.FillPatternType;
import org.apache.poi.ss.usermodel.IndexedColors;
import org.apache.poi.ss.usermodel.Row;
import org.apache.poi.ss.usermodel.Sheet;
import org.apache.poi.ss.usermodel.Workbook;
import org.apache.poi.ss.util.CellRangeAddress;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.springframework.stereotype.Service;

import java.awt.Color;
import java.io.ByteArrayOutputStream;
import java.math.BigDecimal;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Map;

/** Renders ReportData as PDF (OpenPDF) or Excel (Apache POI). */
@Service
public class ExportService {
    private static final Color NAVY = new Color(13, 33, 73);
    private static final Color TEAL = new Color(0, 128, 128);
    private static final Color STRIPE = new Color(244, 247, 250);
    private static final DateTimeFormatter GEN = DateTimeFormatter.ofPattern("dd-MM-yyyy hh:mm a");

    public byte[] pdf(ReportData d) {
        try (ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            boolean wide = d.columns().size() > 5;
            Document doc = new Document(wide ? PageSize.A4.rotate() : PageSize.A4, 28, 28, 30, 36);
            PdfWriter writer = PdfWriter.getInstance(doc, out);
            writer.setPageEvent(new PdfPageEventHelper() {
                @Override public void onEndPage(PdfWriter w, Document document) {
                    PdfContentByte cb = w.getDirectContent();
                    Font f = FontFactory.getFont(FontFactory.HELVETICA, 8, Color.GRAY);
                    ColumnText.showTextAligned(cb, Element.ALIGN_LEFT, new Phrase("FrostGuard – " + d.businessName() + " | Confidential business report", f),
                            document.left(), document.bottom() - 18, 0);
                    ColumnText.showTextAligned(cb, Element.ALIGN_RIGHT, new Phrase("Page " + w.getPageNumber(), f), document.right(), document.bottom() - 18, 0);
                }
            });
            doc.open();
            Font biz = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 16, NAVY);
            Font title = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 13, TEAL);
            Font small = FontFactory.getFont(FontFactory.HELVETICA, 9, Color.DARK_GRAY);
            Font head = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 8.5f, Color.WHITE);
            Font cell = FontFactory.getFont(FontFactory.HELVETICA, 8.5f, Color.BLACK);

            doc.add(new Paragraph(d.businessName(), biz));
            doc.add(new Paragraph(d.title(), title));
            Paragraph meta = new Paragraph("Generated: " + GEN.format(d.generatedAt()) + "    By: " + d.generatedBy(), small);
            doc.add(meta);
            StringBuilder fl = new StringBuilder();
            for (Map.Entry<String, String> e : d.filters().entrySet()) fl.append(e.getKey()).append(": ").append(e.getValue()).append("    ");
            Paragraph filters = new Paragraph(fl.toString().trim(), small);
            filters.setSpacingAfter(8);
            doc.add(filters);

            PdfPTable t = new PdfPTable(d.columns().size());
            t.setWidthPercentage(100);
            t.setHeaderRows(1);
            for (String c : d.columns()) {
                PdfPCell h = new PdfPCell(new Phrase(c, head));
                h.setBackgroundColor(NAVY);
                h.setPadding(5);
                t.addCell(h);
            }
            int i = 0;
            for (List<Object> r : d.rows()) {
                for (Object v : r) {
                    PdfPCell c = new PdfPCell(new Phrase(fmt(v), cell));
                    c.setPadding(4);
                    if (v instanceof Number) c.setHorizontalAlignment(Element.ALIGN_RIGHT);
                    if (i % 2 == 1) c.setBackgroundColor(STRIPE);
                    c.setBorderColor(new Color(220, 225, 232));
                    t.addCell(c);
                }
                i++;
            }
            if (d.rows().isEmpty()) {
                PdfPCell c = new PdfPCell(new Phrase("No records match the selected filters.", cell));
                c.setColspan(d.columns().size());
                c.setPadding(8);
                t.addCell(c);
            }
            doc.add(t);
            for (String s : d.summary()) {
                Paragraph p = new Paragraph(s, FontFactory.getFont(FontFactory.HELVETICA_BOLD, 9.5f, NAVY));
                p.setSpacingBefore(6);
                doc.add(p);
            }
            doc.close();
            return out.toByteArray();
        } catch (Exception e) {
            throw new IllegalStateException("PDF generation failed: " + e.getMessage(), e);
        }
    }

    public byte[] excel(ReportData d) {
        try (Workbook wb = new XSSFWorkbook(); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            Sheet sh = wb.createSheet(d.title().length() > 30 ? d.title().substring(0, 30) : d.title());
            CellStyle bizS = wb.createCellStyle(); org.apache.poi.ss.usermodel.Font bf = wb.createFont(); bf.setBold(true); bf.setFontHeightInPoints((short) 14); bizS.setFont(bf);
            CellStyle titleS = wb.createCellStyle(); org.apache.poi.ss.usermodel.Font tf = wb.createFont(); tf.setBold(true); tf.setFontHeightInPoints((short) 12); tf.setColor(IndexedColors.TEAL.getIndex()); titleS.setFont(tf);
            CellStyle headS = wb.createCellStyle(); org.apache.poi.ss.usermodel.Font hf = wb.createFont(); hf.setBold(true); hf.setColor(IndexedColors.WHITE.getIndex()); headS.setFont(hf);
            headS.setFillForegroundColor(IndexedColors.DARK_BLUE.getIndex()); headS.setFillPattern(FillPatternType.SOLID_FOREGROUND);
            CellStyle money = wb.createCellStyle(); money.setDataFormat(wb.createDataFormat().getFormat("#,##0.00"));
            CellStyle boldS = wb.createCellStyle(); org.apache.poi.ss.usermodel.Font sf = wb.createFont(); sf.setBold(true); boldS.setFont(sf);

            int r = 0;
            cell(sh.createRow(r++), 0, d.businessName(), bizS);
            cell(sh.createRow(r++), 0, d.title(), titleS);
            cell(sh.createRow(r++), 0, "Generated: " + GEN.format(d.generatedAt()) + "   By: " + d.generatedBy(), null);
            for (Map.Entry<String, String> e : d.filters().entrySet()) cell(sh.createRow(r++), 0, e.getKey() + ": " + e.getValue(), null);
            r++;
            int headerRow = r;
            Row hr = sh.createRow(r++);
            int[] widths = new int[d.columns().size()];
            for (int c = 0; c < d.columns().size(); c++) { cell(hr, c, d.columns().get(c), headS); widths[c] = d.columns().get(c).length(); }
            for (List<Object> row : d.rows()) {
                Row xr = sh.createRow(r++);
                for (int c = 0; c < row.size(); c++) {
                    Object v = row.get(c);
                    Cell x = xr.createCell(c);
                    if (v instanceof BigDecimal bd) { x.setCellValue(bd.doubleValue()); x.setCellStyle(money); }
                    else if (v instanceof Number n) x.setCellValue(n.doubleValue());
                    else x.setCellValue(fmt(v));
                    widths[c] = Math.max(widths[c], Math.min(60, fmt(v).length()));
                }
            }
            if (!d.rows().isEmpty()) sh.setAutoFilter(new CellRangeAddress(headerRow, r - 1, 0, d.columns().size() - 1));
            sh.createFreezePane(0, headerRow + 1);
            r++;
            for (String s : d.summary()) cell(sh.createRow(r++), 0, s, boldS);
            for (int c = 0; c < widths.length; c++) sh.setColumnWidth(c, Math.min(255, widths[c] + 3) * 256);
            wb.write(out);
            return out.toByteArray();
        } catch (Exception e) {
            throw new IllegalStateException("Excel generation failed: " + e.getMessage(), e);
        }
    }

    private static void cell(Row row, int c, String v, CellStyle s) {
        Cell x = row.createCell(c);
        x.setCellValue(v);
        if (s != null) x.setCellStyle(s);
    }

    private static String fmt(Object v) {
        if (v == null) return "-";
        if (v instanceof BigDecimal bd) return String.format("%,.2f", bd);
        return String.valueOf(v);
    }
}
