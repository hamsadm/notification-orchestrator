import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, LineChart, Line, CartesianGrid, Legend,
} from 'recharts';
import { notificationApi } from '../services/api';
import { StatusBadge, ChannelBadge } from '../components/ui/Badges';
import { format } from 'date-fns';

const CHANNEL_COLORS = { EMAIL: '#4f7cff', SMS: '#10d9a0', SLACK: '#a78bfa' };
const STATUS_COLORS  = {
  SENT: '#10d9a0', PENDING: '#f5c518', FAILED: '#f87171',
  SCHEDULED: '#4f7cff', RETRYING: '#a78bfa',
};

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{
      background: 'var(--bg-card)', border: '1px solid var(--border)',
      borderRadius: 8, padding: '10px 14px', fontSize: 12,
    }}>
      <div style={{ color: 'var(--text-muted)', marginBottom: 4 }}>{label}</div>
      {payload.map((p, i) => (
        <div key={i} style={{ color: p.color, fontFamily: 'var(--font-mono)' }}>
          {p.name}: {p.value}
        </div>
      ))}
    </div>
  );
};

export default function Dashboard() {
  const navigate = useNavigate();
  const [stats, setStats]           = useState(null);
  const [recent, setRecent]         = useState([]);
  const [queueStatus, setQueueStatus] = useState({});
  const [loading, setLoading]       = useState(true);

  const fetchAll = useCallback(async () => {
    try {
      const [statsRes, recentRes, queueRes] = await Promise.all([
        notificationApi.getStats(),
        notificationApi.getAll(),
        notificationApi.getQueueStatus(),
      ]);
      setStats(statsRes.data);
      setRecent(recentRes.data.slice(0, 8));
      setQueueStatus(queueRes.data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAll();
    const id = setInterval(fetchAll, 8000);
    return () => clearInterval(id);
  }, [fetchAll]);

  if (loading) return <div className="loading-spinner" />;

  const channelData = stats ? [
    { name: 'Email', value: stats.emailCount, color: CHANNEL_COLORS.EMAIL },
    { name: 'SMS',   value: stats.smsCount,   color: CHANNEL_COLORS.SMS   },
    { name: 'Slack', value: stats.slackCount,  color: CHANNEL_COLORS.SLACK  },
  ] : [];

  const statusBarData = stats ? [
    { name: 'Sent',      value: stats.sentCount,      fill: STATUS_COLORS.SENT },
    { name: 'Pending',   value: stats.pendingCount,   fill: STATUS_COLORS.PENDING },
    { name: 'Failed',    value: stats.failedCount,    fill: STATUS_COLORS.FAILED },
    { name: 'Scheduled', value: stats.scheduledCount, fill: STATUS_COLORS.SCHEDULED },
    { name: 'Retrying',  value: stats.retryingCount,  fill: STATUS_COLORS.RETRYING },
  ] : [];

  const statCards = stats ? [
    {
      label: 'Total Sent',
      value: stats.sentCount,
      meta: `${stats.successRate}% success rate`,
      color: 'var(--accent-green)',
      icon: '✓',
      bg: 'rgba(16,217,160,0.12)',
    },
    {
      label: 'In Queue',
      value: stats.pendingCount,
      meta: `${queueStatus.queueSize || 0} currently active`,
      color: 'var(--accent-yellow)',
      icon: '⏳',
      bg: 'rgba(245,197,24,0.12)',
    },
    {
      label: 'Failed',
      value: stats.failedCount,
      meta: 'Needs attention',
      color: 'var(--accent-red)',
      icon: '✗',
      bg: 'rgba(248,113,113,0.12)',
    },
    {
      label: 'Scheduled',
      value: stats.scheduledCount,
      meta: 'Upcoming deliveries',
      color: 'var(--accent-blue)',
      icon: '◷',
      bg: 'rgba(79,124,255,0.12)',
    },
  ] : [];

  return (
    <div className="page-content">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 24, fontWeight: 800 }}>
            Control Center
          </h1>
          <p style={{ color: 'var(--text-muted)', fontSize: 13, marginTop: 4 }}>
            Real-time notification pipeline overview
          </p>
        </div>
        <div className="flex gap-2">
          <button className="btn btn-ghost btn-sm" onClick={fetchAll}>↺ Refresh</button>
          <button className="btn btn-primary" onClick={() => navigate('/notifications/new')}>
            + Send Notification
          </button>
        </div>
      </div>

      {/* Stat Cards */}
      <div className="stats-grid">
        {statCards.map((s, i) => (
          <div key={i} className="stat-card" style={{ '--accent-color': s.color }}>
            <div className="stat-icon" style={{ background: s.bg, color: s.color, fontSize: 18 }}>
              {s.icon}
            </div>
            <div className="stat-label">{s.label}</div>
            <div className="stat-value">{s.value.toLocaleString()}</div>
            <div className="stat-meta">{s.meta}</div>
          </div>
        ))}
      </div>

      {/* Charts Row */}
      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 16, marginBottom: 24 }}>
        {/* Status Distribution */}
        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title">Status Distribution</div>
              <div className="card-subtitle">Notification delivery outcomes</div>
            </div>
          </div>
          <div className="chart-container" style={{ height: 220 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={statusBarData} barSize={32}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="name" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                  {statusBarData.map((entry, index) => (
                    <Cell key={index} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Channel Breakdown */}
        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title">By Channel</div>
              <div className="card-subtitle">Delivery channel usage</div>
            </div>
          </div>
          <div style={{ height: 160, marginBottom: 12 }}>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={channelData}
                  cx="50%" cy="50%"
                  innerRadius={50} outerRadius={72}
                  paddingAngle={4}
                  dataKey="value"
                >
                  {channelData.map((entry, i) => (
                    <Cell key={i} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip content={<CustomTooltip />} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          {channelData.map((d, i) => (
            <div key={i} className="flex items-center justify-between" style={{ marginBottom: 6 }}>
              <div className="flex items-center gap-2">
                <div style={{ width: 8, height: 8, borderRadius: '50%', background: d.color }} />
                <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{d.name}</span>
              </div>
              <span style={{ fontSize: 12, fontFamily: 'var(--font-mono)', color: 'var(--text-primary)' }}>
                {d.value}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Queue Status + Recent */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: 16 }}>
        {/* Queue Health */}
        <div className="card">
          <div className="card-header">
            <div className="card-title">Queue Health</div>
          </div>
          {[
            { label: 'Queue Size',   value: queueStatus.queueSize || 0,      color: 'var(--accent-yellow)' },
            { label: 'Processed',    value: queueStatus.processedCount || 0,  color: 'var(--accent-green)' },
            { label: 'Failed',       value: queueStatus.failedCount || 0,     color: 'var(--accent-red)' },
            { label: 'Today Total',  value: stats?.todayCount || 0,           color: 'var(--accent-blue)' },
          ].map((item, i) => (
            <div key={i} className="flex items-center justify-between" style={{
              padding: '10px 0',
              borderBottom: i < 3 ? '1px solid var(--border)' : 'none',
            }}>
              <span style={{ fontSize: 12, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
                {item.label}
              </span>
              <span style={{ fontSize: 18, fontWeight: 700, color: item.color, fontFamily: 'var(--font-display)' }}>
                {item.value}
              </span>
            </div>
          ))}
        </div>

        {/* Recent Notifications */}
        <div className="card" style={{ padding: 0 }}>
          <div className="card-header" style={{ padding: '20px 20px 16px' }}>
            <div className="card-title">Recent Notifications</div>
            <button className="btn btn-ghost btn-sm" onClick={() => navigate('/notifications')}>
              View All →
            </button>
          </div>
          <div className="table-wrapper" style={{ border: 'none', borderRadius: 0 }}>
            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Recipient</th>
                  <th>Channel</th>
                  <th>Status</th>
                  <th>Created</th>
                </tr>
              </thead>
              <tbody>
                {recent.length === 0 ? (
                  <tr><td colSpan={5} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 24 }}>
                    No notifications yet
                  </td></tr>
                ) : recent.map(n => (
                  <tr key={n.id} style={{ cursor: 'pointer' }} onClick={() => navigate(`/notifications/${n.id}`)}>
                    <td className="mono">#{n.id}</td>
                    <td className="td-primary">{n.recipient}</td>
                    <td><ChannelBadge channel={n.channel} /></td>
                    <td><StatusBadge status={n.status} /></td>
                    <td className="mono">{n.createdAt ? format(new Date(n.createdAt), 'MMM d, HH:mm') : '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
