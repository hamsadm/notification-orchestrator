const IST_TIME_ZONE = 'Asia/Kolkata';
const IST_OFFSET = '+05:30';

const ensureIstDate = (value) => {
  if (!value) return value;
  if (value instanceof Date) return value;
  if (/[zZ]|[+-]\d{2}:\d{2}$/.test(value)) return value;
  const hasSeconds = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/.test(value);
  const base = hasSeconds ? value : `${value}:00`;
  return `${base}${IST_OFFSET}`;
};

const getParts = (date, options) => {
  const d = date instanceof Date ? date : new Date(ensureIstDate(date));
  if (Number.isNaN(d.getTime())) return null;
  const formatter = new Intl.DateTimeFormat('en-IN', {
    timeZone: IST_TIME_ZONE,
    ...options,
  });
  const parts = formatter.formatToParts(d);
  const map = {};
  parts.forEach(p => { map[p.type] = p.value; });
  return map;
};

export const formatIstDate = (date, withYear = true) => {
  const p = getParts(date, { month: 'short', day: '2-digit', year: 'numeric' });
  if (!p) return '—';
  return withYear ? `${p.month} ${p.day}, ${p.year}` : `${p.month} ${p.day}`;
};

export const formatIstTime = (date, withSeconds = true, hour12 = true) => {
  const p = getParts(date, { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12 });
  if (!p) return '—';
  const base = withSeconds ? `${p.hour}:${p.minute}:${p.second}` : `${p.hour}:${p.minute}`;
  const period = p.dayPeriod ? String(p.dayPeriod).toUpperCase() : '';
  return period ? `${base} ${period}` : base;
};

export const formatIstDateTime = (date, { withSeconds = true, withYear = false, hour12 = true } = {}) => {
  const datePart = formatIstDate(date, withYear);
  const timePart = formatIstTime(date, withSeconds, hour12);
  return `${datePart}, ${timePart}`;
};

export const normalizeScheduledAtToIst = (value) => {
  if (!value) return value;
  if (/[zZ]|[+-]\d{2}:\d{2}$/.test(value)) return value;
  const hasSeconds = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/.test(value);
  const base = hasSeconds ? value : `${value}:00`;
  return `${base}${IST_OFFSET}`;
};

export const getIstInputValue = (date = new Date()) => {
  const p = getParts(date, { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false });
  if (!p) return '';
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`;
};
