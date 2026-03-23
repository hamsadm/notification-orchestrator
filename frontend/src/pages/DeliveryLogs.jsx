import React, { useState, useEffect, useCallback } from 'react';
import toast from 'react-hot-toast';
import { format } from 'date-fns';
import { notificationApi } from '../services/api';
import { StatusBadge, ChannelBadge } from '../components/ui/Badges';

export default function DeliveryLogs() {
  const [logs, setLogs]       = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter]   = useState('ALL');

  const fetchLogs = useCallback(async () => {
    try {
      const r = await notificationApi.getRecentLogs();
      setLogs(r.data);
    } catch { toast.error('Failed to load logs'); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => {
    fetchLogs();
    const id = setInterval(fetchLogs, 8000);
    return () => clearInterval(id);
  }, [fetchLogs]);

  const latestCycleLogs = React.useMemo(() => {
    if (!logs.length) return [];
    const byNotification = new Map();
    logs.forEach(log => {
      const key = log.notificationId;
      if (!byNotification.has(key)) byNotification.set(key, []);
      byNotification.get(key).push(log);
    });

    const keep = [];
    byNotification.forEach(items => {
      const sorted = [...items].sort((a, b) => {
        const ta = a.attemptedAt ? new Date(a.attemptedAt).getTime() : 0;
        const tb = b.attemptedAt ? new Date(b.attemptedAt).getTime() : 0;
        return tb - ta;
      });

      const latestStart = sorted.find(l => Number(l.attemptNumber) === 1);
      const startTime = latestStart?.attemptedAt ? new Date(latestStart.attemptedAt).getTime() : null;
      sorted.forEach(l => {
        const t = l.attemptedAt ? new Date(l.attemptedAt).getTime() : 0;
        if (startTime === null || t >= startTime) keep.push(l);
      });
    });

    return keep.sort((a, b) => {
      const ta = a.attemptedAt ? new Date(a.attemptedAt).getTime() : 0;
      const tb = b.attemptedAt ? new Date(b.attemptedAt).getTime() : 0;
      return tb - ta;
    });
  }, [logs]);

  const filtered = filter === 'ALL' ? latestCycleLogs : latestCycleLogs.filter(l => l.status === filter);

  const successCount = logs.filter(l => l.status === 'SUCCESS').length;
  const failedCount  = logs.filter(l => l.status === 'FAILED').length;
  const totalCount   = logs.length;
  const successRate  = totalCount > 0 ? Math.round((successCount / totalCount) * 100) : 0;

  const avgDuration = logs.length > 0
    ? Math.round(logs.reduce((sum, l) => sum + (l.durationMs || 0), 0) / logs.length)
    : 0;

  return (
    <div className="page-content">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 24, fontWeight: 800 }}>Delivery Logs</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: 13, marginTop: 4 }}>
            Real-time log of all delivery attempts
          </p>
        </div>
        <button className="btn btn-ghost btn-sm" onClick={fetchLogs}>↺ Refresh</button>
      </div>

      {/* Summary Metrics */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 14, marginBottom: 24 }}>
        {[
          { label: 'Total Attempts',  value: totalCount,     color: 'var(--accent-blue)',   icon: '≡' },
          { label: 'Successful',      value: successCount,   color: 'var(--accent-green)',  icon: '✓' },
          { label: 'Failed',          value: failedCount,    color: 'var(--accent-red)',    icon: '✗' },
          { label: 'Success Rate',    value: `${successRate}%`, color: 'var(--accent-cyan)', icon: '◎' },
        ].map((m, i) => (
          <div key={i} className="stat-card" style={{ '--accent-color': m.color }}>
            <div className="stat-icon" style={{ background: `${m.color}18`, color: m.color, fontSize: 16 }}>
              {m.icon}
            </div>
            <div className="stat-label">{m.label}</div>
            <div className="stat-value" style={{ fontSize: 28 }}>{m.value}</div>
            {i === 3 && <div className="stat-meta">Avg: {avgDuration}ms</div>}
          </div>
        ))}
      </div>

      {/* Filter Tabs */}
      <div className="tabs" style={{ marginBottom: 20 }}>
        {['ALL', 'SUCCESS', 'FAILED'].map(s => (
          <button key={s} className={`tab ${filter === s ? 'active' : ''}`} onClick={() => setFilter(s)}>
            {s}
          </button>
        ))}
      </div>

      {loading ? <div className="loading-spinner" /> : (
        <div className="card" style={{ padding: 0 }}>
          <div className="table-wrapper" style={{ border: 'none' }}>
            <table>
              <thead>
                <tr>
                  <th>Log ID</th>
                  <th>Notification</th>
                  <th>Channel</th>
                  <th>Recipient</th>
                  <th>Attempt</th>
                  <th>Status</th>
                  <th>Duration</th>
                  <th>Response</th>
                  <th>Time</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={9}>
                      <div className="empty-state">
                        <div className="empty-state-icon">≡</div>
                        <div className="empty-state-title">No delivery logs</div>
                        <div className="empty-state-desc">Logs will appear here once notifications are processed</div>
                      </div>
                    </td>
                  </tr>
                ) : filtered.map(log => (
                  <tr key={log.id}>
                    <td className="mono" style={{ color: 'var(--text-muted)' }}>#{log.id}</td>
                    <td className="mono" style={{ color: 'var(--accent-blue)' }}>#{log.notificationId}</td>
                    <td><ChannelBadge channel={log.channel} /></td>
                    <td className="td-primary" style={{ maxWidth: 140, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {log.recipient}
                    </td>
                    <td className="mono">#{log.attemptNumber}</td>
                    <td><StatusBadge status={log.status} /></td>
                    <td>
                      <span style={{
                        fontFamily: 'var(--font-mono)', fontSize: 12,
                        color: 'var(--accent-green)',
                      }}>
                        {log.durationMs}ms
                      </span>
                    </td>
                    <td style={{
                      maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap', fontSize: 11.5,
                      color: log.status === 'FAILED' ? 'var(--accent-red)' : 'var(--text-muted)',
                    }}>
                      {log.responseMessage}
                    </td>
                    <td className="mono" style={{ color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                      {log.attemptedAt ? format(new Date(log.attemptedAt), 'MMM d, HH:mm:ss') : '-'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
