import DashboardIcon from '@mui/icons-material/SpaceDashboardOutlined';
import Inventory2Icon from '@mui/icons-material/Inventory2Outlined';
import CategoryIcon from '@mui/icons-material/CategoryOutlined';
import WarehouseIcon from '@mui/icons-material/WarehouseOutlined';
import LayersIcon from '@mui/icons-material/LayersOutlined';
import SwapVertIcon from '@mui/icons-material/SwapVertOutlined';
import ReceiptLongIcon from '@mui/icons-material/ReceiptLongOutlined';
import EventBusyIcon from '@mui/icons-material/EventBusyOutlined';
import DeleteSweepIcon from '@mui/icons-material/DeleteSweepOutlined';
import AssignmentReturnIcon from '@mui/icons-material/AssignmentReturnOutlined';
import StorefrontIcon from '@mui/icons-material/StorefrontOutlined';
import LocalShippingIcon from '@mui/icons-material/LocalShippingOutlined';
import AcUnitIcon from '@mui/icons-material/AcUnitOutlined';
import InsightsIcon from '@mui/icons-material/InsightsOutlined';
import CurrencyRupeeIcon from '@mui/icons-material/CurrencyRupeeOutlined';
import FactCheckIcon from '@mui/icons-material/FactCheckOutlined';
import DescriptionIcon from '@mui/icons-material/DescriptionOutlined';
import GroupIcon from '@mui/icons-material/GroupOutlined';
import HistoryIcon from '@mui/icons-material/HistoryOutlined';
import NotificationsIcon from '@mui/icons-material/NotificationsNoneOutlined';
import SettingsIcon from '@mui/icons-material/SettingsOutlined';
import SupportAgentIcon from '@mui/icons-material/SupportAgentOutlined';
import AdminPanelSettingsIcon from '@mui/icons-material/AdminPanelSettingsOutlined';
import MonitorHeartIcon from '@mui/icons-material/MonitorHeartOutlined';
import BugReportIcon from '@mui/icons-material/BugReportOutlined';
import TuneIcon from '@mui/icons-material/TuneOutlined';
import MoveToInboxIcon from '@mui/icons-material/MoveToInboxOutlined';
import OutboxIcon from '@mui/icons-material/OutboxOutlined';
import PersonIcon from '@mui/icons-material/PersonOutline';

export const ownerNav = [
  { group: 'Overview', items: [
    { label: 'Dashboard', path: '/app', icon: <DashboardIcon />, exact: true },
    { label: 'Notifications', path: '/app/notifications', icon: <NotificationsIcon /> },
  ] },
  { group: 'Catalogue', items: [
    { label: 'Products', path: '/app/products', icon: <Inventory2Icon /> },
    { label: 'Categories', path: '/app/categories', icon: <CategoryIcon /> },
  ] },
  { group: 'Inventory', items: [
    { label: 'Inventory', path: '/app/inventory', icon: <WarehouseIcon /> },
    { label: 'Batches', path: '/app/batches', icon: <LayersIcon /> },
    { label: 'Stock Operations', path: '/app/stock', icon: <SwapVertIcon /> },
    { label: 'Purchases', path: '/app/purchases', icon: <ReceiptLongIcon /> },
    { label: 'Expiry Monitoring', path: '/app/expiry', icon: <EventBusyIcon /> },
    { label: 'Wastage', path: '/app/wastage', icon: <DeleteSweepIcon /> },
    { label: 'Returns', path: '/app/returns', icon: <AssignmentReturnIcon /> },
    { label: 'Storage', path: '/app/storage', icon: <AcUnitIcon /> },
    { label: 'Stock Audit', path: '/app/audits', icon: <FactCheckIcon /> },
  ] },
  { group: 'Partners', items: [
    { label: 'Customers', path: '/app/customers', icon: <StorefrontIcon /> },
    { label: 'Suppliers', path: '/app/suppliers', icon: <LocalShippingIcon /> },
  ] },
  { group: 'Insights', items: [
    { label: 'Analytics', path: '/app/analytics', icon: <InsightsIcon /> },
    { label: 'Financials', path: '/app/financials', icon: <CurrencyRupeeIcon /> },
    { label: 'Reports', path: '/app/reports', icon: <DescriptionIcon /> },
  ] },
  { group: 'Administration', items: [
    { label: 'User Management', path: '/app/users', icon: <GroupIcon /> },
    { label: 'Activity Log', path: '/app/activity', icon: <HistoryIcon /> },
    { label: 'Settings', path: '/app/settings', icon: <SettingsIcon /> },
    { label: 'Help & Support', path: '/app/support', icon: <SupportAgentIcon /> },
  ] },
];

/** Staff menu: each entry appears only when the staff member holds one of its permissions. */
export const staffNav = [
  { group: 'Daily work', items: [
    { label: 'Dashboard', path: '/app', icon: <DashboardIcon />, exact: true },
    { label: 'Stock In', path: '/app/stock?tab=in', icon: <MoveToInboxIcon />, perms: ['STOCK_IN'] },
    { label: 'Stock Out', path: '/app/stock?tab=out', icon: <OutboxIcon />, perms: ['STOCK_OUT'] },
    { label: 'Wastage Reporting', path: '/app/wastage', icon: <DeleteSweepIcon />, perms: ['WASTAGE_REPORT'] },
    { label: 'Returns', path: '/app/returns', icon: <AssignmentReturnIcon />, perms: ['RETURN_RECORD'] },
    { label: 'Temperature', path: '/app/storage?tab=temperature', icon: <AcUnitIcon />, perms: ['TEMPERATURE_RECORD'] },
  ] },
  { group: 'Look up', items: [
    { label: 'Products', path: '/app/products', icon: <Inventory2Icon />, perms: ['PRODUCT_VIEW'] },
    { label: 'Current Stock', path: '/app/inventory', icon: <WarehouseIcon />, perms: ['STOCK_VIEW'] },
    { label: 'Batch Details', path: '/app/batches', icon: <LayersIcon />, perms: ['BATCH_VIEW'] },
    { label: 'Expiry Alerts', path: '/app/expiry', icon: <EventBusyIcon />, perms: ['EXPIRY_VIEW'] },
    { label: 'Stock Movements', path: '/app/stock?tab=movements', icon: <SwapVertIcon />, perms: ['MOVEMENT_VIEW'] },
    { label: 'Storage Locations', path: '/app/storage', icon: <WarehouseIcon />, perms: ['STORAGE_VIEW'] },
    { label: 'Customers', path: '/app/customers', icon: <StorefrontIcon />, perms: ['CUSTOMER_VIEW'] },
    { label: 'Suppliers', path: '/app/suppliers', icon: <LocalShippingIcon />, perms: ['SUPPLIER_VIEW'] },
    { label: 'Reports', path: '/app/reports', icon: <DescriptionIcon />, perms: ['REPORT_VIEW'] },
  ] },
  { group: 'Me', items: [
    { label: 'My Activity', path: '/app/my-activity', icon: <HistoryIcon /> },
    { label: 'Profile', path: '/app/profile', icon: <PersonIcon /> },
    { label: 'Help & Support', path: '/app/support', icon: <SupportAgentIcon /> },
  ] },
];

export const adminNav = [
  { group: 'Administration', items: [
    { label: 'Dashboard', path: '/admin', icon: <DashboardIcon />, exact: true },
    { label: 'User Management', path: '/admin/users', icon: <GroupIcon /> },
    { label: 'Roles & Permissions', path: '/admin/roles', icon: <AdminPanelSettingsIcon /> },
    { label: 'System Configuration', path: '/admin/settings', icon: <TuneIcon /> },
  ] },
  { group: 'Monitoring', items: [
    { label: 'Application Health', path: '/admin/health', icon: <MonitorHeartIcon /> },
    { label: 'System Logs', path: '/admin/logs', icon: <BugReportIcon /> },
    { label: 'Activity & Access Log', path: '/admin/activity', icon: <HistoryIcon /> },
    { label: 'Technical Support', path: '/admin/support', icon: <SupportAgentIcon /> },
  ] },
  { group: 'Account', items: [
    { label: 'Profile & Settings', path: '/admin/profile', icon: <PersonIcon /> },
  ] },
];
