import { Box } from '@mui/material';
import { ResponsiveContainer } from 'recharts';
import { SectionCard, EmptyState } from './Common';

export const CHART_COLORS = ['#0f8b8d', '#0d2149', '#4fb3bf', '#ed8b00', '#2e7d32', '#7e57c2', '#d32f2f', '#90a4ae', '#f4b400', '#00897b'];
export const RISK_COLORS = { LOW: '#2e7d32', MEDIUM: '#1e88e5', HIGH: '#ed8b00', CRITICAL: '#d32f2f' };
export const STATUS_COLORS = { IN_STOCK: '#2e7d32', LOW_STOCK: '#ed8b00', OUT_OF_STOCK: '#d32f2f' };

export default function ChartCard({ title, subtitle, height = 260, empty, action, children }) {
  return (
    <SectionCard title={title} subtitle={subtitle} action={action}>
      {empty ? <EmptyState title="No data yet" message={typeof empty === 'string' ? empty : 'Data will appear here once transactions are recorded.'} />
        : <Box sx={{ width: '100%', height }}><ResponsiveContainer>{children}</ResponsiveContainer></Box>}
    </SectionCard>
  );
}
