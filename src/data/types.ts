export type SiteId = 'ZA' | 'CD' | 'ZM';
export type RoleId = 'admin' | 'client' | 'contractor' | 'supervisor';
export type Lang = 'en' | 'fr';
export type Location = 'off' | 'surface' | 'L1' | 'L2' | 'L3' | 'L4';
export type Level = Exclude<Location, 'off'>;
export const LEVELS: Level[] = ['surface', 'L1', 'L2', 'L3', 'L4'];

export interface Site {
  id: SiteId;
  code: string; // device code e.g. RST
  name: string;
  place: string;
  country: string;
  flag: string;
  protection: string; // data protection badge
  tz: string;
}

export interface Contractor {
  id: string;
  name: string;
  short: string;
  color: string;
  /** same hue re-stepped for light surfaces (validated: contrast ≥3:1 on #FFF) */
  light: string;
  trade: 'drilling' | 'shaft' | 'electrical' | 'haulage' | 'ventilation';
}

export interface Worker {
  id: string;
  first: string;
  last: string;
  contractorId: string;
  siteId: SiteId;
  trade: string;
  bandId: string;
  phone: string;
  /** days from "today" (negative = expired) */
  inductionDays: number;
  medicalDays: number;
  medicalFit: boolean;
  licenceDays: number;
  licence: string;
  accessLevel: Level; // deepest level allowed
  hourlyRate: number;
}

export type BandState = 'stock' | 'active' | 'blocked' | 'retired';
export type BandAction = 'issue' | 'block' | 'unblock' | 'replace' | 'retire';
export type ReasonCode = 'lost' | 'damaged' | 'expired' | 'disciplinary' | 'new' | 'found' | 'endOfContract';

export interface Band {
  id: string;
  siteId: SiteId;
  state: BandState;
  workerId: string | null;
  reason?: ReasonCode;
  changedAt: number;
}

export type TapResult = 'granted' | 'denied' | 'warning';
export type DenyReason = 'medical' | 'blocked' | 'induction' | 'unknown';

export interface TapEvent {
  id: string; // ULID
  deviceId: string;
  ts: number;
  workerId: string;
  bandId: string;
  siteId: SiteId;
  direction: 'in' | 'out';
  result: TapResult;
  reason?: DenyReason | 'licenceSoon';
  level?: Level;
  offline: boolean;
  /** for demo: marks injected duplicate retry */
  retry?: boolean;
}

export interface Conflict {
  id: string;
  workerId: string;
  kind: 'doubleEntry';
  events: TapEvent[];
  ts: number;
  resolved: boolean;
}

export interface AuditEntry {
  id: string;
  ts: number;
  who: string;
  role: RoleId;
  action: BandAction | 'request';
  bandId: string;
  newBandId?: string;
  workerId: string | null;
  reason: ReasonCode;
  siteId: SiteId;
}

export interface Alert {
  id: string;
  ts: number;
  kind: 'medicalExpiry' | 'licenceExpiry' | 'inductionExpiry' | 'denied' | 'blocked' | 'conflict';
  workerId: string;
  days?: number;
  channel: 'chat' | 'sms';
}

export interface SyncReport {
  synced: number;
  duplicates: number;
  conflicts: number;
  at: number;
}
