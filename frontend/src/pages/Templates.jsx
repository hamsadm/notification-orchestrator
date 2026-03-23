import React, { useState, useEffect, useCallback } from 'react';
import toast from 'react-hot-toast';
import { templateApi } from '../services/api';
import { ChannelBadge } from '../components/ui/Badges';
import { format } from 'date-fns';

const CHANNELS = ['EMAIL', 'SMS', 'SLACK'];

const SAMPLE_TEMPLATES = [
  {
    name: 'Welcome Email',
    description: 'Onboarding welcome message for new users',
    channel: 'EMAIL',
    subject: 'Welcome to {{appName}}, {{firstName}}!',
    body: 'Hi {{firstName}},\n\nWelcome to {{appName}}! Your account has been successfully created.\n\nYou can now log in at: {{loginUrl}}\n\nBest regards,\nThe {{appName}} Team',
    placeholderKeys: 'firstName,appName,loginUrl',
  },
  {
    name: 'Password Reset Email',
    description: 'Password reset link email',
    channel: 'EMAIL',
    subject: 'Reset your {{appName}} password',
    body: 'Hi {{firstName}},\n\nWe received a request to reset your password.\n\nClick the link below to set a new password:\n{{resetLink}}\n\nThis link expires in {{expiryMinutes}} minutes.\n\nIf you did not request this, please ignore this email.',
    placeholderKeys: 'firstName,appName,resetLink,expiryMinutes',
  },
  {
    name: 'OTP SMS',
    description: 'One-time password via SMS',
    channel: 'SMS',
    subject: '',
    body: 'Your {{appName}} OTP is: {{otp}}. Valid for {{minutes}} minutes. Do not share this code.',
    placeholderKeys: 'appName,otp,minutes',
  },
  {
    name: 'Order Confirmation SMS',
    description: 'Order placed confirmation via SMS',
    channel: 'SMS',
    subject: '',
    body: 'Order #{{orderId}} confirmed! Total: {{amount}}. Estimated delivery: {{deliveryDate}}. Track at: {{trackingUrl}}',
    placeholderKeys: 'orderId,amount,deliveryDate,trackingUrl',
  },
  {
    name: 'Slack Alert',
    description: 'System alert notification for Slack',
    channel: 'SLACK',
    subject: '',
    body: ':warning: *Alert from {{service}}*\n\n> {{message}}\n\nSeverity: *{{severity}}*\nTime: {{timestamp}}',
    placeholderKeys: 'service,message,severity,timestamp',
  },
  {
    name: 'Slack System Alert',
    description: 'System status alert for Slack',
    channel: 'SLACK',
    subject: '',
    body: ':rotating_light: *Incident {{incidentId}}* in {{service}}\nStatus: {{status}}\nImpact: {{impact}}\nOwner: {{owner}}\nLink: {{incidentUrl}}',
    placeholderKeys: 'incidentId,service,status,impact,owner,incidentUrl',
  },
];

function TemplateForm({ initial, onSave, onCancel }) {
  const [form, setForm] = useState(initial || {
    name: '', description: '', channel: 'EMAIL', subject: '', body: '', placeholderKeys: '', active: true,
  });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.body.trim()) {
      toast.error('Name and body are required');
      return;
    }
    setLoading(true);
    try {
      await onSave(form);
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <div className="form-row">
        <div className="form-group">
          <label className="form-label">Template Name <span className="required">*</span></label>
          <input className="form-input" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="e.g. Welcome Email" />
        </div>
        <div className="form-group">
          <label className="form-label">Channel <span className="required">*</span></label>
          <select className="form-select" value={form.channel} onChange={e => setForm(f => ({ ...f, channel: e.target.value }))}>
            {CHANNELS.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
      </div>
      <div className="form-group">
        <label className="form-label">Description</label>
        <input className="form-input" value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} placeholder="Brief description of this template" />
      </div>
      {form.channel === 'EMAIL' && (
        <div className="form-group">
          <label className="form-label">Subject</label>
          <input className="form-input" value={form.subject} onChange={e => setForm(f => ({ ...f, subject: e.target.value }))} placeholder="Email subject (supports {{placeholders}})" />
        </div>
      )}
      <div className="form-group">
        <label className="form-label">Body <span className="required">*</span></label>
        <textarea
          className="form-textarea"
          rows={8}
          value={form.body}
          onChange={e => setForm(f => ({ ...f, body: e.target.value }))}
          placeholder="Message body. Use {{variableName}} for dynamic content."
        />
        <div className="form-hint">Use {'{{variableName}}'} for dynamic placeholders</div>
      </div>
      <div className="form-group">
        <label className="form-label">Placeholder Keys</label>
        <input className="form-input" value={form.placeholderKeys} onChange={e => setForm(f => ({ ...f, placeholderKeys: e.target.value }))} placeholder="Comma-separated: firstName,email,code" />
        <div className="form-hint">List variable names so senders know what to fill in</div>
      </div>
      <div className="form-group" style={{ marginBottom: 0 }}>
        <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 13, color: 'var(--text-secondary)' }}>
          <input type="checkbox" checked={form.active} onChange={e => setForm(f => ({ ...f, active: e.target.checked }))} />
          Active (available for use)
        </label>
      </div>
      <div className="divider" />
      <div className="flex gap-2">
        <button type="submit" className="btn btn-primary" disabled={loading}>
          {loading ? '⟳ Saving...' : '✓ Save Template'}
        </button>
        <button type="button" className="btn btn-ghost" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  );
}

export default function Templates() {
  const [templates, setTemplates]   = useState([]);
  const [loading, setLoading]       = useState(true);
  const [mode, setMode]             = useState('list'); // list | create | edit | view
  const [selected, setSelected]     = useState(null);
  const [preview, setPreview]       = useState(null);

  const fetchTemplates = useCallback(async () => {
    try {
      const r = await templateApi.getAll();
      setTemplates(r.data);
    } catch { toast.error('Failed to load templates'); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchTemplates(); }, [fetchTemplates]);

  const handleCreate = async (form) => {
    try {
      await templateApi.create(form);
      toast.success('Template created!');
      fetchTemplates();
      setMode('list');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create template');
    }
  };

  const handleUpdate = async (form) => {
    try {
      await templateApi.update(selected.id, form);
      toast.success('Template updated!');
      fetchTemplates();
      setMode('list');
      setSelected(null);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update template');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this template?')) return;
    try {
      await templateApi.delete(id);
      toast.success('Template deleted');
      fetchTemplates();
    } catch { toast.error('Failed to delete'); }
  };

  const handleSeedSamples = async () => {
    let created = 0;
    for (const t of SAMPLE_TEMPLATES) {
      try { await templateApi.create({ ...t, active: true }); created++; }
      catch { /* skip duplicates */ }
    }
    toast.success(`${created} sample template(s) created`);
    fetchTemplates();
  };

  return (
    <div className="page-content">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 24, fontWeight: 800 }}>Templates</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: 13, marginTop: 4 }}>
            Reusable notification templates with dynamic placeholders
          </p>
        </div>
        {mode === 'list' && (
          <div className="flex gap-2">
            <button className="btn btn-ghost btn-sm" onClick={handleSeedSamples}>⊕ Load Samples</button>
            <button className="btn btn-primary" onClick={() => setMode('create')}>+ New Template</button>
          </div>
        )}
        {mode !== 'list' && (
          <button className="btn btn-ghost" onClick={() => { setMode('list'); setSelected(null); }}>← Back</button>
        )}
      </div>

      {mode === 'create' && (
        <div className="card">
          <div className="card-title" style={{ marginBottom: 20 }}>Create Template</div>
          <TemplateForm onSave={handleCreate} onCancel={() => setMode('list')} />
        </div>
      )}

      {mode === 'edit' && selected && (
        <div className="card">
          <div className="card-title" style={{ marginBottom: 20 }}>Edit Template: {selected.name}</div>
          <TemplateForm
            initial={selected}
            onSave={handleUpdate}
            onCancel={() => { setMode('list'); setSelected(null); }}
          />
        </div>
      )}

      {mode === 'list' && (
        loading ? <div className="loading-spinner" /> : (
          <>
            {templates.length === 0 ? (
              <div className="card">
                <div className="empty-state">
                  <div className="empty-state-icon">◈</div>
                  <div className="empty-state-title">No templates yet</div>
                  <div className="empty-state-desc">Create your first template or load sample templates</div>
                  <div style={{ marginTop: 16, display: 'flex', gap: 8, justifyContent: 'center' }}>
                    <button className="btn btn-primary" onClick={() => setMode('create')}>+ Create Template</button>
                    <button className="btn btn-ghost" onClick={handleSeedSamples}>⊕ Load Samples</button>
                  </div>
                </div>
              </div>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: 16 }}>
                {templates.map(t => (
                  <div key={t.id} className="card" style={{ cursor: 'pointer', transition: 'border-color 0.15s' }}
                    onMouseEnter={e => e.currentTarget.style.borderColor = 'var(--border-bright)'}
                    onMouseLeave={e => e.currentTarget.style.borderColor = 'var(--border)'}
                  >
                    <div className="card-header" style={{ marginBottom: 12 }}>
                      <div>
                        <div style={{ fontFamily: 'var(--font-display)', fontSize: 15, fontWeight: 700 }}>{t.name}</div>
                        {t.description && <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 3 }}>{t.description}</div>}
                      </div>
                      <ChannelBadge channel={t.channel} />
                    </div>

                    {t.subject && (
                      <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginBottom: 8, padding: '6px 10px', background: 'var(--bg-surface)', borderRadius: 6 }}>
                        <span style={{ color: 'var(--text-muted)' }}>Subject: </span>{t.subject}
                      </div>
                    )}

                    <pre style={{
                      fontSize: 11.5, fontFamily: 'var(--font-mono)', whiteSpace: 'pre-wrap',
                      color: 'var(--text-muted)', maxHeight: 100, overflow: 'hidden',
                      background: 'var(--bg-surface)', borderRadius: 6, padding: '8px 10px',
                      marginBottom: 12, borderLeft: '2px solid var(--border-bright)',
                    }}>
                      {t.body}
                    </pre>

                    {t.placeholderKeys && (
                      <div className="flex gap-1 flex-wrap" style={{ marginBottom: 12 }}>
                        {t.placeholderKeys.split(',').map(k => k.trim()).filter(Boolean).map(k => (
                          <span key={k} className="tag">{'{{' + k + '}}'}</span>
                        ))}
                      </div>
                    )}

                    <div className="flex items-center justify-between">
                      <div className="flex gap-1">
                        <span className={`badge ${t.active ? 'badge-SENT' : 'badge-CANCELLED'}`}>
                          {t.active ? 'ACTIVE' : 'INACTIVE'}
                        </span>
                        <span style={{ fontSize: 11, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
                          #{t.id}
                        </span>
                      </div>
                      <div className="flex gap-1">
                        <button className="btn btn-ghost btn-sm" onClick={() => { setSelected(t); setMode('edit'); }}>
                          ✎ Edit
                        </button>
                        <button className="btn btn-danger btn-sm" onClick={() => handleDelete(t.id)}>
                          ✕
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )
      )}
    </div>
  );
}
