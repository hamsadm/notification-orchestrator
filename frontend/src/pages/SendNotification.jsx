import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { notificationApi, templateApi } from '../services/api';
import { formatIstDateTime, getIstInputValue, normalizeScheduledAtToIst } from '../utils/time';

const CHANNELS = ['EMAIL', 'SMS', 'SLACK'];

export default function SendNotification() {
  const navigate = useNavigate();
  const [templates, setTemplates]     = useState([]);
  const [useTemplate, setUseTemplate] = useState(false);
  const [preview, setPreview]         = useState(null);
  const [loading, setLoading]         = useState(false);
  const [errors, setErrors]           = useState({});

  const [form, setForm] = useState({
    recipient:         '',
    channel:           'EMAIL',
    subject:           '',
    messageContent:    '',
    templateId:        '',
    templateVariables: {},
    scheduledAt:       '',
    priority:          5,
    maxRetries:        3,
  });

  const [variableKeys, setVariableKeys] = useState([]);
  const [varValues, setVarValues]       = useState({});

  useEffect(() => {
    const extractArray = (payload) => {
      if (Array.isArray(payload)) return payload;
      if (payload && typeof payload === 'object') {
        const direct =
          Array.isArray(payload.data) ? payload.data :
          Array.isArray(payload.content) ? payload.content :
          Array.isArray(payload.templates) ? payload.templates :
          null;
        if (direct) return direct;
        // last-resort: first array value in the object
        const firstArray = Object.values(payload).find(v => Array.isArray(v));
        if (firstArray) return firstArray;
      }
      return [];
    };

    templateApi.getAll()
      .then(r => {
        const raw = extractArray(r.data);
        setTemplates(raw.map(t => ({
          ...t,
          channel: String(t.channel || '').trim().toUpperCase(),
        })));
      })
      .catch(() => {});
  }, []);

  const selectedTemplate = templates.find(t => String(t.id) === String(form.templateId));

  useEffect(() => {
    if (selectedTemplate?.placeholderKeys) {
      const keys = selectedTemplate.placeholderKeys.split(',').map(k => k.trim()).filter(Boolean);
      setVariableKeys(keys);
      const init = {};
      keys.forEach(k => { init[k] = ''; });
      setVarValues(init);
    } else {
      setVariableKeys([]);
      setVarValues({});
    }
  }, [selectedTemplate]);

  const handleChange = (field, value) => {
    setForm(f => {
      if (field === 'channel' && value !== 'EMAIL' && f.subject) {
        return { ...f, [field]: value, subject: '' };
      }
      return { ...f, [field]: value };
    });
    if (errors[field]) setErrors(e => ({ ...e, [field]: '' }));
  };

  const handlePreview = async () => {
    if (!form.templateId) return;
    try {
      const r = await templateApi.preview({ templateId: Number(form.templateId), variables: varValues });
      setPreview(r.data);
    } catch { toast.error('Preview failed'); }
  };

  const isValidEmail = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
  const isValidE164  = (value) => /^\+\d{8,15}$/.test(value);
  const isValidSlack = (value) => /^(#|@)[\w.-]{1,80}$/.test(value);

  const validate = () => {
    const e = {};
    const recipient = form.recipient.trim();
    if (!recipient) {
      e.recipient = 'Recipient is required';
    } else if (form.channel === 'EMAIL' && !isValidEmail(recipient)) {
      e.recipient = 'Enter a valid email address';
    } else if (form.channel === 'SMS' && !isValidE164(recipient)) {
      e.recipient = 'Use E.164 format like +919876543210';
    } else if (form.channel === 'SLACK' && !isValidSlack(recipient)) {
      e.recipient = 'Use #channel or @username';
    }
    if (form.channel === 'EMAIL' && !useTemplate && !form.subject.trim()) {
      e.subject = 'Subject is required for email';
    }
    if (!useTemplate && !form.messageContent.trim()) e.messageContent = 'Message content is required';
    if (useTemplate && !form.templateId) e.templateId = 'Please select a template';
    return e;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length) { setErrors(errs); }
    else if (Object.keys(errors).length) { setErrors({}); }

    setLoading(true);
    try {
      const payload = {
        recipient:      form.recipient,
        channel:        form.channel,
        subject:        form.channel === 'EMAIL' ? (form.subject || undefined) : undefined,
        messageContent: !useTemplate ? form.messageContent : undefined,
        templateId:     useTemplate ? Number(form.templateId) : undefined,
        templateVariables: useTemplate ? varValues : undefined,
        scheduledAt:    form.scheduledAt ? normalizeScheduledAtToIst(form.scheduledAt) : undefined,
        priority:       Number(form.priority),
        maxRetries:     Number(form.maxRetries),
      };

      await notificationApi.create(payload);
      toast.success('Notification created successfully!');
      navigate('/notifications');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create notification');
    } finally {
      setLoading(false);
    }
  };

  const summaryItems = [
    { label: 'Channel', value: form.channel },
    { label: 'Recipient', value: form.recipient || '—' },
    {
      label: 'Subject',
      value: useTemplate ? (preview?.subject || '—') : (form.subject || '—'),
    },
    {
      label: 'Message',
      value: useTemplate ? (preview?.body || '—') : (form.messageContent || '—'),
    },
    {
      label: 'Schedule',
      value: form.scheduledAt ? formatIstDateTime(form.scheduledAt, { withSeconds: false, withYear: true, hour12: true }) + ' IST' : 'Send immediately',
    },
    { label: 'Priority', value: String(form.priority) },
    { label: 'Max Retries', value: String(form.maxRetries) },
  ];

  return (
    <div className="page-content">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 24, fontWeight: 800 }}>
            Send Notification
          </h1>
          <p style={{ color: 'var(--text-muted)', fontSize: 13, marginTop: 4 }}>
            Compose and dispatch a notification through any channel
          </p>
        </div>
        <button className="btn btn-ghost" onClick={() => navigate('/notifications')}>← Back</button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 380px', gap: 20 }}>
        {/* Main Form */}
        <form onSubmit={handleSubmit}>
          {/* Recipient & Channel */}
          <div className="card mb-4">
            <div className="card-title" style={{ marginBottom: 20 }}>📬 Delivery Target</div>
            <div className="form-row">
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Recipient <span className="required">*</span></label>
                <input
                  className="form-input"
                  placeholder="email@example.com / +91XXXXXXXXXX / #channel"
                  value={form.recipient}
                  onChange={e => handleChange('recipient', e.target.value)}
                />
                {errors.recipient && <div className="form-error">{errors.recipient}</div>}
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Channel <span className="required">*</span></label>
                <select className="form-select" value={form.channel} onChange={e => handleChange('channel', e.target.value)}>
                  {CHANNELS.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
            </div>
          </div>

          {/* Message */}
          <div className="card mb-4">
            <div className="flex items-center justify-between" style={{ marginBottom: 20 }}>
              <div className="card-title">✉ Message</div>
              <div className="flex items-center gap-2">
                <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Use Template</span>
                <button
                  type="button"
                  onClick={() => { setUseTemplate(!useTemplate); setPreview(null); }}
                  style={{
                    width: 40, height: 22, borderRadius: 100,
                    background: useTemplate ? 'var(--accent-blue)' : 'var(--bg-hover)',
                    border: '1px solid var(--border)', cursor: 'pointer',
                    position: 'relative', transition: 'background 0.2s',
                  }}
                >
                  <span style={{
                    position: 'absolute', top: 2,
                    left: useTemplate ? 20 : 2,
                    width: 16, height: 16, borderRadius: '50%',
                    background: '#fff', transition: 'left 0.2s',
                  }} />
                </button>
              </div>
            </div>

            {useTemplate ? (
              <>
                <div className="form-group">
                  <label className="form-label">Template <span className="required">*</span></label>
                  <select
                    className="form-select"
                    value={form.templateId}
                    onChange={e => handleChange('templateId', e.target.value)}
                  >
                    <option value="">— Select a template —</option>
                    {templates.filter(t => t.channel === form.channel).map(t => (
                      <option key={t.id} value={t.id}>{t.name}</option>
                    ))}
                    {templates.filter(t => t.channel === form.channel).length === 0 && templates.length > 0 && (
                      <optgroup label="All Templates">
                        {templates.map(t => (
                          <option key={t.id} value={t.id}>{t.name}{t.channel ? ` (${t.channel})` : ''}</option>
                        ))}
                      </optgroup>
                    )}
                    {templates.filter(t => t.channel !== form.channel).length > 0 && (
                      <optgroup label="Other Channels">
                        {templates.filter(t => t.channel !== form.channel).map(t => (
                          <option key={t.id} value={t.id}>{t.name} ({t.channel})</option>
                        ))}
                      </optgroup>
                    )}
                  </select>
                  {errors.templateId && <div className="form-error">{errors.templateId}</div>}
                </div>

                {variableKeys.length > 0 && (
                  <div>
                    <div className="form-label">Template Variables</div>
                    <div className="form-row">
                      {variableKeys.map(key => (
                        <div key={key} className="form-group" style={{ marginBottom: 10 }}>
                          <label className="form-label">{`{{${key}}}`}</label>
                          <input
                            className="form-input"
                            placeholder={`Value for ${key}`}
                            value={varValues[key] || ''}
                            onChange={e => setVarValues(v => ({ ...v, [key]: e.target.value }))}
                          />
                        </div>
                      ))}
                    </div>
                    <button type="button" className="btn btn-ghost btn-sm" onClick={handlePreview}>
                      👁 Preview Message
                    </button>
                  </div>
                )}

                {preview && (
                  <div style={{
                    marginTop: 14, padding: '14px 16px',
                    background: 'var(--bg-surface)', border: '1px solid var(--border)',
                    borderRadius: 8,
                  }}>
                    <div className="form-label">Preview</div>
                    {preview.subject && <div style={{ color: 'var(--text-primary)', marginBottom: 8, fontWeight: 600 }}>{preview.subject}</div>}
                    <pre style={{ fontSize: 12, fontFamily: 'var(--font-mono)', whiteSpace: 'pre-wrap', color: 'var(--text-secondary)' }}>{preview.body}</pre>
                  </div>
                )}
              </>
            ) : (
              <>
                {form.channel === 'EMAIL' && (
                  <div className="form-group">
                    <label className="form-label">
                      Subject {!useTemplate && <span className="required">*</span>}
                    </label>
                    <input
                      className="form-input"
                      placeholder="Email subject (optional)"
                      value={form.subject}
                      onChange={e => handleChange('subject', e.target.value)}
                    />
                    {errors.subject && <div className="form-error">{errors.subject}</div>}
                  </div>
                )}
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Message Content <span className="required">*</span></label>
                  <textarea
                    className="form-textarea"
                    placeholder="Enter your notification message..."
                    rows={5}
                    value={form.messageContent}
                    onChange={e => handleChange('messageContent', e.target.value)}
                  />
                  {errors.messageContent && <div className="form-error">{errors.messageContent}</div>}
                </div>
              </>
            )}
          </div>

          {/* Options */}
          <div className="card mb-4">
            <div className="card-title" style={{ marginBottom: 20 }}>⚙ Options</div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Schedule (optional)</label>
                <input
                  type="datetime-local"
                  className="form-input"
                  value={form.scheduledAt}
                  onChange={e => handleChange('scheduledAt', e.target.value)}
                  min={getIstInputValue()}
                />
                <div className="form-hint">Times are in IST. Leave empty to send immediately.</div>
              </div>
              <div className="form-group">
                <label className="form-label">Priority (1–10)</label>
                <input
                  type="number"
                  className="form-input"
                  min={1} max={10}
                  value={form.priority}
                  onChange={e => handleChange('priority', e.target.value)}
                />
              </div>
            </div>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">Max Retry Attempts</label>
              <input
                type="number"
                className="form-input"
                min={0} max={10}
                value={form.maxRetries}
                onChange={e => handleChange('maxRetries', e.target.value)}
              />
              <div className="form-hint">Number of retry attempts on failure (exponential backoff)</div>
            </div>
          </div>

          <button type="submit" className="btn btn-primary btn-lg w-full" disabled={loading}>
            {loading ? '⟳ Sending...' : '⚡ Send Notification'}
          </button>
        </form>

        {/* Right Panel */}
        <div>
          {/* Channel Info */}
          <div className="card mb-4">
            <div className="card-title" style={{ marginBottom: 16 }}>Channel Guide</div>
            {[
              { ch: 'EMAIL', icon: '✉', hint: 'Enter a valid email address', example: 'user@company.com' },
              { ch: 'SMS',   icon: '💬', hint: 'E.164 phone format',          example: '+919876543210' },
              { ch: 'SLACK', icon: '◈', hint: 'Slack channel or username',   example: '#general / @user' },
            ].map(item => (
              <div key={item.ch} style={{
                padding: '10px 0',
                borderBottom: item.ch !== 'SLACK' ? '1px solid var(--border)' : 'none',
                opacity: form.channel === item.ch ? 1 : 0.45,
              }}>
                <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', marginBottom: 3 }}>
                  {item.icon} {item.ch}
                </div>
                <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>{item.hint}</div>
                <code style={{ fontSize: 11, color: 'var(--accent-cyan)' }}>{item.example}</code>
              </div>
            ))}
          </div>

          {/* Live Summary */}
          <div className="card mb-4">
            <div className="card-title" style={{ marginBottom: 12 }}>🧾 Live Summary</div>
            <div style={{ fontSize: 12, color: 'var(--text-muted)', lineHeight: 1.7, marginBottom: 10 }}>
              This updates as you type. For template messages, preview the template to see the final text.
            </div>
            <div style={{
              display: 'grid',
              gridTemplateColumns: '120px 1fr',
              rowGap: 8,
              columnGap: 10,
              fontSize: 12,
            }}>
              {summaryItems.map(item => (
                <React.Fragment key={item.label}>
                  <div style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>{item.label}</div>
                  <div style={{ color: 'var(--text-primary)', whiteSpace: 'pre-wrap' }}>{item.value}</div>
                </React.Fragment>
              ))}
            </div>
          </div>

          {/* Retry Info */}
          <div className="card">
            <div className="card-title" style={{ marginBottom: 12 }}>🔄 Retry Policy</div>
            <div style={{ fontSize: 12, color: 'var(--text-muted)', lineHeight: 1.7 }}>
              Failed notifications are automatically retried with <strong style={{ color: 'var(--text-secondary)' }}>exponential backoff</strong>:
            </div>
            {[
              { attempt: 'Attempt 1', delay: '5s' },
              { attempt: 'Attempt 2', delay: '10s' },
              { attempt: 'Attempt 3', delay: '20s' },
            ].map((row, i) => (
              <div key={i} className="flex items-center justify-between" style={{ marginTop: 8 }}>
                <span style={{ fontSize: 12, color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)' }}>{row.attempt}</span>
                <span className="tag">{row.delay} delay</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
