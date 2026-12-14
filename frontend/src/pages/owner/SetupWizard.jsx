import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Box, Button, Card, CardContent, MobileStepper, Step, StepButton, Stepper, Typography, useMediaQuery } from '@mui/material';
import RocketLaunchIcon from '@mui/icons-material/RocketLaunchOutlined';
import { PageHeader } from '../../components/Common';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useNotify } from '../../context/NotifyContext';
import { BusinessProfileForm } from './Settings';
import Categories from './Categories';
import Products from './Products';
import Suppliers from './Suppliers';
import Customers from './Customers';
import Storage from './Storage';
import Inventory from './Inventory';
import Batches from './Batches';
import StaffUsers from './StaffUsers';

const STEPS = [
  ['Business profile', 'Check the name, address, phone and email shown on your landing page and reports.', () => <Card><CardContent><BusinessProfileForm compact /></CardContent></Card>],
  ['Categories', 'Nine standard categories are already created. Add or rename to match your business.', () => <Categories />],
  ['Products', 'Add your products with prices and minimum stock, or import them from Excel.', () => <Products />],
  ['Suppliers', 'Add the companies you buy from, e.g. Vadilal International Ltd.', () => <Suppliers />],
  ['Customers', 'Add the shops, supermarkets, restaurants and hotels you supply.', () => <Customers />],
  ['Freezers', 'Create your freezers and storage locations with temperature limits.', () => <Storage />],
  ['Opening stock', 'Import the stock you hold today from Excel, or record it in Stock Operations → Stock In.', () => <Inventory />],
  ['Batches & expiry', 'Check every batch has the right expiry date and freezer.', () => <Batches />],
  ['Staff accounts', 'Create logins for your staff and choose their permissions.', () => <StaffUsers />],
];

export default function SetupWizard() {
  const [step, setStep] = useState(0);
  const mobile = useMediaQuery((t) => t.breakpoints.down('md'));
  const { refreshUser } = useAuth();
  const { success } = useNotify();
  const nav = useNavigate();
  const finish = async () => { await api.post('/api/auth/setup-complete'); await refreshUser(); success('Setup complete – welcome to FrostGuard!'); nav('/app'); };
  const [title, desc, Render] = STEPS[step];
  return (
    <>
      <PageHeader title="Getting started" subtitle="Set up FrostGuard in a few steps. Every step is optional – skip and come back from Settings any time." icon={<RocketLaunchIcon />}
        actions={<Button color="inherit" onClick={finish}>Skip setup</Button>} />
      {mobile ? (
        <MobileStepper variant="progress" steps={STEPS.length} position="static" activeStep={step} sx={{ mb: 2, bgcolor: 'transparent', px: 0 }} backButton={null} nextButton={null} />
      ) : (
        <Stepper nonLinear activeStep={step} alternativeLabel sx={{ mb: 3 }}>
          {STEPS.map(([t], i) => <Step key={t}><StepButton onClick={() => setStep(i)}>{t}</StepButton></Step>)}
        </Stepper>
      )}
      <Box sx={{ mb: 2 }}>
        <Typography variant="overline" color="secondary">Step {step + 1} of {STEPS.length}</Typography>
        <Typography variant="h6">{title}</Typography>
        <Typography variant="body2" color="text.secondary">{desc}</Typography>
      </Box>
      <Box sx={{ mb: 3 }}><Render /></Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', position: 'sticky', bottom: 0, py: 1.5, bgcolor: 'background.default', zIndex: 2 }}>
        <Button disabled={step === 0} onClick={() => setStep(step - 1)}>Back</Button>
        <Box sx={{ display: 'flex', gap: 1 }}>
          {step < STEPS.length - 1 && <Button color="inherit" onClick={() => setStep(step + 1)}>Skip</Button>}
          {step < STEPS.length - 1 ? <Button variant="contained" onClick={() => setStep(step + 1)}>Next</Button> : <Button variant="contained" color="secondary" onClick={finish}>Finish setup</Button>}
        </Box>
      </Box>
    </>
  );
}
