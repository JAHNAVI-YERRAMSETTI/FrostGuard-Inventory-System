# FrostGuard – Intelligent Inventory, Expiry and Stock Monitoring System

Built for **Sree Meenakshi Enterprises**, Building No. 39 & 40, IDA Street, Dowleswaram, Rajahmundry, Andhra Pradesh – 533125 · 98857 90659 · rjysme@gmail.com
(Super Stockist for Coastal Andhra Pradesh – Vadilal International Ltd.)

```
FrostGuard/
├── backend/    Spring Boot 3 · Java 17 · package com.sme.frostguard · MySQL (frostguard_db) · port 2017
│   ├── src/main/java/com/sme/frostguard/{controller,service,repository,model,dto,config,security,exception,util}
│   ├── src/main/resources/application.properties
│   ├── database/frostguard_db_schema.sql   (reference schema – tables are created automatically)
└── frontend/   React 18 · Vite · Material UI · Context API · Axios · Recharts · port 5173
    └── src/{assets,components,context,hooks,layouts,pages/{public,admin,owner,staff,common},routes,services,utils}
```

## Requirements
- Java 17+ and Maven 3.9+
- Node.js 18+ and npm
- MySQL 8 running on localhost:3306 with user `root` / password `root`

## Run locally

**1. Backend** (creates `frostguard_db` and all tables on first start)
```
cd FrostGuard/backend
mvn clean package -DskipTests                  # builds target/frostguard-1.0.0.jar
java -jar target/frostguard-1.0.0.jar          # or: mvn spring-boot:run
```
Wait for `FrostGuard Project is Running ...`.
Port 2017 busy? `java -jar target/frostguard-1.0.0.jar --server.port=2018` and set `VITE_BACKEND_URL=http://localhost:2018` in `frontend/.env`.
Different MySQL password? add `--spring.datasource.password=yourpassword`.

**2. Frontend**
```
cd FrostGuard/frontend
npm install
npm run dev
```
Open http://localhost:5173 . From a phone on the same Wi-Fi use http://<laptop-ip>:5173 .
Production build: `npm run build` (output in `frontend/dist`).

## Registration (real use)
1. Open http://localhost:5173/register (or **Create an account** on the sign-in page).
2. **Owner** registers first, only once. Tick *Start fresh* to remove the sample DEMO DATA and turn off the demo Owner/Staff logins. The Owner lands on the setup wizard.
3. **Staff** register on the same page. Their account stays locked ("waiting for approval") until the Owner opens **Staff Accounts**, presses **Approve** and ticks what they can do (or **Reject**). The Owner gets a notification for each sign-up.
4. More Owner accounts can only be created by the Admin.

## Demo logins (development only – change before real use)
| Role  | Username | Password  |
|-------|----------|-----------|
| Admin | admin    | Admin@123 |
| Owner | owner    | Owner@123 |
| Staff | staff    | Staff@123 |

The app shows a warning while a default password is in use. Sample records are labelled **DEMO** and can be removed from Owner → Settings → Remove demo data (or Admin → System Configuration).

## Modules
Products & categories (image upload, Excel import) · batch-wise stock · stock-in / customer supply with FEFO allocation and manual override · purchases (multi-item invoices create batches) · expiry monitoring with configurable risk score · low-stock alerts · wastage with Owner approval · customer & supplier returns with inspection · customers & suppliers with history · stock movement history with reversal-only corrections · freezers, location-wise stock, transfers and temperature log · stock audits · supply analytics · profit & loss with expenses · 16 PDF/Excel reports · staff accounts with per-permission control · activity logs · notifications · first-time setup wizard · Admin health, logs, users, roles, settings and support tickets.

## Main API groups (all under /api, JWT bearer auth)
auth · public/business · products · categories · units · inventory (stock, low-stock, batches, fefo, sellable-batches, movements, adjustments, transfers) · stock (in, supplies) · purchases · expiry · wastage · returns · customers · suppliers · locations · temperatures · audits · analytics/supply · financials/profit-loss · expenses · reports/{key}?format=json|pdf|xlsx · import · staff · notifications · activity · settings · support · admin/*

Every protected endpoint is checked on the server with Spring Security (`@PreAuthorize`); Staff never receive purchase-cost values in API responses.


See **PROJECT_STATUS.md** for the full handoff (status, decisions, next steps) and **docs/API_ENDPOINTS.md** for every endpoint. A step-by-step owner walkthrough with sample data is in **docs/SETUP_GUIDE.md** (PDF: docs/FrostGuard_Setup_Guide.pdf).
