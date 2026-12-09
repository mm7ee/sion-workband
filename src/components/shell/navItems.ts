import type { IconName } from '@/components/icons/Icon';
import type { SectionId } from '@/lib/permissions';

export type NavGroup = 'workforce' | 'simulations' | 'platform';
export type ModuleTag = '3d' | 'live' | 'interactive' | 'mobile' | 'reports' | 'technical';

export interface NavItem {
  id: SectionId;
  icon: IconName;
  tag: ModuleTag;
}

/** Sidebar order. Overview and Settings sit outside the groups. */
export const NAV_GROUPS: { g: NavGroup; items: NavItem[] }[] = [
  {
    g: 'workforce',
    items: [
      { id: 'dashboard', icon: 'pie', tag: 'live' },
      { id: 'register', icon: 'users', tag: 'interactive' },
      { id: 'lifecycle', icon: 'band', tag: 'interactive' },
      { id: 'alerts', icon: 'bell', tag: 'reports' },
    ],
  },
  {
    g: 'simulations',
    items: [
      { id: 'gate', icon: 'gate', tag: '3d' },
      { id: 'offline', icon: 'wifiOff', tag: 'interactive' },
      { id: 'mobile', icon: 'phone', tag: 'mobile' },
    ],
  },
  { g: 'platform', items: [{ id: 'architecture', icon: 'layers', tag: 'technical' }] },
];

export const NAV_ITEMS: NavItem[] = NAV_GROUPS.flatMap((g) => g.items);
export const groupOf = (id: SectionId): NavGroup => NAV_GROUPS.find((g) => g.items.some((i) => i.id === id))!.g;
