import type { SiteId } from './types';

export const FIRST: Record<SiteId, string[]> = {
  ZA: ['Thabo', 'Sipho', 'Lerato', 'Naledi', 'Kagiso', 'Bongani', 'Mpho', 'Zanele', 'Lindiwe', 'Tshepo', 'Themba', 'Nomsa', 'Ayanda', 'Katlego', 'Palesa', 'Sizwe', 'Refilwe', 'Mandla', 'Busisiwe', 'Neo', 'Karabo', 'Lwazi', 'Thandiwe', 'Johan', 'Pieter', 'Dineo', 'Vusi', 'Kabelo', 'Ntombi', 'Siyabonga'],
  CD: ['Jean-Claude', 'Patrick', 'Grâce', 'Dieudonné', 'Espérance', 'Christelle', 'Joseph', 'Fiston', 'Merveille', 'Héritier', 'Bénédicte', 'Prince', 'Exaucé', 'Chantal', 'Gloire', 'Patience', 'Didier', 'Aimé', 'Sylvie', 'Trésor', 'Josué', 'Nadège', 'Rodrigue', 'Clarisse'],
  ZM: ['Chanda', 'Mwila', 'Bwalya', 'Mulenga', 'Chileshe', 'Kunda', 'Mutale', 'Natasha', 'Joseph', 'Precious', 'Given', 'Memory', 'Bupe', 'Lubinda', 'Mwansa', 'Tiwonge', 'Kasonde', 'Musonda', 'Charity', 'Emmanuel'],
};

export const LAST: Record<SiteId, string[]> = {
  ZA: ['Mokoena', 'Dlamini', 'Nkosi', 'Khumalo', 'Ndlovu', 'Mthembu', 'Molefe', 'Mahlangu', 'Sithole', 'Zulu', 'Mabaso', 'Baloyi', 'Nkuna', 'Maluleke', 'Radebe', 'Shabalala', 'Van der Merwe', 'Botha', 'Masilela', 'Mokgatle', 'Seabi', 'Letsoalo'],
  CD: ['Mbuyi', 'Ilunga', 'Kalala', 'Tshibanda', 'Mukendi', 'Kasongo', 'Mwamba', 'Kabamba', 'Ngoy', 'Lukusa', 'Banza', 'Kayembe', 'Nkulu', 'Tshimanga', 'Kazadi', 'Mbayo', 'Numbi', 'Kitenge'],
  ZM: ['Banda', 'Phiri', 'Tembo', 'Mwale', 'Lungu', 'Daka', 'Sakala', 'Mumba', 'Chisanga', 'Musonda', 'Kapembwa', 'Mwansa', 'Chola', 'Siame', 'Ng’andu'],
};

export const TRADES = {
  drilling: ['Rock drill operator', 'Driller', 'Drill assistant', 'Blaster'],
  shaft: ['Shaft timberman', 'Banksman', 'Onsetter', 'Winder driver'],
  electrical: ['Electrician', 'Instrument tech', 'Fitter'],
  haulage: ['Loco driver', 'LHD operator', 'Truck driver', 'Conveyor attendant'],
  ventilation: ['Ventilation officer', 'Gas tester', 'Refrigeration tech'],
} as const;

export const LICENCES = {
  drilling: 'Blasting certificate',
  shaft: 'Winding engine ticket',
  electrical: 'Wireman’s licence',
  haulage: 'Mobile equipment licence',
  ventilation: 'Gas testing certificate',
} as const;
