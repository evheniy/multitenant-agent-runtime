import { colors, panel } from '../styles.js';
import type { ServiceLink } from '../types.js';

export type ServiceLinksPanelProps = {
  serviceLinks: readonly ServiceLink[];
};

export const ServiceLinksPanel = ({ serviceLinks }: ServiceLinksPanelProps) => (
  <section style={panel}>
    <h2 style={{ marginTop: 0 }}>Local services</h2>
    <ul>
      {serviceLinks.map((link) => (
        <li key={link.href}>
          <a href={link.href} target="_blank" rel="noreferrer" style={{ color: colors.accent }}>
            {link.label}
          </a>
        </li>
      ))}
    </ul>
  </section>
);
