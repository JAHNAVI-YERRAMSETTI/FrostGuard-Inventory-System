import puppeteer from 'puppeteer-core';
const B = 'http://127.0.0.1:5173', API = 'http://127.0.0.1:2017';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const MOBILE = process.argv[2] === 'mobile';
const sfx = String(Date.now() % 100000);
const out = [];
const log = (s) => { out.push(s); };
const browser = await puppeteer.launch({ executablePath: '/usr/bin/chromium', args: ['--no-sandbox', '--no-proxy-server'] });
async function fresh() {
  const ctx = await browser.createBrowserContext();
  const p = await ctx.newPage();
  await p.setViewport(MOBILE ? { width: 390, height: 844, isMobile: true } : { width: 1400, height: 900 });
  p.on('pageerror', (e) => log('PAGEERROR ' + e.message));
  return p;
}
async function typeLabel(p, label, val) {
  const h = await p.evaluateHandle((l) => [...document.querySelectorAll('input')].find((i) => (i.closest('.MuiFormControl-root')?.querySelector('label')?.innerText || '').replace(' *', '').trim() === l), label);
  const el = h.asElement(); if (!el) throw new Error('no field ' + label);
  await el.focus(); await el.type(val);
}
const clickText = (p, re) => p.evaluate((src) => { const b = [...document.querySelectorAll('button, a')].find((x) => x.offsetWidth && new RegExp(src, 'i').test(x.innerText.trim())); if (b) { b.click(); return b.innerText.trim(); } return null; }, re.source);
const alertText = (p) => p.evaluate(() => [...document.querySelectorAll('.MuiAlert-message')].map((e) => e.innerText).join(' | '));
async function login(p, u, pw) {
  await p.goto(B + '/login', { waitUntil: 'networkidle0' });
  await typeLabel(p, 'Username', u); await typeLabel(p, 'Password', pw);
  await clickText(p, /^sign in$/); await sleep(1800);
  return p.url().replace(B, '') + ' | ' + (await alertText(p));
}
async function register(p, role, d) {
  await p.goto(B + '/register', { waitUntil: 'networkidle0' }); await sleep(400);
  await clickText(p, new RegExp('^' + role + '$'));
  await typeLabel(p, 'Full name', d.name); await typeLabel(p, 'Username', d.user); await typeLabel(p, 'Phone', '9885790659');
  await typeLabel(p, 'Email', d.user + '@example.com'); await typeLabel(p, 'Password', d.pw); await typeLabel(p, 'Confirm password', d.pw);
  await clickText(p, /^(register business owner|request staff account)$/); await sleep(2500);
  return p.url().replace(B, '') + ' | ' + (await alertText(p)) + ' | ' + (await p.evaluate(() => document.querySelector('h5')?.innerText));
}

// 0. validation: mismatched passwords
let p = await fresh();
await p.goto(B + '/register', { waitUntil: 'networkidle0' }); await sleep(300);
await clickText(p, /^register business owner$/); await sleep(300);
log('0 empty submit errors: ' + (await p.evaluate(() => [...document.querySelectorAll('.Mui-error.MuiFormHelperText-root')].map((e) => e.innerText).join('; '))));
log('0 login page has create-account link: ' + !!(await (async () => { await p.goto(B + '/login', { waitUntil: 'networkidle0' }); return p.evaluate(() => [...document.querySelectorAll('a')].some((a) => /create an account/i.test(a.innerText))); })()));

// 1. owner registers
const owner = { name: 'Meenakshi Owner', user: 'sme_owner' + sfx, pw: 'Fresh@2026' };
log('1 owner register: ' + (await register(p, 'owner', owner)));
const ownerPage = p;
// demo data gone?
const tok = await ownerPage.evaluate(() => localStorage.getItem('fg_token'));
const prods = await (await fetch(API + '/api/products', { headers: { Authorization: 'Bearer ' + tok } })).json();
log('1 products after fresh start: ' + (Array.isArray(prods) ? prods.length : JSON.stringify(prods).slice(0, 100)));

// 2. second owner blocked
const r2 = await fetch(API + '/api/auth/register/owner', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ fullName: 'X', username: 'x' + sfx, email: 'x@x.com', password: 'Fresh@2026' }) });
log('2 second owner: ' + r2.status + ' ' + (await r2.text()).slice(0, 160));

// 3. demo owner login disabled
let q = await fresh();
log('3 demo owner login: ' + (await login(q, 'owner', 'Owner@123')));

// 4. staff registers (owner toggle disabled?)
await q.goto(B + '/register', { waitUntil: 'networkidle0' }); await sleep(400);
log('4 owner toggle disabled: ' + (await q.evaluate(() => [...document.querySelectorAll('button')].find((b) => b.innerText.trim() === 'Owner')?.disabled)));
const staff = { name: 'Ravi Staff', user: 'ravi' + sfx, pw: 'Staff@2026' };
log('4 staff register: ' + (await register(q, 'staff', staff)));
// duplicate username
const r4 = await fetch(API + '/api/auth/register/staff', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ fullName: 'Dup', username: staff.user, password: 'Staff@2026' }) });
log('4 duplicate username: ' + r4.status + ' ' + (await r4.text()).slice(0, 120));

// 5. staff login before approval
log('5 staff login before approval: ' + (await login(q, staff.user, staff.pw)));

// 6. owner approves in UI
await ownerPage.goto(B + '/app/users', { waitUntil: 'networkidle0' }); await sleep(800);
log('6 pending banner: ' + (await alertText(ownerPage)).slice(0, 200));
await ownerPage.evaluate(() => document.querySelector('button[aria-label="Approve"]')?.click()); await sleep(800);
await ownerPage.evaluate(() => document.querySelector('.MuiDialog-root button[type="submit"]')?.click()); await sleep(1500);
log('6 after approve: ' + (await ownerPage.evaluate(() => [...document.querySelectorAll('.MuiSnackbar-root')].map((e) => e.innerText).join(' | '))));
const nres = await (await fetch(API + '/api/notifications', { headers: { Authorization: 'Bearer ' + tok } })).text();
log('6 owner notified: ' + /staff sign-up/i.test(nres));

// 7. staff login after approval
log('7 staff login after approval: ' + (await login(q, staff.user, staff.pw)));

// 8. reject flow
const s2 = { name: 'Temp Person', user: 'temp' + sfx, pw: 'Temp@2026' };
let z = await fresh(); log('8 second staff register: ' + (await register(z, 'staff', s2)).slice(0, 120));
await ownerPage.goto(B + '/app/users', { waitUntil: 'networkidle0' }); await sleep(800);
await ownerPage.evaluate(() => document.querySelector('button[aria-label="Reject"]')?.click()); await sleep(600);
await clickText(ownerPage, /^reject$/); await sleep(1500);
log('8 after reject login: ' + (await login(z, s2.user, s2.pw)));

// 9. owner logs in again with own password
let w = await fresh(); log('9 owner re-login: ' + (await login(w, owner.user, owner.pw)));
await browser.close();
console.log(out.join('\n'));
