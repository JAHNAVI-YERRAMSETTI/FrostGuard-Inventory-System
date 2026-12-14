import puppeteer from 'puppeteer-core';
process.env.NO_PROXY='*';
const B = 'http://localhost:5173';
const tok = async (u, p) => (await (await fetch('http://localhost:2017/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username: u, password: p }) })).json()).token;
const routes = {
  owner: ['/app', '/app/products', '/app/categories', '/app/inventory', '/app/inventory?status=LOW', '/app/batches', '/app/stock?tab=in', '/app/stock?tab=out', '/app/stock?tab=supplies', '/app/stock?tab=movements', '/app/stock?tab=adjust', '/app/purchases', '/app/expiry', '/app/expiry?tab=risk', '/app/wastage', '/app/returns', '/app/customers', '/app/suppliers', '/app/storage', '/app/storage?tab=locations', '/app/storage?tab=temperature', '/app/storage?tab=transfers', '/app/analytics', '/app/financials', '/app/audits', '/app/reports', '/app/users', '/app/activity', '/app/notifications', '/app/settings', '/app/setup', '/app/profile', '/app/support', '/app/my-activity'],
  staff: ['/app', '/app/products', '/app/inventory', '/app/batches', '/app/stock?tab=out', '/app/stock?tab=in', '/app/stock?tab=movements', '/app/wastage', '/app/returns', '/app/expiry', '/app/storage?tab=temperature', '/app/customers', '/app/reports', '/app/my-activity', '/app/profile'],
  admin: ['/admin', '/admin/users', '/admin/roles', '/admin/settings', '/admin/health', '/admin/logs', '/admin/activity', '/admin/support', '/admin/profile'],
};
const creds = { owner: ['owner', 'Owner@123'], staff: ['staff', 'Staff@123'], admin: ['admin', 'Admin@123'] };
const browser = await puppeteer.launch({ executablePath: '/usr/bin/chromium', args: ['--no-sandbox', '--no-proxy-server'] });
const bad = [];
for (const [role, list] of Object.entries(routes)) {
  const t = await tok(...creds[role]);
  for (const mobile of [false, true]) {
    const page = await browser.newPage();
    await page.setViewport(mobile ? { width: 390, height: 844, isMobile: true } : { width: 1400, height: 900 });
    const errs = [];
    page.on('pageerror', (e) => errs.push('PAGEERROR ' + e.message));
    page.on('console', (m) => { if (m.type() === 'error' && !/Warning:|DevTools|status of 4\d\d/.test(m.text())) errs.push('CONSOLE ' + m.text().slice(0, 200)); });
    page.on('response', (r) => { if (r.url().includes('/api/') && r.status() >= 400) errs.push(`HTTP ${r.status()} ${r.url().replace(B, '')}`); });
    await page.evaluateOnNewDocument((x) => localStorage.setItem('fg_token', x), t);
    for (const r of list) {
      errs.length = 0;
      await page.goto(B + r, { waitUntil: 'networkidle0' }).catch((e) => errs.push('NAV ' + e.message));
      for (let i = 0; i < 20; i++) { const l = await page.evaluate(() => /Loading…|Checking your session/.test(document.body.innerText)); if (!l) break; await new Promise((res) => setTimeout(res, 250)); }
      if (await page.evaluate(() => /Loading…|Checking your session/.test(document.body.innerText))) errs.push('STUCK loading');
      if (await page.evaluate(() => /Access restricted|Sign in to FrostGuard/i.test(document.body.innerText))) errs.push('restricted/login shown');
      const txt = await page.evaluate(() => document.body.innerText);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 2);
      if (!txt || txt.length < 40) errs.push('BLANK page');
      if (mobile && overflow) errs.push('horizontal overflow');
      if (errs.length) bad.push(`${role}${mobile ? ' (mobile)' : ''} ${r}: ${[...new Set(errs)].join(' | ')}`);
      if (!mobile && ['/app', '/app/stock?tab=out', '/app/reports', '/app/financials'].includes(r) && role === 'owner') await page.screenshot({ path: `shot_${r.replace(/[^a-z]/g, '_')}.png` });
    }
    if (role === 'owner' && mobile) await page.screenshot({ path: 'shot_mobile_last.png' });
    await page.close();
  }
}
await browser.close();
console.log(bad.length ? bad.join('\n') : 'ALL ROUTES CLEAN');
