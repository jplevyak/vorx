// ============================================================================
// Damage types, what each creature shrugs off or fears, and the one sum every hit goes through
// ============================================================================
import { MOB_DEFS, SPAWNER_DEFS } from './encounters.js';

export const DMG_TYPE_META = {
  // physical
  slash:     { label: 'Slash',     icon: '⚔️', color: '#f87171', group: 'physical' },
  blunt:     { label: 'Blunt',     icon: '🔨', color: '#fbbf24', group: 'physical' },
  pierce:    { label: 'Pierce',    icon: '🎯', color: '#38bdf8', group: 'physical' },
  ballistic: { label: 'Ballistic', icon: '🔫', color: '#94a3b8', group: 'physical' },
  // elemental
  fire:      { label: 'Fire',      icon: '🔥', color: '#fb923c', group: 'elemental' },
  ice:       { label: 'Ice',       icon: '❄️', color: '#7dd3fc', group: 'elemental' },
  electric:  { label: 'Electric',  icon: '⚡', color: '#fde047', group: 'elemental' },
  // mystic
  arcane:    { label: 'Arcane',    icon: '✦',  color: '#c084fc', group: 'mystic' },
  holy:      { label: 'Holy',      icon: '🌟', color: '#fef3c7', group: 'mystic' },
  dark:      { label: 'Dark',      icon: '🌑', color: '#818cf8', group: 'mystic' },
  // affliction
  poison:    { label: 'Poison',    icon: '🤢', color: '#a3e635', group: 'affliction' },
  bleed:     { label: 'Bleed',     icon: '🩸', color: '#ef4444', group: 'affliction' },
  acid:      { label: 'Acid',      icon: '🧪', color: '#bef264', group: 'affliction' },
};
export const DMG_TYPES = Object.keys(DMG_TYPE_META);

export const WEAK_AT = 1.2, RESIST_AT = 0.8; // a multiplier this high is called a weakness, and this low a resistance
export const WEAK_TO = 1.5;                  // what a creature's own `weakTo` is worth
export const MAX_RESIST = 0.75;              // the most that gear and food can take off any one type

// How much of each type gets through, by family; a type not listed does its plain damage, and 0 is immune
export const FAMILIES = {
  beast:     { fire: 1.2, poison: 1.2, bleed: 1.3 },
  shell:     { blunt: 1.6, slash: 0.55, pierce: 0.65, ballistic: 0.8, electric: 1.3, acid: 1.2, bleed: 0.6 },
  fish:      { blunt: 0.75, pierce: 1.2, fire: 0.6, electric: 1.5, bleed: 1.2 },
  humanoid:  { fire: 1.1, poison: 1.2, bleed: 1.25 },
  serpent:   { ice: 1.4, bleed: 1.2, acid: 0.8, poison: 0.2 },
  insect:    { slash: 0.85, pierce: 0.85, ballistic: 0.9, fire: 1.3, ice: 1.3, poison: 0.5, bleed: 0.7, acid: 0.6 },
  plant:     { blunt: 0.8, pierce: 0.8, ballistic: 0.8, fire: 1.5, ice: 1.2, electric: 0.7, holy: 0.7, dark: 1.2, poison: 0.4, bleed: 0.5, acid: 1.3 },
  ember:     { fire: 0, ice: 1.5, holy: 1.3, dark: 0.6, poison: 0.5, bleed: 0.6 },
  dragon:    { slash: 0.8, ballistic: 0.9, fire: 0.2, ice: 1.4, poison: 0.6, acid: 0.7 },
  shadow:    { fire: 1.3, holy: 1.5, dark: 0.2, poison: 0.7 },
  spirit:    { blunt: 0.9, fire: 1.2, arcane: 0.7, holy: 0.5, dark: 1.5, poison: 0.3, bleed: 0.3 },
  construct: { slash: 0.8, pierce: 0.8, ballistic: 0.9, fire: 0.8, ice: 0.8, electric: 1.5, acid: 1.4, poison: 0, bleed: 0 },
  drone:     { slash: 0.9, ballistic: 1.2, fire: 0.9, electric: 1.5, arcane: 0.8, acid: 1.2, poison: 0, bleed: 0 },
  stone:     { slash: 0.7, pierce: 0.7, ballistic: 0.8, fire: 0.6, electric: 0.6, holy: 1.4, dark: 0.4, acid: 1.3, poison: 0, bleed: 0 },
};

// The wild animals: family, the type of their own bite or kick, and what differs from the family
export const FAUNA = {
  shoreCrab:   { fam: 'shell',   atk: 'blunt' },
  coconutCrab: { fam: 'shell',   atk: 'blunt',  res: { slash: 0.6, pierce: 0.7, arcane: 1.1 } },
  lizard:      { fam: 'serpent', atk: 'pierce', res: { slash: 1.1, pierce: 1.4, ballistic: 1.3, poison: 0.8 } },
  wolf:        { fam: 'beast',   atk: 'pierce', res: { blunt: 0.75, slash: 1.4, pierce: 1.25, ballistic: 1.25, arcane: 1.1, ice: 0.7 } },
  leopard:     { fam: 'beast',   atk: 'bleed',  res: { blunt: 0.7, pierce: 1.45, ballistic: 1.3, arcane: 1.3, ice: 0.6 } },
  deer:        { fam: 'beast',   atk: 'blunt',  res: { blunt: 0.75, pierce: 1.5, ballistic: 1.4 } },
  rabbit:      { fam: 'beast',   atk: 'slash',  res: { pierce: 1.5, ballistic: 1.4 } },
  turkey:      { fam: 'beast',   atk: 'pierce' },
  reefShark:   { fam: 'fish',    atk: 'slash' },
  barracuda:   { fam: 'fish',    atk: 'pierce' },
  chevron:     { fam: 'fish',    atk: 'pierce' },
  greatWhite:  { fam: 'fish',    atk: 'bleed',  res: { slash: 0.8, ice: 0.7 } },
  moray:       { fam: 'fish',    atk: 'bleed',  res: { slash: 1.2, poison: 0.7 } },
  octopus:     { fam: 'fish',    atk: 'blunt',  res: { blunt: 0.6, slash: 1.4, pierce: 1.2 } }, // nothing in it to break
  cuttlefish:  { fam: 'fish',    atk: 'pierce', res: { slash: 1.3, pierce: 1.3 } },
};

const table = (d) => Object.freeze({ ...FAMILIES[d.fam], ...(d.weakTo ? { [d.weakTo]: WEAK_TO } : {}), ...d.res });
const TABLES = Object.fromEntries([
  ...Object.entries(FAUNA), ...Object.entries(MOB_DEFS), ...SPAWNER_DEFS.map((d) => [d.id, d]),
].map(([kind, d]) => [kind, table(d)]));

// What one type does to a creature or a nest, by its kind; anything else (trees, rock) takes plain damage
export const dmgMult = (kind, type) => TABLES[kind]?.[type] ?? 1;

// The damage a hit does: at least 1, unless the target is immune
export function resolveHit(kind, amount, type) {
  const mult = dmgMult(kind, type);
  return { mult, dmg: mult <= 0 ? 0 : Math.max(1, Math.round(amount * mult)) };
}

// { weak, resist, immune }: types, the most telling first
const PROFILES = {};
export function profileOf(kind) {
  if (!TABLES[kind]) return null;
  return (PROFILES[kind] ||= (() => {
    const all = Object.entries(TABLES[kind]);
    return {
      weak: all.filter(([, m]) => m >= WEAK_AT).sort((a, b) => b[1] - a[1]).map(([t]) => t),
      resist: all.filter(([, m]) => m > 0 && m <= RESIST_AT).sort((a, b) => a[1] - b[1]).map(([t]) => t),
      immune: all.filter(([, m]) => m <= 0).map(([t]) => t),
    };
  })());
}

const names = (types, max) => types.slice(0, max).map((t) => DMG_TYPE_META[t].label).join(' / ') + (types.length > max ? ' +' + (types.length - max) : '');
export function profileText(kind, max = 3) {
  const p = profileOf(kind);
  if (!p) return '';
  return [['Weak', p.weak], ['Resist', p.resist], ['Immune', p.immune]].filter(([, l]) => l.length).map(([k, l]) => `${k}: ${names(l, max)}`).join(' · ');
}

// What to say of a hit, or '' if there is nothing out of the ordinary about it
export function hitText({ mult, dmg }, type, note = '') {
  const m = DMG_TYPE_META[type] || DMG_TYPE_META.blunt;
  if (mult <= 0) return `🚫 IMMUNE to ${m.label}${note}`;
  if (mult >= WEAK_AT) return `💥 WEAK! ${dmg} ${m.label} (${mult.toFixed(1)}×)${note}`;
  if (mult <= RESIST_AT) return `🛡 RESIST ${dmg} ${m.label} (${mult.toFixed(1)}×)${note}`;
  return note ? `${m.icon} ${dmg} ${m.label}${note}` : '';
}

// ---------------------------------------------------------------- the player's own resistances
export function addResist(into, resist) {
  for (const t in resist) into[t] = Math.min(MAX_RESIST, (into[t] || 0) + resist[t]);
  return into;
}
export const resistText = (resist) => Object.entries(resist || {}).filter(([, v]) => v > 0).map(([t, v]) => `${DMG_TYPE_META[t].icon} ${Math.round(v * 100)}% ${DMG_TYPE_META[t].label}`).join(' · ');
// `bonuses` is augBonuses: its flat reduction covers everything, and its resistance to the type comes off what is left
export const weakText = (d) => Object.entries(d.res).filter(([, m]) => m >= WEAK_AT).sort((a, b) => b[1] - a[1]).map(([t]) => DMG_TYPE_META[t].label).join(' / '); // of a building material
export const damageTaken = (amount, type, bonuses) => amount * (1 - (bonuses?.dmgReduce || 0)) * (1 - (bonuses?.resist?.[type] || 0));
