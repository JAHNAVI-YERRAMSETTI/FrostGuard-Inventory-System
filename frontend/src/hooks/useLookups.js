import useApi from './useApi';

/** Reference lists used by forms (products, customers, suppliers, locations, categories, units). Pass the keys you need. */
const URLS = {
  products: '/api/products', categories: '/api/categories', units: '/api/units', customers: '/api/customers',
  suppliers: '/api/suppliers', locations: '/api/locations',
};

export default function useLookups(...keys) {
  const has = (k) => keys.includes(k);
  const p = useApi(has('products') ? URLS.products : null, null, { initial: [], immediate: has('products') });
  const c = useApi(has('categories') ? URLS.categories : null, null, { initial: [], immediate: has('categories') });
  const u = useApi(has('units') ? URLS.units : null, null, { initial: [], immediate: has('units') });
  const cu = useApi(has('customers') ? URLS.customers : null, null, { initial: [], immediate: has('customers') });
  const s = useApi(has('suppliers') ? URLS.suppliers : null, null, { initial: [], immediate: has('suppliers') });
  const l = useApi(has('locations') ? URLS.locations : null, null, { initial: [], immediate: has('locations') });
  const opt = (list, lbl, activeOnly = true) => (list || []).filter((x) => !activeOnly || x.active !== false).map((x) => ({ value: x.id, label: lbl(x), raw: x }));
  return {
    products: p.data || [], categories: c.data || [], units: u.data || [], customers: cu.data || [], suppliers: s.data || [], locations: l.data || [],
    productOpts: opt(p.data, (x) => `${x.name} (${x.code})`),
    categoryOpts: opt(c.data, (x) => x.name),
    unitOpts: opt(u.data, (x) => `${x.name} (${x.abbreviation})`, false),
    customerOpts: opt(cu.data, (x) => x.businessName),
    supplierOpts: opt(s.data, (x) => x.name),
    locationOpts: opt(l.data, (x) => x.name),
    reload: () => { p.reload(); c.reload(); u.reload(); cu.reload(); s.reload(); l.reload(); },
  };
}
