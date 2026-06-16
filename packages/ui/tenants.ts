/** Tenants available in the demo cockpit, used to demonstrate isolation. */
export const tenants = ['tenant-a', 'tenant-b', 'tenant-c'] as const;

export type Tenant = (typeof tenants)[number];
