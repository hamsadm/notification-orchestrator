import React from 'react';

const STATUS_DOTS = {
  PENDING:    '#f5c518',
  QUEUED:     '#fb923c',
  SENT:       '#10d9a0',
  FAILED:     '#f87171',
  SCHEDULED:  '#4f7cff',
  RETRYING:   '#a78bfa',
  CANCELLED:  '#555f85',
  PROCESSING: '#22d3ee',
  SUCCESS:    '#10d9a0',
};

export function StatusBadge({ status }) {
  const color = STATUS_DOTS[status] || '#555f85';
  return (
    <span className={`badge badge-${status}`}>
      <span className="badge-dot" style={{ background: color }} />
      {status}
    </span>
  );
}

export function ChannelBadge({ channel }) {
  const icons = { EMAIL: '✉', SMS: '💬', SLACK: '◈' };
  return (
    <span className={`badge badge-${channel}`}>
      {icons[channel] || '○'} {channel}
    </span>
  );
}

export function PriorityBadge({ priority }) {
  const label = priority >= 8 ? 'HIGH' : priority >= 5 ? 'NORMAL' : 'LOW';
  const colors = { HIGH: '#f87171', NORMAL: '#4f7cff', LOW: '#555f85' };
  return (
    <span className="badge" style={{
      background: `${colors[label]}18`,
      color: colors[label],
      border: `1px solid ${colors[label]}30`,
    }}>
      {label}
    </span>
  );
}
