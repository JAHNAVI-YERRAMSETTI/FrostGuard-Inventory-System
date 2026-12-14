import puppeteer from 'puppeteer-core';
const B = 'http://127.0.0.1:5173', API = 'http://127.0.0.1:2017';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const tok = async (u, p) => (await (await fetch(API + '/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username: u, password: p }) })).json()).token;
const MOBILE = process.argv[2] === 'mobile';
const browser = await puppeteer.launch({ executablePath: '/usr/bin/chromium', args: ['--no-sandbox', '--no-proxy-server'] });
const out = [];
async function session(user, pass) {
  const p = await browser.newPage();
  await p.setViewport(MOBILE ? { width: 390, height: 844, isMobile: true } : { width: 1400, height: 900 });
  const errs = [];
  p.on('pageerror', (e) => errs.push('PAGEERROR ' + e.message));
  p.on('response', async (r) => { if (r.url().includes('/api/') && r.status() >= 400) { let b = ''; try { b = (await r.text()).slice(0, 160); } catch { } errs.push(`HTTP ${r.status()} ${r.request().method()} ${r.url().replace(API, '').replace(B, '')} ${b}`); } });
  const t = await tok(user, pass);
  await p.evaluateOnNewDocument((x) => localStorage.setItem('fg_token', x), t);
  return { p, errs };
}
const toasts = (p) => p.evaluate(() => [...document.querySelectorAll('.MuiSnackbar-root')].map((e) => e.innerText.trim()).join(' || '));
async function clickAria(p, label) { const ok = await p.evaluate((l) => { const b = [...document.querySelectorAll('button')].find((x) => x.offsetWidth && (x.getAttribute('aria-label') === l || x.closest('[aria-label="' + l + '"]') || x.parentElement?.getAttribute('aria-label') === l)); if (b && !b.disabled) { b.click(); return true; } return false; }, label); return ok; }
async function clickText(p, re, scope = 'body') { return p.evaluate((src, sc) => { const r = new RegExp(src, 'i'); const b = [...document.querySelectorAll(sc + ' button')].find((x) => x.offsetWidth && r.test(x.innerText.trim())); if (b && !b.disabled) { b.click(); return b.innerText.trim(); } return null; }, re.source, scope); }
async function step(name, fn, s) { s.errs.length = 0; try { const r = await fn(); await sleep(1200); out.push(`${name}: ${r ?? ''} | toast: ${(await toasts(s.p)).slice(0, 200)} | errs: ${[...new Set(s.errs)].join(' ## ').slice(0, 300)}`); } catch (e) { out.push(`${name}: SCRIPT ERROR ${e.message.slice(0, 150)}`); } }

const o = await session('owner', 'Owner@123');
const p = o.p;
// wastage approve
await step('wastage approve', async () => {
  await p.goto(B + '/app/wastage', { waitUntil: 'networkidle0' }); await sleep(500);
  if (!(await clickAria(p, 'Approve'))) return 'no Approve button';
  await sleep(600);
  return 'approve clicked → ' + (await clickText(p, /^(approve|confirm|yes)/, '.MuiDialog-root'));
}, o);
await step('wastage reject', async () => {
  await p.goto(B + '/app/wastage', { waitUntil: 'networkidle0' }); await sleep(500);
  if (!(await clickAria(p, 'Reject'))) return 'no Reject button';
  await sleep(600);
  await p.evaluate(() => { const t = document.querySelector('.MuiDialog-root textarea, .MuiDialog-root input[type=text]'); if (t) { const s = Object.getOwnPropertyDescriptor(t.__proto__, 'value').set; s.call(t, 'Not damaged on check'); t.dispatchEvent(new Event('input', { bubbles: true })); } });
  return 'reject → ' + (await clickText(p, /^(reject|confirm|save|yes)/, '.MuiDialog-root .MuiDialogActions-root'));
}, o);
// return decide
await step('return inspect & decide', async () => {
  await p.goto(B + '/app/returns', { waitUntil: 'networkidle0' }); await sleep(500);
  if (!(await clickAria(p, 'Inspect & decide'))) return 'no decide button';
  await sleep(700);
  // pick first option in each empty select
  const sels = await p.$$('.MuiDialog-root div[aria-haspopup="listbox"]');
  for (const s of sels) { await s.evaluate((e) => e.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }))); await sleep(300); await p.evaluate(() => { const o = [...document.querySelectorAll('ul[role="listbox"] li[role="option"]')].find((x) => x.innerText && x.innerText !== 'None'); o && o.click(); }); await sleep(300); }
  await p.evaluate(() => document.querySelector('.MuiDialog-root button[type="submit"]').click());
  await sleep(1000);
  return 'dialog open after save: ' + !!(await p.$('.MuiDialog-root'));
}, o);
// audit complete
await step('audit count + complete', async () => {
  await p.goto(B + '/app/audits', { waitUntil: 'networkidle0' }); await sleep(500);
  if (!(await clickAria(p, 'Open'))) return 'no open audit';
  await sleep(800);
  const inputs = await p.$$('.MuiDialog-root input[type="number"]');
  if (inputs[0]) { await inputs[0].focus(); await inputs[0].type('1'); }
  const txt = await p.$$('.MuiDialog-root input[type="text"]');
  for (const t of txt) { const ph = await t.evaluate((e) => e.placeholder + e.closest('td,div')?.innerText); await t.focus(); await t.type('Count difference'); break; }
  const s1 = await clickText(p, /^save counts/, '.MuiDialog-root'); await sleep(1200);
  const t1 = await toasts(p);
  const s2 = await clickText(p, /^complete audit/, '.MuiDialog-root'); await sleep(800);
  const c = await clickText(p, /^(complete|confirm|yes)/, '.MuiDialog-root:last-of-type .MuiDialogActions-root');
  return `${s1} [${t1.slice(0, 80)}] → ${s2} → ${c}`;
}, o);
// settings save
await step('owner settings save', async () => {
  await p.goto(B + '/app/settings', { waitUntil: 'networkidle0' }); await sleep(500);
  return await clickText(p, /^save$/, 'main');
}, o);
// admin respond ticket
const a = await session('admin', 'Admin@123');
await step('admin respond ticket', async () => {
  await a.p.goto(B + '/admin/support', { waitUntil: 'networkidle0' }); await sleep(500);
  const r = await clickText(a.p, /^respond/, 'main'); if (!r) return 'no respond';
  await sleep(600);
  const ta = await a.p.$('.MuiDialog-root textarea'); await ta.focus(); await ta.type('Looked into it, fixed.');
  await (await a.p.$('.MuiDialog-root button[type="submit"]')).click(); await sleep(800);
  return 'dialog open: ' + !!(await a.p.$('.MuiDialog-root'));
}, a);
// reports download
await step('report pdf+excel download', async () => {
  const t = await tok('owner', 'Owner@123');
  const res = [];
  for (const f of ['pdf', 'xlsx']) { const r = await fetch(API + `/api/reports/current-stock?format=${f}`, { headers: { Authorization: 'Bearer ' + t } }); res.push(`${f}:${r.status}:${(await r.arrayBuffer()).byteLength}b`); }
  return res.join(' ');
}, o);
await browser.close();
console.log(out.join('\n'));
