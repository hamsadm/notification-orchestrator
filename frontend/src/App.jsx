import React from 'react';
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import './styles.css';

import Sidebar       from './components/layout/Sidebar';
import Dashboard     from './pages/Dashboard';
import Notifications from './pages/Notifications';
import SendNotification from './pages/SendNotification';
import Templates     from './pages/Templates';
import Scheduler     from './pages/Scheduler';
import DeliveryLogs  from './pages/DeliveryLogs';

const PAGE_TITLES = {
  '/':                   'Dashboard',
  '/notifications':      'Notifications',
  '/notifications/new':  'Send Notification',
  '/templates':          'Templates',
  '/templates/new':      'New Template',
  '/schedule':           'Scheduler',
  '/logs':               'Delivery Logs',
};

function TopBar() {
  const location = useLocation();
  const title = PAGE_TITLES[location.pathname] || 'NotifyHub';
  return (
    <div className="topbar">
      <div className="topbar-title">{title}</div>
      <div className="topbar-right">
        <div style={{
          display: 'flex', alignItems: 'center', gap: 6,
          padding: '4px 10px', background: 'rgba(16,217,160,0.1)',
          border: '1px solid rgba(16,217,160,0.2)', borderRadius: 100,
          fontSize: 11, fontFamily: 'var(--font-mono)', color: 'var(--accent-green)',
        }}>
          <div className="pulse-dot" />
          System Online
        </div>
      </div>
    </div>
  );
}

function AppLayout() {
  return (
    <div className="app-layout">
      <Sidebar />
      <div className="main-content">
        <TopBar />
        <Routes>
          <Route path="/"                   element={<Dashboard />} />
          <Route path="/notifications"      element={<Notifications />} />
          <Route path="/notifications/new"  element={<SendNotification />} />
          <Route path="/templates"          element={<Templates />} />
          <Route path="/templates/new"      element={<Templates />} />
          <Route path="/schedule"           element={<Scheduler />} />
          <Route path="/logs"               element={<DeliveryLogs />} />
        </Routes>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AppLayout />
      <Toaster
        position="top-right"
        toastOptions={{
          style: {
            background: 'var(--bg-card)',
            color: 'var(--text-primary)',
            border: '1px solid var(--border-bright)',
            fontFamily: 'var(--font-body)',
            fontSize: 13,
          },
          success: { iconTheme: { primary: '#10d9a0', secondary: '#0a0b0f' } },
          error:   { iconTheme: { primary: '#f87171', secondary: '#0a0b0f' } },
        }}
      />
    </BrowserRouter>
  );
}
