import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { formatDistanceToNow } from 'date-fns';
import { notificationApi } from '../services/api';
import { StatusBadge, ChannelBadge } from '../components/ui/Badges';
import { formatIstDate, formatIstTime } from '../utils/time';

export default function Scheduler() {
  const navigate = useNavigate();
  const [scheduled, setScheduled] = useState([]);
  const [loading, setLoading]     = useState(true);

  const fetchScheduled = useCallback(async () => {
    try {
      const r = await notificationApi.getAll({ status: 'SCHEDULED' });
      setScheduled(r.data);
    } catch { toast.error('Failed to load scheduled notifications'); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => {
    fetchScheduled();
    const id = setInterval(fetchScheduled, 10000);
    return () => clearInterval(id);
  }, [fetchScheduled]);

  const handleCancel = async (id) => {
    if (!window.confirm('Cancel this scheduled notification?')) return;
    try {
      await notificationApi.cancel(id);
      toast.success('Notification cancelled');
      fetchScheduled();
    } catch { toast.error('Failed to cancel'); }
  };

  return (
    <div className="page-content">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 24, fontWeight: 800 }}>Scheduler</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: 13, marginTop: 4 }}>
            Manage upcoming scheduled notifications
          </p>
        </div>
        <div className="flex gap-2">
          <button className="btn btn-ghost btn-sm" onClick={fetchScheduled}>↺ Refresh</button>
          <button className="btn btn-primary" onClick={() => navigate('/notifications/new')}>
            + Schedule Notification
          </button>
        </div>
      </div>

      {/* Explainer */}
      <div style={{
        background: 'linear-gradient(135deg, rgba(79,124,255,0.08), rgba(167,139,250,0.06))',
        border: '1px solid rgba(79,124,255,0.2)',
        borderRadius: 12,
        padding: '16px 20px',
        marginBottom: 24,
        display: 'flex',
        gap: 16,
        alignItems: 'flex-start',
      }}>
        <div style={{ fontSize: 24 }}>◷</div>
        <div>
          <div style={{ fontWeight: 600, color: 'var(--text-primary)', marginBottom: 4 }}>How Scheduling Works</div>
          <div style={{ fontSize: 12.5, color: 'var(--text-muted)', lineHeight: 1.7 }}>
            Notifications scheduled for the future are stored with <span style={{ color: 'var(--accent-blue)' }}>SCHEDULED</span> status.
            The scheduler polls every 10 seconds and automatically enqueues them when their delivery time arrives.
            You can cancel scheduled notifications before they are processed.
          </div>
        </div>
      </div>

      {loading ? <div className="loading-spinner" /> : (
        scheduled.length === 0 ? (
          <div className="card">
            <div className="empty-state">
              <div className="empty-state-icon">◷</div>
              <div className="empty-state-title">No scheduled notifications</div>
              <div className="empty-state-desc">Schedule a notification with a future delivery time</div>
              <button className="btn btn-primary" style={{ marginTop: 16 }} onClick={() => navigate('/notifications/new')}>
                + Schedule Notification
              </button>
            </div>
          </div>
        ) : (
          <>
            <div style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 14, fontFamily: 'var(--font-mono)' }}>
              {scheduled.length} notification{scheduled.length !== 1 ? 's' : ''} scheduled
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {scheduled
                .sort((a, b) => new Date(a.scheduledAt) - new Date(b.scheduledAt))
                .map(n => {
                  const scheduledDate = new Date(n.scheduledAt);
                  const isOverdue     = scheduledDate < new Date();
                  return (
                    <div key={n.id} className="card" style={{ padding: '18px 20px' }}>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div style={{
                            width: 42, height: 42, borderRadius: 10,
                            background: isOverdue ? 'rgba(248,113,113,0.12)' : 'rgba(79,124,255,0.12)',
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            fontSize: 20, color: isOverdue ? 'var(--accent-red)' : 'var(--accent-blue)',
                          }}>
                            ◷
                          </div>
                          <div>
                            <div style={{ fontWeight: 600, color: 'var(--text-primary)', fontSize: 14, marginBottom: 3 }}>
                              {n.recipient}
                            </div>
                            <div className="flex gap-2 items-center">
                              <ChannelBadge channel={n.channel} />
                              <StatusBadge status={n.status} />
                              <span style={{ fontSize: 11, fontFamily: 'var(--font-mono)', color: 'var(--text-muted)' }}>#{n.id}</span>
                            </div>
                          </div>
                        </div>

                        <div style={{ textAlign: 'right' }}>
                          <div style={{
                            fontFamily: 'var(--font-display)',
                            fontSize: 15,
                            fontWeight: 700,
                            color: isOverdue ? 'var(--accent-red)' : 'var(--accent-blue)',
                          }}>
                            {formatIstDate(scheduledDate, true)}
                          </div>
                          <div style={{ fontSize: 13, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', marginBottom: 8 }}>
                            {formatIstTime(scheduledDate, true, true)} IST
                            {' · '}
                            <span style={{ color: isOverdue ? 'var(--accent-red)' : 'var(--accent-green)' }}>
                              {isOverdue ? 'processing...' : formatDistanceToNow(scheduledDate, { addSuffix: true })}
                            </span>
                          </div>
                          <button className="btn btn-danger btn-sm" onClick={() => handleCancel(n.id)}>
                            ✕ Cancel
                          </button>
                        </div>
                      </div>

                      {(n.subject || n.messageContent) && (
                        <>
                          <div style={{ height: 1, background: 'var(--border)', margin: '14px 0' }} />
                          {n.subject && (
                            <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginBottom: 6 }}>
                              <span style={{ color: 'var(--text-muted)' }}>Subject: </span>{n.subject}
                            </div>
                          )}
                          <div style={{
                            fontSize: 12, fontFamily: 'var(--font-mono)', color: 'var(--text-muted)',
                            maxHeight: 60, overflow: 'hidden', whiteSpace: 'pre-wrap',
                          }}>
                            {n.messageContent?.length > 120 ? n.messageContent.substring(0, 120) + '...' : n.messageContent}
                          </div>
                        </>
                      )}
                    </div>
                  );
                })}
            </div>
          </>
        )
      )}
    </div>
  );
}
