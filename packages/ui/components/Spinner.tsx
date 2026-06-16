import { colors } from '../styles.js';

export type SpinnerProps = {
  label: string;
};

export const Spinner = ({ label }: SpinnerProps) => (
  <span
    role="status"
    aria-label={label}
    style={{
      display: 'inline-flex',
      alignItems: 'center',
      gap: '0.45rem',
      color: colors.muted,
    }}
  >
    <span
      aria-hidden="true"
      style={{
        width: '0.75rem',
        height: '0.75rem',
        border: `2px solid ${colors.border}`,
        borderTopColor: colors.accent,
        borderRadius: '999px',
        animation: 'spin 0.75s linear infinite',
      }}
    />
    {label}
  </span>
);
