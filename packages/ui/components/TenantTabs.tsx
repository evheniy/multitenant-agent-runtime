import { buttonBase, colors, panel } from '../styles.js';

export type TenantTabsProps = {
  tenant: string;
  tenants: readonly string[];
  onTenantChange: (tenant: string) => void;
};

export const TenantTabs = ({ tenant, tenants, onTenantChange }: TenantTabsProps) => (
  <section style={panel}>
    <strong>Tenant</strong>
    <div
      role="tablist"
      aria-label="Tenant"
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        gap: '0.5rem',
        marginTop: '0.75rem',
      }}
    >
      {tenants.map((option) => {
        const active = option === tenant;

        return (
          <button
            key={option}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onTenantChange(option)}
            style={{
              ...buttonBase,
              borderColor: active ? colors.accent : colors.border,
              background: active ? colors.accentStrong : '#0f172a',
              color: active ? '#ffffff' : colors.muted,
            }}
          >
            {option}
          </button>
        );
      })}
    </div>
  </section>
);
