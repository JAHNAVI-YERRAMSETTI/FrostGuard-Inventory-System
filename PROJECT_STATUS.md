# FrostGuard – Project Status & Handoff

_Last updated: 14 Dec 2026 (IST). Repository: https://github.com/JAHNAVI-YERRAMSETTI/FrostGuard-Inventory-System (branch `main`)._

This file is the single source of truth for anyone (or any assistant) continuing the project.
**Read it fully before changing code. Always `git pull` first, work on top of `main`, and never force-push.**

---

## 1. What the project is

**FrostGuard – An Intelligent Inventory, Expiry and Stock Monitoring System** for
**Sree Meenakshi Enterprises** – Frozen Food Stockist and Supplier, Super Stockist for Coastal Andhra Pradesh – Vadilal International Ltd.
Building No. 39 & 40, IDA Street, Dowleswaram, Rajahmundry, Andhra Pradesh – 533125 · Phone 98857 90659 · rjysme@gmail.com
Taglines allowed: "Quality is our Motto", "Supplies for all Functions".

## 2. Fixed decisions (do NOT change)

1. Java package `com.sme.frostguard`, main class `FrostGuardApplication`. **Never** `com.klef.fsd.sdp`.
2. **No FSSAI or GSTIN anywhere** (app, landing page, reports). Show only business name, address, phone, email.
3. Backend port **2017**, frontend (Vite) **5173**, MySQL DB `frostguard_db`, user `root` / `root`, `spring.jpa.hibernate.ddl-auto=update`.
4. CORS: `http://localhost:5173` (+ 127.0.0.1:5173 and :5174), credentials allowed, no wildcard.
5. Stack: Spring Boot 3.3.5, Java 17, Spring Web / Data JPA / Security / Validation, MySQL connector, Lombok, JWT (jjwt 0.12.6, 12 h), BCrypt, Apache POI 5.3.0 (Excel), OpenPDF 1.3.43 (PDF).
   Frontend: React 18 (JavaScript), Vite, MUI, plain CSS, Context API (no Redux), React Router, Axios, Recharts.
6. No external datasets, pretrained models, paid AI APIs, online ordering or payment gateway.
7. Demo data is labelled "DEMO DATA – sample record for testing" and is removable (Owner → Settings or Admin → System Configuration).
8. UI: navy `#0d2149`, teal `#0f8b8d` / `#14a3a3`, white/light grey; green/amber/red statuses; Inter font; responsive (desktop + phone).
9. **Do not deploy** anything online until the owner approves.

## 3. Current status — BUILD COMPLETE (Phase 1 + 2 done, in review)

| Area | Status |
|---|---|
| Backend (Spring Boot) | ✅ Complete, compiles, runs on 2017 |
| Database (28 tables, auto-created) | ✅ Complete |
| Frontend (all pages for Admin / Owner / Staff + landing) | ✅ Complete, `npm run build` passes |
| API test run | ✅ 110 / 110 checks passed |
| UI smoke test (every page, all 3 roles, desktop + phone width) | ✅ No errors, no endless loading, no horizontal scroll |
| Reports (16 × PDF + Excel) | ✅ All download |
| Browser form test (every form filled + submitted, Owner/Staff/Admin, desktop + phone) | ✅ Done 14 Dec 2026 – see tests/e2e |
| Approval flows in the browser (wastage approve/reject, return decision, audit complete, ticket reply) | ✅ Done 14 Dec 2026 |
| Registration page (Owner once + Staff with Owner approval, fresh start removes demo data) | ✅ Done 14 Dec 2026, browser-tested (tests/e2e/register.mjs) |
| Setup guide (run commands + 10-step owner walkthrough with sample data) | ✅ docs/SETUP_GUIDE.md and docs/FrostGuard_Setup_Guide.pdf (14 Dec 2026) |
| Run on owner's own PC with real MySQL 8 | ⏳ Not yet (tested on MariaDB 11.8 in sandbox) |
| Deployment | ⛔ Not started – waiting for approval |

## 4. Folder structure

```
FrostGuard/
├── README.md                 run instructions
├── PROJECT_STATUS.md         this handoff file
├── docs/API_ENDPOINTS.md     all 126 REST endpoints
├── tests/e2e/                Puppeteer browser tests (pages, forms, approvals)
├── backend/
│   ├── pom.xml
│   ├── database/frostguard_db_schema.sql   reference schema (28 tables)
│   └── src/main/
│       ├── java/com/sme/frostguard/
│       │   ├── FrostGuardApplication.java
│       │   ├── config/       DataSeeder, WebConfig (CORS, /uploads)
│       │   ├── controller/   Account, Admin, Audit, Auth, Catalog, Expiry, Finance, Import, Inventory,
│       │   │                 Partner, Public, Purchase, Report, Return, Staff, Stock, Storage, Wastage
│       │   ├── dto/          AuthDtos, CatalogDtos, OpsDtos, StockDtos
│       │   ├── exception/    BusinessException, ForbiddenException, NotFoundException, GlobalExceptionHandler
│       │   ├── model/        26 entities + BaseEntity + Enums
│       │   ├── repository/   26 Spring Data repositories
│       │   ├── security/     JwtService, JwtAuthFilter, SecurityConfig, UserPrincipal, CustomUserDetailsService, SecurityUtils
│       │   ├── service/      Activity, Analytics, Audit, Catalog, DemoData, Export, Health, Import, Inventory,
│       │   │                 Notification, Operations, Purchase, Report, Return, Risk, Settings, SystemLog, User, Wastage
│       │   └── util/         Access, CostSerializer (hides cost from Staff), Perms
│       └── resources/application.properties
└── frontend/
    ├── index.html, vite.config.js (proxy /api and /uploads → 2017), .env, .env.example
    └── src/
        ├── main.jsx, App.jsx
        ├── assets/ (global.css, images/ hero-warehouse, freezer-storage, distribution, products .jpg)
        ├── components/ CategoryArt, ChartCard, Common (PageHeader, StatCard, StatusChip…), ConfirmDialog,
        │               DataTable (mobile cards), DateRange, FormDialog, Logo, NotificationList, SelectField, TabsBar
        ├── context/    AuthContext (useAuth, can, canAny), BusinessContext, NotifyContext (toasts)
        ├── hooks/      useApi, useConfirm, useLookups
        ├── layouts/    AppLayout (collapsible sidebar, mobile drawer, notifications bell)
        ├── routes/     AppRoutes, ProtectedRoute, navConfig (owner / staff / admin menus)
        ├── services/   api.js (axios, token in localStorage `fg_token`)
        ├── utils/      format.js, theme.js
        └── pages/
            ├── public/  Landing, Login, NotFound
            ├── common/  Profile (password change), MyActivity, Support
            ├── admin/   Dashboard, Users, Roles, Settings, Health, Logs, Activity, Support, Notifications
            ├── owner/   OwnerDashboard, Products, Categories, Inventory, Batches, StockOperations, Purchases,
            │            Expiry, Wastage, Returns, Customers, Suppliers, Partners, Storage, Audits, Analytics,
            │            Financials, Reports, StaffUsers, ActivityLog, Notifications, Settings, SetupWizard
            └── staff/   StaffDashboard (staff reuse owner pages, filtered by permission)
```

## 5. Database tables (28)
app_settings, batches, categories, customers, expenses, notifications, permissions, products, purchase_items,
purchases, returns, roles, stock_audit_items, stock_audits, stock_movements, stock_transfers, storage_locations,
suppliers, supplies, supply_items, support_tickets, system_logs, temperature_logs, units, user_activity_logs,
user_permissions, users, wastage.

## 6. Roles
- **Admin** – technical only: users, roles, system settings, health, logs, activity/access log, support tickets. Cannot approve business transactions. All actions logged.
- **Owner** – full business access, approves wastage / returns / audits, sees P&L and costs, manages staff permissions, settings, setup wizard.
- **Staff** – only the permissions the Owner enables (e.g. STOCK_IN, STOCK_OUT, WASTAGE_REPORT, RETURN_RECORD, TEMPERATURE_RECORD, *_VIEW, REPORT_VIEW). Always blocked from: deleting products/batches, changing prices or minimum stock, deleting history, managing users, P&L/purchase costs, settings, approving own transactions.

## 7. Key business rules implemented
- Stock is always calculated from batches; every change writes an immutable `stock_movements` row (corrections only by reversal).
- **FEFO**: supply of 15 Veg Nuggets with B001 (10 left, exp earlier) and B002 → takes 10 from B001 + 5 from B002 (verified).
- Expiry alerts at 30 / 15 / 7 / 3 days and on expiry day; risk score Low / Medium / High / Critical (RiskService).
- Wastage needs Owner approval; loss = qty × batch cost (5 × ₹300 = ₹1,500).
- P&L (AnalyticsService.profitAndLoss): revenue − COGS − wastage − expenses (example 300 cost / 400 sell × 10 → revenue 4000, COGS 3000, gross 1000).
- Returns require inspection (restock as sellable or move to wastage). Transfers keep total stock unchanged. Freezer temperature limits raise alerts.

## 8. How to run locally
1. Install Java 17+, Maven 3.9+, Node 18+, MySQL 8 (user `root`, password `root`).
2. Backend:
   ```
   cd backend
   mvn clean package -DskipTests
   java -jar target/frostguard-1.0.0.jar
   ```
   Wait for `FrostGuard Project is Running ...`. The DB `frostguard_db` and all tables are created automatically.
3. Frontend:
   ```
   cd frontend
   npm install
   npm run dev
   ```
   Open http://localhost:5173

**Demo logins (testing only, each asks to change password):** `admin / Admin@123` · `owner / Owner@123` · `staff / Staff@123`

## 9. What remains / next steps (in order)
1. Run on the owner's PC with real **MySQL 8** and fix anything environment-specific.
2. (Done 14 Dec) Browser form tests. Fixes from that run: returns list now hides supply lines with nothing left to return and checks the quantity before saving; stock audit completion now corrects against the batch quantity at completion time (stock may move during an audit); freezer min/max temperature must differ.
3. Collect the owner's review feedback and apply changes.
4. Before real use: change all default passwords, set `FROSTGUARD_JWT_SECRET` (≥ 32 chars) and `DB_PASSWORD` env vars, remove demo data.
5. Optional polish: remove the explicit `DaoAuthenticationProvider` bean (startup WARN only); clean unchecked-cast warnings in ReportService.
6. Deployment – only after the owner approves.

## 10. Rules for continuing (any account / any assistant)
- `git clone https://github.com/JAHNAVI-YERRAMSETTI/FrostGuard-Inventory-System.git` then `git pull` before every session.
- Never commit `backend/target`, `frontend/node_modules`, `frontend/dist`, logs or uploads (see `.gitignore`).
- Commit small, descriptive messages; push to `main`; **never force-push**.
- Before ending a session, update section 3 and section 9 of this file, then commit and push.
- Keep all fixed decisions in section 2.
