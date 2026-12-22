// ============================================================================
// Valheim-style learned-by-doing Skills (Lv. 0..100) & Milestone Perks
// ============================================================================

export const MAX_SKILL_LVL = 100;
// swimming before any skill: m/s, and sprinting; xp a second on the move, and how much more of it under water
export const SWIM = { speed: 4.5, fast: 9.5, xp: 2.4, dive: 2 };

export const SKILL_DEFS = [
  {
    id: 'woodcutting', name: 'Woodcutting', icon: '🪓', cat: 'survival',
    desc: 'Earned by chopping trees. Increases axe chop damage and bonus wood/fiber yield.',
    bonusText: (lvl) => `+${(lvl * 2)}% Chop Dmg · +${Math.min(50, Math.floor(lvl * 0.5))}% Bonus Wood`,
    perks: [[10, 'Clean Felling (+10% dmg)'], [25, 'Splinter Harvest (+15% fiber)'], [50, 'Master Woodsman (×1.25 yield)']],
  },
  {
    id: 'mining', name: 'Mining', icon: '⛏', cat: 'survival',
    desc: 'Earned by mining rocks, ore & crystals. Boosts pickaxe damage and rare ore yield.',
    bonusText: (lvl) => `+${(lvl * 2)}% Mine Dmg · +${Math.min(50, Math.floor(lvl * 0.5))}% Bonus Ore`,
    perks: [[10, 'Vein Sense (+10% dmg)'], [25, 'Deep Strike (+15% coal/silicon)'], [50, 'Master Prospector (×1.25 yield)']],
  },
  {
    id: 'combat', name: 'Combat & Hunting', icon: '⚔️', cat: 'survival',
    desc: 'Earned by hitting and hunting fauna. Raises melee/ranged damage and reduces swing stamina.',
    bonusText: (lvl) => `+${(lvl * 2)}% Combat Dmg · -${Math.min(40, Math.floor(lvl * 0.4))}% Swing STA`,
    perks: [[10, 'Steady Stance (-10% STA)'], [25, 'Vital Strike (+15% dmg)'], [50, 'Apex Hunter (+25% trophy drops)']],
  },
  {
    id: 'construction', name: 'Construction', icon: '🔨', cat: 'survival',
    desc: 'Earned by placing structures & machines. Extends build reach and grants material refund chance.',
    bonusText: (lvl) => `+${(lvl * 0.08).toFixed(1)}m Reach · ${Math.min(35, Math.floor(lvl * 0.35))}% Mat Refund`,
    perks: [[10, 'Long Arm (+1.0 m reach)'], [25, 'Efficient Framing (+10% refund)'], [50, 'Master Architect (+2.5 m reach)']],
  },
  {
    id: 'athletics', name: 'Athletics & Gliding', icon: '🏃', cat: 'mobility',
    desc: 'Earned by sprinting, jumping & gliding. Increases sprint speed and reduces stamina/glider drain.',
    bonusText: (lvl) => `+${Math.floor(lvl * 0.5)}% Move · -${Math.min(45, Math.floor(lvl * 0.45))}% STA/Glider`,
    perks: [[10, 'Light Step (-10% jump STA)'], [25, 'Wind Rider (-15% glider MP)'], [50, 'Tireless Stride (+12% speed)']],
  },
  {
    id: 'swimming', name: 'Swimming & Breath', icon: '🏊', cat: 'mobility',
    desc: 'Earned by swimming, and twice as fast by diving. Boosts swim speed and slows underwater O₂ consumption.',
    bonusText: (lvl) => `+${lvl}% Swim Spd · -${Math.min(55, Math.floor(lvl * 0.55))}% O₂ Drain`,
    perks: [[10, 'Deep Lungs (-12% O₂ drain)'], [25, 'Streamlined (+15% swim speed, -11% O₂ drain)'], [50, 'Abyssal Diver (-14% O₂ drain)']],
  },
  {
    id: 'sailing', name: 'Sailing', icon: '⛵', cat: 'mobility',
    desc: 'Earned by sailing and rowing boats. Increases top sailing speed and rudder responsiveness.',
    bonusText: (lvl) => `+${Math.floor(lvl * 0.8)}% Sail Spd · +${Math.floor(lvl * 0.6)}% Turn Rate`,
    perks: [[10, 'Trim Sails (+8% speed)'], [25, 'Nimble Tiller (+20% turn)'], [50, 'Sea Captain (+18% speed)']],
  },
  {
    id: 'industry', name: 'Industry & Tech', icon: '⚙', cat: 'mastery',
    desc: 'Earned by crafting & using Tech weapons/machines. Boosts Tech damage and bonus craft yield.',
    bonusText: (lvl) => `+${Math.floor(lvl * 1.2)}% Tech Dmg · ${Math.min(35, Math.floor(lvl * 0.35))}% Bonus Craft`,
    perks: [[10, 'Precision Tooling (+8% craft)'], [25, 'Overcharged (+12% Tech dmg)'], [50, 'Grand Engineer (+15% bonus craft)']],
  },
  {
    id: 'arcane', name: 'Arcane & Alchemy', icon: '✦', cat: 'mastery',
    desc: 'Earned by casting spells, brewing potions & scanning ruins. Raises spell power and lowers Mana cost.',
    bonusText: (lvl) => `+${(lvl * 1.5).toFixed(0)}% Spell Pwr · -${Math.min(40, Math.floor(lvl * 0.4))}% MP Cost`,
    perks: [[10, 'Ley Attunement (-8% MP cost)'], [25, 'Resonant Cast (+15% spell pwr)'], [50, 'Archmage (-18% MP cost)']],
  },
];

export const SKILL_MAP = Object.fromEntries(SKILL_DEFS.map((s) => [s.id, s]));

export function xpForLevel(lvl) {
  return Math.round(35 + lvl * 22 + lvl * lvl * 1.4);
}

export function createSkillsState() {
  const skills = {};
  for (const d of SKILL_DEFS) skills[d.id] = { lvl: 0, xp: 0 };
  return skills;
}

export function computeSkillBonuses(skills) {
  const g = (id) => (skills && skills[id] ? skills[id].lvl || 0 : 0);
  const wc = g('woodcutting');
  const mn = g('mining');
  const cb = g('combat');
  const cn = g('construction');
  const at = g('athletics');
  const sw = g('swimming');
  const sa = g('sailing');
  const ind = g('industry');
  const ar = g('arcane');

  return {
    treeMult: (1 + wc * 0.02) * (wc >= 10 ? 1.10 : 1),
    woodBonusChance: Math.min(0.5, wc * 0.005) + (wc >= 50 ? 0.25 : 0),
    mineMult: (1 + mn * 0.02) * (mn >= 10 ? 1.10 : 1),
    oreBonusChance: Math.min(0.5, mn * 0.005) + (mn >= 50 ? 0.25 : 0),
    combatMult: (1 + cb * 0.02) * (cb >= 25 ? 1.15 : 1),
    swingStaMult: Math.max(0.5, 1 - cb * 0.004 - (cb >= 10 ? 0.10 : 0)),
    buildReachBonus: cn * 0.08 + (cn >= 10 ? 1.0 : 0) + (cn >= 50 ? 2.5 : 0),
    buildRefundChance: Math.min(0.45, cn * 0.0035 + (cn >= 25 ? 0.10 : 0)),
    moveMult: (1 + at * 0.005) * (at >= 50 ? 1.12 : 1),
    staDrainMult: Math.max(0.45, 1 - at * 0.0045),
    jumpStaMult: at >= 10 ? 0.9 : 1,
    gliderMpMult: Math.max(0.45, 1 - at * 0.0045 - (at >= 25 ? 0.15 : 0)),
    swimSpeedMult: (1 + sw * 0.01) * (sw >= 25 ? 1.15 : 1),
    o2DrainMult: Math.max(0.30, 1 - sw * 0.0055 - (sw >= 10 ? 0.12 : 0) - (sw >= 25 ? 0.11 : 0) - (sw >= 50 ? 0.14 : 0)),
    sailSpeedMult: (1 + sa * 0.008) * (sa >= 10 ? 1.08 : 1) * (sa >= 50 ? 1.18 : 1),
    sailTurnMult: (1 + sa * 0.006) * (sa >= 25 ? 1.20 : 1),
    techDmgMult: (1 + ind * 0.012) * (ind >= 25 ? 1.12 : 1),
    craftBonusChance: Math.min(0.50, ind * 0.0035 + (ind >= 10 ? 0.08 : 0) + (ind >= 50 ? 0.15 : 0)),
    spellMult: (1 + ar * 0.015) * (ar >= 25 ? 1.15 : 1),
    spellCostMult: Math.max(0.45, 1 - ar * 0.004 - (ar >= 10 ? 0.08 : 0) - (ar >= 50 ? 0.18 : 0)),
  };
}
