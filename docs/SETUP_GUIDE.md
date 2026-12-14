# FrostGuard – Setup Guide (Owner Walkthrough)

# Commands to Run FrostGuard
### 1. Get the code
**First time:**
```
git clone https://github.com/JAHNAVI-YERRAMSETTI/FrostGuard-Inventory-System.git
cd FrostGuard-Inventory-System
```
**Already cloned:**
```
cd FrostGuard-Inventory-System
git pull origin main
```

### 2. MySQL (terminal 1)
```
mysql -u root -p
```
Then type these inside MySQL:
```
DROP DATABASE IF EXISTS frostguard_db;
CREATE DATABASE frostguard_db;
exit
```
(The DROP gives you a completely clean start. Skip it if you want to keep old data.)

### 3. Backend (terminal 2)
```
cd backend
mvn clean package -DskipTests
java -jar target/frostguard-1.0.0.jar
```
Wait for **FrostGuard Project is Running ...** and keep this window open.

### 4. Frontend (terminal 3)
```
cd frontend
npm install
npm run dev
```

### 5. Register

1. In your browser, open `localhost:5173/register`
2. Choose **Owner**, fill the form, keep **Start fresh** ticked, then click *Register business owner*
3. In another browser (or an incognito window), open the same register page, choose **Staff**, then *Request staff account*
4. As Owner, go to **Staff Accounts**, click **Approve**, tick the permissions, and confirm
5. Sign in as the staff user

# How Registration Works
**Owner (once per business)**

- On /register, choose **Owner**. Fill in name, username, email and password.
- **Start fresh** (ticked) removes all the sample DEMO data and turns off the old demo `owner`/`staff` logins.
- You're signed in straight away and land on the setup wizard.
- After that, the Owner option is locked, so nobody else can register as Owner.

**Staff**

- On /register, choose **Staff** and fill in the form.
- Their account stays **locked**. If they try to sign in, they see *"waiting for the Owner's approval"*.

**Owner approves**

- A notification and a yellow banner appear on **Staff Accounts**.
- **Approve** (person ✓): tick what they're allowed to do, and they can sign in right away.
- **Reject** (person ✗): the request is deleted.

**Tested end to end on a fresh database**
Owner registration ✓ · second Owner blocked ✓ · demo login turned off ✓ · staff sign-up ✓ · login blocked before approval ✓ · approve, then login ✓ · reject ✓ · duplicate usernames blocked ✓

# Step 1: Registration Page
### What this page is for
It's how anyone gets into FrostGuard. There are two roles:

- **Owner**: the business head. Controls stock, prices, approvals, staff, reports and profit & loss. Can be registered **only once**, so nobody can later sign up and claim to be the owner.
- **Staff**: employees who record daily work (stock-in, supplies, wastage, temperatures). They **can't use the app until the Owner approves them** and decides what they're allowed to do.

*How to explain it to the client:* "You register once as the owner. Your workers sign up themselves, and you approve each one, so only people you trust get in."

***
### Fill in as Owner
| Field | Enter | Why it's there |
|---|---|---|
| Role | **Owner** | Gives full control |
| Full name | `Sree Meenakshi Owner` (or the real owner's name) | Shown on the dashboard, reports and activity log |
| Username | `sme_owner` | What you type to sign in. Letters, numbers, `.` `-` `_`, 3 to 60 characters |
| Phone | `9885790659` | Contact number on the profile |
| Email | `rjysme@gmail.com` | Required for the Owner, for contact and account recovery |
| Password | `Sme@2026` | At least 8 characters with a letter and a number. Stored encrypted (BCrypt), so even the database can't show it |
| Confirm password | `Sme@2026` | Catches typing mistakes |
| Start fresh | **Ticked** | Removes the sample DEMO data and turns off the demo logins, so the business starts clean |

Click **Register business owner**. You're signed in straight away and taken to the **Getting started** (setup) screen.

***
### Later: a staff member (use an incognito window)
| Field | Enter |
|---|---|
| Role | **Staff** (Owner is now greyed out) |
| Full name | `Ravi Kumar` |
| Username | `ravi_staff` |
| Phone | `9876543210` |
| Email | `ravi.sme@gmail.com` (optional for staff) |
| Password / Confirm | `Ravi@2026` |

Click **Request staff account**, and you'll see **Request sent**. If Ravi tries to sign in now, he's told he's waiting for the Owner's approval.

***
### Security points to tell the client

- Every sign-in and action is recorded in the activity log.
- A sign-in stays valid for 12 hours, then you have to sign in again.
- Wrong passwords and blocked accounts get clear messages, and failed attempts are logged.

# Step 2: Getting Started, Business Profile
### What the Getting started screen is
A one-time guide that walks a new owner through everything the app needs before daily use, in the order that makes sense:

1. **Business profile**: who you are
2. **Categories**: groups of products (Ice Cream, Frozen Snacks...)
3. **Products**: what you sell, with prices
4. **Suppliers**: who you buy from (Vadilal)
5. **Customers**: shops and hotels you supply
6. **Freezers**: where the stock is kept
7. **Opening stock**: what you have today
8. **Batches & expiry**: check expiry dates
9. **Staff accounts**: approve or add workers

Every step is optional. **Skip** jumps ahead, and you can come back any time from Settings. *For the client:* "It sets up your whole business in one go, with no training needed."

***
### Step 1: Business profile
**Purpose:** these details appear on the public landing page, the PDF/Excel report headers and the app header, so customers and reports always show the correct business identity.

| Field | Should read | Where it shows |
|---|---|---|
| Business name | `Sree Meenakshi Enterprises` | Header, landing page, every report |
| Business type | `Frozen Food Stockist and Supplier` | Landing page, reports |
| Business association | `Super Stockist for Coastal Andhra Pradesh – Vadilal International Ltd.` | Landing page, shows the Vadilal tie-up |
| Address | `Building No. 39 & 40, IDA Street, Dowleswaram, Rajahmundry, Andhra Pradesh – 533125` | Landing page contact section, report header |
| Phone | `98857 90659` | Contact section, reports |
| Email | `rjysme@gmail.com` | Contact section, reports |
| Tagline | `Quality is our Motto` | Landing page banner |
| About text | (keep the pre-filled paragraph) | "About us" section of the landing page |

Click **Save** (you'll see *Settings saved*), then **Next**.

*Point to tell the client:* change it here once and it updates everywhere. No developer is needed if the phone number or address changes.

# Step 3: Categories
### What a category is
A **group of similar products**, like shelves in a shop. Each product belongs to one category.

**Why it matters:**

- Products are easy to find and filter (e.g. show only Ice Cream).
- Reports and analytics break down stock, sales and wastage **by category**, so the owner sees which group earns or wastes the most.
- A category picture is shown for any product without its own photo.

*For the client:* "Categories organise your products the way your godown is organised."

***
### Already created (match the Vadilal range)
Ice Cream · Paneer and Cheese · Curd · Plant-Based Products · Frozen Vegetarian Products · Frozen Meat Alternatives · Frozen Seafood Alternatives · Burger Patties and Snacks · Other Products

The table shows each one's **picture, name, description, number of products, and status** (Active/Inactive).

***
### Try it: click **Add category**
| Field | Enter | Meaning |
|---|---|---|
| Category name | `Frozen Desserts` | Unique name, required |
| Fallback picture | `Ice cream` | Image used for products in this group that have no photo |
| Description | `Kulfi, cassata and frozen dessert cakes` | Helps staff know what goes here |
| Active | **On** | Off hides it from new product forms but keeps history |

Click **Save**, and it appears in the list with 0 products.

***
### Actions on each row

- **Edit** (pencil): rename or change the description or picture.
- **Delete** (bin): only allowed when **no product uses it**, so history is never broken. Otherwise switch **Active** off instead.

*Point to tell the client:* the app protects your data. You can't accidentally delete a category that still has products.

# Step 4: Products
### What a product is
The **master list of everything you sell**. You enter it once here, and every other screen (stock-in, supply, wastage, reports) picks from this list. A product holds the **prices and rules**. The actual cartons with expiry dates are tracked separately as **batches**, which come later.

*For the client:* "Enter each item once with its price. After that, staff only pick it from a list, with no typing mistakes."

***
### Click **Add product** and fill in three
| Field | Product 1 | Product 2 | Product 3 |
|---|---|---|---|
| Product code | `VD-IC-001` | `VD-VN-001` | `VD-PN-001` |
| Product name | `Kesar Pista Family Pack 1 L` | `Veg Nuggets 500 g` | `Malai Paneer 1 kg` |
| Category | Ice Cream | Frozen Vegetarian Products | Paneer and Cheese |
| Brand | `Vadilal` | `Vadilal` | `Vadilal` |
| Unit | Pack | Pack | Kilogram |
| Purchase price (₹) | `300` | `120` | `280` |
| Selling price (₹) | `400` | `160` | `340` |
| Minimum stock | `20` | `30` | `15` |
| Active | On | On | On |
| Description | `Family pack, 1 litre tub` | `Ready-to-fry veg nuggets` | `Fresh malai paneer block` |

***
### What each field means

- **Product code**: a short unique ID (like a SKU). Used in search, Excel import and reports. No two products can share one.
- **Product name**: what staff and customers see.
- **Category**: the group from the last step, used for filters and reports.
- **Brand**: lets you filter all Vadilal items at once.
- **Unit**: how it's counted (Pack, Carton, Kg, Litre, Piece, Box, Tray). Every quantity in the app uses this unit.
- **Purchase price**: what **you pay** the supplier per unit. **Only the Owner sees it.** Staff never do, so margins stay private.
- **Selling price**: what **you charge** customers per unit. Profit = selling minus purchase (₹400 − ₹300 = ₹100 per pack).
- **Minimum stock**: the safety level. When total stock falls **below** it, the dashboard shows a **Low stock** alert so you reorder in time.
- **Active**: off hides it from new entries but keeps all history.

***
### Row actions

- **Edit**: change details or prices. Only the Owner can change prices.
- **Upload image** (camera): product photo. Without one, the category picture shows.
- **Deactivate / Activate**.
- **Delete**: only if the product has **no batches or transactions**, so history is never lost. Staff can never delete.

**Import Excel** (top right): download the template, fill in hundreds of products, and upload them in one go. Handy for the client's full Vadilal price list.

*Point to tell the client:* staff can't see your buying price or change any price. Only you control money.

# Step 5: Suppliers
### What a supplier is
A **company you buy stock from**. Each time stock comes in (a purchase or stock-in), you choose the supplier, so the app always knows **which company every carton came from**. That matters for returning damaged or expired goods, checking quality, and seeing how much you buy from each company.

*For the client:* "If a batch is bad, you know straight away which supplier to return it to."

***
### Click **Add supplier**
| Field | Supplier 1 | Supplier 2 |
|---|---|---|
| Supplier name | `Vadilal International Ltd.` | `Godavari Dairy Products` |
| Contact person | `Suresh Patel` | `K. Venkat Rao` |
| Phone | `9849012345` | `9866123456` |
| Email | `orders.ap@vadilal.com` | `godavaridairy@gmail.com` |
| Payment terms | `15 days credit` | `Cash on delivery` |
| Active | On | On |
| Products supplied | `Ice cream, plant-based and frozen veg products` | `Paneer, curd` |
| Address | `Vadilal Depot, Autonagar, Vijayawada, AP` | `Main Road, Kadiyam, East Godavari, AP` |
| Remarks | `Main super-stockist supplier` | `Local dairy supplier` |

(Sample contacts for the demo. Swap in the real ones for the client.)

***
### What each field means

- **Supplier name**: required, and appears in stock-in, purchases, returns and reports.
- **Contact person / Phone / Email**: who to call for orders or complaints.
- **Payment terms**: the credit agreement (e.g. 15 days credit), so the owner remembers when payment is due.
- **Products supplied**: a quick note of what they provide.
- **Address / Remarks**: for records and returns.
- **Active**: off hides them from new entries but keeps their history.

***
### Row actions

- **Profile & history** (eye): one page per supplier showing products supplied, **batches received**, **returns sent back**, and (Owner only) **purchases with amounts**.
- **Edit / Deactivate**: Owner only. There's no delete, so past purchase records always keep their supplier.

*Point to tell the client:* open any supplier and see everything you've ever bought from them and returned to them, in one place.

# Step 6: Customers
### What a customer is
A **business you supply stock to**. When staff record a supply (stock going out), they pick the customer, so the app knows **who got which batch, how much, and when**. That makes customer returns, complaints and sales reports easy.

*For the client:* "You always know which shop got which batch. If there's a complaint, you can trace it in seconds."

***
### Click **Add customer**
| Field | Customer 1 | Customer 2 | Customer 3 |
|---|---|---|---|
| Business name | `Sri Sai Supermarket` | `Hotel Anand Regency` | `Lakshmi Caterers` |
| Contact person | `P. Ramesh` | `Manager – Srinivas` | `V. Lakshmi` |
| Phone | `9848011111` | `9848022222` | `9848033333` |
| Customer type | Supermarket | Hotel | Caterer |
| Location / area | `Danavaipeta, Rajahmundry` | `Kambalacheruvu, Rajahmundry` | `Dowleswaram` |
| Active | On | On | On |
| Address | `Main Road, Danavaipeta, Rajahmundry` | `Near RTC Complex, Rajahmundry` | `IDA Street, Dowleswaram` |
| Remarks | `Weekly order, Monday` | `Bulk ice cream for events` | `Orders for functions` |

***
### What each field means

- **Business name**: required, and shown in supplies, returns and reports.
- **Contact person / Phone**: who to call about deliveries or payments.
- **Customer type**: Supermarket, Shop, Restaurant, Hotel, Caterer, Distributor or Other. Used to filter and to see which kind of customer buys most (fits the tagline *"Supplies for all Functions"*).
- **Location / area**: helps plan delivery routes.
- **Address / Remarks**: delivery address and notes like order days.
- **Active**: off hides them from new supplies but keeps history.

***
### Row actions

- **Profile & history** (eye): number of **supplies**, total **units** and **value** supplied, which products they take, and **returns** from them.
- **Edit / Deactivate**: Owner only. There's no delete, so sales history stays complete.

*Point to tell the client:* open a customer and see their whole buying history, which helps you spot your best customers.

# Step 7: Freezers & Storage
### What this module is for
Frozen food spoils if a freezer warms up. This module:

1. Lists every **freezer, chiller or cold room**, with its **safe temperature range**.
2. Shows **which stock is in which freezer** (units, batches, value).
3. Keeps a **temperature log**, and raises a **critical alert** when a reading is out of range.
4. Records **transfers** of stock between freezers.

*For the client:* "If Freezer 2 gets too warm, the app warns you before the ice cream melts, and you know exactly which batches are inside."

***
### Tab: Freezers & locations, then **Add location**
| Field | Location 1 | Location 2 | Location 3 |
|---|---|---|---|
| Name | `Freezer 1 – Ice Cream` | `Freezer 2 – Frozen Veg` | `Chiller 1 – Paneer & Curd` |
| Type | Freezer | Freezer | Chiller |
| Capacity (units) | `500` | `400` | `200` |
| Min temp (°C) | `-25` | `-22` | `0` |
| Max temp (°C) | `-18` | `-15` | `5` |
| Description | `Deep freezer for ice cream` | `Nuggets, patties, veg alternatives` | `Paneer, curd, cheese` |
| Active | On | On | On |

- **Name**: how staff identify it.
- **Type**: Freezer, Chiller, Cold room or Dry store.
- **Capacity**: the most units it holds. The stock tab shows *used / capacity*, e.g. 120 / 500.
- **Min / Max temp**: the safe range. **Min must be lower than max**, or the form stops you. Ice cream needs −18°C or colder, and paneer 0–5°C.

***
### Tab: Temperature log, then **Record temperature**
| Field | Reading 1 | Reading 2 |
|---|---|---|
| Freezer | Freezer 1 – Ice Cream | Freezer 2 – Frozen Veg |
| Temperature (°C) | `-20` | `-10` |
| Date & time | now | now |
| Remarks | `Morning check` | `Door left open` |

Reading 1 shows **OK**. Reading 2 is warmer than −15, so it shows in red as **Out of range**, and the Owner gets a **critical notification**. Staff can record readings too (when allowed). Each reading saves who recorded it and when.

***
### Other tabs

- **Location-wise stock**: one card per freezer with units, batches, value (Owner only) and the products inside. It's empty now and fills up after stock-in.
- **Transfers**: move units of a batch from one freezer to another (e.g. 10 packs from Freezer 1 to Freezer 2). The app updates both places and logs who did it. Try this after you add stock.

*Point to tell the client:* daily temperature checks become a digital record, which is useful for food-safety inspections and for proving goods were stored correctly.

# Step 8: Opening Stock (Stock In)
### What this step is for
The **Inventory** screen shows the live stock of every product. It's empty until you record what's physically in the godown. You add stock as **batches**: one batch is one lot of a product with its **own expiry date**. The same ice cream bought on two dates is two batches with two expiries. That's how FrostGuard knows **which cartons expire first**.

*For the client:* "Every lot is tracked with its expiry, so nothing gets forgotten at the back of the freezer."

Two ways in:

- **Import opening stock**: an Excel template, for many items at once.
- **Record stock-in**: opens Stock Operations → Stock In, one batch at a time. **Use this now.**

***
### Add four batches
| Field | Batch 1 | Batch 2 | Batch 3 | Batch 4 |
|---|---|---|---|---|
| Product | Kesar Pista Family Pack 1 L | Kesar Pista Family Pack 1 L | Veg Nuggets 500 g | Malai Paneer 1 kg |
| Batch number | `B001` | `B002` | `N001` | `P001` |
| Quantity | `10` | `50` | `25` | `20` |
| Supplier | Vadilal International Ltd. | Vadilal International Ltd. | Vadilal International Ltd. | Godavari Dairy Products |
| Storage location | Freezer 1 – Ice Cream | Freezer 1 – Ice Cream | Freezer 2 – Frozen Veg | Chiller 1 – Paneer & Curd |
| Purchase price per unit (₹) | `300` | `300` | `120` | `280` |
| Manufacturing date | `05-07-2026` | `01-12-2026` | `20-11-2026` | `12-12-2026` |
| Received date | today (14-12-2026) | today | today | today |
| Expiry date | `05-01-2027` | `30-06-2027` | `31-05-2027` | `20-12-2026` |
| Invoice reference | `VIL/2026/4521` | `VIL/2026/4521` | `VIL/2026/4522` | `GDP-118` |
| Remarks | `Old stock` | `Fresh arrival` | | `Short shelf life` |

After each save, a message like *"Batch B001 received: 10 Pack of Kesar Pista…"* appears.

***
### What each field means

- **Batch number**: the lot code printed on the carton. Required.
- **Quantity**: units received, in the product's unit.
- **Supplier**: who sent it, used later for supplier returns.
- **Storage location**: which freezer it goes into, so it shows on that freezer's card.
- **Purchase price per unit**: the actual cost of *this* lot (prices can change between deliveries). **Owner only.** Staff entries use the product's price automatically.
- **Manufacturing / Received / Expiry date**: expiry **must be after** the received date. Expiry drives every alert.
- **Invoice reference**: the supplier's bill number, for matching with accounts.

***
### What you'll see after saving

- **Inventory**: Kesar Pista **60** (2 batches), Paneer **20 kg**, Nuggets **25**, shown as **Low stock** because 25 is below the minimum of 30.
- **Expiry alerts**: Paneer P001 (6 days left, the **7-day** alert) and Kesar B001 (22 days left, the **30-day** alert).
- **Freezer cards** now show units and value.

Then click **Next** for Batches & expiry.

# Step 9: Batches & Expiry Monitoring
## A. Batches screen
**Purpose:** a list of every lot received, each tracked separately with its own quantity, expiry and freezer.

### Columns, with what you should see now
| Batch | Available | Expiry | Location | Unit cost* | Risk | Status |
|---|---|---|---|---|---|---|
| Malai Paneer · P001 | 20 kg | 20-12-2026 (6 days) | Chiller 1 | ₹280 | **High** | Active |
| Kesar Pista · B001 | 10 | 05-01-2027 (22 days) | Freezer 1 | ₹300 | **Medium** | Active |
| Veg Nuggets · N001 | 25 | 31-05-2027 | Freezer 2 | ₹120 | Low | Active |
| Kesar Pista · B002 | 50 | 30-06-2027 | Freezer 1 | ₹300 | Low | Active |

*Unit cost is shown to the Owner only. The table also has **Received** qty and **Received on**. Hover over the **Risk** chip to see the reason, e.g. *"6 day(s) left (high-risk limit 7 days) – 20 kg in Chiller 1"*.

**Filters:** Product, Location, Risk, Status. **Show depleted batches** also lists batches that have run out (quantity 0).

### Row actions

- **History** (everyone): every movement of that batch (stock-in, supply, transfer, wastage).
- **Assign location** (Owner): moves the *whole* batch to another freezer. For part of a batch, use Storage → Transfer.
- **Edit batch** (Owner): batch number, status, manufacturing date, expiry date, unit cost, supplier, remarks. **Quantity can't be edited here.** It changes only through adjustment, wastage or audit, so every unit stays accounted for.

### Status meanings

- **Active**: can be supplied.
- **Blocked**: held back, e.g. damaged packs. It can't be supplied.
- **Quarantine**: kept aside for checking, e.g. after a temperature breach. It can't be supplied.
- **Depleted**: all units gone (set automatically).

*Try it:* Edit **B002**, set Status to **Blocked**, and save. Inventory now shows 50 as **Blocked** and only 10 as **Sellable**. Set it back to **Active** afterwards.

***
## B. Expiry Monitoring screen
**Purpose:** a single place to see what needs to be sold or removed first.

**Top cards:** Expiring soon (within 30 days) **2** · Expiring today **0** · Expired **0** · High/critical risk **1**.

**Tabs:** Upcoming · Today · Expired · Risk. Columns: product · batch, quantity, expiry, **days left** (red when 7 or fewer), location, **Exposure** (₹ value at risk, Owner only), risk, reason.

### How risk is decided (editable in Settings)
| Risk | Rule |
|---|---|
| **Critical** | Expired or expires today. **Blocked from supply automatically.** |
| **High** | 7 days or fewer left, *or* a Medium batch worth ≥ ₹25,000 or ≥ 100 units |
| **Medium** | 30 days or fewer left |
| **Low** | More than 30 days |

**Alerts:** notifications go out at **30, 15, 7 and 3 days** and on expiry day. Here Paneer P001 has already triggered its 7-day alert. Check the bell icon.

***
### Point to tell the client
"Every morning, open Expiry Monitoring. It tells you exactly which lot to push first and how many rupees are at risk. Expired stock can never go out to a customer by mistake."

Click **Next** for Staff accounts, the last step.

# Step 10: Staff Accounts
## Purpose
Create staff logins and choose **exactly what each person can do**. Staff get in two ways:

1. **Owner adds them** (Add staff), with a temporary password.
2. **They sign up themselves** at `/register` → the account is **locked until you approve it**.

***
## A. Add staff (Owner creates the login)
Click **Add staff** and fill in:

| Field | Sample | Rule |
|---|---|---|
| Full name | `Ravi Kumar` | required |
| Username | `ravi_staff` | 3–60 letters, numbers, `.` `_` `-` |
| Temporary password | `Ravi@2026` | 8+ characters with a letter and a number. **Must be changed at first login.** |
| Phone | `98480 12345` | optional |
| Email | `ravi@example.com` | optional |
| Permissions | leave the defaults | see the list below |

Click **Create account**.

### The 15 permissions
| Ticked by default | Off by default (give only if trusted) |
|---|---|
| View products & categories | Record stock-in |
| Search / view current stock | Override FEFO (manual batches) |
| View batch details | View suppliers |
| View expiry alerts | Download operational reports |
| Record stock-out (supplies) | |
| View stock movements | |
| Report wastage | |
| Record customer returns | |
| View customers | |
| View storage locations | |
| Record freezer temperatures | |

**Whatever is ticked, staff can never** delete products or batches, change prices or minimum stock, see profit & loss, manage users, change settings, or approve anything. Those stay Owner-only.

***
## B. Self sign-up + approval

1. Log out, open `localhost:5173/register` → **Staff** → name `Suresh Babu`, username `suresh`, password `Suresh@2026`, phone `99887 66554`.
2. Suresh tries to log in: he's **blocked, waiting for approval**.
3. Log back in as Owner. A yellow banner says *"1 staff sign-up is waiting for your approval: Suresh Babu."*
4. On his row, click **Approve** (person ✓), tick permissions, then **Approve & give access**. He can sign in right away.
   Or click **Reject**: the request is removed.

***
## Table & row actions
**Columns:** Name (@username), Phone, Permissions (chips), Status (*Active / Inactive / Waiting for approval*), Last login. Filter by Active/Inactive.

| Action | What it does |
|---|---|
| **Edit** | Full name, phone, email |
| **Permissions** (key) | Tick or untick what they can do. Takes effect on their next action. |
| **Reset password** | Set a new temporary password (when they forget it) |
| **Deactivate / Activate** | Cut or restore access immediately. History is kept, nothing is deleted. |

*Try it:* log in as `ravi_staff`, change the password, and see that the menu has **no** Financials, Settings or Staff, and that prices are greyed out.

***
### Point to tell the client
"Each worker gets their own login, so every supply, wastage and temperature entry shows **who did it**. If someone leaves, one click blocks them, and their history stays."
