import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { formatIstDateTime, formatIstTime } from '../utils/time';
import { notificationApi } from '../services/api';
import { StatusBadge, ChannelBadge, PriorityBadge } from '../components/ui/Badges';

const STATUSES = ['ALL', 'PENDING', 'QUEUED', 'PROCESSING', 'SENT', 'FAILED', 'SCHEDULED', 'RETRYING', 'CANCELLED'];

// ─── Notification Detail Modal ────────────────────────────────────
function NotificationDetail({ id, onClose }) {
  const [notification, setNotification] = useState(null);
  const [logs, setLogs]     = useState([]);
  const [retries, setRetries] = useState([]);
  const [tab, setTab]       = useState('details');

  useEffect(() => {
    notificationApi.getById(id).then(r => setNotification(r.data)).catch(() => {});
    notificationApi.getLogs(id).then(r => setLogs(r.data)).catch(() => {});
    notificationApi.getRetries(id).then(r => setRetries(r.data)).catch(() => {});
  }, [id]);

  const latestCycleLogs = React.useMemo(() => {
    if (!logs.length) return [];
    const sorted = [...logs].sort((a, b) => {
      const ta = a.attemptedAt ? new Date(a.attemptedAt).getTime() : 0;
      const tb = b.attemptedAt ? new Date(b.attemptedAt).getTime() : 0;
      return tb - ta;
    });
    const latestStart = sorted.find(l => Number(l.attemptNumber) === 1);
    const startTime = latestStart?.attemptedAt ? new Date(latestStart.attemptedAt).getTime() : null;
    const keep = sorted.filter(l => {
      const t = l.attemptedAt ? new Date(l.attemptedAt).getTime() : 0;
      return startTime === null || t >= startTime;
    });
    return keep.sort((a, b) => {
      const ta = a.attemptedAt ? new Date(a.attemptedAt).getTime() : 0;
      const tb = b.attemptedAt ? new Date(b.attemptedAt).getTime() : 0;
      return ta - tb;
    });
  }, [logs]);

  const latestCycleRetries = React.useMemo(() => {
    if (!retries.length) return [];
    const sorted = [...retries].sort((a, b) => {
      const ta = a.scheduledAt ? new Date(a.scheduledAt).getTime() : 0;
      const tb = b.scheduledAt ? new Date(b.scheduledAt).getTime() : 0;
      return tb - ta;
    });
    const latestStart = sorted.find(r => Number(r.attemptNumber) === 1);
    const startTime = latestStart?.scheduledAt ? new Date(latestStart.scheduledAt).getTime() : null;
    const keep = sorted.filter(r => {
      const t = r.scheduledAt ? new Date(r.scheduledAt).getTime() : 0;
      return startTime === null || t >= startTime;
    });
    return keep.sort((a, b) => {
      const ta = a.scheduledAt ? new Date(a.scheduledAt).getTime() : 0;
      const tb = b.scheduledAt ? new Date(b.scheduledAt).getTime() : 0;
      return ta - tb;
    });
  }, [retries]);

  const handleCancel = async () => {
    try {
      await notificationApi.cancel(id);
      toast.success('Notification cancelled');
      const r = await notificationApi.getById(id);
      setNotification(r.data);
    } catch { toast.error('Cannot cancel notification'); }
  };

  const handleRetry = async () => {
    try {
      await notificationApi.retry(id);
      toast.success('Notification re-queued for retry');
      const r = await notificationApi.getById(id);
      setNotification(r.data);
    } catch { toast.error('Cannot retry this notification'); }
  };

  if (!notification) return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="loading-spinner" />
      </div>
    </div>
  );

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <div className="modal-title">Notification #{notification.id}</div>
            <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
              Created {notification.createdAt ? formatIstDateTime(notification.createdAt, { withSeconds: true, withYear: true, hour12: true }) + ' IST' : '-'}
            </div>
          </div>
          <button className="modal-close" onClick={onClose}>×</button>
        </div>

        <div className="modal-body">
          {/* Status bar */}
          <div className="flex items-center gap-2 mb-4">
            <StatusBadge status={notification.status} />
            <ChannelBadge channel={notification.channel} />
            <PriorityBadge priority={notification.priority} />
            {notification.retryCount > 0 && (
              <span className="tag">Retry {notification.retryCount}/{notification.maxRetries}</span>
            )}
          </div>

          {/* Tabs */}
          <div className="tabs">
            {['details', 'logs', 'retries'].map(t => (
              <button key={t} className={`tab ${tab === t ? 'active' : ''}`} onClick={() => setTab(t)}>
                {t.charAt(0).toUpperCase() + t.slice(1)}
                {t === 'logs' && latestCycleLogs.length > 0 && <span style={{ marginLeft: 4, fontSize: 10, background: 'var(--accent-blue)', color: '#fff', borderRadius: '50%', padding: '1px 5px' }}>{latestCycleLogs.length}</span>}
                {t === 'retries' && latestCycleRetries.length > 0 && <span style={{ marginLeft: 4, fontSize: 10, background: 'var(--accent-purple)', color: '#fff', borderRadius: '50%', padding: '1px 5px' }}>{latestCycleRetries.length}</span>}
              </button>
            ))}
          </div>

          {tab === 'details' && (
            <>
              <div className="detail-grid">
                {[
                  { label: 'Recipient',    value: notification.recipient },
                  { label: 'Channel',      value: notification.channel },
                  { label: 'Status',       value: notification.status },
                  { label: 'Priority',     value: notification.priority },
                  { label: 'Retry Count',  value: `${notification.retryCount} / ${notification.maxRetries}` },
                  { label: 'Sent At (IST)',      value: notification.sentAt ? formatIstDateTime(notification.sentAt, { withSeconds: true, hour12: true }) : '—' },
                  { label: 'Scheduled At (IST)', value: notification.scheduledAt ? formatIstDateTime(notification.scheduledAt, { withSeconds: false, hour12: true }) : '—' },
                  { label: 'Template ID',  value: notification.templateId || '—' },
                ].map((item, i) => (
                  <div key={i} className="detail-item">
                    <div className="detail-item-label">{item.label}</div>
                    <div className="detail-item-value">{item.value}</div>
                  </div>
                ))}
              </div>

              {notification.subject && (
                <div style={{ marginBottom: 12 }}>
                  <div className="form-label">Subject</div>
                  <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: 8, padding: '10px 14px', fontSize: 13 }}>
                    {notification.subject}
                  </div>
                </div>
              )}

              <div className="form-label">Message Content</div>
              <pre style={{
                background: 'var(--bg-surface)', border: '1px solid var(--border)',
                borderRadius: 8, padding: '12px 14px', fontSize: 12,
                fontFamily: 'var(--font-mono)', whiteSpace: 'pre-wrap',
                wordBreak: 'break-word', color: 'var(--text-secondary)', maxHeight: 150, overflowY: 'auto',
              }}>
                {notification.messageContent}
              </pre>

              {notification.errorMessage && (
                <div style={{
                  marginTop: 12, padding: '10px 14px',
                  background: 'rgba(248,113,113,0.08)', border: '1px solid rgba(248,113,113,0.25)',
                  borderRadius: 8, fontSize: 12, color: 'var(--accent-red)', fontFamily: 'var(--font-mono)',
                }}>
                  ✗ {notification.errorMessage}
                </div>
              )}

              {/* Actions */}
              <div className="flex gap-2 mt-4">
                {notification.status === 'FAILED' && notification.retryCount < notification.maxRetries && (
                  <button className="btn btn-primary btn-sm" onClick={handleRetry}>↺ Retry Now</button>
                )}
                {!['SENT', 'CANCELLED', 'FAILED'].includes(notification.status) && (
                  <button className="btn btn-danger btn-sm" onClick={handleCancel}>✕ Cancel</button>
                )}
                <button className="btn btn-ghost btn-sm" onClick={onClose}>Close</button>
              </div>
            </>
          )}

          {tab === 'logs' && (
            <div className="table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>Attempt</th>
                    <th>Status</th>
                    <th>Response</th>
                    <th>Duration</th>
                    <th>Time (IST)</th>
                  </tr>
                </thead>
                <tbody>
                  {latestCycleLogs.length === 0 ? (
                    <tr><td colSpan={5} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 24 }}>No delivery logs yet</td></tr>
                  ) : latestCycleLogs.map(log => (
                    <tr key={log.id}>
                      <td className="mono">#{log.attemptNumber}</td>
                      <td><StatusBadge status={log.status} /></td>
                      <td style={{ maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontSize: 12, color: 'var(--text-muted)' }}>
                        {log.responseMessage}
                      </td>
                      <td className="mono">{log.durationMs}ms</td>
                      <td className="mono">{log.attemptedAt ? formatIstTime(log.attemptedAt, true, true) : '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {tab === 'retries' && (
            <div className="table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>Attempt</th>
                    <th>Status</th>
                    <th>Delay</th>
                    <th>Scheduled (IST)</th>
                    <th>Executed (IST)</th>
                  </tr>
                </thead>
                <tbody>
                  {latestCycleRetries.length === 0 ? (
                    <tr><td colSpan={5} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 24 }}>No retry attempts</td></tr>
                  ) : latestCycleRetries.map(r => (
                    <tr key={r.id}>
                      <td className="mono">#{r.attemptNumber}</td>
                      <td><StatusBadge status={r.status} /></td>
                      <td className="mono">{(r.delayMs / 1000).toFixed(1)}s</td>
                      <td className="mono">{r.scheduledAt ? formatIstTime(r.scheduledAt, true, true) : '-'}</td>
                      <td className="mono">{r.executedAt ? formatIstTime(r.executedAt, true, true) : '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Notifications List Page ──────────────────────────────────────
export default function Notifications() {
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading]  = useState(true);
  const [filter, setFilter]    = useState('ALL');
  const [selected, setSelected] = useState(null);

  const fetchNotifications = useCallback(async () => {
    try {
      const params = filter !== 'ALL' ? { status: filter } : {};
      const r = await notificationApi.getAll(params);
      const sorted = Array.isArray(r.data)
        ? [...r.data].sort((a, b) => (a.id ?? 0) - (b.id ?? 0))
        : [];
      setNotifications(sorted);
    } catch { toast.error('Failed to load notifications'); }
    finally { setLoading(false); }
  }, [filter]);

  useEffect(() => {
    fetchNotifications();
    const id = setInterval(fetchNotifications, 3000);
    return () => clearInterval(id);
  }, [fetchNotifications]);

  return (
    <div className="page-content">
      {selected && (
        <NotificationDetail id={selected} onClose={() => { setSelected(null); fetchNotifications(); }} />
      )}

      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 24, fontWeight: 800 }}>Notifications</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: 13, marginTop: 4 }}>
            {notifications.length} notification(s) found
          </p>
        </div>
        <div className="flex gap-2">
          <button className="btn btn-ghost btn-sm" onClick={fetchNotifications}>↺ Refresh</button>
          <button className="btn btn-primary" onClick={() => navigate('/notifications/new')}>
            + New Notification
          </button>
        </div>
      </div>

      {/* Filter Tabs */}
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 20 }}>
        {STATUSES.map(s => (
          <button
            key={s}
            className={`tab ${filter === s ? 'active' : ''}`}
            style={{ padding: '5px 12px', fontSize: 11, fontFamily: 'var(--font-mono)' }}
            onClick={() => setFilter(s)}
          >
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
                  <th>ID</th>
                  <th>Recipient</th>
                  <th>Channel</th>
                  <th>Subject</th>
                  <th>Status</th>
                  <th>Priority</th>
                  <th>Retries</th>
                  <th>Created</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {notifications.length === 0 ? (
                  <tr>
                    <td colSpan={9}>
                      <div className="empty-state">
                        <div className="empty-state-icon">⚡</div>
                        <div className="empty-state-title">No notifications found</div>
                        <div className="empty-state-desc">
                          {filter !== 'ALL' ? `No ${filter} notifications` : 'Create your first notification'}
                        </div>
                      </div>
                    </td>
                  </tr>
                ) : notifications.map((n, idx) => (
                  <tr key={n.id} style={{ cursor: 'pointer' }} onClick={() => setSelected(n.id)}>
                    <td className="mono" style={{ color: 'var(--accent-blue)' }}>#{idx + 1}</td>
                    <td className="td-primary">{n.recipient}</td>
                    <td><ChannelBadge channel={n.channel} /></td>
                    <td style={{ maxWidth: 160, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontSize: 12, color: 'var(--text-muted)' }}>
                      {n.subject || <span style={{ opacity: 0.4 }}>—</span>}
                    </td>
                    <td><StatusBadge status={n.status} /></td>
                    <td><PriorityBadge priority={n.priority} /></td>
                    <td className="mono" style={{ color: n.retryCount > 0 ? 'var(--accent-orange)' : 'var(--text-muted)' }}>
                      {n.retryCount}/{n.maxRetries}
                    </td>
                    <td className="mono">{n.createdAt ? formatIstDateTime(n.createdAt, { withSeconds: false, hour12: true }) : '-'}</td>
                    <td onClick={e => e.stopPropagation()}>
                      <div className="flex gap-2">
                        <button className="btn btn-ghost btn-sm" onClick={() => setSelected(n.id)}>View</button>
                        {n.status === 'FAILED' && n.retryCount < n.maxRetries && (
                          <button className="btn btn-sm" style={{ background: 'rgba(79,124,255,0.15)', color: 'var(--accent-blue)', border: '1px solid rgba(79,124,255,0.3)' }}
                            onClick={async () => {
                              try { await notificationApi.retry(n.id); toast.success('Re-queued'); fetchNotifications(); }
                              catch { toast.error('Retry failed'); }
                            }}>
                            ↺ Retry
                          </button>
                        )}
                      </div>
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
