import { Navigate, Route, Routes } from 'react-router-dom';
import { BusinessProvider } from '../context/BusinessContext';
import { useAuth } from '../context/AuthContext';
import ProtectedRoute from './ProtectedRoute';
import AppLayout from '../layouts/AppLayout';
import Landing from '../pages/public/Landing';
import Login from '../pages/public/Login';
import Register from '../pages/public/Register';
import NotFound from '../pages/public/NotFound';
import Profile from '../pages/common/Profile';
import MyActivity from '../pages/common/MyActivity';
import Support from '../pages/common/Support';
import AdminDashboard from '../pages/admin/AdminDashboard';
import AdminUsers from '../pages/admin/AdminUsers';
import AdminRoles from '../pages/admin/AdminRoles';
import AdminSettings from '../pages/admin/AdminSettings';
import AdminHealth from '../pages/admin/AdminHealth';
import AdminLogs from '../pages/admin/AdminLogs';
import AdminActivity from '../pages/admin/AdminActivity';
import AdminSupport from '../pages/admin/AdminSupport';
import AdminNotifications from '../pages/admin/AdminNotifications';
import OwnerDashboard from '../pages/owner/OwnerDashboard';
import StaffDashboard from '../pages/staff/StaffDashboard';
import Products from '../pages/owner/Products';
import Categories from '../pages/owner/Categories';
import Inventory from '../pages/owner/Inventory';
import Batches from '../pages/owner/Batches';
import StockOperations from '../pages/owner/StockOperations';
import Purchases from '../pages/owner/Purchases';
import Expiry from '../pages/owner/Expiry';
import Wastage from '../pages/owner/Wastage';
import Returns from '../pages/owner/Returns';
import Customers from '../pages/owner/Customers';
import Suppliers from '../pages/owner/Suppliers';
import Storage from '../pages/owner/Storage';
import Analytics from '../pages/owner/Analytics';
import Financials from '../pages/owner/Financials';
import Audits from '../pages/owner/Audits';
import Reports from '../pages/owner/Reports';
import StaffUsers from '../pages/owner/StaffUsers';
import ActivityLog from '../pages/owner/ActivityLog';
import Notifications from '../pages/owner/Notifications';
import Settings from '../pages/owner/Settings';
import SetupWizard from '../pages/owner/SetupWizard';

function Home() {
  const { isOwner, user } = useAuth();
  if (isOwner && user && !user.setupCompleted) return <Navigate to="/app/setup" replace />;
  return isOwner ? <OwnerDashboard /> : <StaffDashboard />;
}

const O = ['OWNER'];
const OS = ['OWNER', 'STAFF'];

export default function AppRoutes() {
  return (
    <BusinessProvider>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        <Route path="/admin" element={<ProtectedRoute roles={['ADMIN']}><AppLayout /></ProtectedRoute>}>
          <Route index element={<AdminDashboard />} />
          <Route path="users" element={<AdminUsers />} />
          <Route path="roles" element={<AdminRoles />} />
          <Route path="settings" element={<AdminSettings />} />
          <Route path="health" element={<AdminHealth />} />
          <Route path="logs" element={<AdminLogs />} />
          <Route path="activity" element={<AdminActivity />} />
          <Route path="support" element={<AdminSupport />} />
          <Route path="notifications" element={<AdminNotifications />} />
          <Route path="profile" element={<Profile />} />
        </Route>

        <Route path="/app" element={<ProtectedRoute roles={OS}><AppLayout /></ProtectedRoute>}>
          <Route index element={<Home />} />
          <Route path="setup" element={<ProtectedRoute roles={O}><SetupWizard /></ProtectedRoute>} />
          <Route path="products" element={<ProtectedRoute perms={['PRODUCT_VIEW']}><Products /></ProtectedRoute>} />
          <Route path="categories" element={<ProtectedRoute roles={O}><Categories /></ProtectedRoute>} />
          <Route path="inventory" element={<ProtectedRoute perms={['STOCK_VIEW']}><Inventory /></ProtectedRoute>} />
          <Route path="batches" element={<ProtectedRoute perms={['BATCH_VIEW']}><Batches /></ProtectedRoute>} />
          <Route path="stock" element={<ProtectedRoute perms={['STOCK_IN', 'STOCK_OUT', 'MOVEMENT_VIEW']}><StockOperations /></ProtectedRoute>} />
          <Route path="purchases" element={<ProtectedRoute roles={O}><Purchases /></ProtectedRoute>} />
          <Route path="expiry" element={<ProtectedRoute perms={['EXPIRY_VIEW']}><Expiry /></ProtectedRoute>} />
          <Route path="wastage" element={<ProtectedRoute perms={['WASTAGE_REPORT']}><Wastage /></ProtectedRoute>} />
          <Route path="returns" element={<ProtectedRoute perms={['RETURN_RECORD']}><Returns /></ProtectedRoute>} />
          <Route path="customers" element={<ProtectedRoute perms={['CUSTOMER_VIEW']}><Customers /></ProtectedRoute>} />
          <Route path="suppliers" element={<ProtectedRoute perms={['SUPPLIER_VIEW']}><Suppliers /></ProtectedRoute>} />
          <Route path="storage" element={<ProtectedRoute perms={['STORAGE_VIEW', 'TEMPERATURE_RECORD']}><Storage /></ProtectedRoute>} />
          <Route path="analytics" element={<ProtectedRoute roles={O}><Analytics /></ProtectedRoute>} />
          <Route path="financials" element={<ProtectedRoute roles={O}><Financials /></ProtectedRoute>} />
          <Route path="audits" element={<ProtectedRoute roles={O}><Audits /></ProtectedRoute>} />
          <Route path="reports" element={<ProtectedRoute perms={['REPORT_VIEW']}><Reports /></ProtectedRoute>} />
          <Route path="users" element={<ProtectedRoute roles={O}><StaffUsers /></ProtectedRoute>} />
          <Route path="activity" element={<ProtectedRoute roles={O}><ActivityLog /></ProtectedRoute>} />
          <Route path="notifications" element={<ProtectedRoute roles={O}><Notifications /></ProtectedRoute>} />
          <Route path="settings" element={<ProtectedRoute roles={O}><Settings /></ProtectedRoute>} />
          <Route path="my-activity" element={<MyActivity />} />
          <Route path="support" element={<Support />} />
          <Route path="profile" element={<Profile />} />
        </Route>

        <Route path="*" element={<NotFound />} />
      </Routes>
    </BusinessProvider>
  );
}
