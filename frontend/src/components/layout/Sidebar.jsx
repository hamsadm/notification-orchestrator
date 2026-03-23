import React, { useState, useEffect } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { notificationApi } from '../../services/api';

const NAV_ITEMS = [
  { to: '/',            icon: '▦',  label: 'Dashboard' },
  { to: '/notifications', icon: '⚡', label: 'Notifications' },
  { to: '/templates',   icon: '◈',  label: 'Templates' },
  { to: '/schedule',    icon: '◷',  label: 'Scheduler' },
  { to: '/logs',        icon: '≡',  label: 'Delivery Logs' },
];

export default function Sidebar() {
  const location = useLocation();
  const [queueSize, setQueueSize] = useState(0);

  useEffect(() => {
    const fetchQueue = () => {
      notificationApi.getQueueStatus()
        .then(r => setQueueSize(r.data.queueSize || 0))
        .catch(() => {});
    };
    fetchQueue();
    const id = setInterval(fetchQueue, 5000);
    return () => clearInterval(id);
  }, []);

  return (
    <aside className="sidebar">
      <div className="sidebar-logo">
        <div className="logo-mark">
          <div className="logo-icon">⚡</div>
          <div className="logo-text">
            Notify Enterprise
            <span>Orchestrator v1.0</span>
          </div>
        </div>
      </div>

      <nav className="sidebar-nav">
        <div className="nav-section-label">Navigation</div>
        {NAV_ITEMS.map(item => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === '/'}
            className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
          >
            <span style={{ fontSize: 16 }}>{item.icon}</span>
            {item.label}
          </NavLink>
        ))}

        <div className="nav-section-label" style={{ marginTop: 16 }}>Actions</div>
        <NavLink to="/notifications/new" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
          <span style={{ fontSize: 16 }}>＋</span>
          Send Notification
        </NavLink>
        <NavLink to="/templates/new" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
          <span style={{ fontSize: 16 }}>✎</span>
          New Template
        </NavLink>
      </nav>

      <div className="sidebar-footer">
        <div className="queue-badge">
          <div className="pulse-dot" />
          Queue: {queueSize} pending
        </div>
      </div>
    </aside>
  );
}
