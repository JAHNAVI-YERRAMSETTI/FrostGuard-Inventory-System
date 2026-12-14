const inr = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 });
const num = new Intl.NumberFormat('en-IN');

export const money = (v) => (v === null || v === undefined || v === '' ? '—' : inr.format(Number(v)));
export const qty = (v, unit) => (v === null || v === undefined ? '—' : `${num.format(Number(v))}${unit ? ' ' + unit : ''}`);
export const number = (v) => (v === null || v === undefined ? '—' : num.format(Number(v)));

export function date(v) {
  if (!v) return '—';
  const d = new Date(v.length === 10 ? v + 'T00:00:00' : v);
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}
export function dateTime(v) {
  if (!v) return '—';
  return new Date(v).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}
export const today = () => new Date().toLocaleDateString('en-CA');
export const daysAgo = (n) => { const d = new Date(); d.setDate(d.getDate() - n); return d.toLocaleDateString('en-CA'); };
export const monthStart = () => { const d = new Date(); d.setDate(1); return d.toLocaleDateString('en-CA'); };
export const nowLocal = () => { const d = new Date(); d.setSeconds(0, 0); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16); };

export const label = (s) => (s ? String(s).replace(/_/g, ' ').toLowerCase().replace(/^\w/, (c) => c.toUpperCase()) : '—');

export function daysText(d) {
  if (d === null || d === undefined) return '—';
  if (d < 0) return `Expired ${-d}d ago`;
  if (d === 0) return 'Expires today';
  return `${d} day${d === 1 ? '' : 's'} left`;
}

/** colour for status / risk labels */
export function tone(value) {
  const v = String(value || '').toUpperCase();
  if (['CRITICAL', 'EXPIRED', 'OUT_OF_STOCK', 'REJECTED', 'ERROR', 'CANCELLED', 'BLOCKED', 'TODAY', 'DOWN'].includes(v)) return 'error';
  if (['HIGH', 'LOW_STOCK', 'PENDING', 'WARN', 'WARNING', 'QUARANTINE', 'SOON', 'OPEN', 'DRAFT', 'IN_PROGRESS'].includes(v)) return 'warning';
  if (['MEDIUM', 'INFO'].includes(v)) return 'info';
  if (['LOW', 'ACTIVE', 'IN_STOCK', 'APPROVED', 'APPROVED_RESTOCK', 'COMPLETED', 'OK', 'UP', 'RESOLVED', 'CLOSED'].includes(v)) return 'success';
  return 'default';
}

export const WASTAGE_REASONS = ['EXPIRED', 'DAMAGED_PACKAGING', 'TEMPERATURE_DAMAGE', 'THAWED_SPOILED', 'MISSING_STOCK', 'OTHER'];
export const CUSTOMER_TYPES = ['SUPERMARKET', 'SHOP', 'RESTAURANT', 'HOTEL', 'CATERER', 'DISTRIBUTOR', 'OTHER'];
export const LOCATION_TYPES = ['FREEZER', 'CHILLER', 'COLD_ROOM', 'DRY_STORE'];
export const EXPENSE_CATEGORIES = ['ELECTRICITY', 'TRANSPORT', 'SALARY', 'RENT', 'MAINTENANCE', 'PACKAGING', 'OTHER'];
export const IMAGE_KEYS = [
  ['icecream', 'Ice cream'], ['paneer', 'Paneer / cheese'], ['curd', 'Curd / dairy'], ['plant', 'Plant-based'],
  ['veg', 'Frozen vegetarian'], ['meatalt', 'Meat alternative'], ['seafoodalt', 'Seafood alternative'],
  ['snacks', 'Burger / snacks'], ['other', 'Other / carton'],
];

export const PERM_LABELS = {
  PRODUCT_VIEW: 'View products & categories', STOCK_VIEW: 'Search / view current stock', BATCH_VIEW: 'View batch details',
  EXPIRY_VIEW: 'View expiry alerts', STOCK_IN: 'Record stock-in', STOCK_OUT: 'Record stock-out (supplies)',
  MANUAL_BATCH_SELECT: 'Override FEFO (manual batches)', MOVEMENT_VIEW: 'View stock movements', WASTAGE_REPORT: 'Report wastage',
  RETURN_RECORD: 'Record customer returns', CUSTOMER_VIEW: 'View customers', SUPPLIER_VIEW: 'View suppliers',
  STORAGE_VIEW: 'View storage locations', TEMPERATURE_RECORD: 'Record freezer temperatures', REPORT_VIEW: 'Download operational reports',
};
