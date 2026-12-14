import { useMemo, useState, useEffect } from 'react';
import {
  Box, Card, InputAdornment, MenuItem, Table, TableBody, TableCell, TableContainer, TableHead, TablePagination,
  TableRow, TableSortLabel, TextField, Typography, useMediaQuery, Divider, Stack,
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import { EmptyState, ErrorState, Loading } from './Common';

const getVal = (row, col) => (col.sort ? col.sort(row) : row[col.key]);

/**
 * Reusable table: search, sorting, select filters, pagination, status rendering and a separate
 * card layout on mobile (no horizontal scrolling on phones).
 */
export default function DataTable({
  columns, rows = [], loading, error, onRetry, rowKey = 'id', searchKeys, searchPlaceholder = 'Search…',
  filters = [], toolbar, actions, onRowClick, empty = {}, defaultSort, pageSize = 10, dense, noCard, initialFilters = {},
}) {
  const mobile = useMediaQuery((t) => t.breakpoints.down('md'));
  const [search, setSearch] = useState('');
  const [filterValues, setFilterValues] = useState(initialFilters);
  const [sort, setSort] = useState(defaultSort || null);
  const [page, setPage] = useState(0);
  const [rpp, setRpp] = useState(pageSize);

  useEffect(() => { setPage(0); }, [search, filterValues]);
  useEffect(() => { setFilterValues((f) => ({ ...f, ...initialFilters })); /* eslint-disable-next-line */ }, [JSON.stringify(initialFilters)]);

  const filtered = useMemo(() => {
    let list = rows || [];
    const q = search.trim().toLowerCase();
    if (q) {
      const keys = searchKeys || columns.map((c) => c.key);
      list = list.filter((r) => keys.some((k) => String(typeof k === 'function' ? k(r) : r[k] ?? '').toLowerCase().includes(q)));
    }
    filters.forEach((f) => {
      const v = filterValues[f.key];
      if (v !== undefined && v !== '' && v !== null) list = list.filter((r) => (f.test ? f.test(r, v) : String(r[f.key]) === String(v)));
    });
    if (sort) {
      const col = columns.find((c) => c.key === sort.key);
      if (col) {
        list = [...list].sort((a, b) => {
          const x = getVal(a, col), y = getVal(b, col);
          if (x === y) return 0;
          if (x === null || x === undefined) return 1;
          if (y === null || y === undefined) return -1;
          const r = typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y), undefined, { numeric: true });
          return sort.dir === 'asc' ? r : -r;
        });
      }
    }
    return list;
  }, [rows, search, filterValues, sort, columns, filters, searchKeys]);

  const paged = filtered.slice(page * rpp, page * rpp + rpp);
  const toggleSort = (key) => setSort((s) => (s?.key === key ? { key, dir: s.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: 'asc' }));

  const titleCol = columns.find((c) => c.mobile === 'title') || columns[0];
  const bodyCols = columns.filter((c) => c !== titleCol && c.mobile !== 'hide');

  const content = (
    <>
      <Box sx={{ p: { xs: 1.5, md: 2 }, display: 'flex', gap: 1.5, flexWrap: 'wrap', alignItems: 'center' }}>
        {searchKeys !== false && (
          <TextField value={search} onChange={(e) => setSearch(e.target.value)} placeholder={searchPlaceholder} sx={{ flex: '1 1 220px', maxWidth: { md: 340 } }}
            InputProps={{ startAdornment: <InputAdornment position="start"><SearchIcon fontSize="small" /></InputAdornment> }} />
        )}
        {filters.map((f) => (
          <TextField key={f.key} select label={f.label} value={filterValues[f.key] ?? ''} onChange={(e) => setFilterValues((v) => ({ ...v, [f.key]: e.target.value }))}
            sx={{ flex: { xs: '1 1 140px', md: '0 0 180px' } }}>
            <MenuItem value="">All</MenuItem>
            {f.options.map((o) => <MenuItem key={o.value} value={o.value}>{o.label}</MenuItem>)}
          </TextField>
        ))}
        <Box sx={{ flexGrow: 1 }} />
        {toolbar}
      </Box>
      <Divider />
      {loading ? <Loading /> : error ? <Box sx={{ px: 2 }}><ErrorState message={error} onRetry={onRetry} /></Box> : filtered.length === 0 ? (
        <EmptyState title={rows.length ? 'No matching records' : empty.title} message={rows.length ? 'Try a different search or clear the filters.' : empty.message} action={rows.length ? null : empty.action} icon={empty.icon} />
      ) : mobile ? (
        <Stack divider={<Divider />}>
          {paged.map((r) => (
            <Box key={r[rowKey]} onClick={onRowClick ? () => onRowClick(r) : undefined} sx={{ p: 1.75, cursor: onRowClick ? 'pointer' : 'default', '&:active': onRowClick ? { bgcolor: 'action.hover' } : {} }}>
              <Box sx={{ mb: 1 }}>{titleCol.render ? titleCol.render(r) : <Typography fontWeight={600}>{r[titleCol.key]}</Typography>}</Box>
              <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', columnGap: 1.5, rowGap: .75 }}>
                {bodyCols.map((c) => (
                  <Box key={c.key} sx={{ minWidth: 0, gridColumn: c.wide ? '1 / -1' : undefined }}>
                    <Typography variant="caption" color="text.secondary" sx={{ display: 'block', lineHeight: 1.3 }}>{c.label}</Typography>
                    <Box sx={{ fontSize: 14, wordBreak: 'break-word' }}>{c.render ? c.render(r) : (r[c.key] ?? '—')}</Box>
                  </Box>
                ))}
              </Box>
              {actions && <Box sx={{ mt: 1.25, display: 'flex', gap: 1, flexWrap: 'wrap' }} onClick={(e) => e.stopPropagation()}>{actions(r)}</Box>}
            </Box>
          ))}
        </Stack>
      ) : (
        <TableContainer>
          <Table size={dense ? 'small' : 'medium'}>
            <TableHead>
              <TableRow>
                {columns.map((c) => (
                  <TableCell key={c.key} align={c.align} sx={{ width: c.width, whiteSpace: 'nowrap' }}>
                    {c.sortable === false ? c.label : (
                      <TableSortLabel active={sort?.key === c.key} direction={sort?.key === c.key ? sort.dir : 'asc'} onClick={() => toggleSort(c.key)}>{c.label}</TableSortLabel>
                    )}
                  </TableCell>
                ))}
                {actions && <TableCell align="right">Actions</TableCell>}
              </TableRow>
            </TableHead>
            <TableBody>
              {paged.map((r) => (
                <TableRow key={r[rowKey]} hover onClick={onRowClick ? () => onRowClick(r) : undefined} sx={{ cursor: onRowClick ? 'pointer' : 'default', '&:last-child td': { borderBottom: 0 } }}>
                  {columns.map((c) => <TableCell key={c.key} align={c.align}>{c.render ? c.render(r) : (r[c.key] ?? '—')}</TableCell>)}
                  {actions && <TableCell align="right" onClick={(e) => e.stopPropagation()} sx={{ whiteSpace: 'nowrap' }}>{actions(r)}</TableCell>}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}
      {!loading && filtered.length > 0 && (
        <TablePagination component="div" count={filtered.length} page={page} onPageChange={(_, p) => setPage(p)} rowsPerPage={rpp}
          onRowsPerPageChange={(e) => { setRpp(+e.target.value); setPage(0); }} rowsPerPageOptions={[10, 25, 50, 100]}
          labelRowsPerPage={mobile ? 'Rows' : 'Rows per page'} />
      )}
    </>
  );
  return noCard ? content : <Card>{content}</Card>;
}
