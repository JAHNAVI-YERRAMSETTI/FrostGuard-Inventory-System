import puppeteer from 'puppeteer-core';
process.env.NO_PROXY = '*';
const B = 'http://127.0.0.1:5173';
const API = 'http://127.0.0.1:2017';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const tok = async (u, p) => (await (await fetch(API + '/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username: u, password: p }) })).json()).token;

const ROLE = process.argv[2] || 'owner';
const MOBILE = process.argv[3] === 'mobile';
const ONLY = process.argv[4];
const creds = { owner: ['owner', 'Owner@123'], staff: ['staff', 'Staff@123'], admin: ['admin', 'Admin@123'] };

// page → buttons that open forms (regex on button text)
const plans = {
  owner: [
    ['/app/products', /^(new product|add product)/i],
    ['/app/categories', /^(new|add) categor/i],
    ['/app/customers', /^(new|add) customer/i],
    ['/app/suppliers', /^(new|add) supplier/i],
    ['/app/storage?tab=locations', /^(new|add) (location|freezer|storage)/i],
    ['/app/storage?tab=temperature', /^(record|new|add).*(temperature|reading)/i],
    ['/app/storage?tab=transfers', /^(new|record) transfer/i],
    ['/app/stock?tab=in', null],
    ['/app/stock?tab=out', null],
    ['/app/stock?tab=adjust', /^new adjustment/i],
    ['/app/purchases', /^(new|record|add) purchase/i],
    ['/app/wastage', /^(report|new|record) wastage/i],
    ['/app/returns', /^(record|new) return/i],
    ['/app/audits', /^(new|start) (stock )?audit/i],
    ['/app/financials', /^(add|new|record) expense/i],
    ['/app/users', /^(new|add) staff/i],
    ['/app/support', /^new ticket/i],
    ['/app/settings', null],
  ],
  staff: [
    ['/app/stock?tab=in', null],
    ['/app/stock?tab=out', null],
    ['/app/wastage', /^(report|new|record) wastage/i],
    ['/app/returns', /^(record|new) return/i],
    ['/app/storage?tab=temperature', /^(record|new|add).*(temperature|reading)/i],
    ['/app/support', /^new ticket/i],
  ],
  admin: [
    ['/admin/users', /^new user/i],
    ['/admin/support', null],
    ['/admin/settings', null],
  ],
};

// smart fill all empty fields inside a root element
async function autofill(page, rootSel) {
  const report = [];
  const handles = await page.$$(`${rootSel} input, ${rootSel} textarea`);
  for (const h of handles) {
    const info = await h.evaluate((el) => {
      const lab = el.closest('.MuiFormControl-root')?.querySelector('label')?.innerText || el.getAttribute('aria-label') || el.placeholder || el.name || '';
      const vis = !!(el.offsetWidth || el.offsetHeight) && getComputedStyle(el).visibility !== 'hidden';
      return { type: el.type, value: el.value, lab, vis, disabled: el.disabled, readonly: el.readOnly, role: el.getAttribute('role'), auto: !!el.closest('.MuiAutocomplete-root'), hiddenSelect: el.classList.contains('MuiSelect-nativeInput'), aria: el.getAttribute('aria-hidden') };
    });
    if (!info.vis && !info.hiddenSelect) continue;
    if (info.disabled || info.readonly && !info.auto) continue;
    if (['checkbox', 'radio', 'file', 'hidden', 'submit'].includes(info.type)) continue;
    if (info.hiddenSelect) continue; // handled below
    const L = info.lab.toLowerCase();
    if (info.auto) {
      if (info.value) continue;
      try { await h.click(); } catch { await page.evaluate(() => document.activeElement?.blur()); await sleep(200); continue; } await sleep(250);
      const opt = await page.$('.MuiAutocomplete-popper li[role="option"]');
      if (opt) { await opt.click(); report.push(`auto:${info.lab}`); } else { await page.evaluate(() => document.activeElement?.blur()); report.push(`auto-empty:${info.lab}`); }
      await sleep(200);
      continue;
    }
    if (info.value) continue;
    let v = 'Test ' + Date.now().toString().slice(-5);
    if (info.type === 'number') v = /temp/.test(L) ? '-18' : /price|cost|rate|amount|value/.test(L) ? (/sell/.test(L) ? '400' : '300') : /min|reorder/.test(L) ? '5' : /max/.test(L) ? '100' : '3';
    else if (info.type === 'date') { const d = new Date(); if (/expir|best/.test(L)) d.setDate(d.getDate() + 90); else if (/manuf|mfg|production/.test(L)) d.setDate(d.getDate() - 5); v = d.toISOString().slice(0, 10); }
    else if (info.type === 'datetime-local') v = new Date(Date.now() - 3600e3).toISOString().slice(0, 16);
    else if (info.type === 'email' || /email/.test(L)) v = `t${Date.now() % 100000}@example.com`;
    else if (info.type === 'password' || /password/.test(L)) v = 'Test@1234';
    else if (/phone|mobile/.test(L)) v = '9876543210';
    else if (/username/.test(L)) v = 'u' + (Date.now() % 1000000);
    else if (/batch/.test(L)) v = 'TB' + (Date.now() % 100000);
    else if (/invoice|bill|reference/.test(L)) v = 'INV-' + (Date.now() % 100000);
    else if (/sku|code/.test(L)) v = 'SKU' + (Date.now() % 100000);
    else if (/temp/.test(L)) v = '-18';
    if (info.type === 'date' || info.type === 'datetime-local') {
      await h.evaluate((el, val) => { const s = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set; s.call(el, val); el.dispatchEvent(new Event('input', { bubbles: true })); }, v);
    } else { await h.focus(); await h.type(v); }
    report.push(`${info.lab}=${v}`);
  }
  // MUI selects
  const selects = await page.$$(`${rootSel} [role="combobox"].MuiSelect-select, ${rootSel} div[aria-haspopup="listbox"]`);
  for (const s of selects) {
    const st = await s.evaluate((el) => ({ txt: el.innerText.trim(), vis: !!(el.offsetWidth), dis: el.getAttribute('aria-disabled') === 'true', lab: el.closest('.MuiFormControl-root')?.querySelector('label')?.innerText || '' }));
    if (!st.vis || st.dis || (st.txt && st.txt !== '\u200b' && st.txt.length > 1)) continue;
    try { await s.click(); } catch { await page.evaluate(() => document.activeElement?.blur()); await sleep(200); try { await s.click(); } catch { continue; } } await sleep(250);
    const opts = await page.$$('ul[role="listbox"] li[role="option"]');
    let pick = null;
    for (const o of opts) { const t = await o.evaluate((e) => e.innerText.trim()); if (t && t !== 'None') { pick = o; break; } }
    if (pick) { await pick.click(); report.push(`select:${st.lab}`); } else await page.evaluate(() => document.activeElement?.blur());
    await sleep(200);
  }
  return report;
}

async function clickText(page, re, scope = 'body') {
  const btns = await page.$$(`${scope} button`);
  for (const b of btns) {
    const t = await b.evaluate((e) => (e.offsetWidth ? e.innerText.trim() : ''));
    if (t && re.test(t)) { const dis = await b.evaluate((e) => e.disabled); if (dis) return 'disabled'; await b.click(); return t; }
  }
  return null;
}

const browser = await puppeteer.launch({ executablePath: '/usr/bin/chromium', args: ['--no-sandbox', '--no-proxy-server'] });
const t = await tok(...creds[ROLE]);
const page = await browser.newPage();
await page.setViewport(MOBILE ? { width: 390, height: 844, isMobile: true } : { width: 1400, height: 900 });
const errs = [];
page.on('pageerror', (e) => errs.push('PAGEERROR ' + e.message));
page.on('response', async (r) => { if (r.url().includes('/api/') && r.status() >= 400 && r.request().method() !== 'GET') { let b = ''; try { b = (await r.text()).slice(0, 200); } catch { } errs.push(`HTTP ${r.status()} ${r.request().method()} ${r.url().replace(API, '').replace(B, '')} ${b}`); } });
page.on('dialog', (d) => d.accept());
await page.evaluateOnNewDocument((x) => localStorage.setItem('fg_token', x), t);

const results = [];
for (const [path, btnRe] of plans[ROLE]) {
  if (ONLY && !path.includes(ONLY)) continue;
  try {
  errs.length = 0;
  await page.goto(B + path, { waitUntil: 'networkidle0' });
  await sleep(500);
  let root = 'body';
  let opened = 'inline';
  if (btnRe) {
    opened = await clickText(page, btnRe, 'main');
    if (!opened) { results.push(`${path}: BUTTON NOT FOUND ${btnRe}`); continue; }
    await sleep(600);
    await page.evaluate(() => { const d = [...document.querySelectorAll('.MuiDialog-root')].pop(); if (d) d.setAttribute('data-fgt', '1'); });
    root = '.MuiDialog-root[data-fgt]';
    if (!(await page.$(root))) { results.push(`${path}: dialog did not open after "${opened}"`); continue; }
  } else root = 'main';
  let filled = await autofill(page, root);
  await sleep(500);
  filled = filled.concat(await autofill(page, root)); // dependent fields (batches after product)
  await sleep(300);
  const before = await page.evaluate(() => document.body.innerText.length);
  // submit
  let sub;
  if (root.startsWith('.MuiDialog')) {
    sub = await page.$(`${root} button[type="submit"]`);
    if (!sub) { const b = await page.$$(`${root} .MuiDialogActions-root button`); sub = b[b.length - 1]; }
  } else {
    const all = await page.$$('main button[type="submit"], main button.MuiButton-containedPrimary, main button.MuiButton-containedSecondary');
    sub = all[all.length - 1];
  }
  if (!sub) { results.push(`${path}: no submit button`); continue; }
  const subTxt = await sub.evaluate((e) => e.innerText.trim());
  await sub.click();
  await sleep(1800);
  // confirm dialogs
  const conf = await page.$('.MuiDialog-root:last-of-type .MuiDialogActions-root button:last-child');
  if (conf && root === 'main') { const tx = await conf.evaluate((e) => e.innerText); if (/confirm|yes|save|record|supply|submit|continue/i.test(tx)) { await conf.click(); await sleep(1500); } }
  const state = await page.evaluate((r) => {
    const toast = [...document.querySelectorAll('.MuiSnackbar-root, .MuiAlert-root')].map((e) => e.innerText.trim()).filter((x) => x && !/default\/demo password|Demo data is present/.test(x)).join(' || ');
    const dlgOpen = r.startsWith('.MuiDialog') ? !!document.querySelector('.MuiDialog-root') : false;
    const fieldErr = [...document.querySelectorAll('.Mui-error')].map((e) => e.closest('.MuiFormControl-root')?.querySelector('p, label')?.innerText).filter(Boolean);
    return { toast, dlgOpen, fieldErr: [...new Set(fieldErr)].slice(0, 6) };
  }, root);
  results.push(`${path} [${opened} → ${subTxt}] ${state.dlgOpen ? 'DIALOG STILL OPEN' : 'closed/ok'} | toast: ${state.toast.slice(0, 220)} | fieldErr: ${state.fieldErr.join('; ')} | errs: ${[...new Set(errs)].join(' ## ')} | filled: ${filled.join(', ').slice(0, 300)}`);
  if (state.dlgOpen) await page.keyboard.press('Escape');
  } catch (e) { results.push(`${path}: SCRIPT ERROR ${e.message.slice(0,150)}`); }
}
await browser.close();
console.log(results.join('\n'));
