# FrostGuard – REST API endpoints (126)

All under `/api`, JWT bearer auth except `/api/auth/login`, `/api/auth/registration-status`, `/api/auth/register/*` and `/api/public/*`. Access is enforced server-side with `@PreAuthorize`.

### AccountController

- `GET /api/settings/business`
- `PUT /api/settings/business`
- `GET /api/settings/demo-data`
- `DELETE /api/settings/demo-data`
- `GET /api/notifications`
- `POST /api/notifications/{id}/read`
- `POST /api/notifications/read-all`
- `GET /api/activity`
- `GET /api/activity/me`
- `GET /api/support`
- `POST /api/support`

### AdminController

- `GET /api/admin/dashboard`
- `GET /api/admin/health`
- `GET /api/admin/users`
- `POST /api/admin/users`
- `PUT /api/admin/users/{id}`
- `PATCH /api/admin/users/{id}/active`
- `POST /api/admin/users/{id}/reset-password`
- `GET /api/admin/roles`
- `GET /api/admin/settings`
- `PUT /api/admin/settings`
- `GET /api/admin/logs`
- `GET /api/admin/activity`
- `GET /api/admin/notifications`
- `POST /api/admin/notifications/{id}/read`
- `POST /api/admin/notifications/read-all`
- `GET /api/admin/tickets`
- `PUT /api/admin/tickets/{id}`
- `GET /api/admin/demo-data`
- `DELETE /api/admin/demo-data`

### AuditController

- `GET /api/audits`
- `GET /api/audits/{id}`
- `POST /api/audits`
- `PUT /api/audits/{id}/counts`
- `POST /api/audits/{id}/complete`
- `POST /api/audits/{id}/cancel`

### AuthController

- `POST /api/auth/login`
- `GET /api/auth/registration-status` (public) – is an Owner registered, is demo data present
- `POST /api/auth/register/owner` (public) – first Owner only; `removeDemoData` true by default; returns a login token
- `POST /api/auth/register/staff` (public) – creates a locked Staff account waiting for Owner approval
- `POST /api/staff/{id}/approve` (Owner) – body `{permissions:[...]}`, unlocks the account
- `DELETE /api/staff/{id}/reject` (Owner) – removes a pending sign-up
- `GET /api/auth/me`
- `PUT /api/auth/profile`
- `POST /api/auth/change-password`
- `POST /api/auth/setup-complete`

### CatalogController

- `GET /api/categories`
- `POST /api/categories`
- `PUT /api/categories/{id}`
- `DELETE /api/categories/{id}`
- `GET /api/units`
- `POST /api/units`
- `GET /api/products`
- `GET /api/products/brands`
- `GET /api/products/{id}`
- `POST /api/products`
- `PUT /api/products/{id}`
- `PATCH /api/products/{id}/active`
- `DELETE /api/products/{id}`
- `POST /api/products/{id}/image`
- `DELETE /api/products/{id}/image`

### ExpiryController

- `GET /api/expiry`

### FinanceController

- `GET /api/dashboard/owner`
- `GET /api/dashboard/staff`
- `GET /api/analytics/supply`
- `GET /api/financials/profit-loss`
- `GET /api/expenses`
- `POST /api/expenses`
- `PUT /api/expenses/{id}`
- `DELETE /api/expenses/{id}`

### ImportController

- `GET /api/import/template/{type}`
- `POST /api/import/products`
- `POST /api/import/opening-stock`

### InventoryController

- `GET /api/inventory/stock`
- `GET /api/inventory/stock/{productId}`
- `GET /api/inventory/low-stock`
- `GET /api/inventory/batches`
- `GET /api/inventory/batches/{id}`
- `GET /api/inventory/batches/{id}/history`
- `PUT /api/inventory/batches/{id}`
- `PUT /api/inventory/batches/{id}/location`
- `GET /api/inventory/fefo`
- `GET /api/inventory/sellable-batches`
- `GET /api/inventory/movements`
- `POST /api/inventory/movements/{id}/reverse`
- `POST /api/inventory/adjustments`
- `POST /api/inventory/transfers`
- `GET /api/inventory/transfers`

### PartnerController

- `GET /api/customers`
- `POST /api/customers`
- `PUT /api/customers/{id}`
- `PATCH /api/customers/{id}/active`
- `GET /api/customers/{id}/profile`
- `GET /api/suppliers`
- `POST /api/suppliers`
- `PUT /api/suppliers/{id}`
- `PATCH /api/suppliers/{id}/active`
- `GET /api/suppliers/{id}/profile`

### PublicController

- `GET /api/public/business`

### PurchaseController

- `GET /api/purchases`
- `GET /api/purchases/{id}`
- `POST /api/purchases`
- `POST /api/purchases/{id}/cancel`

### ReportController

- `GET /api/reports`
- `GET /api/reports/{key}`

### ReturnController

- `GET /api/returns`
- `POST /api/returns`
- `POST /api/returns/{id}/decision`

### StaffController

- `GET /api/staff`
- `GET /api/staff/permissions`
- `POST /api/staff`
- `PUT /api/staff/{id}`
- `PUT /api/staff/{id}/permissions`
- `PATCH /api/staff/{id}/active`
- `POST /api/staff/{id}/reset-password`

### StockController

- `POST /api/stock/in`
- `POST /api/stock/supplies`
- `GET /api/stock/supplies`
- `GET /api/stock/supplies/{id}`
- `POST /api/stock/supplies/{id}/cancel`

### StorageController

- `GET /api/locations`
- `GET /api/locations/stock`
- `POST /api/locations`
- `PUT /api/locations/{id}`
- `PATCH /api/locations/{id}/active`
- `GET /api/temperatures`
- `POST /api/temperatures`

### WastageController

- `GET /api/wastage`
- `POST /api/wastage`
- `POST /api/wastage/{id}/approve`
- `POST /api/wastage/{id}/reject`