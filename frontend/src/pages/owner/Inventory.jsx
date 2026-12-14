import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Box, Button, Typography, Drawer, IconButton, Divider, Stack } from '@mui/material';
import WarehouseIcon from '@mui/icons-material/WarehouseOutlined';
import CloseIcon from '@mui/icons-material/Close';
import UploadFileIcon from '@mui/icons-material/UploadFileOutlined';
import { PageHeader, StatusChip, KeyValue, Loading } from '../../components/Common';
import DataTable from '../../components/DataTable';
import ProductImage from '../../components/CategoryArt';
import useApi from '../../hooks/useApi';
import { useAuth } from '../../context/AuthContext';
import { ImportDialog } from './Products';
import { money, number, qty, date, daysText } from '../../utils/format';

function ProductBatches({ product, onClose }) {
  const { data, loading } = useApi(product ? '/api/inventory/batches' : null, product ? { productId: product.productId } : null, { initial: [] });
  return (
    <Drawer anchor="right" open={!!product} onClose={onClose} PaperProps={{ sx: { width: { xs: '100%', sm: 460 } } }}>
      {product && <Box sx={{ p: 2.5 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
          <Typography variant="h6">{product.name}</Typography><IconButton onClick={onClose}><CloseIcon /></IconButton>
        </Box>
        <KeyValue items={[['Code', product.code], ['Category', product.category], ['Sellable', qty(product.sellableQuantity, product.unit)], ['Minimum', qty(product.minStock, product.unit)],
          ['Expired', qty(product.expiredQuantity, product.unit)], ['Blocked / quarantine', qty(product.blockedQuantity, product.unit)], ['Nearest expiry', date(product.nearestExpiry)], ['Status', <StatusChip value={product.status} />]]} />
        <Divider sx={{ my: 2 }} />
        <Typography variant="subtitle2" sx={{ mb: 1 }}>Batches (earliest expiry first)</Typography>
        {loading ? <Loading minHeight={100} /> : data.length === 0 ? <Typography variant="body2" color="text.secondary">No batches with stock.</Typography> : (
          <Stack divider={<Divider />}>{data.map((b) => (
            <Box key={b.id} sx={{ py: 1.25 }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between' }}><Typography variant="body2" fontWeight={600}>{b.batchNumber}</Typography><StatusChip value={b.risk} /></Box>
              <Typography variant="caption" color="text.secondary">{qty(b.availableQuantity, b.unit)} · {daysText(b.daysToExpiry)} ({date(b.expiryDate)}) · {b.locationName || 'Unassigned'}</Typography>
            </Box>))}</Stack>
        )}
      </Box>}
    </Drawer>
  );
}

export default function Inventory() {
  const { isOwner } = useAuth();
  const [sp] = useSearchParams();
  const nav = useNavigate();
  const { data, loading, error, reload } = useApi('/api/inventory/stock', null, { initial: [] });
  const [sel, setSel] = useState(null);
  const [imp, setImp] = useState(false);
  const cats = [...new Set((data || []).map((r) => r.category))].filter(Boolean);
  const initialStatus = sp.get('status') === 'LOW' ? 'NOT_OK' : '';
  return (
    <>
      <PageHeader title="Inventory" subtitle="Available stock is the sum of sellable (unexpired, active) batch quantities" icon={<WarehouseIcon />}
        actions={isOwner && <>
          <Button variant="outlined" startIcon={<UploadFileIcon />} onClick={() => setImp(true)}>Import opening stock</Button>
          <Button variant="contained" onClick={() => nav('/app/stock?tab=in')}>Record stock-in</Button>
        </>} />
      <DataTable loading={loading} error={error} onRetry={reload} rows={data} rowKey="productId" searchKeys={['name', 'code', 'brand', 'category']} searchPlaceholder="Search product or code…"
        initialFilters={{ status: initialStatus }} onRowClick={setSel}
        filters={[
          { key: 'category', label: 'Category', options: cats.map((c) => ({ value: c, label: c })) },
          { key: 'status', label: 'Stock status', options: [{ value: 'IN_STOCK', label: 'In stock' }, { value: 'LOW_STOCK', label: 'Low stock' }, { value: 'OUT_OF_STOCK', label: 'Out of stock' }, { value: 'NOT_OK', label: 'Low or out' }],
            test: (r, v) => (v === 'NOT_OK' ? r.status !== 'IN_STOCK' : r.status === v) },
        ]}
        columns={[
          { key: 'name', label: 'Product', mobile: 'title', render: (r) => <Box sx={{ display: 'flex', gap: 1.25, alignItems: 'center' }}><ProductImage imageUrl={r.imageUrl} imageKey={r.categoryImageKey} size={36} /><Box><Typography variant="body2" fontWeight={600}>{r.name}</Typography><Typography variant="caption" color="text.secondary">{r.code} · {r.category}</Typography></Box></Box> },
          { key: 'sellableQuantity', label: 'Sellable', align: 'right', render: (r) => <b>{qty(r.sellableQuantity, r.unit)}</b> },
          { key: 'minStock', label: 'Minimum', align: 'right', render: (r) => number(r.minStock) },
          { key: 'expiredQuantity', label: 'Expired', align: 'right', render: (r) => (r.expiredQuantity ? <Typography variant="body2" color="error.main">{number(r.expiredQuantity)}</Typography> : 0) },
          { key: 'blockedQuantity', label: 'Blocked', align: 'right', mobile: 'hide' },
          { key: 'batchCount', label: 'Batches', align: 'right', mobile: 'hide' },
          { key: 'nearestExpiry', label: 'Nearest expiry', render: (r) => date(r.nearestExpiry) },
          ...(isOwner ? [{ key: 'stockValue', label: 'Value', align: 'right', render: (r) => money(r.stockValue) }] : []),
          { key: 'status', label: 'Status', render: (r) => <StatusChip value={r.status} /> },
        ]}
        empty={{ title: 'No stock yet', message: 'Record a purchase or stock-in to see available quantities here.' }} />
      <ProductBatches product={sel} onClose={() => setSel(null)} />
      <ImportDialog open={imp} onClose={() => setImp(false)} type="opening-stock" title="Import opening stock from Excel" onDone={reload} />
    </>
  );
}
