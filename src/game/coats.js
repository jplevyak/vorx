// ============================================================================
// Treatments: what frond or hide armor is painted, waxed or plated with, against the harm of one direction or another
// ============================================================================
import { AUGMENTS } from './augments.js';

export const FULL_COAT = 3; // pieces of soft armor it takes to get all of a treatment's good
const WORN = ['head', 'body', 'legs', 'feet'];

// how many pieces that take a treatment are worn. Steel, crystal and living bark take none
export const softWorn = (worn) => WORN.filter((k) => AUGMENTS[worn?.[k]]?.soft).length;
// the resistances the treatment `def` (an item) gives with what is worn
export function coatResist(def, worn) {
  const k = Math.min(1, softWorn(worn) / FULL_COAT);
  return k && def?.coat ? Object.fromEntries(Object.entries(def.coat).map(([t, v]) => [t, v * k])) : {};
}
// the treatment from a save, or null
export const cleanCoat = (id, items) => (items[id]?.kind === 'coat' ? id : null);
