import type { RoleId } from '@/data/types';

export type Capability = 'manageAll' | 'viewContractors' | 'editWorkers' | 'bands' | 'dashboards' | 'payroll';
export type Access = 'yes' | 'no' | 'ownSite' | 'ownStaff' | 'limited' | 'request' | 'read';

export const MATRIX: Record<Capability, Record<RoleId, Access>> = {
  manageAll: { admin: 'yes', client: 'no', contractor: 'no', supervisor: 'no' },
  viewContractors: { admin: 'yes', client: 'yes', contractor: 'no', supervisor: 'ownSite' },
  editWorkers: { admin: 'yes', client: 'no', contractor: 'yes', supervisor: 'limited' },
  bands: { admin: 'yes', client: 'no', contractor: 'request', supervisor: 'yes' },
  dashboards: { admin: 'yes', client: 'yes', contractor: 'ownStaff', supervisor: 'ownSite' },
  payroll: { admin: 'yes', client: 'read', contractor: 'yes', supervisor: 'no' },
};
export const CAPABILITIES = Object.keys(MATRIX) as Capability[];
export const ROLES: RoleId[] = ['admin', 'client', 'contractor', 'supervisor'];

export const access = (role: RoleId, cap: Capability): Access => MATRIX[cap][role];
export const can = (role: RoleId, cap: Capability): boolean => access(role, cap) !== 'no';

/** the contractor the "Contractor" role signs in as */
export const CONTRACTOR_SELF = 'kopano';

export const ROLE_ACCENT: Record<RoleId, string> = {
  admin: '20 168 155',
  client: '47 127 237',
  contractor: '242 140 40',
  supervisor: '123 97 255',
};

/** the same role hues re-stepped for ≥4.5:1 as text on the light surface */
export const ROLE_ACCENT_LIGHT: Record<RoleId, string> = {
  admin: '12 122 112',
  client: '37 99 210',
  contractor: '176 84 8',
  supervisor: '104 74 230',
};

export const ROLE_PERSON: Record<RoleId, { name: string; initials: string }> = {
  admin: { name: 'Ama Nkosi', initials: 'AN' },
  client: { name: 'Pierre Kabongo', initials: 'PK' },
  contractor: { name: 'Lebo Mathebula', initials: 'LM' },
  supervisor: { name: 'Grace Mulenga', initials: 'GM' },
};

/* ───────── section visibility ─────────
 * What each signed-in role can open. Derived from MATRIX where a capability maps to a section;
 * gate / offline / mobile are field-operations screens, architecture is commercial/technical.
 */
export type SectionId = 'gate' | 'offline' | 'dashboard' | 'register' | 'lifecycle' | 'alerts' | 'mobile' | 'architecture';
export const SECTION_ORDER: SectionId[] = ['gate', 'offline', 'dashboard', 'register', 'lifecycle', 'alerts', 'mobile', 'architecture'];

export const SECTION_ACCESS: Record<SectionId, RoleId[]> = {
  gate: ['admin', 'client', 'supervisor'], // live gate decisions — site operations + mine owner oversight
  offline: ['admin', 'supervisor'], // edge sync & conflict inbox — the people who resolve conflicts
  dashboard: ['admin', 'client', 'contractor', 'supervisor'], // everyone, scoped (MATRIX.dashboards)
  register: ['admin', 'client', 'contractor', 'supervisor'], // everyone, scoped to own site / own staff
  lifecycle: ROLES.filter((r) => MATRIX.bands[r] !== 'no'), // admin, contractor (request), supervisor
  alerts: ['admin', 'client', 'contractor', 'supervisor'], // panels inside are filtered below
  mobile: ['admin', 'supervisor'], // the supervisor app
  architecture: ['admin', 'client'], // hosting, IaC, delivery plan — Sion and the client
};

/** alert inbox (chat/SMS) — who receives expiry and denial alerts */
export const ALERT_ROLES: RoleId[] = ['admin', 'contractor', 'supervisor'];

export const canSee = (role: RoleId, id: string): boolean => (id in SECTION_ACCESS ? SECTION_ACCESS[id as SectionId].includes(role) : true);
export const visibleSections = (role: RoleId): SectionId[] => SECTION_ORDER.filter((id) => SECTION_ACCESS[id].includes(role));
