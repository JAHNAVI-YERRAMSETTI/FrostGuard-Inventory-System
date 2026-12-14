# Browser tests (Puppeteer)
Needs backend on 2017, frontend on 5173 and Chromium at /usr/bin/chromium.
```
cd tests/e2e && npm install
node run.mjs                 # opens every page for admin/owner/staff, desktop + phone
node forms.mjs owner         # fills and submits every Owner form (add "mobile" for phone size)
node forms.mjs staff
node forms.mjs admin
node actions.mjs             # approvals: wastage approve/reject, return decision, audit complete, ticket reply, report download
```
