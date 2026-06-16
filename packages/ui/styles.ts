export const colors = {
  background: '#111827',
  panel: '#182235',
  panelSoft: '#223047',
  border: '#334155',
  text: '#f8fafc',
  muted: '#cbd5e1',
  subtle: '#94a3b8',
  accent: '#38bdf8',
  accentStrong: '#0284c7',
  danger: '#fca5a5',
} as const;

export const panel = {
  border: `1px solid ${colors.border}`,
  borderRadius: '0.5rem',
  padding: '1rem 1.25rem',
  marginTop: '1rem',
  background: colors.panel,
  boxShadow: '0 10px 24px rgba(0, 0, 0, 0.18)',
} as const;

export const buttonBase = {
  border: `1px solid ${colors.border}`,
  borderRadius: '0.375rem',
  padding: '0.45rem 0.7rem',
  background: colors.panelSoft,
  color: colors.text,
  fontWeight: 700,
  cursor: 'pointer',
} as const;

export const primaryButton = {
  ...buttonBase,
  borderColor: colors.accentStrong,
  background: colors.accentStrong,
  color: '#ffffff',
} as const;

export const inputStyle = {
  flex: 1,
  minWidth: 0,
  padding: '0.55rem 0.7rem',
  border: `1px solid ${colors.border}`,
  borderRadius: '0.375rem',
  background: '#0f172a',
  color: colors.text,
} as const;

export const errorStyle = { color: colors.danger } as const;
