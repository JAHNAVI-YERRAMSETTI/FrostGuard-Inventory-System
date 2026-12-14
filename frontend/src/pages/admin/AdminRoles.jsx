import { Grid, Typography, Chip, Box, Table, TableBody, TableCell, TableHead, TableRow, TableContainer } from '@mui/material';
import AdminPanelSettingsIcon from '@mui/icons-material/AdminPanelSettingsOutlined';
import { PageHeader, SectionCard, Loading, ErrorState } from '../../components/Common';
import useApi from '../../hooks/useApi';

export default function AdminRoles() {
  const { data, loading, error, reload } = useApi('/api/admin/roles');
  if (loading) return <Loading />;
  if (error) return <ErrorState message={error} onRetry={reload} />;
  return (
    <>
      <PageHeader title="Roles & Permissions" subtitle="Three fixed roles. Staff permissions are configured per person by the Owner (or by Admin in User Management)." icon={<AdminPanelSettingsIcon />} />
      <Grid container spacing={2.5}>
        {data.roles.map((r) => (
          <Grid item xs={12} md={4} key={r.id}>
            <SectionCard title={r.name} subtitle={r.description}>
              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: .75 }}>
                {(data.matrix[r.name] || []).map((x) => <Chip key={x} label={x.replace(/_/g, ' ').toLowerCase()} size="small" variant="outlined" color={r.name === 'STAFF' ? 'secondary' : 'primary'} />)}
              </Box>
              {r.name === 'STAFF' && <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1.5 }}>Available permissions – each staff account gets only the ones the Owner enables.</Typography>}
            </SectionCard>
          </Grid>
        ))}
        <Grid item xs={12}>
          <SectionCard title="Configurable staff permissions" noPad>
            <TableContainer>
              <Table size="small">
                <TableHead><TableRow><TableCell>Code</TableCell><TableCell>Module</TableCell><TableCell>Description</TableCell></TableRow></TableHead>
                <TableBody>
                  {data.permissions.map((p) => <TableRow key={p.id}><TableCell sx={{ fontFamily: 'monospace', fontSize: 12.5 }}>{p.code}</TableCell><TableCell>{p.module}</TableCell><TableCell>{p.description}</TableCell></TableRow>)}
                </TableBody>
              </Table>
            </TableContainer>
          </SectionCard>
        </Grid>
        <Grid item xs={12}>
          <SectionCard title="Always restricted for Staff (enforced by the backend)">
            <Typography variant="body2" color="text.secondary">Deleting products or batches · changing purchase/selling prices or minimum stock · deleting transaction history · managing users · profit & loss and purchase reports · business or technical settings · approving wastage, returns or audits.</Typography>
          </SectionCard>
        </Grid>
      </Grid>
    </>
  );
}
