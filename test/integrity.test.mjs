import { RATE, SOUNDS, endSound, hear, peak, render, setSound, struckSound } from '../src/engine/foley.js';
import { createSteps, surfaceOf } from '../src/game/steps.js';
import { INSTRUMENTS, keyOf, note } from '../src/engine/instruments.js';
import { compose, createConductor, hum, MOODS, moodOf, REST } from '../src/engine/music.js';
import { AT_WORK, createHelm, createWorkshop } from '../src/game/workshop.js';
import { CRY, FRIGHT, HUNT, PAIN, WAR, createCallers, createSurvey, leavesOf, sideOf } from '../src/game/earshot.js';
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import {
  ITEMS, RECIPES, STATIONS, stationsNear, WORKBENCH_RECIPES, ALCHEMY_RECIPES, COOKING_RECIPES,
} from '../src/game/items.js';
import { MOB_DEFS, SPAWNER_DEFS, nestlings, pickSolitaryMob, pickSpawnerKind } from '../src/game/encounters.js';
import { DMG_TYPES, DMG_TYPE_META, FAMILIES, FAUNA, MAX_RESIST, WEAK_TO, addResist, damageTaken, dmgMult, hitText, profileOf, profileText, resolveHit } from '../src/game/damage.js';
import { STATUS, STATUS_IDS, afflicted, cure, has, inflict, paceOf, strike, tickStatus, vulnOf } from '../src/game/status.js';
import { batter, between, blowTo, hpOf, matOf, regrow, repairCost, soundness, stopAt } from '../src/game/siege.js';
import { OIL_SHARE, cleanOil, oilHit, takesOil } from '../src/game/oils.js';
import { createBin, goesOn, stick, touchWords, letBy, onPress } from '../src/ui/touch.js';
import { createRelics } from '../src/game/relics.js';
import { AUG_LIST, AUGMENTS, computeAugmentBonuses } from '../src/game/augments.js';
import { createCombatAI } from '../src/game/combatAI.js';
import { stepMoth } from '../src/game/moth.js';
import { createFires } from '../src/world/fire.js';
import { createBurning, packBurn } from '../src/world/burning.js';
import { FUEL, burnAux, cleanFire, createBlaze, fuelOf, refundPart } from '../src/world/blaze.js';
import { BUILD_PIECES, BUILD_MATERIALS, MACHINE_PORTS, PIECE_MAP, POWER_MAST_Y, buildingPieceD, computePowerLinks, costNow, costsOf, spareOf, mastOf } from '../src/game/buildings.js';
import { SANCTUM_RECIPES } from '../src/game/sanctums.js';
import { PREY, alarm, hurtPrey, newPrey, posePrey, preyDamage, stepPrey } from '../src/game/prey.js';
import { BOATS, HULLS, boatQ, boomAt, driveBoat, onBoat, packSail, stepBoat } from '../src/game/boats.js';
import {
  TOOLS, nightPower, setRecipe, unwired, atWater, partOf, POWER_GEN, POWER_USE, MACHINE_RECIPES, STORAGE_CAP, bufTotal, ensureMachineState, skyYield, takeOut, tickFactory, windYield,
} from '../src/game/factory.js';
import { setHarvestedList, validateSaveData } from '../src/engine/save.js';
import { meshBuilding, meshOak, meshPine, meshFern } from '../src/world/meshes.js';
import { BRIGHT, brightOf, gammaOf, initFullscreen } from '../src/ui/screen.js';
import { CELLS as RC, CELLW, GN, NY, CHK, MG, VS, OY, SEA_MAX, SWELL, SWELL_Q, qRot, sea, seaGain, swellY } from '../src/engine/math.js';
import { isleWay, chainIsles, chainName, isleAt, regionName, cardinalAt, findSpawn, inlandOf, landH, rawH, ringCentre } from '../src/world/terrain.js';
import { ARCHIPELAGO_R, DAY_LEN, DAYS_PER_RING, LAND, RING_PACE, RING_R, packCells, ringMid, ringOf, unpackCells, treeRingAt } from '../src/world/rings.js';
import { walkTo } from '../src/game/combatAI.js';
import { keepNews, learn, takeNews } from '../src/world/memo.js';
import { groupOf, inOutcrop, outcropCuts, roundRocks } from '../src/world/outcrops.js';
import { bank, current, deepest, greatOf, groundMap, isWet, footing, stillOf, streamOf, waterAt, waterSurface } from '../src/world/water.js';
import { FARZ, W_DENS, W_POST, W_RAYS } from '../src/shaders/wgsl.js';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { LORE_ENTRIES, PAGES, MASTERS_SAY, SIGNERS, askFor, cutBy, lineOf, loreIn, nextPage, pickLoreForLocation } from '../src/game/lore.js';
import { stepKeeper } from '../src/game/conquest.js';
import { cityOf } from '../src/world/cities.js';
import { coatResist } from '../src/game/coats.js';
import { lightAt } from '../src/world/sunlight.js';
import { GRASS, clearGrass, grassBlades, grassIndices, packGrass } from '../src/world/grass.js';
import { meshCrawler } from '../src/world/crawlers.js';
import { meshSwimmer } from '../src/world/fish.js';
import { BIRDS, hipOf, meshBird, meshTurkey } from '../src/world/birds.js';
import { MAX_BIRDS, WALKERS, createFlocks, walkersAt } from '../src/world/flocks.js';
import { CREW, DRIFT, HOLD, chase, createSeas, gust, hold } from '../src/game/seafare.js';
import { meshHulk, meshRaider } from '../src/world/hulkmesh.js';
import { CHANCES, GOOD, JUNK, MAX_FLOTSAM, TIDE, createFlotsam, mapPiece, meshCrate, unpack, wayTo } from '../src/world/flotsam.js';
import { isMachine, meshMachine, meshRuin, meshSanctumForge } from '../src/world/machines.js';
import { caveCuts, caveD, cavesNear, inCave } from '../src/world/caves.js';
import { STEEP, upCliff } from '../src/world/relief.js';
import { mazeOf, mazeStep, mazeStruck, mazeWay, allDungeonChests, unevenness, buildDungeonInChunk, partHolders, getDungeonSites, isInsideDungeon } from '../src/world/dungeons.js';
import { BUILD_PAGES } from '../src/ui/hud.js';
import { DECK, GIANT, LANDMARKS, allPlaces, ashore, berth, chestsNear, fromPlace, partNearest, mastOf as isleMast, onPlace, placeById, placeD, placesNear } from '../src/world/places.js';
import { PLACE_MESHES } from '../src/world/placemesh.js';
import { isMasonry, meshDungeon } from '../src/world/masonry.js';
import { isCarpentry, meshCarpentry } from '../src/world/carpentry.js';
import { fromHull, hullBeam, hullDepth, hullSheer, toHull, wreckD, wrecksNear } from '../src/world/wrecks.js';
import { meshHand } from '../src/world/hand.js';
import { HERBS, meshHerb } from '../src/world/herbs.js';
import { FLOWERS, FLOWER_MESHES, bloomsAt, clearFlowers, createShow, meshFlower, pickBloom } from '../src/world/flowers.js';
import { PLANT_SHAPE, ROCK_R, buildTerrain, chunkPrims, makeChunk } from '../src/world/world.js';
import { BRANCHES, meshBranch } from '../src/world/branches.js';
import { CLOUD_SPEED, PRESETS, createWeather, snowLine, waveHeight, windMs } from '../src/world/weather.js';
import { MAX_SWARMS, SWARMS, createInsects, insectHome, insectMood } from '../src/world/insects.js';
import { createPlayer } from '../src/game/player.js';
import { GIVE, GOODS, LANDS, LOAD, SAYS, TAKE, cleanName, deliver, freshWren, greet, passDays, readWren, sign, swap } from '../src/game/wren.js';
import { moorings, wrenD, wrenOnRay } from '../src/world/wrenmesh.js';
import { CASE, GOALS, freshGoals, goalLine, goalNow, met, newPage, pagesOf, readGoals } from '../src/game/goals.js';
import { BY, MARKS, dropMark, iconOf, markBy, markName, putMark, readMarks } from '../src/game/marks.js';
import { caseOnRay, caseSpot } from '../src/world/chartcase.js';
import { FED, MEALS } from '../src/game/hunger.js';
import { JUICE, WET } from '../src/game/thirst.js';
import { CARRY, cleanCarry } from '../src/game/carriers.js';
import { CRAB_GAIT, SHELL_ITEMS, crawlPos, fishOnLine, fishPos, shellOnLine } from '../src/world/shoal.js';
import { enclosure, natural } from '../src/game/enclosure.js';
import { AT_HAND, LASTS, MAX_CHESTS, createLoot, timeLeft } from '../src/game/loot.js';
import { MAX_PETS, TAME, canTame, createPets, hunting, might, offerText, quarry, turnOn, fairGame } from '../src/game/pets.js';
import { approach, createRaids, crossed, findBases, reckon, report, undaunted, wakes } from '../src/game/raids.js';
import { MAX_BEDS, readBeds, useBed, wakeIn, wakeText } from '../src/game/beds.js';
import { SWIM, computeSkillBonuses } from '../src/game/skills.js';
import { createPipelines } from '../src/engine/pipelines.js';
import { HUNTERS, anger, notice, patrol, poseHunter, rouse, stepHunter } from '../src/game/sharks.js';
import { REEF, REEF_KINDS, heed, poseReef, reefPos, startle, stepReef, stir, tucked } from '../src/game/reeflife.js';
import { FRUITS, REGROW, TREE_SHAPES, canPick, createOrchard, fruitsAt } from '../src/world/fruits.js';
import { meshFruit, meshFruitTree } from '../src/world/fruitMeshes.js';
import { GROW, createPlanting, seedKind } from '../src/world/planting.js';
import { makeLeafAtlas, LEAF_ATLAS, LEAF_STRIDE, CELLS } from '../src/world/foliage.js';
import { loopYaw } from '../src/game/prey.js';
import { MAX_FALLING, createFelling, fallWay, restAngle } from '../src/world/felling.js';
import { CARCASS, DYING, carcassAt, carcassMatrix, layBody, layCarcass, comeDown, stepBody } from '../src/game/bodies.js';

describe('Item, recipe, building, and drop reference integrity', () => {
  const assertItemExists = (id, where) => {
    assert.ok(ITEMS[id], `Unknown item id "${id}" referenced in ${where}`);
  };

  it('all crafting recipes reference valid ITEMS', () => {
    for (const [group, list] of [
      ['RECIPES', RECIPES],
      ['WORKBENCH_RECIPES', WORKBENCH_RECIPES],
      ['ALCHEMY_RECIPES', ALCHEMY_RECIPES],
      ['COOKING_RECIPES', COOKING_RECIPES],
    ]) {
      for (const r of list) {
        if (r.out) assertItemExists(r.out, `${group}[${r.id || r.out}].out`);
        for (const id of Object.keys(r.in || r.cost || {})) {
          assertItemExists(id, `${group}[${r.id || r.out}].cost`);
        }
      }
    }
  });

  it('makes things at the right station, with no station out of reach', () => {
    for (const r of RECIPES) assert.ok(STATIONS[r.at || 'hand'], r.id);
    assert.equal(RECIPES.find((r) => r.id === 'r_cook_meat').at, 'fire');
    const at = (b) => [...stationsNear([{ x: 0, y: 0, z: 0, ...b }], 3, 0, 0)].join();
    assert.equal(at({ type: 'campfire' }), 'hand,fire'); assert.equal(at({ type: 'campfire', out: true }), 'hand');
    assert.equal(at({ type: 'workbench' }), 'hand,bench'); assert.equal(at({ type: 'campfire', x: 20 }), 'hand');
    // from bare hands, the fire and the bench can both be built, and then everything they make
    const got = new Set(['frond', 'stone', 'fiber', 'feather', 'raw_meat', 'hide', 'sinew', 'bone', 'antler', 'berries', 'raw_fish', 'raw_crab', 'raw_lobster', 'raw_octopus', 'raw_cuttlefish', 'coconut', 'papaya', 'latex', 'shell_whelk', 'shell_moon']), up = new Set(['hand']);
    const can = (cost) => Object.keys(cost).every((id) => got.has(id));
    for (let i = 0; i < 12; i++) {
      for (const r of RECIPES) if (up.has(r.at || 'hand') && can(r.cost)) got.add(r.out);
      if (got.has('crude_axe')) for (const id of ['wood', 'resin']) got.add(id);
      if (got.has('pickaxe')) for (const id of ['ore_copper', 'mana_shard']) got.add(id);
      if (got.has('hammer')) for (const [k, s] of Object.entries(STATIONS)) if (BUILD_PIECES.some((p) => s.types.includes(p.id) && can(p.cost))) up.add(k);
    }
    assert.deepEqual([...up].sort(), ['bench', 'fire', 'hand']);
    for (const id of ['generator', 'pole']) { const c = BUILD_PIECES.find((p) => p.id === id).cost; assert.ok(c.copper_wire && can(c), `${id}: takes copper, all of it to be had without power`); }
    assert.deepEqual(RECIPES.filter((r) => !got.has(r.out)).map((r) => r.id), ['r_bag_grand']); // steel comes from a smelter
  });

  it('all machine recipes reference valid ITEMS', () => {
    for (const [mType, list] of Object.entries(MACHINE_RECIPES)) {
      for (const r of list) {
        for (const id of Object.keys(r.in || {})) assertItemExists(id, `MACHINE_RECIPES.${mType}.${r.id}.in`);
        for (const id of Object.keys(r.out || {})) assertItemExists(id, `MACHINE_RECIPES.${mType}.${r.id}.out`);
      }
    }
  });

  it('all build pieces and material tiers reference valid ITEMS', () => {
    for (const p of BUILD_PIECES) {
      for (const c of costsOf(p)) for (const id of Object.keys(c || {})) {
        assertItemExists(id, `BUILD_PIECES.${p.id}.cost`);
      }
    }
    for (const m of BUILD_MATERIALS) {
      if (m.unlockItem) assertItemExists(m.unlockItem, `BUILD_MATERIALS.${m.id}.unlockItem`);
    }
  });

  it('all mob and spawner drops reference valid ITEMS', () => {
    for (const [k, m] of Object.entries(MOB_DEFS)) {
      for (const id of Object.keys(m.drops || {})) {
        assertItemExists(id, `MOB_DEFS.${k}.drops`);
      }
    }
    for (const s of SPAWNER_DEFS) {
      for (const id of Object.keys(s.drops || {})) {
        assertItemExists(id, `SPAWNER_DEFS.${s.id}.drops`);
      }
    }
  });
});

describe('Power grid and factory simulation', () => {
  it('connects a generator to a nearby miner and leaves a distant miner unpowered', () => {
    const gen = { id: 'g1', type: 'generator', x: 0, y: 5, z: 0, rot: 0 };
    const nearMiner = { id: 'm1', type: 'miner', x: 8, y: 5, z: 0, rot: 0 };
    const farMiner = { id: 'm2', type: 'miner', x: 100, y: 5, z: 0, rot: 0 };

    const net = computePowerLinks([gen, nearMiner, farMiner], POWER_GEN, POWER_USE);
    assert.equal(net.nodeGrid.get('m1')?.eff, 1);
    assert.equal(net.nodeGrid.get('m2')?.eff, 0);
    assert.equal(net.links.length, 1);
  });

  it('powered miner produces output items over time', () => {
    const gen = { id: 'g1', type: 'generator', x: 0, y: 5, z: 0, rot: 0 };
    const miner = { id: 'm1', type: 'miner', x: 5, y: 5, z: 0, rot: 0 };
    ensureMachineState(miner).recipe = 'm_stone';

    for (let i = 0; i < 40; i++) tickFactory([gen, miner], 0.1);
    assert.ok((miner.state.outBuf.stone || 0) >= 1, 'Expected powered miner to extract stone');
  });

  it('bufTotal sums buffer quantities and STORAGE_CAP is 500', () => {
    assert.equal(STORAGE_CAP, 500);
    assert.equal(bufTotal({ stone: 12, coal: 8 }), 20);
    assert.equal(bufTotal({}), 0);
  });
});

describe('hunger', () => {
  const fresh = (bag = {}) => { const p = createPlayer(); for (const id in bag) p.addItem(id, bag[id]); p.state.staminaDelay = 0; return p; };
  const live = (p, secs, o = {}) => { for (let t = 0; t < secs; t += 0.25) { p.state.wet = WET.full; p.tick(0.25, { ...o }); } return p.state; }; // with all the water one could want

  it('every meal fills, better ones for longer, and its bonus lasts as long as it does', () => {
    for (const id in MEALS) {
      assert.equal(ITEMS[id].kind, 'food', id);
      if (ITEMS[id].buffSlot) { assert.equal(ITEMS[id].buffSlot, 'meal'); assert.equal(ITEMS[id].buffDur, MEALS[id], id); assert.ok(ITEMS[id].buff.maxHp > 0, id); }
    }
    for (const r of COOKING_RECIPES) if (ITEMS[r.out].buffSlot === 'meal') assert.equal(MEALS[r.out], [0, 360, 600, 960][r.tier], r.id);
    for (const id of ['poultice', 'pot_fury', 'drink_tea']) assert.ok(!MEALS[id], 'kept for when it is wanted');
  });

  it('eats the best food when low, not before, and never what was put by', () => {
    const p = fresh({ berries: 5, cooked_meat: 1, meal_stew: 1, poultice: 1 });
    live(p, FED.start - FED.low - 2); assert.equal(p.countItem('meal_stew'), 1, 'not hungry yet');
    live(p, 4); assert.equal(p.countItem('meal_stew'), 0); assert.ok(p.state.fed > 600); assert.equal(p.state.maxHealth, 145);
    p.toggleSaved('cooked_meat'); p.state.fed = FED.low;
    live(p, 1); assert.equal(p.countItem('cooked_meat'), 1); assert.equal(p.countItem('berries'), 4); assert.equal(p.state.maxHealth, 145, 'a snack leaves the better meal be');
    live(p, 3000); assert.equal(p.countItem('cooked_meat'), 1); assert.equal(p.countItem('poultice'), 1); assert.equal(p.countItem('berries'), 0); assert.equal(p.state.fed, 0);
    const q = createPlayer(); q.loadState(JSON.parse(JSON.stringify(p.exportState())));
    assert.deepEqual([q.state.fed, q.state.savedFood], [0, ['cooked_meat']]); assert.ok(q.state.starve > 1000);
    const old = createPlayer(), data = p.exportState(); delete data.fed; delete data.savedFood; old.loadState(data); assert.equal(old.state.fed, FED.full, 'older saves start full');
  });

  it('hurts after a while without food, but never kills', () => {
    const p = fresh(); p.state.health = 60; live(p, FED.start - 10); assert.equal(p.state.health, 100, 'still heals');
    p.state.health = 50; live(p, 10 + FED.grace - 5); const h = p.state.health; assert.ok(h < 70 && h >= 50);
    live(p, 20); assert.ok(p.state.health < h); live(p, 1000); assert.equal(p.state.health, 20);
    p.addItem('coconut', 1); live(p, 1); assert.ok(p.state.health > 35 && p.state.starve === 0, 'and a coconut sets it right');
    const run = fresh(); live(run, 100, { sprinting: true, moving: true }); assert.ok(run.state.fed <= FED.start - 149, 'hard work makes hungry');
  });

  it('finds fish where the shader draws them, and only in front of you', () => {
    const D = new Float32Array([50, -6, 50, 5, 0.3, 0.3, 0.24, 0.6, 50, -6, 50, 5, 0.8, 0.3, 0, 0.6]), c = { reef: [{ data: D }, null], barras: [null, null] };
    const p = fishPos(D, 0, 12, null), o = [p[0] - 3, p[1], p[2]];
    assert.ok(Math.hypot(p[0] - 50, p[2] - 50) < 9 && Math.abs(p[1] + 6) < 5);
    assert.equal(fishOnLine([c], 12, o, [1, 0, 0], 6, 0.4)?.at, 0); assert.equal(fishOnLine([c], 12, o, [-1, 0, 0], 6, 0.4), null); assert.equal(fishOnLine([c], 12, o, [1, 0, 0], 2, 0.4), null);
    D[6] = 0; assert.equal(fishOnLine([c], 12, o, [1, 0, 0], 6, 0.4), null, 'caught already');
  });
});

describe('thirst and what is carried', () => {
  const fresh = (bag = {}) => { const p = createPlayer(); for (const id in bag) p.addItem(id, bag[id]); return p; };
  const live = (p, secs, o = {}) => { for (let t = 0; t < secs; t += 0.25) { p.state.fed = Math.max(p.state.fed, 400); p.tick(0.25, { ...o }); } return p.state; };

  it('hurts after a while without water, but never kills, and a coconut helps', () => {
    for (const id in JUICE) assert.equal(ITEMS[id].kind, 'food', id);
    const p = fresh(); live(p, WET.start - 5); assert.equal(p.state.health, 100);
    live(p, 1000); assert.equal(p.state.health, 20); assert.equal(p.state.wet, 0);
    p.addItem('coconut', 1); live(p, 1); assert.equal(p.countItem('coconut'), 0); assert.ok(p.state.wet > 100 && p.state.parch === 0);
    const q = fresh(); live(q, 100, { heat: 1 }); assert.ok(q.state.wet < WET.start - 155, 'heat makes thirsty');
    const s = fresh({ meal_stew: 2, coconut: 1 }); s.toggleSaved('coconut'); s.state.wet = 10; live(s, 2); assert.equal(s.countItem('meal_stew'), 2); assert.equal(s.countItem('coconut'), 1);
    const old = createPlayer(), d = s.exportState(); delete d.wet; delete d.carry; old.loadState(d); assert.equal(old.state.wet, WET.full, 'older saves start full'); assert.equal(old.state.carry.food, null);
  });

  it('drinks from the flask when thirsty, and fills it at the water', () => {
    const p = fresh({ flask_skin: 1 }); assert.equal(p.state.carry.drink.id, 'flask_skin', 'the first one is put on'); assert.equal(p.countItem('flask_skin'), 0);
    p.state.wet = 50; assert.ok(p.drinkFresh()); assert.equal(p.state.carry.drink.water, 5); assert.equal(p.state.wet, 50 + WET.gulp);
    p.state.wet = WET.low - 1; live(p, 0.5); assert.equal(p.state.carry.drink.water, 4); assert.ok(p.state.wet > WET.low);
    p.addItem('flask_condenser'); p.wear('flask_condenser'); assert.equal(p.state.carry.drink.water, 4, 'poured over'); assert.equal(p.countItem('flask_skin'), 1);
    p.state.wet = WET.full; live(p, ITEMS.flask_condenser.drip + 1); assert.equal(p.state.carry.drink.water, 5, 'gathers its own');
    p.addItem('drink_tea', 3); p.fillCarrier('drink'); assert.equal(p.countItem('drink_tea'), 0); live(p, 1); assert.equal(p.state.foodBuffs.drink.id, 'drink_tea'); assert.equal(p.state.carry.drink.items.drink_tea, 2);
  });

  it('eats out of the food bag first, and a good one keeps a bonus going', () => {
    const p = fresh({ bag_forage: 1, berries: 8, meal_stew: 1, raw_meat: 2, poultice: 1 });
    assert.equal(p.stow('berries'), 5, 'no more than a stack'); assert.equal(p.stow('poultice'), 0); assert.equal(p.stow('raw_meat'), 2); assert.equal(p.stow('meal_stew'), 0, 'full');
    p.state.fed = 50; p.tick(0.25, {}); assert.equal(p.countItem('meal_stew'), 1); assert.equal(p.countItem('berries'), 3); assert.equal(p.state.carry.food.items.berries, 4);
    p.addItem('bag_provision'); p.wear('bag_provision'); assert.equal(p.state.carry.food.items.berries, 4); p.stow('meal_stew'); p.state.fed = 300; p.tick(0.25, {});
    assert.equal(p.state.foodBuffs.meal.id, 'meal_stew');
    const q = createPlayer(); q.loadState(JSON.parse(JSON.stringify(p.exportState()))); assert.deepEqual(q.state.carry, p.state.carry);
    p.takeOff('food'); assert.equal(p.countItem('berries'), 7); assert.equal(p.countItem('raw_meat'), 2); assert.equal(p.state.carry.food, null);
    assert.deepEqual(cleanCarry({ food: { id: 'bag_forage', items: { berries: 99, stim: 3, nonsense: 1 } }, kit: { id: 'bag_forage', items: {} } }), { food: { id: 'bag_forage', items: { berries: 5 } }, drink: null, kit: null });
  });

  it('tends wounds from the kit, each path with its own medicine', () => {
    const p = fresh({ kit_salve: 1, salve: 3, dressing: 3, poultice: 1 });
    assert.equal(p.stow('dressing'), 0, 'no tech in a magic pouch'); p.stow('salve'); p.stow('poultice');
    p.state.health = 60; live(p, 1); assert.equal(p.state.carry.kit.items.salve, 3, 'only when badly hurt');
    p.state.health = 40; live(p, 1); assert.ok(p.state.health > 90); live(p, 9); p.state.health = 40; live(p, 1); assert.ok(p.state.health > 90, 'and again a little later');
    const q = fresh({ kit_medkit: 1, stim: 2, salve: 1 }); assert.equal(q.stow('salve'), 0); q.stow('stim'); q.takeDamage(30); q.tick(0.05, {}); assert.equal(q.state.foodBuffs.med.id, 'stim'); assert.equal(q.state.maxStamina, 130);
    assert.ok(q.computeResonance().techLoad > 0);
    for (const k in CARRY) { const all = Object.values(ITEMS).filter((d) => d.carrier === k); assert.ok(all.length >= 4); for (const d of all) assert.ok([...RECIPES, ...WORKBENCH_RECIPES].some((r) => r.out === d.id), d.id); }
  });
});

describe('the rings of the world', () => {
  const D = [[0, -1], [Math.SQRT1_2, -Math.SQRT1_2], [1, 0], [Math.SQRT1_2, Math.SQRT1_2], [0, 1], [-Math.SQRT1_2, Math.SQRT1_2], [-1, 0], [-Math.SQRT1_2, -Math.SQRT1_2]];
  it('are as wide as the days it takes to sail them, each wider than the last', () => {
    RING_PACE.forEach((v, k) => { const w = RING_R[k + 1] - RING_R[k]; assert.ok(Math.abs(w / v / DAY_LEN - DAYS_PER_RING) < 0.01); assert.equal(ringOf(RING_R[k] + w / 2), k + 1); if (k) assert.ok(w > RING_R[k] - RING_R[k - 1]); });
  });
  it('begin beyond starting islands that take a while to leave, with some on every side to stop at', () => {
    const C = 12, N = Math.ceil(ARCHIPELAGO_R / C), dry = new Set(), isles = [], ways = Array(8).fill(0);
    for (let i = -N; i <= N; i++) for (let j = -N; j <= N; j++) if (Math.hypot(i, j) * C < ARCHIPELAGO_R - 40 && rawH(i * C, j * C) > 0.6) dry.add(`${i},${j}`);
    for (const k of dry) { let n = 0, x = 0, z = 0; const q = [k]; dry.delete(k); while (q.length) { const [i, j] = q.pop().split(',').map(Number); n++; x += i * C; z += j * C; for (const m of [`${i + 1},${j}`, `${i - 1},${j}`, `${i},${j + 1}`, `${i},${j - 1}`]) if (dry.delete(m)) q.push(m); } if (n * C * C > 2500) isles.push([x / n, z / n]); }
    for (const [x, z] of isles) if (Math.hypot(x, z) > 400) ways[Math.round(Math.atan2(x, -z) / Math.PI * 4 + 8) % 8]++;
    assert.ok(isles.length >= 25 && isles.length <= 45, `${isles.length} islands`); assert.ok(ways.every((n) => n), `${ways}`);
    assert.ok(ARCHIPELAGO_R / 6.4 > 200, 'minutes on a raft, not seconds'); assert.equal(isleWay(0, 100), null); assert.equal(isleWay(0, 1000), 'south'); assert.equal(isleWay(0, 5000), null);
    assert.ok(fruitsAt({ ring: 0, dominant: 'neutral' }, 'plains', 'south').some((e) => FRUITS[e.k].id === 'orange')); assert.ok(!fruitsAt({ ring: 0, dominant: 'neutral' }, 'plains').some((e) => FRUITS[e.k].id === 'orange'));
  });
  it('make a save from another lie of the land no use', () => {
    assert.ok(validateSaveData({ land: LAND, buildings: [] }, LAND).ok); for (const land of [undefined, 'rings-620-7460-16100-26900']) assert.match(validateSaveData({ land }, LAND).error, /older version/);
  });
  it('have dry land to arrive on at the middle of each, all eight ways', () => {
    for (const d of D) for (let r = 1; r < 4; r++) {
      const [x, z] = ringCentre(...d, r); assert.ok(landH(x, z) >= 2.7, `${d} ${r}`); assert.equal(cardinalAt(x, z).ring, r);
      assert.ok(Math.hypot(x - d[0] * ringMid(r), z - d[1] * ringMid(r)) < 500, `${d} ${r}`);
    }
  });
  it('can be sailed from the start to the outer edge between every pair of continents', () => {
    const C = 100;
    for (let k = 0; k < 8; k++) { // spread over water in the wedge about each lane, outward from the islands' edge
      const a = (k + 0.5) * Math.PI / 4, ux = Math.cos(a), uz = Math.sin(a), seen = new Set(), todo = [];
      const go = (i, j) => { const key = i * 1000 + j, x = i * C, z = j * C, along = x * ux + z * uz; if (seen.has(key) || along < ARCHIPELAGO_R + 20 || Math.abs(x * uz - z * ux) > along * 0.4142 || rawH(x, z) > -1.5) return; seen.add(key); todo.push([i, j]); };
      for (let i = -18; i <= 18; i++) for (let j = -18; j <= 18; j++) if (Math.hypot(i, j) * C < ARCHIPELAGO_R + 280) go(i, j);
      let far = 0; while (todo.length && far < RING_R[3]) { const [i, j] = todo.pop(); far = Math.max(far, Math.hypot(i, j) * C); const n = [[i, j + 1], [i, j - 1], [i + 1, j], [i - 1, j]].sort((p, q) => Math.hypot(...p) - Math.hypot(...q)); for (const p of n) go(...p); }
      assert.ok(far >= RING_R[3], `lane ${k} ends at ${far}`);
    }
    assert.ok(inlandOf(0, ringMid(2), ringMid(2)) > 0);
  });
  it('have island chains in the lanes to stop at, clear of the middle', () => {
    const names = new Set(); let fresh = 0;
    for (let lane = 0; lane < 8; lane++) for (let g = 1; g < 11; g++) {
      const I = chainIsles(lane, g); assert.equal(I.length, 5); names.add(chainName(lane, g)); let wet = false;
      for (const [x, z, r] of I) {
        assert.ok(isleAt(x, z) > 0.5 && rawH(x, z) > 2, `${lane}-${g}`); assert.ok(r > 30 && r < 126);
        for (let j = Math.floor((z - r) / 170); j <= Math.floor((z + r) / 170); j++) for (let i = Math.floor((x - r) / 170); i <= Math.floor((x + r) / 170); i++) { const b = stillOf(i, j); if (b && Math.hypot(b.x - x, b.z - z) < r * 1.3) wet = true; }
      }
      if (wet) fresh++;
      const p = isleMast(lane, g); assert.ok(p, `mast ${lane}-${g}`); assert.equal(placeById(p.id), p); assert.ok(isleAt(p.x, p.z) > 0.3); assert.ok(Math.abs(landH(p.x, p.z) - p.y) < 0.05 && Math.abs(landH(p.box.x, p.box.z) - p.box.y) < 0.05, p.id);
      assert.ok(regionName(p.x, p.z).startsWith(p.name)); assert.ok(onPlace(p.x + 1, p.z));
    }
    assert.equal(names.size, 80); assert.ok(fresh > 55, `${fresh} with fresh water`); assert.equal(placeById('isles:8-1'), null); assert.equal(placeById('isles:0-0'), null);
  });
  it('are wide enough apart that a save of the travelled map stays small, and reads back the same', () => {
    const cells = new Set(['5,-3', '-7,2']); for (let z = -5; z < 6; z++) for (let x = -40; x < 60; x++) cells.add(`${x},${z}`);
    const p = packCells(cells); assert.ok(p.length < 15); assert.deepEqual([...unpackCells(p)].sort(), [...cells].sort());
    assert.deepEqual([...unpackCells(['0,0', '-3,4'])], ['0,0', '-3,4'], 'old saves');
  });
});

describe('outcrops', () => {
  it('and lakes, streams and caves found by the worker are passed on, so the game need not find them again', () => {
    keepNews(); const I = Math.round(-ringMid(2) / 170) + 9, b = stillOf(I, 3), s = streamOf(I, 3), g = groupOf(-130, 9), news = structuredClone(takeNews());
    assert.deepEqual([...new Set(news.map((n) => n[0]))].sort(), ['caves', 'great', 'outcrops', 'running', 'still']); assert.equal(takeNews().length, 0);
    learn(news); assert.deepEqual(stillOf(I, 3), b); assert.deepEqual(streamOf(I, 3), s); assert.deepEqual(groupOf(-130, 9), g);
    const [name, key] = news.find((n) => n[0] === 'still' && n[1] === `${I},3`); learn([[name, key, { told: true }]]); assert.ok(stillOf(I, 3).told, 'what it is told is what it uses'); learn(news);
  });
  const about = (dx, dz, ring, n = 9) => { const d = ringMid(ring) / Math.hypot(dx, dz) / 78, I = Math.round(dx * d), J = Math.round(dz * d), out = []; for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) out.push(...(groupOf(I + i, J + j) || [])); return out; };
  it('stand in every country, each with its own kind, on dry land', () => {
    for (const [dx, dz, kinds] of [[0, -1, [3]], [0, 1, [1, 4]], [-1, 0, [2]], [1, 0, [0]]]) {
      const all = about(dx, dz, 2), own = all.filter((q) => kinds.includes(q.kind)); assert.ok(all.length > 8, `${dx},${dz}: ${all.length}`); assert.ok(own.length > all.length * 0.8);
      for (const q of all) { assert.ok(q.y > 3 && [q.x, q.z, q.h, q.r, q.long, q.yaw].every(Number.isFinite)); assert.ok(!isWet(q.x, q.z, 5)); }
    }
  });
  it('leave the starting islands alone, are in the rock of their chunk, and turn walkers aside', () => {
    for (let j = -19; j <= 19; j++) for (let i = -19; i <= 19; i++) assert.ok(Math.hypot(i, j) > 19 || !groupOf(i, j));
    const q = about(-1, 0, 2).find((r) => r.kind === 2), cuts = outcropCuts(Math.floor(q.x / 96), Math.floor(q.z / 96), 3); assert.equal(cuts.length % 8, 0);
    assert.ok(cuts.some((v, i) => i % 8 === 0 && v === q.x && cuts[i + 2] === q.z)); assert.ok(inOutcrop(q.x, q.z));
    let x = q.x - Math.sin(q.yaw) * 12, z = q.z + Math.cos(q.yaw) * 12; for (let k = 0; k < 200; k++) { const a = Math.atan2(q.z - z, q.x - x); [x, z] = roundRocks(x, z, x + Math.cos(a) * 0.1, z + Math.sin(a) * 0.1); assert.ok(!inOutcrop(x, z, -0.3), 'walked into the rock'); }
    // an enemy that meets it square on finds its way round, to someone standing right behind
    const nx = -Math.sin(q.yaw), nz = Math.cos(q.yaw), m = { x: q.x + nx * 7, z: q.z + nz * 7, hoverY: 0 }, tx = q.x - nx * 7, tz = q.z - nz * 7; let near = 99;
    for (let k = 0; k < 900; k++) { const d = Math.hypot(tx - m.x, tz - m.z); near = Math.min(near, d); if (d < 1.5) break; walkTo(m, m.x + (tx - m.x) / d * 0.08, m.z + (tz - m.z) / d * 0.08); assert.ok(!inOutcrop(m.x, m.z, -0.3)); }
    assert.ok(near < 1.6, `stopped ${near.toFixed(1)} m short`);
  });
});

describe('the shape of the land', () => {
  const at = (dx, dz, r) => { const l = Math.hypot(dx, dz); return [dx / l * ringMid(r), dz / l * ringMid(r)]; };
  const grid = (dx, dz, r, C, N) => { const [cx, cz] = at(dx, dz, r), H = new Float32Array(N * N); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) H[i + j * N] = rawH(cx + (i - N / 2) * C, cz + (j - N / 2) * C); return H; };
  it('is its own in each people\'s country: cliffs in the north, soft hills in the east, dunes in the south', () => {
    const cliffs = {}, C = 2, N = 300;
    for (const [n, dx, dz] of [['north', 0, -1], ['south', 0, 1], ['west', -1, 0], ['east', 1, 0], ['war', 1, 1]]) {
      const H = grid(dx, dz, 3, C, N); let steep = 0, land = 0;
      for (let j = 1; j < N - 1; j++) for (let i = 1; i < N - 1; i++) { const k = i + j * N; if (H[k] < 4) continue; land++; if (Math.hypot(H[k + 1] - H[k - 1], H[k + N] - H[k - N]) / (2 * C) > 1.2) steep++; }
      assert.ok(land > 9000, n); cliffs[n] = steep / land;
    }
    assert.ok(cliffs.north > 0.01 && cliffs.west > 0.02 && cliffs.south > 0.004, JSON.stringify(cliffs)); assert.ok(cliffs.east < 0.001 && cliffs.north > cliffs.east * 10, JSON.stringify(cliffs));
  });
  it('leaves no high ground without a way up on foot', () => {
    const C = 1, N = 420;
    for (const [n, dx, dz] of [['north', 0, -1], ['south', 0, 1], ['west', -1, 0]]) {
      const H = grid(dx, dz, 3, C, N), ok = new Uint8Array(N * N), q = []; let high = 0, got = 0;
      for (let k = 0; k < N * N; k++) if (H[k] > 0 && H[k] < 6 || (H[k] > 0 && (k % N < 2 || k % N > N - 3 || k < 2 * N || k > N * (N - 2)))) { ok[k] = 1; q.push(k); } // from low ground, or in from the side
      while (q.length) { const k = q.pop(), i = k % N, j = Math.floor(k / N); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = i + a, y = j + b, m = x + y * N; if (x < 0 || y < 0 || x >= N || y >= N || ok[m] || H[m] <= 0 || H[m] - H[k] > STEEP * 0.9 * C) continue; ok[m] = 1; q.push(m); } }
      for (let k = 0; k < N * N; k++) if (H[k] > 9) { high++; got += ok[k]; }
      assert.ok(high > 2000, n); assert.ok(got / high > 0.97, `${n}: ${(got / high * 100).toFixed(1)}% of the high ground`);
    }
  });
  it('has cliffs that stop a walker, whichever way they come at them, and slopes that do not', () => {
    let stopped = 0, climbed = 0; const [cx, cz] = at(0, -1, 1);
    for (let i = 0; i < 40000 && stopped < 60; i++) {
      const x = cx + (i % 200) * 4 - 400, z = cz + Math.floor(i / 200) * 4 - 400, e = 0.5, gx = (landH(x + e, z) - landH(x - e, z)), gz = (landH(x, z + e) - landH(x, z - e)), g = Math.hypot(gx, gz); if (g < 2.2 || landH(x, z) < 5) continue;
      let px = x - gx / g * 5, pz = z - gz / g * 5; const y0 = landH(px, pz), top = landH(x + gx / g * 4, z + gz / g * 4); if (top - y0 < 5) continue;
      for (let t = 0; t < 150; t++) { const [nx, nz] = upCliff(px, pz, px + gx / g * 0.075, pz + gz / g * 0.075); px = nx; pz = nz; }
      stopped++; if (landH(px, pz) > top - 1) climbed++;
    }
    assert.ok(stopped > 25, `${stopped}`); assert.ok(climbed / stopped < 0.25, `${climbed} of ${stopped} climbed`); // some find the way round
    const [ex, ez] = at(1, 0, 2); let gone = 0; for (let k = 0; k < 50; k++) { const x = ex + k * 7, [nx] = upCliff(x, ez, x + 0.1, ez); gone += nx - x; } assert.ok(gone > 4.9, 'nothing in the way in the east');
  });
  it('gives dungeons and landmarks ground without a cliff through it', () => {
    for (const s of getDungeonSites()) assert.ok(unevenness(s.x, s.z, s.gridN * 2) < 7, `${s.siteId} ${unevenness(s.x, s.z, s.gridN * 2)}`);
    for (const p of allPlaces()) if (p.type === 'landmark') { assert.ok(unevenness(p.x, p.z, LANDMARKS[p.kind].r * GIANT) < 10, `${p.id}`); assert.ok(p.ring > 1 || p.kind > 3 || p.box, p.id); }
  });
});

describe('fresh water', () => {
  const all = []; for (let j = -16; j < 16; j++) for (let i = -16; i < 16; i++) { const b = stillOf(i, j); if (b) all.push({ i, j, b, s: streamOf(i, j) }); }
  it('has lakes, pools and streams, with a pool near the start', () => {
    assert.ok(all.filter((w) => w.b.r > 12).length > 15); assert.ok(all.filter((w) => w.b.r < 9).length > 20); assert.ok(all.filter((w) => w.s).length > 40);
    const [x, z] = findSpawn(), d = all.map((w) => Math.hypot(w.b.x - x, w.b.z - z)).sort((a, b) => a - b); assert.ok(d[0] > 12 && d[0] < 120, `${d[0]}`); assert.equal(waterAt(x, z), null);
  });
  it('lies in its bed, below its banks, and never runs uphill', () => {
    let edge = 0, over = 0;
    for (const { b, s } of all) {
      assert.ok(b.isle || landH(b.x, b.z) < b.level - 0.5 || b.level < 1.5, 'deep in the middle'); assert.ok(landH(b.x, b.z) >= 0.19, 'and not taken for the sea');
      for (const q of s || []) assert.ok(q[6] <= q[2] + 1e-6);
      for (const q of [...b.segs, ...(s || [])]) for (let k = q[3] < 0 ? 99 : 0; k < 12; k++) {
        const x = q[0] + Math.cos(k * Math.PI / 6) * (q[3] + 1), z = q[1] + Math.sin(k * Math.PI / 6) * (q[3] + 1), w = waterAt(x, z, 1.2); if (!w || waterAt(x, z) || w.level < 0.8) continue;
        edge++; if (landH(x, z) < w.level - 0.15) over++;
      }
      assert.ok(!isInsideDungeon(b.x, b.z, b.r)); assert.equal(cavesNear(b.x, b.z, b.r).length, 0);
    }
    assert.ok(edge > 5000 && over / edge < 0.002, `${over} of ${edge}`);
  });
  it('has great lakes to boat on, some with an island', () => {
    const G = []; for (let J = -5; J < 5; J++) for (let I = -5; I < 5; I++) { const b = greatOf(I, J); if (b) G.push(b); }
    assert.ok(G.length > 8, `${G.length}`); assert.ok(G.some((b) => b.isle));
    for (const b of G) {
      assert.ok(b.r >= 36); assert.ok(Math.hypot(b.x, b.z) > ARCHIPELAGO_R);
      assert.equal(stillOf(Math.floor(b.x / 170), Math.floor(b.z / 170)), b, 'and each is a lake like any other');
      if (b.isle) { assert.ok(landH(b.isle[0], b.isle[1]) > b.level + 0.8); assert.equal(waterAt(b.isle[0], b.isle[1]), null); assert.equal(isWet(b.isle[0], b.isle[1], 0.35), false); }
      let afloat = 0, n = 0; for (let k = 0; k < 200; k++) { const a = k * 2.4, d = b.r * 0.9 * Math.sqrt(k / 200), x = b.x + Math.cos(a) * d, z = b.z + Math.sin(a) * d; n++; if (waterAt(x, z) && landH(x, z) < waterAt(x, z).level - BOATS.raft.draft) afloat++; }
      assert.ok(afloat / n > 0.8, `room for a raft: ${afloat / n}`);
    }
  });
  it('carries a canoe down its streams, keeping it off the banks', () => {
    let runs = 0;
    for (const { s } of all) {
      if (!s || s.length < 12 || runs > 25) continue; runs++;
      let [x, z] = s[1]; const end = s[s.length - 2]; let t = 0;
      for (; t < 240 && Math.hypot(x - end[4], z - end[5]) > 6; t += 1 / 30) { const c = current(x, z); if (!c) break; x += (c.vx * 1.5 + c.inX * 1.6) / 30; z += (c.vz * 1.5 + c.inZ * 1.6) / 30; const deep = (waterAt(x, z)?.level ?? 0) - landH(x, z); assert.ok(deep > 0.03, `aground in stream ${runs}: ${deep} deep, ${waterAt(x, z)?.o} off the edge, bed ${landH(x, z)}`); }
      assert.ok(Math.hypot(x - end[4], z - end[5]) < 12, `stream ${runs} stops ${Math.hypot(x - end[4], z - end[5])} m short after ${t} s`);
    }
    assert.ok(runs > 15);
    const b = { type: 'canoe', x: 0, y: 5, z: 0, rot: 0 }; for (let i = 0; i < 300; i++) stepBoat(b, 1 / 60, i / 60, () => 3, 0, () => 5); assert.ok(Math.abs(b.y - 5.05) < 0.01, 'floats at the height of the lake');
  });
  it('is flat and smooth to look at, and goes to the GPU as it is on the CPU', () => {
    const { b } = all.find((w) => w.b.r > 12), ci = Math.floor(b.x / 96), cj = Math.floor(b.z / 96), m = waterSurface(ci, cj, landH);
    assert.ok(m.ib.length > 300); assert.ok(Math.max(...m.ib) < m.data.length / 6); assert.ok(m.data.every(Number.isFinite));
    const pr = chunkPrims(ci, cj); assert.equal(pr.data.length || 4, (pr.n[0] + pr.n[1] + pr.n[2] + pr.n[3]) * 8 || 4);
    const g = groundMap(40, 30, b.x - 20, b.z - 15, 1); assert.equal(g.length, 2400); for (const [i, j] of [[0, 0], [20, 15], [39, 2], [7, 29]]) assert.ok(Math.abs(g[(i + 40 * j) * 2] - landH(b.x - 20 + i, b.z - 15 + j)) < 1e-4); assert.ok(g[(20 + 40 * 15) * 2 + 1] < -5, 'under water');
    assert.ok(footing(b.x, b.z) > landH(b.x, b.z) + 0.5, 'animals swim');
    assert.equal(rawH(b.x + 60, b.z) >= landH(b.x + 60, b.z), true);
    assert.ok(!/fbm2|landH/.test(W_DENS), 'the height of the land is worked out in one place only'); assert.ok(Math.abs(deepest(10) - 2.9) < 1e-9); assert.ok(Math.abs(bank(2) - 2.4) < 1e-9);
  });
});

describe('Save import validation', () => {
  it('accepts a valid save object', () => {
    const res = validateSaveData({
      seed: 12345,
      pos: [0, 10, 0],
      buildings: [{ id: 'b1', type: 'foundation', x: 1, y: 2, z: 3, rot: 0 }],
      explored: ['0,0'],
      harvested: ['node_1'],
    });
    assert.equal(res.ok, true);
  });

  it('rejects non-objects and malformed buildings/pos', () => {
    assert.equal(validateSaveData(null).ok, false);
    assert.equal(validateSaveData([]).ok, false);
    assert.equal(validateSaveData({ buildings: 'bad' }).ok, false);
    assert.equal(validateSaveData({ buildings: [{ type: 'wall', x: NaN, y: 0, z: 0 }] }).ok, false);
    assert.equal(validateSaveData({ pos: [1, 2] }).ok, false);
    assert.equal(validateSaveData({ explored: {} }).ok, false);
  });
});

describe('Weber-Penn procedural trees & fern meshes', () => {
  it('meshOak and meshPine generate valid meshes with strictly decreasing LOD triangle counts', () => {
    for (const [name, fn, variants] of [['oak', meshOak, 2], ['pine', meshPine, 3]]) {
      for (let v = 0; v < variants; v++) {
        const tris = [0, 1, 2].map((lod) => fn(v, lod).build().ib.length / 3);
        assert.ok(tris[0] > tris[1] && tris[1] > tris[2] && tris[2] > 20, `${name} v${v} LOD tris expected strictly decreasing, got ${tris.join(' -> ')}`);
      }
    }
  });

  it('oak and pine LODs keep the same limbs, leaf area and crown size', () => {
    for (const [name, fn, v] of [['oak', meshOak, 0], ['oak', meshOak, 1], ['pine', meshPine, 0], ['pine', meshPine, 1]]) {
      const lods = [0, 1, 2].map((lod) => fn(v, lod));
      const box = (l) => {
        const f = new Float32Array(l.vb), lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
        for (let i = 0; i < l.nv; i++) for (let k = 0; k < 3; k++) { const x = f[i * (LEAF_STRIDE / 4) + k]; lo[k] = Math.min(lo[k], x); hi[k] = Math.max(hi[k], x); }
        return hi.map((h, k) => h - lo[k]);
      };
      const b0 = box(lods[0].leaves);
      for (const m of lods.slice(1)) {
        const ratio = m.leaves.area / lods[0].leaves.area;
        assert.ok(ratio > 0.8 && ratio < 1.25, `${name} v${v} leaf area ratio ${ratio.toFixed(2)}`);
        box(m.leaves).forEach((b, k) => assert.ok(Math.abs(b / b0[k] - 1) < 0.2, `${name} v${v} crown axis ${k}: ${b0[k].toFixed(1)} -> ${b.toFixed(1)}`));
      }
      assert.ok(lods[0].leaves.ib.length > lods[1].leaves.ib.length && lods[1].leaves.ib.length > lods[2].leaves.ib.length);
    }
  });

  it('oak and pine meshes have no zero-length limbs', () => {
    for (const m of [meshOak(0), meshOak(1), meshPine(0), meshPine(1), meshPine(2)]) {
      let bad = 0;
      for (let t = 0; t < m.i.length; t += 3) {
        const [a, b, c] = [0, 1, 2].map((k) => m.p.slice(m.i[t + k] * 3, m.i[t + k] * 3 + 3));
        const u = b.map((x, i) => x - a[i]), w = c.map((x, i) => x - a[i]);
        if (Math.hypot(u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]) < 1e-7) bad++;
      }
      assert.equal(bad, 0);
    }
  });

  it('leaf atlas mips preserve cutout coverage', () => {
    const mips = makeLeafAtlas();
    for (const [name, cells] of Object.entries(CELLS)) for (const [x0, y0, w, h] of cells) {
      const cov = mips.map(({ size, data }) => {
        const k = size / LEAF_ATLAS;
        let n = 0;
        for (let y = y0 * k; y < (y0 + h) * k; y++) for (let x = x0 * k; x < (x0 + w) * k; x++) if (data[(y * size + x) * 4] > 127) n++;
        return n / (w * h * k * k);
      });
      assert.ok(cov[0] > 0.2 && cov[0] < 0.8, `${name} base coverage ${cov[0].toFixed(2)}`);
      cov.slice(0, 6).forEach((c, m) => assert.ok(Math.abs(c - cov[0]) < 0.08, `${name} mip ${m}: ${c.toFixed(2)} vs ${cov[0].toFixed(2)}`));
    }
  });

  it('meshFern generates a raised two-tier rosette', () => {
    const { vb, nv } = meshFern().leaves, f = new Float32Array(vb);
    let maxY = -Infinity;
    for (let i = 0; i < nv; i++) maxY = Math.max(maxY, f[i * (LEAF_STRIDE / 4) + 1]);
    assert.ok(maxY > 0.75, `Expected raised fern fronds (>0.75 m), got maxY=${maxY.toFixed(2)}`);
  });
});

describe('Grass', () => {
  it('index ranges cover every blade and the blade count falls off to zero', () => {
    const { ib, lods } = grassIndices();
    for (const l of lods) {
      const part = ib.subarray(l.first, l.first + l.per * GRASS.blades);
      assert.equal(part.length, l.per * GRASS.blades);
      assert.equal(new Set(part.map((i) => i >> 3)).size, GRASS.blades);
      assert.ok(part.every((i) => (i & 7) < 7));
    }
    assert.equal(grassBlades(0), GRASS.blades);
    assert.equal(grassBlades(GRASS.range), 0);
    for (let d = 0; d < GRASS.range; d++) assert.ok(grassBlades(d + 1) <= grassBlades(d));
  });

  it('grows only on open meadow ground and clears under foundations', () => {
    const wp = [], wn = [], core = [];
    for (let z = 0.5; z < CHK; z++) for (let x = 0.5; x < CHK; x++) {
      core.push(wp.length); wp.push(x, x < 8 ? 1 : 10, z); wn.push(0, z < 8 ? 0.3 : 1, 0);
    }
    const g = packGrass({ wp, wn, core }, 0, 0, (x) => x > 90);
    const f = new Float32Array(g.data.buffer), i8 = new Int8Array(g.data.buffer), standing = () => {
      const out = []; for (let i = 0; i < g.n; i++) if (i8[i * 16 + 15]) out.push([f[i * 4], f[i * 4 + 2]]); return out;
    };
    assert.equal(g.n, 82 * 88);
    assert.equal(g.start[g.start.length - 1], g.n);
    assert.ok(standing().every(([x, z]) => x > 8 && x < 90 && z > 8));
    const b = { type: 'foundation', x: 24, y: 10.5, z: 24, rot: 0 };
    assert.equal(clearGrass(g, 0, 0, [b]), true);
    assert.ok(standing().every(([x, z]) => Math.abs(x - 24) > 1.5 || Math.abs(z - 24) > 1.5));
    assert.ok(standing().length > g.n - 30);
    assert.equal(clearGrass(g, 0, 0, [b]), false);
    assert.equal(clearGrass(g, 0, 0, []), true);
    assert.equal(standing().length, g.n);
  });
});

describe('Undergrowth', () => {
  it('ferns, elephant ears and fallen fronds keep clear of rocks', () => {
    const drain = (g) => { let r; do r = g.next(); while (!r.done); return r.value; };
    let plants = 0, mined = 0;
    for (const [ci, cj] of [[5, 1], [5, 2], [6, 1]]) {
      const D = new Float32Array(GN * NY * GN);
      for (let z = 0, i = 0; z < GN; z++) for (let y = 0; y < NY; y++) for (let x = 0; x < GN; x++, i++) {
        D[i] = landH(ci * CHK + (x - MG) * VS, cj * CHK + (z - MG) * VS) - (OY + y * VS);
      }
      const w = drain(makeChunk(D, drain(buildTerrain(D, ci, cj)), ci, cj));
      const rocks = w.nodes.filter((n) => n.bufKind === 'solid' && n.type !== 'coconut').map((n) => [...w.solids.data.subarray(n.finalIdx * 12, n.finalIdx * 12 + 4)]);
      // rocks and glints lie cell by cell, each in its own, and what can be mined still points at its own rock
      const D4 = w.solids.data, inCell = (d, i, wd, c, what) => assert.equal(Math.floor((d[i * wd] - ci * CHK) / CELLW) + RC * Math.floor((d[i * wd + 2] - cj * CHK) / CELLW), c, what);
      w.solids.rocks.forEach((o, m) => {
        assert.equal(o.start[0], w.solids.ranges[m][0]); assert.equal(o.start[RC * RC] - o.start[0], w.solids.ranges[m][1]);
        for (let c = 0; c < RC * RC; c++) for (let i = o.start[c]; i < o.start[c + 1]; i++) { inCell(D4, i, 12, c, 'rock'); assert.ok(D4[i * 12 + 1] > o.lo[c] && D4[i * 12 + 1] < o.hi[c]); }
      });
      for (const n of w.nodes) if (n.bufKind === 'solid') { assert.ok(Math.hypot(D4[n.finalIdx * 12] - n.x, D4[n.finalIdx * 12 + 2] - n.z) < 1e-3, n.id); mined++; }
      for (const n of w.nodes) {
        const shape = PLANT_SHAPE[n.bufKind];
        if (!shape) continue;
        plants++;
        if (n.bufKind === 'fronds') {
          const f = w.fronds[n.variant].subarray(n.instIdx * 12, n.instIdx * 12 + 8);
          for (const u of [-0.9, 0.9]) {
            const [px, py, pz] = qRot(f.subarray(4), u * f[3], 0.09 * f[3], 0);
            const X = f[0] + px, Z = f[2] + pz, gap = f[1] + py - landH(X, Z);
            assert.ok(gap > -0.05 && gap < 0.6, `${n.id}: frond end is ${gap.toFixed(2)} m above the ground`);
          }
        }
        const [x, y, z, sc] = (n.bufKind === 'fronds' ? w.fronds[n.variant] : w[n.bufKind]).subarray(n.instIdx * 12, n.instIdx * 12 + 4);
        assert.ok(sc > 0 && Math.abs(x - n.x) < 1e-3 && Math.abs(z - n.z) < 1e-3, `${n.id}: node and instance agree`);
        for (const [rx, ry, rz, rs] of rocks) {
          const R = ROCK_R * rs, v = Math.max(0, y + shape[1] * sc - ry);
          if (v < R) assert.ok(Math.hypot(x - rx, z - rz) > Math.sqrt(R * R - v * v) + shape[0] * sc - 0.02, `${n.id} reaches into a rock`);
        }
      }
    }
    assert.ok(mined > 20, `only ${mined} rocks`);
    assert.ok(plants > 25, `only ${plants} plants`);
  });
});

describe('fallen branches', () => {
  const drain = (g) => { let r; do r = g.next(); while (!r.done); return r.value; };
  it('lie on the ground near a tree, clear of rocks, and stay picked up without moving the rest', () => {
    const [ci, cj] = [5, -34], D = new Float32Array(GN * NY * GN);
    for (let z = 0, i = 0; z < GN; z++) for (let y = 0; y < NY; y++) for (let x = 0; x < GN; x++, i++) D[i] = landH(ci * CHK + (x - MG) * VS, cj * CHK + (z - MG) * VS) - (OY + y * VS);
    const T = drain(buildTerrain(D, ci, cj)), w = drain(makeChunk(D, T, ci, cj)), got = w.nodes.filter((n) => n.type === 'branch');
    assert.ok(got.length >= 5 && got.length < 150, `${got.length} branches`);
    assert.equal(new Set(got.map((n) => n.id)).size, got.length);
    const trees = w.nodes.filter((n) => n.type === 'tree'), rocks = w.nodes.filter((n) => n.bufKind === 'solid').map((n) => [...w.solids.data.subarray(n.finalIdx * 12, n.finalIdx * 12 + 4)]);
    for (const n of got) {
      const f = w.branches[n.variant].subarray(n.instIdx * 12, n.instIdx * 12 + 12);
      assert.ok(Math.abs(f[0] - n.x) < 1e-3 && Math.abs(f[2] - n.z) < 1e-3 && f[11] === -1, 'node and instance agree');
      assert.equal(f[8], BRANCHES[n.variant].of === 'oak' ? 14 : 12);
      assert.ok(n.drops.wood >= 1);
      assert.ok(trees.some((t) => n.id.startsWith(`br:${t.id}:`) && Math.hypot(t.x - n.x, t.z - n.z) < 11), `${n.id} is under its tree`);
      for (const u of [-0.9, 0.9]) {
        const [px, py, pz] = qRot(f.subarray(4), u * f[3], 0.06 * f[3], 0), gap = f[1] + py - landH(f[0] + px, f[2] + pz);
        assert.ok(gap > -0.05 && gap < 0.6, `${n.id}: its end is ${gap.toFixed(2)} m above the ground`);
      }
      for (const [rx, ry, rz, rs] of rocks) if (ry + ROCK_R * rs > n.y) assert.ok(Math.hypot(n.x - rx, n.z - rz) > ROCK_R * rs + f[3], `${n.id} lies in a rock`);
    }
    const key = (c) => c.nodes.map((n) => `${n.id} ${n.x} ${n.z}`), gone = got[0].id;
    setHarvestedList([gone]);
    try { assert.deepEqual(key(drain(makeChunk(D, T, ci, cj))), key(w).filter((s) => !s.startsWith(`${gone} `))); } finally { setHarvestedList([]); }
  });
  it('differ in shape, and only those with leaves carry any', () => {
    const shapes = BRANCHES.map((B, k) => {
      const m = meshBranch(k);
      assert.ok(m.p.every(Number.isFinite) && m.aux.every((a) => a < 0));
      assert.equal(Boolean(m.leaves), B.leafy > 0);
      for (let i = 0; i < m.p.length; i += 3) assert.ok(Math.abs(m.p[i]) < 1.5 && m.p[i + 1] > -0.08 && m.p[i + 1] < 0.6);
      return m.p.map((x) => x.toFixed(3)).join();
    });
    assert.equal(new Set(shapes).size, BRANCHES.length);
  });
});

describe('regional food', () => {
  it('grows in its own region, clear of rocks, and is cooked at a campfire into something with a bonus of its own', () => {
    const drain = (g) => { let r; do r = g.next(); while (!r.done); return r.value; };
    const found = {}, extra = new Set();
    for (const [k, h] of HERBS.entries()) {
      {
        const [ci, cj] = { north: [5, -34], south: [-4, 52], west: [-43, -6], east: [22, -2] }[h.home], D = new Float32Array(GN * NY * GN);
        for (let z = 0, i = 0; z < GN; z++) for (let y = 0; y < NY; y++) for (let x = 0; x < GN; x++, i++) D[i] = landH(ci * CHK + (x - MG) * VS, cj * CHK + (z - MG) * VS) - (OY + y * VS);
        const w = drain(makeChunk(D, drain(buildTerrain(D, ci, cj)), ci, cj));
        for (const n of w.nodes.filter((n) => n.type === 'herb')) {
          const item = HERBS[n.variant].item; found[item] = (found[item] || 0) + 1;
          assert.equal(item, h.item); assert.deepEqual(Object.keys(n.drops), [item]);
          assert.ok(Math.abs(w.herbs[n.variant][n.instIdx * 12] - n.x) < 1e-3, 'node and instance agree');
          assert.ok(Math.abs(w.herbs[n.variant][n.instIdx * 12 + 1] - landH(n.x, n.z)) < 1.3, 'on the ground');
        }
      }
      assert.ok(found[h.item] >= 6, `${h.item}: only ${found[h.item]} found`);
      assert.ok(MEALS[h.item] > 0);
      const dish = COOKING_RECIPES.filter((r) => r.cost[h.item]); assert.equal(dish.length, 1); assert.equal(dish[0].tier, 1);
      extra.add(Object.keys(ITEMS[dish[0].out].buff).filter((b) => b !== 'maxHp').join()); assert.equal(meshHerb(k).i.length % 3, 0);
    }
    assert.equal(extra.size, 4);
  });

  it('gives its bonus while the meal lasts and takes it back after', () => {
    const p = createPlayer(), eat = (id) => { p.state.foodBuffs.meal = null; p.state.health = 50; p.state.fed = 0; p.state.bag = {}; p.addItem(id, 1); p.tick(0.1, {}); };
    eat('meal_frost'); p.state.health = 100; p.takeDamage(20); assert.equal(Math.round(p.state.health), 83);
    const spent = () => { p.state.stamina = 80; p.state.actionCooldown = 0; p.consumeSwing(10); return 80 - p.state.stamina; }, full = spent();
    eat('meal_cactus'); assert.ok(Math.abs(spent() / full - 0.65) < 1e-6);
    const tool = p.state.augBonuses.toolMult; eat('meal_ember'); assert.ok(Math.abs(p.state.augBonuses.toolMult - tool - 0.18) < 1e-6);
    p.applyUpgrades(); p.applyUpgrades(); assert.ok(Math.abs(p.state.augBonuses.toolMult - tool - 0.18) < 1e-6, 'does not pile up');
    const air = () => { p.state.oxygen = 100; p.tick(1, { inWater: true }); return 100 - p.state.oxygen; }, dry = air();
    eat('meal_glow'); assert.ok(Math.abs(air() / dry - 0.65) < 1e-6);
    p.state.foodBuffs.meal.rem = 0.05; p.tick(0.1, {}); assert.equal(p.state.foodBuffs.meal, null); assert.equal(p.state.augBonuses.toolMult, tool);
  });
});

describe('Chunk worker', () => {
  it('posts a cloneable result, for several chunks in a row', async () => {
    const posted = [];
    globalThis.self = { postMessage: (msg, transfer) => posted.push(structuredClone(msg, { transfer })) };
    try {
      await import('../src/world/chunkWorker.js');
      for (const [ci, cj] of [[10, 4], [11, 4], [10, 4]]) {
        const D = new Float32Array(GN * NY * GN);
        for (let z = 0, i = 0; z < GN; z++) for (let y = 0; y < NY; y++) for (let x = 0; x < GN; x++, i++) {
          D[i] = landH(ci * CHK + (x - MG) * VS, cj * CHK + (z - MG) * VS) - (OY + y * VS);
        }
        globalThis.self.onmessage({ data: { id: posted.length, ci, cj, D, harvested: [] } });
      }
    } finally {
      delete globalThis.self;
    }
    for (const r of posted) {
      assert.equal(r.error, undefined);
      assert.ok(r.T.nv > 0 && r.T.vb && r.T.ib.length > 0 && r.Wd.nodes);
    }
    assert.equal(posted.length, 3);
    assert.deepEqual(posted[2].Wd, posted[0].Wd, 'the same chunk must not depend on what was built before it');
  });
});

describe('Crabs, lobsters and the hand', () => {
  // signed volume of every connected piece: negative means it is inside-out
  const insideOut = (m) => {
    const n = m.p.length / 3, par = Array.from({ length: n }, (_, i) => i), top = (a) => { while (par[a] !== a) a = par[a] = par[par[a]]; return a; };
    for (let i = 0; i < m.i.length; i += 3) { par[top(m.i[i])] = top(m.i[i + 1]); par[top(m.i[i + 1])] = top(m.i[i + 2]); }
    const vol = new Map();
    for (let i = 0; i < m.i.length; i += 3) {
      const [a, b, c] = [0, 1, 2].map((j) => m.p.slice(m.i[i + j] * 3, m.i[i + j] * 3 + 3)), k = top(m.i[i]);
      vol.set(k, (vol.get(k) || 0) + a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0]));
    }
    return [...vol.values()].filter((v) => v <= 0).length;
  };
  it('builds closed shells standing on the ground, near and far', () => {
    for (const kind of [0, 1, 2]) for (const far of [false, true]) {
      const m = meshCrawler(kind, far), ys = m.p.filter((_, i) => i % 3 === 1);
      assert.ok(m.p.every(Number.isFinite));
      assert.equal(insideOut(m), 0, `kind ${kind} far ${far}`);
      assert.ok(Math.min(...ys) > 0 && Math.min(...ys) < 0.01);
      assert.ok(m.i.length / 3 < (far ? 3500 : 13000));
    }
  });
  it('builds closed fish, near and far, with the fins rooted in the body', () => {
    for (let kind = 0; kind < 10; kind++) for (const far of [false, true]) {
      const m = meshSwimmer(kind, far);
      assert.ok(m.p.every(Number.isFinite));
      assert.equal(insideOut(m), 0, `kind ${kind} far ${far}`);
      assert.ok(m.i.length / 3 < (far ? 800 : 7000), `kind ${kind} far ${far}: ${m.i.length / 3}`);
      assert.ok(m.aux.every((a) => Math.abs(a) <= 1));
    }
  });
  it('builds the birds the same on both sides, feathers with their upper side up', () => {
    for (let kind = 0; kind < BIRDS.length; kind++) for (const far of [false, true]) {
      const m = meshBird(kind, far), b = m.build(), q = new Int8Array(b.vb), xs = m.p.filter((_, i) => i % 3 === 0);
      assert.ok(m.p.every(Number.isFinite) && b.ib.length / 3 < (far ? 900 : 5500));
      assert.ok(Math.abs(Math.max(...xs) + Math.min(...xs)) < 1e-6);
      assert.ok(Math.abs(Math.max(...xs) - BIRDS[kind].W) < 0.1, `span of ${kind}`);
      for (let i = 0; i < b.nv; i++) { const c = q[i * 16 + 15]; if ((c > 3 && c < 66) || (c < -1 && c > -31)) assert.ok(q[i * 16 + 13] > 0); }
    }
    for (const far of [false, true]) { const ys = meshTurkey(far).p.filter((_, i) => i % 3 === 1); assert.ok(Math.min(...ys) > -0.005 && Math.min(...ys) < 0.01); }
  });
  it('builds the hand in every pose, normals pointing outwards', () => {
    for (const fist of [0, 0.5, 1]) {
      const b = meshHand(fist), f = new Float32Array(b.vb), q = new Int8Array(b.vb);
      assert.ok(b.nv > 5000 && b.nv < 20000);
      let off = 0;
      for (let t = 0; t < b.ib.length; t += 3) {
        const [a, c, d] = [0, 1, 2].map((j) => b.ib[t + j]), P = (i) => [f[i * 4], f[i * 4 + 1], f[i * 4 + 2]], A = P(a), C = P(c), D = P(d);
        const u = C.map((x, j) => x - A[j]), v = D.map((x, j) => x - A[j]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
        if (n[0] * q[a * 16 + 12] + n[1] * q[a * 16 + 13] + n[2] * q[a * 16 + 14] < 0) off++;
      }
      assert.ok(off / (b.ib.length / 3) < 0.06, // a few do, down in the folds of a fist
        `${off} of ${b.ib.length / 3} triangles disagree with their normal`);
    }
  });
});

describe('Weather', () => {
  const run = (w, secs, dt = 0.5) => { for (let t = 0; t < secs; t += dt) w.step(dt, 0, 0); return w; };

  it('clouds travel with the wind, in its direction and in proportion to its speed', () => {
    for (const [deg, str] of [[0, 0.2], [90, 0.5], [215, 1]]) {
      const w = createWeather(7); w.lockWind(deg, str);
      const a = [...w.state.low]; run(w, 10);
      const dx = w.state.low[0] - a[0], dz = w.state.low[1] - a[1], r = deg * Math.PI / 180;
      assert.ok(Math.abs(Math.hypot(dx, dz) - windMs(str) * CLOUD_SPEED * 10) < 1e-6);
      assert.ok(Math.abs(dx - Math.sin(r) * Math.hypot(dx, dz)) < 1e-6 && Math.abs(dz + Math.cos(r) * Math.hypot(dx, dz)) < 1e-6);
    }
  });

  it('carries its systems along: what is upwind now is overhead later', () => {
    const w = createWeather(11); w.lockWind(90, 1);
    const ahead = w.severity(-600, 0);
    run(w, 600 / (windMs(1) * CLOUD_SPEED), 0.01);
    assert.ok(Math.abs(w.severity(0, 0) - ahead) < 0.06);
  });

  it('changes smoothly, stays in range, opens fair, and visits every kind of weather', () => {
    const seen = new Set();
    for (let seed = 1; seed < 40; seed++) {
      const w = createWeather(seed * 7919); w.step(0.1, 0, 0);
      assert.ok(['Fair', 'Cloudy'].includes(w.name()), w.name());
      let last = { ...w.here }, str = w.state.str;
      for (let i = 0; i < 3000; i++) {
        w.step(0.25, 0, 0); seen.add(w.name());
        for (const k in last) { assert.ok(w.here[k] >= 0 && w.here[k] <= 1, k); assert.ok(Math.abs(w.here[k] - last[k]) < 0.05, `${k} jumped`); }
        assert.ok(Math.abs(w.state.str - str) < 0.05);
        last = { ...w.here }; str = w.state.str;
      }
    }
    for (const n of ['Clear', 'Fair', 'Cloudy', 'Overcast', 'Rain', 'Storm']) assert.ok(seen.has(n), n);
  });

  it('soaks the ground in rain and lets it dry, and snow outlasts the shower', () => {
    const w = createWeather(3); w.force('storm'); run(w, 60);
    assert.ok(w.state.wet > 0.9 && w.state.snow > 0.9);
    w.force('clear'); run(w, 130);
    assert.equal(w.state.wet, 0); assert.ok(w.state.snow > 0.3);
    run(w, 400); assert.equal(w.state.snow, 0);
    assert.ok(snowLine(0, -2500) < snowLine(2500, 0) && snowLine(0, 2500) > snowLine(2500, 0), 'north colder, south warmer');
    assert.ok(snowLine(0, 0) > 30, 'no snow on the palms of the starting islands'); assert.ok(snowLine(0, 0, 1) < 0, 'held snow reaches the sea');
  });

  // significant height: the mean of the highest third
  const high = (w) => 4 * Math.sqrt(w.state.waves.reduce((s, v) => s + v[1] ** 2 / 2, 0));
  const blow = (str, secs = 900, name = 'fair') => { const w = createWeather(3); w.force(name); w.lockWind(0, str); return run(w, secs); };
  it('raises the sea with the wind, never past the height where waves fold', () => {
    const [calm, fair, gale, storm] = [blow(0.04), blow(0.6), blow(1), blow(1, 900, 'storm')];
    if (process.env.SHOW) console.log('sea', [calm, fair, gale, storm].map((w) => [high(w).toFixed(2), w.state.sea.toFixed(2)]));
    assert.ok(high(calm) < 0.3 && high(fair) > 0.9 && high(fair) < 1.6 && high(gale) > 1.9 && high(gale) < 2.7 && high(storm) > 3.2);
    assert.ok(calm.state.sea < 0.4 && gale.state.sea < storm.state.sea && storm.state.sea <= SEA_MAX);
    assert.ok(SWELL.reduce((s, { k, A, L }) => s + SWELL_Q * k * A * seaGain(L, SEA_MAX), 0) < 0.95, 'no folding');
  });

  it('raises chop before rollers, turns the sea after the wind, and never makes it jump', () => {
    const w = blow(0.04), part = (i) => w.state.waves[i][1] / waveHeight(SWELL[i], 1), P = [700, -400];
    const steps = (n, each) => { for (let i = 0; i < n; i++) { w.step(0.1, ...P); each?.(); } };
    w.lockWind(0, 1); run(w, 25); assert.ok(part(7) > 0.85 && part(0) < 0.6, `${part(7)} ${part(0)}`);
    const off = (i) => Math.abs(Math.sin(w.state.waves[i][0] - (w.state.ang - Math.PI / 2 + SWELL[i].off)));
    steps(9000);
    w.lockWind(60, 1); let last = null, worst = 0;
    steps(600, () => { w.putSea(sea); const y = swellY(...P, 50); if (last !== null) worst = Math.max(worst, Math.abs(y - last)); last = y; });
    if (process.env.SHOW) console.log('turning: most the sea moves in 0.1 s', worst);
    assert.ok(worst < 0.03, `${worst}`); assert.ok(off(7) < off(0), 'chop turns first');
    steps(6000); for (const i of [0, 4, 7]) assert.ok(off(i) < 0.02, 'in the end it all runs with the wind');
    const again = createWeather(3, w.export()); again.putSea(sea); const y = swellY(...P, 9); w.putSea(sea);
    assert.ok(Math.abs(y - swellY(...P, 9)) < 1e-3, 'saved');
  });

  // a boat left to itself, or under full sail, for five minutes: how far it tilts (rms, degrees), how near the sea comes to its deck
  const ride = (type, w, sailing) => {
    w.putSea(sea);
    const c = BOATS[type], b = { type, x: 0, y: 0, z: 0, rot: 1, sail: 3 }, wind = [Math.sin(w.state.ang), -Math.cos(w.state.ang)];
    let v = 0, tilt = 0, heave = 0, over = -9, n = 0;
    for (let i = 0; i < 9000; i++) {
      const t = i / 30, d = driveBoat(b, wind, w.state.str, 0, t, sea.k / SEA_MAX), s = stepBoat(b, 1 / 30, t, () => -30, sailing ? d.heel : 0);
      if (sailing) { b.rot += 0.0004; v += (d.speed - v) * (1 - Math.exp(-c.gain / 30)) - 9.81 * s.slope * c.surf / 30; b.x -= Math.sin(b.rot) * v / 30; b.z -= Math.cos(b.rot) * v / 30; }
      const up = qRot(boatQ(b), 0, 1, 0)[1];
      tilt += Math.acos(Math.min(1, up)) ** 2; heave += (b.y - c.ride) ** 2; n++;
      for (const z of [-0.8, 0, 0.8]) for (const x of [-0.3, 0.3]) { const p = onBoat(b, x, c.deck, z * c.len); over = Math.max(over, swellY(p[0], p[2], t) - p[1]); }
    }
    return { tilt: Math.sqrt(tilt / n) * 57.3, heave: Math.sqrt(heave / n), over };
  };
  it('rides every boat up and down the waves, harder in worse weather, with a dry deck', () => {
    const seas = [blow(0.04), blow(0.6), blow(1, 900, 'storm')];
    for (const type of Object.keys(BOATS)) {
      assert.ok(PIECE_MAP[type], type);
      const still = seas.map((w) => ride(type, w, false)), under = seas.map((w) => ride(type, w, true));
      if (process.env.SHOW) console.log(type, still, under);
      for (const r of [still, under]) { assert.ok(r[0].heave < r[1].heave && r[1].heave < r[2].heave, type); assert.ok(r[0].tilt > 0.1 && r[0].tilt < r[2].tilt, type); for (const { over } of r) assert.ok(over < 0, `${type} swamped ${over}`); }
    }
    const [raft, canoe, ship] = ['raft', 'outrigger', 'longship'].map((t) => ride(t, seas[2], false).tilt);
    assert.ok(ship < canoe && canoe < raft, `${raft} ${canoe} ${ship}`);
    createWeather(3).putSea(sea);
  });

  it('makes the better boats faster, most of all in a storm', () => {
    const run = (type, k) => driveBoat({ type, rot: 0, sail: 3 }, [0, -1], 1, 0, 0, k).speed;
    assert.ok(run('raft', 0.3) < run('outrigger', 0.3) && run('outrigger', 0.3) < run('longship', 0.3));
    assert.ok(run('longship', 1) / run('longship', 0.3) > run('raft', 1) / run('raft', 0.3) + 0.2);
    assert.ok(driveBoat({ type: 'raft', rot: 0, sail: 3 }, [1, 0], 1, 0, 0, 0).heel > 0, 'wind to the right leans it right');
  });

  it('gives each boat a sail of its own, that likes a wind of its own and never jumps', () => {
    const at = (type, deg, sail = 3) => { const a = Math.PI - deg * Math.PI / 180; return driveBoat({ type, rot: 0, sail }, [Math.sin(a), -Math.cos(a)], 1, 0, 0, 0); };
    const best = (type) => { let b = 0; for (let d = 0; d <= 180; d++) { if (at(type, d).speed > at(type, b).speed) b = d; if (d) assert.ok(Math.abs(at(type, d).speed - at(type, d - 1).speed) < 1.6, `${type} ${d}`); } return b; };
    assert.deepEqual(['raft', 'outrigger', 'longship', 'clipper', 'foilship'].map(best), [180, 95, 160, 130, 95]);
    assert.ok(at('raft', 90).speed < BOATS.raft.sail * 0.3 && at('raft', 60).speed < BOATS.raft.row, 'a raft rows upwind');
    assert.ok(at('outrigger', 60).speed > BOATS.outrigger.row && at('foilship', 45).speed > at('clipper', 45).speed * 3);
    assert.ok(at('raft', 90).drift > 2 && at('raft', 90).drift > 2 * at('outrigger', 90).drift && Math.abs(at('raft', 180).drift) < 1e-9 && at('raft', 90, 0).drift === 0);
  });

  it('swings the sails set along the hull to the lee side, and tells the shader how they lie', () => {
    const b = { type: 'outrigger', rot: 0, sail: 3 };
    assert.ok(boomAt(b, [1, 0]) > 0.3 && boomAt(b, [-1, 0]) < -0.3, 'to the right in a wind to the right'); assert.equal(boomAt(b, [0, -1], -0.4), -1, 'stays on its side in a wind from astern'); assert.equal(boomAt(b, [0, 1], 0.4), 0.1);
    for (const sailVis of [0, 0.35, 1]) for (const swing of [-1, 0, 0.6, 1]) { const w = Math.fround(packSail({ ...b, sailVis, swing })), k = Math.floor(w / 2); assert.ok(w < 100, 'less than charred timber'); assert.ok(Math.abs(k / 40 - sailVis) < 0.02 && Math.abs((w - 2 * k) / 0.95 - 1 - swing) < 1e-4); }
  });

  it('has a boat for each ring that makes the pace its width is set by, payable in the goods of any of its peoples', () => {
    ['longship', 'clipper', 'foilship'].forEach((type, i) => {
      let m = 0; for (let k = 0; k < 72; k++) { const a = k / 36 * Math.PI, w = [Math.sin(a), -Math.cos(a)]; m += Math.max(...[1, 2, 3].map((sail) => driveBoat({ type, rot: 0, sail }, w, 0.61, 0, 0, 0.6).speed), driveBoat({ type, rot: 0, sail: 0 }, w, 0.61, 1, 0, 0.6).speed) / 72; }
      assert.ok(m / RING_PACE[i] > 0.97 && m / RING_PACE[i] < 1.12, `${type} ${m}`); // with rowing against the wind, a little over it
      if (i) assert.equal(costsOf(PIECE_MAP[type]).length, 4);
    });
    const bag = { ...PIECE_MAP.clipper.alt[1] }, who = { countItem: (id) => bag[id] || 0, hasIngredients: (c) => Object.entries(c).every(([id, n]) => (bag[id] || 0) >= n) };
    assert.equal(costNow(PIECE_MAP.clipper, who), PIECE_MAP.clipper.alt[1]); bag.blood_quartz = 1; assert.equal(costNow(PIECE_MAP.clipper, who), PIECE_MAP.clipper.alt[1], 'the nearest to being met');
    const b = { type: 'foilship', x: 0, y: 0, z: 0, rot: 0, lift: 1 }; for (let i = 0; i < 400; i++) stepBoat(b, 1 / 60, i / 60, () => -30, 0, () => 0); assert.ok(b.y > 0.7, 'lifted');
  });

  it('lets the first proper boat be built from what grows on the home islands, and the big ones be rowed', () => {
    assert.deepEqual(costsOf(PIECE_MAP.outrigger).map((c) => 'resin' in c), [true, false]); assert.deepEqual(Object.keys(costsOf(PIECE_MAP.outrigger)[1]).sort(), ['board', 'coconut', 'fiber', 'wood']);
    for (const t of ['longship', 'clipper', 'foilship']) { const v = driveBoat({ type: t, rot: 0, sail: 0 }, [0, 1], 0.61, 1, 0, 0.6).speed; assert.ok(v > 4.8, `${t} ${v}`); }
  });

  it('tilts with the beach it rests on, and is solid where it is drawn', () => {
    const b = { type: 'longship', x: 0, y: 0, z: 0, rot: 0.6 }, c = BOATS.longship, beach = (x) => 2 + 0.1 * x;
    for (let i = 0; i < 300; i++) stepBoat(b, 1 / 60, i / 60, beach);
    assert.ok(Math.abs(b.y - 2 - c.draft) < 0.05);
    for (const z of [-3, 0, 3]) { const p = onBoat(b, 0, 0, z); assert.ok(Math.abs(p[1] - beach(p[0]) - c.draft) < 0.05); }
    assert.ok(buildingPieceD(b, ...onBoat(b, 0, c.deck - 0.1, 3)) > 0 && buildingPieceD(b, ...onBoat(b, 0, c.deck + 0.5, 3)) < 0);
  });

  it('floats things at the height the shader draws, in calm and storm', () => {
    for (const w of [blow(0.04), blow(0.6), blow(1, 900, 'storm')]) {
      w.putSea(sea);
      for (let i = 0; i < 400; i++) {
        const px = i * 3.7 - 700, pz = i * 8.3 - 900, t = i * 0.91; // swell() in wgsl.js, from a point at rest
        let x = px, y = 0, z = pz;
        SWELL.forEach(({ k, w: om }, j) => {
          const [Dx, Dz, A, ph] = sea.waves.subarray(j * 4), th = k * (Dx * px + Dz * pz) - om * t + ph;
          x += SWELL_Q * A * Dx * Math.cos(th); y += A * Math.sin(th); z += SWELL_Q * A * Dz * Math.cos(th);
        });
        assert.ok(Math.abs(swellY(x, z, t) - y) < 0.04, `${swellY(x, z, t) - y}`);
      }
    }
    createWeather(3).putSea(sea);
  });

  it('powers factories as well on average as before the weather came', () => {
    let wind = 0, sun = 0, n = 0;
    for (let seed = 1; seed < 9; seed++) {
      const w = createWeather(seed * 7919);
      for (let i = 0; i < 12000; i++) { w.step(1, 0, 0); wind += windYield(w.state.str); sun += skyYield(w.here); n++; }
    }
    assert.ok(Math.abs(wind / n - 1) < 0.08 && Math.abs(sun / n - 1) < 0.08, `wind ${wind / n} sun ${sun / n}`);
    const w = createWeather(3); w.force('storm'); w.lockWind(0, 1); run(w, 60); const gale = tickFactory([{ id: 'g', type: 'generator', x: 0, y: 0, z: 0 }, { id: 's', type: 'solar', x: 5, y: 0, z: 0 }], 0.1, { windFactor: windYield(1), sunFactor: skyYield(w.here) });
    assert.ok(gale.output.generator > 70 && gale.output.solar < 30);
  });

  it('forecasts what then happens, without disturbing the sky', () => {
    const w = createWeather(11); run(w, 50);
    const before = JSON.stringify(w.export()), f = w.forecast(0, 2, 0, [0, 120, 360]);
    assert.equal(JSON.stringify(w.export()), before);
    assert.equal(f[0].name, w.name());
    run(w, 360);
    assert.equal(f[2].name, w.name()); assert.ok(Math.abs(f[2].str - w.state.str) < 0.05);
    w.force('storm'); run(w, 20); assert.deepEqual(w.forecast(0, 2, 0, [0, 60]).map((r) => r.name), ['Storm', 'Storm']);
  });

  it('keeps fires burning, dying and smoking, and lights the eight nearest', () => {
    const fires = createFires({ clearance: () => 30 });
    const list = Array.from({ length: 12 }, (_, i) => ({ id: `f${i}`, type: 'campfire', x: i * 5, y: 0, z: 0, rot: 0 }));
    const frame = (dt) => { fires.update(dt, 1, [0, 1.7, 3], list, [0.5, 0], []); return fires.pack([0, 0, -1], [1, 0]); };
    frame(0.1);
    assert.equal(fires.n, 12); assert.equal(fires.nLights, 8); assert.ok(fires.data.every(Number.isFinite) && fires.roar > 0.3);
    const near = () => fires.data[(fires.n - 1) * 12 + 6], smoke = () => fires.data[(fires.n - 1) * 12 + 10]; // far to near, so the nearest is last
    assert.ok(near() > 0.9);
    list[0].out = true; for (let i = 0; i < 60; i++) frame(0.1);
    assert.ok(near() < 0.01 && smoke() > 0.5, 'out, but smouldering');
    for (let i = 0; i < 600; i++) frame(0.1);
    assert.ok(smoke() < 0.01);
  });

  it('burns a struck tree down to charcoal and remembers it', () => {
    const tree = (id, x, r = 0.75) => ({ id, name: 'Oak Tree', type: 'tree', bufKind: 'oaks', x, y: 5, z: 0, r, hp: 120, maxHp: 120, drops: { wood: 8, berries: 1, ironwood_log: 2 }, dead: false });
    let wet = 0, shown = {};
    const io = { rain: () => wet, paint: (c, nd, v) => { shown[nd.id] = v; }, crown: () => [0, 12, 0] };
    const burnt = (b) => { let t = 0; while (b.live.some((l) => !l.out) && t < 500) { b.update(0.5); t += 0.5; } return t; };
    const chunk = { nodes: [tree('a', 0), tree('b', 10, 1.4), tree('c', 60), { ...tree('d', 5), type: 'rock', bufKind: 'solid' }] };
    const b = createBurning(io), eye = [100, 5, 0];
    assert.equal(b.target([chunk], 0, 0, eye, []).nd.id, 'b', 'the tallest near by');
    assert.equal(b.target([chunk], 0, 0, [10, 5, 5], []), null, 'never beside you');
    assert.equal(b.target([chunk], 60, 0, eye, [{ x: 63, z: 0 }]), null, 'never beside a building');
    const [a, , c] = chunk.nodes;
    assert.ok(b.ignite(chunk, a) && !b.ignite(chunk, a) && !b.ignite(chunk, chunk.nodes[3]));
    assert.equal(a.name, 'Burning Oak Tree');
    const fires = createFires({ clearance: () => 30 });
    for (let i = 0; i < 60; i++) b.update(0.5);
    fires.update(0.1, 1, [3, 6, 8], [], [0, 0], []); b.emit(fires, 1, [0, 0], 0); fires.pack([0, 0, -1], [1, 0]);
    assert.ok(fires.n >= 4 && fires.nLights === 1 && fires.data.every(Number.isFinite));
    assert.ok(fires.heat(0.5, 5, 0, 0.3, true) > 0.5 && fires.heat(6, 5, 0) === 0, 'hot at the trunk, safe six metres off');
    const dry = burnt(b) + 30;
    assert.equal(a.name, 'Scorched Oak Tree'); assert.deepEqual(a.drops, { wood: 4, ironwood_log: 1 }); assert.ok(a.hp === 72 && !b.fit(a));
    for (let i = 0; i < 80; i++) b.update(0.5);
    assert.ok(b.live.length === 0 && shown.a < 1 && shown.a > 0.9, 'cold and black');
    wet = 1; b.ignite(chunk, c); assert.ok(burnt(b) < dry * 0.75, 'sooner over in the rain');
    // saved, loaded, and seen again
    const again = createBurning(io, JSON.parse(JSON.stringify(b.export()))), fresh = { nodes: [tree('a', 0), tree('b', 10)] }; shown = {};
    again.restore(fresh);
    assert.equal(fresh.nodes[0].name, 'Scorched Oak Tree'); assert.equal(fresh.nodes[1].name, 'Oak Tree'); assert.deepEqual(Object.keys(shown), ['a']);
    again.forget('a'); assert.deepEqual(again.export().map((m) => m[0]), ['c']);
    for (const bad of [null, 'x', [1, ['q'], ['q', NaN]]]) assert.deepEqual(createBurning(io, bad).export(), []);
    for (const [ch, em] of [[0, 0], [1, 1], [0.5, 0.3]]) { const v = packBurn(ch, em), e = Math.floor(v / 2); assert.ok(Math.abs(e / 10 - em) < 0.101 && Math.abs((v - 2 * e) / 0.98 - ch) < 1e-9); }
  });

  describe('spreading fire', () => {
    const rng = (a) => () => { a = (a * 16807) % 2147483647; return a / 2147483647; };
    const none = { ignite: () => false, fit: () => false, sources: () => [], douse: () => false, crown: () => 0, live: [] };
    const house = (mat = 'wood') => {
      const L = [], p = (type, x, y, z, m = mat) => L.push({ id: type + L.length, type, x, y, z, rot: 0, matTier: m });
      for (const x of [0, 3]) for (const z of [0, 3]) { p('foundation', x, 0, z, 'stone'); p('roof', x, 3, z); }
      for (const x of [0, 3]) { p('wall', x, 0, -1.5); p('wall', x, 0, 4.5); }
      for (const z of [0, 3]) { p('wall', -1.5, 0, z); p('wall', 4.5, 0, z); }
      return L;
    };
    const rig = (o = {}, seed = 7) => {
      const log = { caught: 0, fell: 0 }, io = { rain: 0 };
      const bz = createBlaze({ burning: () => o.burning || none, rainAt: () => io.rain, rainOn: () => io.rain, chunksNear: () => o.chunks || [], loaded: () => true, painted: () => {}, caught: () => log.caught++, fell: () => log.fell++, rnd: rng(seed) });
      return { bz, log, io };
    };

    it('burns a wooden house down slowly, and leaves stone standing', () => {
      const L = house(), { bz, log } = rig(), wall = L.find((b) => b.type === 'wall');
      assert.ok(bz.light(wall, 0) && !bz.light(wall, 0) && !bz.light(L[0], 0));
      const seen = []; let most = 0;
      for (let t = 0; t < 900; t++) { bz.tick(1, L, [0.4, 0]); if (t % 30 === 29) seen.push(L.filter((b) => b.fire?.on).length); most = Math.max(most, L.filter((b) => b.fire?.on).length); }
      assert.ok(seen[0] <= 2, `time to act: ${seen}`); assert.ok(most <= 14);
      assert.ok(L.length <= 8 && log.fell === 16 - L.length, `most of it falls: ${L.length} left, ${seen}`); assert.equal(L.filter((b) => !fuelOf(b)).length, 4, 'the stone floor stands');
      const S = house('stone'), r = rig(); for (const b of S) assert.ok(!r.bz.light(b, 0));
    });
    it('can be put out by water or rain, or turned off', () => {
      const go = (f) => { const L = house(), r = rig(), w = L.find((b) => b.type === 'wall'); r.bz.light(w, 0); for (let t = 0; t < 30; t++) r.bz.tick(1, L, [0, 0]); f(r, L, w); return L; };
      const W = go(({ bz }, L, w) => { let n = 0; while (w.fire.on && n < 30) { bz.douse(L, w.x, 1, w.z); n++; } assert.ok(n <= 7, `${n} splashes`); for (const b of L) if (b.fire?.on) for (let i = 0; i < 7; i++) bz.douse(L, b.x, b.y + 0.5, b.z); });
      assert.equal(W.length, 16); assert.ok(W.every((b) => !b.fire?.on)); assert.ok(refundPart(W.find((b) => b.fire?.p > 0.1)) < 0.9);
      const R = go(({ bz, io }, L) => { io.rain = 0.8; for (let t = 0; t < 120; t++) bz.tick(1, L, [0.5, 0]); }); assert.equal(R.length, 16); assert.ok(R.every((b) => !b.fire?.on));
      const O = go(({ bz }, L) => { for (let t = 0; t < 200; t++) bz.tick(1, L, [0.5, 0], false); }); assert.ok(O.length === 16 && O.every((b) => !b.fire?.on));
    });
    it('runs through a wood downwind and dies out before it takes everything', () => {
      const rows = [];
      for (const [seed, wind, rain] of [[3, 0.2, 0], [5, 0.6, 0], [9, 0.6, 0], [11, 0.9, 0], [3, 0.6, 0.9]]) {
        const rnd = rng(seed * 991), chunk = { nodes: [] };
        for (let x = -60; x <= 60; x += 9) for (let z = -60; z <= 60; z += 9) chunk.nodes.push({ id: `${x},${z}`, name: 'Oak', type: 'tree', bufKind: 'oaks', x: x + rnd() * 6, y: 0, z: z + rnd() * 6, r: 0.4 + rnd() * 0.5, hp: 9, maxHp: 9, drops: { wood: 2 } });
        const burning = createBurning({ rain: () => rain, paint: () => {}, crown: () => [0, 0, 0] }), { bz, io } = rig({ burning, chunks: [chunk] }, seed); io.rain = rain;
        burning.ignite(chunk, chunk.nodes.find((n) => Math.hypot(n.x, n.z) < 8));
        let t = 0; for (; t < 3000 && burning.live.length; t++) { burning.update(1); bz.tick(1, [], [wind, 0]); }
        const B = burning.export().map(([id]) => chunk.nodes.find((n) => n.id === id));
        rows.push([wind, rain, B.length, t, Math.round(B.reduce((a, n) => a + n.x, 0) / B.length)]);
      }
      if (process.env.SHOW) console.log(JSON.stringify(rows));
      assert.ok(rows.every((r) => r[2] < 60 && r[3] < 1500), JSON.stringify(rows)); assert.ok(rows.slice(1, 4).some((r) => r[2] > 2), JSON.stringify(rows)); assert.ok(rows[4][2] <= 3);
    });
    it('keeps a fire in the save only if it is sound', () => {
      const ok = { type: 'wall', matTier: 'wood', fire: { on: true, p: 0.4, heat: 0, soak: 0, age: 9, glow: 1, gen: 0 } };
      assert.ok(cleanFire(structuredClone(ok)).fire && burnAux(ok) > 100);
      for (const f of [null, 5, {}, { ...ok.fire, p: 'x' }]) assert.ok(!('fire' in cleanFire({ type: 'wall', fire: f })));
      assert.ok(!('fire' in cleanFire({ ...structuredClone(ok), matTier: 'stone' }))); assert.equal(burnAux({ type: 'wall' }), 0);
      for (const k of Object.keys(FUEL)) assert.ok(BUILD_PIECES.some((p) => p.id === k), k);
    });
  });

  it('brings a dry storm now and then, with lightning and hardly any rain', () => {
    let dry = 0, all = 0;
    for (let s = 1; s <= 12; s++) {
      const w = createWeather(s * 7919);
      for (let t = 0; t < 3600; t += 4) { w.step(4, 0, 0); if (w.here.storm > 0.5) { all++; if (w.here.rain < 0.3) { dry++; assert.equal(w.name(), 'Dry Storm'); } } }
    }
    assert.ok(all > 100 && dry / all > 0.1 && dry / all < 0.45, `${dry} of ${all}`);
    const w = createWeather(3); assert.ok(w.force('drystorm')); run(w, 30);
    assert.ok(w.here.rain < 0.1 && w.here.storm > 0.95); assert.equal(w.forecast(0, 2, 0, [0])[0].name, 'Dry Storm');
    let n = 0; for (let i = 0; i < 50; i++) if (w.strike(0, 0, Math.random)) n++;
    assert.ok(n > 40);
  });

  it('strikes only inside storms', () => {
    const w = createWeather(3); w.force('fair'); run(w, 30);
    for (let i = 0; i < 300; i++) assert.equal(w.strike(0, 0, Math.random), null);
    w.force('storm'); run(w, 30); let n = 0;
    for (let i = 0; i < 300; i++) { const s = w.strike(0, 0, Math.random); if (s) { n++; assert.ok(Math.abs(Math.hypot(s.x, s.z) - s.dist) < 1e-6 && s.dist < 8000); } }
    assert.ok(n > 280);
  });

  it('can be held at a preset and let go, and survives a save', () => {
    const w = createWeather(3);
    assert.equal(w.force('hail'), false);
    for (const k of Object.keys(PRESETS)) { w.force(k); run(w, 40); assert.ok(Math.abs(w.here.cover - PRESETS[k].cover) < 0.01, k); }
    w.force(null); run(w, 40);
    assert.equal(w.forced, null);
    const b = createWeather(3, JSON.parse(JSON.stringify(w.export())));
    assert.deepEqual(b.state, w.state); assert.equal(b.severity(500, 900), w.severity(500, 900));
    assert.ok(Number.isFinite(createWeather(3, { t: 'x' }).severity(0, 0)), 'a damaged save starts afresh');
  });
});

describe('the shores of the starting islands', () => {
  const in_ = (shores, code, seed = 20261207) => execFileSync(process.execPath, ['--input-type=module', '-e', `globalThis.self = { __WORX_SEED: ${seed}, __WORX_SHORES: ${shores} }; const T = await import('${new URL('../src/world/terrain.js', import.meta.url)}'); ${code}`]).toString().trim();
  it('are as they always were in a world begun before the beaches', () => {
    assert.equal(in_(0, 'let n = 0, h = 0; for (let x = -1590; x <= 1600; x += 29) for (let z = -1590; z <= 1600; z += 31) { h = (Math.imul(h, 31) + Math.round(T.landH(x, z) * 1000)) | 0; n++; } console.log(n, h, T.findSpawn().join());'), '11433 972218754 -39,-40', 'or what is built there would float, or be buried');
  });
  it('and so is the rest of its land, with the island chains in the sea lanes', () => {
    assert.equal(in_(0, 'let n = 0, h = 0; for (let x = -26000; x <= 26000; x += 211) for (let z = -26000; z <= 26000; z += 223) { h = (Math.imul(h, 31) + Math.round(T.rawH(x, z) * 1000)) | 0; n++; } console.log(n, h);'), '57798 -1569733303');
  });
  it('give nearly every island of the chains a beach to land on, and the chains cays and peaks', () => {
    let none = 0, n = 0, low = 0, high = 0;
    for (let lane = 0; lane < 8; lane++) for (const g of [1, 4, 7, 10]) for (const [x, z, r] of chainIsles(lane, g)) {
      let beach = false, top = 0; n++;
      for (let k = 0; k < 48; k++) { const a = k / 48 * 2 * Math.PI, at = (d) => rawH(x + Math.cos(a) * d, z + Math.sin(a) * d); for (let d = 4; d < r; d += 9) top = Math.max(top, at(d)); for (let d = r * 1.8; d > 4 && !beach; d -= 2) if (at(d) > 0) { beach = at(d - 10) < 1.6 && at(d + 16) > -4; break; } }
      none += !beach; low += top < 12; high += top > 24;
    }
    assert.ok(none / n < 0.04, `${none} of ${n} without`); assert.ok(low > n * 0.08 && high > n * 0.08, `${low} low, ${high} high`);
  });
  it('are left to the world that is stored: the old ones if it does not say, the new for a new world', () => {
    const go = (store) => execFileSync(process.execPath, ['--input-type=module', '-e', `globalThis.localStorage = ${JSON.stringify(store)}; const T = await import('${new URL('../src/world/terrain.js', import.meta.url)}'); console.log(T.WORLD_SEED, T.SHORES, localStorage.vorxShores); T.beginWorld(7); console.log(localStorage.vorxSeed, localStorage.vorxShores);`]).toString().trim().split('\n');
    assert.deepEqual(go({ vorxSeed: '5' }), ['5 0 undefined', '7 5']); assert.equal(go({ vorxSeed: '5', vorxShores: '1' })[0], '5 1 1'); assert.equal(go({ vorxSeed: '5', vorxShores: '2' })[0], '5 2 2'); assert.equal(go({ vorxSeed: '5', vorxShores: '3' })[0], '5 3 3'); assert.equal(go({})[0], '20261207 5 5');
  });
  it('have the capitals on dry land of their own people in a world begun now, and where they were in one begun before', () => {
    const seats = `const C = await import('${new URL('../src/world/cities.js', import.meta.url)}'); const L = C.allCities(); console.log(L.map((c) => [c.x, c.z]).join(), L.filter((c) => { const at = T.cardinalAt(c.x, c.z); let dry = at.ring === 3 && at.dominant === c.civ; for (let i = -10; i <= 10; i++) for (let j = -10; j <= 10; j++) dry &&= T.rawH(c.x + i * 21, c.z + j * 21) > 0.5; return dry; }).length);`;
    const FIRST = '2555,-21348,-5124,20691,-22187,3450,22647,3555';
    for (const seed of [777, 31337, 1234567]) { const [at, dry] = in_(2, seats, seed).split(' '); assert.equal(dry, '4', `${seed}`); assert.notEqual(at, FIRST); }
    assert.equal(in_(1, seats, 31337).split(' ')[0], FIRST); assert.equal(in_(0, seats, 777).split(' ')[0], FIRST); assert.equal(in_(2, seats), `${FIRST} 4`);
  });
  it('have four old roads from the shore to the gate, each only in worlds begun since it was laid', () => {
    const road = (civ, kinds) => `const u = (f) => new URL('../src/world/' + f, '${import.meta.url}').href, D = await import(u('dungeons.js')), R = await import(u('roads.js')); const r = R.roadOf('${civ}'); if (!r) console.log('none'); else {
      const W = r.way, end = W[W.length - 1], c = r.city, L = R.roadParts(r), bad = [];
      if (Math.max(Math.abs(end[0] - c.x), Math.abs(end[1] - c.z)) > 240 || (r.civ === 'west' ? end[0] < c.x : r.civ === 'east' ? end[0] > c.x : end[1] < c.z)) bad.push('gate'); if (T.rawH(...W[0]) > 0.5) bad.push('shore'); if (W.slice(12).some(([x, z]) => T.rawH(x, z) < 0)) bad.push('wet');
      if (W.some(([x, z]) => D.getDungeonSites().some((s) => Math.hypot(s.x - x, s.z - z) < s.gridN * s.cellSize * 0.72))) bad.push('dungeon'); if (L.some((p) => ![p.x, p.y, p.z, ...p.q].every(Number.isFinite) || Math.abs(Math.hypot(...p.q) - 1) > 1e-6)) bad.push('turn');
      const q = r.pieces.find((p) => p.kind === 'ruin'), ci = Math.floor(q.x / 96) * 96, cj = Math.floor(q.z / 96) * 96; if (R.roadRuin(ci, cj, 96) !== q || R.roadRuin(ci + 96, cj, 96) || !D.isInsideDungeon(...W[30], 0)) bad.push('ruin');
      for (const w of L) if (w.kind === 'walker' ? !(R.roadD(w.x, w.y + 2.5, w.z) > 0.5) : w.kind === 'helio' && !(R.roadD(w.x, w.y + 6, w.z) > 0.3)) bad.push('solid'); const tree = L.find((p) => p.kind === 'ironwood'), saw = L.find((p) => p.kind === 'saw'); if (tree && saw && Math.abs(Math.hypot(tree.x - saw.x, tree.z - saw.z) - 2.9) > 0.1) bad.push('saw'); for (const [k, shut] of [['door2', false], ['door4', false], ['door6', true], ['door7', true]]) { const w = L.find((p) => p.kind === k); if (w && R.roadD(w.x, w.y + 1.5, w.z) > 0 !== shut) bad.push(k + (shut ? ' lets you by' : ' is shut')); } for (const k of ${JSON.stringify(kinds)}) if (!L.some((p) => p.kind === k)) bad.push(k); console.log(W.length * 6 > 400 && W.length * 6 < 4000, bad.join() || 'good'); }`;
    const north = road('north', ['statue', 'vent', 'engine', 'armour', 'booth']), south = road('south', ['helio', 'pool', 'jar', 'stage', 'burner', 'watcher']), west = road('west', ['door1', 'door2', 'door3', 'door4', 'door5', 'door6', 'door7', 'heldlamp', 'house', 'bench', 'wards', 'hooded']), east = road('east', ['moongate', 'goodtree', 'sicktree', 'monkey', 'strangled', 'ironwood', 'saw', 'table', 'pilgrim']);
    for (const seed of [20261207, 777, 31337, 337947]) { assert.equal(in_(5, east, seed), 'true good', `east ${seed}`); assert.equal(in_(5, north, seed), 'true good', `north ${seed}`); assert.equal(in_(5, south, seed), 'true good', `south ${seed}`); assert.equal(in_(5, west, seed), 'true good', `west ${seed}`); }
    assert.equal(in_(4, east), 'none'); assert.equal(in_(4, west), 'true good'); assert.equal(in_(3, west), 'none'); assert.equal(in_(3, south), 'true good'); assert.equal(in_(2, north), 'true good'); assert.equal(in_(2, south), 'none', 'it was laid after that world was begun'); assert.equal(in_(1, north), 'none', 'what is built in an older world is not to be built over');
  });
  it('hold mana crystals enough near the start of any world, in caves or in the open', () => {
    const count = `const { cavesNear, lodesNear } = await import('${new URL('../src/world/caves.js', import.meta.url)}'); const [x, z] = T.findSpawn(), L = lodesNear(x, z, 500);
      const ok = L.every((c) => c.gems.length === 5 && c.gems.every((g) => T.rawH(g.x, g.z) > 0.5) && !cavesNear(c.x, c.z, 40).length && Math.hypot(c.x - x, c.z - z) > 55); console.log(cavesNear(x, z, 500).length * 7 + L.length * 5, ok);`;
    for (const seed of [20261207, 31337, 1234567]) { const [n, ok] = in_(1, count, seed).split(' '); assert.ok(+n >= 28, `${seed}: ${n}`); assert.equal(ok, 'true'); }
    assert.match(in_(0, `const { lodesNear } = await import('${new URL('../src/world/caves.js', import.meta.url)}'); console.log(lodesNear(0, 0, 1400).length);`), /^0$/, 'none in the open in an old world');
  });
  it('are mostly gentle, with rocks and headlands among them, shallows before the beaches, and no sudden steps', () => {
    let n = 0, soft = 0, sheer = 0, wade = 0;
    for (let x = -1300; x < 1300; x += 7) for (let z = -1300; z < 1300; z += 7) {
      if (Math.hypot(x, z) > 1370) continue; const h = rawH(x, z); if (h <= 0 || h > 12) continue; const d = [[6, 0], [-6, 0], [0, 6], [0, -6]].find(([a, b]) => rawH(x + a, z + b) <= 0); if (!d) continue;
      const u = -d[0] / 6, v = -d[1] / 6, up = Math.max(rawH(x + u * 8, z + v * 8), h); n++; if (up < 1.6) { soft++; if (rawH(x - u * 18, z - v * 18) > -3) wade++; } if (up > 5) sheer++;
      assert.ok(Math.abs(rawH(x + 0.02, z) - h) < 0.35, `a step at ${x}, ${z}`);
    }
    assert.ok(soft / n > 0.4 && soft / n < 0.8, `${soft / n} soft`); assert.ok(sheer / n > 0.1 && sheer / n < 0.4, `${sheer / n} sheer`); assert.ok(wade / soft > 0.7, `${wade / soft} to wade in`);
    const [x, z] = findSpawn(), all = Array.from({ length: 12 }, (_, k) => rawH(x + 34 * Math.cos(k * 0.5236), z + 34 * Math.sin(k * 0.5236))); assert.ok(rawH(x, z) > 2 && rawH(x, z) < 3.5 && Math.min(...all) < 0, 'you wake above a beach');
    for (let a = 0; a < 6.28; a += 0.01) for (const r of [1390, 1440]) assert.ok(Math.abs(rawH((r - 0.01) * Math.cos(a), (r - 0.01) * Math.sin(a)) - rawH((r + 0.01) * Math.cos(a), (r + 0.01) * Math.sin(a))) < 0.35, 'a wall where the two kinds of land meet');
  });
});

describe('the four who signed', () => {
  const read = (civ, rings) => { const got = [], id = pickLoreForLocation({ dominant: civ, ring: rings[0] }, 0.5).id; for (const r of rings) got.push(loreIn(id, r, got).id); return got; };
  it('leave five pages each, found in order wherever one looks, and the last only in the capital', () => {
    for (const civ of Object.keys(SIGNERS)) {
      const own = PAGES.filter((p) => p.civ === civ).map((p) => p.id); assert.equal(own.length, 5);
      assert.deepEqual(read(civ, [2, 1, 3, 2]), own.slice(0, 4)); assert.deepEqual(read(civ, [1, 1]), own.slice(0, 2)); assert.ok(!read(civ, [1, 1, 1, 1]).slice(2).some((id) => own.includes(id)));
      assert.ok(!read(civ, Array(12).fill(3)).includes(own[4])); assert.equal(nextPage(civ, own.slice(0, 4), 3, true).id, own[4]); assert.equal(nextPage(civ, own, 3, true), null);
    }
  });
  it('note in the margin where to find something else on every page but the last, and in plain words too', () => {
    const noted = PAGES.filter((p) => p.note); assert.equal(noted.length, 16); assert.ok(noted.every((p) => p.page < 5 && ITEMS[p.find] && p.where)); assert.equal(new Set(noted.map((p) => p.find)).size, 16);
    for (const p of noted) if (['photonic_paste', 'static_quartz', 'moth_wing', 'slag_lens'].includes(p.find)) assert.ok(LORE_ENTRIES.some((e) => e.civ === p.civ && e.ring === 1 && !e.margin && e.drops?.[p.find]), p.find);
  });
  it('cut into their quays and forges what part lies where, how far and which way', () => {
    for (const [id, t] of Object.entries(TOOLS)) {
      const q = { p: ITEMS[t.part].name, t: PIECE_MAP[id].name, at: 'the Place', far: '800 m north', who: 'Warden' }, says = cutBy(t.civ, t.ring, q);
      for (const k of ['p', 't', 'at', 'far']) assert.ok(says.includes(q[k]), `${id} ${k}`); assert.equal(says.includes('Warden'), t.ring === 3, id); assert.ok(says.startsWith(SIGNERS[t.civ].who)); assert.ok(!/undefined|\ba [AEIOU]/.test(says), says);
    }
  });
  it('send you to one another for what their own people do not make', () => {
    for (const [id, t] of Object.entries(TOOLS)) {
      const cost = PIECE_MAP[id].cost, l = askFor(t.civ, cost, TOOLS, (k) => ITEMS[k].name); assert.equal(l.length > 1, t.ring > 1, id);
      for (const a of l) { assert.ok(cost[a.item]); assert.notEqual(a.civ, t.civ); assert.ok(a.says.includes(ITEMS[a.item].name) && a.says.includes(SIGNERS[a.civ].who), a.says); assert.ok(MACHINE_RECIPES[a.tool].some((r) => r.out[a.item]), `${a.item} ${a.tool}`); assert.ok(TOOLS[a.tool].ring <= t.ring, id); }
    }
  });
  it('and never round in a circle', () => {
    const wants = (id, seen = []) => { assert.ok(!seen.includes(id), [...seen, id].join(' > ')); for (const a of askFor(TOOLS[id].civ, PIECE_MAP[id].cost, TOOLS, (k) => k)) wants(a.tool, [...seen, id]); };
    for (const id of Object.keys(TOOLS)) wants(id);
  });
  it('do not make the ruins repeat themselves while anything is left to read, and leave the war zones their own', () => {
    const got = read('north', [2, 2, 2, 2, 2, 2]); assert.equal(new Set(got).size, 6);
    assert.equal(loreIn('wz_ne', 2, []).id, 'wz_ne');
    for (let h = 0; h < 1; h += 0.05) for (const ring of [1, 2, 3]) assert.ok(!pickLoreForLocation({ dominant: 'south', ring }, h).page);
  });
});

describe('the masters of the capitals', () => {
  it('speak six times each: on seeing you, as they shield themselves and as that is broken, twice, and as they fall', () => {
    for (const [civ, M] of Object.entries(MASTERS_SAY)) { assert.equal(M.says.length, 6); assert.ok(cityOf(civ).wards.some((w) => w.guard.some((g) => g.id === M.id)), civ); }
    const m = { hp: 1000, maxHp: 1000 }, heard = [], look = (k = 3) => { for (let i = 0; i < k; i++) { const l = lineOf(m); if (l >= 0) heard.push(l); stepKeeper(m, 0.1, m.lit || 0); } };
    look(); assert.deepEqual(heard, []); m.aggro = true; look(); m.hp = 600; look(); assert.deepEqual(heard, [0, 1]); m.lit = 4; look(); m.lit = 0; m.hp = 300; look(); m.lit = 4; look(); assert.deepEqual(heard, [0, 1, 2, 3, 4]); look(9); assert.equal(heard.length, 5);
    assert.equal(lineOf({ hp: 900, maxHp: 1000 }), 0, 'struck unseen');
  });
});

describe('the two endings', async () => {
  const { SCENES, TREADS, bestWay, lightOn, sceneAt, treadAt } = await import('../src/game/endings.js'), { PROPS } = await import('../src/world/endmesh.js'), { CALLS, WORKS } = await import('../src/engine/calls.js'), { PIECE_MAP } = await import('../src/game/buildings.js');
  const paths = Object.keys(SCENES);
  it('say one line at a time, in order, within the scene, and make sounds there are', () => {
    for (const S of Object.values(SCENES)) {
      assert.ok(PIECE_MAP[S.piece]); let end = 0; for (const [at, secs, who, line] of S.says) { assert.ok(at >= end && at + secs <= S.secs && secs >= 2 + line.length / 20, `${who}: ${line}`); end = at + secs; }
      let was = 0; for (const [at, kind] of S.hears) { assert.ok(at >= was && at < S.secs, kind); was = at; if (kind !== 'crystal') assert.ok(kind in CALLS || kind in WORKS, kind); }
    }
  });
  it('begin and end in the dark, and never jump but where they are dark or the shot is changed', () => {
    for (const p of paths) {
      const end = SCENES[p].space ?? SCENES[p].secs; assert.equal(sceneAt(p, 0).dark, 1); assert.ok(sceneAt(p, end - 1e-6).dark > 0.99); let was = sceneAt(p, 0), cuts = [];
      for (let t = 0.05; t < end; t += 0.05) { const s = sceneAt(p, t); assert.ok([...s.eye, ...s.look, s.dark].every(Number.isFinite)); assert.ok(s.dark >= 0 && s.dark <= 1); if (Math.hypot(...s.eye.map((v, i) => v - was.eye[i])) > 0.7) cuts.push(Math.round(t)); was = s; }
      assert.deepEqual(cuts, p === 'tech' ? [8, 20] : [32, 44]);
    }
  });
  it('leave the pad only once it burns, and bring the light down to the foot of the stair', () => {
    assert.equal(sceneAt('tech', 7).burn, 0); assert.equal(sceneAt('tech', 10.9).ship[1], 0); assert.ok(sceneAt('tech', 19.9).ship[1] > 40);
    assert.ok(lightOn(49) > 50 && lightOn(63.4) < 3 && lightOn(63.4) >= 0); for (let t = 50.5; t < 63; t += 0.5) assert.ok(lightOn(t + 0.5) < lightOn(t)); assert.ok(lightOn(49) < TREADS - 1);
    for (let k = 1; k < TREADS; k++) assert.ok(treadAt(k)[1] > treadAt(k - 1)[1] && treadAt(k)[0] < treadAt(k - 1)[0]);
  });
  it('are watched from where there is most room', () => {
    const ways = [[0, 1], [1, 0], [0, -1], [-1, 0]]; assert.deepEqual(bestWay(ways, [[9, 1, 0]], (x) => x < 0.5), [0, 1]); assert.deepEqual(bestWay(ways, [[9, 1, 0]], (x) => x < -0.5), [-1, 0]); assert.deepEqual(bestWay(ways, [[9, 1, 0]], () => false), [0, 1]);
  });
  it('are made of parts that can be built, and the booster and the gate are still whole', () => {
    for (const [k, [make, mat]] of Object.entries(PROPS)) { const m = make().build(); assert.ok(m.ib.length > 30 && m.ib.length < 60000 && mat >= 17, k); }
    const n = (k) => PROPS[k][0]().build().ib.length; assert.equal(meshBuilding('booster').build().ib.length, n('pad') + n('rocket')); assert.ok(meshBuilding('plan_gate').build().ib.length > n('frame'));
  });
});

describe('worlds side by side', () => {
  const slot = (v) => execFileSync(process.execPath, ['--input-type=module', '-e', `globalThis.localStorage = ${v}; const S = await import('${new URL('../src/engine/save.js', import.meta.url)}');
    const was = S.SLOT, ok = S.chooseSlot(2); console.log(S.WORLDS.join(), was, ok, S.SLOT);`], { encoding: 'utf8' }).trim();
  it('keeps the world there was in the first place, and changes only when the page loads again', () => {
    assert.equal(slot('{}'), 'primary,world2,world3 0 true 0'); assert.equal(slot("{ vorxSlot: '1' }"), 'primary,world2,world3 1 true 1');
    for (const odd of ['7', '-1', 'x', '1.5', '']) assert.match(slot(`{ vorxSlot: '${odd}' }`), / 0 true 0$/, odd);
  });
  it('says so when the browser will not remember the choice', () => assert.match(slot('Object.freeze({})'), / 0 false 0$/));
});

describe('flowers', () => {
  const drain = (g) => { let r; do r = g.next(); while (!r.done); return r.value; };
  const chunk = (ci, cj) => {
    const D = new Float32Array(GN * NY * GN);
    for (let z = 0, i = 0; z < GN; z++) for (let y = 0; y < NY; y++) for (let x = 0; x < GN; x++, i++) D[i] = landH(ci * CHK + (x - MG) * VS, cj * CHK + (z - MG) * VS) - (OY + y * VS);
    return drain(makeChunk(D, drain(buildTerrain(D, ci, cj)), ci, cj));
  };

  it('grow beside quartz that holds a photonic chip here and there in the first ring of the south, so that no drone nest need be found for one', () => {
    const w = chunk(2, 25), relays = w.nodes.filter((n) => n.name === 'Quartz-Grown Solaris Relay'); assert.equal(cardinalAt(2.5 * CHK, 25.5 * CHK).ring, 1);
    assert.ok(relays.length >= 1 && relays.every((n) => n.type === 'crystal' && n.drops.optic_chip === 1 && n.drops.silicon >= 1)); assert.ok(w.nodes.some((n) => n.type === 'crystal' && !n.drops.optic_chip));
  });
  it('has something common and something rarer in every region and tier, and none out of place', () => {
    for (const home of ['isles', 'north', 'south', 'west', 'east', 'warzone']) for (const ring of home === 'isles' ? [0] : [1, 2, 3]) {
      const kinds = FLOWERS.filter((f) => f.home === home && f.tiers.includes(ring));
      assert.ok(kinds.some((f) => f.rarity === 'common') && kinds.some((f) => f.rarity !== 'common'), `${home} ${ring}`);
      for (const sub of ['plains', 'forest', 'mountains']) assert.ok(bloomsAt({ ring, dominant: home }, sub).length, `${home} ${ring} ${sub}`);
    }
    const list = bloomsAt({ ring: 3, dominant: 'north' }, 'plains'), n = {};
    for (let r = 0; r < 1; r += 0.001) { const id = FLOWERS[pickBloom(list, r)].id; n[id] = (n[id] || 0) + 1; }
    assert.ok(n.calluna > 8 * n.fission_lily && n.fission_lily > 0);
  });

  it('builds sound meshes, of a size to grow in numbers', () => {
    let worst = 0;
    for (const f of FLOWER_MESHES) {
      const m = meshFlower(f), tris = m.i.length / 3, { form, on } = FLOWERS[f.k];
      assert.ok(m.p.every(Number.isFinite) && m.aux.every((a) => a >= -1 && a <= 1) && m.i.every((i) => i < m.aux.length), form);
      assert.ok(m.aux.some((a) => a >= 0 && a <= 0.81) && m.aux.some((a) => a < 0), form);
      assert.ok(tris < (f.host ? 16000 : 4300), `${form} ${f.host}: ${tris} triangles`); if (!on) worst = Math.max(worst, tris);
      if (process.env.SHOW) console.log(form, f.host, f.v, tris);
    }
  });

  it('plants them on the ground in their own regions, and on trees that are there', () => {
    const seen = {}, fruitHomes = new Set();
    for (const at of Object.values({ isles: [[0, 0], [1, 0], [0, -1], [-1, 0]], north: [[5, -34], [4, -43]], south: [[-4, 52], [5, 38]], west: [[-43, -6], [-42, 0]], east: [[52, 1], [20, -1]] })) for (const [ci, cj] of at) {
      const w = chunk(ci, cj);
      for (const n of w.nodes) if (n.bufKind === 'fruitTrees') {
        const f = FRUITS[n.variant], d = w.fruitTrees[n.variant], o = n.instIdx * 12, card = cardinalAt(n.x, n.z);
        assert.ok(Math.abs(d[o] - n.x) < 0.01 && d[o + 10] === +!!n.fruit && n.drops[f.id] === n.fruit?.n && n.y > 1, n.name);
        fruitHomes.add(f.home); if (card.ring) assert.notEqual(f.home, 'isles');
      }
      w.flowers.forEach((f, mi) => {
        const F = FLOWERS[FLOWER_MESHES[mi].k];
        for (let i = 0; i < f.length; i += 12) {
          assert.equal(Math.floor(f[i + 9] * FLOWERS.length), FLOWER_MESHES[mi].k, 'the seed names the kind');
          if (!F.on) { assert.ok(Math.abs(f[i + 1] - landH(f[i], f[i + 2])) < 1.3); const near = cardinalAt(f[i], f[i + 2]); assert.ok(near.ring === 0 ? F.home === 'isles' : F.home !== 'isles'); }
          seen[F.id] = (seen[F.id] || 0) + 1;
        }
      });
      const trees = new Set(w.nodes.filter((n) => n.type === 'tree').map((n) => n.id));
      for (const [mi, i, id] of w.flowerHosts) assert.ok(trees.has(id) && w.flowers[mi].length > i * 12);
    }
    if (process.env.SHOW) console.log(seen);
    assert.ok(Object.keys(seen).length >= 12, Object.keys(seen).join()); assert.ok(seen.moth_orchid > 10);
    assert.deepEqual([...fruitHomes].sort(), ['east', 'isles', 'north', 'south', 'west']);
  });

  it('draws only what is in view, and the plain version from a distance', () => {
    for (const f of FLOWER_MESHES) { const near = meshFlower(f), far = meshFlower(f, true); assert.ok(far.p.every(Number.isFinite) && far.i.length < near.i.length * 0.6, `${FLOWERS[f.k].form}: ${near.i.length / 3} and ${far.i.length / 3} triangles`); }
    const at = (x, z) => [x, 0, z, 1, 0, 0, 0, 1, 26, 0, 75, 0], lists = FLOWER_MESHES.map(() => ({ data: new Float32Array(0) }));
    lists[1] = { data: new Float32Array([...at(0, -5), ...at(0, -40), ...at(0, 5), ...at(60, -5), ...at(0, -90)]) };
    const show = createShow(); show.gather([{ flowers: lists }], { x: 0, y: 1.7, z: 0, f: [0, 0, -1], r: [1, 0, 0], u: [0, 1, 0], tx: 1, ty: 0.6, det: 1 });
    assert.deepEqual(show.draws, [[1, 0, 0, 1], [1, 1, 1, 1]]); assert.equal(show.data[2], -5); assert.equal(show.data[14], -40);
  });

  it('gives way to a floor laid over it, and comes back when that is taken up', () => {
    const data = new Float32Array([0, 5, 0, 1, 0, 0, 0, 1, 26, 0, 75, 0, 30, 5, 0, 0.9, 0, 0, 0, 1, 26, 0, 75, 0]), f = { n: 2, data, live: [1, 1], sizes: new Float32Array([1, 0.9]) };
    assert.equal(clearFlowers(f, [{ type: 'foundation', x: 0, y: 5, z: 0, rot: 0 }]), true); assert.equal(data[3], 0); assert.ok(data[15] > 0.8);
    assert.equal(clearFlowers(f, []), true); assert.equal(data[3], 1);
  });
});

describe('gloom moth', () => {
  const flat = () => 5, base = { dt: 1 / 60, px: 0, py: 6.7, pz: 0, dark: true, lit: false, canAggro: true, landH: flat, lures: [], sfx: () => {} };
  const moth = (x = 20) => ({ x, y: 11, z: 0, yaw: 0, hp: 130, scale: 1.35, speed: 7, aggroR: 28, strafeDir: 1 });
  const run = (m, secs, o = {}, each = () => {}) => { const did = []; for (let i = 0; i < secs * 60; i++) { const e = { ...base, ...o }; const r = stepMoth(m, e); if (r) did.push(r); each(m, i / 60, e); } return did; };

  it('lives only in the western woods', () => {
    const where = new Set();
    for (const dominant of ['north', 'south', 'east', 'west', 'warzone']) for (const ring of [1, 2, 3]) for (const sub of ['coast', 'plains', 'forest', 'mountains']) for (let r = 0; r < 1; r += 0.02) if (pickSolitaryMob({ dominant, ring, marginName: 'NE' }, sub, r) === 'gloom_moth') where.add(`${dominant} ${sub} ${ring}`);
    assert.deepEqual([...where].sort(), ['west forest 1', 'west forest 2', 'west forest 3']);
  });

  it('shrieks before it dives, and flies smoothly above the ground', () => {
    const heard = []; let t = 0, hits = 0, last = null;
    const m = moth();
    for (; t < 60; t += 1 / 60) {
      if (stepMoth(m, { ...base, sfx: (k) => { if (k === 'shriek') heard.push(t); } }) === 'hit') { hits++; assert.ok(t - heard.at(-1) > 0.75, `warned ${t - heard.at(-1)} s ahead`); }
      assert.ok(m.y >= 5 && [m.x, m.y, m.z, m.yaw, m.bank, m.tilt, m.pose].every(Number.isFinite));
      if (last) assert.ok(Math.hypot(m.x - last[0], m.y - last[1], m.z - last[2]) * 60 < 32); last = [m.x, m.y, m.z];
    }
    assert.ok(hits >= 4 && hits <= 15, `${hits} hits in a minute`);
  });

  it('misses someone who steps aside', () => {
    let hits = 0, dives = 0;
    for (let n = 0; n < 12; n++) {
      const m = moth(); let px = 0, pz = 0, was = '', dir = [0, 0];
      for (let i = 0; i < 1800; i++) {
        if (m.mode === 'dive' && was !== 'dive') { dives++; const v = Math.hypot(m.mvx, m.mvz); dir = [-m.mvz / v, m.mvx / v]; }
        was = m.mode; if (was === 'dive') { px += dir[0] * 7 / 60; pz += dir[1] * 7 / 60; }
        if (stepMoth(m, { ...base, px, pz }) === 'hit') hits++;
      }
    }
    if (process.env.SHOW) console.log('moth dives', dives, 'hits on a dodger', hits);
    assert.ok(dives > 20 && hits < dives * 0.35, `${hits} of ${dives}`);
  });

  it('goes to a fire rather than to you, until it is hurt, and leaves at dawn', () => {
    const m = moth(), fire = { x: 14, y: 5, z: 8 };
    assert.deepEqual(run(m, 40, { lures: [fire] }), []); assert.ok(Math.hypot(m.x - fire.x, m.z - fire.z) < 7);
    m.hp -= 20; assert.ok(run(m, 14, { lures: [fire] }).includes('hit'));
    m.nest = {}; assert.equal(run(m, 12, { dark: false })[0], 'gone');
    const far = moth(40); run(far, 1); assert.equal(far.aggro, false); run(far, 1, { lit: true }); assert.equal(far.aggro, true);
  });
});

describe('insects', () => {
  it('has butterflies now and then, most of them alone and the others in threes and fours', () => {
    const bugs = createInsects({ landH, snowLine: () => 30 }), groups = { 1: 0, 3: 0, 4: 0 }, mood = insectMood(1, PRESETS.fair, 0.6); let sum = 0, none = 0, count = 0;
    assert.ok(mood.wing > 0.9 && insectMood(0, PRESETS.fair, 0.6).wing === 0 && insectMood(1, PRESETS.rain, 0.6).wing < 0.01);
    for (let x = -300; x <= 300; x += 25) for (let z = -300; z <= 300; z += 25) if (insectHome(x, z, 30) > 0.9) for (let t = 0; t < 600; t += 20) {
      bugs.update(t, x, z, mood, []); count++; sum += bugs.n.wing; if (!bugs.n.wing) none++;
      for (let i = 0; i < bugs.n.wing; i++) { const w = bugs.data[(MAX_SWARMS * 2 + i) * 8 + 7]; assert.ok(Math.floor(w) in groups, `${w}`); groups[Math.floor(w)]++; }
    }
    if (process.env.SHOW) console.log('butterflies', sum / count, 'none', none / count, groups);
    assert.ok(sum / count > 0.5 && sum / count < 2.5 && none / count > 0.15);
    assert.ok(groups[1] > groups[3] + groups[4] && groups[3] > 0 && groups[4] > 0);
  });

  const here = (name) => PRESETS[name], snowAt = () => 30;
  it('brings flies out by day and fireflies by night, and neither in bad weather', () => {
    const noon = insectMood(1, here('fair'), 0.6), night = insectMood(0, here('fair'), 0.6);
    assert.ok(noon.day > 0.9 && noon.night === 0 && night.night > 0.9 && night.day === 0);
    for (const w of ['rain', 'storm', 'drystorm', 'snow']) for (const d of [0, 1]) { const m = insectMood(d, here(w), here(w).wind); assert.ok(m.day + m.night < 0.01, w); }
  });

  it('keeps swarms few, on green land clear of buildings, and fades them in and out', () => {
    const bugs = createInsects({ landH, snowLine: snowAt }), mood = { day: 1, night: 1 }, land = [];
    for (let x = -300; x <= 300; x += 25) for (let z = -300; z <= 300; z += 25) if (insectHome(x, z, 30) > 0.9) land.push([x, z]);
    assert.ok(land.length > 5, `${land.length}`);
    const sum = { day: 0, night: 0 }, most = { day: 0, night: 0 }; let none = 0, count = 0;
    for (const [x, z] of land) for (let t = 0; t < 600; t += 20) {
      bugs.update(t, x, z, mood, []); count++;
      for (const k of ['day', 'night']) { sum[k] += bugs.n[k]; most[k] = Math.max(most[k], bugs.n[k]); }
      if (!bugs.n.day) none++;
      for (let i = 0; i < bugs.n.day; i++) { const [sx, sy, sz, out] = bugs.data.subarray(i * 8); assert.ok(sy > 2 && Math.abs(sy - landH(sx, sz)) < 0.01 && out > 0 && out <= 1 && Math.hypot(sx - x, sz - z) < SWARMS.day.far); }
    }
    if (process.env.SHOW) console.log('swarms in view', sum.day / count, sum.night / count, most, 'none', none / count);
    assert.ok(sum.day / count > 0.3 && sum.day / count < 1.5 && sum.night / count > 0.8 && sum.night / count < 4 && none / count > 0.25);
    const [x, z] = land[0]; let last = new Map(), worst = 0;
    for (let t = 0; t < 400; t += 0.25) {
      bugs.update(t, x, z, mood, []); const now = new Map();
      for (let i = 0; i < bugs.n.day; i++) now.set(bugs.data[i * 8], bugs.data[i * 8 + 3]);
      if (t) for (const k of new Set([...now.keys(), ...last.keys()])) worst = Math.max(worst, Math.abs((now.get(k) || 0) - (last.get(k) || 0)));
      last = now;
    }
    assert.ok(worst < 0.06, `${worst}`);
    for (let t = 0; t < 600; t += 20) { bugs.update(t, x, z, mood, []); if (bugs.n.day) { const b = { x: bugs.data[0], z: bugs.data[2] }, n = bugs.n.day; bugs.update(t, x, z, mood, [b]); assert.ok(bugs.n.day < n); return; } }
  });
});

describe('fruit trees', () => {
  it('each has its fruit, and every region something to pick', () => {
    for (const f of FRUITS) { assert.equal(ITEMS[f.id]?.kind, 'food', f.id); assert.ok(MEALS[f.id] > 0 && TREE_SHAPES[f.shape], f.id); }
    for (const ring of [1, 2, 3]) for (const dominant of ['north', 'south', 'east', 'west', 'warzone']) assert.ok(fruitsAt({ ring, dominant }, 'plains').length, `${dominant} ${ring}`);
    assert.ok(fruitsAt({ ring: 0, dominant: 'east' }, 'plains').some((e) => FRUITS[e.k].id === 'mango'));
  });

  it('builds trees, and fruit that hangs within them', () => {
    const size = {};
    for (const s in TREE_SHAPES) for (const lod of [0, 1, 2]) {
      const m = meshFruitTree(s, lod), top = m.twigs.reduce((t, p) => Math.max(t, p[1]), 0); size[s] = top;
      assert.ok(m.p.every(Number.isFinite) && m.leaves.nv > 0 && m.aux.every((a) => a < 0), s); // above 0 would count as fruit
      assert.ok(Math.abs(top / TREE_SHAPES[s].tall - 1) < 0.3, `${s}: ${top.toFixed(1)} m`);
    }
    FRUITS.forEach((f, k) => { for (const far of [false, true]) {
      const m = meshFruit(k, far); if (process.env.SHOW) console.log(f.name, far, m.i.length / 3);
      assert.ok(m.p.every(Number.isFinite) && m.aux.every((a) => a > 0.01) && m.i.length / 3 < (far ? 5000 : 9000), `${f.name}: ${m.i.length / 3}`);
      for (let i = 1; i < m.p.length; i += 3) assert.ok(m.p[i] > 0.3 && m.p[i] < size[f.shape] + 0.2, f.name);
    } });
  });

  it('can be picked once, is bare until it bears again, and the save remembers', () => {
    const tree = () => ({ id: 'ft:0:0:0:0', type: 'tree', fruit: { item: 'apple', n: 4 }, ripe: true, drops: { wood: 4, apple: 4 } });
    const nd = tree(), c = { nodes: [nd] }, o = createOrchard(() => {});
    assert.equal(o.pick(c, nd), 4); assert.deepEqual(nd.drops, { wood: 4 }); assert.equal(o.pick(c, nd), 0);
    o.tick(REGROW - 10, () => [c]); assert.ok(!canPick(nd));
    const later = tree(), o2 = createOrchard(() => {}, JSON.parse(JSON.stringify(o.export()))); o2.restore({ nodes: [later] }); assert.ok(!canPick(later) && !later.drops.apple);
    o.tick(11, () => [c]); assert.ok(canPick(nd)); assert.equal(nd.drops.apple, 4); assert.equal(o.export().length, 0);
    nd.scorched = true; assert.ok(!canPick(nd));
  });

  it('a planted seed grows, bears, is felled for good, and the save remembers it', () => {
    assert.equal(seedKind('cooked_fish'), -1); assert.equal(FRUITS[seedKind('apple', 'north')].name, 'Hardy Apple Tree');
    for (const home of ['isles', 'warzone', undefined]) assert.equal(FRUITS[seedKind('apple', home)].name, 'Apple Tree');
    const chunk = () => ({ ci: -1, cj: 0, size: 64, nodes: [], propCol: { cap: Array.from({ length: 256 }, () => new Float32Array(0)) }, drawn: [] });
    let c = chunk(); const fire = new Set(), drawn = [];
    const deps = { chunkAt: () => c, burnt: (id) => fire.has(id), add: (ch, k, inst) => ch.drawn.push(inst) - 1, resize: (_, nd, sc, bears) => drawn.push([sc, bears]) };
    const g = createPlanting(deps), k = seedKind('apple'), nd = g.plant(k, -8, 5, 8), old = nd.h;
    assert.equal(nd.capRefs.length, 4); assert.match(nd.name, /Seedling/); assert.equal(nd.drops.apple, 1); assert.ok(!canPick(nd));
    assert.ok(g.crowded(k, -7, 8, c.nodes) && !g.crowded(k, -4, 8, c.nodes)); assert.equal(g.plant(k, -8, 5, 8), null);
    g.tick(GROW / 2); assert.ok(nd.h > old * 2 && !canPick(nd) && !nd.drops.apple);
    const [cell, o] = nd.capRefs[0]; assert.ok(c.propCol.cap[cell][o + 4] > nd.y + 0.5);
    const saved = JSON.parse(JSON.stringify(g.export()));
    fire.add(nd.id); g.tick(GROW); assert.ok(!canPick(nd)); fire.clear();
    g.tick(GROW); assert.ok(canPick(nd) && nd.drops.apple === nd.fruit.n && nd.hp === nd.maxHp); assert.equal(drawn.at(-1)[1], true);
    c = chunk(); const g2 = createPlanting(deps, saved); g2.restore({ ...chunk(), ci: 0 }); g2.restore(c);
    assert.ok(c.nodes.length === 1 && c.nodes[0].id === nd.id && /Young/.test(c.nodes[0].name)); assert.ok(Math.abs(c.drawn[0][3] - drawn[0][0]) < 0.01);
    assert.equal(createPlanting(deps, [null, ['apple'], ['rock', 1, 1, 1, 1, 1, 1, 1]]).count(), 0);
    assert.ok(g2.forget(nd.id) && !g2.forget('ft:0:0:0:0')); assert.equal(g2.export().length, 0);
  });
});

describe('creatures that are prey', () => {
  const beast = (kind, variant = 0) => ({ kind, variant, ax: 0, az: 0, R: 4, sz: 1, sd: 0.3, hp: 70, maxHp: 70 });
  const env = (o) => ({ dt: 1 / 60, px: 0, pz: 0, pv: 4.4, threat: true, bold: true, ground: () => 5, home: [0, 0], rnd: () => 0.99, ...o });
  // someone runs (or walks) straight at it; seconds until they are within 2.6 m, or Infinity
  const chase = (kind, v, sd) => { const f = { ...beast(kind), sd }, a = newPrey(f, 0, 5, 0, sd * 6); let px = 9, pz = 0; for (let t = 0; t < 40; t += 1 / 60) { const d = Math.hypot(a.x - px, a.z - pz); if (d < 2.6) return t; px += (a.x - px) / d * v / 60; pz += (a.z - pz) / d * v / 60; stepPrey(f, a, env({ px, pz, pv: v })); } return Infinity; };
  it('outrun a walk but not a sprint', () => {
    for (const k of Object.keys(PREY)) { assert.ok(PREY[k].run > 4.4 * 1.2 && PREY[k].run < 9.2 * 0.85 && PREY[k].rest < 4.4, k); for (let i = 0; i < 12; i++) { const t = chase(k, 9.2, i / 12); assert.ok(t > 0.5 && t < 14, `${k} caught after ${t}`); } }
    const early = Object.keys(PREY).flatMap((k) => Array.from({ length: 12 }, (_, i) => chase(k, 4.4, i / 12))).filter((t) => t < 2.5).length; assert.ok(early < 6, `${early} walked down at once`);
  });
  it('let someone creep closer than someone who runs, and all shy away in time', () => {
    for (const k of Object.keys(PREY)) {
      const flees = (pv, d) => { const f = beast(k), a = newPrey(f, 0, 5, 0, 0); return stepPrey(f, a, env({ px: d, pv })) === 'fled'; };
      const at = PREY[k].near * 0.6; assert.ok(!flees(0.5, at) && flees(4.4, at) && flees(9.2, at), k); assert.ok(flees(9.2, PREY[k].near * 1.1) && !flees(4.4, PREY[k].near * 1.1), k);
      const f = beast(k), a = newPrey(f, 0, 5, 0, 0); for (let t = 0; t < 3; t += 1 / 60) stepPrey(f, a, env({ px: PREY[k].near * 1.2 })); assert.ok(a.x < -0.2, `${k} edges away`);
    }
  });
  it('run when struck, take the herd along, sometimes hit back a little, and settle again', () => {
    for (const k of Object.keys(PREY)) for (const variant of [0, 1]) {
      const f = beast(k, variant), a = newPrey(f, 0, 5, 0, 0), b = newPrey(f, 3, 5, 0, 0); hurtPrey(f, a, false, () => 0); assert.equal(a.state, 'run'); alarm(f, b); assert.equal(b.state, 'run');
      const c = newPrey(f, 0, 5, 0, 0); hurtPrey(f, c, true, () => 0); assert.equal(c.state, 'turn'); let hits = 0; for (let t = 0; t < 1.2; t += 1 / 60) if (stepPrey(f, c, env({ px: 1.4 })) === 'hit') hits++; assert.equal(hits, 1); assert.equal(c.state, 'run'); assert.ok(preyDamage(f) >= 2 && preyDamage(f) <= 7);
      const g = newPrey(f, 0, 5, 0, 0); hurtPrey(f, g, true, () => 0); for (let t = 0; t < 1.2; t += 1 / 60) assert.notEqual(stepPrey(f, g, env({ px: 1.4, bold: false })), 'hit', 'nor one who cannot be hurt');
      let out = null, t = 0; for (; t < 90 && out !== 'home'; t += 1 / 60) out = stepPrey(f, a, env({ px: 200, pz: 200 })); assert.equal(out, 'home', `${k} still ${a.state} after ${t.toFixed(0)} s`);
      const p = posePrey(f, a, new Float32Array(8)); assert.ok(p.every(Number.isFinite) && p[3] <= -1);
    }
  });
  it('stay on dry ground near home however they are chased', () => {
    for (const k of Object.keys(PREY)) for (let i = 0; i < 6; i++) {
      const f = { ...beast(k), sd: i / 6 }, a = newPrey(f, 0, 5, 0, i), ground = (x, z) => (x > 12 || Math.hypot(x + 8, z) < 2 ? null : 5); let px = -9, pz = i, far = 0;
      for (let t = 0; t < 60; t += 1 / 60) { const d = Math.hypot(a.x - px, a.z - pz) || 1; px += (a.x - px) / d * 6 / 60; pz += (a.z - pz) / d * 6 / 60; stepPrey(f, a, env({ px, pz, pv: 6, ground })); assert.ok(ground(a.x, a.z) !== null && Number.isFinite(a.yaw)); far = Math.max(far, Math.hypot(a.x, a.z)); }
      assert.ok(far < 75, `${k} went ${far.toFixed(0)} m`);
    }
  });
  it('leave bare hands a poor way to hunt, with a sling to be had for what they can gather', () => {
    assert.ok(ITEMS.hands.huntDmg * 5 < 24 && ITEMS.hands.reach < 3); const r = RECIPES.find((q) => q.out === 'sling'); assert.deepEqual(Object.keys(r.cost), ['fiber']); assert.ok(!r.at);
    const arms = Object.values(ITEMS).filter((d) => ['axe', 'pick', 'hammer', 'mace', 'sword1h', 'sword2h', 'torch'].includes(d.wclass)), spears = Object.values(ITEMS).filter((d) => d.wclass === 'spear'); assert.ok(arms.length > 20);
    for (const d of arms) assert.ok(d.reach > ITEMS.hands.reach && d.reach < 4.5 && !d.range, `${d.id}: no spear`);
    for (const d of spears) assert.ok(d.range > 6 && d.range < 11, d.id);
    const first = RECIPES.find((q) => q.out === 'wooden_spear'); assert.ok(!first.at && Object.keys(first.cost).every((k) => ['wood', 'stone', 'fiber'].includes(k)));
    for (const id of spears.filter((d) => !d.unique).map((d) => d.id)) assert.ok([...RECIPES, ...WORKBENCH_RECIPES, ...SANCTUM_RECIPES].some((q) => q.out === id), `${id} can be made`);
    assert.equal(ITEMS.stone.ammoType, ITEMS.sling.ammoType); assert.ok(ITEMS.sling.huntDmg + ITEMS.stone.ammoDmg < ITEMS.crude_bow.huntDmg + ITEMS.flint_arrow.ammoDmg);
    const p = createPlayer(); p.addItem('sling', 1); assert.equal(p.findBestAmmo('stone'), null); p.addItem('stone', 3); assert.equal(p.findBestAmmo('stone').id, 'stone'); assert.equal(p.countAmmoType('stone'), 3); assert.equal(p.findBestAmmo('arrow'), null);
  });
});

describe('the tools of the four peoples', () => {
  const run = (b, secs, all = [b]) => { for (let t = 0; t < secs; t += 0.1) tickFactory(all, 0.1); return b.state.outBuf; };
  const at = (type, inBuf, recipe) => ({ id: type, type, x: 0, y: 0, z: 0, rot: 0, state: { recipe, progress: 0, inBuf, outBuf: {}, items: [] } });

  it('are one to each people in a ring, each built round a part that lies under two of its landmarks', () => {
    for (const [id, t] of Object.entries(TOOLS).filter(([, t]) => t.ring === 1)) {
      assert.equal(PIECE_MAP[id].cost[t.part], 1); assert.equal(partOf(t.civ, t.ring), t.part); assert.ok(BUILD_PAGES.some((p) => p.ids.includes(id))); assert.ok(createPlayer().state.buildHotbars.includes(id));
      const all = allPlaces().filter((p) => p.part === t.part); assert.equal(all.length, 2, id);
      for (const p of all) {
        assert.equal(cardinalAt(p.box.x, p.box.z).dominant, t.civ); assert.equal(p.ring, 1); assert.ok(Math.abs(landH(p.box.x, p.box.z) - p.box.y) < 0.05 && p.box.y > 2, p.id); assert.ok(placeD(p, p.box.x, p.box.y + 0.5, p.box.z) < -0.6, 'clear of the stones');
        assert.equal(chestsNear(p.x, p.z, 60).length, 1);
        const mk = (saved) => { const f = createFlotsam({ landH, saved, clear: () => false, wrecks: chestsNear }); f.update([p.x, p.y, p.z]); return f; };
        const F = mk(), f = F.all.get(p.id); assert.ok(f && !f.open); assert.deepEqual(F.take(f).items[0], [t.part, 1]);
        assert.ok(mk(JSON.parse(JSON.stringify(F.export()))).all.get(p.id).open, 'the save remembers it is empty');
      }
    }
    assert.ok(!Object.values(TOOLS).some((t) => GOOD.some((g) => g[0] === t.part)));
  });

  it('of the second ring are built round a part that lies in the middle of three dungeons', () => {
    for (const [id, t] of Object.entries(TOOLS).filter(([, t]) => t.ring === 2)) {
      assert.equal(PIECE_MAP[id].cost[t.part], 1); assert.equal(partOf(t.civ, 2), t.part); assert.ok(BUILD_PAGES.some((p) => p.ids.includes(id))); assert.ok(createPlayer().state.buildHotbars.includes(id));
      const all = allDungeonChests().filter((c) => c.part === t.part); assert.equal(all.length, 3, id);
      for (const c of all) {
        const card = cardinalAt(c.x, c.z); assert.deepEqual([card.dominant, card.ring], [t.civ, 2], c.id); assert.ok(Math.abs(landH(c.box.x, c.box.z) - c.box.y) < 0.05 && c.box.y > 2, `${c.id} ${c.box.y}`); assert.equal(waterAt(c.box.x, c.box.z), null, c.id);
        const mk = (saved) => { const f = createFlotsam({ landH, saved, clear: () => false, wrecks: chestsNear }); f.update([c.x, c.box.y, c.z]); return f; };
        const F = mk(), f = F.all.get(c.id); assert.ok(f && !f.open, c.id); assert.deepEqual(F.take(f).items[0], [t.part, 1]); assert.ok(mk(JSON.parse(JSON.stringify(F.export()))).all.get(c.id).open);
        assert.equal(partNearest(t.part, c.x, c.z).id, c.id);
      }
    }
  });

  it('of the third ring are built round a part that the master of four dungeons carries', () => {
    for (const [id, t] of Object.entries(TOOLS).filter(([, t]) => t.ring === 3)) {
      assert.equal(PIECE_MAP[id].cost[t.part], 1); assert.equal(partOf(t.civ, 3), t.part); assert.ok(BUILD_PAGES.some((p) => p.ids.includes(id))); assert.ok(createPlayer().state.buildHotbars.includes(id));
      const all = partHolders().filter((c) => c.part === t.part); assert.equal(all.length, 4, id);
      for (const c of all) {
        const site = getDungeonSites().find((s) => c.id === `guard:${s.siteId}`), out = { dungeonWalls: [], dungeonPillars: [], sanctumForges: [[], [], [], []], nodes: [], solitarySpawns: [], addBox() {} };
        buildDungeonInChunk({ X0: c.x - 5, Z0: c.z - 5, X1: c.x + 5, Z1: c.z + 5, ...out });
        assert.equal(site.civ, t.civ); assert.deepEqual(out.solitarySpawns.filter((q) => q.part).map((q) => [q.mobId, q.part]), [[c.guard, t.part]]); assert.ok(MOB_DEFS[c.guard]); assert.equal(partNearest(t.part, c.x, c.z).id, c.id);
      }
    }
  });

  it('a master left behind is there again with its part, and stays dead once killed', () => {
    const [c] = partHolders(), out = { dungeonWalls: [], dungeonPillars: [], sanctumForges: [[], [], [], []], nodes: [], solitarySpawns: [], addBox() {} }; buildDungeonInChunk({ X0: c.x - 5, Z0: c.z - 5, X1: c.x + 5, Z1: c.z + 5, ...out });
    const ai = createCombatAI({ device: { createBuffer: () => ({}) }, queue: { writeBuffer() {} }, BU: {}, player: createPlayer(), playSfx() {}, onDamageFlash() {} }), chunks = new Map([['0,0', { solitarySpawns: out.solitarySpawns, nodes: [] }]]);
    const step = (x) => ai.tick({ dt: 0.05, tNow: 1, px: x, py: 8, pz: c.z, vx: 0, vz: 0, canAggro: false, ciP: 0, cjP: 0, chunks, ckey: (i, j) => `${i},${j}` }), boss = () => ai.dynMobs.filter((m) => m.part);
    step(c.x); assert.equal(boss().length, 1); assert.equal(boss()[0].drops[c.part], 1); assert.ok(boss()[0].name.includes(ITEMS[c.part].name));
    step(c.x + 300); assert.equal(boss().length, 0); step(c.x); assert.equal(boss().length, 1);
    boss()[0].dead = true; step(c.x); step(c.x + 300); step(c.x); assert.equal(boss().length, 0);
  });

  it('each people has a third-ring weapon that can be forged before its master is beaten', () => {
    const late = new Set(['laminate', 'tungsten_plate', 'photonic_lattice', 'void_alloy']);
    for (const civ of ['north', 'south', 'east', 'west']) { const l = SANCTUM_RECIPES.filter((r) => r.civ === civ && r.ring === 3 && r.count === 1 && r.out !== 'uranium_rod'); assert.ok(l.some((r) => !Object.keys(r.cost).some((k) => late.has(k))), civ); assert.ok(l.some((r) => Object.keys(r.cost).some((k) => late.has(k))), civ); }
  });

  it('can all be built without going round in circles', () => {
    const have = new Set(Object.keys(ITEMS).filter((k) => !Object.values(MACHINE_RECIPES).some((l) => l.some((r) => r.out[k])) && !RECIPES.some((r) => r.out === k))), all = new Set(), basic = ['miner', 'smelter', 'assembler'];
    for (let n = 0; n < 40; n++) for (const [m, l] of Object.entries(MACHINE_RECIPES)) {
      const c = PIECE_MAP[m].cost; if (basic.includes(m) || Object.keys(c).every((k) => have.has(k))) { all.add(m); for (const q of l) if (Object.keys(q.in).every((k) => have.has(k))) Object.keys(q.out).forEach((k) => have.add(k)); }
      for (const q of RECIPES) if (Object.keys(q.cost).every((k) => have.has(k))) have.add(q.out);
    }
    for (const id in TOOLS) assert.ok(all.has(id), id);
  });

  it('of the outer rings each need something only another people\'s tool or land gives', () => {
    const from = { iron_fitting: 'north', steel_plate: 'north', tar: 'west', acid: 'west', glass: 'south', board: 'east', plank: 'east', steel_sheet: 'north', prism_panel: 'south', obsidian_slab: 'west' };
    for (const [id, t] of Object.entries(TOOLS).filter(([, t]) => t.ring > 1)) assert.ok(Object.keys(PIECE_MAP[id].cost).some((k) => from[k] && from[k] !== t.civ), id);
  });

  it('of every ring can also be built, and run, from one land alone, the long way round', () => {
    const plain = ['wood', 'stone', 'fiber', 'berries', 'ore_copper', 'mana_shard', 'coal'], own = {
      north: ['ore_iron', 'frostroot', 'ore_tungsten'], south: ['silicon', 'prickly_pear', 'astral_prism', 'optic_chip'],
      west: ['void_salt', 'brimstone_crystal', 'obsidian', 'blood_quartz', 'void_heart', 'ember_pepper'], east: ['resin', 'spirit_dew', 'ironwood_log', 'worldroot_bough', 'astral_prism', 'glowcap'] };
    own.north.push('uranium_rod'); // from the bulkheads of the Capital
    const makes = { north: ['steel_sheet', 'tungsten_plate', 'uranium_rod'], south: ['prism_panel', 'optic_chip', 'photonic_lattice'], west: ['obsidian_slab', 'void_alloy'], east: ['plank', 'laminate'] };
    for (const civ in own) {
      const mine = Object.entries(TOOLS).filter(([, t]) => t.civ === civ), have = new Set([...plain, ...own[civ], ...mine.map(([, t]) => t.part)]), built = new Set(), made = new Set(), ok = (c) => Object.keys(c).every((k) => have.has(k));
      for (let n = 0; n < 30; n++) for (const m of ['miner', 'smelter', 'assembler', 'alembic', ...mine.map(([id]) => id)]) if (costsOf(PIECE_MAP[m]).some(ok)) { built.add(m); for (const r of MACHINE_RECIPES[m]) if (ok(r.in)) for (const k in r.out) { have.add(k); made.add(k); } }
      for (const [id] of mine) assert.ok(built.has(id), `${civ}: ${id}`); for (const k of makes[civ]) assert.ok(made.has(k), `${civ}: ${k}`);
      if (civ === 'south') assert.ok(costsOf(PIECE_MAP.solar).some(ok));
    }
  });

  it('cost far more the long way round, and the lore tells of the trade', () => {
    const stand = ['frost_steel', 'sun_quartz', 'ember_glass', 'cured_timber'], sum = (c) => Object.values(c).reduce((a, b) => a + b, 0);
    for (const [id, t] of Object.entries(TOOLS).filter(([, t]) => t.ring > 1)) { const p = PIECE_MAP[id], [c] = p.alt; assert.equal(c[t.part], 1); assert.ok(sum(c) > 2 * sum(p.cost), id); assert.ok(stand.some((k) => c[k] >= (t.ring === 3 ? 14 : 6)), id); }
    for (const k of stand) { const r = Object.values(MACHINE_RECIPES).flat().filter((q) => q.out[k]); assert.equal(r.length, 1); assert.ok(r[0].time >= 20 && Object.keys(r[0].in).some((i) => i.startsWith('ess_'))); }
    for (const civ of ['north', 'south', 'west', 'east']) for (const ring of [1, 2]) { const got = new Set([0.1, 0.9].map((h) => pickLoreForLocation({ dominant: civ, ring }, h).id)); assert.equal(got.size, 2); }
    assert.equal(new Set(LORE_ENTRIES.map((q) => q.id)).size, LORE_ENTRIES.length); for (const q of LORE_ENTRIES) for (const k in q.drops) assert.ok(ITEMS[k], `${q.id} ${k}`);
    const h = at('trip_hammer', { steel_plate: 2, coal: 4, ess_frost: 1 }, 't_frost'), g = { id: 'g', type: 'fission', x: 3, y: 0, z: 0, state: { items: [] } }; assert.equal(run(h, 22, [h, g]).frost_steel, 1);
  });

  it('never hand back their part as a spare', () => {
    for (const p of BUILD_PIECES) for (const c of costsOf(p)) { const k = spareOf(c, ITEMS); assert.ok(k ? c[k] && ITEMS[k].kind === 'mat' && !k.startsWith('part_') : p.id === 'canoe', p.id); }
    assert.equal(spareOf(PIECE_MAP.rolling_mill.cost, ITEMS), 'steel_plate');
  });

  it('a water saw runs beside fresh water, and nowhere else', () => {
    let wet = null, dry = null;
    for (let i = 0; i < 90000 && !(wet && dry); i++) { const x = 9000 + (i % 300) * 20, z = -3000 + Math.floor(i / 300) * 20; if (landH(x, z) < 4) continue; const b = { ...at('sash_saw', { ironwood_log: 2 }), x, z }; if (atWater(b)) wet ||= b; else dry ||= b; }
    assert.ok(wet && dry); assert.equal(run(wet, 9).plank, 4); assert.equal(run(dry, 9).plank, undefined);
  });

  it('are the only machines that make steel, silicon and glass; the plain ones no longer do', () => {
    for (const m of ['miner', 'smelter', 'assembler']) for (const r of MACHINE_RECIPES[m]) for (const id of Object.keys(r.out)) assert.ok(!['steel_plate', 'silicon', 'optic_chip', 'uranium_rod', 'glass'].includes(id), `${m} makes ${id}`);
    for (const id of ['steel_plate', 'silicon', 'optic_chip', 'uranium_rod', 'glass', 'board', 'iron_fitting', 'charcoal', 'tar', 'acid', 'plank', 'steel_sheet', 'prism_panel', 'obsidian_slab', 'laminate', 'tungsten_plate', 'photonic_lattice', 'void_alloy']) {
      const made = Object.entries(MACHINE_RECIPES).some(([, l]) => l.some((r) => r.out[id])) || SANCTUM_RECIPES.some((r) => r.out === id), used = [...RECIPES, ...WORKBENCH_RECIPES, ...SANCTUM_RECIPES].some((r) => r.cost[id]) || BUILD_PIECES.some((p) => costsOf(p).some((c) => c[id])) || Object.values(MACHINE_RECIPES).some((l) => l.some((r) => r.in[id]));
      assert.ok(made && used, `${id}: made ${made}, used ${used}`);
    }
  });

  it('work without electricity, all but the hammer', () => {
    assert.equal(run(at('shaving_horse', { wood: 3 }), 10).board, 6); assert.equal(run(at('ash_retort', { wood: 4 }, 'r_char'), 9).charcoal, 4);
    const k = at('sand_kiln', { stone: 4, charcoal: 2 }, 'k_glass_ch'); assert.equal(run(k, 9).glass, 6); assert.deepEqual(k.state.inBuf, {});
    const h = at('trip_hammer', { ore_iron: 4, charcoal: 2 }, 't_steel_ch'); assert.equal(run(h, 12).steel_plate, undefined);
    assert.equal(run(h, 12, [h, { id: 'g', type: 'generator', x: 5, y: 0, z: 0, rot: 0 }]).steel_plate, 2);
  });

  it('a machine set to what it no longer makes gives back what was in it', () => {
    const b = at('smelter', { copper_ingot: 3, coal: 2 }, 's_steel'); ensureMachineState(b); assert.deepEqual([b.state.inBuf, b.state.outBuf, b.state.recipe], [{}, { copper_ingot: 3, coal: 2 }, 's_copper']);
  });

  it('boards can be split by hand with a froe in the pack, which is kept', () => {
    const p = createPlayer(); p.addItem('wood', 9); assert.equal(p.craft('r_board'), false); assert.equal(p.countItem('wood'), 9);
    p.addItem('froe', 1); assert.ok(p.craft('r_board', 2)); assert.deepEqual([p.countItem('board'), p.countItem('wood'), p.countItem('froe')], [2, 3, 1]);
    const d = p.exportState(); delete d.tools; d.buildHotbars = d.buildHotbars.map((id) => (id in TOOLS ? null : id)); const q = createPlayer(); q.loadState(d); for (const id in TOOLS) assert.equal(q.state.buildHotbars.filter((x) => x === id).length, 1, id);
  });
});

describe('birds that land', () => {
  it('stand on feet level with the ground, and every one has a pose', () => {
    for (const w of WALKERS) for (const far of [false, true]) {
      const K = BIRDS[w.kind], m = meshBird(w.kind, far, true), b = m.build(), ys = m.p.filter((_, i) => i % 3 === 1), low = hipOf(K)[0] - K.stand[0];
      assert.ok(m.p.every(Number.isFinite) && b.ib.length / 3 < (far ? 1100 : 5500)); assert.ok(Math.abs(Math.min(...ys) - low) < 0.015, `${w.name} ${Math.min(...ys)} ${low}`);
      assert.ok(Math.max(...m.p.filter((_, i) => i % 3 === 0)) < 0.2, 'wings folded');
    }
  });
  it('every region has some, on the beach and inland', () => {
    for (const [x, z] of [[0, 0], [0, -1500], [0, 1500], [1500, 0], [-1500, 0], [1100, 1100]]) { assert.ok(walkersAt(x, z, 1).length >= 2); assert.ok(walkersAt(x, z, 7).length >= 1, `${x},${z}`); }
  });
  it('feed, fly up when you come close, settle again, and can be shot', () => {
    let k = 1; const rnd = () => (k = (k * 16807) % 2147483647) / 2147483647, h = (x) => 5 + 0.02 * x;
    const F = createFlocks({ landH: h, clear: () => true, rnd }), far = [0, 7, -50], run = (secs, eye, t0 = 0) => { for (let t = 0; t < secs; t += 0.05) F.update(0.05, t0 + t, eye, false); };
    assert.equal(F.call('penguin', 0, 0), 0); const n = F.call('dove', 0, 0); assert.ok(n > 3);
    // out = false sends every flock home, so keep this one by hand
    const f = [...F.flocks.values()][0], live = (secs, eye) => { for (let t = 0; t < secs; t += 0.05) F.update(0.05, 1e-3 * t, eye, true); };
    const start = f.birds.map((b) => b.walked); live(20, far);
    assert.ok(f.birds.every((b) => !b.air && Math.abs(b.y - h(b.x)) < 1e-6)); assert.ok(f.birds.filter((b, i) => b.walked > start[i] + 0.2).length > n / 2);
    F.pack(far); assert.ok(F.count >= n && F.count <= MAX_BIRDS && F.data.every(Number.isFinite)); assert.equal(F.draws.reduce((s, d) => s + d[4], 0), F.count);
    const at = [f.x, f.z]; live(0.1, [f.birds[0].x + 3, 7, f.birds[0].z]); assert.ok(f.birds.every((b) => b.air)); live(1.5, far); assert.ok(f.birds.every((b) => b.y > h(b.x) + 0.5));
    live(12, far); assert.ok(f.birds.every((b) => !b.air)); assert.ok(Math.hypot(f.x - at[0], f.z - at[1]) > 20);
    const b = f.birds[0], y = b.y + 0.12, hit = F.onLine([b.x, y, b.z - 1], [b.x, y, b.z + 1], 0.16); assert.ok(hit && hit.flock === f);
    assert.equal(F.onLine([b.x, y + 4, b.z - 1], [b.x, y + 4, b.z + 1], 0.16), null);
    F.take(hit, far); assert.equal(f.birds.length, n - 1); assert.ok(f.birds.every((q) => q.air));
    run(40, far, 100); assert.equal(F.flocks.size, 0);
  });
});

describe('crates washed up on the beach', () => {
  const beach = (x) => 1 + 0.01 * (x % 20); // all of it shore
  const gen = (k) => () => (k = (k * 16807) % 2147483647) / 2147483647;

  it('are whole, opened or broken, outward-facing and standing on the ground', () => {
    for (const k of [0, 1, 2]) {
      const m = meshCrate(k), b = m.build(), ys = m.p.filter((_, i) => i % 3 === 1);
      assert.ok(m.p.every(Number.isFinite) && b.ib.length / 3 < 600); assert.ok(Math.min(...ys) > -0.08 && Math.min(...ys) < 0.05 && Math.max(...ys) < 0.7, `${k} ${Math.min(...ys)}`);
      let vol = 0; // signed volume: positive when faces look outward
      for (let i = 0; i < m.i.length; i += 3) { const [a, c, d] = [0, 1, 2].map((j) => m.p.slice(m.i[i + j] * 3, m.i[i + j] * 3 + 3)); vol += a[0] * (c[1] * d[2] - c[2] * d[1]) + a[1] * (c[2] * d[0] - c[0] * d[2]) + a[2] * (c[0] * d[1] - c[1] * d[0]); }
      assert.ok(vol > 0, `${k} inside out`);
    }
  });

  it('hold real items: mostly junk or nothing, rarely something useful or a piece of a map', () => {
    for (const id of [...JUNK, ...GOOD.map((g) => g[0])]) assert.ok(ITEMS[id], id);
    for (const id of JUNK) { assert.equal(ITEMS[id].kind, 'junk'); assert.ok(!RECIPES.some((r) => r.cost[id])); }
    const rnd = gen(7);
    for (const whole of [true, false]) {
      let map = 0, good = 0; const N = 6000;
      for (let i = 0; i < N; i++) { const u = unpack(whole, rnd); map += +u.map; good += +u.items.some(([id]) => !JUNK.includes(id)); assert.ok(u.items.every(([, n]) => n >= 1)); }
      const c = CHANCES[whole ? 'whole' : 'broken']; assert.ok(Math.abs(map / N - c.map) < 0.02 && Math.abs(good / N - c.good) < 0.02); assert.ok((map + good) / N < 0.3);
    }
  });

  it('lie on the shore only, stay searched, and are followed by others later', () => {
    const eye = [0, 3, 0], F = createFlotsam({ landH: beach, clear: () => true }); F.update(eye);
    const n = F.all.size; assert.ok(n > 3 && n <= MAX_FLOTSAM); F.pack(); assert.equal(F.count, n); assert.ok(F.data.every(Number.isFinite));
    const dry = createFlotsam({ landH: () => 8, clear: () => true }); dry.update(eye); assert.equal(dry.all.size, 0);
    const f = [...F.all.values()].find((q) => q.whole), ray = [[f.x, f.y + 3, f.z], [0, -1, 0], 4.5]; assert.equal(F.onRay(...ray).f, f);
    assert.ok(F.depth(f.x, f.y + 0.3, f.z) > 0 && F.depth(f.x, f.y + 1.2, f.z) < 0);
    const found = F.take(f); assert.equal(F.onRay(...ray), null);
    const G = createFlotsam({ landH: beach, clear: () => true, saved: JSON.parse(JSON.stringify(F.export())) }); G.update(eye);
    assert.ok(G.all.get(f.key).open); assert.deepEqual(G.take(G.all.get(f.key)), found);
    G.tick(TIDE); G.update([9000, 3, 0]); G.update(eye); assert.ok(G.all.size && [...G.all.values()].every((q) => !q.open)); assert.equal(G.export().got.length, 0);
    let ready = false; const L = createFlotsam({ landH: beach, clear: () => (ready ? true : null) }); L.update(eye); assert.equal(L.all.size, 0); ready = true; L.update(eye); assert.equal(L.all.size, n);
  });

  it('a piece of a map shows unknown land some way off, and nothing once all is known', () => {
    for (let s = 1; s < 12; s++) {
      const known = (i, j) => Math.hypot(i, j) < 8, p = mapPiece({ x: 0, z: 0, landH: () => 5, known, cell: 24, rnd: gen(s * 991) });
      assert.ok(p.cells.length > 60 && p.cells.length < 260, `${p.cells.length}`); assert.ok(Math.hypot(p.x, p.z) > 250 && Math.hypot(p.x, p.z) < 1010);
      assert.ok(p.cells.filter((c) => !known(...c.split(',').map(Number))).length > p.cells.length * 0.7);
    }
    assert.equal(mapPiece({ x: 0, z: 0, landH: () => 5, known: () => true, cell: 24, rnd: gen(3) }), null);
    assert.equal(wayTo(0, -5), 'north'); assert.equal(wayTo(5, 0), 'east'); assert.equal(wayTo(-5, 5), 'south-west');
  });
});

describe('carpentry and wrecks', () => {
  it('keeps the stays of every boat out of its sails, furled or full', () => {
    for (const type of ['raft', 'outrigger', 'longship', 'clipper', 'foilship']) {
      const m = meshBuilding(type), V = (i) => m.p.slice(i * 3, i * 3 + 3), cloth = (i) => m.aux[i] < -0.335 && m.aux[i] > -0.5, swings = (i) => m.aux[i] < -0.2 && m.aux[i] >= -0.335, sails = [];
      for (let i = 0; i < m.aux.length; i++) if (cloth(i)) { const v = Array.from({ length: 81 }, (_, k) => V(i + k)), xs = v.map((p) => p[0]); sails.push([Math.min(...xs), Math.max(...xs), v[0][2], m.aux[i] < -0.4]); i += 80; }
      assert.equal(sails.length > 0, ['raft', 'longship', 'clipper'].includes(type), `square: ${type}`); assert.equal(m.aux.some((v, i) => swings(i)), ['outrigger', 'clipper', 'foilship'].includes(type), `along the hull: ${type}`);
      for (let t = 0; t < m.i.length; t++) {
        const a = V(m.i[t]), b = V(m.i[t % 3 === 2 ? t - 2 : t + 1]); if (cloth(m.i[t]) || swings(m.i[t]) || Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) < 1) continue; // long parts: knots may touch
        for (const [x0, x1, z0, tall] of sails) for (const open of [0.08, 0.33, 0.67, 1]) for (const gust of [0.11, 0.25]) {
          const top = tall ? 6.5 : 3.9, h = tall ? 3.4 : 1.75; let was = 0; // the sail as the shader draws it (vsSolid in wgsl.js)
          for (let k = 0; k <= 60; k++) {
            const [x, y, z] = a.map((v, q) => v + (b[q] - v) * k / 60), d = (top - y) / open; if (x < x0 || x > x1 || d < 0 || d > h) { was = 0; continue; }
            const side = Math.sign(z - z0 + Math.sin(d / h * Math.PI) * open * (tall ? 1.8 : 1) * gust); assert.ok(!was || side === was, `${type}: through the sail at ${[x, y, z].map((v) => v.toFixed(2))}`); was = side;
          }
        }
      }
    }
  });
  const span = (m, a) => { const v = m.p.filter((_, i) => i % 3 === a); return [Math.min(...v), Math.max(...v)]; };
  it('builds every wooden piece facing outward, within the room it is given, of known parts', () => {
    for (const t of ['log_wall', 'log_doorway', 'log_door', 'log_floor', 'log_foundation', 'log_pillar', 'log_ramp', 'log_roof', 'raft', 'crude_bed', 'bed', 'workbench']) {
      assert.ok(isCarpentry(t)); const m = meshCarpentry(t); assert.ok(m.p.every(Number.isFinite) && m.i.length / 3 < 3000, `${t} ${m.i.length / 3}`);
      let vol = 0; for (let i = 0; i < m.i.length; i += 3) { const [a, c, d] = [0, 1, 2].map((j) => m.p.slice(m.i[i + j] * 3, m.i[i + j] * 3 + 3)); vol += a[0] * (c[1] * d[2] - c[2] * d[1]) + a[1] * (c[2] * d[0] - c[0] * d[2]) + a[2] * (c[0] * d[1] - c[1] * d[0]); }
      assert.ok(vol > 0, `${t} inside out`);
      if (t.startsWith('log_')) { assert.ok(span(m, 0)[1] < 1.6 && span(m, 0)[0] > -1.6 && span(m, 1)[1] < 3.1, t); }
      for (const a of new Set(m.aux)) { const k = Math.round(-a * 127) - 65; assert.ok(a === 0.5 || (k >= 0 && k < 32), `${t} part ${a}`); }
    }
  });
  it('wrecks lie in the shallows, hold you up on deck, and can be entered at the breach', () => {
    const all = wrecksNear(0, 0, 2500); assert.ok(all.length > 5); assert.deepEqual(wrecksNear(all[0].x, all[0].z, 5), [all[0]]);
    for (const w of all) {
      assert.ok(w.bed < -2 && w.bed > -4.5); const [x, y, z] = toHull(w, ...fromHull(w, 3, -2, 1)); assert.ok(Math.abs(x - 3) + Math.abs(y + 2) + Math.abs(z - 1) < 1e-6);
      assert.ok(wreckD(w, ...fromHull(w, 2, hullSheer(2) - 0.14, 1)) > 0 && wreckD(w, ...fromHull(w, 2, hullSheer(2) + 1, 1)) < 0); // the deck, and the air over it
      const at = (ph) => [hullSheer(-2) - (hullDepth(-2) + hullSheer(-2)) * Math.cos(ph) ** 0.66, hullBeam(-2) * Math.sin(Math.abs(ph)) ** 0.8 * Math.sign(ph)];
      assert.ok(wreckD(w, ...fromHull(w, -2, ...at(-1.2))) > 0 && wreckD(w, ...fromHull(w, -2, ...at(0.9))) < 0); // planks, and the hole on the other side
      assert.ok(wreckD(w, w.box.x, w.box.y + 0.5, w.box.z) < 0);
    }
    const w = all[0], F = createFlotsam({ landH: () => -3, clear: () => true, wrecks: wrecksNear }); F.update([w.x, 0, w.z]); const f = F.all.get(w.id); assert.ok(f.box && !f.open);
    const got = F.take(f); assert.ok(got.map && got.items.length === 2 && got.items.every(([id, n]) => ITEMS[id] && n >= 1)); F.tick(TIDE * 3); assert.deepEqual(F.export().got, [w.id]);
  });
});

describe('masonry and machines', () => {
  const PLAIN = ['foundation', 'floor', 'wall', 'doorway', 'door', 'ramp', 'roof', 'pillar'];
  const reach = (m, type) => { let far = 0; const b = { type, x: 0, y: 0, z: 0, rot: 0 }; for (let i = 0; i < m.p.length; i += 3) far = Math.max(far, -buildingPieceD(b, m.p[i], m.p[i + 1], m.p[i + 2])); return far; };
  it('shapes every piece in every material to the room it fills', () => {
    for (const k of BUILD_MATERIALS) for (const t of PLAIN) {
      const id = (k.id === 'wood' ? 'log' : k.id) + '_' + t, m = meshBuilding(id); assert.ok(k.id === 'wood' ? isCarpentry(id) : isMasonry(id), id);
      assert.ok(m.p.length > 300 && m.p.every(Number.isFinite) && m.i.length / 3 < 3500, id); assert.ok(reach(m, t) < 0.45, `${id} ${reach(m, t)}`);
    }
  });
  it('gives every other piece a shape, with mouths where the belts go and a mast where the wires meet', () => {
    for (const p of BUILD_PIECES) { const m = meshBuilding(p.id); assert.ok(m.i.length > 300 && m.p.every(Number.isFinite), p.id); }
    for (const [t, ports] of Object.entries(MACHINE_PORTS)) { const m = meshMachine(t); for (const q of ports) { let n = 0; for (let i = 0; i < m.p.length; i += 3) if (Math.hypot(m.p[i] - q.lx, m.p[i + 1] - q.ly, m.p[i + 2] - q.lz) < 0.3 && m.aux[i / 3] === (q.kind === 'in' ? -0.9 : 0.85)) n++; assert.ok(n > 20, `${t} ${q.label}`); } }
    for (const t of Object.keys(POWER_MAST_Y)) { assert.ok(isMachine(t)); const m = meshMachine(t), [x, y, z] = mastOf({ type: t, x: 0, y: 0, z: 0, rot: 0 }); let d = 9; for (let i = 0; i < m.p.length; i += 3) d = Math.min(d, Math.hypot(m.p[i] - x, m.p[i + 1] - y, m.p[i + 2] - z)); assert.ok(d < 0.35, `${t} mast ${d}`); }
  });
  it('builds dungeon walls as wide as they block, and all the ruins and forges', () => {
    for (const k of ['steel', 'solaris', 'obsidian', 'heartwood']) { const x = meshDungeon(k, 'wall').p.filter((_, i) => i % 3 === 0); assert.ok(Math.max(...x) > 1.97 && Math.min(...x) < -1.97, k); assert.ok(meshDungeon(k, 'pillar').i.length); }
    for (let k = 0; k < 5; k++) assert.ok(meshRuin(k).p.every(Number.isFinite)); for (let k = 0; k < 4; k++) assert.ok(meshSanctumForge(k).p.every(Number.isFinite));
  });
});

describe('sea caves and dry dungeons', () => {
  it('sets every dungeon on dry land, well apart from its neighbours', () => {
    const S = getDungeonSites(); assert.equal(S.length, 72); assert.equal(new Set(S.map((q) => q.siteId)).size, 72); for (const c of ['west', 'east', 'north', 'south']) for (let r = 1; r < 4; r++) assert.equal(S.filter((q) => q.civ === c && q.ring === r).length, 2 + r * 2);
    for (const s of S) { assert.ok(landH(s.x, s.z) > 3.4, `${s.siteId} at ${landH(s.x, s.z)}`); for (const o of S) assert.ok(o === s || Math.hypot(o.x - s.x, o.z - s.z) > 60); }
  });
  it('gives each coast a harbour a boat can reach, and each people landmarks', () => {
    const all = allPlaces(), H = all.filter((p) => p.type === 'harbor'), M = all.filter((p) => p.type === 'landmark');
    for (let r = 1; r < 4; r++) for (let k = 0; k < 5; k++) for (const L of [H, M]) assert.ok(L.some((p) => p.ring === r && p.kind === k), `ring ${r} kind ${k}`);
    assert.equal(new Set(H.map((p) => p.name)).size, H.length); assert.equal(new Set(all.map((p) => p.id)).size, all.length);
    for (const p of H) {
      assert.equal(placeById(p.id), p); assert.equal(ringOf(Math.hypot(p.x, p.z)), p.ring, p.id);
      const [ax, ay, az] = ashore(p); assert.ok(placeD(p, ax, ay - 0.2, az) > 0 && placeD(p, ax, ay + 0.3, az) < 0 && placeD(p, ax, ay + 1.7, az) < -0.3, `${p.id} deck`);
      for (const b of Object.values(BOATS)) { const [x, z, rot] = berth(p, b.len, b.wid); for (const e of [-1, -0.5, 0, 0.5, 1]) { const u = x + Math.sin(rot) * e * b.len, v = z + Math.cos(rot) * e * b.len; assert.ok(landH(u, v) < -1, `${p.id} berth ${landH(u, v)}`); assert.ok(placeD(p, u, 0.3, v, true) < 0, `${p.id} in the pier`); } }
      let prev = ay; for (let z = -9; z < 7; z += 0.25) { const [x, w] = fromPlace(p, 0, z); let y = prev + 0.6; while (y > -1 && placeD(p, x, y, w) < 0 && landH(x, w) < y) y -= 0.02; assert.ok(Math.abs(y - prev) < 0.6, `${p.id} step at ${z}`); prev = y; }
      assert.ok(Math.abs(prev - landH(...fromPlace(p, 0, 7))) < 1.2, `${p.id} joins the land`);
    }
    for (const p of M) { assert.ok(p.y > 4 && Math.abs(landH(p.x, p.z) - p.y) < 1, p.id); assert.ok(onPlace(p.x + 3, p.z) && !onPlace(p.x + 60, p.z)); }
    for (const p of all) assert.ok(placesNear(p.x + 1500, p.z - 900, 1800).includes(p), `${p.id} seen from the sea`);
    for (const k of ['harbor:N9a', 'x', 'landmark:QQ1a']) assert.equal(placeById(k), null);
  });
  it('builds sound meshes for harbours and landmarks', () => {
    PLACE_MESHES.forEach((f, i) => { const m = f(); assert.ok(m.i.length > 90 && m.i.length < 60000, `mesh ${i}`); assert.ok(m.p.every(Number.isFinite) && m.aux.every(Number.isFinite), `mesh ${i}`); });
  });
  it('cuts caves that open on the sea, keep a roof over them, and lead to a strongbox on a dry ledge', () => {
    const all = cavesNear(0, 0, 2500); assert.ok(all.length > 8); assert.ok(all.some((c) => c.dive) && all.some((c) => !c.dive));
    for (const c of all) {
      const [x, y, z] = c.path[0]; assert.ok(landH(x, z) < -2 && caveD(c, x, y, z) > 2, c.id); assert.ok(Math.hypot(...c.mouth) >= 130);
      for (const [px, py, pz, r] of c.path.slice(3)) for (let k = 0; k < 8; k++) assert.ok(landH(px + r * Math.cos(k * 0.785), pz + r * Math.sin(k * 0.785)) > py + r * 0.72 + 1.2, `${c.id} roof`);
      assert.ok(c.box.y > 0.15 && c.box.y < 1 && caveD(c, c.box.x, c.box.y + 0.5, c.box.z) > 0 && caveD(c, c.box.x, c.box.y - 0.3, c.box.z) < 0, c.id);
      for (let k = 0; k < c.path.length - 1; k++) for (let t = 0; t <= 1; t += 0.1) assert.ok(caveD(c, ...[0, 1, 2].map((i) => c.path[k][i] * (1 - t) + c.path[k + 1][i] * t)) > 2, `${c.id} blocked`);
    }
    for (const c of all) for (const g of c.gems) assert.ok(caveD(c, g.x, g.y + 0.3, g.z) > 0 && caveD(c, g.x, g.y - 0.1, g.z) < 0, `${c.id} crystal off the floor`);
    for (const c of all) { const [x, y, z] = c.path[3]; assert.ok(inCave(x, y, z) && !inCave(x, landH(x, z) + 1.7, z), c.id); }
    const c = all[0], cuts = caveCuts(Math.floor(c.x / CHK), Math.floor(c.z / CHK), 3); assert.ok(cuts.length >= 8 && cuts.length % 8 === 0);
  });
});

describe('creatures', () => {
  it('give every beast and creeping thing its own body, standing on the ground, with a skeleton the shader can read', async () => {
    const { CREATURES, NESTS, KINDS, meshCreature, bonesOf, creatureBones } = await import('../src/world/creatures.js');
    const { MOB_DEFS } = await import('../src/game/encounters.js'), { DYN_MOB_KEYS } = await import('../src/game/combatAI.js');
    for (const d of Object.values(MOB_DEFS)) assert.ok(DYN_MOB_KEYS.includes(d.mesh), d.mesh);
    const { MACHINES } = await import('../src/world/creatures.js'); for (const d of Object.values(MOB_DEFS)) if (['construct', 'drone'].includes(d.fam) && KINDS.indexOf(d.mesh) >= 20) assert.ok(MACHINES.includes(d.mesh), `${d.mesh} is painted as a beast`); assert.ok(MACHINES.every((k) => KINDS.includes(k)));
    const { SPAWNER_DEFS } = await import('../src/game/encounters.js'); assert.equal(NESTS.length, SPAWNER_DEFS.length);
    for (const k of KINDS) {
      const m = meshCreature(k), B = bonesOf(k); let lo = 9;
      for (let i = 1; i < m.p.length; i += 3) lo = Math.min(lo, m.p[i]);
      if (CREATURES.includes(k) && !['wasp', 'cinder', 'shaman', 'skimmer', 'aegis', 'node', 'sentinel', 'archon', 'corona', 'lantern', 'veil', 'heliarch', 'wraith'].includes(k)) assert.ok(lo > -0.03 && lo < 0.02, `${k} feet at ${lo}`); assert.ok(B.length < 255, k);
      B.forEach((b, i) => { assert.ok(b.parent < i, `${k} bone ${i}`); assert.ok(Math.abs(Math.hypot(...b.axis) - 1) < 1e-6); });
      for (const a of m.aux) { const id = Math.round(a * 127) + 127; assert.ok(id >= 0 && id < B.length, `${k} bone ${id}`); }
    }
    assert.equal(creatureBones().n, KINDS.reduce((t, k) => t + bonesOf(k).length, 0));
  });
});

describe('the enemies of each ring', () => {
  const SUBS = ['coast', 'plains', 'forest', 'mountains'];
  const met = (dominant, ring, marginName = '') => { const nest = new Set(), roam = new Set(); for (const sub of SUBS) for (let r = 0; r < 1; r += 0.004) { const card = { dominant, ring, marginName }, k = pickSpawnerKind(card, sub, r); if (k >= 0) nestlings(SPAWNER_DEFS[k], ring).forEach((id) => nest.add(id)); roam.add(pickSolitaryMob(card, sub, r)); } return { nest, roam }; };
  it('send new ones out of their nests in the second ring and in the third, and keep the old', () => {
    const fresh = { north: [['arc_welder', 'mortar_crab'], ['fission_husk']], south: [['glass_mantis'], ['corona_drone']], west: [['hex_lantern'], ['void_reaver']], east: [['bramble_lynx'], ['choir_bloom']] };
    for (const [civ, [two, three]] of Object.entries(fresh)) {
      const [a, b, c] = [1, 2, 3].map((r) => met(civ, r).nest);
      for (const id of two) assert.ok(MOB_DEFS[id] && !a.has(id) && b.has(id) && c.has(id), id); for (const id of three) assert.ok(MOB_DEFS[id] && !a.has(id) && !b.has(id) && c.has(id), id);
    }
    for (const d of SPAWNER_DEFS) for (const r of [1, 2, 3]) { const l = nestlings(d, r); assert.equal(l.at(-1), d.subtypes.at(-1), 'the same one leads'); assert.ok(d.subtypes.every((id) => l.includes(id)) && l.every((id) => MOB_DEFS[id])); if (r === 1) assert.deepEqual(l, d.subtypes); }
  });
  it('strike and shoot with a harm of their own, and the menders mend', () => {
    const kinds = { arc_welder: 'electric', mortar_crab: 'ballistic', fission_husk: 'fire', glass_mantis: 'slash', corona_drone: 'holy', hex_lantern: 'arcane', void_reaver: 'dark', bramble_lynx: 'bleed', choir_bloom: 'poison' };
    // level for as far as any of them backs away, or the hill is hit in place of you
    let x = 0, z = 0, best = 99; for (let i = 0; i < 14400; i++) { const u = (i % 120) * 16 - 960, v = Math.floor(i / 120) * 16 - 960, h = landH(u, v); if (h < 3) continue; let off = 0; for (let k = 0; k < 24 && off < best; k++) { const y = landH(u + Math.cos(k) * (k % 3 + 1) * 8, v + Math.sin(k) * (k % 3 + 1) * 8); off = Math.max(off, y < 1.5 ? 99 : Math.abs(y - h)); } if (off < best) { best = off; x = u; z = v; } } assert.ok(best < 4, String(best));
    for (const [id, type] of Object.entries(kinds)) {
      const got = [], player = { ...createPlayer(), takeDamage: (n, what, t) => { got.push(t); return n; } }, ai = createCombatAI({ device: { createBuffer: () => ({}) }, queue: { writeBuffer() {} }, BU: {}, player, playSfx() {}, onDamageFlash() {} });
      const m = ai.spawnDynMob(id, x + 5, z, 2, null, 0); m.aggro = true;
      for (let t = 0; t < 20 && !got.length; t += 1 / 30) ai.tick({ dt: 1 / 30, tNow: t, px: x, py: landH(x, z) + 1.7, pz: z, vx: 0, vz: 0, canAggro: true, ciP: 0, cjP: 0, chunks: new Map(), ckey: (i, j) => `${i},${j}` });
      assert.equal(got[0], type, id);
      if (m.role === 'healer') { const [own, other] = id === 'arc_welder' ? ['scrap_jack', 'rootling'] : ['rootling', 'scrap_jack'], f = ai.spawnDynMob(own, x + 6, z, 2, null, 0), o = ai.spawnDynMob(other, x + 6, z + 1, 2, null, 0); f.hp = 20; o.hp = 10; m.atkT = 0; ai.tick({ dt: 1 / 30, tNow: 30, px: x, py: landH(x, z) + 1.7, pz: z, vx: 0, vz: 0, canAggro: true, ciP: 0, cjP: 0, chunks: new Map(), ckey: (i, j) => `${i},${j}` }); assert.ok(f.hp > 20, id); assert.equal(o.hp, 10, id); }
    }
  });
  it('still roam the third ring beside its masters', () => {
    const at = (civ) => met(civ, 3).roam;
    for (const [civ, ids] of Object.entries({ north: ['fission_colossus', 'ash_wyvern', 'siege_walker', 'crag_griffin'], south: ['solaris_archon', 'dread_scorpion', 'prism_sentinel'], west: ['abyssal_gatekeeper', 'broodmother', 'gloom_moth', 'obsidian_golem'], east: ['planar_elder', 'giant_basilisk', 'briar_warden'] })) for (const id of [...ids, 'elder_dragon', 'ash_wyvern']) assert.ok(at(civ).has(id), `${civ} ${id}`);
    for (const civ of ['north', 'south', 'west', 'east']) for (const ring of [1, 2, 3]) assert.ok(!met(civ, ring).roam.has(undefined) && !met(civ, ring).roam.has(null));
  });
});

describe('damage types', () => {
  const kinds = [...Object.keys(FAUNA), ...Object.keys(MOB_DEFS), ...SPAWNER_DEFS.map((d) => d.id)];
  it('uses only types there are, everywhere one is named', () => {
    const known = (t, where) => assert.ok(DMG_TYPE_META[t], `${where}: ${t}`);
    for (const [k, f] of Object.entries(FAMILIES)) for (const t in f) known(t, k);
    for (const [k, d] of [...Object.entries(FAUNA), ...Object.entries(MOB_DEFS), ...SPAWNER_DEFS.map((n) => [n.id, n])]) {
      assert.ok(FAMILIES[d.fam], `${k}: family ${d.fam}`);
      for (const t in d.res) known(t, k);
      if (d.weakTo) { known(d.weakTo, k); assert.equal(dmgMult(k, d.weakTo), WEAK_TO, k); }
      if (!SPAWNER_DEFS.includes(d)) known(d.atk, k);
      if (d.bolt) known(d.bolt, k);
    }
    for (const it of Object.values(ITEMS)) { if (it.dmgType) known(it.dmgType, it.id); for (const t in it.buff?.resist) known(t, it.id); }
    for (const a of AUG_LIST) for (const t in a.fx.resist) known(t, a.id);
  });
  it('has for every type something that deals it, something that fears it, something that resists it, and gear or food against it', () => {
    const gear = new Set([...AUG_LIST.flatMap((a) => Object.keys(a.fx.resist || {})), ...Object.values(ITEMS).flatMap((i) => Object.keys(i.buff?.resist || {}))]);
    const foes = new Set([...Object.values(MOB_DEFS), ...Object.values(FAUNA)].flatMap((d) => [d.atk, d.bolt]));
    for (const t of DMG_TYPES) {
      assert.ok(Object.values(ITEMS).some((i) => i.dmgType === t), `no weapon: ${t}`);
      assert.ok(kinds.some((k) => profileOf(k).weak.includes(t)), `none weak: ${t}`);
      assert.ok(kinds.some((k) => [...profileOf(k).resist, ...profileOf(k).immune].includes(t)), `none resists: ${t}`);
      assert.ok(gear.has(t), `no protection: ${t}`);
      assert.ok(foes.has(t), `no foe deals it: ${t}`);
    }
  });
  it('leaves no creature proof against everything, or against all that is physical', () => {
    for (const k of kinds) {
      assert.ok(profileOf(k).weak.length, k);
      assert.ok(['slash', 'blunt', 'pierce'].some((t) => dmgMult(k, t) >= 1), k);
    }
  });
  it('works out a hit', () => {
    assert.deepEqual(resolveHit('wolf', 100, 'slash'), { mult: 1.4, dmg: 140 });
    assert.equal(resolveHit('scrap_jack', 100, 'electric').dmg, 150);
    assert.deepEqual(resolveHit('scrap_jack', 100, 'poison'), { mult: 0, dmg: 0 });
    assert.equal(resolveHit('shoreCrab', 1, 'slash').dmg, 1, 'never less than 1 but to the immune');
    assert.equal(resolveHit('', 42, 'fire').dmg, 42, 'trees and rock');
    assert.match(hitText(resolveHit('scrap_jack', 100, 'bleed'), 'bleed'), /IMMUNE/);
    assert.match(hitText(resolveHit('wolf', 100, 'slash'), 'slash'), /WEAK! 140 Slash/);
    assert.match(hitText(resolveHit('wolf', 100, 'blunt'), 'blunt'), /RESIST 75 Blunt/);
    assert.equal(hitText(resolveHit('wolf', 100, 'dark'), 'dark'), '');
    assert.match(profileText('scrap_jack'), /Weak: .*Electric.*Immune: Poison \/ Bleed/);
  });
  it('protects the player by type, on top of the flat reduction, and never wholly', () => {
    assert.equal(damageTaken(100, 'fire', { dmgReduce: 0.2, resist: { fire: 0.5 } }), 40);
    assert.equal(damageTaken(100, '', { dmgReduce: 0.2, resist: { fire: 0.5 } }), 80);
    assert.equal(addResist({ fire: 0.7 }, { fire: 0.7 }).fire, MAX_RESIST);
    const b = computeAugmentBonuses({ body: 'arm_plate_cuirass', offhand: 'oh_iron_kite', rings: [] });
    assert.ok(Math.abs(b.resist.pierce - 0.3) < 1e-9); assert.equal(b.resist.fire, undefined);
    assert.equal(computeAugmentBonuses({ offhand: 'oh_iron_kite' }, { twoHanded: true }).resist.pierce, undefined, 'no shield behind a two-handed weapon');
    const p = createPlayer(); p.state.health = 50; p.state.fed = 0; p.addItem('meal_ember', 1); p.tick(0.1, {}); p.state.health = 100;
    let said = 0; p.takeDamage(20, (n) => { said = n; return ''; }, 'ice'); assert.equal(Math.round(p.state.health), 86); assert.equal(said, 14, 'says what was really lost');
    p.state.health = 100; p.takeDamage(20, '', 'fire'); assert.equal(Math.round(p.state.health), 80);
  });
  it('loads the arrow that does the most to the creature aimed at', () => {
    const p = createPlayer(); p.addItem('brimstone_arrow', 5); p.addItem('frost_arrow', 5);
    const at = (kind) => p.findBestAmmo('arrow', (a) => (46 + a.ammoDmg) * dmgMult(kind, a.dmgType)).id;
    assert.equal(p.findBestAmmo('arrow').id, 'brimstone_arrow'); assert.equal(at('rootling'), 'brimstone_arrow'); assert.equal(at('cinder_imp'), 'frost_arrow');
  });
  it('has enemies strike and shoot with their own types', () => {
    const hits = [], player = createPlayer(); player.takeDamage = (n, why, type) => { hits.push([n, type, why(n)]); };
    const ai = createCombatAI({ device: { createBuffer: () => ({}) }, queue: { writeBuffer() {} }, BU: {}, player, playSfx() {}, onDamageFlash() {} });
    let spot = null; for (let x = 0; x < 4000 && !spot; x += 40) if (landH(x, 0) > 2 && landH(x + 6, 0) > 2) spot = [x, 0];
    const [x, z] = spot, run = (id) => {
      hits.length = 0; ai.dynMobs.length = 0; ai.enemyBolts.length = 0; const m = ai.spawnDynMob(id, x + 1.5, z, 1, null, 0);
      for (let i = 0; i < 400 && !hits.length; i++) ai.tick({ dt: 0.03, tNow: i * 0.03, px: x, py: m.y + 1, pz: z, vx: 0, vz: 0, canAggro: true, ciP: 0, cjP: 0, chunks: new Map(), ckey: (a, b) => `${a},${b}` });
      assert.ok(hits.length, id); return hits[0];
    };
    assert.equal(run('acid_beetle')[1], 'acid'); assert.equal(run('acid_beetle')[0], MOB_DEFS.acid_beetle.dmg);
    assert.equal(run('scout_skimmer')[1], 'electric'); assert.match(run('rivet_hound')[2], /Rivet-Hound struck you! \(-16 HP/);
  });
});

describe('status effects', () => {
  const foe = (kind) => ({ kind, type: 'dynMob', hp: 1000, maxHp: 1000 });
  const run = (who, secs, dt = 0.05) => { let n = 0; for (let t = 0; t < secs; t += dt) n += tickStatus(who, dt); return n; };
  it('come one from each elemental and affliction type, and each can be cured', () => {
    assert.deepEqual(STATUS_IDS.map((id) => STATUS[id].type).sort(), DMG_TYPES.filter((t) => ['elemental', 'affliction'].includes(DMG_TYPE_META[t].group)).sort());
    for (const it of Object.values(ITEMS)) for (const c of it.cures || []) assert.ok(STATUS[c], `${it.id}: ${c}`);
    for (const id of STATUS_IDS) assert.ok(Object.values(ITEMS).some((i) => i.cures?.includes(id)), id);
  });
  it('do their share of the damage over their time, however long the frames, and then end', () => {
    for (const [id, s] of Object.entries(STATUS)) for (const dt of [0.016, 0.3]) {
      const w = {}; assert.equal(inflict(w, s.type, 100), id); assert.equal(inflict(w, s.type, 0), '');
      const did = run(w, s.dur + (s.rest || 0) + 0.7, dt); assert.ok(Math.abs(did - 100 * (s.dot || 0)) < 1e-6, `${id}: ${did}`); assert.deepEqual(w.fx, {}, id);
    }
    const w = {}; inflict(w, 'poison', 100); let d = run(w, 4); assert.equal(inflict(w, 'poison', 100), '', 'already poisoned'); d += run(w, 9);
    assert.ok(Math.abs(d - 100) < 1e-6, 'a further dose adds to what is left');
  });
  it('slow, stun for a moment but not again at once, and lay open', () => {
    const w = {}; inflict(w, 'ice', 5); assert.equal(paceOf(w), STATUS.chill.pace); inflict(w, 'electric', 5); assert.equal(paceOf(w), STATUS.shock.pace);
    run(w, 1); assert.equal(paceOf(w), STATUS.chill.pace); assert.equal(inflict(w, 'electric', 5), ''); run(w, 6); assert.equal(paceOf(w), 1); assert.equal(inflict(w, 'electric', 5), 'shock');
    const m = foe('scrap_jack'); assert.equal(strike(m, 100, 'acid').dmg, 140); assert.equal(strike(m, 100, 'acid').dmg, 168); assert.equal(vulnOf({}), 1);
  });
  it('spare the immune, and nests', () => {
    const m = foe('scrap_jack'); assert.equal(strike(m, 100, 'poison').note, ''); assert.deepEqual(afflicted(m), []);
    const n = { kind: 'brood_hive', type: 'spawner' }; assert.ok(strike(n, 100, 'fire').dmg > 0); assert.deepEqual(afflicted(n), []);
    assert.match(strike(foe('wolf'), 100, 'fire').note, /Burning/);
  });
  it('have fire thaw, and cold put out a fire', () => {
    const w = {}; inflict(w, 'fire', 50); inflict(w, 'ice', 5); assert.deepEqual(afflicted(w), ['chill']); inflict(w, 'fire', 50); assert.deepEqual(afflicted(w), ['burn']);
  });
  it('take hold of the player, less through resistance, until cured', () => {
    const p = createPlayer(), s = p.state, go = (t) => { for (let i = 0; i < t * 20; i++) p.tick(0.05, {}); };
    s.stamina = 100; p.takeDamage(20, '', 'poison'); assert.ok(has(s, 'poison')); go(9);
    assert.ok(Math.abs(s.health - 70) < 1.5, `20 at once and 10 after, with no healing: ${s.health}`); assert.deepEqual(s.fx, {});
    s.augBonuses.resist.poison = 0.5; s.health = 100; p.takeDamage(20, '', 'poison'); assert.ok(Math.abs(s.fx.poison.pool - 5) < 1e-9);
    p.takeDamage(10, '', 'bleed'); p.addItem('dressing', 1); s.actionCooldown = 0; assert.ok(p.useItem('dressing')); assert.deepEqual(afflicted(s), ['poison']); assert.match(s.statusMsg, /no longer bleeding/);
    assert.deepEqual(cure(s, ['poison', 'burn']), ['poison']);
    p.takeDamage(10, '', 'acid'); s.health = 100; p.takeDamage(10); assert.equal(Math.round(s.health), 88);
    p.takeDamage(10, '', 'fire'); s.god = true; p.tick(0.05, {}); assert.deepEqual(s.fx, {});
    assert.equal('fx' in p.exportState(), false);
  });
  it('have a medicine kit see to a bad wound by itself', () => {
    const p = createPlayer(); p.addItem('kit_medkit', 1); p.addItem('dressing', 1); const worn = p.state.carry.kit;
    assert.ok(worn, 'worn'); if (!worn.items.dressing) p.stow('dressing'); assert.equal(worn.items.dressing, 1);
    p.takeDamage(30, '', 'bleed'); p.tick(0.05, {}); assert.deepEqual(afflicted(p.state), []); assert.equal(worn.items.dressing || 0, 0);
  });
  it('slow an enemy in its tracks', () => {
    const ai = createCombatAI({ device: { createBuffer: () => ({}) }, queue: { writeBuffer() {} }, BU: {}, player: createPlayer(), playSfx() {}, onDamageFlash() {} });
    let x = 0; while (landH(x, 0) < 2 || landH(x + 20, 0) < 2) x += 40;
    const walk = (type) => {
      ai.dynMobs.length = 0; const m = ai.spawnDynMob('scout_skimmer', x + 32, 0, 1, null, 0), at = m.x; m.strafeT = 99; m.strafeDir = 1; if (type) inflict(m, type, 5);
      for (let i = 0; i < 10; i++) ai.tick({ dt: 0.05, tNow: i * 0.05, px: x, py: m.y, pz: 0, vx: 0, vz: 0, canAggro: true, ciP: 0, cjP: 0, chunks: new Map(), ckey: (a, b) => `${a},${b}` });
      return at - m.x;
    };
    const well = walk(''); assert.ok(well > 1); assert.ok(Math.abs(walk('ice') / well - STATUS.chill.pace) < 0.08); assert.ok(walk('electric') < well * 0.1);
  });
});

describe('unique relics', () => {
  const foes = { animal: { kind: 'wolf', type: 'fauna' }, enemy: { kind: 'scrap_jack', type: 'dynMob' }, boss: { kind: 'elder_dragon', type: 'dynMob' } };
  const me = () => ({ health: 50, maxHealth: 100, mana: 10, maxMana: 100, stamina: 10, maxStamina: 100 }), none = () => [];
  it('work on animals, enemies and bosses alike', () => {
    for (const [what, f] of Object.entries(foes)) {
      const hit = createRelics(() => 0); let s = me();
      assert.match(hit(ITEMS.uniq_ashreaver, { ...f }, 100, s, none).note, /\+20 HP/, what); assert.equal(s.health, 70, what);
      s = me(); hit(ITEMS.uniq_thornpiercer, { ...f }, 100, s, none); assert.equal(s.health, 58, what); assert.equal(s.mana, 28, what);
      s = me(); hit(ITEMS.heartwood_maul, { ...f }, 100, s, none); assert.equal(s.health, 50 + ITEMS.heartwood_maul.healOnHit, what);
      s = me(); const n = { ...f }, d = [1, 2, 3, 4].map(() => hit(ITEMS.uniq_sunsplitter, n, 100, s, none).dmg);
      assert.deepEqual(d, [100, 100, 100 + resolveHit(f.kind, 55, 'arcane').dmg, 100], what); assert.equal(s.stamina, 25, what);
      const got = [], r = hit(ITEMS.uniq_worldbreaker, { ...f }, 100, s, (rad) => { assert.equal(rad, 6); return [1, 2].map(() => ({ hurt: (x) => got.push(x) })); });
      assert.deepEqual(got, [0.45, 0.45], what); assert.match(r.note, /SHOCKWAVE \(2 hit\)/);
    }
  });
  it('draw no life from a nest, or from a blow that did nothing, and add nothing to a plain weapon', () => {
    const hit = createRelics(), s = me();
    hit(ITEMS.uniq_ashreaver, { kind: 'junk_totem', type: 'spawner' }, 100, s, none); hit(ITEMS.heartwood_maul, { ...foes.enemy }, 0, s, none); assert.equal(s.health, 50);
    assert.deepEqual(hit(ITEMS.steel_sword, { ...foes.enemy }, 78, s, none), { dmg: 78, note: '' });
  });
});

describe('buildings under attack', () => {
  const piece = (type, matTier, x = 0, z = 0, rot = 0) => ({ id: `${type}${x}:${z}`, type, x, y: 0, z, rot, matTier, hp: BUILD_MATERIALS.find((m) => m.id === matTier)?.hp ?? 100 });
  it('gives every material something it stands up to and something it fears', () => {
    for (const m of BUILD_MATERIALS) { for (const t in m.res) assert.ok(DMG_TYPE_META[t], t); assert.ok(Object.values(m.res).some((v) => v >= 1.2), m.id); assert.ok(Object.values(m.res).some((v) => v < 0.8), m.id); }
    const m = (id) => BUILD_MATERIALS.find((x) => x.id === id);
    assert.equal(blowTo(m('steel'), 100, 'pierce'), 40); assert.equal(blowTo(m('steel'), 100, 'acid'), 80); assert.equal(blowTo(m('wood'), 100, 'fire'), 150);
  });
  it('breaks structures only, and copes with old saves', () => {
    const w = piece('wall', 'wood'); assert.equal(batter(w, 40, 'blunt'), 40); assert.equal(w.hp, 60); batter(w, 500, 'blunt'); assert.equal(w.hp, 0);
    const c = { type: 'crate', x: 0, y: 0, z: 0, rot: 0, hp: 100 }; assert.equal(batter(c, 500, 'blunt'), 0); assert.equal(c.hp, 100); assert.equal(soundness(c), 1); assert.equal(repairCost(c), null);
    assert.equal(hpOf({ type: 'wall' }), 100); assert.equal(hpOf({ type: 'foundation', hp: NaN }), 260); assert.equal(matOf({ type: 'miner' }), null);
  });
  it('mends for part of the price, and heartwood by itself after a rest', () => {
    const w = piece('wall', 'wood'); assert.equal(repairCost(w), null); w.hp = 1; assert.deepEqual(repairCost(w), { wood: 1 });
    for (const mt of BUILD_MATERIALS) { const b = piece('foundation', mt.id); b.hp = 1; for (const id in repairCost(b)) assert.ok(ITEMS[id]); }
    const h = piece('wall', 'heartwood'), o = piece('wall', 'stone'); batter(h, 200, 'blunt'); batter(o, 200, 'blunt'); const was = h.hp, stone = o.hp;
    for (let i = 0; i < 5; i++) regrow([h, o], 1); assert.equal(h.hp, was); for (let i = 0; i < 300; i++) regrow([h, o], 1); assert.equal(h.hp, 480); assert.equal(o.hp, stone);
  });
  it('stops what walks into a wall, lets it slide along, and lets the small through a doorway', () => {
    const wall = [piece('wall', 'wood')];
    let [x, z, b] = stopAt(wall, 0, 0, 0.7, 0, 0.3, 0.45); assert.equal(b, wall[0]); assert.ok(z > 0.5);
    [x, z, b] = stopAt(wall, 0, 0, 0.62, 0.2, 0.5, 0.45); assert.ok(b && x > 0.15 && z > 0.55, 'slides');
    assert.equal(stopAt(wall, 0, 0, 0.05, 0, 0.3, 0.45)[2], null, 'and one inside gets out'); assert.equal(stopAt(wall, 5, 0, 5, 5, 4.8, 0.45)[2], null);
    const walk = (list, body) => { let q = 3; for (let i = 0; i < 100; i++) q = stopAt(list, 0, 0, q, 0, q - 0.06, body)[1]; return q; };
    assert.ok(walk([piece('doorway', 'wood')], 0.45) < -2); assert.ok(walk([piece('doorway', 'wood')], 0.8) > 0.5); assert.ok(walk(wall, 0.45) > 0.5);
    const door = { ...piece('door', 'wood'), x: -0.61 }; assert.ok(walk([door], 0.45) > 0.3); assert.ok(walk([{ ...door, open: true }], 0.45) < -2);
  });
  it('has enemies break through to the player, but not hit through walls, and their shots stopped', () => {
    let x = 0; while ([[-6, 0], [6, 0], [0, 6], [0, -6]].some(([a, c]) => landH(x + a, c) < 2 || Math.abs(landH(x + a, c) - landH(x, 0)) > 1)) { x += 20; assert.ok(x < 20000); }
    const y = landH(x, 0) - 0.5, box = (m) => [[0, 1.5, 0], [0, -1.5, 0], [1.5, 0, Math.PI / 2], [-1.5, 0, Math.PI / 2]].map(([a, c, r]) => ({ ...piece('wall', m, x + a, c, r), y }));
    const go = (mob, list, harm, secs) => {
      const hits = [], player = createPlayer(); player.takeDamage = (n) => { hits.push(n); };
      let blows = 0; const ai = createCombatAI({ device: { createBuffer: () => ({}) }, queue: { writeBuffer() {} }, BU: {}, player, playSfx() {}, onDamageFlash() {}, buildings: () => list,
        onBatter: (b, n, t) => { blows++; if (harm && batter(b, n, t) && !b.hp) list.splice(list.indexOf(b), 1); } });
      ai.spawnDynMob(mob, x + 5, 0.4, 1, null, 0); let first = 0;
      for (let i = 0; i < secs * 30; i++) { ai.tick({ dt: 1 / 30, tNow: i / 30, px: x, py: landH(x, 0) + 1.6, pz: 0, vx: 0, vz: 0, canAggro: true, ciP: 0, cjP: 0, chunks: new Map(), ckey: (a, b) => `${a},${b}` }); if (hits.length && !first) first = i / 30 || 0.01; if (first) break; }
      return { first, blows, left: list.length };
    };
    const w = go('goblin_brute', box('wood'), true, 60); assert.ok(w.first > 2, 'a wooden wall gives a little time'); assert.equal(w.left, 3);
    const s = go('goblin_brute', box('steel'), true, 60); assert.equal(s.first, 0); assert.equal(s.left, 4); assert.ok(s.blows > 5);
    const off = go('goblin_brute', box('wood'), false, 30); assert.equal(off.first, 0, 'walls that cannot be harmed keep them out');
    const shot = go('goblin_slinger', box('steel'), true, 20); assert.equal(shot.first, 0); assert.ok(shot.blows > 2);
    assert.equal(between(box('wood'), x + 4, y + 1.5, 0, x, y + 1.5, 0).matTier, 'wood'); assert.equal(between(box('wood'), x + 4, y + 9, 0, x, y + 9, 0), null);
  });
});

describe('hunting and gathering in the sea', () => {
  const beast = (kind, o = {}) => ({ kind, ax: 0, ay: -12, az: 0, R: 20, ph: 0.4, spd: 0.1, sz: kind === 'greatWhite' ? 2.7 : 1.1, sd: 0.3, ...o });
  // seconds of it, with the player at rest at `at`: what came of it
  const live = (f, at, secs, { bold = () => true, clear = (x, y) => y > -30, t0 = 5 } = {}) => {
    const out = { bites: 0, home: 0, far: 0, high: -99, inside: 0 };
    for (let i = 0; i < secs * 60; i++) {
      const t = t0 + i / 60, h = patrol(f, t);
      if (!f.ai) { if (!bold(t) || !notice(f, Math.hypot(h[0] - at[0], h[1] - at[1], h[2] - at[2]), 1 / 60)) continue; anger(f, t); out.woke ??= t - t0; }
      const w = stepHunter(f, f.ai, { dt: 1 / 60, x: at[0], y: at[1], z: at[2], bold: bold(t), clear, home: h });
      out.far = Math.max(out.far, Math.hypot(f.ai.x, f.ai.z)); out.high = Math.max(out.high, f.ai.y); if (!clear(f.ai.x, f.ai.y, f.ai.z)) out.inside++;
      assert.ok([f.ai.x, f.ai.y, f.ai.z, f.ai.yaw, f.ai.pitch].every(Number.isFinite));
      if (w === 'bite') out.bites++; if (w === 'home') { f.ai = null; out.home++; }
    }
    return out;
  };
  it('leaves you alone until bothered, all but the great white', () => {
    for (const kind in HUNTERS) {
      const r = live(beast(kind), [8, -12, 0], 20);
      if (kind === 'greatWhite') assert.ok(r.woke < 0.1 && r.bites >= 2 && r.bites < 9, `${kind} ${r.bites}`); else assert.equal(r.bites, 0, kind);
      const f = beast(kind); anger(f, 5); const m = live(f, [30, -9, 5], 12); assert.ok(m.bites >= 2 && m.bites < 9, `${kind} struck: ${m.bites}`);
      assert.ok(HUNTERS[kind].dmg < 40 && FAUNA[kind]); for (const id in HUNTERS[kind].drops) assert.ok(ITEMS[id], id);
    }
    const f = beast('reefShark'), near = (d, secs) => { for (let i = 0; i < secs * 10; i++) if (notice(f, d, 0.1)) return true; return false; };
    assert.ok(!near(2, 1)); assert.ok(!near(9, 5)); assert.ok(near(2, 2), 'crowded'); assert.ok(!notice(beast('greatWhite'), 60, 1));
  });
  it('gives up on one who leaves the water, and goes home; keeps out of rock and under the waves', () => {
    for (const kind in HUNTERS) {
      const f = beast(kind); anger(f, 5); const r = live(f, [30, -1, 0], 60, { bold: (t) => t < 12 });
      assert.equal(r.home, 1, kind); assert.equal(f.ai, null); assert.ok(r.high < 0 && r.inside === 0 && r.far < HUNTERS[kind].leash + 40, `${kind} ${r.high} ${r.far}`);
    }
    const f = beast('reefShark'), rock = (x, y, z) => y > -30 && Math.hypot(x - 32, y + 12, z) > 5; anger(f, 5);
    const r = live(f, [42, -12, 0], 20, { clear: rock }); assert.equal(r.inside, 0); assert.ok(r.bites > 0, 'finds a way round');
    const away = beast('chevron'); rouse(away, 5); const b = poseHunter(away, away.ai, new Float32Array(8)), p = patrol(away, 5); assert.ok(b[3] < 0 && Math.abs(b[0] - p[0]) < 1e-4 && Math.abs(b[1] - p[1]) < 1e-4);
  });
  const chunk = (ci, cj) => {
    const drain = (g) => { let r; do r = g.next(); while (!r.done); return r.value; }, D = new Float32Array(GN * NY * GN);
    for (let z = 0, i = 0; z < GN; z++) for (let y = 0; y < NY; y++) for (let x = 0; x < GN; x++, i++) D[i] = landH(ci * CHK + (x - MG) * VS, cj * CHK + (z - MG) * VS) - (OY + y * VS);
    return { ci, cj, ...drain(makeChunk(D, drain(buildTerrain(D, ci, cj)), ci, cj)) };
  };
  it('puts crabs, lobsters, shells and hunters in the sea, and lets them be found', () => {
    let deep = 0, crabs = 0, hunters = 0; const den = [0, 0, 0];
    for (const [ci, cj] of [[1, 0], [-2, 0], [-1, -1], [0, -2]]) {
      const w = chunk(ci, cj); for (const L of w.shells) for (let i = 0; i < L.n; i++) if (L.data[i * 12 + 1] < -1) deep++;
      const c = { ci, cj, shells: w.shells, crawl: w.crawl.map((data) => ({ data })) };
      for (const [k, L] of w.shells.entries()) if (L.n) { const p = L.data, s = shellOnLine([c], [p[0], p[1] + 2, p[2]], [0, -1, 0], 4.5); assert.ok(s && ITEMS[s.item]); if (s.kind === k) assert.equal(SHELL_ITEMS[k], s.item); const was = s.list.data[s.at + 3]; s.list.data[s.at + 3] = 0; const n = shellOnLine([c], [p[0], p[1] + 2, p[2]], [0, -1, 0], 4.5); assert.ok(!n || n.at !== s.at || n.kind !== s.kind); s.list.data[s.at + 3] = was; }
      if (w.crawl[0].length) { crabs++; const p = crawlPos(w.crawl[0], 0, 40, CRAB_GAIT), f = fishOnLine([c], 40, [p[0], p[1] + 2, p[2]], [0, -1, 0], 6, 0.4); assert.equal(f?.item, 'raw_crab'); assert.ok(Math.hypot(p[0] - w.crawl[0][0], p[2] - w.crawl[0][2]) < 1.5 && Math.abs(p[1] - w.crawl[0][1]) < 2); }
      for (const f of w.fauna) if (HUNTERS[f.kind]) { hunters++; const D = { reefShark: w.sharks, greatWhite: w.whites, barracuda: w.barras[0], chevron: w.barras[1] }[f.kind]; assert.equal(D[f.instIdx * 8], Math.fround(f.ax)); assert.notEqual(f.kind, 'greatWhite', 'none among the home islands'); }
    }
    for (const w of [chunk(1, 0), chunk(-1, -1)]) for (const f of w.fauna) if (REEF[f.kind]) {
      const k = REEF_KINDS.indexOf(f.kind), D = w.den[k], j = f.instIdx * 8; den[k]++;
      assert.deepEqual([...poseReef(f, null, new Float32Array(8))], [...D.slice(j, j + 8)], f.kind); assert.ok(f.ay < -3.5, `${f.kind} ${f.ay}`);
      for (let t = 0; t < 40; t += 4) { const p = reefPos(f, t); assert.ok(p[1] < -3 && landH(p[0], p[2]) < p[1] + 0.1, `${f.kind} is in the ground`); if (k === 1) assert.ok(p[1] - landH(p[0], p[2]) < 0.8); }
    }
    assert.ok(deep > 50 && crabs > 0 && hunters > 0 && den.every((n) => n > 0), `${den}`);
  });
  it('makes a better swimmer of one who swims: slow at first, then faster and longer of breath', () => {
    const at = (lvl) => computeSkillBonuses({ swimming: { lvl } }), breath = (l) => 100 / (4.2 * at(l).o2DrainMult), sprint = (l) => SWIM.fast * at(l).swimSpeedMult;
    for (let l = 1; l <= 100; l++) assert.ok(at(l).swimSpeedMult > at(l - 1).swimSpeedMult && at(l).o2DrainMult <= at(l - 1).o2DrainMult, `level ${l}`);
    assert.ok(Math.abs(SWIM.speed * at(25).swimSpeedMult - 6.5) < 0.1);
    for (const [l, secs] of [[0, 24], [10, 29], [25, 38], [50, 67]]) assert.ok(Math.abs(breath(l) - secs) < 1, `breath at ${l}: ${breath(l)}`);
    assert.ok(sprint(0) > HUNTERS.reefShark.speed && sprint(0) < HUNTERS.barracuda.speed && sprint(15) > HUNTERS.greatWhite.speed);
  });
});

describe('morays, octopuses and cuttlefish', () => {
  const FLOOR = -10, still = () => 0.5;
  const env = (o = {}) => ({ dt: 1 / 60, t: 0, pv: 0, x: 0, y: FLOOR + 0.3, z: 0, wet: true, bold: true, clear: (x, y) => y > FLOOR - 0.05, floor: () => FLOOR, ...o });
  const eel = () => ({ kind: 'moray', ax: 0, ay: FLOOR + 0.2, az: 0, R: 1, ph: 0, spd: 0.2, sz: 1, sd: 0.3 });
  const run = (f, e, secs, seen = () => {}) => { const out = { bite: 0, ink: 0, home: 0 }; for (let i = 0; i < secs * 60; i++) { e.t = i / 60; if (!f.ai) { if (!heed(f, e.t, e)) continue; const w = stir(f, e.t, e, still); if (w) out[w]++; } const w = stepReef(f, f.ai, e, still); if (w) out[w]++; if (w === 'home') f.ai = null; seen(f, e.t, w); } return out; };
  it('has a moray warn, strike and hide, and leave alone who keeps off or comes from behind', () => {
    let first = 0, hid = false; const f = eel(), r = run(f, env({ x: 2 }), 12, (q, t, w) => { if (w === 'bite') first ||= t; hid ||= tucked(q); });
    assert.ok(first > 0.9 && first < 2, `first bite after ${first} s`); assert.ok(r.bite >= 2 && r.bite <= 6 && hid, `${r.bite} bites`);
    assert.equal(run(eel(), env({ x: 4 }), 5).bite, 0); assert.equal(run(eel(), env({ x: -1.4 }), 5).bite, 0); assert.equal(run(eel(), env({ x: 2, bold: false }), 5).bite, 0);
    const g = eel(); run(g, env({ x: 2 }), 0.5); assert.equal(run(g, env({ x: 9 }), 6).home, 1); assert.equal(g.ai, null);
    const h = eel(); startle(h, 0, env({ x: 5 })); run(h, env({ x: 5 }), 1); assert.ok(tucked(h), 'hurt from afar, it hides'); run(h, env({ x: 5 }), 2); assert.ok(tucked(h)); run(h, env({ x: 5 }), 6); assert.ok(!tucked(h));
  });
  it('has an octopus flee in ink, settle elsewhere and fade into the ground, and lets the slow come nearer', () => {
    const octo = () => ({ kind: 'octopus', ax: 0, ay: FLOOR, az: 0, R: 0, ph: 0, spd: 0, sz: 1, sd: 0.3 });
    assert.ok(!heed(octo(), 0, env({ x: 2.2 })) && heed(octo(), 0, env({ x: 2.2, pv: 7 })) && !heed(octo(), 0, env({ x: 1, wet: false })));
    const f = octo(), r = run(f, env({ x: 1 }), 15); assert.equal(r.ink, 1); assert.equal(r.home, 1); assert.equal(f.ai, null);
    assert.ok(f.ax < -5 && f.ax > -15 && f.ay === FLOOR, `${f.ax} ${f.ay}`); assert.equal(poseReef(f, null, new Float32Array(8))[3], 0);
    assert.equal(startle(f, 0, env({ x: f.ax + 1 }), still), f.ink > 0 ? null : 'ink');
    const c = octo(); let far = 0; for (let k = 0; k < 40; k++) { const p = reefPos(c, 0); run(c, env({ x: p[0] + 1, z: p[2] }), 3); far = Math.max(far, Math.hypot(reefPos(c, 0)[0], reefPos(c, 0)[2])); } assert.ok(far < 60, `chased ${far} m off`);
  });
  it('has cuttlefish back away facing you, and go home when you have gone', () => {
    const f = { kind: 'cuttlefish', ax: 0, ay: FLOOR + 1.5, az: 0, R: 3, ph: 0, spd: 0.14, sz: 1, sd: 0.3 }, e = env({ x: 4.2, y: FLOOR + 1.5 });
    assert.ok(heed(f, 0, e)); assert.equal(stir(f, 0, e, still), 'ink'); for (let i = 0; i < 60; i++) stepReef(f, f.ai, e, still);
    assert.ok(f.ai.x < -1 && Math.cos(f.ai.yaw) > 0.8, 'facing where it came from'); assert.ok(poseReef(f, f.ai, new Float32Array(8))[3] < -1);
    assert.equal(run(f, env({ x: 90 }), 30).home, 1);
  });
  it('gives food, ink and a use for it', () => {
    for (const k of REEF_KINDS) { assert.ok(FAUNA[k]); for (const id in REEF[k].drops) assert.ok(ITEMS[id], id); }
    for (const id of ['octopus', 'cuttlefish']) assert.equal(RECIPES.find((r) => r.cost[`raw_${id}`])?.out, `cooked_${id}`);
    assert.ok(AUGMENTS.tat_ink.cost.ink_sac); assert.equal(computeAugmentBonuses({ tattoo1: 'tat_ink' }).o2Save, 0.25);
    const breath = (aug) => { const p = createPlayer(); p.state.augBonuses = computeAugmentBonuses(aug); p.state.oxygen = 100; for (let i = 0; i < 100; i++) p.tick(0.1, { inWater: true }); return 100 - p.state.oxygen; };
    assert.ok(Math.abs(breath({ tattoo1: 'tat_ink' }) / breath({}) - 0.75) < 0.01);
  });
});

describe('compiling shaders', () => {
  const rig = () => {
    const asked = [], dev = { createRenderPipeline: () => 'blank' };
    for (const k of ['createRenderPipelineAsync', 'createComputePipelineAsync']) dev[k] = (d) => new Promise((res, rej) => asked.push({ d, ok: () => res(`p:${d}`), bad: () => rej(new Error(d)) }));
    return { asked, p: createPipelines(dev, { idle: 3, playing: 1 }) };
  };
  const settle = () => new Promise((r) => setImmediate(r));
  it('starts what is needed at once and holds back the rest, which draws nothing until it is there', async () => {
    const { asked, p } = rig(); p.blank('b'); const a = p.need('a'), b = p.need('b'), l = p.later('l', 'sky'); assert.deepEqual(asked.map((q) => q.d), ['a', 'b']); assert.equal(l.gpu, 'blank'); assert.ok(!p.there(l) && !p.there(a));
    let done = false; const told = [], all = p.needed((n, m) => told.push(`${n}/${m}`)).then(() => { done = true; });
    asked[1].ok(); await settle(); assert.ok(!done && b.gpu === 'p:b' && !a.gpu); asked[0].ok(); await all; assert.deepEqual(told, ['1/2', '2/2']);
    p.release({ rank: () => 0, busy: () => false }); asked[2].ok(); await settle(); assert.equal(l.gpu, 'p:l'); assert.ok(p.there(l)); assert.equal(p.left(), 0);
  });
  it('compiles the most wanted next, fewer at a time in play, and goes on after one that fails', async () => {
    const { asked, p } = rig(); p.blank('b'); let wet = false, play = false; const h = {}; for (const of of ['sky', 'sea', 'sky', 'sea', 'fire', 'rain']) (h[of] ||= []).push(p.later(of, of));
    p.release({ rank: (of) => (of === 'sea' ? (wet ? 0 : 9) : of === 'sky' ? 1 : 5), busy: () => play }); assert.deepEqual(asked.map((q) => q.d), ['sky', 'sky', 'fire']);
    wet = play = true; asked[0].ok(); asked[1].ok(); await settle(); assert.equal(asked.length, 3, 'one at a time now');
    const log = console.error; console.error = () => {}; asked[2].bad(); await settle(); console.error = log; assert.equal(h.fire[0].gpu, 'blank'); assert.equal(asked[3].d, 'sea');
    for (let i = 3; i < 6; i++) { asked[i].ok(); await settle(); } assert.equal(p.left(), 0); assert.equal(h.rain[0].gpu, 'p:rain');
  });
  it('knows by which shader each wild animal is drawn, so that none attacks unseen', () => {
    const src = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8'), map = src.slice(src.indexOf('const DRAWN_BY = {'), src.indexOf('const unseen = '));
    for (const k in FAUNA) assert.ok(new RegExp(`\\b${k}: p[A-Z]`).test(map), k);
  });
  it('tells whoever waits when a needed one fails', async () => { const { asked, p } = rig(); const h = p.need('a'); asked[0].bad(); await assert.rejects(p.needed()); await assert.rejects(p.ready(h)); });
});

describe('waking up after dying', () => {
  const bed = (x, type = 'bed') => ({ id: `b${x}`, type, x, y: 3, z: 0, rot: 0 }), A = bed(0), B = bed(40, 'crude_bed'), C = bed(90), D = bed(300);
  it('remembers the last three beds, each once, the newest first', () => {
    let l = []; for (const b of [A, B, A, C]) l = useBed(l, b); assert.deepEqual(l.map((p) => p[0]), [90, 0, 40]);
    l = useBed(l, D); assert.equal(l.length, MAX_BEDS); assert.deepEqual(l.map((p) => p[0]), [300, 90, 0]);
  });
  it('tries them in turn, forgets the lost, passes over fire, and falls back on the shore', () => {
    const l = [C, B, A].map((b) => [b.x, b.y, b.z]), all = [A, B, C];
    let w = wakeIn(l, all); assert.equal(w.bed, C); assert.equal(w.beds.length, 3); assert.match(wakeText(w), /at Your Bed/);
    w = wakeIn(l, [A, B, { ...C, type: 'crate' }]); assert.equal(w.bed, B); assert.deepEqual(w.beds.map((p) => p[0]), [40, 0]); assert.match(wakeText(w), /gone.*Earlier/);
    w = wakeIn(l, all, (b) => b === C); assert.equal(w.bed, B); assert.equal(w.beds.length, 3, 'kept for next time'); assert.match(wakeText(w), /Fire.*Earlier/);
    w = wakeIn(l, [B, C]); assert.equal(w.bed, C); assert.equal(w.beds.length, 2); assert.match(wakeText(w), /at Your Bed/, 'an older one lost is no news');
    w = wakeIn(l, []); assert.equal(w.bed, null); assert.deepEqual(w.beds, []); assert.match(wakeText(w), /gone.*Shore/);
    assert.match(wakeText(wakeIn([], all)), /^💫 Respawned at Safe Shore/); assert.match(wakeText(wakeIn(l, all, () => true)), /Fire.*Shore/);
  });
  it('is saved, and understands older saves', () => {
    const p = createPlayer(); p.state.beds = useBed(useBed([], A), B); const q = createPlayer(); q.loadState(JSON.parse(JSON.stringify(p.exportState()))); assert.deepEqual(q.state.beds, p.state.beds);
    const old = { ...p.exportState(), spawnPos: [90, 3.6, 0] }; delete old.beds; q.loadState(old); assert.equal(wakeIn(q.state.beds, [A, C]).bed, C);
    assert.deepEqual(readBeds({ spawnPos: null }), []); assert.deepEqual(readBeds({ beds: [[1, 2], 'x', [1, null, 3], [1, 2, 3]] }), [[1, 2, 3]]);
  });
});

describe('raids by night', () => {
  const hut = (mt, x = 0, n = 12) => Array.from({ length: n }, (_, i) => ({ id: `${mt}${x}:${i}`, type: i % 3 ? 'wall' : 'foundation', x: x + (i % 4) * 3, y: 2, z: Math.floor(i / 4) * 3, rot: 0, matTier: mt, hp: BUILD_MATERIALS.find((m) => m.id === mt).hp }));
  const seeded = (n) => () => (n = (n * 16807) % 2147483647) / 2147483647, flat = () => 5, north = () => ({ ring: 1, dominant: 'north' });
  const plan = (o = {}) => ({ x: 4.5, z: 3, r: 9, ring: 1, cap: 3, broken: 0, sx: 40, sz: 3, at: 0.9, force: ['goblin_brute', 'goblin_grunt', 'goblin_grunt', 'goblin_slinger'].map((id) => ({ id, stars: 0 })), ...o });
  it('finds bases, and leaves small huts, the home islands and what stands at sea alone', () => {
    const all = [...hut('wood'), ...hut('stone', 200, 20), ...hut('wood', 400, 5), { id: 'c', type: 'crate', x: 0, y: 2, z: 0 }], b = findBases(all);
    assert.deepEqual(b.map((q) => q.n), [12, 20]); assert.ok(all.slice(0, 12).every((p) => Math.hypot(p.x - b[0].x, p.z - b[0].z) < b[0].r));
    const go = (o) => createRaids({ rest: 0 }, { landH: flat, cardinalAt: () => ({ ring: 2, dominant: 'north' }), rnd: seeded(5), ...o }).dusk(all, true);
    const p = go(); assert.ok(p.force.length >= 3 && p.force.filter((f) => SPAWNER_DEFS.some((d) => d.subtypes.at(-1) === f.id)).length === 1 && p.force.every((f) => MOB_DEFS[f.id]) && p.at > 0.8 && p.at < 1);
    assert.equal(go({ cardinalAt: () => ({ ring: 0, dominant: 'neutral' }) }), null); assert.equal(go({ landH: () => -3 }), null); assert.equal(approach(b[0], (x) => (x > 0 ? 5 : -5), seeded(3)) !== null, true);
  });
  it('wakes whoever sleeps in the base it comes for, and nobody else', () => {
    const p = plan({ x: 100, z: 50, r: 9 }); assert.ok(wakes(p, { x: 104, z: 52 }) && wakes(p, { x: 118, z: 50 }), 'a bed beside the wall counts');
    assert.ok(!wakes(p, { x: 140, z: 50 }) && !wakes(null, { x: 100, z: 50 }));
  });
  it('goes easy on a first hut: quiet nights once it stands, then two common raiders who break little', () => {
    const lead = (f) => SPAWNER_DEFS.some((d) => d.subtypes.at(-1) === f.id), make = (ring) => createRaids(undefined, { landH: flat, cardinalAt: () => ({ ring, dominant: 'north' }), rnd: () => 0.01 });
    const r = make(1); for (let i = 0; i < 9; i++) assert.equal(r.dusk([]), null); // nothing built yet
    const quiet = []; while (!r.dusk(hut('wood'))) quiet.push(1); assert.equal(quiet.length, 3, 'however long it took to build'); assert.equal(r.plan.force.length, 2); assert.equal(r.plan.cap, 2); assert.ok(!r.plan.force.some(lead));
    const big = make(1).dusk(hut('wood', 0, 30), true), far = make(2).dusk(hut('wood'), true); assert.equal(big.force.length, 3); assert.equal(big.force.filter(lead).length, 1); assert.equal(big.cap, 3); assert.equal(far.force.length, 4); assert.equal(far.force.filter(lead).length, 1);
  });
  it('comes now and then, rests between, and is kept in a save', () => {
    const r = createRaids(undefined, { landH: flat, cardinalAt: north, rnd: seeded(11) }), base = hut('wood', 0, 24), nights = [];
    for (let i = 0; i < 400; i++) if (r.dusk(base)) { nights.push(i); r.over(); }
    assert.ok(nights[0] > 0 && nights.length > 25 && nights.length < 90, `${nights.length} in 400 nights`); assert.ok(nights.every((n, i) => !i || n - nights[i - 1] > 3));
    r.dusk(base, true); const q = createRaids(JSON.parse(JSON.stringify(r.export())), { landH: flat, cardinalAt: north }); assert.deepEqual(q.plan, r.plan); assert.ok(q.due(0.99, 0.27) && q.due(0.1, 0.27) && !q.due(0.5, 0.27) && !q.due(0.75, 0.27));
    assert.equal(createRaids({ plan: { force: [{ id: 'nobody' }] } }, { landH: flat, cardinalAt: north }).plan, null);
    assert.ok(crossed(0.69, 0.71, 0.7) && !crossed(0.71, 0.72, 0.7) && crossed(0.5, 0.27, 0.7) && !crossed(0.9, 0.27, 0.7) && !crossed(0.1, 0.27, 0.7));
  });
  it('is held off by strong walls, turrets with power, and fires, and never takes more than its fill', () => {
    const fight = (mt, extra = [], o = {}, on = true) => { const b = [...hut(mt), ...extra], p = plan(o); const r = reckon(p, p.force, b, () => on, seeded(9)); assert.ok(r.lost.length <= p.cap); assert.ok(r.lost.every((q) => q.type !== 'crate' && q.type !== 'turret')); return r; };
    const crate = { id: 'c', type: 'crate', x: 9, y: 2, z: 3, hp: 1 }, gun = (i) => ({ id: `g${i}`, type: 'turret', x: 3 * i, y: 2, z: 0 });
    const wood = fight('wood', [crate]), pair = { force: plan().force.slice(1, 3) }, stone = fight('stone', [], pair), steel = fight('steel');
    assert.equal(wood.lost.length, 3); assert.ok(stone.lost.length < fight('wood', [], pair).lost.length); assert.ok(steel.lost.length < wood.lost.length && steel.hurt > 0, 'these stand loose, so even steel may lose some'); assert.match(report(wood, 'to the north'), /4 raiders .*north.*gap.*lost: .*Logs/);
    assert.equal(wood.lost[0].type, 'wall', 'what bars the way goes first');
    const one = fight('wood', [gun(0)]), two = fight('wood', [gun(0), gun(1)]), off = fight('wood', [gun(0), gun(1)], {}, false);
    assert.ok(one.stopped > 0 && two.stopped === 4 && !two.lost.length && off.stopped === 0); assert.match(report(two, 'here'), /stopped them all$/);
    const src = (type) => ({ id: type, type, x: 0, y: 2, z: 6 }), on = (type, out) => { const b = [gun(0), src(type)]; return nightPower(b, out)(b[0]); };
    assert.ok(on('generator') && on('fission') && !on('solar') && !on('solar', { solar: 85 }), 'the sun gives nothing at night, whatever it gave by day'); assert.ok(!on('generator', { generator: 2 }), 'nor does a dead calm');
    const fly = { id: 'd', type: 'drone_hub', x: 0, y: 2, z: 3 }, air = fight('wood', [fly]), both = fight('wood', [gun(0), fly]); assert.equal(air.stopped, one.stopped); assert.equal(both.stopped, two.stopped); assert.ok(fight('wood', [fly], {}, false).stopped === 0);
    assert.deepEqual([one.by, air.by, both.by], ['turrets', 'drones', 'turrets and drones']);
    const fires = Array.from({ length: 3 }, (_, i) => ({ id: `f${i}`, type: 'campfire', x: i, y: 2, z: 0 })), bugs = Array.from({ length: 40 }, () => ({ id: 'acid_beetle', stars: 0 }));
    assert.ok(undaunted(bugs, plan(), fires, seeded(4)).length < 14); assert.equal(undaunted(bugs, plan(), fires.map((f) => ({ ...f, out: true })), seeded(4)).length, 40); assert.equal(undaunted(plan().force, plan(), fires, seeded(4)).length, 4, 'goblins do not mind');
  });
  it('is kept out by walls that shut all round, not by a gap or an open door', () => {
    const house = (mt, { rot = 0, skip = -1, door = null, floor = true } = {}) => {
      const out = [], hp = BUILD_MATERIALS.find((m) => m.id === mt).hp, c = Math.cos(rot), s = Math.sin(rot); let k = 0;
      const put = (type, x, z, r, o = {}) => out.push({ id: type + out.length, type, x: x * c + z * s, y: 2, z: z * c - x * s, rot: rot + r, matTier: mt, hp, ...o });
      if (floor) for (const x of [-1.5, 1.5]) for (const z of [-1.5, 1.5]) put('foundation', x, z, 0);
      for (const a of [-1.5, 1.5]) for (const b of [-3, 3]) for (const side of [0, 1]) {
        const [x, z, r] = side ? [b, a, Math.PI / 2] : [a, b, 0];
        if (!k && door) { put('doorway', x, z, r); if (door !== 'none') put('door', x - 0.61, z, r, { open: door === 'open' }); } else if (k !== skip) put('wall', x, z, r);
        k++;
      }
      return out;
    };
    const at = { x: 0, z: 0, r: 7, sx: 33, sz: 3 };
    for (const rot of [0, 0.3, Math.PI / 4, 1.2]) for (const g of [0, 1.7]) for (const floor of [true, false]) {
      if (!floor && !g) continue; // walls in the air
      const how = (o) => { const e = enclosure(at, house('wood', { rot, floor, ...o }), () => g); assert.equal(e.shut, e.how ? 0 : 1, `${rot} ${g} ${floor} ${JSON.stringify(o)}`); assert.equal(e.reached, !!e.how); return e.how; };
      assert.deepEqual([how({}), how({ door: 'shut' }), how({ skip: 3 }), how({ door: 'none' }), how({ door: 'open' })], [null, null, 'gap', 'gap', 'door'], `${rot} ${g} ${floor}`);
    }
    assert.equal(enclosure(at, house('wood').filter((b) => b.type !== 'wall')).how, 'bare');
    assert.equal(enclosure(at, house('wood', { skip: 3 }), (x, z) => (Math.hypot(x, z) < 8 || Math.hypot(x, z) > 14 ? 1.7 : -2)).how, null, 'deep water all round will do');
    const three = house('wood').filter((b) => !(b.type === 'wall' && b.x === 3)), cliff = (from, wide) => (x, z, about) => x > from - (about ? 1.5 : 0) && x < from + 3 && Math.abs(z) < wide;
    assert.equal(enclosure(at, three, () => 1.7).how, 'gap'); const from = { ...at, sx: -33 }; // a house of three walls, its back to a cliff
    assert.equal(enclosure(from, three, () => 1.7, cliff(3, 2)).how, 'gap', 'one too narrow'); const long = cliff(3, 60);
    assert.equal(enclosure(from, three, () => 1.7, long).how, null); assert.equal(enclosure(from, three, () => 1.7, (x, z, about) => long(x - 1.5, z, about)).how, 'gap', 'with room to squeeze behind');
    const ledge = (x, z) => { const d = Math.hypot(x - at.sx, z - at.sz); return d > 3 && d < 6; }; assert.equal(enclosure(at, house('wood', { skip: 3 }), () => 1.7, ledge).how, 'gap', 'raiders that gather on a ledge come all the same');
    const yard = [...house('wood', { skip: 3 }), ...Array.from({ length: 24 }, (_, i) => { const e = i % 6 * 3 - 7.5, q = Math.floor(i / 6); return { id: `y${i}`, type: 'wall', x: q < 2 ? e : q === 2 ? -9 : 9, z: q < 2 ? (q ? 9 : -9) : e, y: 1.7, rot: q < 2 ? 0 : Math.PI / 2, matTier: 'steel', hp: 550 }; })];
    const ring = enclosure(at, yard, () => 1.7); assert.equal(ring.how, null); assert.ok(ring.face.size && [...ring.face].every((b) => b.id[0] === 'y'), 'only the outer wall can be got at');
    const fight = (b, extra = []) => { const p = plan({ ...at, broken: 0 }), all = [...b, ...extra], r = reckon(p, p.force, all, () => true, () => 0.5, 0, () => 1.7); assert.ok(r.lost.length <= p.cap); return r; };
    const [tight, loose, ajar] = [{}, { skip: 3 }, { door: 'open' }].map((o) => fight(house('steel', o)));
    assert.equal(tight.lost.length, 0); assert.match(report(tight, 'here'), /Your walls held|walls held/); assert.ok(loose.lost.length > 0 && ajar.lost.length > 0);
    assert.match(report(loose, 'here'), /gap in your walls; lost/); assert.match(report(ajar, 'here'), /open door/); assert.match(report(fight(house('steel').filter((b) => b.type !== 'wall')), 'here'), /no walls/);
    const held = fight(yard); assert.ok(held.lost.length === 0 && held.hurt > 0, 'a wooden house is safe behind steel');
    const gun = [0, 1].map((i) => ({ id: `g${i}`, type: 'turret', x: i, y: 2, z: 0 })); assert.doesNotMatch(report(fight(house('wood', { skip: 3 }), gun), 'here'), /gap/, 'none got that far');
  });
  it('knows the cliffs and rocks of the land', () => {
    let steep = 0, seen = 0; for (let i = 0; i < 40000; i++) { const x = (i % 200) * 13.7 - 1370, z = Math.floor(i / 200) * 13.7 - 1370; if (!natural(x, z)) continue; steep++; if (natural(x, z, true)) seen++; assert.ok(landH(x, z) > -5); }
    assert.ok(steep > 20 && seen / steep > 0.97, `${seen} of ${steep} seen from afar`);
  });
  it('sends raiders at the walls when the player keeps away, and at the player when near', () => {
    let x = 0; while ([[-6, 0], [6, 0], [0, 6], [0, -6], [12, 0], [20, 0]].some(([a, c]) => landH(x + a, c) < 2 || Math.abs(landH(x + a, c) - landH(x, 0)) > 2)) { x += 20; assert.ok(x < 20000); }
    const list = [{ id: 'w', type: 'wall', x, y: landH(x, 0) - 0.3, z: 0, rot: Math.PI / 2, matTier: 'wood', hp: 100 }], player = createPlayer(); let hits = 0, blows = 0; player.takeDamage = () => { hits++; };
    const ai = createCombatAI({ device: { createBuffer: () => ({}) }, queue: { writeBuffer() {} }, BU: {}, player, playSfx() {}, onDamageFlash() {}, buildings: () => list, onBatter: (b, n, t) => { blows++; if (batter(b, n, t) && !b.hp) list.length = 0; } });
    const m = ai.spawnDynMob('goblin_grunt', x + 14, 0, 1, null, 0); m.raid = { x, z: 0, r: 6 };
    const run = (px, secs) => { for (let i = 0; i < secs * 30; i++) ai.tick({ dt: 1 / 30, tNow: i / 30, px, py: landH(x, 0) + 1.6, pz: 0, vx: 0, vz: 0, canAggro: true, ciP: 0, cjP: 0, chunks: new Map(), ckey: (a, b) => `${a},${b}` }); };
    run(x - 70, 25); assert.equal(hits, 0); assert.ok(blows > 5 && !list.length, `${blows} blows`); run(m.x + 3, 8); assert.ok(hits > 0);
  });
});

describe('horses', () => {
  const plain = { ground: () => 5, ready: () => true, height: () => 5, gone: () => false, spec: () => ({ h: 8, moist: 0.3, mystic: 0, card: { ring: 1, dominant: 'east' } }) };
  const saddle = { floor: () => 5, water: () => 0, bar: () => false, cliff: () => false, ready: () => true, look: 0, turn: 0, fwd: 0 };
  const you = { x: 0, z: 0, yaw: 0, v: 0, treat: false, threat: true, foes: [] };
  const load = async () => ({ ...(await import('../src/game/horse.js')) });
  const run = (hs, secs, e) => { for (let i = 0; i < secs * 30; i++) hs.update(1 / 30, { ...you, ...e }); };
  const ride = (rideStep, h, secs, e) => { let o; for (let i = 0; i < secs * 60; i++) o = rideStep(h, 1 / 60, { ...saddle, ...e }); return o; };
  it('live in herds that are always the same, on grass and never at sea', async () => {
    const { herdAt, herdOdds, COATS, TREATS, HORSE } = await load(); let n = 0;
    for (let i = 0; i < 20; i++) for (let j = 0; j < 20; j++) { const a = herdAt(i, j, plain.spec); assert.deepEqual(a, herdAt(i, j, plain.spec)); if (a) { n++; assert.ok(a.list.length >= 3 && a.list.length <= 5); for (const h of a.list) assert.ok(COATS[h.coat]); } }
    assert.ok(n > 140 && n < 260, `${n} of 400`); assert.equal(herdOdds({ h: -3, moist: 0, mystic: 0 }), 0); assert.equal(herdOdds({ h: 25, moist: 0, mystic: 0 }), 0);
    for (const id of [...TREATS, ...Object.keys(HORSE.drops)]) assert.ok(ITEMS[id], id);
  });
  it('run from you, but come to fruit held out by someone who stands still', async () => {
    const { createHorses, HORSE } = await load(), mk = () => { const hs = createHorses({ ...plain, spec: () => ({ h: -5, moist: 0, mystic: 0, card: { ring: 0 } }), rnd: () => 0.4 }); return [hs, hs.putWild(0, 12)]; };
    const [a, h] = mk(); run(a, 3, { v: 9 }); assert.ok(Math.hypot(h.x, h.z) > 25, `${h.x} ${h.z}`);
    const [b, k] = mk(); run(b, 15, { treat: true }); assert.ok(Math.hypot(k.x, k.z) < 3.2, `${k.x} ${k.z}`);
    for (let i = 1; i < HORSE.need; i++) assert.equal(b.feed(k), 'eats'); assert.equal(b.feed(k), 'mine'); assert.ok(k.name !== 'Wild Horse' && b.mine.includes(k) && !b.wild.includes(k));
    run(b, 3, { v: 9 }); assert.ok(Math.hypot(k.x, k.z) < 8, 'and fears you no more');
    const [c, w] = mk(); run(c, 2, { v: 0, foes: [{ x: 0, z: 16 }] }); assert.ok(w.z < 6, 'they run from beasts');
    assert.equal(c.hurt(w, 20), null); assert.equal(c.hurt(w, 999), 'dead');
  });
  it('carry you: a trot, a gallop until out of breath, turning, and a jump', async () => {
    const { createHorses, HORSE, mountUp, rideStep, getDown } = await load(), hs = createHorses({ ...plain, rnd: () => 0.5 }), h = hs.putWild(0, 0); h.fast = h.tough = 1; h.yaw = 0; mountUp(h);
    ride(rideStep, h, 5, { fwd: 1 }); assert.ok(Math.abs(h.speed - HORSE.trot) < 0.2 && h.z > 20 && Math.abs(h.x) < 0.01); assert.equal(h.wind, 1);
    ride(rideStep, h, 5, { fwd: 1, gallop: true }); assert.ok(h.speed > HORSE.run * 0.95 && h.wind < 1);
    ride(rideStep, h, HORSE.wind + 3, { fwd: 1, gallop: true }); assert.ok(h.speed < HORSE.trot + 0.5, `${h.speed}`);
    ride(rideStep, h, 0.5, { fwd: 1, turn: 1 }); assert.ok(h.yaw < -0.5, 'right is right'); ride(rideStep, h, 3, { fwd: 1, look: 1 }); assert.ok(Math.abs(h.yaw - 1) < 0.02);
    const y = h.y; rideStep(h, 1 / 60, { ...saddle, fwd: 1, jump: true }); let top = 0; for (let i = 0; i < 90; i++) { rideStep(h, 1 / 60, { ...saddle, fwd: 1 }); top = Math.max(top, h.y - y); } assert.ok(top > 0.9 && top < 1.5, `${top}`); assert.equal(h.y, y); assert.ok(!h.air);
    getDown(h); assert.equal(h.state, 'graze');
  });
  it('balk at deep water, cliffs, walls and long drops, and slide along what is in the way', async () => {
    const { createHorses, mountUp, rideStep, HORSE } = await load(), go = (e) => { const hs = createHorses({ ...plain, rnd: () => 0.5 }), h = hs.putWild(0, 0); h.yaw = 0; mountUp(h); let why = ''; for (let i = 0; i < 300; i++) why ||= rideStep(h, 1 / 60, { ...saddle, fwd: 1, ...e }).stopped; return [h, why]; };
    for (const [why, e] of [['deep', { water: (x, z) => (z > 6 ? HORSE.ford + 1 : 0) }], ['steep', { cliff: (x, z, nx, nz) => nz > 6 }], ['drop', { floor: (x, y, z) => (z > 6 ? -5 : 5) }], ['wall', { bar: (x, y, z) => z > 6 }], ['land', { ready: (x, z) => z < 6 }]]) { const [h, said] = go(e); assert.equal(said, why); assert.ok(h.z <= 6.01, why); }
    const [h] = go({ look: 0.6, bar: (x, y, z) => z > 6 }); assert.ok(h.x > 2.5 && h.z < 6, `${h.x} ${h.z}`);
    assert.ok(go({ water: () => HORSE.ford * 0.8 })[0].z > 8, 'it fords what is not too deep');
  });
  it('come when called, from near or far, are up again at dawn, and are kept', async () => {
    const { createHorses, CALL } = await load(), saved = [{ key: 'hs:1:1:0', name: 'Star', x: 60, y: 5, z: 0, coat: 2, fast: 1, tough: 1, size: 1 }], wild = { ...plain, spec: () => ({ h: -5, moist: 0, mystic: 0, card: { ring: 0 } }) };
    const near = createHorses({ ...wild, saved }); assert.equal(near.call(0, 0).h.name, 'Star'); run(near, 12); assert.ok(Math.hypot(near.mine[0].x, near.mine[0].z) < 5);
    const far = createHorses({ ...wild, saved: [{ ...saved[0], x: 500 }], ready: (x, z) => Math.hypot(x, z) < 200 }); far.call(0, 0); run(far, 20); assert.ok(far.mine[0].x > 400, 'it takes time'); run(far, 30); assert.ok(Math.hypot(far.mine[0].x, far.mine[0].z) < 5);
    assert.equal(createHorses({ ...wild, saved: [{ ...saved[0], x: CALL + 50 }] }).call(0, 0), 'far'); assert.equal(createHorses(wild).call(0, 0), null);
    const h = near.mine[0]; assert.equal(near.hurt(h, 999), 'down'); assert.equal(near.call(50, 0), null); assert.ok(near.export()[0].down); near.dawn(); assert.ok(!h.down && h.hp > 0);
    const again = createHorses({ ...wild, saved: JSON.parse(JSON.stringify(near.export())) }).mine[0]; for (const k of ['key', 'name', 'x', 'z', 'coat', 'fast', 'tough', 'hp', 'down']) assert.equal(again[k], h[k], k);
    assert.deepEqual(createHorses({ ...wild, saved: [null, { x: 'a' }, {}] }).mine, []); near.release(h); assert.ok(!near.mine.length && near.wild.includes(h));
  });
  it('are joined by great elk in the north and east and camels in the south, each good at something', async () => {
    const { SORTS, herdAt, otherHerd, createHorses, mountUp, rideStep, HORSE } = await load(), land = (dominant, o) => () => ({ h: 8, moist: 0.5, mystic: 0, card: { ring: 1, dominant }, ...o });
    const met = (spec) => { const n = {}; for (let i = 0; i < 30; i++) for (let j = 0; j < 30; j++) { const a = herdAt(i, j, spec); assert.deepEqual(a, herdAt(i, j, spec)); if (a) { const k = a.list[0].sort || 'horse'; n[k] = (n[k] || 0) + 1; for (const h of a.list) assert.ok(SORTS[k].coats[h.coat]); } } return n; };
    const n = met(land('north')), e = met(land('east')), s = met(land('south', { moist: 0.1 })), w = met(land('west')), home = met(land('east', { card: { ring: 0, dominant: 'east' } })); assert.ok(n.elk > 100 && n.horse > 150 && !n.camel, JSON.stringify(n)); assert.ok(e.elk > 100 && s.camel > 100 && !s.elk); assert.ok(!w.elk && !w.camel && !home.elk && !home.camel); assert.equal(otherHerd({ h: -4, moist: 0.5, mystic: 0, card: { ring: 1, dominant: 'north' } }, 0), null);
    const go = (sort, secs, x) => { const hs = createHorses({ ...plain, rnd: () => 0.5 }), h = hs.putWild(0, 0, sort); h.fast = h.tough = h.size = 1; h.yaw = 0; mountUp(h); let y = h.y; for (let i = 0; i < secs * 60; i++) { rideStep(h, 1 / 60, { ...saddle, fwd: 1, gallop: true, jump: x.jump && i === 200, ...x }); y = Math.max(y, h.y); } return [h, y - 5]; }, top = (sort, ground) => go(sort, 10, { ground })[0].speed;
    assert.ok(top('horse') > top('elk') && top('elk') > top('camel')); assert.ok(top('elk', 'step_snow') > top('horse', 'step_snow') + 1.5, 'elk for snow'); assert.ok(Math.abs(top('camel', 'step_sand') - SORTS.camel.run) < 0.2);
    assert.ok(go('camel', 100, {})[0].speed > 9 && go('horse', 100, {})[0].speed < 8, 'and camels for a long way'); assert.ok(go('elk', 5, { jump: true })[1] > go('horse', 5, { jump: true })[1] + 0.5);
    const hill = (sort, k) => { const hs = createHorses({ ...plain, rnd: () => 0.5 }), h = hs.putWild(0, 0, sort), H = (z) => 5 + k * Math.max(z, 0), limit = SORTS[sort].steep || 1.5; h.yaw = 0; h.y = 5; mountUp(h); for (let i = 0; i < 300; i++) rideStep(h, 1 / 60, { ...saddle, fwd: 1, floor: (x, y, z) => (H(z) > y + 0.95 ? 1e9 : H(z)), bar: (x, y, z) => y < H(z), cliff: (x, z, nx, nz) => nz > 0 && nz > z && k > limit }); return h.y - 5; };
    assert.ok(hill('elk', 2.1) > 5, 'an elk goes up what stops a horse'); assert.ok(hill('horse', 2.1) < 1.5 && hill('elk', 3) < 2 && hill('horse', 0.8) > 5, [hill('horse', 2.1), hill('elk', 3), hill('horse', 0.8)].join());
    const buried = createHorses({ ...plain, rnd: () => 0.5 }).putWild(0, 0); mountUp(buried); const was = buried.y; for (let i = 0; i < 30; i++) rideStep(buried, 1 / 60, { ...saddle, floor: () => 1e9 }); assert.equal(buried.y, was, 'and one shut in the rock is not thrown to the sky');
    const drink = (thirstK) => { const p = createPlayer(); p.state.wet = 300; for (let i = 0; i < 600; i++) p.tick(0.1, { inWater: false, thirstK }); return 300 - p.state.wet; }; assert.ok(drink(1) > 50 && Math.abs(drink(SORTS.camel.thirst) / drink(1) - 0.35) < 0.02, 'a camel spares your water');
    assert.ok(SORTS.elk.hooks > SORTS.camel.hooks && SORTS.camel.hooks > SORTS.horse.hooks && SORTS.horse.hooks > 0, 'all knock down what they gallop into, an elk hardest');
    for (const S of Object.values(SORTS)) { assert.equal(S.most, HORSE.most); for (const id in S.drops) assert.ok(ITEMS[id], id); }
    const hs = createHorses({ ...plain, spec: () => ({ h: -5, moist: 0, mystic: 0, card: { ring: 0 } }), rnd: () => 0.5 }), k = hs.putWild(0, 0, 'elk'); hs.putWild(5, 0, 'camel'); hs.putWild(9, 0); assert.equal(hs.pack(), 3); assert.deepEqual(hs.draws, [['horse', 0, 1], ['elk', 1, 1], ['camel', 2, 1]]);
    for (let i = 1; i < 4; i++) assert.equal(hs.feed(k), 'eats'); assert.equal(hs.feed(k), 'mine'); const back = createHorses({ ...plain, saved: JSON.parse(JSON.stringify(hs.export())) }).mine[0]; assert.ok(back.sort === 'elk' && back.maxHp === SORTS.elk.hp); assert.equal(createHorses({ ...plain, saved: [{ key: 'a', x: 0, z: 0, sort: 'toString' }, { key: 'b', x: 0, z: 0 }] }).mine.map((q) => q.sort).join(), 'horse,horse');
  });
  it('tell the shader their coat, their cloth and how far they are in their stride', async () => {
    const { KINDS } = await import('../src/world/creatures.js'), { gaitCode, coatSeed, COATS } = await load(), seen = new Set();
    for (let coat = 0; coat < COATS.length; coat++) for (const mine of [false, true]) { const f = Math.fround((KINDS.indexOf('horse') + 0.05 + 0.9 * coatSeed({ coat, mine })) / 128) * 128 % 1; seen.add(Math.floor((f - 0.05) / 0.9 * COATS.length * 2)); assert.equal(Math.floor((f - 0.05) / 0.9 * COATS.length * 2), coat * 2 + mine); }
    assert.equal(seen.size, COATS.length * 2);
    for (const speed of [0.5, 1.6, 6, 13]) for (const phase of [0, 0.3, 0.99]) { const k = (-Math.fround(gaitCode({ speed, phase, bow: 0 })) - 2) * 64; assert.ok(k < 64 && k >= 0); assert.ok(Math.abs(k % 1 - phase) < 0.01); assert.ok(Math.floor(k) / 63 > 0.3); }
    assert.equal(gaitCode({ speed: 0, bow: 0 }), -2); assert.ok(gaitCode({ speed: 0, bow: 1 }) === -4.5); assert.ok(gaitCode({ speed: 0, dead: 5 }) < -6.9);
  });
});

describe('the motorbike', () => {
  const flat = { floor: () => 5, water: () => 0, bar: () => false, cliff: () => false, ready: () => true, slope: () => 0, look: 0, turn: 0, fwd: 0, ground: 'step_gravel', thick: false, more: () => 0 };
  const load = async () => ({ ...(await import('../src/game/motorbike.js')) });
  const ride = (M, secs, e, coal = 8) => { const b = { x: 0, y: 5, z: 0, rot: Math.PI, coal }, m = M.mountBike(b); let far = null; for (let i = 0; i < secs * 60; i++) far = M.bikeStep(m, 1 / 60, { ...flat, ...(typeof e === 'function' ? e(m, i / 60) : e) }); return [m, b, far]; };
  it('is as fast as its ground: hard, grass, sand, snow, woods and hills', async () => {
    const M = await load(), top = (e) => ride(M, 14, { fwd: 1, gallop: true, ...e })[0].speed;
    assert.ok(top({}) > 23 && top({}) <= M.BIKE.run + 0.1, `${top({})}`); assert.ok(Math.abs(ride(M, 14, { fwd: 1 })[0].speed - M.BIKE.cruise) < 0.5);
    const l = ['step_gravel', 'step_grass', 'step_sand', 'step_snow'].map((ground) => top({ ground })); for (let i = 1; i < l.length; i++) assert.ok(l[i] < l[i - 1] * 0.95, l.join()); assert.ok(l[3] < 11);
    assert.ok(top({ thick: true }) < 18); assert.ok(top({ slope: () => 0.5 }) < 13); for (const g of Object.values(M.GRIP)) assert.ok(g[0] > 0 && g[1] > 0);
  });
  it('burns coal from your pack, and can only be pushed without', async () => {
    const M = await load(), [m, b] = ride(M, 20, { fwd: 1, gallop: true }); assert.ok(b.coal < 7.7 && b.coal > 7.4, `${b.coal}`); assert.ok(m.x === b.x && m.z === b.z && b.z > 300);
    const [n] = ride(M, 5, { fwd: 1, gallop: true }, 0); assert.ok(n.speed <= M.BIKE.push); let took = 0; const [o, c] = ride(M, 5, { fwd: 1, more: () => (took++, 1) }, 0); assert.ok(o.speed > 10 && took === 1 && c.coal > 0.8);
    for (const id in M.COALS) assert.ok(ITEMS[id]); assert.equal(M.lumps({}), 0); assert.ok(M.loudness({ gas: 1 }) > 2 && M.loudness({ gas: 0 }) === 1);
  });
  it('turns wide at speed and wider in snow, brakes, and backs', async () => {
    const M = await load(), turn = (e) => { const [m] = ride(M, 8, { fwd: 1, gallop: true, ...e }); const y = m.yaw; for (let i = 0; i < 30; i++) M.bikeStep(m, 1 / 60, { ...flat, fwd: 1, gallop: true, turn: 1, ...e }); return y - m.yaw; };
    assert.ok(turn({}) > 0.15 && turn({}) < 0.6, `${turn({})}`); const [m] = ride(M, 8, { fwd: 1 }); const z = m.z; for (let i = 0; i < 90; i++) M.bikeStep(m, 1 / 60, { ...flat, fwd: -1 }); assert.ok(m.speed < 0.5 && m.z - z < 12, `${m.z - z}`);
    for (let i = 0; i < 120; i++) M.bikeStep(m, 1 / 60, { ...flat, fwd: -1 }); assert.ok(Math.abs(m.speed + M.BIKE.back) < 0.1); const [r] = ride(M, 5, { fwd: 1, look: 1 }); assert.ok(Math.abs(r.yaw - 1) < 0.05);
  });
  it('stops at a wall and at the water, flies off an edge, and hurts by how fast it went', async () => {
    const M = await load(); let crash = 0; const run = (e) => { const b = { x: 0, y: 5, z: 0, rot: Math.PI, coal: 8 }, m = M.mountBike(b); let land = 0, up = 0; crash = 0; for (let i = 0; i < 360; i++) { const r = M.bikeStep(m, 1 / 60, { ...flat, fwd: 1, gallop: true, ...e }); crash = Math.max(crash, r.crash); land = Math.max(land, r.landed); up = Math.max(up, m.y); } return { m, land, up }; };
    assert.ok(run({ bar: (x, y, z) => z > 40 }).m.z < 40.1 && crash > 10, `${crash}`); assert.ok(run({ water: (x, z) => (z > 30 ? 2 : 0) }).m.z <= 30.1);
    const off = run({ floor: (x, y, z) => (z > 40 ? 0 : 5) }); assert.ok(off.land > 8 && off.m.y === 0 && off.m.z > 60); assert.ok(run({ floor: (x, y, z) => (z > 40 ? -30 : 5) }).m.z < 41, 'but not into a chasm');
    assert.ok(run({ floor: (x, y, z) => (z < 20 ? 5 : z < 35 ? 5 + (z - 20) * 0.35 : 5) }).up > 10.5, 'a ramp throws it up');
    assert.equal(M.crashHurt(5), 0); assert.ok(M.crashHurt(24) > 25 && M.crashHurt(24) < 60); assert.equal(M.ramHurt(5), 0); assert.ok(M.ramHurt(20) > 60); assert.equal(M.landHurt(10), 0); assert.ok(M.landHurt(20) > 20);
  });
  it('is no wall to who rides it', async () => {
    const { RIDDEN } = await import('../src/game/buildings.js'), b = { id: 1, type: 'motorbike', x: 0, y: 0, z: 0, rot: 0 }; assert.ok(buildingPieceD(b, 0, 0.5, 0) > 0); RIDDEN.b = b; assert.ok(buildingPieceD(b, 0, 0.5, 0) < -100); RIDDEN.b = null;
  });
});

describe('the hovercar', () => {
  const flat = { floor: () => 5, water: () => 0, bar: () => false, cliff: () => false, ready: () => true, slope: () => 0, look: 0, turn: 0, fwd: 0, steady: 1, sun: 0, more: () => 0 };
  const load = () => import('../src/game/hovercar.js');
  const ride = (M, secs, e, was = 1) => { const b = { x: 0, y: 5, z: 0, rot: Math.PI, charge: was }, m = M.mountHover(b); for (let i = 0; i < secs * 60; i++) M.hoverStep(m, 1 / 60, { ...flat, ...e }); return [m, b]; };
  it('goes at 20 m/s on the flat, less uphill and in a storm', async () => {
    const M = await load(), top = (e) => ride(M, 12, { fwd: 1, gallop: true, ...e })[0].speed; assert.ok(Math.abs(top({}) - M.HOVER.run) < 0.3, `${top({})}`); assert.ok(top({ slope: () => 0.4 }) < 10);
    assert.equal(M.steadiness(0, 1), 1); assert.ok(M.steadiness(1, 0) < 0.4 && M.steadiness(0, 2.3) < 0.4); assert.ok(top({ steady: M.steadiness(1, 0) }) < 8);
  });
  it('spends its charge, takes cells, and fills at a line faster than in the sun', async () => {
    const M = await load(), [, b] = ride(M, 30, { fwd: 1, gallop: true }); assert.ok(b.charge > 0.78 && b.charge < 0.84, `${b.charge}`); const [, still] = ride(M, 30, {}); assert.ok(still.charge > 0.98);
    let took = 0; const more = () => (took++, M.HOVER.cell); const [m, c] = ride(M, 14, { fwd: 1, gallop: true, more }, 0); assert.ok(m.speed > 18 && took >= 2 && took <= 3 && c.charge > 0, `${took}`); assert.ok(ride(M, 5, { fwd: 1, gallop: true }, 0)[0].speed <= M.HOVER.push); assert.ok(ITEMS.energy_cell);
    const a = { charge: 0 }, d = { charge: 0 }; for (let i = 0; i < 120; i++) { M.fill(a, 0.5, true, 0); M.fill(d, 0.5, false, 1); } assert.ok(a.charge > 0.6 && d.charge > 0.05 && d.charge < 0.1); assert.equal(M.charge({ charge: NaN }), 0); assert.equal(M.charge({}), 0);
  });
  it('slides wide: its way follows its nose', async () => {
    const M = await load(), [m] = ride(M, 8, { fwd: 1, gallop: true }); for (let i = 0; i < 30; i++) M.hoverStep(m, 1 / 60, { ...flat, fwd: 1, gallop: true, turn: 1 }); assert.ok(m.yaw < -0.7 && m.way > m.yaw + 0.25 && m.way < 0, `${m.yaw} ${m.way}`);
    const [r] = ride(M, 5, { fwd: 1, look: 1 }); assert.ok(Math.abs(r.yaw - 1) < 0.05 && Math.abs(r.way - 1) < 0.1);
  });
  it('crosses shallow water, and is stopped by deep water and walls', async () => {
    const M = await load(), at = (e) => ride(M, 6, { fwd: 1, gallop: true, ...e })[0].z; assert.ok(at({ water: () => 6 }) > 70); assert.ok(at({ water: (x, z) => (z > 30 ? 12 : 3) }) <= 30.1); assert.ok(at({ bar: (x, y, z) => z > 40 }) < 40.1);
  });
});

describe('the obsidian strider', () => {
  const load = () => import('../src/game/strider.js');
  const world = (h, more = {}) => ({ floor: (x, y, z) => h(x, z), water: () => 0, bar: () => false, cliff: () => false, ready: () => true, look: 0, turn: 0, fwd: 1, gallop: true, spend: () => true, slope: (x, z, a) => (h(x + Math.sin(a) * 0.8, z + Math.cos(a) * 0.8) - h(x - Math.sin(a) * 0.8, z - Math.cos(a) * 0.8)) / 1.6, ...more });
  const ride = (M, secs, e, each) => { const b = { x: 0, y: e.floor(0, 0, 0), z: 0, rot: Math.PI }, m = M.mountStrider(b); let fell = false; for (let i = 0; i < secs * 60; i++) { const n = Math.ceil(Math.max(1, Math.abs(m.speed) / 60 / 0.15)); for (let k = 0; k < n; k++) M.striderStep(m, 1 / 60 / n, e); fell ||= m.air; each?.(m, b); } return { m, b, fell }; };
  const cliff = (x, z) => 5 + Math.min(24, Math.max(0, z - 20) * 6);
  it('runs at 11 m/s, and walks up a cliff of 80 degrees and down it again', async () => {
    const M = await load(); assert.ok(Math.abs(ride(M, 5, world(() => 5)).m.speed - 11) < 0.1); let steep = 0; const { m, fell } = ride(M, 30, world(cliff), (q) => { steep = Math.max(steep, q.nose); }); assert.ok(m.y > 28.9 && m.z > 30 && !fell, `${m.y} ${m.z}`); assert.ok(steep > 1.1, `${steep}`); assert.ok(M.level(m));
    const back = ride(M, 30, world((x, z) => 34 - cliff(x, z))); assert.ok(back.m.y < 5.2 && back.m.z > 30 && !back.fell, `${back.m.y} ${back.fell}`);
  });
  it('takes mana by how fast and how steeply it goes, and crawls without', async () => {
    const M = await load(); let flat = 0, up = 0; ride(M, 10, world(() => 5, { spend: (n) => { flat += n; return true; } })); ride(M, 10, world((x, z) => z, { spend: (n) => { up += n; return true; } })); assert.ok(Math.abs(flat - 15) < 0.5 && up > flat * 1.4, `${flat} ${up}`);
    assert.ok(Math.abs(ride(M, 5, world(() => 5, { spend: () => false })).m.speed - M.STRIDER.crawl) < 0.1); assert.ok(ride(M, 60, world(cliff, { spend: () => false })).m.y > 8, 'even up a cliff');
  });
  it('wades to 3 m on longer legs, no deeper, and lands on its feet', async () => {
    const M = await load(); const { m } = ride(M, 5, world(() => 0, { water: () => 2.5 })); assert.ok(m.z > 40 && m.deep > 1.6); assert.ok(ride(M, 5, world(() => 0, { water: (x, z) => (z > 20 ? 5 : 0) })).m.z <= 20); assert.ok(ride(M, 6, world((x, z) => (z > 20 ? 0 : 9))).fell);
  });
  it('keeps its standing feet where they were put, three at a time, and its legs whole', async () => {
    const M = await load(), h = (x, z) => 5 + Math.sin(z * 0.4) * 0.5, s = M.newLegs(), foot = (x, y, z) => h(x, z); let fewest = 6, steps = 0, slid = 0, was = null, worst = 0;
    ride(M, 8, world(h), (m, b) => {
      steps += M.walkLegs(s, b, 1 / 60, { v: m.speed, high: M.STRIDER.stand, foot }); fewest = Math.min(fewest, s.feet.filter((f) => !f.up).length);
      s.feet.forEach((f, i) => { if (was && !f.up && !was[i].up) slid = Math.max(slid, Math.hypot(f.x - was[i].x, f.z - was[i].z)); if (!f.up) assert.ok(Math.abs(f.y - h(f.x, f.z)) < 1e-6); }); was = s.feet.map((f) => ({ ...f }));
      M.joints(s, b).forEach(([H, K, T], i) => { assert.ok(Math.abs(Math.hypot(...H.map((c, j) => c - K[j])) - M.LEGS.thigh) < 1e-6 && Math.abs(Math.hypot(...K.map((c, j) => c - T[j])) - M.LEGS.shin) < 1e-6); assert.ok(K[1] > H[1], 'the knee is up'); if (m.speed > 10) worst = Math.max(worst, Math.hypot(T[0] - s.feet[i].x, T[1] - s.feet[i].y, T[2] - s.feet[i].z)); });
    });
    assert.ok(fewest >= 2, `${fewest}`); assert.ok(slid < 1e-9 && steps > 60, `${slid} ${steps}`); assert.ok(worst < 0.3, `${worst}`); const data = new Float32Array(72); assert.equal(M.packLegs(M.joints(s, { x: 0, y: 5, z: 0, rot: 0 }), 1, data, 0), 72); assert.ok(data.every(Number.isFinite));
  });
  it('does not stay on a cliff when its rider is gone', async () => {
    const M = await load(), { m, b } = ride(M, 5, world(cliff)); assert.ok(!M.level(m)); M.parkStrider(m, cliff); assert.ok(b.y <= 5.01 && b.z < 20 && b.nose === 0, `${b.y} ${b.z}`); const f = ride(M, 1, world(() => 5)), z = f.m.z; M.parkStrider(f.m, () => 5); assert.equal(f.b.z, z);
  });
  it('folds its legs when left, and then keeps still', async () => {
    const M = await load(), b = { x: 0, y: 5, z: 0, rot: 0.4 }, s = M.newLegs(), foot = () => 5; for (let i = 0; i < 90; i++) M.walkLegs(s, b, 1 / 60, { v: 6, high: 0.65, foot }); for (let i = 0; i < 180; i++) M.walkLegs(s, b, 1 / 60, { foot }); assert.ok(s.rise < 0.01 && s.feet.every((f) => !f.up)); const p = s.phase; M.walkLegs(s, b, 1 / 60, { foot }); assert.equal(s.phase, p);
  });
});

describe('the flying carpet', () => {
  const load = () => import('../src/game/carpet.js');
  const flat = { under: () => 5, bar: () => false, ready: () => true, rain: 0, fwd: 0, turn: 0, look: 0, tilt: 0, rise: 0, gallop: false, more: () => 0 };
  const fly = (M, secs, e, m = null, each) => { m ||= M.mountCarpet({ x: 0, y: 5.3, z: 0, rot: Math.PI, dew: 1 }); let landed = false; for (let i = 0; i < secs * 60; i++) { landed ||= M.carpetStep(m, 1 / 60, { ...flat, ...e }).landed; each?.(m); } return [m, landed]; };
  it('goes at 14 m/s, up where you look, no higher than 40 m, and stays where it is left', async () => {
    const M = await load(); let [m] = fly(M, 6, { fwd: 1, gallop: true }); assert.ok(Math.abs(m.speed - 14) < 0.2, `${m.speed}`); [m] = fly(M, 4, { fwd: 1, gallop: true, tilt: 0.6 }, m); assert.ok(m.y > 18, `${m.y}`); const { y } = m; [m] = fly(M, 4, {}, m); assert.ok(Math.abs(m.y - y) < 3 && m.speed < 0.1); m.b.dew = 1; [m] = fly(M, 25, { rise: 1 }, m); assert.ok(m.y > 40 && m.y < 45.5, `${m.y}`); [m] = fly(M, 20, { rise: -1 }, m); assert.ok(m.y < 5.4 && m.y > 5.2, `${m.y}`);
  });
  it('drinks a drop in 80 seconds at full speed, far less hanging still, and sinks without', async () => {
    const M = await load(); let took = 0; const more = () => (took++, 1); const [m] = fly(M, 200, { fwd: 1, gallop: true, tilt: 0.2, more }); assert.equal(took, 2); m.b.dew = 1; fly(M, 80, { }, m); assert.ok(m.b.dew > 0.65 && m.b.dew < 0.75, `${m.b.dew}`);
    m.b.dew = 0; const { y } = m; fly(M, 3, { fwd: 1, gallop: true }, m); assert.ok(m.y < y - 6 && m.speed < 3); fly(M, 30, {}, m); assert.ok(m.y > 5 && m.y < 5.4); assert.ok(ITEMS.spirit_dew); assert.equal(M.dewOf({}), 0);
  });
  it('is grounded by rain, and flies again once dry', async () => {
    const M = await load(); const [m] = fly(M, 5, { rise: 1 }); assert.ok(m.y > 15); fly(M, 20, { rain: 1, fwd: 1, gallop: true, rise: 1 }, m); assert.ok(M.grounded(m) && m.y < 5.4 && m.speed < 3); fly(M, 8, {}, m); assert.ok(!M.grounded(m)); fly(M, 4, { rise: 1 }, m); assert.ok(m.y > 12);
  });
  it('rises over a cliff and trees in its way, but not through a wall or a ward', async () => {
    const M = await load(), h = (z) => (z > 60 ? 25 : 5), e = { under: (x, y, z) => h(z), bar: (x, y, z) => y < h(z), fwd: 1, gallop: true }; let hit = 0; const [m] = fly(M, 14, e, null, (q) => { if (q.y < h(q.z)) hit++; }); assert.ok(m.z > 80 && m.y > 25, `${m.z} ${m.y}`); assert.equal(hit, 0);
    assert.ok(fly(M, 14, { fwd: 1, gallop: true, ready: (x, z) => z < 50 })[0].z < 50); assert.ok(fly(M, 14, { fwd: 1, gallop: true, bar: (x, y, z) => z > 50 && z < 51 })[0].z < 50);
  });
  it('comes down when told, and drops when you are struck', async () => {
    const M = await load(); const [m] = fly(M, 4, { rise: 1 }); const rise = (bitten) => { const [q] = fly(M, 0.2, {}); for (let i = 0; i < 6; i++) { if (bitten && !M.outOfReach(q.y, 5)) M.buffet(q, 12); fly(M, 0.5, { rise: 1 }, q); } return q.over; }; assert.ok(rise(true) > 3.5 && rise(true) < rise(false) * 0.7, `a pack cannot hold it down ${rise(true)} ${rise(false)}`); M.buffet(m, 20); const { y } = m; fly(M, 0.3, {}, m); assert.ok(m.y < y - 0.5); m.down = true; const [, landed] = fly(M, 12, {}, m); assert.ok(landed && !m.down); const [n] = fly(M, 4, { rise: 1 }); M.parkCarpet(n, () => 5); assert.ok(Math.abs(n.b.y - 5.3) < 1e-9);
  });
  it('is above the reach of what stands below, and harder to notice', async () => {
    const M = await load(); assert.ok(!M.outOfReach(6, 5) && M.outOfReach(12, 5, 1.5) && !M.outOfReach(4, 5)); assert.equal(M.farFrom(10, 5, 5), 10); assert.ok(M.farFrom(10, 35, 5) > 28);
  });
});

describe('how dangerous the land is', () => {
  it('is quiet where you first come ashore, and grows with every ring', async () => {
    const { MENACE, menace } = await import('../src/game/encounters.js'), { RING_R, ringMid } = await import('../src/world/rings.js'), at = (dist, dominant = 'north') => ({ dist, dominant });
    for (const what of ['packs', 'nests', 'lone', 'cats']) {
      let was = 0; for (let d = RING_R[0]; d < RING_R[3]; d += 200) { const v = menace(what, at(d)); assert.ok(v >= was - 1e-9 && v <= 1, `${what} ${d}`); was = v; }
      assert.equal(menace(what, at(RING_R[0])), MENACE[what][0]); assert.ok(menace(what, at(ringMid(1))) < 0.65 && menace(what, at(ringMid(1))) < menace(what, at(ringMid(2)))); assert.ok(Math.abs(menace(what, at(ringMid(3))) - MENACE[what][3]) < 1e-9);
      assert.ok(menace(what, at(3000, 'warzone')) > menace(what, at(3000)) && menace(what, at(25000, 'warzone')) <= 1);
    }
  });
});

describe('trained animals', () => {
  it('are not shot by turrets, drones or imps while wild and peaceful, or while you win them over', () => {
    const f = (o) => ({ kind: 'wolf', ai: { state: 'chase' }, ...o });
    for (const state of ['chase', 'telegraph', 'lunge', 'recover']) assert.ok(fairGame(f({ ai: { state } })), state);
    assert.ok(fairGame(f({ kind: 'leopard', trust: 0, calm: 0 })));
    for (const o of [{ ai: null }, { ai: { state: 'return' } }, { dead: true }, { calm: 5, trust: 1 }]) { assert.ok(!hunting(f(o)), JSON.stringify(o)); assert.ok(!fairGame(f(o)), JSON.stringify(o)); }
    assert.ok(hunting(f({ trust: 1 })) && !fairGame(f({ trust: 1 })), 'fed once, and after you again'); assert.ok(!fairGame(f({ kind: 'deer' })));
  });
  const wild = (kind = 'wolf', o = {}) => ({ id: `${kind}1`, kind, hp: 20, maxHp: 85, ai: { yaw: 0 }, sz: 1, sd: 0.4, ...o }), land = { dry: () => true, ground: () => 2, stop: (x, y, z, nx, nz) => [nx, nz], bite() {} };
  const run = (pets, secs, o = {}) => { const e = { ...land, dt: 1 / 30, x: 0, z: 0, ashore: true, foes: [], ...o }; for (let i = 0; i < secs * 30; i++) { o.each?.(e, i / 30); pets.step(e); } };
  it('come over only when worn down', () => {
    assert.ok(canTame(wild())); assert.ok(!canTame(wild('wolf', { hp: 80 })) && !canTame(wild('deer')) && !canTame(wild('wolf', { dead: true })) && !canTame(wild('wolf', { ai: null })));
    assert.match(offerText(wild('wolf', { trust: 1 })), /1\/3/); assert.match(offerText(wild('leopard', { hp: 85 })), /down/); assert.equal(offerText(wild('deer')), '');
    for (const k in TAME) assert.ok(FAUNA[k]);
  });
  it('follow, keep a post, go round what they cannot cross, and catch up', () => {
    const pets = createPets(), p = pets.add(wild(), 20, 2, 0); assert.ok(p.name && !createPets([]).list.length);
    run(pets, 6); assert.ok(Math.hypot(p.x, p.z) < 4, `${p.x} ${p.z}`);
    assert.equal(pets.order(p), 'guard'); const at = [p.x, p.z]; run(pets, 8, { x: 40 }); assert.ok(Math.hypot(p.x - at[0], p.z - at[1]) < 1.5);
    pets.order(p); run(pets, 0.1, { x: 90 }); assert.ok(Math.hypot(p.x - 90, p.z) < 5, 'catches up'); run(pets, 1, { x: 0, ashore: false }); assert.ok(p.x > 50, 'but not on to a boat');
    p.x = 20; p.z = 0; run(pets, 12, { stop: (x, y, z, nx, nz) => (nx < 10 && x >= 10 ? [x, z] : [nx, nz]) }); assert.ok(p.x < 10, 'a closed door does not keep it from you for good');
  });
  it('fight what comes, unless starving, and grow stronger', () => {
    const pets = createPets(), p = pets.add(wild(), 1, 2, 0); p.hp = p.maxHp; const foe = { x: 12, z: 0, r: 0.7, hp: 100, dead: false }, far = { x: 60, z: 0, r: 0.7, dead: false };
    const bite = (f, n, q) => { f.hp -= n; if (f.hp <= 0) { f.dead = true; pets.won(q); } };
    p.fed = 0; run(pets, 5, { foes: [foe, far], bite }); assert.equal(foe.hp, 100); pets.feed(p); run(pets, 12, { foes: [foe, far], bite }); assert.ok(foe.dead && far.hp === undefined); assert.equal(p.kills, 1); assert.ok(p.maxHp > TAME.wolf.hp);
    p.kills = 500; assert.equal(might(p), 2); assert.ok(pets.hurt(p, 9999) && p.down && !pets.hurt(p, 5)); const x = p.x; run(pets, 3, { x: 20 }); assert.equal(p.x, x); pets.dawn(); assert.ok(!p.down && p.hp > 0);
  });
  it('are fed, saved, and defend a base in a raid nobody sees', () => {
    const pets = createPets(), p = pets.add(wild('leopard'), 3, 2, 3); assert.ok(pets.wants(p)); assert.match(pets.hint(p, true), /Feed/); pets.feed(p); pets.feed(p); pets.feed(p); assert.ok(!pets.wants(p)); assert.match(pets.hint(p, true), /Guard Here/);
    assert.equal(pets.guards(0, 0, 9).length, 0, 'one that follows you is with you'); pets.order(p); assert.equal(pets.guards(0, 0, 9).length, 1); assert.equal(pets.guards(300, 0, 9).length, 0);
    const q = createPets(JSON.parse(JSON.stringify(pets.export()))); assert.deepEqual(q.export(), pets.export()); assert.equal(createPets([{ kind: 'dragon', x: 0, z: 0 }, null, ...Array(9).fill({ kind: 'wolf', x: 0, z: 0 })]).list.length, MAX_PETS);
    const plan = { x: 0, z: 0, r: 9, ring: 1, cap: 3, broken: 0, sx: 30, sz: 0, force: ['goblin_brute', 'goblin_grunt', 'goblin_grunt'].map((id) => ({ id, stars: 0 })) };
    const walls = Array.from({ length: 9 }, (_, i) => ({ id: `w${i}`, type: 'wall', x: i - 4, y: 2, z: 0, rot: 0, matTier: 'wood', hp: 100 })), r = reckon(plan, plan.force, walls, () => false, () => 0.5, pets.strength(pets.guards(0, 0, 9)));
    assert.ok(r.stopped > 0); assert.match(report(r, 'here'), /your animals stopped/i); pets.pass(5000); assert.equal(p.fed, 0); assert.equal(pets.guards(0, 0, 9).length, 0, 'nor does one that starves');
  });
  it('can be let go, and walk off for good', () => {
    const pets = createPets(), p = pets.add(wild(), 3, 2, 0), q = pets.add(wild('leopard'), 0, 2, 3); p.hp = p.maxHp; p.down = true; assert.ok(!pets.release(p)); p.down = false; assert.match(pets.hint(p, true), /\[X\] Let Go/);
    assert.ok(pets.release(p)); assert.deepEqual(pets.export().map((o) => o.id), [q.id], 'not kept in a save'); const foe = { x: 4, z: 0, r: 0.5, hp: 50, dead: false }; let bites = 0;
    run(pets, 3, { foes: [foe], bite: (f, n, by) => { if (by === p) bites++; } }); assert.ok(Math.hypot(p.x, p.z) > 15 && !bites); assert.equal(pets.list.length, 2);
    run(pets, 6); assert.deepEqual(pets.list, [q]); assert.ok(p.gone); assert.ok(pets.add(wild(), 1, 2, 1) && pets.list.length === 2, 'its place is free');
  });
  it('are turned on by what they bite, for a while', () => {
    const m = {}, p = { x: 3, z: 0 }; turnOn(m, p, 5, () => 0.9); assert.equal(quarry(m, 0, 0, 0.1, 14), null); turnOn(m, p, 5, () => 0.1); assert.equal(quarry(m, 0, 0, 0.1, 14), p);
    assert.equal(quarry(m, 40, 0, 0.1, 14), null); p.down = true; assert.equal(quarry(m, 0, 0, 0.1, 14), null); p.down = false; p.gone = true; assert.equal(quarry(m, 0, 0, 0.1, 14), null); p.gone = false; assert.equal(quarry(m, 0, 0, 5, 14), null, 'then it is over');
  });
  it('draw the enemy off you', () => {
    let x = 0; while ([[-8, 0], [8, 0], [0, 8], [0, -8]].some(([a, c]) => landH(x + a, c) < 2 || Math.abs(landH(x + a, c) - landH(x, 0)) > 2)) { x += 20; assert.ok(x < 20000); }
    const player = createPlayer(); let me = 0, pet = 0; player.takeDamage = () => { me++; };
    const ai = createCombatAI({ device: { createBuffer: () => ({}) }, queue: { writeBuffer() {} }, BU: {}, player, playSfx() {}, onDamageFlash() {}, onPet: () => { pet++; } });
    const m = ai.spawnDynMob('goblin_brute', x + 5, 0, 1, null, 0); m.rangedCd = 99; m.foe = { x: x + 6, z: 1, down: false }; m.foeT = 8;
    for (let i = 0; i < 180; i++) ai.tick({ dt: 1 / 30, tNow: i / 30, px: x, py: landH(x, 0) + 1.6, pz: 0, vx: 0, vz: 0, canAggro: true, ciP: 0, cjP: 0, chunks: new Map(), ckey: (a, b) => `${a},${b}` });
    assert.equal(me, 0); assert.ok(pet >= 2); m.foe.down = true; for (let i = 0; i < 180; i++) ai.tick({ dt: 1 / 30, tNow: i / 30, px: x, py: landH(x, 0) + 1.6, pz: 0, vx: 0, vz: 0, canAggro: true, ciP: 0, cjP: 0, chunks: new Map(), ckey: (a, b) => `${a},${b}` }); assert.ok(me > 0);
  });
});

describe('loot left in a glowing chest', () => {
  const on = { landH: (x) => 5 + x * 0.1 }, two = { raw_meat: 3, hide: 2 };
  it('waits a day, shared by what falls together, and is gone after', () => {
    const l = createLoot(undefined, on); assert.equal(LASTS, 720); assert.ok(AT_HAND > 5); assert.equal(l.drop(0, 5, 0, {}), null); assert.equal(l.drop(0, 5, 0, { nonsense: 3 }), null);
    const c = l.drop(0, 5, 0, two); l.tick(700); assert.equal(timeLeft(c), 'under a minute'); assert.equal(l.drop(1, 5, 1, { hide: 1 }), c); assert.deepEqual(c.items, { raw_meat: 3, hide: 3 }); assert.equal(timeLeft(c), '12 min');
    const d = l.drop(30, 8, 0, two); assert.equal(l.list.length, 2); l.tick(400); l.drop(30, 8, 0, two); l.tick(400); assert.deepEqual(l.list, [d]); l.tick(400); assert.equal(l.list.length, 0);
    for (let i = 0; i < MAX_CHESTS + 5; i++) { l.drop(i * 10, 5, 0, two); l.tick(1); } assert.equal(l.list.length, MAX_CHESTS); assert.equal(l.list[0].x, 50, 'the oldest make room');
  });
  it('is found by looking at it, and keeps what does not fit', () => {
    const l = createLoot(undefined, on), c = l.drop(0, 5, -3, two); assert.equal(l.onRay([0, 5.3, 0], [0, 0, -1], 4.5).c, c); assert.equal(l.onRay([0, 5.3, 0], [0, 0, 1], 4.5), null); assert.equal(l.onRay([0, 5.3, 0], [0, 0, -1], 2), null);
    assert.deepEqual(l.take(c, (id, n) => (id === 'hide' ? n - 1 : 0)), [['raw_meat', 3], ['hide', 1]]); assert.deepEqual(c.items, { hide: 1 }); assert.equal(l.list.length, 1);
    assert.deepEqual(l.take(c, () => 0), [['hide', 1]]); assert.equal(l.list.length, 0);
  });
  it('floats, shines, and is kept in a save', () => {
    const l = createLoot(undefined, { landH: () => -8 }), lights = []; l.drop(0, -8, 0, two); l.drop(40, -20, 0, two, true); l.drop(500, -8, 0, two);
    assert.equal(l.pack([0, 2, 0], 1, () => 0.3, (...a) => lights.push(a)), 2); assert.equal(lights.length, 2); assert.ok(Math.abs(l.list[0].at - 0.15) < 1e-9); assert.equal(l.list[1].at, -20); assert.ok(l.data[11] < -3 && l.data.subarray(0, 24).every(Number.isFinite));
    l.tick(100); const q = createLoot(JSON.parse(JSON.stringify(l.export())), on); assert.deepEqual(q.export(), l.export()); assert.equal(createLoot([null, { x: 1 }, { x: 0, y: 0, z: 0, left: 50, items: { nonsense: 2 } }], on).list.length, 0);
  });
});

describe('distilling', () => {
  const still = (recipe, inBuf) => { const b = { id: 'al', type: 'alembic', x: 0, y: 5, z: 0, rot: 0 }; Object.assign(ensureMachineState(b), { recipe, inBuf }); return b; };
  const run = (b, secs) => { for (let i = 0; i < secs * 10; i++) tickFactory([b], 0.1); };
  it('takes time and wood, and no electricity', () => {
    assert.ok(unwired('alembic') && unwired('ash_retort') && !unwired('smelter') && !unwired('trip_hammer'));
    const b = still('d_frost', { frostroot: 7, wood: 2 }); run(b, 7); assert.ok(!b.state.outBuf.ess_frost && b.state.progress > 0.5); run(b, 12); assert.deepEqual([b.state.outBuf, b.state.inBuf], [{ ess_frost: 2 }, { frostroot: 1 }]);
    const cold = still('d_frost', { frostroot: 9 }); run(cold, 20); assert.deepEqual(cold.state.outBuf, {}, 'no fire without wood');
    const old = { id: 'o', type: 'alembic', x: 0, y: 5, z: 0, rot: 0, state: { recipe: null, progress: 0, inBuf: {}, outBuf: {}, items: [] } }; run(old, 1); assert.deepEqual(old.state.outBuf, {}, 'one from an older save');
  });
  it('gives back what the next thing has no use for', () => {
    const b = still('d_frost', { frostroot: 5, wood: 2 }); setRecipe(b, 'd_ember'); assert.deepEqual([b.state.recipe, b.state.inBuf, b.state.outBuf], ['d_ember', { wood: 2 }, { frostroot: 5 }]); setRecipe(b, 'nonsense'); assert.equal(b.state.recipe, 'd_ember');
  });
  it('gives every region a plant to distil, and every essence a draught', () => {
    for (const h of HERBS) assert.ok(MACHINE_RECIPES.alembic.some((r) => r.in[h.item] && r.in.wood), h.item);
    for (const r of MACHINE_RECIPES.alembic) for (const id of Object.keys(r.out)) assert.ok(ALCHEMY_RECIPES.some((a) => a.cost[id]), id);
  });
  it('makes draughts that halve one kind of harm and cure it', () => {
    for (const [id, type, fx] of [['pot_fireward', 'fire', 'burn'], ['pot_coldward', 'ice', 'chill'], ['pot_insulated', 'electric', 'shock'], ['pot_antivenom', 'poison', 'poison']]) {
      const lost = (drink) => { const p = createPlayer(); p.addItem(id, 1); if (drink) { p.state.fx = { [fx]: { rem: 3, pool: 5, rest: 0 } }; p.state.actionCooldown = 0; assert.ok(p.useItem(id)); assert.ok(!p.state.fx[fx], id); assert.equal(p.countItem(id), 0); } p.state.health = 100; p.takeDamage(40, '', type); return 100 - p.state.health; };
      assert.ok(Math.abs(lost(true) - lost(false) / 2) < 0.6, id);
    }
    const t = createPlayer(); t.addItem('tonic_resin', 1); t.state.actionCooldown = 0; assert.ok(t.useItem('tonic_resin')); t.state.health = 100; t.takeDamage(40, '', 'electric'); assert.ok(Math.abs(100 - t.state.health - 28) < 0.6, 'the campfire kind does less'); assert.equal(COOKING_RECIPES.find((r) => r.out === 'tonic_resin').tier, 1);
    const p = createPlayer(); p.addItem('pot_cordial', 1); p.useItem('pot_cordial'); assert.equal(p.state.foodBuffs.med.buff.hpRegen, 2);
  });
});

describe('setting out in any direction', () => {
  // all that the starting islands hold: no sinew, copper or resin but what washes up
  const isles = new Set(['frond', 'stone', 'fiber', 'feather', 'wood', 'raw_meat', 'hide', 'bone', 'berries', 'coconut', 'papaya', 'latex', 'mango', 'macadamia', 'raw_fish', 'mana_shard', ...SHELL_ITEMS]);
  for (let i = 0; i < 6; i++) for (const r of [...RECIPES.filter((q) => q.at !== 'bench'), ...COOKING_RECIPES.filter((q) => q.tier === 1)]) if (Object.keys(r.cost).every((id) => isles.has(id))) isles.add(r.out);
  const from = (goods, slot) => AUG_LIST.filter((a) => a.slot === slot && costsOf(a).some((c) => Object.keys(c).every((id) => goods.has(id))));
  it('has armor for every place on the body, a shield and all four treatments on the starting islands', () => {
    for (const slot of ['head', 'body', 'legs', 'feet', 'offhand']) assert.ok(from(isles, slot).length, slot);
    for (const id of ['coat_latex', 'coat_lime', 'coat_wax', 'coat_bone', 'tonic_resin']) assert.ok(isles.has(id), id);
    for (const a of AUG_LIST) for (const c of costsOf(a)) for (const id in c) assert.ok(ITEMS[id], `${a.id} ${id}`);
    const pap = FRUITS.find((f) => f.id === 'papaya'); assert.ok(pap.sap[0] === 'latex' && pap.home === 'isles');
  });
  it('gives each land better armor for the head and body out of its own goods', () => {
    const lands = { north: ['ore_iron', 'coal', 'steel_plate', 'mech_frame'], south: ['silicon', 'optic_chip'], west: ['void_salt', 'brimstone_crystal'], east: ['spirit_dew', 'resin', 'root_heart'] };
    for (const [land, own] of Object.entries(lands)) {
      const goods = new Set([...isles, 'copper_ingot', 'copper_wire', 'mana_core', 'sinew', ...own]);
      for (const slot of ['head', 'body']) assert.ok(from(goods, slot).some((a) => !a.soft), `${land} ${slot}`);
      assert.ok(costsOf(PIECE_MAP.alembic).some((c) => Object.keys(c).every((id) => goods.has(id))), `${land}: an alembic`);
    }
    const south = new Set([...isles, 'copper_ingot', 'copper_wire', ...lands.south]); for (const id of ['arm_servo_greaves', 'arm_mag_boots', 'oh_aegis', 'ring_faraday']) assert.ok(from(south, AUGMENTS[id].slot).includes(AUGMENTS[id]), id);
  });
  it('puts one treatment at a time on soft armor, for as many pieces as are worn', () => {
    const p = createPlayer(), s = p.state, res = (t) => +(s.augBonuses.resist[t] || 0).toFixed(3), use = (id) => { s.actionCooldown = 0; return p.useItem(id); };
    p.addItem('coat_latex', 2); p.addItem('coat_lime', 1); assert.ok(!use('coat_latex')); assert.equal(p.countItem('coat_latex'), 2, 'bare skin keeps it in the pack');
    for (const [id, n] of [['frond', 11], ['fiber', 30], ['hide', 8]]) p.addItem(id, n);
    assert.ok(p.craftAugment('arm_frond_hood')); assert.ok(use('coat_latex')); assert.equal(res('electric'), +(0.05 + 0.35 / 3).toFixed(3));
    assert.ok(p.craftAugment('arm_hide_vest'), 'without sinew'); assert.equal(p.countItem('hide'), 3); assert.ok(p.craftAugment('arm_frond_skirt')); assert.equal(res('electric'), 0.45);
    assert.ok(!use('coat_latex')); assert.equal(p.countItem('coat_latex'), 1, 'not twice');
    const q = createPlayer(); q.loadState(JSON.parse(JSON.stringify(p.exportState()))); assert.equal(q.state.coat, 'coat_latex'); assert.equal(+q.state.augBonuses.resist.electric.toFixed(3), 0.45);
    assert.ok(use('coat_lime')); assert.equal(res('fire'), 0.35); assert.equal(res('electric'), 0.1); assert.deepEqual(coatResist(ITEMS.coat_lime, { body: 'arm_plate_cuirass' }), {});
  });
});

describe('weapon oils', () => {
  const foe = (kind) => ({ kind, type: 'dynMob', hp: 1000, maxHp: 1000 });
  const oils = Object.values(ITEMS).filter((i) => i.kind === 'oil');
  it('are brewed from the essences, one of each kind', () => {
    assert.deepEqual(oils.map((o) => o.oil).sort(), ['fire', 'ice', 'poison']);
    for (const o of oils) { const r = ALCHEMY_RECIPES.find((a) => a.out === o.id); assert.ok(r.cost.spirits && Object.keys(r.cost).some((c) => c.startsWith('ess_')), o.id); for (const c in r.cost) assert.ok(ITEMS[c], c); }
  });
  it('go on hand weapons only', () => {
    for (const id of ['axe', 'copper_sword', 'bone_spear', 'stone_club', 'torch']) assert.ok(takesOil(ITEMS[id]), id);
    for (const id of ['hands', 'bucket', 'hammer', 'sling', 'hunter_bow', 'laser_rifle', 'staff', 'wand_verdant_dew', 'berries']) assert.ok(!takesOil(ITEMS[id]), id);
  });
  it('add their share, as each creature takes it, and what it leaves behind', () => {
    for (const [type, fx] of [['fire', 'burn'], ['ice', 'chill'], ['poison', 'poison']]) {
      const m = foe('wolf'), h = oilHit({ type }, ITEMS.axe, m, 100); assert.equal(h.dmg, Math.round(100 * OIL_SHARE * dmgMult('wolf', type)), type); assert.deepEqual(afflicted(m), [fx]);
    }
    const jack = foe('scrap_jack'), h = oilHit({ type: 'poison' }, ITEMS.axe, jack, 100); assert.equal(h.dmg, 0); assert.match(h.note, /no effect/); assert.deepEqual(afflicted(jack), []);
    const m = foe('wolf'); assert.equal(oilHit(null, ITEMS.axe, m, 100).dmg + oilHit({ type: 'fire' }, ITEMS.hunter_bow, m, 100).dmg, 0); assert.deepEqual(afflicted(m), []);
  });
  it('are used up, wear off, give way to another, and are kept in a save', () => {
    const p = createPlayer(), s = p.state, use = (id) => { p.addItem(id, 1); s.actionCooldown = 0; assert.ok(p.useItem(id)); assert.equal(p.countItem(id), 0); };
    use('oil_ember'); assert.equal(s.oil.type, 'fire'); use('oil_frost'); assert.equal(s.oil.type, 'ice');
    for (let i = 0; i < 100; i++) p.tick(1, {});
    const q = createPlayer(); q.loadState(JSON.parse(JSON.stringify(p.exportState()))); assert.equal(q.state.oil.type, 'ice'); assert.ok(Math.abs(q.state.oil.rem - 80) < 1);
    for (let i = 0; i < 81; i++) p.tick(1, {}); assert.equal(s.oil, null);
    for (const bad of [undefined, null, { id: 'berries', rem: 9 }, { id: 'oil_ember', rem: 'x' }, { id: 'oil_ember', rem: -1 }]) assert.equal(cleanOil(bad, ITEMS), null);
    assert.equal(cleanOil({ id: 'oil_ember', rem: 1e9 }, ITEMS).rem, 180);
  });
});

describe('sun and moon', () => {
  it('change places without a jump in the light', () => {
    const step = 1 / 720 / 30; let was = lightAt(0), turns = 0, most = 0;
    for (let t = step; t <= 1; t += step) {
      const l = lightAt(t); assert.ok(Math.abs(Math.hypot(...l.dir) - 1) < 1e-9 && l.dir[1] > 0.1);
      if (l.dir[0] * was.dir[0] + l.dir[1] * was.dir[1] + l.dir[2] * was.dir[2] < 0.9) { turns++; assert.ok(l.k < 0.01 && was.k < 0.01); }
      most = Math.max(most, Math.hypot(...l.dir.map((v, i) => v * l.k - was.dir[i] * was.k))); was = l;
    }
    assert.equal(turns, 2, 'at sunrise and sunset'); assert.ok(most < 0.02, `${most} in a 30th of a second`);
    assert.equal(lightAt(0.5).k, 1); assert.equal(lightAt(0).k, 1);
  });
});

describe('light shafts under water', () => {
  it('keep a distance that fits in 16 bits, and is past the edge of the sea', () => {
    const near = +readFileSync(new URL('../src/main.js', import.meta.url), 'utf8').match(/NEAR = ([\d.]+)/)[1], far = near / FARZ;
    assert.ok(far > 900 && far < 65504, `${far} m`);
    for (const w of [W_RAYS, W_POST]) assert.ok(w.includes(`g.fwd.w / max(`) && w.includes(`, ${FARZ})`) && !w.includes('1e-6)'));
  });
});

describe('a jammed belt', () => {
  it('runs again once what lies on it is taken off', () => {
    const at = (id, type, x) => { const b = { id, type, x, y: 0, z: 0, rot: 0 }; ensureMachineState(b); return b; };
    const crate = at('c', 'storage', 0), smelter = at('s', 'smelter', 12), belt = Object.assign(at('b', 'conveyor', 6), { fromId: 'c', toId: 's', length: 6, pts: [[3, 0, 0], [6, 0, 0], [9, 0, 0]] }), all = [crate, smelter, belt];
    smelter.state.recipe = 's_copper'; belt.state.items = [{ id: 'coal', t: 0.9 }, { id: 'coal', t: 0.6 }]; crate.state.outBuf = { ore_copper: 4 };
    const run = () => { for (let i = 0; i < 200; i++) tickFactory(all, 0.1); }; run();
    assert.ok(belt.state.items.some((i) => i.id === 'coal') && belt.state.items.some((i) => i.id === 'ore_copper') && !smelter.state.inBuf.ore_copper, 'the coal holds up the copper');
    const pack = {}, coal = belt.state.items.filter((i) => i.id === 'coal').length, got = takeOut(belt.state, (id, n) => { pack[id] = (pack[id] || 0) + n; return 0; });
    assert.deepEqual(got, pack); assert.equal(got.coal, coal); assert.equal(belt.state.items.length, 0); crate.state.outBuf = { ore_copper: 4 }; run(); assert.ok(smelter.state.inBuf.ore_copper > 0);
  });
  it('keeps what does not fit in the pack', () => {
    const st = { outBuf: { wood: 5 }, items: [{ id: 'stone', t: 1 }, { id: 'coal', t: 0.5 }] };
    assert.deepEqual(takeOut(st, (id, n) => (id === 'wood' ? 2 : id === 'coal' ? n : 0)), { wood: 3, stone: 1 }); assert.deepEqual(st, { outBuf: { wood: 2 }, items: [{ id: 'coal', t: 0.5 }] });
  });
});

describe('touch controls', () => {
  it('are given gear by the console as well as things to carry', async () => {
    const { ITEMS } = await import('../src/game/items.js'), { readFileSync } = await import('node:fs'), src = readFileSync(new URL('../src/ui/devconsole.js', import.meta.url), 'utf8');
    assert.ok(src.includes('api.giveGear(id)')); for (const id of Object.keys(AUGMENTS)) assert.ok(!ITEMS[id], `${id} is both`);
    const p = createPlayer(); for (const [id, a] of Object.entries(AUGMENTS)) assert.ok(p.equipAugment(['ring', 'piercing', 'tattoo'].includes(a.slot) ? a.slot + '0' : a.slot, id), id);
  });
  it('reach the console from the menu, with commands to tap that it knows', async () => {
    const { QUICK } = await import('../src/ui/devconsole.js'), { readFileSync } = await import('node:fs'), read = (f) => readFileSync(new URL(f, import.meta.url), 'utf8'), src = read('../src/ui/devconsole.js'), page = read('../src/template.html');
    for (const q of QUICK) assert.ok(src.includes(`case '${q.split(' ')[0]}'`), q); for (const id of ['btn-console', 'dev-quick', 'dev-run', 'dev-close']) assert.ok(page.includes(`id="${id}"`), id);
  });
  it('walk where the thumb points, slower near the middle, and sprint further out', () => {
    assert.deepEqual(stick(3, -4), { f: 0, r: 0, fast: false }); assert.deepEqual(stick(0, -52), { f: 1, r: 0, fast: false });
    const half = stick(0, 26); assert.ok(Math.abs(half.f + 0.5) < 1e-9 && half.r === 0); assert.ok(stick(0, -90).fast && stick(0, -90).f === 1);
    const s = stick(60, -60); assert.ok(Math.abs(Math.hypot(s.f, s.r) - 1) < 1e-9 && s.f > 0 && s.r > 0, 'no faster aslant'); assert.equal(stick(52, -8).f, 0, 'nearly straight is straight');
  });
  it('are spoken of in hints by their names', () => {
    assert.equal(touchWords('[E] Pick Up · [LMB] Chop · [X] Let Go · [Need Axe]'), '[Act] Pick Up · [Use] Chop · Let Go · [Need Axe]');
    assert.equal(touchWords('Boarded Log Raft · Space Sail · W/S Row · A/D Steer · E Disembark'), 'Boarded Log Raft · Sail · Row · Steer · [Act] Disembark');
    assert.equal(touchWords('Driving Armored Tank · W/S Drive · A/D Steer · LMB Cannon · E Exit'), 'Driving Armored Tank · Drive · Steer · [Use] Cannon · [Act] Exit');
    assert.equal(touchWords('Harbour · E / Esc to close'), 'Harbour'); assert.equal(touchWords('E / Esc to close'), ''); assert.equal(touchWords('Press X again to let Rex go for good'), 'Tap Let Go again to let Rex go for good'); assert.equal(touchWords('Press [T] to switch'), 'Tap Material to switch');
  });
  it('throw a thing away only at the second tap on it, and never bare hands', () => {
    const b = createBin(); assert.ok(!b.tap('wood') && !b.tap('wood'), 'not while off');
    b.turn(); assert.ok(b.on && !b.tap('wood')); assert.equal(b.marked, 'wood'); assert.ok(!b.tap('stone'), 'another thing starts again'); assert.ok(!b.tap('wood')); assert.ok(b.tap('wood')); assert.equal(b.marked, '');
    assert.ok(!b.tap('hands') && !b.tap('hands')); b.tap('wood'); b.turn(false); b.turn(true); assert.ok(!b.tap('wood'), 'turning it off forgets');
  });
  it('let only finding your way about through while Info is on', () => {
    const el = (...is) => ({ closest: (q) => (q.split(', ').some((x) => is.includes(x)) ? {} : null) });
    for (const q of ['.info-btn', '.inv-tab', '.flt-btn', '#inv-close', '#mach-close', 'input']) assert.ok(letBy(el(q)), q);
    for (const q of ['.bag-item', '.cr-btn', '.m-btn', '#trash-zone', '.inv-slot']) assert.ok(!letBy(el(q)), q);
  });
  it('press buttons in lists as the finger lifts, unless it was scrolling', () => {
    const page = new EventTarget(), list = new EventTarget(), did = [], was = globalThis.addEventListener; globalThis.addEventListener = page.addEventListener.bind(page);
    try { onPress(list, (e) => e.it, (it) => did.push(it)); } finally { if (was) globalThis.addEventListener = was; else delete globalThis.addEventListener; }
    const ev = (on, type, o) => on.dispatchEvent(Object.assign(new Event(type), { button: 0, pointerId: 1, pointerType: 'touch', clientX: 0, clientY: 0, ...o }));
    ev(list, 'pointerdown', { it: 'a' }); assert.equal(did.length, 0); ev(page, 'pointerup', { clientY: 3 }); assert.deepEqual(did, ['a']);
    ev(list, 'pointerdown', { it: 'b' }); ev(page, 'pointerup', { clientY: 40 }); ev(list, 'pointerdown', { it: 'b' }); ev(page, 'pointercancel'); ev(page, 'pointerup'); assert.deepEqual(did, ['a'], 'a scroll is no press');
    ev(list, 'pointerdown', { it: 'c', pointerType: 'mouse' }); assert.deepEqual(did, ['a', 'c'], 'a mouse presses at once');
  });
  it('go on swinging and shooting while held, but not eating, pouring or building', () => {
    for (const id of ['hands', 'axe', 'hunter_bow', 'laser_rifle', 'staff']) assert.ok(goesOn(ITEMS[id]), id);
    for (const id of ['berries', 'bucket', 'hammer', 'oil_ember']) assert.ok(!goesOn(ITEMS[id]), id);
    assert.ok(!goesOn(undefined));
  });
});

describe('the screen settings', () => {
  it('brightens the dark places most and leaves black and white alone', () => {
    assert.ok(Math.abs(gammaOf(100) - 1 / 2.2) < 1e-9); const at = (x, p) => x ** gammaOf(p);
    for (const x of [0.02, 0.2, 0.7]) assert.ok(at(x, 160) > at(x, 100) && at(x, 100) > at(x, 60));
    for (const p of BRIGHT) assert.ok(at(0, p) === 0 && at(1, p) === 1);
    assert.deepEqual([undefined, 'x', 0, 999, '130'].map(brightOf), [100, 100, ...BRIGHT, 130]);
  });
  it('goes full screen when asked, comes back to it at Resume, and takes a held Esc for a no', async () => {
    const rig = (lock) => {
      const row = {}, btn = [{}, {}]; let changed; const doc = { fullscreenElement: null, addEventListener: (_, f) => { changed = f; }, exitFullscreen: async () => { doc.fullscreenElement = null; changed(); } };
      doc.documentElement = { requestFullscreen: async () => { doc.fullscreenElement = doc.documentElement; changed(); } };
      return { row, btn, doc, leave: () => { doc.fullscreenElement = null; changed(); }, s: initFullscreen(row, btn, doc, lock ? { keyboard: { lock: async () => {} } } : {}) };
    };
    for (const lock of [true, false]) {
      const r = rig(lock); await r.s.enter(); assert.ok(!r.doc.fullscreenElement, 'not unasked');
      r.btn[1].onclick(); assert.ok(r.doc.fullscreenElement); assert.equal(r.btn[1].className, 'on');
      r.leave(); await r.s.enter(); assert.equal(!!r.doc.fullscreenElement, !lock);
      r.btn[1].onclick(); r.btn[0].onclick(); assert.ok(!r.doc.fullscreenElement); assert.equal(r.btn[0].className, 'on');
    }
    const row = {}; initFullscreen(row, [{}, {}], { documentElement: {} }, {}).enter(); assert.ok(row.hidden, 'no button where it cannot be done');
  });
});

describe('Trees that fall and the bodies of the dead', () => {
  const nd = { id: 't', x: 10, y: 4, z: 0, h: 7, r: 0.6 }, inst = [10, 4, 0, 1, 0, 0, 0, 1, 14, 0.3, 0, 0];
  const top = (o, h) => { const p = qRot([o[4], o[5], o[6], o[7]], 0, h, 0); return [o[0] + p[0], o[1] + p[1], o[2] + p[2]]; };
  it('drops a tree away from whoever cut it, lets it lie, and is done with it', () => {
    const c = {}, shown = [], log = [];
    const f = createFelling({ ground: () => 4, blocked: () => false, show: (_, n, o) => shown.push(Float32Array.from(o)), gone: () => log.push('gone'), landed: (n, x) => log.push(x > 12 ? 'landed' : 'astray') });
    f.fell(c, nd, inst, 7, 0);
    let t = 0, hit = 0; while (f.live.length && t < 20) { f.update(1 / 60); t += 1 / 60; if (log.length === 1 && !hit) hit = t; }
    assert.deepEqual(log, ['landed', 'gone']); assert.ok(hit > 1 && hit < 4, `down after ${hit}`); assert.ok(t < 8, `gone after ${t}`);
    const far = shown.map((o) => top(o, 7)).reduce((a, b) => (b[0] > a[0] ? b : a));
    assert.ok(far[0] > 16 && Math.abs(far[2]) < 0.01, `its top reached ${far}`);
    for (const o of shown) { assert.ok(o.every(Number.isFinite)); assert.ok(Math.abs(Math.hypot(o[4], o[5], o[6], o[7]) - 1) < 1e-4); assert.ok(o[8] === 14); }
  });
  it('keeps falling the same way however the frames come', () => {
    const run = (dt) => { let t = 0, hit = 0; const f = createFelling({ ground: () => 4, blocked: () => false, show() {}, gone() {}, landed: () => { hit = t; } }); f.fell({}, nd, inst, 7, 0); while (f.live.length) { t += dt; f.update(dt); } return hit; };
    assert.ok(Math.abs(run(1 / 120) - run(1 / 20)) < 0.25);
  });
  it('turns aside from what is built, never towards you, and follows the slope', () => {
    const [x] = fallWay(nd, 7, 0, (a, b, z) => Math.abs(z) < 1); assert.ok(x > 0 && x < 0.95);
    assert.deepEqual(fallWay(nd, 7, 0, () => true).map(Math.round), [1, 0]);
    const up = restAngle(nd, 1, 0, (a) => 4 + (a - 10) * 0.5), flat = restAngle(nd, 1, 0, () => 4), down = restAngle(nd, 1, 0, (a) => 4 - (a - 10) * 0.5);
    assert.ok(up < flat && flat < Math.PI / 2 && down > Math.PI / 2 && down <= 2);
  });
  it('lets no more than a few fall at once, and forgets those whose land has gone', () => {
    let gone = 0, here = true; const f = createFelling({ ground: () => 4, blocked: () => false, show() {}, gone: () => gone++, loaded: () => here });
    for (let i = 0; i < MAX_FALLING + 3; i++) f.fell({}, nd, inst, 7, 0);
    assert.equal(f.live.length, MAX_FALLING); assert.equal(gone, 3); here = false; f.update(0.1); assert.equal(f.live.length, 0); assert.equal(gone, 3);
  });
  it('lays every raider down on the ground, and takes it away', () => {
    for (const [id, d] of Object.entries(MOB_DEFS)) {
      const m = { mobId: id, mesh: d.mesh, scale: d.scale, x: 0, y: 5 + (d.hoverY || 0), z: 0, yaw: 1, strafeDir: 1 }, b = layBody(m, d.fam); let at, last, n = 0;
      while ((at = stepBody(b, 1 / 30, () => 5)) && n < 400) { n++; last = at; assert.ok(at.code <= DYING && at.code > DYING - 1, id); assert.ok(at.q.every(Number.isFinite) && Number.isFinite(at.y), id); if (b.t > b.dur + 0.3 && b.t < b.dur + b.lie) assert.ok(at.y > 4.4 && at.y < 5 + 4 * d.scale, `${id} lies at ${at.y}`); }
      assert.ok(n > 40 && n < 260, `${id} lasts ${n}`); assert.ok(last.y < 5 + 3 * d.scale);
    }
  });
  it('knows which way an animal on its loop faces, moving or not', () => {
    for (const [kind, k] of [['deer', 0.72], ['wolf', 0.75], ['shoreCrab', 0.7]]) for (const spd of [0.1, -0.1]) for (let ta = 0; ta < 6.3; ta += 0.7) {
      const at = (a) => [5 + 9 * Math.cos(a), 3 + 9 * k * Math.sin(a)], [x, z] = at(ta), [x2, z2] = at(ta + spd * 0.01), d = loopYaw({ kind, ax: 5, az: 3, spd }, x, z) - Math.atan2(z2 - z, x2 - x);
      assert.ok(Math.cos(d) > 0.9999, `${kind} ${ta}`);
    }
  });
  it('knows how every wild animal falls, and turns it about where it stood', () => {
    for (const kind of Object.keys(FAUNA)) assert.ok(CARCASS[kind], kind);
    const c = layCarcass({ kind: 'deer', variant: 1, sz: 1.2, sd: 0.7 }, [50, 6, -20], 0.8), m0 = carcassMatrix(c, carcassAt(c)).m;
    const put = (m, x, y, z) => [0, 1, 2].map((r) => m[r] * x + m[4 + r] * y + m[8 + r] * z + m[12 + r]);
    assert.ok(Math.hypot(...put(m0, 51, 7, -20).map((v, i) => v - [51, 7, -20][i])) < 1e-3, 'nothing moves at first');
    c.t = 1.5; const m = carcassMatrix(c, carcassAt(c)).m, back = put(m, 50, 7.2, -20); assert.ok(back[1] < 6.6 && back[1] > 5.9, `its back is at ${back[1]}`);
    const hill = layCarcass({ kind: 'leopard', sz: 1, sd: 0.7 }, [0, 0, 0], 0, -1e9, (x, z) => 0.6 * x + 0.5 * z); hill.t = 1.5; const h = carcassMatrix(hill, carcassAt(hill)).m, base = put(h, 0, 0, 0);
    const nose = put(h, 1, 0.6, 0).map((v, i) => v - base[i]), foot = put(h, 0, -1, 0).map((v, i) => v - base[i]);
    assert.ok(Math.abs(nose[1] / Math.hypot(...nose) - 0.514) < 0.12, 'it keeps to the slope'); assert.ok(Math.abs(foot[1] - (0.6 * foot[0] + 0.5 * foot[2])) < 0.45, `legs along the ground: ${foot}`);
    for (const land of [(x, z) => 0.6 * x + 0.5 * z, (x, z) => 0.8 * Math.abs(z), (x, z) => -0.8 * Math.abs(z)]) for (const kind of ['leopard', 'deer', 'coconutCrab']) for (const sd of [0.2, 0.7]) {
      const b = layCarcass({ kind, sz: 1, sd }, [0, 0, 0], 0.4, -1e9, land); b.t = 1.5; const mid = put(carcassMatrix(b, carcassAt(b)).m, 0, kind === 'coconutCrab' ? 0.125 : 0.55, 0), over = mid[1] - land(mid[0], mid[2]);
      assert.ok(over > 0.1 && over < 0.75, `${kind} lies ${over} above the ground`);
    }
    c.t = 60; assert.equal(carcassAt(c), null);
    // a big coconut crab, killed in mid-leap: on its back, its shell (0.24 high) on the ground and not in the air above it
    const crab = layCarcass({ kind: 'coconutCrab', sz: 2.4, sd: 0.3 }, [5, 8, 5], 1, -1e9, () => 8), row = Float32Array.of(5, 3, 5, -1.5, 1, 0.9, 2.4, 0.3), out = new Float32Array(8);
    assert.ok(Math.abs(comeDown(crab, row, out)[3] + 1.5) < 1e-6 && Math.abs(out[5] - 0.9) < 1e-6); crab.t = 1.5; comeDown(crab, row, out); assert.equal(out[3], -1); assert.equal(out[5], 0); assert.equal(out[6], row[6]);
    const shell = put(carcassMatrix(crab, carcassAt(crab)).m, 5, 8 + 0.24 * 2.4, 5)[1]; assert.ok(shell > 7.8 && shell < 8.15, `its shell is at ${shell}`);
    const s = layCarcass({ kind: 'reefShark', sz: 1, sd: 0.2 }, [0, -5, 0], 0, -6); s.t = 5; assert.ok(Math.abs(carcassAt(s).dy + 0.7) < 1e-6, 'it comes to rest on the sea floor');
  });
});

describe('The sounds of doing things', () => {
  const { abs } = Math;
  it('has a sound for every one the game asks for', () => {
    const asked = new Set(), audio = readFileSync(new URL('../src/engine/audio.js', import.meta.url), 'utf8');
    const tones = new Set([...audio.matchAll(/kind === '(\w+)'/g)].map((m) => m[1]));
    for (const f of ['main.js', 'game/combatAI.js', 'game/moth.js']) for (const line of readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8').split('\n')) {
      for (const m of line.matchAll(/(?:playSfx|\bsfx)\(((?:[^()]|\([^()]*\))*)/g)) for (const q of m[1].split(', [')[0].replace(/[!=]== '\w+'/g, '').matchAll(/'(\w+)'/g)) asked.add(q[1]);
    }
    assert.ok(asked.size > 30, `${asked.size} found`);
    for (const k of asked) if (k !== 'wood' && k !== 'stone' && k !== 'steel') assert.ok(SOUNDS[k] || tones.has(k), `no sound "${k}"`);
    for (const n of [{ type: 'tree' }, { type: 'rock' }, { type: 'crystal' }, { type: 'fauna' }, { type: 'dynMob', fam: 'drone' }, { type: 'spawner' }]) { assert.ok(SOUNDS[struckSound(n)]); assert.ok(n.type === 'tree' || SOUNDS[endSound(n)]); }
    for (const m of BUILD_MATERIALS) assert.ok(SOUNDS[setSound(m.id)]);
  });
  it('makes each clean, even in loudness, starting at once and ending in silence, and no two alike', () => {
    for (const [k, { secs, n, gain, loop, call }] of Object.entries(SOUNDS)) {
      if (loop) continue;
      assert.ok(n > 1 && gain >= 0.2 && gain < 1.6, k);
      const all = Array.from({ length: n }, (_, i) => render(k, i));
      for (const d of all) {
        assert.ok(d.every(Number.isFinite) && peak(d) < 1 && peak(d) > 0.2, `${k} peaks at ${peak(d)}`);
        assert.ok(abs(d.length / RATE - secs) < 0.01 && peak(d.subarray(-40)) < 0.03, `${k} is cut off: ${peak(d.subarray(-40))}`);
        assert.ok(call || peak(d.subarray(0, 0.12 * RATE)) > 0.08, `${k} comes late`);
      }
      assert.ok(all[0].some((v, i) => abs(v - all[1][i]) > 0.05), `${k} is always the same`);
      assert.deepEqual(render(k, 0), all[0]);
    }
  });
  it('hears things from where they are', () => {
    const ear = [0, 0, 0], near = hear(ear, 0, [3, 0, 0]), far = hear(ear, 0, [40, 0, 0]);
    assert.ok(near.pan > 0.5 && hear(ear, 0, [-3, 0, 0]).pan < -0.5 && abs(hear(ear, 0, [0, 0, -5]).pan) < 0.01, 'facing north, east is to the right');
    assert.ok(hear(ear, Math.PI, [3, 0, 0]).pan < -0.5, 'and to the left when you turn round');
    assert.ok(near.loud > far.loud * 5 && near.cut > far.cut && far.loud > 0); assert.equal(hear(ear, 0, [900, 0, 0]).loud, 0);
    assert.ok(hear(ear, 0, [0, 0, 0]).loud > 0.9);
  });
  it('steps in time with your stride, lands from a fall, and is silent when you are set down elsewhere', () => {
    const walk = (v, secs, more = {}) => { const s = createSteps(), out = []; for (let t = 0; t < secs; t += 1 / 60) { const o = s(1 / 60, { x: v * t, y: 5, z: 0, up: 0, mode: 'walk', ...more }); if (o) out.push(o); } return out; };
    const slow = walk(4.4, 5), run = walk(9.2, 5);
    assert.ok(slow.length >= 10 && slow.length <= 14 && run.length > slow.length + 3 && run[0].loud > slow[0].loud, `${slow.length} ${run.length}`);
    assert.equal(walk(0, 5).length, 0); assert.equal(walk(4, 5, { mode: null }).length, 0); assert.equal(walk(4, 5, { up: 2 }).length, 0);
    assert.ok(walk(3, 5, { mode: 'swim' }).every((o) => o.what === 'stroke') && walk(3, 5, { mode: 'swim', under: true })[0].what === 'swish');
    const s = createSteps(), e = { x: 0, y: 5, z: 0, up: 0, mode: 'walk' }; s(1 / 60, e);
    for (let i = 1; i < 10; i++) s(1 / 60, { ...e, y: 5 - i * 0.1, up: 1 });
    const d = s(1 / 60, { ...e, y: 4 }); assert.equal(d.what, 'land'); assert.ok(d.loud > 0.5);
    assert.equal(s(1 / 60, { ...e, x: 500 }), null);
  });
  it('knows sand from grass, snow, rock, planks and shallow water', () => {
    const g = { built: null, over: 0, wet: -5, snow: false, cave: false, rock: false, y: 8, steep: 0.1, civ: 'neutral' }, is = (o, k) => assert.equal(surfaceOf({ ...g, ...o }), `step_${k}`);
    is({}, 'grass'); is({ y: 1.5 }, 'sand'); is({ wet: 0.3 }, 'wet'); is({ snow: true }, 'snow'); is({ y: 25 }, 'rock'); is({ steep: 1.2 }, 'rock'); is({ over: 1 }, 'rock'); is({ cave: true, y: -2 }, 'rock');
    is({ built: 'wood', over: 1 }, 'wood'); is({ built: 'stone' }, 'rock'); is({ built: 'steel' }, 'metal'); is({ civ: 'south' }, 'sand'); is({ civ: 'west' }, 'gravel');
    for (const k of ['sand', 'grass', 'gravel', 'rock', 'wood', 'metal', 'snow', 'wet']) assert.ok(SOUNDS[`step_${k}`]);
  });
});

describe('The living world to the ear', () => {
  const quiet = { day: 1, dawn: false, fair: 1, cold: 0, indoors: false, mobs: [], tree: () => [5, 5, 5], bird: () => ({ kind: 0, at: [9, 9, 9] }), beast: (k) => [k === 'wolf' ? 80 : 20, 0, 0], frogs: () => [3, 0, 3], owl: () => [5, 9, 5], fox: () => [20, 0, 9] };
  const listen = (more, secs = 600) => { let q = 7; const step = createCallers(() => (q = (q * 16807) % 2147483647) / 2147483647), n = {}; for (let t = 0; t < secs; t += 0.1) for (const [k, loud, at] of step(0.1, { ...quiet, ...more })) { assert.ok(SOUNDS[k] && loud > 0 && at.length === 3, k); n[k] = (n[k] || 0) + 1; } return n; };
  it('has birds by day, frogs, owls and wolves by night, and few of either in the rain or in a cave', () => {
    const day = listen({}), dawn = listen({ dawn: true }), night = listen({ day: 0 });
    assert.ok(day.song > 60 && dawn.song > day.song * 1.8 && day.gull > 50 && day.gobble > 10 && !day.howl && !day.frog && !day.owl, JSON.stringify(day));
    assert.ok(night.frog > 200 && night.owl > 8 && night.howl > 8 && night.howl < 50 && !night.song && !night.gull, JSON.stringify(night));
    assert.ok(!listen({ day: 0, cold: 1 }).frog); assert.deepEqual(listen({ fair: 0 }), {}); assert.deepEqual(listen({ indoors: true }), {});
    assert.deepEqual(listen({ tree: () => null, bird: () => null, beast: () => null }), {}, 'nobody there, nothing to hear');
  });
  it('gives raiders and robots a voice, at once when they see you', () => {
    const m = { fam: 'drone', x: 5, y: 2, z: 0, aggro: false }, step = createCallers(() => 0.5), s = { ...quiet, indoors: true, mobs: [m] };
    assert.deepEqual(step(0.1, s), []); m.aggro = true; assert.equal(step(0.1, s)[0][0], 'drone'); assert.deepEqual(step(0.1, s), []);
    assert.equal(listen({ indoors: true, mobs: [{ ...m, role: 'swoop' }] }).drone, undefined);
    for (const d of Object.values(MOB_DEFS)) assert.ok(SOUNDS[WAR[d.fam]], `${d.name} (${d.fam}) has no voice`);
    for (const t of [PAIN, FRIGHT, HUNT]) for (const k of Object.values(t)) assert.ok(SOUNDS[k], k);
    assert.equal(CRY.length, BIRDS.length); for (const k of CRY) assert.ok(!k || SOUNDS[k], k);
  });
  it('finds the sea and running water, and knows which way they are', () => {
    const go = (x, z, waterAt = () => null) => { const s = createSurvey({ landH: (px) => (px > 100 ? -3 : 5), waterAt }); let o; for (let i = 0; i < 20; i++) o = s.look(x, 7, z); return o; };
    const near = go(85, 0), far = go(-60, 0), none = go(-400, 0);
    assert.ok(near.shore > 0.7 && near.shoreX > 0.5 && Math.abs(near.shoreZ) < 0.1 && far.shore < 0.2 && far.shore > 0 && none.shore === 0, `${near.shore} ${far.shore}`);
    assert.equal(go(140, 0).shore > 0.7, true);
    const stream = (vx) => (x, z) => (z > 8 && z < 11 ? { level: 5, vx, vz: 0, o: -1 } : null), b = go(0, 0, stream(2.4));
    assert.ok(b.brook > 0.15 && b.brookZ > 0.3 && b.pond && go(0, 0, stream(0)).brook === 0 && go(0, 0, stream(0)).pond && !go(0, 0).pond, JSON.stringify(b));
    const l = leavesOf([[6, 0, 9], [8, 2, 9]]); assert.ok(l.leaves > 0.3 && l.leaves < 1 && l.x > 0.4 && leavesOf([]).leaves === 0);
    assert.ok(sideOf(1, 0, 0) > 0.7 && sideOf(1, 0, Math.PI) < -0.7);
  });
  it('makes loops that join up, and lets a howl carry further than a chirp', () => {
    for (const k of Object.keys(SOUNDS).filter((q) => SOUNDS[q].loop)) { const d = render(k, 0), rough = d.reduce((m, v, i) => (i ? Math.max(m, Math.abs(v - d[i - 1])) : m), 0); assert.ok(peak(d) < 1 && Math.abs(d[0] - d[d.length - 1]) <= rough, `${k} clicks`); assert.equal(d.length, SOUNDS[k].secs * RATE); }
    const at = (k, m) => hear([0, 0, 0], 0, [0, 0, -m], SOUNDS[k].carry).loud; assert.ok(at('howl', 180) > 0.1 && at('song', 180) < 0.02 && at('song', 15) > 0.4);
  });
});

describe('The sounds of your base and boats', () => {
  const far = { dt: 1 / 60, x: 0, y: 2, z: 0, powered: () => true, spin: 0, wind: 0.6, sun: 1 };
  const run = (list, secs, tick = () => {}, more = {}) => { const step = createWorkshop(() => 0.5), n = {}; let loops; for (let i = 0; i < secs * 60; i++) { tick(i); const o = step({ ...far, list, spin: (i / 60 * 2.3) % (Math.PI * 2), ...more }); loops = o.loops; for (const [k, l, at] of o.shots) { assert.ok(SOUNDS[k] && l > 0 && at.length === 3); n[k] = (n[k] || 0) + 1; } } return { n, loops }; };
  const make = (type, x = 4, o = {}) => ({ id: type + x, type, x, y: 1, z: 0, state: { progress: 0, ...o } });
  it('knows every machine that makes something', () => {
    for (const k of Object.keys(MACHINE_RECIPES)) { const w = AT_WORK[k]; assert.ok(w && (w.loop || w.shot), k); if (w.loop) assert.ok(SOUNDS[w.loop].loop, k); if (w.shot) assert.ok(w.every > 0 && SOUNDS[w.shot] && !SOUNDS[w.shot].loop, k); }
  });
  it('is quiet where no work goes on', () => {
    const h = make('trip_hammer'), m = make('miner', 6), idle = run([h, m], 6); assert.deepEqual(idle, { n: {}, loops: {} });
    const busy = run([h, m], 10, () => { h.state.progress += 0.001; m.state.progress += 0.001; }); assert.ok(busy.n.hammer >= 7 && busy.n.hammer <= 9 && busy.loops.drill[0] > 0.9, JSON.stringify(busy));
    const stopped = run([h, m], 10, (i) => { if (i < 300) h.state.progress += 0.001; }); assert.ok(stopped.n.hammer < 6);
    assert.deepEqual(run([make('fission', 300)], 1).loops, {}, 'nor far away');
    const one = run([make('fission')], 0.1).loops.hum[0], four = run([4, 4.1, 4.2, 4.3].map((x) => make('fission', x)), 0.1).loops.hum[0]; assert.ok(four > one * 1.7 && four <= one * 2.01, 'four are louder than one, but not four times');
  });
  it('swishes as each turbine blade comes by', () => { const n = run([make('generator')], 10).n.blade; assert.ok(Math.abs(n - 10 * 2.3 / (Math.PI * 2 / 3)) <= 1, `${n}`); });
  it('gives a boat its wash, oars, sails and timbers', () => {
    const sail = (o, secs = 30) => { let q = 5; const step = createHelm(() => (q = (q * 16807) % 2147483647) / 2147483647), n = {}; let loops; for (let t = 0; t < secs; t += 1 / 60) { const r = step({ dt: 1 / 60, t, boat: { sailVis: 1 }, spec: BOATS.longship, speed: 10, at: [0, 0, 0], wind: 0.7, power: 0.8, rowing: false, sea: 0.4, moored: [], tank: null, ...o }); loops = r.loops; for (const [k] of r.shots) { assert.ok(SOUNDS[k]); n[k] = (n[k] || 0) + 1; } } return { n, loops }; };
    const fast = sail({}), slow = sail({ speed: 1 }), luff = sail({ power: 0 }), canoe = sail({ boat: {}, spec: BOATS.canoe, speed: 5, rowing: true, power: 0 });
    assert.ok(fast.loops.hull[0] > 3 * slow.loops.hull[0] && fast.loops.canvas[0] > 0.4 && fast.n.timbers > 5 && !fast.n.sail && !fast.n.lap);
    assert.ok(luff.n.sail > 20 && canoe.n.stroke > 20 && canoe.n.stroke < 28 && !canoe.loops.canvas, JSON.stringify([luff.n, canoe.n]));
    const ashore = sail({ boat: null, spec: null, at: null, moored: [[5, 0, 5]] }); assert.ok(ashore.n.lap > 5 && !Object.keys(ashore.loops).length);
    assert.ok(sail({ boat: null, spec: null, tank: { at: [0, 0, 0], speed: 8 } }, 1).loops.engine[2] > 1.2);
  });
});

describe('The music', () => {
  const dice = (seed) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  it('writes pieces that are whole, in key, and different each time', () => {
    for (const mood of Object.keys(MOODS)) for (const night of [false, true]) for (let k = 1; k < 9; k++) {
      const M = MOODS[mood], p = compose(mood, { night, rnd: dice(k * 77) }), key = new Set(M.scale.map((s) => (M.root + s) % 12)), tag = `${mood} ${k}`;
      assert.ok(p.secs > 25 && p.secs < 125, `${tag}: ${p.secs} s`);
      let last = 0; for (const n of p.notes) {
        assert.ok(n.t >= last && n.t < p.secs && n.len > 0 && n.loud > 0 && n.loud < 1.1 && Math.abs(n.pan) <= 1, tag); last = n.t;
        if (INSTRUMENTS[n.inst] === 'drum') continue;
        assert.ok(INSTRUMENTS[n.inst] && key.has(((n.midi % 12) + 12) % 12) && n.midi >= 28 && n.midi <= 100, `${tag}: ${n.inst} ${n.midi}`);
        assert.ok(Math.abs(n.midi - keyOf(n.inst, n.midi)) <= 16, `${tag}: ${n.inst} ${n.midi} is far from a made note`);
      }
      const tune = p.notes.filter((n) => n.inst === M.lead[0] && Math.abs(n.pan - 0.12) < 1e-9); assert.ok(tune.length > 12, tag); assert.equal((tune.at(-1).midi - M.root) % 12, 0, `${tag}: the tune comes home`);
      assert.notDeepEqual(compose(mood, { night, rnd: dice(k * 77 + 1) }).notes.map((n) => n.midi), p.notes.map((n) => n.midi));
    }
    const day = compose('isles', { rnd: dice(5) }), dark = compose('isles', { night: true, rnd: dice(5) }); assert.ok(dark.secs > day.secs * 1.1 && dark.notes.length < day.notes.length * 0.75, 'night is slower and barer');
    assert.equal(hum('isles').length, 5); assert.deepEqual(hum('isles'), [38, 45, 52, 59, 66]);
  });
  it('makes notes at their true pitch, and loops without a seam', () => {
    for (const [inst, kind] of Object.entries(INSTRUMENTS)) for (const m of [44, 60, 76]) {
      const d = note(inst, m); let p = 0, step = 0; for (let i = 0; i < d.length; i++) { assert.ok(Number.isFinite(d[i])); p = Math.max(p, Math.abs(d[i])); if (i) step = Math.max(step, Math.abs(d[i] - d[i - 1])); }
      assert.ok(p > 0.1 && p < 0.75, `${inst} ${p}`); if (kind === 'held') assert.ok(Math.abs(d[0] - d[d.length - 1]) <= step * 1.05, inst); else assert.ok(Math.abs(d[d.length - 1]) < 0.01, inst);
      if (kind === 'drum') continue;
      const near = (f) => (kind === 'held' ? Math.hypot(...[-2, -1, 0, 1, 2].map((k) => at(f + k / 3))) : at(f)), at = (f) => { let a = 0, b = 0; for (let i = 0; i < Math.min(d.length, 96000); i++) { a += d[i] * Math.cos(i * f * Math.PI / 16000); b += d[i] * Math.sin(i * f * Math.PI / 16000); } return Math.hypot(a, b); }, f0 = 440 * 2 ** ((m - 69) / 12), f = kind === 'held' ? Math.round(f0 * 3) / 3 : f0;
      assert.ok(near(f) > 3 * near(f * 1.06) && near(f) > 3 * near(f / 1.06), `${inst} ${m} is in tune`);
    }
  });
  it('knows which music belongs where', () => {
    const at = (d, o) => moodOf({ card: { dominant: d }, ...o }); assert.deepEqual(['neutral', 'north', 'south', 'east', 'west'].map((d) => at(d)), ['isles', 'north', 'south', 'east', 'west']);
    assert.equal(at('east', { under: true }), 'deep'); assert.equal(at('east', { cave: true }), 'cave'); assert.equal(at('east', { cave: true, threat: true }), 'dread'); assert.equal(at('east', { threat: true, raid: true }), 'raid');
  });
  it('rests between pieces, and drops everything for a raid', () => {
    const c = createConductor(dice(9)), log = []; let t = 0;
    const go = (mood, secs) => { for (let i = 0; i < secs * 10; i++) { t += 0.1; const o = c(0.1, mood); if (o) { log.push([Math.round(t), o]); if (o.play) c.lasts(60); } } return log.splice(0); };
    const quiet = go('isles', 900); assert.ok(quiet.length >= 4 && quiet.length <= 8 && quiet[0][0] < 20 && quiet.every(([, o]) => o.play === 'isles'));
    for (let i = 1; i < quiet.length; i++) { const gap = quiet[i][0] - quiet[i - 1][0] - 60; assert.ok(gap >= REST[0] - 2 && gap <= REST[1] + 2, `${gap}`); }
    const raid = go('raid', 200); assert.equal(raid[0][1].play, 'raid'); assert.ok(raid.length >= 3 && raid[1][0] - raid[0][0] <= 61, 'without a break'); assert.ok(raid[0][0] <= Math.round(t - 200) + 1);
    const after = go('isles', 25); assert.equal(after.length, 1); assert.ok(after[0][1].fade && !after[0][1].play);
    go('isles', 200); assert.ok(go('north', 40).some(([, o]) => o.play === 'north'), 'a new country is greeted');
    const dip = go('deep', 5); assert.equal(dip.length, 0); const again = go('north', 15); assert.equal(again.length, 0, 'a dip in the sea changes nothing');
  });
});

describe('The woods of each ring', () => {
  it('grow that ring\'s own trees, mixed only near a border', () => {
    for (const u of [0, 0.3, 0.6, 0.99]) {
      for (const [from, to, ring] of [[0, RING_R[1] - 700, 1], [RING_R[1] + 700, RING_R[2] - 700, 2], [RING_R[2] + 700, RING_R[3], 3]]) for (let d = from; d <= to; d += 100) assert.equal(treeRingAt(d, u), ring, `${d} m`);
    }
    for (const k of [1, 2]) assert.deepEqual([treeRingAt(RING_R[k], 0.3), treeRingAt(RING_R[k], 0.7)], [k + 1, k]);
  });
});

describe('the capital of the north (world/cities.js, game/conquest.js)', async () => {
  const C = await import('../src/world/cities.js'), W = await import('../src/game/conquest.js'), T = await import('../src/world/terrain.js'), { groundMap } = await import('../src/world/water.js');
  const { getDungeonSites } = await import('../src/world/dungeons.js'), { placesNear } = await import('../src/world/places.js'), M = await import('../src/world/citymesh.js'), { MOB_DEFS } = await import('../src/game/encounters.js'), { ITEMS } = await import('../src/game/items.js');
  const c = C.cityOf('north'), shut = () => false, up = (id) => id === 'gate';
  // where one can walk at the level of the streets, from u, v
  const flood = (u0, v0, open) => {
    const S = 0.5, N = 900, at = (k) => (k - N / 2) * S, id = (u, v) => Math.round(u / S + N / 2) * N + Math.round(v / S + N / 2), seen = new Uint8Array(N * N), todo = [id(u0, v0)]; seen[todo[0]] = 1;
    while (todo.length) { const k = todo.pop(), i = Math.floor(k / N), j = k % N; for (const [a, b] of [[i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]]) { const q = a * N + b; if (a < 1 || b < 1 || a >= N - 1 || b >= N - 1 || seen[q]) continue; seen[q] = 1; if (C.cityD(c, c.x + at(a), c.y + 0.9, c.z + at(b), open) < -0.4) todo.push(q); else seen[q] = 2; } }
    return (u, v) => seen[id(u, v)] === 1;
  };
  it('stands on dry, level land in the third ring, clear of all else', () => {
    assert.deepEqual(C.seat('north'), { x: c.x, z: c.z, y: c.y });
    assert.ok(c && T.cardinalAt(c.x, c.z).ring === 3 && T.cardinalAt(c.x, c.z).dominant === 'north');
    for (let u = -200; u <= 200; u += 40) for (let v = -200; v <= 200; v += 40) assert.equal(T.landH(c.x + u, c.z + v), c.y);
    const reach = C.HALF + C.SKIRT; assert.ok(getDungeonSites().every((s) => Math.max(Math.abs(s.x - c.x), Math.abs(s.z - c.z)) > reach)); assert.equal(placesNear(c.x, c.z, C.HALF).length, 0);
    let last = null; for (let d = C.HALF - 10; d < reach + 10; d += 1) { const y = T.landH(c.x + d, c.z + 7); if (last !== null) assert.ok(Math.abs(y - last) < 1.2, `a step of ${y - last} m at ${d}`); last = y; }
    assert.equal(C.levelLand(5, c.x + reach + 1, c.z), 5); assert.equal(C.cityAt(0, 0, 500), null);
  });
  it('is the same ground in what is drawn as in what the game reckons with', () => {
    const g = groundMap(8, 8, c.x - 240, c.z, 9); for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) assert.ok(Math.abs(g[(i + 8 * j) * 2] - T.landH(c.x - 240 + i * 9, c.z + j * 9)) < 1e-4);
    assert.equal(groundMap(1, 1, c.x, c.z, 1)[1], 1); // no crags in the streets
  });
  it('lets you in by the culvert, or by the gate once it is up, and no other way', () => {
    const out = [0, 205], desk = C.partOf(c, 'desk'), by = flood(...out, shut); assert.ok(by(desk.u - 2, desk.v), 'the culvert');
    const real = C.cityD, D = flood(-20, 150, up); assert.ok(D(0, 205) && D(0, 186), 'the gate'); assert.ok(real(c, c.x, c.y + 2, c.z + 190, shut) > 0 && real(c, c.x, c.y + 2, c.z + 190, up) < 0);
    assert.ok(!by(0, 20) && !D(0, 20), 'the second wall is shut');
    for (const [u, v] of [[0, 190], [0, -186], [186, 0], [-186, 40]]) assert.ok(real(c, c.x + u, c.y + 3, c.z + v, shut) > 0);
    const all = flood(-20, 150, (id) => id !== 'silo'), every = flood(-20, 150, () => true); assert.ok(all(0, 20) && !all(0, -40) && every(0, -40), 'the silo door');
    for (const w of c.wards) for (const g of w.guard) { assert.ok(every(g.u, g.v), `${w.id} ${g.id} stands in a wall`); assert.equal(w.id === 'silo', !all(g.u, g.v)); }
    for (const p of C.cityParts(c)) if (p.id && !['bars', 'beacon', 'barrel'].includes(p.kind)) { const [x, z] = C.outOf(p, 0, p.kind === 'furnace' ? 3.6 : p.kind === 'bunk' ? 2 : 1.6), [a, b] = C.outOf(p, 1.9, 0); assert.ok(every(x - c.x, z - c.z) || every(a - c.x, b - c.z), `${p.id} cannot be reached`); }
    for (const w of c.wards) for (const id of [w.desk, w.bunk, ...(w.jobs || [])].filter(Boolean)) assert.equal(C.partOf(c, id)?.ward, w.id, id);
    for (const id of ['winch']) { const p = C.partOf(c, id); assert.ok([[2, 0], [-2, 0], [0, 2], [0, -2]].some(([a, b]) => D(p.u + a, p.v + b)), id); }
  });
  it('has stairs that climb to the walk, with no step too high', () => {
    const p = C.cityParts(c).find((q) => q.kind === 'stair'), top = (x, z) => { let y = c.y + 17; while (C.cityD(c, x, y, z, shut) <= 0) y -= 0.05; return y - c.y; };
    let last = 0; for (let z = -17; z <= 15; z += 0.25) { const y = top(...C.outOf(p, 0, z)); assert.ok(y - last < 0.6, `${y - last} at ${z}`); last = y; }
    assert.ok(Math.abs(last - C.WALK) < 0.2); assert.ok(Math.abs(top(p.x - 14, c.z + C.WALL) - C.WALK) < 0.2);
  });
  it('stops what walks, sees and flies at its walls', () => {
    assert.ok(C.cityBars(c, c.x + 30, c.y + 1.5, c.z + 178, c.x + 30, c.y + 1.5, c.z + 200, shut)); assert.ok(!C.cityBars(c, c.x, c.y + 1.5, c.z + 170, c.x, c.y + 1.5, c.z + 130, shut));
    const m = { x: c.x + 100, z: c.z + 176 }; for (let k = 0; k < 400; k++) { const ox = m.x, oz = m.z; m.z += 0.1; C.cityStep(c, m, ox, oz, 0.6, shut); assert.ok(C.cityD(c, m.x, c.y + 0.9, m.z, shut) < 0); } assert.ok(m.z < c.z + 182.1);
  });
  it('is made of parts that all have a mesh, no larger than they are said to be', () => {
    for (const p of C.cityParts(c)) assert.ok(M.CITY_KINDS.includes(p.kind) && C.KINDS[p.kind], p.kind);
    for (const k of Object.keys(C.KINDS)) for (const far of [false, true]) { const b = M.meshCity(k, far).build(), f = new Float32Array(b.vb); for (let i = 0; i < b.nv; i++) assert.ok(Number.isFinite(f[i * 4]) && Math.hypot(f[i * 4], f[i * 4 + 2]) <= C.KINDS[k].r + 1, `${k} reaches ${Math.hypot(f[i * 4], f[i * 4 + 2])}`); }
  });
  it('is won by beating its garrison and taking its post, and stays won', () => {
    const w = W.freshWar(), posts = new Map(), G = c.wards[0].guard, made = []; for (const g of G) assert.ok(MOB_DEFS[g.mob], g.mob); for (const s of Object.values(W.SPOILS)) for (const id of Object.keys(s)) assert.ok(ITEMS[id], id);
    const near = () => W.standGuard(c, w, posts, c.x, c.z + 123, (g) => { const m = { g, hp: 10 }; made.push(m); return m; });
    near(); assert.ok(made.length && made.length < G.length); const n = made.length; near(); assert.equal(made.length, n);
    made[0].left = true; near(); assert.equal(w.down.length, 0); near(); assert.equal(made.length, n + 1); // one that was left behind is there again
    assert.equal(W.takeWard(c, w, 'desk').left, G.length); assert.ok(!W.isOpen(c, w, 'gate'));
    for (const at of [-150, 0, 150]) for (let k = 0; k < 3; k++) { W.standGuard(c, w, posts, c.x + at, c.z + 123, () => ({ hp: 0, dead: true })); for (const m of posts.values()) Object.assign(m, { hp: 0, dead: true }); }
    assert.equal(w.down.length, G.length); assert.ok(W.takeWard(c, w, 'desk').won && W.takeWard(c, w, 'desk').had && W.isOpen(c, w, 'gate') && !W.isOpen(c, w, 'inner'));
    assert.deepEqual(W.readWars(JSON.parse(JSON.stringify({ north: w, moon: w, east: 3 }))), { north: w }); assert.deepEqual(W.readWars(undefined), {});
  });
  it('remakes the foundry’s guards until its fires are out, and shields the reactor’s until its breakers are thrown', () => {
    const w = W.freshWar(), posts = new Map(), F = W.wardOf(c, 'foundry'), R = W.wardOf(c, 'reactor'), at = (u, v, now, kill) => { const fell = W.standGuard(c, w, posts, c.x + u, c.z + v, () => ({ hp: 5 }), now); if (kill) for (const m of posts.values()) if (m.hp) Object.assign(m, { hp: 0, dead: true }); return fell; };
    at(-90, -10, 0, true); assert.equal(at(-90, -10, 1).length, 0); assert.equal(W.holds(w, F).length, F.guard.length); assert.ok(posts.get('j1').until > 1);
    at(-90, -10, 40); at(-90, -10, 41); assert.equal(posts.get('j1').hp, 5, 'built again'); at(-90, -10, 42, true); at(-90, -10, 43);
    w.done.push('furnace1', 'furnace2'); at(-90, -10, 44); assert.equal(W.holds(w, F).length, F.guard.length); w.done.push('furnace3'); assert.ok(at(-90, -10, 45).length > 5); assert.ok(W.holds(w, F).length < 5);
    at(90, -10, 50); const m = posts.get('r-j1'); assert.ok(Math.abs(m.veil - R.veils) < 1e-9); w.done.push('breaker1'); at(90, -10, 51); assert.ok(m.veil > R.veils && m.veil < 1); w.done.push('breaker2', 'breaker3'); at(90, -10, 52); assert.equal(m.veil, 1);
    assert.ok(!W.isOpen(c, w, 'silo')); w.won.push('foundry'); assert.ok(!W.isOpen(c, w, 'silo')); w.won.push('reactor'); assert.ok(W.isOpen(c, w, 'silo'));
  });
  it('has gates that can be beaten down, but not the silo’s', () => {
    const w = W.freshWar(); assert.equal(W.batterGate(c, w, 'silo', 1e9), null); assert.equal(W.batterGate(c, w, 'gate', 400).left, 2000); assert.deepEqual(W.readWars({ north: w }).north.hurt, { gate: 400 });
    assert.ok(W.batterGate(c, w, 'gate', 2000).broke && W.isOpen(c, w, 'gate')); assert.equal(W.batterGate(c, w, 'gate', 5), null);
  });
  it('sets a Marshal over the silo whose armour only steam will strip, and whose core the booster needs', () => {
    const m = { x: 0, z: 0, hp: 900, maxHp: 900 }, hurt = (n) => { m.hp -= strike(Object.assign(m, { kind: 'iron_marshal' }), n, 'blunt').dmg; };
    assert.equal(W.stepMarshal(m, 0.1), null); m.hp = 500; assert.equal(W.stepMarshal(m, 0.1), 'lock'); assert.equal(W.stepMarshal(m, 0.1), null); const h = m.hp; hurt(100); assert.ok(h - m.hp < 12, `${h - m.hp}`);
    assert.ok(!W.scald(m, 30, 0) && m.locked); assert.ok(W.scald(m, 5, 0) && !m.locked && m.stun > 0); const k = m.hp; hurt(100); assert.ok(k - m.hp > 100);
    m.hp = 500; for (let t = 0; t < 10; t += 0.1) W.stepMarshal(m, 0.1); assert.equal(m.guard, 1); m.hp = 200; assert.equal(W.stepMarshal(m, 0.1), 'lock'); W.scald(m, 0, 0); m.hp = 20; assert.equal(W.stepMarshal(m, 0.1), null);
    for (const q of C.allCities()) { assert.equal(PIECE_MAP[q.prize.piece].cost[q.prize.item], 1); assert.equal(W.SPOILS[q.prize.last][q.prize.item], 1); assert.ok(W.wardOf(q, q.prize.last)); } assert.equal(W.SPOILS.silo.launch_core, 1);
  });
  it('lets no shot through its bars, however fast', () => {
    const z = c.z + 190, y = c.y + 2; for (let k = 0; k < 20; k++) { const from = z + 0.4 + k * 0.05, hit = C.cityStruck(c, c.x, y, from, c.x, y, from - 1.6, () => false); assert.ok(hit && Math.abs(hit[2] - z) < 0.6); assert.equal(C.cityStruck(c, c.x, y, from, c.x, y, from - 1.6, () => true), null); }
  });
  it('gives its troopers shields that must be got round', () => {
    assert.equal(W.shieldOf(0, 0, 5, false), W.SHIELD.keeps); assert.equal(W.shieldOf(0, 0, 5, true), 1); assert.equal(W.shieldOf(0, 5, -2, false), 1); assert.ok(Math.abs(W.turnTo(3, -3, 0.1) - 3.1) < 1e-9); assert.ok(Math.abs(W.turnTo(0.05, 0, 0.1)) < 1e-9);
  });
});

describe('the capital of the south (world/beams.js)', async () => {
  const C = await import('../src/world/cities.js'), W = await import('../src/game/conquest.js'), L = await import('../src/world/beams.js'), T = await import('../src/world/terrain.js'), M = await import('../src/world/citymesh.js'), { MOB_DEFS } = await import('../src/game/encounters.js'), { ITEMS } = await import('../src/game/items.js');
  const c = C.cityOf('south'), P = C.cityParts(c), shut = () => false, every = () => true, D = (u, y, v, open = shut) => C.cityD(c, c.x + u, c.y + y, c.z + v, open);
  // where one can walk on a storey, from u, v: over a floor, and out of the walls
  const flood = (u0, v0, up, open) => {
    const S = 0.5, N = 900, at = (k) => (k - N / 2) * S, id = (u, v) => Math.round(u / S + N / 2) * N + Math.round(v / S + N / 2), seen = new Uint8Array(N * N), todo = [id(u0, v0)]; seen[todo[0]] = 1;
    while (todo.length) { const k = todo.pop(), i = Math.floor(k / N), j = k % N; for (const [a, b] of [[i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]]) { const q = a * N + b; if (a < 1 || b < 1 || a >= N - 1 || b >= N - 1 || seen[q]) continue; seen[q] = 1; if (D(at(a), up + 0.9, at(b), open) < -0.35 && D(at(a), up - 0.2, at(b), open) > -0.01) todo.push(q); else seen[q] = 2; } }
    return (u, v) => seen[id(u, v)] === 1;
  };
  it('stands on dry, level land in the third ring', () => { assert.deepEqual(C.seat('south'), { x: c.x, z: c.z, y: c.y }); const at = T.cardinalAt(c.x, c.z); assert.ok(at.ring === 3 && at.dominant === 'south'); for (let u = -200; u <= 200; u += 50) assert.equal(T.landH(c.x + u, c.z - u), c.y); });
  it('turns light at its mirrors, an eighth of a turn at a time', () => {
    assert.deepEqual(L.mirrored(1, 0, 0), [1, 0]); assert.equal(L.mirrored(1, 0, 2), null); assert.deepEqual(L.mirrored(1, 0, 1).map((v) => v + 0), [0, -1]); assert.deepEqual(L.mirrored(1, 0, 3).map((v) => v + 0), [0, 1]);
    assert.ok(L.offLine([0, 0, 10, 0], 5, 2) === 2 && L.offLine([0, 0, 10, 0], 13, 4) === 5);
  });
  it('can have every eye lit, and none is at first', () => {
    assert.ok(L.trace(c, {}, shut).every((q) => !q.lit)); const set = (n, code) => Object.fromEntries([...code].map((k, i) => [`m${n}${i}`, +k]));
    const lit = (t) => L.trace(c, t, shut).map((q) => q.lit), done = [set(1, '33100'), set(2, '113330'), set(3, '1000000'), set(3, '0111333'), set(4, '311310')].flatMap((t) => lit(t)).filter(Boolean);
    assert.deepEqual([...new Set(done)].sort(), ['eye1', 'eye2', 'eye3', 'eye4', 'eye5']); const by = Object.values(c.gates).map((G) => G.by); assert.deepEqual(by.sort(), ['eye1', 'eye2', 'eye3', 'eye4', 'eye5']); assert.ok(by.every((id) => C.partOf(c, id)));
    const r = L.trace(c, set(1, '33100'), shut), at = C.partOf(c, 'eye1'); assert.ok(L.inLight(c, r, at.x, c.y + 1, at.z + 20) && !L.inLight(c, r, at.x + 3, c.y + 1, at.z + 20) && !L.inLight(c, r, at.x, c.y + 41, at.z + 20));
  });
  it('is shut at the foot until its door opens, and each storey is reached by its lift', () => {
    const out = flood(0, 100, 0, shut); assert.ok(!out(0, 30) && flood(0, 100, 0, (id) => id === 'door')(0, 30)); assert.ok(D(-46, 16, 20) < 0 && D(-46, 10, 20) > 0, 'the broken pane');
    for (const p of P) if (p.kind === 'lift') { const lo = Math.min(p.up, p.to), hi = Math.max(p.up, p.to); for (let y = lo + 1.5; y < hi - 1.5; y += 0.5) assert.ok(D(p.u, y, p.v) < -1, `${p.id} meets something at ${y}`); assert.ok(D(p.u, p.up - 0.1, p.v) > 0); }
    const from = { 0: [0, 100], 40: [-30, -36], 74: [0, -30], 104: [12, 0] }, F = Object.fromEntries(Object.entries(from).map(([up, [u, v]]) => [up, flood(u, v, +up, every)]));
    for (const w of c.wards) for (const g of w.guard) assert.ok(F[w.up || 0](g.u, g.v), `${g.id} of ${w.id} stands in a wall, or on nothing`);
    for (const p of P) if (['mirror', 'eye', 'desk', 'bunk', 'lift', 'sunglass', 'winch'].includes(p.kind)) assert.ok([[0, 2.5], [2.5, 0], [0, -2.5], [-2.5, 0]].some(([a, b]) => F[p.up](p.u + a, p.v + b)), `${p.id} cannot be reached`);
    assert.ok(!flood(-36, 10, 40, shut)(-90, 6) && flood(-36, 10, 40, (id) => id === 'bridge')(-90, 6), 'the bridge of light');
  });
  it('is made of parts that all have a mesh, and is held by those there are', () => {
    for (const p of P) assert.ok(M.CITY_KINDS.includes(p.kind) && C.KINDS[p.kind], p.kind);
    for (const w of c.wards) { for (const g of w.guard) assert.ok(MOB_DEFS[g.mob], g.mob); for (const id of [w.desk, w.bunk].filter(Boolean)) assert.equal(C.partOf(c, id)?.ward, w.id); for (const id of Object.keys(W.SPOILS[w.id])) assert.ok(ITEMS[id], id); } for (const id of Object.keys(W.FEED)) assert.ok(ITEMS[id]);
  });
  it('opens to light, or to being fed, and the summit to those who hold the storeys below', () => {
    const w = W.freshWar(); assert.ok(!W.isOpen(c, w, 'lift1')); w.done.push('eye2', 'eye5'); assert.ok(W.isOpen(c, w, 'lift1') && !W.isOpen(c, w, 'lift3')); w.won.push('garden', 'observatory'); assert.ok(W.isOpen(c, w, 'lift3'));
    w.turns.m10 = 3; assert.deepEqual(W.readWars(JSON.parse(JSON.stringify({ south: { ...w, turns: { m10: 3, m11: 9 } } }))).south.turns, { m10: 3 });
  });
  it('wakes only the guards of the storey you are on, and keeps them on it', () => {
    const w = W.freshWar(), posts = new Map(), seen = []; W.standGuard(c, w, posts, c.x, c.z, (g, q) => { seen.push(q.id); return { hp: 9 }; }, 0, 74); assert.ok(seen.length && seen.every((id) => id === 'observatory')); W.standGuard(c, w, posts, c.x, c.z, () => null, 1, 0); assert.equal([...posts.values()].length, 0); assert.equal(w.down.length, 0);
    const m = { x: c.x + 20, z: c.z + 27, base: c.y + 104 }; for (let k = 0; k < 300; k++) { const ox = m.x, oz = m.z; m.x += 0.1; m.z += 0.04; C.cityStep(c, m, ox, oz, 0.6, shut); assert.ok(D(m.x - c.x, 103.8, m.z - c.z) > 0, 'over the edge'); }
  });
  it('sets a Heliarch over the summit whose halo only the sun burns off, and drones that are hard to see', () => {
    const m = { x: 0, z: 10, r: 1.5, hp: 600, maxHp: 1000 }; assert.equal(W.stepHeliarch(m, 0.1), 'split'); assert.equal(m.guard, 0.06); assert.equal(W.stepHeliarch(m, 0.1), null);
    assert.equal(W.sunStrikes([m], 0, 0, 1, 0).length, 0); assert.equal(W.sunStrikes([m], 0, 0, 0, -1).length, 0); assert.equal(W.sunStrikes([m], 0, 0, 0.05, 1).length, 1); assert.ok(W.sear(m) && !m.locked && m.stun > 0);
    const v = { hp: 50, cseed: 0.1, swingT: 0 }; let n = 0; for (let t = 0; t < 30; t += 0.05) n += W.unveiled(v, t, 0.05); assert.ok(n > 20 && n < 120, `${n} of 600`); v.hp = 40; assert.ok(W.unveiled(v, 0.3, 0.05));
  });
});

describe('the capital of the west, under the ground', async () => {
  const C = await import('../src/world/cities.js'), W = await import('../src/game/conquest.js'), T = await import('../src/world/terrain.js'), M = await import('../src/world/citymesh.js'), { chunkPrims } = await import('../src/world/world.js'), { MOB_DEFS } = await import('../src/game/encounters.js'), { ITEMS } = await import('../src/game/items.js');
  const c = C.cityOf('west'), P = C.cityParts(c), shut = () => false, every = () => true, D = (u, y, v, open = shut) => C.cityD(c, c.x + u, c.y + y, c.z + v, open);
  const flood = (u0, v0, up, open) => {
    const S = 0.5, N = 900, at = (k) => (k - N / 2) * S, id = (u, v) => Math.round(u / S + N / 2) * N + Math.round(v / S + N / 2), seen = new Uint8Array(N * N), todo = [id(u0, v0)]; seen[todo[0]] = 1;
    while (todo.length) { const k = todo.pop(), i = Math.floor(k / N), j = k % N; for (const [a, b] of [[i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]]) { const q = a * N + b; if (a < 1 || b < 1 || a >= N - 1 || b >= N - 1 || seen[q]) continue; seen[q] = 1; if (D(at(a), up + 0.9, at(b), open) < -0.35 && D(at(a), up - 0.2, at(b), open) > -0.01) todo.push(q); else seen[q] = 2; } }
    return (u, v) => seen[id(u, v)] === 1;
  };
  it('stands on high, level land in the third ring, its lowest hall above the sea', () => {
    assert.deepEqual(C.seat('west'), { x: c.x, z: c.z, y: c.y }); const at = T.cardinalAt(c.x, c.z); assert.ok(at.ring === 3 && at.dominant === 'west'); for (let u = -200; u <= 200; u += 50) assert.equal(T.landH(c.x + u, c.z - u), c.y);
    for (const q of c.delved) assert.ok(c.y + q[4] > 3 && Math.max(...q.slice(0, 4).map(Math.abs)) < 204); let last = null; for (let d = C.HALF - 10; d < C.HALF + C.SKIRT + 10; d++) { const y = T.landH(c.x + d, c.z + 7); if (last !== null) assert.ok(Math.abs(y - last) < 1.2); last = y; }
  });
  it('is solid rock but for its halls, which open into one another', () => {
    assert.ok(D(0, -8, 0) < 0 && D(0, -20, 0) > 0 && D(-138, -20, 10) < 0 && D(-60, -20, 20) > 0 && D(100, -8, 100) > 0); assert.ok(D(54, -2, 0) < 0 && D(100, -0.2, 40) > 0, 'the stair is open above, the field is not'); for (let y = -1; y < 3; y += 0.25) for (const [u, v] of [[60, 0], [-24, -60]]) assert.ok(D(u, y, v) < -0.6, 'something to stand on over the pit');
    for (const [a, b] of [[[34, -12, 0], [40, -12, 0]], [[-24, -12, -10], [-24, -12, -14]], [[-86, -26, 0], [-82, -26, 0]], [[-62, -26, 60], [-58, -26, 60]], [[-138, -26, -70], [-138, -26, -98]]]) for (let t = 0; t <= 1; t += 0.05) assert.ok(D(...a.map((v, i) => v + (b[i] - v) * t), every) < -0.7, `${a} to ${b}`);
    assert.ok(C.isBelow(c, c.x, c.y - 8, c.z) && !C.isBelow(c, c.x, c.y + 1, c.z) && !C.isBelow(C.cityOf('north'), 0, 0, 0) && !C.isBelow(null, 0, 0, 0)); assert.ok(C.cityRoof(c, c.x, c.y - 12, c.z));
  });
  it('is dug out of the ground that is drawn, where it is dug out of the ground one walks', () => {
    const ci = Math.floor((c.x - 138) / 96), cj = Math.floor(c.z / 96), q = chunkPrims(ci, cj), n = (q.n[0] + q.n[1]) * 8; assert.ok(q.n[2] > 0); for (let k = 0; k < q.n[2]; k++) assert.ok(q.data[n + k * 8 + 7] < 0);
    let boxes = 0; for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) boxes += C.cityCuts(ci + i, cj + j, 3).length / 8; assert.ok(boxes >= c.delved.length); assert.equal(C.cityCuts(0, 0, 3).length, 0); assert.equal(C.cityCuts(Math.floor(C.cityOf('north').x / 96), Math.floor(C.cityOf('north').z / 96), 3).length, 0);
  });
  it('has stairs down to each storey, with no step too high', () => {
    const top = (x, z, y) => { while (C.cityD(c, x, y, z, every) <= 0 && y > c.y - 40) y -= 0.05; return y - c.y; };
    for (const p of P.filter((q) => q.kind === 'steps')) { let last = p.up; for (let z = -16; z <= 15; z += 0.25) { const [x, y] = C.outOf(p, 0, z), h = top(x, y, p.y + 16.5); assert.ok(Math.abs(h - last) < 0.6, `${h - last} at ${z}`); assert.ok(C.cityD(c, x, c.y + h + 2.2, y, every) < 0, 'headroom'); last = h; } assert.ok(Math.abs(last - p.up - 14) < 0.2); }
  });
  it('can be walked from end to end once its doors are open, and no further than they let you before', () => {
    const top = flood(140, 0, 0, shut), hall = flood(0, 2, -14, shut), deep = flood(-90, 0, -28, shut); assert.ok(top(-24, -76) && !top(76, 0) && flood(140, 0, 0, every)(76, 0)); assert.ok(!hall(-24, -42) && !hall(-46, 0) && hall(38, 0)); assert.ok(!deep(-20, 60) && !deep(-138, -120));
    const F = { 0: flood(140, 0, 0, every), '-14': flood(0, 2, -14, every), '-28': flood(-90, 0, -28, every) };
    for (const w of c.wards) for (const g of w.guard) assert.ok(F[w.up || 0](g.u, g.v), `${g.id} of ${w.id} stands in a wall`);
    for (const p of P) if (p.id && !['bars', 'beacon', 'deadgate'].includes(p.kind)) assert.ok([[0, 2.5], [2.5, 0], [0, -2.5], [-2.5, 0]].some(([a, b]) => F[p.up](p.u + a, p.v + b)), `${p.id} cannot be reached`);
    for (const p of P) if (['namering', 'mouth'].includes(p.kind)) assert.ok({ barrow: top, names: hall, tombs: deep }[p.door](...[[0, 2.5], [2.5, 0], [0, -2.5], [-2.5, 0]].map(([a, b]) => [p.u + a, p.v + b]).find(([a, b]) => F[p.up](a, b))), `${p.id} is behind its own door`);
    for (const p of P) if (p.kind === 'stele') assert.ok([[0, 1.5], [1.5, 0], [0, -1.5], [-1.5, 0]].some(([a, b]) => ({ barrow: top, names: hall, tombs: deep })[p.door](p.u + a, p.v + b)), `${p.id} cannot be read before it is needed`);
  });
  it('is made of parts that all have a mesh, and is held by those there are', () => {
    for (const p of P) assert.ok(M.CITY_KINDS.includes(p.kind) && C.KINDS[p.kind], p.kind);
    for (const k of ['lectern', 'cradle', 'cot', 'flame', 'flame_won', 'gatestone', 'rubble', 'stele_read', 'livegate', 'soullamp_lit', 'greatlamp_lit', 'brazier_lit']) for (const far of [false, true]) { const b = M.meshCity(k, far).build(), f = new Float32Array(b.vb); assert.ok(b.nv > 0); for (let i = 0; i < b.nv * 4; i++) if (i % 4 !== 3) assert.ok(Number.isFinite(f[i]), k); }
    for (const w of c.wards) { for (const g of w.guard) assert.ok(MOB_DEFS[g.mob], g.mob); for (const id of [w.desk, w.bunk, ...(w.jobs || [])].filter(Boolean)) assert.equal(C.partOf(c, id)?.ward, w.id); for (const id of Object.keys(W.SPOILS[w.id])) assert.ok(ITEMS[id], id); }
  });
  it('opens its doors to the right name, and only to one you have read', () => {
    const w = W.freshWar(); for (const [d, L] of Object.entries(W.LORDS)) { assert.equal(L.lords.length, 4); assert.equal(C.partOf(c, `${d}-ring`)?.door, d); assert.equal(C.partOf(c, `${d}-mouth`)?.door, d); for (let k = 0; k < 4; k++) assert.equal(C.partOf(c, W.stoneOf(d, k))?.lord, k); assert.equal(c.gates[d].by, `said-${d}`); }
    assert.equal(W.speakName(w, 'barrow'), null); assert.equal(W.turnRing(w, 'barrow'), null); w.done.push(W.stoneOf('barrow', 0), W.stoneOf('barrow', 2)); assert.equal(W.ringAt(w, 'barrow'), 0); assert.equal(W.speakName(w, 'barrow'), 'wrong'); assert.ok(!W.isOpen(c, w, 'barrow'));
    assert.equal(W.turnRing(w, 'barrow'), 2); assert.equal(W.speakName(w, 'barrow'), 'open'); assert.ok(W.isOpen(c, w, 'barrow') && !W.isOpen(c, w, 'names')); assert.equal(W.turnRing(w, 'barrow'), 0); assert.deepEqual(W.readWars(JSON.parse(JSON.stringify({ west: w }))).west, w);
    assert.ok(W.batterGate(c, w, 'rubble', 1e4).broke && W.batterGate(c, w, 'names', 1e4).broke && W.batterGate(c, w, 'vault', 1e4) === null); w.won.push('deep', 'tombs'); assert.ok(W.isOpen(c, w, 'vault'));
  });
  it('wakes the guards of one storey at a time', () => {
    for (const [up, only] of [[0, ['field']], [-14, ['crypt']], [-28, ['deep', 'tombs', 'vault']]]) { const seen = new Set(); for (const u of [-130, -20, 90]) W.standGuard(c, W.freshWar(), new Map(), c.x + u, c.z, (g, q) => { seen.add(q.id); return { hp: 9 }; }, 0, up); assert.ok(seen.size && [...seen].every((id) => only.includes(id)), `${up}: ${[...seen]}`); }
    const m = { x: c.x - 90, z: c.z + 8, base: c.y - 28 }; for (let k = 0; k < 400; k++) { const ox = m.x, oz = m.z; m.x += 0.1; m.z += 0.05; C.cityStep(c, m, ox, oz, 0.6, shut); assert.ok(D(m.x - c.x, -27.1, m.z - c.z) < 0, 'in the rock'); }
  });
  it('has a dark that lamps hold back, wraiths that are hardly there in it, and dead that get up again', () => {
    const l = [{ x: 0, y: 0, z: 0, reach: 10 }]; assert.ok(W.inLamp(l, 6, 1, 6) && !W.inLamp(l, 9, 1, 9) && !W.inLamp(l, 0, 14, 0)); const m = { cseed: 0.3, swingT: 0 }; assert.ok(!W.shroud(m, true, false, 0) && m.guard > 1); assert.ok(!W.shroud(m, false, true, 0) && m.guard < 1);
    let n = 0; for (let t = 0; t < 60; t += 0.1) n += W.shroud(m, false, false, t); assert.ok(n > 350 && n < 560 && m.guard < 0.3, `${n}`);
    const g = { special: 'rises', hp: 0, maxHp: 100 }; assert.ok(!W.getsUp({ ...g }, true, 'slash') && !W.getsUp({ ...g }, false, 'fire') && !W.getsUp({ hp: 0, maxHp: 9, special: '' }, false, 'slash')); assert.ok(W.getsUp(g, false, 'slash') && g.hp === 50); g.hp = 0; assert.ok(!W.getsUp(g, false, 'slash'));
  });
  it('sets a Gatekeeper over the vault who can be hurt only with his braziers alight, and whose stone the gate needs', () => {
    const m = { hp: 1000, maxHp: 1000 }; assert.equal(W.stepKeeper(m, 0.1, 4), null); m.hp = 600; assert.equal(W.stepKeeper(m, 0.1, 4), 'dark'); assert.equal(W.stepKeeper(m, 0.1, 2), null); assert.ok(m.locked && m.guard < 0.1); assert.equal(W.stepKeeper(m, 0.1, 3), 'bared'); assert.ok(m.guard > 1 && m.stun > 0); for (let t = 0; t < 9; t += 0.1) W.stepKeeper(m, 0.1, 4); assert.equal(m.guard, 1);
    m.hp = 300; assert.equal(W.stepKeeper(m, 0.1, 4), 'dark'); assert.equal(W.stepKeeper(m, 0.1, 4), 'bared'); assert.equal(W.stepKeeper(m, 0.1, 4), null); assert.equal(PIECE_MAP.plan_gate.cost.gate_keystone, 1);
  });
});

describe('the capital of the east, in its trees', async () => {
  const C = await import('../src/world/cities.js'), W = await import('../src/game/conquest.js'), T = await import('../src/world/terrain.js'), M = await import('../src/world/citymesh.js'), { MOB_DEFS } = await import('../src/game/encounters.js'), { ITEMS } = await import('../src/game/items.js'), { creatureSeed, KINDS } = await import('../src/world/creatures.js');
  const c = C.cityOf('east'), P = C.cityParts(c), shut = () => false, every = () => true, D = (u, y, v, open = shut) => C.cityD(c, c.x + u, c.y + y, c.z + v, open);
  const flood = (u0, v0, up, open) => {
    const S = 0.5, N = 900, at = (k) => (k - N / 2) * S, id = (u, v) => Math.round(u / S + N / 2) * N + Math.round(v / S + N / 2), seen = new Uint8Array(N * N), todo = [id(u0, v0)]; seen[todo[0]] = 1;
    while (todo.length) { const k = todo.pop(), i = Math.floor(k / N), j = k % N; for (const [a, b] of [[i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]]) { const q = a * N + b; if (a < 1 || b < 1 || a >= N - 1 || b >= N - 1 || seen[q]) continue; seen[q] = 1; if (D(at(a), up + 0.9, at(b), open) < -0.4 && (up < 1 || D(at(a), up - 0.2, at(b), open) > -0.01)) todo.push(q); else seen[q] = 2; } }
    return (u, v) => seen[id(u, v)] === 1;
  };
  const by = (F, p, r = 3.5) => [[0, r], [r, 0], [0, -r], [-r, 0]].some(([a, b]) => F(p.u + a, p.v + b));
  it('stands on dry, level land in the third ring', () => {
    assert.deepEqual(C.seat('east'), { x: c.x, z: c.z, y: c.y }); const at = T.cardinalAt(c.x, c.z); assert.ok(at.ring === 3 && at.dominant === 'east'); for (let u = -200; u <= 200; u += 50) assert.equal(T.landH(c.x + u, c.z - u), c.y);
  });
  it('is shut off by hedges, but for a gap, and its quarters from one another, but for the boughs', () => {
    const all = flood(-160, 0, 0, every), market = flood(-160, 0, 0, shut), out = flood(-215, 0, 0, shut), high = flood(-91, -120, 12, shut), low = flood(-91, 120, 12, shut);
    assert.ok(out(-160, 0), 'the gap'); for (const [u, v] of [[-40, 0], [12, -90], [12, 90], [104, 4], [12, 0]]) assert.ok(all(u, v) && !market(u, v), `${u}, ${v}`); assert.ok(high(24, -115) && high(108, -31) && low(-36, 115));
    for (const w of c.wards) for (const g of w.guard) assert.ok(all(g.u, g.v), `${g.id} of ${w.id} stands in a wall`); for (const p of P) if (p.id && p.kind !== 'bars') assert.ok(by(all, p), `${p.id} cannot be reached`);
    for (const p of P) if (p.kind === 'treehome' || p.kind === 'longhall') assert.ok(by(all, p, 11), 'a house walled in');
  });
  it('has stairs up to its boughs, with no step too high', () => {
    const top = (x, z, y) => { while (C.cityD(c, x, y, z, every) <= 0 && y > c.y - 2) y -= 0.05; return y - c.y; };
    for (const p of P.filter((q) => q.kind === 'rootstair')) { let last = 0; for (let z = -13; z <= 14; z += 0.25) { const [x, y] = C.outOf(p, 0, z), h = top(x, y, c.y + 14); assert.ok(Math.abs(h - last) < 0.6, `${h - last} at ${z}`); last = h; } assert.ok(Math.abs(last - 12) < 0.2); }
  });
  it('has in each quarter all it takes to heal it, before the water goes flat', () => {
    for (const w of c.wards.filter((q) => q.spring)) {
      const F = flood(C.partOf(c, w.desk).u + 5, C.partOf(c, w.desk).v, 0, (id) => ['market', 'heart'].includes(w.id) ? false : id === 'nursery'), S = C.partOf(c, w.spring), H = C.partOf(c, w.desk); assert.equal(H.kind, 'hearttree'); assert.ok(by(F, S), `${w.id} has no spring within reach`); assert.ok(Math.hypot(S.u - H.u, S.v - H.v) < W.WATER.lasts * 4.4 * 0.75, w.id); for (const k of w.jobs) assert.ok(C.partOf(c, k).kind === 'knot' && by(F, C.partOf(c, k)), k);
    }
    for (const w of c.wards) { for (const g of w.guard) assert.ok(MOB_DEFS[g.mob], g.mob); for (const id of [w.desk, w.bunk, ...(w.jobs || [])].filter(Boolean)) assert.equal(C.partOf(c, id)?.ward, w.id); for (const id of Object.keys(W.SPOILS[w.id])) assert.ok(ITEMS[id], id); }
  });
  it('is made of parts that all have a mesh, well and sick', () => {
    for (const p of P) assert.ok(C.KINDS[p.kind], p.kind); for (const k of ['turf', 'hedge', 'gaphedge', 'bower', 'thorns', 'barkdoor', 'treehome', 'treehome_sick', 'longhall', 'longhall_sick', 'stall', 'rootstair', 'deck', 'walk', 'hearttree', 'hearttree_well', 'knot', 'knot_cut', 'cord', 'cord_grown', 'spring', 'bloom', 'worldtree', 'glowpod', 'glowpod_dim', 'mossbed', 'seedbed', 'seedbed_full']) for (const far of [false, true]) { const b = M.meshCity(k, far).build(), f = new Float32Array(b.vb); assert.ok(b.nv > 0, k); for (let i = 0; i < b.nv * 4; i++) if (i % 4 !== 3) assert.ok(Number.isFinite(f[i]), k); }
  });
  it('gives way to an edge or to fire, and opens the heart when the three quarters are healed', () => {
    const w = W.freshWar(); assert.ok(W.BURNS_ROOT.fire > W.BURNS_ROOT.slash && W.BURNS_ROOT.slash > W.BURNS_ROOT.pierce); assert.ok(W.cutKnot(w, 'market-knot1', 100).left === W.KNOT - 100 && W.undone(w, W.wardOf(c, 'market')).length === 2); assert.ok(W.cutKnot(w, 'market-knot1', 1e3).cut && W.cutKnot(w, 'market-knot1', 1) === null && W.undone(w, W.wardOf(c, 'market')).length === 1); assert.deepEqual(w.hurt, {});
    assert.ok(!W.isOpen(c, w, 'plaza')); w.won.push('market'); assert.ok(W.isOpen(c, w, 'plaza') && W.batterGate(c, w, 'heart', 1e5) === null); w.won.push('weavers', 'choir'); assert.ok(!W.isOpen(c, w, 'heart')); w.won.push('nursery'); assert.ok(W.isOpen(c, w, 'heart')); assert.deepEqual(W.readWars(JSON.parse(JSON.stringify({ east: w }))).east, w);
  });
  it('has singers that hold up those about them, until struck or drowned out', () => {
    const s = { special: 'sings', x: 0, z: 0, hp: 50, aggro: true }, a = { special: '', x: 5, z: 0, hp: 9 }, b = { special: '', x: 40, z: 0, hp: 9 }, no = () => false; assert.equal(W.chorus([s, a, b], 0.1, no).length, 1); assert.ok(a.guard < 0.5 && b.guard === 1 && a.sung && !b.sung);
    s.hp = 40; assert.equal(W.chorus([s, a, b], 0.1, no).length, 0); assert.equal(a.guard, 1); for (let t = 0; t < W.SONG.hush; t += 0.1) W.chorus([s, a, b], 0.1, no); assert.ok(a.sung); W.chorus([s, a, b], 0.1, () => true); assert.ok(!a.sung);
  });
  it('has stranglers that come up at your feet, and cannot go under near a healed tree or on fire', () => {
    const m = { aggro: true, fx: {} }; assert.equal(W.burrow(m, 12, 0.1, false), 'under'); assert.ok(m.under && m.guard < 0.2); assert.equal(W.burrow(m, 8, 0.1, false), null); assert.equal(W.burrow(m, 2, 0.1, false), 'grabs'); assert.ok(!m.under && m.guard === 1); assert.equal(W.burrow(m, 9, 0.1, false), null); for (let t = 0; t < W.ROOTS.up; t += 0.1) W.burrow(m, 2, 0.1, false); assert.equal(W.burrow(m, 9, 0.1, false), 'under');
    m.fx.burn = { rem: 1 }; W.burrow(m, 9, 0.1, false); assert.ok(!m.under); assert.equal(W.burrow({ aggro: true }, 12, 0.1, true), null);
  });
  it('sets an Elder in its heart who mends until his cords are cut, and whose seed the altar needs', () => {
    const m = { hp: 1000, maxHp: 1000 }; assert.equal(W.stepElder(m, 0.1, 0), null); m.hp = 600; assert.equal(W.stepElder(m, 0.1, 0), 'roots'); const was = m.hp; assert.equal(W.stepElder(m, 1, 4), null); assert.ok(m.hp > was && m.guard < 0.1); for (let t = 0; t < 99; t++) W.stepElder(m, 1, 4); assert.ok(m.hp < 800); assert.equal(W.stepElder(m, 0.1, 1), 'torn'); assert.ok(m.guard > 1 && m.stun > 0); assert.equal(W.stepElder(m, 0.1, 0), null);
    m.hp = 300; assert.equal(W.stepElder(m, 0.1, 0), 'roots'); assert.equal(PIECE_MAP.planar_altar.cost.world_seed, 1); for (const k of KINDS) for (const r of [0, 0.5, 1]) assert.equal(Math.floor(Math.fround(creatureSeed(k, r)) * 128), KINDS.indexOf(k)); assert.ok(KINDS.length <= 128);
  });
});

describe('the third ring between the shore and the capitals', async () => {
  const X = await import('../src/game/foes.js'), { MACHINES, KINDS, meshCreature } = await import('../src/world/creatures.js'), { dungeonChest } = await import('../src/world/dungeons.js'), { cityOf } = await import('../src/world/cities.js'), Q = await import('../src/game/conquest.js');
  const OWN = { north: 'boiler_ram', south: 'beam_lancer', west: 'grave_caller', east: 'burst_pod' };
  let gx = 0, gz = 0; for (let i = 0; !gx && i < 3600; i++) { const u = (i % 60) * 8 - 240, v = Math.floor(i / 60) * 8 - 240; if ([0, 8, -8, 16, -16].every((d) => landH(u + d, v) > 3 && landH(u, v + d) > 3) && Math.abs(landH(u + 12, v) - landH(u - 12, v)) < 3) { gx = u; gz = v; } }
  const world = (chunks = new Map()) => {
    const got = [], player = { ...createPlayer(), takeDamage: (n, what, t) => { got.push([n, t]); return n; } }, ai = createCombatAI({ device: { createBuffer: () => ({}) }, queue: { writeBuffer() {} }, BU: {}, player, playSfx() {}, onDamageFlash() {} }), at = { x: gx, z: gz }; let t = 0;
    const run = (s, each = () => {}) => { for (let k = 0; k < s * 30; k++) { t += 1 / 30; ai.tick({ dt: 1 / 30, tNow: t, px: at.x, py: landH(at.x, at.z) + 1.7, pz: at.z, vx: 0, vz: 0, canAggro: true, ciP: 0, cjP: 0, chunks, ckey: (i, j) => `${i},${j}` }); if (each() === false) break; } };
    return { ai, got, at, run };
  };
  it('has one more enemy for each people, met only there, with a body and colours of its own', () => {
    for (const [civ, id] of Object.entries(OWN)) {
      const d = MOB_DEFS[id], out = (ring) => { const s = new Set(); for (let r = 0; r < 1; r += 0.01) { const k = pickSpawnerKind({ dominant: civ, ring }, 'forest', r); if (k >= 0) nestlings(SPAWNER_DEFS[k], ring).forEach((q) => s.add(q)); } return s; };
      assert.ok(out(3).has(id) && !out(2).has(id) && !out(1).has(id), id); assert.ok(KINDS.includes(d.mesh)); assert.equal(MACHINES.includes(d.mesh), ['construct', 'drone'].includes(d.fam)); assert.ok(meshCreature(d.mesh).p.length > 3000); for (const k of Object.keys(d.drops)) assert.ok(ITEMS[k], k);
      const crcol = readFileSync(new URL('../src/shaders/wgsl.js', import.meta.url), 'utf8').split('\n').find((l) => l.includes('const CRCOL')); assert.ok(crcol.includes(`${d.mesh}: [[`), `${d.mesh} would be black`);
    }
  });
  it('gives warning of a ram, which misses one who steps aside and is stunned by what it hits', () => {
    const m = { aggro: true, guard: 1 }; assert.equal(X.stepRam(m, 2, 0, 12, true), 'winds'); assert.equal(X.stepRam(m, 0.5, 0, 12, true), 'hold'); for (let k = 0; k < 9; k++) if (X.stepRam(m, 0.1, 12, 0.1, true) === 'runs') break; assert.ok(m.run.left > 0);
    assert.ok(!X.crashed(m, m.run.x * 0.5, m.run.z * 0.5, 0.5)); assert.ok(X.crashed(m, 0, 0, 0.5) && m.stun > 0 && m.guard > 1 && !m.run); assert.equal(X.stepRam({ aggro: true, runCd: 0 }, 0.1, 0, 12, false), null);
    for (const aside of [false, true]) { const w = world(), r = w.ai.spawnDynMob('boiler_ram', gx + 13, gz, 3, null, 0); r.aggro = true; r.runCd = 0; w.run(3.2, () => { if (aside && r.run?.left > 0) w.at.z = gz + 7; return !(r.runCd > 1); }); assert.equal(w.got.length > 0, !aside, `aside ${aside}: ${w.got}`); }
  });
  it('gives warning of a beam, which burns only what is on the line', () => {
    for (const aside of [false, true]) { const w = world(), l = w.ai.spawnDynMob('beam_lancer', gx + 14, gz, 3, null, 0); l.aggro = true; l.atkT = 0; let seen = 0; w.run(3, () => { seen = Math.max(seen, w.ai.motes.length); if (aside && l.aim?.t < X.RAY.locks) w.at.z = gz + 3; return !l.shone; }); assert.ok(seen >= 12, 'a line to be seen'); assert.equal(w.got.length, aside ? 0 : 1); assert.ok(aside || w.got[0][1] === 'fire'); assert.equal(w.ai.enemyBolts.length, 0); }
    assert.ok(X.onRay([0, 0, 0], { x: 1, y: 0, z: 0 }, [9, 0.5, 0]) && !X.onRay([0, 0, 0], { x: 1, y: 0, z: 0 }, [-9, 0, 0]) && !X.onRay([0, 0, 0], { x: 1, y: 0, z: 0 }, [9, 1, 0]));
  });
  it('has callers that raise the fallen once, unless a blow stops them', () => {
    for (const struck of [false, true]) {
      const w = world(), c = w.ai.spawnDynMob('grave_caller', gx + 12, gz, 3, null, 0), f = w.ai.spawnDynMob('ash_stalker', gx + 14, gz + 3, 3, null, 0); c.aggro = true; c.callCd = 0; f.hp = 0; f.dead = true; const risen = () => w.ai.dynMobs.filter((m) => m.raised);
      w.run(X.CALL.lasts + 1, () => { if (struck && c.call) c.hp -= 5; return !risen().length; }); assert.equal(risen().length, struck ? 0 : 1); if (struck) continue;
      const [r] = risen(); assert.ok(r.name.startsWith('Risen') && r.hp === Math.round(r.maxHp * X.CALL.hp) && !Object.keys(r.drops).length); r.hp = 0; r.dead = true; c.callCd = 0; w.run(4); assert.equal(risen().length, 0, 'not twice');
    }
    const c = { call: null }, b = { held: true }; c.call = { b }; X.drop(c); assert.ok(!b.held && !c.call); for (const id of ['abyssal_gatekeeper', 'burst_pod', 'grave_caller']) assert.ok(!X.callable({ m: MOB_DEFS[id] }), id);
  });
  it('has pods that burst over friend and foe, and when they are killed', () => {
    const w = world(), p = w.ai.spawnDynMob('burst_pod', gx + 2, gz, 3, null, 0), q = w.ai.spawnDynMob('rootling', gx + 3, gz + 1, 3, null, 0), hp = q.hp; p.aggro = true; w.run(1.5, () => !p.dead); assert.ok(p.dead && w.got.some((g) => g[1] === 'poison')); assert.ok(q.hp < hp);
    const v = world(), far = v.ai.spawnDynMob('burst_pod', gx + 12, gz, 3, null, 0), by = v.ai.spawnDynMob('rootling', gx + 13, gz, 3, null, 0), was = by.hp; far.hp = 0; far.dead = true; v.run(0.1); assert.ok(by.hp < was); assert.equal(v.got.length, 0); assert.equal(v.ai.bodies.filter((b) => b.m === far).length, 0);
  });
  it('keeps its nests behind a warden, and fills them better', () => {
    const nest = (ring) => ({ id: 'spw:t', type: 'spawner', kind: 'thorn_mound', spawnerKind: 2, ring, x: gx + 12, z: gz, y: 0, hp: 500, maxHp: 500, spawnTimer: 99 });
    for (const ring of [2, 3]) {
      const nd = nest(ring), w = world(new Map([['0,0', { nodes: [nd] }]])); w.run(0.2); assert.equal(!!nd.warden, ring === 3); if (ring === 2) { assert.equal(nd.guard, undefined); continue; }
      assert.ok(nd.warden.name.includes('Nest-Warden') && nd.warden.stars === 1); const h = strike(nd, 100, 'slash'); assert.ok(h.note.includes('warden')); nd.warden.hp = 0; nd.warden.dead = true; w.run(0.2); assert.ok(nd.fell && nd.guard === 1); assert.ok(strike(nd, 100, 'slash').dmg > h.dmg * 4); w.run(1); assert.ok(!nd.warden);
    }
    const nd = nest(3), w = world(new Map([['0,0', { nodes: [nd] }]])); w.run(0.2); const first = nd.warden; w.at.x += 200; w.run(0.2); w.at.x -= 200; w.run(0.2); assert.ok(first.left && nd.warden && nd.warden !== first && !nd.fell, 'left behind, it is there again');
    for (const d of SPAWNER_DEFS) for (const id of Object.keys(d.rich || {})) assert.ok(ITEMS[id], id);
  });
  it('has something in every dungeon: a part on its master, or a box with a chart and what the capital asks for', () => {
    for (const s of getDungeonSites().filter((q) => q.ring === 3)) {
      const box = dungeonChest(s), holder = partHolders().some((p) => p.id === `guard:${s.siteId}`); assert.ok(!!box !== holder, s.siteId); const out = { dungeonWalls: [], dungeonPillars: [], sanctumForges: [[], [], [], []], nodes: [], solitarySpawns: [], addBox() {} }; buildDungeonInChunk({ X0: s.x - 5, Z0: s.z - 5, X1: s.x + 5, Z1: s.z + 5, ...out });
      assert.equal(out.solitarySpawns.length, 5); assert.equal(new Set(out.solitarySpawns.map((g) => g.id)).size, 5); for (const g of out.solitarySpawns) assert.ok(MOB_DEFS[g.mobId] && Math.max(Math.abs(g.x - s.x), Math.abs(g.z - s.z)) < 17, g.id); if (!box) continue;
      assert.ok(Math.abs(landH(box.box.x, box.box.z) - box.box.y) < 0.05 && box.box.y > 0.5, `${s.siteId} ${box.box.y}`); assert.equal(waterAt(box.box.x, box.box.z), null, s.siteId);
      const f = createFlotsam({ landH, clear: () => false, wrecks: chestsNear }); f.update([s.x, box.box.y, s.z]); const got = f.take(f.all.get(box.id)); assert.equal(got.chart, s.civ); assert.ok(cityOf(got.chart)); assert.ok(!got.map); for (const [id, n] of got.items) assert.ok(ITEMS[id] && n > 0, id);
      const has = Object.fromEntries(got.items); if (s.civ === 'south') for (const [id, n] of Object.entries(Q.FEED)) assert.ok(has[id] >= n * 2); if (s.civ === 'east') assert.ok(has.spirit_dew >= Q.WATER.dew * 2); if (s.civ === 'west') assert.ok(has.mana_shard >= 8);
    }
  });
});

describe('the walls of a dungeon', () => {
  const sites = getDungeonSites(), mids = (s) => { const M = mazeOf(s), l = []; for (let j = 0; j < M.N; j++) for (let i = 0; i < M.N; i++) l.push([M.ox + (i + 0.5) * M.cs, M.oz + (j + 0.5) * M.cs]); return l; };
  it('stand where they are drawn, and stop a body and a shot, but not what goes over them', () => {
    for (const s of sites.filter((_, k) => k % 5 === 0)) {
      const out = { dungeonWalls: [], dungeonPillars: [], sanctumForges: [[], [], [], []], nodes: [], solitarySpawns: [], addBox() {} }; buildDungeonInChunk({ X0: s.x - 5, Z0: s.z - 5, X1: s.x + 5, Z1: s.z + 5, ...out }); assert.ok(out.dungeonWalls.length > 100);
      for (let k = 0; k < out.dungeonWalls.length; k += 12) {
        const [x, wy, z] = out.dungeonWalls.slice(k), turned = Math.abs(out.dungeonWalls[k + 5]) > 0.5, a = turned ? [x - 1.2, z] : [x, z - 1.2], b = turned ? [x + 1.2, z] : [x, z + 1.2], y = wy + 2;
        assert.ok(mazeStruck(a[0], y, a[1], b[0], y, b[1]) !== null, s.siteId); assert.equal(mazeStruck(a[0], wy + 4, a[1], b[0], wy + 4, b[1]), null);
        let p = a; for (let q = 0; q < 40; q++) p = mazeStep(p[0], p[1], p[0] + (turned ? 0.3 : 0), p[1] + (turned ? 0 : 0.3), 0.6); assert.ok(turned ? p[0] < x - 0.9 : p[1] < z - 0.9, 'walked through');
      }
    }
    assert.equal(mazeStruck(0, 9, 0, 5, 9, 5), null); assert.deepEqual(mazeStep(0, 0, 1, 1, 0.6), [1, 1]); assert.equal(mazeWay(0, 0, 9, 9), null);
  });
  it('can be gone round: from every cell to the middle, and from outside to every cell', () => {
    for (const s of sites) {
      const half = s.gridN * 2, walk = (from, to) => { let p = [...from]; for (let k = 0; k < 2500; k++) { const w = mazeWay(...p, ...to); if (!w) return true; const dx = w[0] - p[0], dz = w[1] - p[1], d = Math.hypot(dx, dz) || 1; p = mazeStep(...p, p[0] + dx / d * 0.2, p[1] + dz / d * 0.2, 0.75); } return false; };
      const cells = mids(s); for (const [k, c] of cells.entries()) if (k % 3 === 0 || k === cells.length - 1) { assert.ok(walk(c, [s.x, s.z]), `${s.siteId} from cell ${k}`); assert.ok(walk([s.x + 2, s.z + half + 9], c), `${s.siteId} to cell ${k}`); }
    }
  });
  it('hide you from its keepers, who come round for you once roused', () => {
    const s = sites.find((q) => q.ring === 3 && q.civ === 'north'), M = mazeOf(s), got = [], player = { ...createPlayer(), takeDamage: (n) => { got.push(n); return n; } }, y = (x, z) => landH(x, z) + 1.7;
    const [px, pz] = mids(s).find(([x, z]) => mazeStruck(x, y(x, z), z, s.x + 3, y(s.x + 3, s.z), s.z) !== null && Math.hypot(x - s.x, z - s.z) > 9 && Math.hypot(x - s.x, z - s.z) < 16);
    const ai = createCombatAI({ device: { createBuffer: () => ({}) }, queue: { writeBuffer() {} }, BU: {}, player, playSfx() {}, onDamageFlash() {} }), m = ai.spawnDynMob('scrap_jack', s.x + 3, s.z, 3, null, 0); let t = 0;
    const run = (secs, until = () => false) => { for (let k = 0; k < secs * 30 && !until(); k++) { t += 1 / 30; const was = [m.x, m.z]; ai.tick({ dt: 1 / 30, tNow: t, px, py: y(px, pz), pz, vx: 0, vz: 0, canAggro: true, ciP: 0, cjP: 0, chunks: new Map(), ckey: (i, j) => `${i},${j}` }); assert.equal(mazeStruck(was[0], y(...was), was[1], m.x, y(m.x, m.z), m.z), null, 'through a wall'); } };
    run(1); assert.ok(!m.aggro && !got.length, 'it saw through the wall'); m.aggro = true; run(40, () => got.length > 0); assert.ok(got.length > 0, 'it never came'); assert.ok(M.ways.size > 0);
  });
  it('stop your animals too, cats included, who come round to you and bite nobody through them', () => {
    const s = sites.find((q) => q.ring === 3 && q.civ === 'west'), y = (x, z) => landH(x, z) + 0.8, walled = (x, z, u, v) => mazeStruck(x, y(x, z), z, u, y(u, v), v) !== null, cells = mids(s);
    for (const kind of ['wolf', 'leopard']) {
      const pets = createPets(), p = pets.add({ id: kind, kind, hp: 20, maxHp: 85, ai: { yaw: 0 }, sz: 1, sd: 0.4 }, s.x + 3, landH(s.x + 3, s.z), s.z), you = cells.find(([x, z]) => walled(x, z, p.x, p.z) && Math.hypot(x - p.x, z - p.z) > 8), bit = [];
      const step = (o) => pets.step({ dt: 1 / 30, x: you[0], z: you[1], ashore: true, foes: [], dry: () => true, ground: landH, walled, way: mazeWay, stop: (x, _, z, nx, nz) => mazeStep(x, z, nx, nz, 0.45), bite: () => bit.push(1), ...o });
      let k = 0; for (; k < 1800 && (walled(p.x, p.z, ...you) || Math.hypot(p.x - you[0], p.z - you[1]) > 4); k++) { const was = [p.x, p.z]; step({}); assert.ok(!walled(...was, p.x, p.z), 'through a wall'); } assert.ok(k < 1800, `${kind} never came`);
      const M = mazeOf(s); let foe; for (let j = 1; j < M.N && !foe; j++) for (let i = 0; i < M.N && !foe; i++) if (M.hWalls[j][i]) { const x = M.ox + (i + 0.5) * M.cs, z = M.oz + j * M.cs; p.x = x; p.z = z - 0.9; foe = { x, z: z + 0.9, r: 0.6, dead: false }; } p.fed = 500; p.foe = null; p.cd = 0; step({ foes: [foe], x: p.x, z: p.z }); assert.equal(p.foe, foe); assert.equal(bit.length, 0);
    }
  });
});

describe('the small animals of a place and an hour', () => {
  const gen = (k) => () => (k = (k * 16807) % 2147483647) / 2147483647;
  const world = (more = {}) => ({ ground: () => 5, ready: () => true, shore: () => null, perches: () => [], haunts: () => [], quarry: () => null, scare() {}, caught() {}, rnd: gen(77), ...more });
  const S = { t: 0, day: 0, fair: true, cold: 0, threat: true, loud: 1, sees: () => true };
  const run = (C, secs, eye, s = {}, each) => { for (let t = 0; t < secs; t += 0.05) { C.update(0.05, eye, { ...S, ...s }); C.pack(); each?.(t); } };

  it('have bodies the shader knows, loot that exists, and keep to their hours', async () => {
    const { CRITTERS, ODDS, phaseOf } = await import('../src/game/critters.js'), { KINDS } = await import('../src/world/creatures.js');
    for (const [k, w] of Object.entries(CRITTERS)) { assert.ok(KINDS.includes(k)); for (const id in w.drops) assert.ok(ITEMS[id], id); assert.ok(w.run > w.walk); }
    assert.ok(KINDS.includes('owlwing') && KINDS.length <= 128); assert.deepEqual([0, 0.25, 0.5, 0.75, 0.95].map(phaseOf), ['night', 'dim', 'day', 'dim', 'night']); assert.equal(ODDS.owl.day + ODDS.fox.day, 0);
  });
  it('run from you: a fox over open ground, rats down their hole, frogs into the water', async () => {
    const { createCritters } = await import('../src/game/critters.js');
    let C = createCritters(world()); assert.equal(C.call('fox', 0, 0), 1); const f = C.all[0]; run(C, 3, [f.x + 6, 6, f.z]); assert.equal(f.state, 'flee'); assert.ok(Math.hypot(f.x, f.z) > 14); assert.ok(C.data.every(Number.isFinite));
    run(C, 5, [f.x + 40, 6, f.z], { threat: false }); assert.notEqual(f.state, 'flee');
    C = createCritters(world({ haunts: () => [{ key: 'r', x: 0, z: 0, r0: 2, r: 5, hole: [0, 0, 1.5] }] })); for (let i = 0; i < 30 && !C.all.length; i++) run(C, 1, [20, 6, 0], { t: i * 900 }); const n = C.all.length; assert.ok(n >= 2 && C.all.every((q) => q.kind === 'rat')); assert.equal(C.grounds().length, 1);
    run(C, 6, [6, 6, 0]); assert.equal(C.all.length, 0, 'all gone to ground');
    const pond = (x, z) => { const o = Math.hypot(x, z) - 5; return o < 2 ? { level: 4.8, o, still: true } : null; }, heard = [];
    C = createCritters(world({ shore: pond, say: (k) => heard.push(k) })); assert.ok(C.call('frog', 5.6, 0) > 0); for (const q of C.all) { const l = Math.hypot(q.x, q.z), k = 5.6 / l; q.x *= k; q.z *= k; }
    run(C, 12, [6.6, 6, 0]); assert.equal(C.all.filter((q) => q.key.startsWith('call')).length, 0); assert.ok(heard.includes('plop'));
  });
  it('hunt: a fox catches some rabbits and loses others', async () => {
    const { createCritters } = await import('../src/game/critters.js'), P = await import('../src/game/prey.js'); let won = 0, runs = 0;
    for (let k = 1; k <= 60; k++) {
      const rnd = gen(k * 991), r = { kind: 'rabbit', sz: 1, sd: rnd(), hp: 25, maxHp: 25, ax: 14, az: 0, spd: 1 }; let hunter = null, got = false; r.ai = P.newPrey(r, 14, 5, 0, 0);
      const C = createCritters(world({ rnd, quarry: (x, z, far, only) => (!got && (!only || only === r) && Math.hypot(r.ai.x - x, r.ai.z - z) < far ? { f: r, x: r.ai.x, z: r.ai.z } : null), scare(_, q) { P.alarm(r, r.ai); hunter = q; }, caught() { got = true; } }));
      C.call('fox', 0, 0); let chased = false; run(C, 40, [0, 6, 50], { threat: false }, () => { if (hunter) { chased = true; P.stepPrey(r, r.ai, { dt: 0.05, px: hunter.x, pz: hunter.z, pv: 6, threat: true, bold: false, ground: () => 5, home: [14, 0], rnd }); } }); runs += chased; won += got;
    }
    assert.ok(runs > 45, `${runs} hunts`); assert.ok(won / runs > 0.2 && won / runs < 0.75, `${won} of ${runs}`);
  });
  it('watch you: an owl turns its head after you, flies off without falling, and is gone by day', async () => {
    const { createCritters, headCode } = await import('../src/game/critters.js'), tops = [[0, 15, 0], [30, 17, 0], [0, 16, 34]];
    const C = createCritters(world({ perches: (x, z, r) => tops.filter((p) => Math.hypot(p[0] - x, p[2] - z) < r) })); assert.equal(C.call('owl', 0, 0), 1); const q = C.all[0]; q.yaw = 0; q.kept = false;
    run(C, 3, [14, 6, 14]); assert.ok(Math.abs(q.head - Math.PI / 4) < 0.05); run(C, 3, [14, 6, -14]); assert.ok(q.head > 2.2); for (const a of [-9, 0, 9]) assert.ok(headCode(a) <= -4 && headCode(a) > -4.51);
    run(C, 1, [1, 8, 1]); assert.ok(q.air); run(C, 12, [0, 6, 0], {}, () => assert.ok(q.y > 8)); assert.ok(!q.air && tops.some((p) => p[0] === q.x && p[2] === q.z));
    run(C, 30, [15, 6, 15], { day: 0.5 }); assert.equal(C.all.length, 0);
  });
  it('can be hit, fall and lie, and are then let go', async () => {
    const { createCritters } = await import('../src/game/critters.js'), C = createCritters(world()); C.call('fox', 0, 0); const q = C.all[0], hit = C.onLine([q.x, 5.3, q.z - 2], [q.x, 5.3, q.z + 2], 0.05); assert.equal(hit?.q, q); assert.equal(C.onLine([q.x, 8, q.z - 2], [q.x, 8, q.z + 2], 0.05), null);
    assert.equal(C.hurt(q, 10, [0, 6, 0]), false); assert.equal(q.state, 'flee'); assert.equal(C.hurt(q, 99, [0, 6, 0]), true); C.pack(); assert.ok(C.data[11] <= -6); assert.equal(C.onLine([q.x, 5.3, q.z - 2], [q.x, 5.3, q.z + 2], 0.05), null); run(C, 26, [0, 6, 20]); assert.equal(C.all.length, 0);
  });
  it('a raccoon goes round a wall to the crate, takes three things and makes off; shut in, lit or empty, it is left alone', async () => {
    const { createCritters, pilfer, raccoonAt } = await import('../src/game/critters.js');
    const items = { bread: { kind: 'food' }, brew: { kind: 'food', med: true }, wood: { kind: 'mat' } }; assert.equal(pilfer({ brew: 3, wood: 9, bread: 0 }, items), null); assert.equal(pilfer({ bread: 1, brew: 3 }, items), 'bread');
    assert.equal(raccoonAt(0, 0), false); assert.equal(raccoonAt(0, 4500), false); assert.equal(raccoonAt(4500, 0), true);
    const rob = (wall, k, dark = () => true) => {
      const l = { key: 'c', x: 0, y: 5, z: 0 }, taken = []; let left = 5;
      const C = createCritters(world({ rnd: gen(k * 77 + 1), ground: (x, z) => (wall(x, z) || Math.hypot(x, z) < 0.5 ? null : 5), larders: (x, z, r) => (left > 0 && dark() && Math.hypot(x, z) < r ? [l] : []), take: () => (left > 0 ? (left--, taken.push('bread'), 'bread') : null) }));
      C.call('raccoon', 0, 20); const q = C.all[0]; q.kept = false; run(C, 90, [30, 6, 30], { threat: false }); return { taken: taken.length, q };
    };
    let open = 0, round = 0, shut = 0; for (let k = 1; k <= 20; k++) { open += rob(() => false, k).taken === 3; round += rob((x, z) => Math.abs(z - 5) < 0.3 && Math.abs(x) < 3, k).taken === 3; shut += rob((x, z) => Math.abs(Math.max(Math.abs(x), Math.abs(z)) - 3) < 0.3, k).taken; }
    assert.ok(open >= 19, `${open}`); assert.ok(round >= 14, `${round}`); assert.equal(shut, 0); assert.equal(rob(() => false, 3, () => false).taken, 0);
  });
  it('roaches run from a light, and bats come out of a cave in a stream and are gone', async () => {
    const { createCritters, MOST } = await import('../src/game/critters.js');
    let C = createCritters(world()); assert.ok(C.call('roach', 0, 0) >= 5); run(C, 5, [0, 6.7, 4.5]); assert.ok(C.all.length >= 5, 'not of you, at that distance'); run(C, 5, [0, 6.7, 4.5], { lit: true }); assert.equal(C.all.length, 0);
    C = createCritters(world({ height: () => 3, haunts: () => [{ what: 'bat', key: 'v', x: 0, y: 4, z: -20, dir: [1, 0] }] })); run(C, 1, [0, 6, 0], { day: 0.6 }); assert.equal(C.all.length, 0); const see = [];
    run(C, 5, [0, 6, 0], { day: 0.73, t: 5 }, () => see.push(C.count)); assert.ok(C.all.length === 15 && C.all.length <= MOST.bat && see[0] < 6 && see.at(-1) === 15); assert.ok(C.all.every((q) => q.y > 3.5 && q.y < 25) && C.data.every(Number.isFinite));
    run(C, 60, [0, 6, 0], { day: 0.74, t: 6 }); assert.equal(C.all.length, 0);
  });
});

describe('Who fights whom, and how a leopard hunts', async () => {
  const { FAIR, allies, apart, maul, quarrel, rivals, sideOf, spoils, yourShare } = await import('../src/game/rivals.js');
  const { LEOPARD, stepAmbush } = await import('../src/game/ambush.js'), { quarry } = await import('../src/game/pets.js');
  const one = (kind, x, z = 0, o = {}) => { const m = { kind, hp: 100, maxHp: 100, x, z, y: 0, role: MOB_DEFS[kind]?.role, drops: { bone: 5, hide: 1 }, ...o }; return { m, foe: m, x, z, dP: Math.hypot(x, z), roused: true }; };

  it('gives every enemy a side, and keeps raiders, guards, wardens and bearers of parts out of it', () => {
    for (const k of [...Object.keys(MOB_DEFS), 'wolf', 'leopard', 'coconutCrab']) assert.ok(sideOf(k), k);
    for (const d of SPAWNER_DEFS) { const all = [...d.subtypes, ...Object.values(d.later || {}).flat()]; assert.equal(new Set(all.map(sideOf)).size, 1, d.id); } // none of one nest fight each other
    const w = { kind: 'wolf' }; assert.ok(rivals(w, { kind: 'leopard' }) && rivals(w, { kind: 'scrap_jack', spawnerId: 'spw:1:2:0' }) && !rivals(w, { kind: 'alpha_wolf' }) && !rivals(w, { kind: 'deer' }));
    for (const o of [{ raid: {} }, { part: 'x' }, { apart: true }, { role: 'swoop' }, { spawnerId: 'sg:7:0' }, { spawnerId: 'ironhold:gate' }]) assert.ok(apart({ kind: 'scrap_jack', ...o }), JSON.stringify(o));
    assert.ok(!allies({ kind: 'arc_welder' }, { kind: 'rootling' }) && allies({ kind: 'arc_welder' }, { kind: 'scrap_jack' }));
  });
  it('sends each at the nearest of another side, unless you are nearer or have just hurt it', () => {
    const a = one('wolf', 10), b = one('scrap_jack', 14); quarrel([a, b], 0.3); assert.equal(a.m.foe, b.m); assert.equal(b.m.foe, a.m); assert.equal(quarry(a.m, 10, 0, 0.1, 14), b.m);
    a.m.hp -= 10; quarrel([a, b], 0.3); assert.equal(a.m.foe, null); // your blow
    const c = one('wolf', 2), d = one('scrap_jack', 12); quarrel([c, d], 0.3); assert.ok(!c.m.foe); assert.equal(d.m.foe, c.m); maul(c.m, 5, d.m); quarrel([c, d], 0.3); assert.ok(!c.m.grudge);
    const far = [one('wolf', 60), one('scrap_jack', 61)]; quarrel(far, 0.3); assert.ok(!far[0].m.foe);
    const calm = [one('wolf', 20), one('scrap_jack', 30)]; for (const q of calm) q.roused = false; quarrel(calm, 0.3); assert.ok(!calm[0].m.foe); // passing by
    const same = [one('wolf', 10), one('wolf', 11)]; quarrel(same, 0.3); assert.ok(!same[0].m.foe);
    const cat = one('leopard', 10), dog = one('wolf', 13, 0, {}); quarrel([cat], 0.3); quarrel([cat, dog], 0.3); assert.ok(!cat.m.foe && dog.m.foe === cat.m); maul(cat.m, 5, dog.m); quarrel([cat, dog], 0.3); assert.equal(cat.m.foe, dog.m);
    const idle = one('wolf', 10); idle.asleep = true; idle.roused = false; assert.deepEqual(quarrel([idle, one('scrap_jack', 12)], 0.3), [idle.m]);
  });
  it('gives all of the loot for a fair share of the fight, and less for less', () => {
    const { m } = one('wolf', 5); assert.equal(spoils(m), m.drops); maul(m, 60, {}); assert.ok(yourShare(m) >= FAIR); assert.equal(spoils(m), m.drops);
    maul(m, 20, {}); assert.deepEqual(spoils(m), { bone: 2 }); maul(m, 500, {}); assert.equal(m.hp, 0); assert.deepEqual(spoils(m), {});
  });

  // the player at the origin, looking along +x. look(t, a): which way
  const hunt = (secs, { look = () => [1, 0], go = () => [0, 0], from = [-20, 6], hp = 130, shut = false, at } = {}) => {
    const f = { hp, maxHp: 130 }, a = { state: 'stalk', x: from[0], z: from[1], yaw: 0 }, p = { x: 0, z: 0 }, log = []; let t = 0;
    const move = (yaw, m) => { a.x += Math.cos(yaw) * m; a.z += Math.sin(yaw) * m; }, dt = 1 / 60;
    for (; t < secs; t += dt) {
      const [fx, fz] = look(t, a, p), [vx, vz] = go(t, a, p); p.x += vx * dt; p.z += vz * dt; at?.(t, f, a);
      const did = stepAmbush(f, a, { dt, x: p.x, z: p.z, fx, fz, vx, vz, bold: true, level: true, home: 10, rnd: () => 0.5, shut: () => shut, steer: (x, z, sp) => { if (x !== null) { a.yaw = Math.atan2(z - a.z, x - a.x); move(a.yaw, sp * dt); } }, leap: (m) => move(a.yaw, m) });
      if (did) log.push([did, t, Math.hypot(a.x - p.x, a.z - p.z), a.x - p.x]);
    }
    return { log, a, f };
  };
  it('has the leopard steal up from behind, warn once, spring once and run', () => {
    for (const from of [[-20, 6], [2, 24], [5, -28]]) { const { log } = hunt(20, { from }); assert.deepEqual(log.slice(0, 2).map((l) => l[0]), ['growl', 'hit'], String(from)); assert.ok(log[0][3] < 0, 'from behind'); }
    const { a } = hunt(9); assert.ok(['flee', 'lurk', 'stalk'].includes(a.state)); const again = hunt(150).log.filter((l) => l[0] === 'hit'); assert.equal(again.length, LEOPARD.tries);
  });
  it('misses one who steps aside at the growl, and catches one who walks on', () => {
    let warned = 0; const { log } = hunt(20, { go: (t, a) => { if (a.state === 'coil' || a.state === 'leap') { warned++; return [0, 6]; } return [0, 0]; } }); assert.ok(warned); assert.deepEqual(log.slice(0, 2).map((l) => l[0]), ['growl', 'miss']);
    assert.equal(hunt(30, { go: () => [4, 0] }).log[1]?.[0], 'hit');
  });
  it('stands still while looked at, and gives it up; keeps off behind walls; runs when hurt, limping when badly', () => {
    const eyes = hunt(4, { look: (t, a, p) => [a.x - p.x, a.z - p.z] }); assert.ok(!eyes.log.length && eyes.a.gait === 0 && Math.abs(eyes.a.x + 20) < 0.1); assert.equal(hunt(6, { look: (t, a, p) => [a.x - p.x, a.z - p.z] }).a.state, 'flee');
    assert.ok(!hunt(20, { shut: true }).log.length);
    const shot = (by) => hunt(4, { at: (t, f) => { if (t > 1 && !f.shot) { f.shot = 1; f.hp -= by; } } }).a, well = shot(20), lame = shot(80), far = (a) => Math.hypot(a.x, a.z); assert.ok(far(well) > far(lame) + 8 && lame.gait < 1);
  });
});

describe('Ways of hunting, and the coats of the wild', async () => {
  const { PACK, createPacks } = await import('../src/game/packs.js'), { FOLLOWERS, GUARD, ROAM, STYLE, stepGuard, stroll, styleOf } = await import('../src/game/styles.js');
  const { CATS, WOLVES, breedOf, catOf, coatSeed, wolvesOf } = await import('../src/game/breeds.js'), { TAME } = await import('../src/game/pets.js');
  const you = { x: 0, z: 0, fx: 1, fz: 0 }, rnd = ((k) => () => (k = (k * 16807) % 2147483647) / 2147483647)(5);
  // a pack that goes where it is told, and bites from 1.5 m
  const chase = (n, secs, each) => {
    const P = createPacks(), all = Array.from({ length: n }, (_, i) => ({ m: { hp: 50, maxHp: 50, leader: i === 0 }, x: 14 + i, z: i * 2 })), bites = []; let ring = 0, seen = 0, out = 0, k = 0;
    for (let t = 0; t < secs; t += 0.05, k++) {
      P.tick(0.05); each?.(t, all); const live = all.filter((q) => q.m.hp > 0), broke = P.step('a', live, live, you, 0.05); if (broke) return { broke: t, all };
      for (const q of live) {
        const o = q.m.order, tx = o.go === 'round' ? o.x : 0, tz = o.go === 'round' ? o.z : 0, d = Math.hypot(tx - q.x, tz - q.z), s = Math.min(d, 7 * 0.05); if (d > 0.01) { q.x += (tx - q.x) / d * s; q.z += (tz - q.z) / d * s; }
        const near = Math.hypot(q.x, q.z); if (o.go === 'dart' && near < 1.5) { q.m.landed = true; bites.push({ back: q.x < 0, by: q.m }); } if (t > 6) { seen++; if (near > 4) ring++; if (o.go === 'dart') out++; }
      }
    }
    return { bites, ring: ring / seen, out: out / (k - 120), all };
  };

  it('has a pack stand round you while one or two dart in, each in turn, and mostly from behind', () => {
    for (const n of [3, 4, 5]) { const { bites, ring, out } = chase(n, 60); assert.ok(bites.length > 12 && bites.length < 80, `${n}: ${bites.length}`); assert.ok(ring > 0.55, `${n}: ${ring}`); assert.ok(out <= (n > 3 ? 2 : 1), String(out)); assert.equal(new Set(bites.map((b) => b.by)).size, n); assert.ok(bites.filter((b) => b.back).length > bites.length / 2, 'behind'); }
    const { bites } = chase(1, 10); assert.ok(bites.length > 5); // alone, it simply comes
  });
  it('breaks a pack when its leader falls, or half of it', () => {
    const lead = chase(5, 20, (t, all) => { if (t > 5) all[0].m.hp = 0; }); assert.ok(lead.broke < 5.2 && lead.all.slice(1).every((q) => q.m.order.go === 'flee' && q.m.cowed === PACK.cowed));
    assert.equal(chase(4, 8, (t, all) => { if (t > 5) all[3].m.hp = 0; }).broke, undefined); assert.ok(chase(4, 8, (t, all) => { if (t > 5) all[2].m.hp = all[3].m.hp = 0; }).broke < 5.2);
  });
  it('keeps a guard to its post, and mends it there, but lets it answer a blow', () => {
    const g = { x: 0, z: 0, hp: 100, maxHp: 100, aggro: true }; stepGuard(g, 0.1, 20); g.x = GUARD.leash + 1; stepGuard(g, 0.1, 20); assert.ok(!g.aggro && g.homing); assert.deepEqual(stroll(g, 'guard', 0.1, () => true).slice(0, 2), [0, 0]);
    g.aggro = true; g.homing = false; g.hp = 60; stepGuard(g, 0.1, 20); assert.ok(g.aggro && g.sore > 0); g.x = GUARD.far + 1; stepGuard(g, 0.1, 40); assert.ok(!g.aggro); g.x = 0; for (let t = 0; t < 40; t++) stepGuard(g, 1, 90); assert.equal(g.hp, 100); assert.equal(stroll(g, 'guard', 0.1, () => true), null);
    g.foe = { x: 40, z: 0 }; g.x = GUARD.leash + 1; stepGuard(g, 0.1, 90); assert.ok(g.homing && !g.foe, 'drawn off by a rival');
  });
  it('sends a roamer about its country, over dry ground, and never stuck', () => {
    const m = { x: 100, z: 50 }; let far = 0, gone = 0; for (let t = 0; t < 600; t += 0.1) { const w = stroll(m, 'roamer', 0.1, (x) => x > 90, rnd); if (w) { const d = Math.hypot(w[0] - m.x, w[1] - m.z); m.x += (w[0] - m.x) / d * 0.15; m.z += (w[1] - m.z) / d * 0.15; gone += 0.15; } far = Math.max(far, Math.hypot(m.x - 100, m.z - 50)); assert.ok(m.x > 89); } assert.ok(gone > 300 && far > ROAM.least && far <= ROAM.most + 1, `${gone} ${far}`);
    const held = { x: 0, z: 0 }; let ways = new Set(); for (let t = 0; t < 60; t += 0.1) { stroll(held, 'roamer', 0.1, () => true, rnd); if (held.way) ways.add(held.way[0]); } assert.ok(ways.size > 10); // against a wall, it thinks of somewhere else
  });
  it('has wolves, cats, deer and rabbits the right way out, back lit from above', async () => {
    const { meshDeer, meshLeopard, meshRabbit, meshWolf } = await import('../src/world/meshes.js');
    for (const mesh of [meshWolf, meshLeopard, meshDeer, meshRabbit]) { const m = mesh(), was = [...m.i]; m.outward(); assert.deepEqual([...m.i], was, mesh.name); }
    for (const mesh of [meshWolf, meshLeopard]) { const m = mesh(); let up = 0, all = 0; for (let t = 0; t < m.i.length; t += 3) { const [a, b, c] = [0, 1, 2].map((k) => m.p.slice(m.i[t + k] * 3, m.i[t + k] * 3 + 3)); if (Math.abs(a[0] + b[0] + c[0]) < 0.9 && a[1] + b[1] + c[1] > 2.1) { all++; if ((b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]) > 0) up++; } } assert.ok(all > 10 && up === all, `${up}/${all}`); }
  });
  it('names real enemies, and leaves raids, dungeons and capitals alone', () => {
    for (const k of [...Object.keys(STYLE), ...Object.keys(FOLLOWERS)]) assert.ok(MOB_DEFS[k], k); assert.equal(styleOf({ mobId: 'heavy_loader', spawnerId: 'spw:1:1:0' }), 'guard');
    for (const o of [{ raid: {} }, { spawnerId: 'sg:1:0' }, { spawnerId: 'ironhold:x' }, { apart: true }]) assert.equal(styleOf({ mobId: 'heavy_loader', ...o }), null);
  });
  it('gives each country its own wolves and cats, more than one coat in each, and the giants only beyond the first ring', () => {
    for (const dominant of ['north', 'south', 'east', 'west', 'warzone']) for (const ring of [1, 2, 3]) {
      const w = new Set(), c = new Set(); for (let r = 0.005; r < 1; r += 0.01) { w.add(wolvesOf({ dominant, ring }, r).id); c.add(catOf({ dominant, ring }, r).id); }
      if (dominant !== 'warzone') assert.ok(w.size > 1 && w.size + c.size > 2, dominant + ring); if (ring === 1) for (const big of ['dire', 'tiger', 'lion']) assert.ok(!w.has(big) && !c.has(big)); else assert.ok(w.has('dire'));
    }
    for (const b of [...WOLVES, ...CATS]) { assert.ok(TAME[b.kind]); for (const r of [0, 0.5, 0.9999]) assert.equal(breedOf(b.kind, coatSeed(b, r)), b); } assert.ok(coatSeed(WOLVES[4], 0) >= 4.45);
  });
});

describe('Those that lie in wait, keep off, or warn you', async () => {
  const { BURIED, LIE, SKIRT, TERRITORY, skirt, stepBuried, stepTerritory } = await import('../src/game/tactics.js'), { STYLE } = await import('../src/game/styles.js');
  const lie = (mobId, secs, walk) => { // walk(t, m, p): how you go
    const m = { mobId, x: 0, z: 0, hp: 50, maxHp: 50, speed: 7, yaw: 0 }, p = { x: 20, z: 0 }, log = []; let fights = 0;
    for (let t = 0; t < secs; t += 1 / 60) {
      const [vx, vz] = walk(t, m, p); p.x += vx / 60; p.z += vz / 60;
      const did = stepBuried(m, 1 / 60, { d: Math.hypot(p.x - m.x, p.z - m.z), x: p.x, z: p.z, vx, vz, bold: true, rnd: () => 0.5, go: (x, z) => { m.x += x; m.z += z; } });
      if (did === 'fight') fights++; else if (did) log.push([did, t, Math.hypot(p.x - m.x, p.z - m.z), m.sunk]);
    }
    return { m, log, fights };
  };
  it('has every one of a kind known to its table', () => { for (const [k, s] of Object.entries(STYLE)) assert.equal(s === 'buried', !!BURIED[k], k); });
  it('keeps a snake hidden until you tread near, and gives you time to turn aside', () => {
    assert.deepEqual(lie('sand_viper', 20, () => [0, 0]).log, []); assert.equal(lie('sand_viper', 5, () => [0, 0]).m.sunk, 1);
    const on = lie('sand_viper', 12, (t, m, p) => (p.x > -4 ? [-3, 0] : [0, 0])).log; assert.deepEqual(on.slice(0, 3).map((l) => l[0]), ['rises', 'hit', 'digs']); assert.ok(on[0][2] > BURIED.sand_viper.near - 0.3 && on[1][1] - on[0][1] > LIE.rise && on[2][2] > 12);
    const off = lie('moss_adder', 7, (t, m) => (['rise', 'dart'].includes(m.lie?.state) ? [0, 5] : [-3, 0])).log; assert.ok(off.length && !off.some((l) => l[0] === 'hit'));
    const m = { mobId: 'sand_viper', x: 0, z: 0, hp: 50, maxHp: 50, speed: 7 }, e = { d: 15, x: 15, z: 0, vx: 0, vz: 0, bold: true, go() {}, rnd: () => 0 }; stepBuried(m, 0.1, e); m.hp = 30; assert.equal(stepBuried(m, 0.1, e), 'rises'); // found out
  });
  it('has the crab come up, shell you, and dig itself another place', () => { const { log, fights } = lie('mortar_crab', 40, (t, m, p) => (p.x > 12 && t < 5 ? [-4, 0] : [0, 0])); assert.ok(log.filter((l) => l[0] === 'rises').length >= 3 && log.some((l) => l[0] === 'digs') && !log.some((l) => l[0] === 'hit')); assert.ok(fights > 20 * 60 && fights < 35 * 60, String(fights)); });
  it('has a skirmisher keep off, run when rushed, and tire', () => {
    const run = (chase, secs) => { const m = { atkRange: 20, swingT: 0 }; let d = 18, least = 99, shots = 0, cd = 0; for (let t = 0; t < secs; t += 0.05) { const s = skirt(m, 0.05, d); d += s.away * s.pace * 5.2 * 0.05 - chase * 0.05; cd -= 0.05; m.swingT = Math.max(0, m.swingT - 0.05); if (s.fires && d < 20 && cd <= 0) { shots++; cd = 2; m.swingT = 0.3; } least = Math.min(least, d); if (d < 2) return { caught: t, shots }; } return { d, least, shots }; };
    const still = run(0, 30); assert.ok(still.d > 20 * SKIRT.keep[0] - 1 && still.d <= 20 && still.shots > 9); assert.ok(run(6.5, 30).caught < 12); assert.equal(run(2, 30).caught, undefined);
  });
  it('has the territorial warn you, and let you go if you go', () => {
    const at = (ds, m = { x: 0, z: 0, hp: 9, aggroR: 30 }) => { const log = []; ds.forEach((d) => { for (let k = 0; k < 10; k++) { const did = stepTerritory(m, 0.1, d, true); if (did) log.push(did); } }); return { log, m }; };
    assert.deepEqual(at(Array(20).fill(29)).log, []); const pass = at([26, 22, 18, 22, 26, 30, 34, 34, 34]); assert.ok(pass.log.includes('warns') && !pass.log.includes('charges')); assert.ok(pass.m.temper < 0.2);
    assert.ok(at(Array(9).fill(17)).log.includes('charges')); assert.ok(at([26, 10]).log.includes('charges')); const shot = at([25]); shot.m.hp = 5; assert.equal(stepTerritory(shot.m, 0.1, 25, true), 'charges');
    shot.m.x = TERRITORY.far + 1; assert.equal(stepTerritory(shot.m, 0.1, 15, true), 'leaves'); assert.ok(!shot.m.aggro && stepTerritory(shot.m, 0.1, 11, true) !== 'charges');
  });
});

describe('Swarms', async () => {
  const { SWARM, SWARMS, comeOut, stepSwarm, swarmSize } = await import('../src/game/swarm.js');
  const run = (from, n, secs, { lit = false, lures = [], you = () => [0, 0], each, shut = false } = {}) => {
    const rnd = ((k) => () => (k = (k * 16807) % 2147483647) / 2147483647)(9), g = { kind: SWARMS[from], most: n, lost: [] }, all = comeOut(n, 14, 0, rnd).map(([x, z], k) => ({ x, z, k, hp: 15, swarmHp: 15, speed: 6.6 })), bites = []; let close = 9, near = 0, steps = 0;
    for (let t = 0; t < secs; t += 1 / 30) {
      const [x, z] = you(t); each?.(t, all, g); const live = all.filter((m) => m.hp > 0 && !m.gone); if (!live.length) break;
      stepSwarm(g, live, 1 / 30, { x, z, lit, lures, rnd, go: (m, a, b) => { m.x = a; m.z = b; }, bite: (m) => !shut && !!bites.push([t, m]), gone: (m) => { m.gone = true; } });
      if (t > 6) { steps++; near += live.filter((m) => Math.hypot(m.x - x, m.z - z) < 7).length / live.length; for (const p of live) for (const q of live) if (p !== q) close = Math.min(close, Math.hypot(p.x - q.x, p.z - q.z)); }
    }
    return { all, bites, close, near: near / steps };
  };
  it('names real enemies, small and weak, more of them farther out, and says what scatters them', () => {
    for (const [from, S] of Object.entries(SWARMS)) { const d = MOB_DEFS[S.mob]; assert.ok(MOB_DEFS[from] && d && S.hint); assert.ok(d.hp * S.hp < 25 && d.dmg * S.dmg <= 5, from); assert.ok(SPAWNER_DEFS.some((n) => n.subtypes.includes(from)), from); } assert.deepEqual([1, 2, 3].map(swarmSize), [6, 8, 10]); assert.ok(SWARM.room >= 2 * swarmSize(3));
  });
  it('surrounds you, no two in one place, and bites no faster for being more', () => {
    const six = run('rootling', 6, 20), ten = run('rootling', 10, 20); for (const r of [six, ten]) { assert.ok(r.near > 0.8, String(r.near)); assert.ok(r.close > 0.15, String(r.close)); assert.ok(r.bites.length > 20 && r.bites.length <= 20 / SWARM.gap, String(r.bites.length)); } assert.ok(new Set(ten.bites.map((b) => b[1])).size >= 7); // they take turns
    assert.equal(run('rootling', 8, 10, { shut: true }).bites.length, 0);
  });
  it('keeps off a flame if it is of a kind that does, though one or another dares', () => {
    const dark = run('rootling', 8, 30).bites.length, lit = run('rootling', 8, 30, { lit: true }).bites.length; assert.ok(lit > 0 && lit < dark * 0.45, `${lit}/${dark}`); assert.ok(run('cinder_imp', 8, 30, { lit: true }).bites.length > dark * 0.8);
    assert.equal(run('swarm_wasp', 8, 20, { lures: [{ x: 0, z: 0 }] }).bites.length, 0); // beside a campfire
  });
  it('scatters from what it fears, comes on again, and gives up when few are left', () => {
    const far = (r) => Math.min(...r.all.filter((m) => m.hp > 0).map((m) => Math.hypot(m.x, m.z))), blow = (type) => (t, all) => { if (t > 8 && !all.hit) { all.hit = 1; all[0].hp -= 5; all[0].lastBlow = type; } };
    assert.ok(far(run('rootling', 8, 10, { each: blow('fire') })) > 8); assert.ok(far(run('rootling', 8, 10, { each: blow('slash') })) < 4); assert.ok(run('rootling', 8, 25, { each: blow('fire') }).bites.some((b) => b[0] > 15));
    const few = run('rootling', 8, 25, { each: (t, all) => { if (t > 6) all.slice(2).forEach((m) => { m.hp = 0; }); } }); assert.ok(few.all.slice(0, 2).every((m) => m.gone)); assert.ok(!few.bites.some((b) => b[0] > 6.1));
  });
});

describe('Blows, and how to meet them', async () => {
  const { BLOW, GUARD, SHIELDS, coverOf, createGuard, reel, stepBlow, windOf } = await import('../src/game/guard.js'), { ITEMS } = await import('../src/game/items.js');
  const you = { x: 0, z: 0, fx: 0, fz: 1 }, ahead = { x: 0, z: 2 }, sword = coverOf(ITEMS.steel_sword, ''), kite = coverOf(ITEMS.steel_sword, 'oh_iron_kite');
  const up = (secs) => { const g = createGuard(); g.step(1, false, true); g.step(0.01, true, true); g.step(secs, true, true); return g; };
  it('are kept off in part from in front, for stamina, and not at all from behind', () => {
    const g = up(1), r = g.meet(20, ahead, you, sword, 100); assert.equal(r.did, 'blocks'); assert.ok(r.take === 10 && r.cost > 0); assert.equal(g.meet(20, { x: 0, z: -2 }, you, sword, 100).take, 20); assert.equal(g.meet(20, { x: 2, z: 0 }, you, sword, 100).did, '');
    const s = g.meet(20, ahead, you, kite, 100); assert.ok(s.take < 4 && s.cost < r.cost); assert.ok(g.meet(20, ahead, you, kite, 100, true).take > 10); assert.equal(createGuard().meet(20, ahead, you, kite, 100).take, 20);
    for (const id of Object.keys(SHIELDS)) assert.ok(AUGMENTS[id].fx.dmgReduce <= 0.1 && AUGMENTS[id].desc.includes(`${Math.round(SHIELDS[id] * 100)}%`), id); assert.ok(!coverOf(Object.values(ITEMS).find((i) => i.twoHanded), 'oh_iron_kite').shield);
  });
  it('break a guard with no breath behind it, for a while', () => {
    const g = up(1), r = g.meet(30, ahead, you, sword, 5); assert.equal(r.did, 'breaks'); assert.ok(r.take > 15 && r.take < 30); g.step(0.1, true, true); assert.ok(!g.up); g.step(GUARD.open, true, true); assert.ok(g.up);
  });
  it('are parried only just after the guard goes up, not by tapping, and never a ram or a slam', () => {
    assert.deepEqual(up(0.1).meet(40, ahead, you, sword, 100), { take: 0, cost: 0, did: 'parries' }); assert.equal(up(0.3).meet(40, ahead, you, sword, 100).did, 'blocks'); assert.equal(up(0.1).meet(40, ahead, you, sword, 100, true).did, 'blocks'); assert.equal(up(0.3).meet(40, ahead, you, coverOf(ITEMS.steel_sword, 'oh_dagger'), 100).did, 'parries');
    const g = up(0.1); for (let i = 0; i < 3; i++) { g.step(0.1, false, true); g.step(0.1, true, true); } assert.equal(g.meet(40, ahead, you, sword, 100).did, 'blocks');
    const m = { stun: 0, maxHp: 90, wind: 0.2 }; reel(m); assert.ok(m.stun > 1 && m.wind === 0); const big = { maxHp: 2000 }; reel(big); assert.ok(big.stun < 1);
  });
  it('give warning, and miss one who has stepped away', () => {
    assert.ok(windOf({ role: 'melee' }) < windOf({ role: 'brute' })); const m = { role: 'melee', cd: 1.2 }; assert.equal(stepBlow(m, 0.1), 'draws'); assert.equal(stepBlow(m, 0.1), 'hold'); assert.equal(stepBlow(m, 0.4), 'lands'); assert.ok(Math.abs(m.atkT + BLOW.wind - 1.2) < 1e-9);
    let x = 0, z = 0; for (let i = 0; !x && i < 3600; i++) { const u = (i % 60) * 8 - 240, v = Math.floor(i / 60) * 8 - 240; if ([0, 8, -8].every((d) => landH(u + d, v) > 3 && landH(u, v + d) > 3) && Math.abs(landH(u + 6, v) - landH(u - 6, v)) < 2) { x = u; z = v; } }
    const fight = (away, stay, at = 2.2) => { const got = [], heard = [], player = { ...createPlayer(), takeDamage: (n) => { got.push(n); } }, ai = createCombatAI({ device: { createBuffer: () => ({}) }, queue: { writeBuffer() {} }, BU: {}, player, playSfx: (k) => heard.push(k), onDamageFlash() {}, onMeet: (n) => (stay === 'parry' ? 0 : n) });
      const m = ai.spawnDynMob('scrap_jack', x + at, z, 1, null, 0); m.aggro = true; m.atkT = 0; let px = x, first = 0, drew = 0; for (let t = 0; t < 3; t += 1 / 30) { if (m.wind > 0 && !drew) drew = t; if (away && m.wind > 0) px -= 4.4 / 30; ai.tick({ dt: 1 / 30, tNow: t, px, py: landH(px, z) + 1.7, pz: z, vx: 0, vz: 0, canAggro: true, ciP: 0, cjP: 0, chunks: new Map(), ckey: (i, j) => `${i},${j}` }); if (got.length && !first) first = t; } return { got, heard, first, drew }; };
    const still = fight(false); assert.ok(still.got.length >= 2); assert.ok(still.first - still.drew > 0.3, `${still.drew} ${still.first}`); const back = fight(true); assert.equal(back.got.length, 0); assert.ok(back.heard.includes('swing')); assert.ok(fight(true, '', 1.2).got.length, 'too near to walk out of it'); const off = fight(false, 'parry'); assert.equal(off.got.length, 0); assert.ok(!off.heard.includes('hit'));
  });
});

describe('Stagger, and stepping aside', async () => {
  const { DODGE, SHAKE, createDodge, shake, shaken, weightOf } = await import('../src/game/guard.js'), { ITEMS } = await import('../src/game/items.js');
  const blows = (id, m) => { let n = 0; while (!shake(m, 12, weightOf(ITEMS[id]), n * 0.4) && n < 50) n++; return n + 1; }, foe = () => ({ hp: 100, maxHp: 100, run: {}, aim: {} });
  it('comes soonest from a mace, for the same harm, and puts off what they were at', () => {
    const m = foe(); assert.ok(blows('copper_mace', m) < blows('axe', foe())); assert.ok(m.reel > 1 && m.stun > 1 && !m.run && !m.aim); assert.ok(blows('axe', foe()) < blows('copper_spear', foe())); assert.ok(!shake(m, 99, 1, 9), 'not while it reels');
  });
  it('fades if they are let be, and is harder each time', () => {
    const m = foe(); shake(m, 20, 1, 0); assert.ok(shaken(m, 1) > 0.5); assert.equal(shaken(m, 9), 0); shake(m, 20, 1, 9); assert.ok(!(m.reel > 0));
    const n = foe(), first = blows('copper_mace', n); n.reel = 0; assert.ok(blows('copper_mace', n) > first); assert.ok(!shake({ hp: 0, maxHp: 100 }, 99, 1, 0)); assert.ok(!shake(foe(), 90, 1, 0), 'never at one blow'); assert.ok(SHAKE.shot < weightOf(ITEMS.axe));
  });
  it('is a short step that nothing touches at first, costs breath, and is worse in armour', () => {
    const step = (armour) => { const d = createDodge(), cost = d.go(0, 5, armour, 100); let z = 0, safe = 0; for (let i = 0; i < 60 && d.on; i++) { z += d.z / 60; safe += d.safe / 60; d.step(1 / 60); } return { d, cost, z, safe }; };
    const light = step(0), plate = step(0.6); assert.ok(light.z > 2.5 && light.z < 3.5, String(light.z)); assert.ok(plate.z < light.z && plate.safe < light.safe && plate.cost > light.cost && plate.safe > 0.1);
    assert.equal(light.d.go(0, 1, 0, 100), 0, 'not at once again'); light.d.step(DODGE.rest); assert.equal(light.d.go(0, 1, 0, 5), 0, 'nor out of breath'); assert.ok(light.d.go(0, 1, 0, 100) > 0);
  });
});

describe('Shields in the hand', async () => {
  const { VM_PARTS, meshViewmodel } = await import('../src/world/meshes.js'), { SHIELDS } = await import('../src/game/guard.js'), { readFileSync } = await import('node:fs'), src = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  it('are drawn, every one that blocks, of parts there are, and the right way out', () => {
    const table = src.slice(src.indexOf('const VM_SHIELD'), src.indexOf('function vmConfig')); for (const id of Object.keys(SHIELDS)) assert.ok(table.includes(`${id}: {`), id);
    const parts = [...table.matchAll(/part: '(\w+)'/g)].map((m) => m[1]); assert.equal(parts.length, 6);
    for (const p of parts) { assert.ok(VM_PARTS.includes(p), p); const { p: P, i: I } = meshViewmodel(p); let vol = 0; for (let k = 0; k < I.length; k += 3) { const [a, b, c] = [0, 1, 2].map((q) => P.slice(I[k + q] * 3, I[k + q] * 3 + 3)); vol += a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0]); } assert.ok(Number.isFinite(vol) && vol > 0, `${p} ${vol}`); }
  });
});

describe('Glasses to see far with', async () => {
  const { GLASSES, clearness, landClear, lookedAt } = await import('../src/game/sight.js'), { ITEMS } = await import('../src/game/items.js'), { placesNear } = await import('../src/world/places.js');
  const eye = { x: 0, y: 10, z: 0, yaw: 0, pitch: 0 }, thing = (o) => ({ x: 0, y: 5, z: -500, r: 5, h: 20, far: 1000, ...o }); // yaw 0 looks north, toward -z
  it('are things to carry, that do no harm, and the northern one is the better', () => {
    for (const id of Object.keys(GLASSES)) assert.ok(ITEMS[id]?.wclass === 'glass' && !ITEMS[id].huntDmg && !goesOn(ITEMS[id]), id); assert.ok(GLASSES.spyglass.zoom > GLASSES.looking_tube.zoom && GLASSES.spyglass.places > GLASSES.looking_tube.places);
  });
  it('tell what is in the middle, within reach, whichever way you face', () => {
    const a = thing({ n: 1 }), b = thing({ n: 2, x: 200 }), far = thing({ n: 3, z: -2000 }); assert.equal(lookedAt([b, a, far], eye, 0.04).thing.n, 1); assert.equal(lookedAt([far], eye, 0.04), null); assert.equal(lookedAt([b], eye, 0.04), null);
    assert.equal(lookedAt([thing({ x: 500, z: 0 })], { ...eye, yaw: Math.PI / 2 - 4 * Math.PI }, 0.04)?.d, 500); assert.equal(lookedAt([a], { ...eye, pitch: 0.5 }, 0.04), null); assert.equal(lookedAt([a, thing({ n: 4, x: 8 })], eye, 0.04, (t) => t.n === 4).thing.n, 4);
  });
  it('see less in fog, rain and the dark, and not through hills', () => {
    const c = clearness({}, 1); assert.equal(c, 1); assert.ok(clearness({ fog: 1 }, 1) < 0.2 && clearness({ rain: 1 }, 1) < 0.6 && clearness({}, 0) < 0.6);
    const hill = (x, z) => (Math.abs(z + 250) < 30 ? 40 : 0); assert.ok(!landClear(hill, eye, 0, 20, -500)); assert.ok(landClear(hill, eye, 0, 20, -200)); assert.ok(landClear(hill, eye, 0, 200, -500)); assert.ok(landClear(() => 0, eye, 0, 20, -3000));
  });
  it('mark places on the map, which is not the same as having been there, and that is kept', () => {
    const p = createPlayer(), h = placesNear(5000, 0, 6000).find((q) => q.type === 'harbor'); assert.ok(h); assert.ok(p.chartPlace(h)); assert.ok(!p.chartPlace(h)); assert.ok(!p.state.places.includes(h.id));
    const q = createPlayer(); q.loadState(JSON.parse(JSON.stringify(p.exportState()))); assert.deepEqual(q.state.charted, [h.id]); assert.ok(q.discoverPlace(h)); assert.ok(!q.chartPlace(h));
  });
});

describe('Enhancement Goggles', async () => {
  const { GOGGLES, frameOf, nextStep, nightGain } = await import('../src/game/sight.js');
  it('are worn on the head and burn a cell there is', () => { assert.equal(AUGMENTS[GOGGLES.id].slot, 'head'); assert.equal(ITEMS[GOGGLES.cell].ammoType, 'cell'); assert.ok(AUGMENTS[GOGGLES.id].desc.includes(`${GOGGLES.lasts} seconds`)); });
  it('go on, nearer, and off again', () => { const seen = []; for (let k = -1, i = 0; i < 4; i++) seen.push(k = nextStep(k)); assert.deepEqual(seen, [0, 1, -1, 0]); });
  it('lift the dark, and leave the day alone', () => { assert.equal(nightGain(1, false), 1); assert.equal(nightGain(0, false), GOGGLES.gain); assert.ok(nightGain(1, true) > 3 && nightGain(0.5, false) < GOGGLES.gain); });
  it('frame a creature where it is on the screen', () => {
    const v = { x: 0, y: 0, z: 0, f: [0, 0, -1], r: [1, 0, 0], u: [0, 1, 0], tx: 1, ty: 0.5 }, at = (x, y, z) => frameOf(v, x, y, z, 1, 2, 1000, 500);
    const m = at(0, -1, -20); assert.deepEqual([m.x, m.y], [500, 250]); assert.ok(at(5, -1, -20).x > 500 && at(0, 3, -20).y < 250 && at(0, -1, -10).h > m.h); assert.equal(at(0, 0, 20), null); assert.equal(at(50, 0, -20), null);
  });
});

describe('the Dew Scrying Dish', async () => {
  const { DISH, chunksAbout, gathered, readVision, sightsOf } = await import('../src/game/dish.js');
  it('looks at the land about it, the nearest first', () => {
    const l = chunksAbout(1000, -500, DISH.life, 96), off = ([i, j]) => Math.hypot((i + 0.5) * 96 - 1000, (j + 0.5) * 96 + 500); assert.ok(l.length > 60 && l.length < 100); assert.equal(new Set(l.map(String)).size, l.length); assert.ok(l.every((c, k) => off(c) <= DISH.life && (!k || off(l[k - 1]) <= off(c))));
  });
  it('shows nests, prowlers, and herds and packs as one each, but nothing dead and no lone deer', () => {
    const f = (kind, ax, o) => ({ id: kind + ax, kind, name: kind, ax, az: 0, ...o }), got = sightsOf({ nodes: [{ id: 'n', type: 'spawner', spawnerKind: 0, x: 1, z: 2 }, { id: 'd', type: 'spawner', spawnerKind: 0, dead: true }, { type: 'tree' }], solitarySpawns: [{ id: 's', mobId: Object.keys(MOB_DEFS)[0], x: 3, z: 4 }],
      fauna: [f('deer', 0), f('deer', 10), f('turkey', 5), f('rabbit', 1), f('rabbit', 2), f('wolf', 0, { pack: 'p' }), f('wolf', 4, { pack: 'p', leader: true, name: 'Grey · leads the pack' }), f('leopard', 9, { dead: true })] });
    assert.deepEqual(got.map((m) => [m.icon, m.n, m.foe]), [['💀', 1, true], ['⚠️', 1, true], ['🦌', 2, false], ['🐺', 2, true]]); assert.equal(got[2].x, 5); assert.equal(got[3].name, 'Grey');
  });
  it('puts what is alike and close together as one mark, the most dangerous first, and leaves what it was given alone', () => {
    const l = [{ name: 'Deer', icon: '🦌', x: 0, z: 0, n: 3 }, { name: 'Deer', icon: '🦌', x: 40, z: 0, n: 2 }, { name: 'Deer', icon: '🦌', x: 400, z: 0, n: 2 }, { name: 'Moss Adder', icon: '⚠️', foe: true, x: 1, z: 0, n: 1 }], g = gathered(l);
    assert.deepEqual(g.map((m) => [m.name, m.n]), [['Moss Adder', 1], ['Deer', 5], ['Deer', 2]]); assert.equal(l[0].n, 3);
  });
  it('can be built and poured with what there is, and is kept in a save', () => { for (const id of [...Object.keys(PIECE_MAP.scrying_dish.cost), ...Object.keys(DISH.cost)]) assert.ok(ITEMS[id], id); assert.deepEqual(readVision({ x: 1, z: 2, left: 9, marks: [] }), { x: 1, z: 2, left: 9 }); for (const v of [null, {}, { x: 1, z: 2, left: 0 }]) assert.equal(readVision(v), null); });
  it('foresees the raid that then comes, and changes neither how often they come nor their rest', () => {
    const base = Array.from({ length: 24 }, (_, i) => ({ id: `w${i}`, type: i % 3 ? 'wall' : 'foundation', x: (i % 4) * 3, y: 2, z: Math.floor(i / 4) * 3, rot: 0, matTier: 'wood', hp: 100 })), make = (saved, n = 11) => createRaids(saved, { landH: () => 5, cardinalAt: () => ({ ring: 1, dominant: 'north' }), rnd: () => (n = (n * 16807) % 2147483647) / 2147483647 });
    const r = make({ rest: 0 }), plain = make({ rest: 0 }); let came = 0, other = 0;
    for (let i = 0; i < 400; i++) { let o = r.foresee(base); assert.equal(r.foresee(base), o); const q = make(JSON.parse(JSON.stringify(r.export()))); assert.deepEqual(q.foresee(base), o); const p = r.dusk(base); assert.equal(p, o); if (p) { came++; r.over(); assert.equal(r.foresee(base), null); } if (plain.dusk(base)) { other++; plain.over(); } }
    assert.equal(came, other); const s = make({ rest: 0 }); let o = null; while (!o) { o = s.foresee(base); if (!o) s.dusk(base); } assert.equal(s.dusk([]), null, 'the base is gone');
  });
});

describe('the Obsidian Scrying Mirror', async () => {
  const { MIRROR, placesFor, viewOf } = await import('../src/game/mirror.js');
  it('is built of western goods', () => { for (const id of Object.keys(PIECE_MAP.scrying_mirror.cost)) assert.ok(ITEMS[id], id); assert.ok(PIECE_MAP.scrying_mirror.desc.includes(`${MIRROR.cost} Mana`) && PIECE_MAP.scrying_mirror.desc.includes(`${MIRROR.drain} a second`)); });
  it('offers each place once, the nearest first, and not what stands beside it', () => {
    const l = placesFor([{ id: 'a', x: 900, z: 0 }, { id: 'b', x: 200, z: 0 }, { id: 'a', x: 900, z: 0 }, { id: 'c', x: 20, z: 0 }], 0, 0); assert.deepEqual(l.map((p) => [p.id, p.dist]), [['b', 200], ['a', 900]]);
  });
  it('looks at a place from above ground, facing it, round a hill in the way', () => {
    const face = (v, p) => { const dx = p.x - v.x, dz = p.z - v.z, d = Math.hypot(dx, dz); assert.ok(Math.abs(Math.sin(v.yaw) * dx / d - Math.cos(v.yaw) * dz / d - 1) < 1e-6); return d; };
    const hill = (x, z) => (Math.hypot(x - 1015, z) < 9 ? 60 : 3); for (const kind of ['harbor', 'landmark', 'forge']) { const p = { x: 1000, z: 0, kind }, v = viewOf(hill, p); assert.ok(face(v, p) > 20); assert.ok(v.y > hill(v.x, v.z) + 5 && v.y < 30); }
    const sea = viewOf(() => -20, { x: 0, z: 0, kind: 'isles' }); assert.ok(sea.y > 5);
  });
});

describe('the first hour', () => {
  it('shows one goal at a time and frees a page of the diary with each', () => {
    const g = freshGoals([1, 2, 3]); assert.equal(goalLine(g), CASE); assert.equal(newPage(g), null); g.open = true; assert.equal(newPage(g).day, 1); assert.equal(newPage(g), null);
    GOALS.forEach((q, k) => { assert.equal(goalLine(g), q); assert.equal(pagesOf(g).length, k + 1); assert.ok(met(g, q.id)); assert.ok(!met(g, q.id)); assert.equal(newPage(g), GOALS[k + 1] || null); });
    assert.equal(goalNow(g), null); assert.equal(pagesOf(g).length, GOALS.length); assert.ok(!met(g, 'nonsense')); assert.ok(!met(null, 'axe'));
  });
  it('ticks off what was done already, and does without the case', () => {
    const g = freshGoals([0, 0, 0]); met(g, 'axe'); met(g, 'hammer'); assert.equal(goalLine(g).id, 'drink'); assert.equal(newPage(g), null); g.open = true; assert.equal(newPage(g).day, 2);
    met(g, 'drink'); assert.equal(goalLine(g).id, 'bed'); assert.equal(newPage(g).day, 10, 'of several pages the last'); assert.equal(pagesOf(g).length, 4);
  });
  it('asks for what things really cost, on days that fit the papers', () => {
    const costs = (line) => Object.fromEntries([...line.matchAll(/(\d+) (frond|stone|wood|fiber)s?/g)].map((m) => [m[2], +m[1]])), line = (id) => GOALS.find((q) => q.id === id), recipe = (id) => RECIPES.find((r) => r.id === id).cost;
    assert.deepEqual(costs(line('axe').line), recipe('r_crude_axe')); assert.deepEqual(costs(line('hammer').line), recipe('r_hammer')); assert.deepEqual(costs(line('bed').line), PIECE_MAP.crude_bed.cost); assert.deepEqual(costs(line('boat').line), PIECE_MAP.raft.cost); assert.deepEqual(costs(line('cook').how[0]), PIECE_MAP.campfire.cost);
    GOALS.forEach((q, k) => { assert.ok(!k || q.day > GOALS[k - 1].day); assert.equal(q.how.length, 2); assert.ok(!/\[(E|Tab)\]/.test(q.how[1])); }); assert.ok(GOALS.at(-1).day < 94);
  });
  it('is kept in saves, and older saves have none', () => {
    const p = createPlayer(); assert.equal(p.state.goals, null); p.state.goals = freshGoals([4, 5, 6]); p.drinkFresh(); p.state.goals.open = true; newPage(p.state.goals); p.setStations(() => new Set(['fire'])); p.addItem('raw_crab', 1); assert.ok(p.craft('r_cook_crab')); assert.deepEqual(p.state.goals.did, ['drink', 'cook']);
    const d = JSON.parse(JSON.stringify(p.exportState())), q = createPlayer(); q.loadState(d); assert.deepEqual(q.state.goals, p.state.goals); delete d.goals; q.loadState(d); assert.equal(q.state.goals, null);
    assert.equal(readGoals({ at: [1, NaN, 2] }), null); assert.deepEqual(readGoals({ at: [1, 2, 3], did: ['axe', 'axe', 'x'], told: 99 }), { at: [1, 2, 3], open: false, did: ['axe'], told: GOALS.length });
  });
  it('stands the case ahead on dry ground, where it can be looked at', () => {
    for (const yaw of [0, 1.7, -2.4]) { const p = caseSpot(0, 0, yaw, () => 3); assert.ok(p[0] * Math.sin(yaw) - p[2] * Math.cos(yaw) > 4); const o = [p[0] - 2, p[1] + 1.6, p[2]], v = [2.15, -1.15, 0.08], l = Math.hypot(...v); assert.ok(caseOnRay(p, o, v.map((n) => n / l), 4.5) > 1); assert.equal(caseOnRay(p, o, [-1, 0, 0], 4.5), 0); }
    assert.ok(caseSpot(0, 0, 0, (x) => (x < 0.5 ? -1 : 3))[0] > 0.5);
  });
});

describe('marks on the map', () => {
  it('go where you stand, change where one is already, and come off again', () => {
    const L = []; assert.equal(MARKS.length, 8); assert.equal(dropMark(L, 0, 0), null); const a = putMark(L, 10.4, -3.2, 'ore'); assert.equal(a.how, 'new'); assert.deepEqual(L, [{ x: 10, z: -3, kind: 'ore', n: 1 }]);
    assert.equal(putMark(L, 12, 0, 'ore').how, 'same'); assert.equal(putMark(L, 200, 0, 'ore').mark.n, 2); const c = putMark(L, 205, 0, 'water'); assert.equal(c.how, 'changed'); assert.equal(markName(c.mark), 'Water 1'); assert.equal(iconOf(c.mark), '💧'); assert.equal(L.length, 2);
    assert.equal(markBy(L, 10 + BY + 1, -3), null); assert.equal(markBy(L, 190, 0), L[1]); assert.equal(dropMark(L, 11, -3).kind, 'ore'); assert.equal(L.length, 1);
  });
  it('are as many as you like, never share a name, and are kept in saves', () => {
    const p = createPlayer(), L = p.state.marks; for (let k = 0; k < 500; k++) putMark(L, k * 60, 0, MARKS[k % 8].id); assert.equal(L.length, 500); dropMark(L, 0, 0); putMark(L, 0, 0, 'home'); assert.equal(new Set(L.map(markName)).size, 500);
    const q = createPlayer(), d = JSON.parse(JSON.stringify(p.exportState())); q.loadState(d); assert.deepEqual(q.state.marks, L); delete d.marks; q.loadState(d); assert.deepEqual(q.state.marks, [], 'older saves have none');
    assert.deepEqual(readMarks([null, { x: 1, z: NaN, kind: 'ore', n: 1 }, { x: 1, z: 2, kind: 'toString', n: 1 }, { x: 1, z: 2, kind: 'boat', n: 3 }]), [{ x: 1, z: 2, kind: 'boat', n: 3 }]);
  });
});

describe('Wren', () => {
  const port = (n) => allPlaces().filter((p) => p.type === 'harbor')[n];
  it('stays three days, then sails to another harbour you know, but never while you are by', () => {
    const w = freshWren('a'); assert.equal(passDays(w, 2.9, ['a', 'b'], false), false); assert.equal(passDays(w, 0.2, ['a', 'b'], false), false, 'not before you have met'); assert.equal(w.at, 'a');
    w.met = true; w.stock.west = 0; passDays(w, 3.1, ['a', 'b'], true); assert.equal(w.at, 'a'); assert.equal(w.stock.west, 0); assert.equal(passDays(w, 0, ['a', 'b'], false), true); assert.equal(w.at, 'b'); assert.ok(w.stock.west > 0); assert.equal(passDays(w, 9, ['b'], false), false);
  });
  it('swaps goods at a loss each way round, only as far as both sides have them', () => {
    const p = createPlayer(), w = freshWren('a'); assert.ok(GIVE > TAKE); for (const k of LANDS) assert.ok(ITEMS[GOODS[k].item], k); p.addItem('steel_plate', 23);
    assert.equal(swap(w, 'north', 'north', 1, p), 0); assert.equal(swap(w, 'east', 'north', 1, p), 0); assert.equal(swap(w, 'north', 'south', 99, p), 4); assert.equal(p.countItem('steel_plate'), 3); assert.equal(p.countItem('glass'), 16); assert.equal(w.stock.south, 0);
    p.addItem('acid', 50); assert.equal(swap(w, 'west', 'south', 1, p), 0, 'none left aboard');
  });
  it('takes one load from each land, and only then can the list be signed, once', () => {
    const p = createPlayer(), w = freshWren('a'); for (const k of LANDS) p.addItem(GOODS[k].item, LOAD * 2); assert.equal(deliver(w, 'north', p), false, 'not before you have the list'); w.list = true;
    for (const k of LANDS) { assert.equal(sign(w, 'x'), false); assert.equal(deliver(w, k, p), true); assert.equal(deliver(w, k, p), false); assert.equal(p.countItem(GOODS[k].item), LOAD); }
    assert.equal(sign(w, ' <i>Ada\n Lee" '), true); assert.equal(w.name, 'iAda Lee'); assert.equal(sign(w, 'y'), false); assert.equal(cleanName('  '), 'a friend'); assert.equal(cleanName('x'.repeat(90)).length, 24);
  });
  it('has something to say of all you have done, each once', () => {
    const p = createPlayer(), s = p.state, w = freshWren('a'); assert.equal(greet(w, s), SAYS.stranger); assert.equal(greet(w, s), SAYS.again); s.codex.push('np5', 'ep5'); assert.equal(greet(w, s), SAYS.north); assert.equal(greet(w, s), SAYS.east);
    s.capstones.north = s.capstones.south = true; assert.equal(greet(w, s), SAYS.leave); assert.equal(greet(w, s), SAYS.again); for (const k of ['np5', 'sp5', 'wp5', 'ep5']) assert.ok(LORE_ENTRIES.some((e) => e.id === k), k);
    const q = createPlayer(); q.state.goals = freshGoals([0, 0, 0]); q.state.goals.did.push('pack'); q.state.bagTier = 1; assert.equal(greet(freshWren('a'), q.state), SAYS.first);
  });
  it('is kept in saves, and older saves meet them anew', () => {
    const p = createPlayer(), q = createPlayer(), w = p.state.wren = freshWren(port(0).id); w.met = w.list = true; w.given = [...LANDS]; w.name = 'Ada'; w.said = ['ship']; w.stock.east = 4; w.stay = 1.5;
    const d = JSON.parse(JSON.stringify(p.exportState())); q.loadState(d); assert.deepEqual(q.state.wren, w); delete d.wren; q.loadState(d); assert.equal(q.state.wren, null); assert.equal(readWren({ at: 'nowhere' }, () => false), null);
    const bad = readWren({ at: 'a', given: 5, stock: { north: 1e9 }, name: '<b>' }, () => true); assert.deepEqual(bad.given, []); assert.equal(bad.name, null); assert.ok(bad.stock.north < 99);
  });
  it('stands on the pier of every harbour with room to pass, and the boat lies clear of the piles', () => {
    for (const p of allPlaces().filter((q) => q.type === 'harbor')) {
      const h = moorings(p, (x, z) => -landH(x, z)), [x, z] = h.at; assert.ok(Math.abs(placeD(p, x, DECK - 0.05, z)) < 0.1, p.id); assert.ok(placeD(p, x, DECK + 1, z) < -0.2, p.id); assert.ok(-landH(...h.boat) > 0.6, `${p.id}: ${-landH(...h.boat)} of water`);
      for (const v of [-3, -1.5, 0, 1.5, 3]) assert.ok(placeD(p, h.boat[0] + Math.sin(p.rot) * v, 0, h.boat[1] + Math.cos(p.rot) * v, true) < 0, p.id);
      assert.ok(wrenD(p, h, 0, x, DECK + 1, z) > 0); const [a, b] = fromPlace(p, 0.7, -13.4); assert.ok(wrenD(p, h, 0, a, DECK + 1, b) < -0.7); assert.ok(wrenD(p, h, 0, ...[h.boat[0], 0, h.boat[1]]) > 0);
      assert.ok(wrenOnRay(h.at, [x + 2, DECK + 1.6, z], [-1, 0, 0], 4) > 1.5); assert.equal(wrenOnRay(h.at, [x + 2, DECK + 1.6, z], [1, 0, 0], 4), 0);
    }
  });
});

describe('what the capitals leave you to make', async () => {
  const { SPOILS } = await import('../src/game/conquest.js'), { allCities } = await import('../src/world/cities.js'), { dungeonChest } = await import('../src/world/dungeons.js');
  const OWN = { north: ['rolling_mill', 'fission_press'], south: ['prism_saw', 'laser_cutter'], west: ['wire_saw', 'void_crucible'], east: ['sash_saw', 'living_loom'] };
  const makes = (m) => new Set(MACHINE_RECIPES[m].flatMap((r) => Object.keys(r.out)));
  const took = (c) => { const got = {}, add = (o, k = 1) => { for (const [id, n] of Object.entries(o)) got[id] = (got[id] || 0) + n * k; }; for (const w of c.wards) { add(SPOILS[w.id]); for (const g of w.guard) add(MOB_DEFS[g.mob].drops, [1, 2, 4][g.stars || 0]); } return got; };
  it('want something from each of that land’s two later machines, whatever its wards, guards and chests gave', () => {
    for (const c of allCities()) {
      const got = took(c); for (const s of getDungeonSites().filter((q) => q.civ === c.civ)) for (const [id, n] of dungeonChest(s)?.goods || []) got[id] = (got[id] || 0) + n;
      const cost = PIECE_MAP[c.prize.piece].cost, lacks = Object.keys(cost).filter((id) => (got[id] || 0) < cost[id]); assert.equal(got[c.prize.item], 1);
      if (c.civ !== 'south') for (const m of OWN[c.civ]) assert.ok(lacks.some((id) => makes(m).has(id)), `${c.civ}: ${m}, lacking ${lacks}`); else assert.ok(lacks.includes('photonic_lattice') && got.prism_panel < 6 + 2, 'panels for the cutter and the lattice');
    }
  });
  it('give what the greatest machine of the land wants of other lands, so that nobody need sail for it', () => {
    for (const c of allCities()) { const [second, third] = OWN[c.civ], got = {}; for (const w of c.wards) for (const [id, n] of Object.entries(SPOILS[w.id])) got[id] = (got[id] || 0) + n;
      for (const [id, n] of Object.entries(PIECE_MAP[third].cost)) assert.ok(id.startsWith('part_') || makes(second).has(id) || got[id] >= n, `${third}: ${id}`); }
  });
});

describe('the balance of arms, tools and masters', async () => {
  const { ammoAdds } = await import('../src/game/items.js'), { crown, stepBrace, BRACE } = await import('../src/game/foes.js'), { starStats } = await import('../src/game/encounters.js');
  const ringOf = (id) => SANCTUM_RECIPES.find((r) => r.out === id)?.ring ?? 1, roundsBy = (ring) => Object.values(ITEMS).filter((a) => a.kind === 'ammo' && (a.tier === 3 ? 3 : ringOf(a.id)) <= ring);
  // damage a second with the best rounds to be had by that ring
  const worth = (d, ring) => { const best = Math.max(0, ...roundsBy(ring).filter((a) => a.ammoType === d.ammoType).map((a) => ammoAdds(d, a))); return (d.pellets || 1) * ((d.ammoType ? d.huntDmg : d.spellDmg || d.huntDmg) + (d.ammoType ? best : 0)) / d.atkSpeed; };
  const arms = SANCTUM_RECIPES.map((r) => ITEMS[r.out]).filter((d) => (d.huntDmg || d.spellDmg) && d.wclass !== 'pick' && d.id !== 'great_axe');
  it('make each ring’s weapons better than the last, whatever is loaded in the old ones', () => {
    assert.ok(arms.length > 24); const BAND = { 1: [100, 300], 2: [290, 365], 3: [400, 485] };
    for (const d of arms) { const r = ringOf(d.id), w = worth(d, r); assert.ok(w >= BAND[r][0] && w <= BAND[r][1], `${d.id}, ring ${r}: ${w.toFixed(0)}`); }
    const least = Math.min(...arms.filter((d) => ringOf(d.id) === 3).map((d) => worth(d, 3))); for (const d of arms) if (ringOf(d.id) === 1) assert.ok(worth(d, 3) < least, `${d.id} with third-ring rounds: ${worth(d, 3).toFixed(0)}`);
    for (const id of ['steel_sword', 'heavy_sword', 'steel_pike', 'steel_warhammer', 'hunter_bow']) assert.ok(worth(ITEMS[id], 1) <= 300, id);
  });
  it('say in their descriptions what they do', () => {
    for (const d of arms) { const n = d.ammoType ? d.huntDmg : d.spellDmg || d.huntDmg, r = SANCTUM_RECIPES.find((q) => q.out === d.id); assert.ok(d.desc.includes(String(n)), d.id); if (/\d+ (\+|[A-Z][a-z]+)/.test(r.desc) && d.id !== 'scattergun') assert.ok(r.desc.includes(String(n)), r.id); const m = /Ring (\d)/.exec(d.desc); if (m) assert.equal(+m[1], r.ring, d.id); }
  });
  it('give the third ring a pick and an axe of its own, to be made in the second of any land', () => {
    for (const civ of ['north', 'south', 'east', 'west']) for (const id of ['deep_pick', 'great_axe']) { const r = SANCTUM_RECIPES.filter((q) => q.out === id && q.civ === civ); assert.equal(r.length, 1); assert.equal(r[0].ring, 2); }
    assert.ok(ITEMS.deep_pick.tier === 3 && ITEMS.great_axe.tier === 3); const rate = (id, k) => ITEMS[id][k] / ITEMS[id].atkSpeed;
    for (const d of Object.values(ITEMS)) if (d.kind === 'tool' && !d.unique) { if (d.id !== 'deep_pick') assert.ok(rate(d.id, 'rockDmg') < rate('deep_pick', 'rockDmg'), d.id); if (d.id !== 'great_axe') assert.ok(rate(d.id, 'treeDmg') < rate('great_axe', 'treeDmg'), d.id); }
    const p = createPlayer(); for (const [k, n] of [['steel_sheet', 4], ['wood', 2], ['sinew', 1]]) p.addItem(k, n); p.craftAtSanctum('sf_pick_north', 'north', 1); assert.equal(p.countItem('deep_pick'), 0); p.craftAtSanctum('sf_pick_north', 'north', 2); assert.equal(p.countItem('deep_pick'), 1);
  });
  it('have the bosses stand up to the best of it, and the Gatekeeper to what his own land forges', () => {
    for (const id of ['iron_marshal', 'heliarch', 'gate_lord', 'hollow_elder']) { const hp = starStats(MOB_DEFS[id], 0, 3).maxHp; for (const d of arms) { const mult = dmgMult(id, d.dmgType); if (mult) assert.ok(hp / (worth(d, 3) * mult) > 10, `${id} by ${d.id}`); } }
    assert.equal(dmgMult('gate_lord', 'dark'), 0.5);
  });
  it('have the master of a third-ring complex brace once, half beaten, and call two guards', () => {
    const m = crown({ maxHp: 100, hp: 100 }, ['a', 'b']); assert.equal(m.hp, 300); assert.ok(!stepBrace(m, 0.1)); m.hp = 150; assert.ok(stepBrace(m, 0.1)); m.calls = null; assert.equal(m.guard, BRACE.guard); for (let t = 0; t < BRACE.lasts + 0.2; t += 0.1) assert.ok(!stepBrace(m, 0.1)); assert.equal(m.guard, 1);
    for (const civ of ['north', 'south', 'east', 'west']) for (const ring of [2, 3]) {
      const s = getDungeonSites().find((q) => q.civ === civ && q.ring === ring), out = { dungeonWalls: [], dungeonPillars: [], sanctumForges: [[], [], [], []], nodes: [], solitarySpawns: [], addBox() {} }; buildDungeonInChunk({ X0: s.x - 5, Z0: s.z - 5, X1: s.x + 5, Z1: s.z + 5, ...out });
      const ss = out.solitarySpawns.find((q) => q.id === `sg:${s.siteId}:0`); assert.ok(ss, s.siteId); assert.equal(!!ss.calls, ring === 3); if (ring < 3) continue;
      const ai = createCombatAI({ device: { createBuffer: () => ({}) }, queue: { writeBuffer() {} }, BU: {}, player: { ...createPlayer(), takeDamage: () => 0 }, playSfx() {}, onDamageFlash() {} }), chunks = new Map([['0,0', { solitarySpawns: [ss], nodes: [] }]]); let t = 0;
      const run = (n) => { for (let k = 0; k < n * 30; k++) { t += 1 / 30; ai.tick({ dt: 1 / 30, tNow: t, px: s.x, py: landH(s.x, s.z) + 1.7, pz: s.z, vx: 0, vz: 0, canAggro: false, ciP: 0, cjP: 0, chunks, ckey: (i, j) => `${i},${j}` }); } };
      run(0.2); const [b] = ai.dynMobs; assert.ok(b && b.maxHp >= 3 * starStats(MOB_DEFS[b.mobId], 0, 3).maxHp - 2); run(1); assert.equal(ai.dynMobs.length, 1); b.hp = b.maxHp * 0.45; run(0.2); assert.equal(ai.dynMobs.length, 3); assert.ok(b.braced > 3 && b.stun > 0); run(5); assert.equal(b.guard, 1); assert.equal(ai.dynMobs.length, 3, 'only once');
    }
  });
});

describe('The outposts of the north', () => {
  const O = import('../src/world/outposts.js'), C = import('../src/game/conquest.js'), K = import('../src/world/cities.js');
  it('are twenty-four, half of each kind, well apart, on dry level ground clear of all that stood there', async () => {
    const { allOutposts, REACH } = await O, { onRoad } = await import('../src/world/roads.js'), { getDungeonSites } = await import('../src/world/dungeons.js'), { allPlaces } = await import('../src/world/places.js'), { cityOf, HALF, SKIRT } = await K, { rawH, landH } = await import('../src/world/terrain.js'), { isWet } = await import('../src/world/water.js'), { ringOf } = await import('../src/world/rings.js');
    const l = allOutposts(), c = cityOf('north'); assert.equal(l.length, 24); assert.equal(l.filter((o) => o.kind === 'fort').length, 12); assert.equal(new Set(l.map((o) => o.name)).size, 24); assert.equal(new Set(l.map((o) => o.id)).size, 24);
    const others = [...getDungeonSites(), ...allPlaces()];
    for (const o of l) {
      o.settle(); assert.equal(ringOf(Math.hypot(o.x, o.z)), 3, o.name); assert.ok(o.z < -Math.abs(o.x), `${o.name} is in the north`); assert.ok(!onRoad(o.x, o.z, REACH), `${o.name} is off the road`); assert.ok(Math.max(Math.abs(o.x - c.x), Math.abs(o.z - c.z)) > HALF + SKIRT + 60);
      assert.ok(others.every((p) => Math.hypot(p.x - o.x, p.z - o.z) > 250), `${o.name} stands by itself`); assert.ok(l.every((q) => q === o || Math.hypot(q.x - o.x, q.z - o.z) > 260));
      let lo = 99, hi = -99; for (let a = -18; a <= 18; a += 6) for (let b = -18; b <= 18; b += 6) { const y = rawH(o.x + a, o.z + b); lo = Math.min(lo, y); hi = Math.max(hi, y); } assert.ok(lo > 1 && hi - lo < 3.6, `${o.name} lies level: ${(hi - lo).toFixed(1)}`); assert.ok(!isWet(o.x, o.z, 8), `${o.name} is dry`);
      for (const g of o.wards[0].guard) assert.ok(o.depth(o.x + g.u, landH(o.x + g.u, o.z + g.v) + 0.9, o.z + g.v) < -0.5, `${o.name}: ${g.id} has room`);
      const k = o.parts.find((p) => p.kind === 'hut'); assert.ok(Math.hypot(o.box.x - k.x, o.box.z - k.z) < 3 && Math.abs(o.box.y - k.y - 0.1) < 1e-6, 'its strongbox is on the floor of the hut'); assert.ok(o.roof(o.box.x, o.box.y + 1, o.box.z));
    }
  });
  it('are found alike by those who make the land, and nothing grows on them', async () => {
    const { allOutposts, onOutpost, outpostAt, leaveOut, livedOn } = await O, o = allOutposts()[5].settle();
    assert.ok(onOutpost(o.x + 15, o.z - 15)); assert.ok(!onOutpost(o.x + 40, o.z)); assert.equal(outpostAt(o.x + 20, o.z), o); assert.equal(outpostAt(0, 0), null); assert.equal(outpostAt(o.x, -o.z), null);
    assert.deepEqual(livedOn([{ x: o.x + 30, z: o.z }]), [o.id]); assert.deepEqual(livedOn([{ x: o.x + 90, z: o.z }, { x: 0, z: 0 }]), []);
    leaveOut([o.id]); assert.equal(outpostAt(o.x, o.z), null); assert.equal(allOutposts().length, 23); assert.ok(onOutpost(o.x, o.z), 'the makers of the land are not told'); leaveOut([]);
    const at = execFileSync(process.execPath, ['--input-type=module', '-e', `const O = await import('${new URL('../src/world/outposts.js', import.meta.url).href}'); const o = O.outpostById('${o.id}'); O.onOutpost(${o.x}, ${o.z}); console.log(o.x, o.z)`], { encoding: 'utf8' }).trim(); assert.equal(at, `${o.x} ${o.z}`, 'the same when it is the first asked for');
    const src = `const O = await import('${new URL('../src/world/outposts.js', import.meta.url).href}'); const o = O.outpostById('${o.id}'), p = o.plan(); console.log(JSON.stringify([p, o.parts.map((q) => [q.kind, q.x, q.y, q.z])]))`, [plan, parts] = JSON.parse(execFileSync(process.execPath, ['--input-type=module', '-e', src], { encoding: 'utf8' })); assert.deepEqual(o.parts.map((q) => [q.kind, q.x, q.y, q.z]), parts); assert.deepEqual(JSON.parse(JSON.stringify(o.plan())), plan);
    const taken = `const O = await import('${new URL('../src/world/outposts.js', import.meta.url).href}'); const o = O.outpostById('${o.id}'); o.adopt(${JSON.stringify(plan)}); console.log(JSON.stringify([o.plan(), o.parts.map((q) => [q.kind, q.x, q.y, q.z])]))`; assert.deepEqual(JSON.parse(execFileSync(process.execPath, ['--input-type=module', '-e', taken], { encoding: 'utf8' })), [plan, parts], 'taken over as it was sent');
  });
  it('have walls that stop you until the gate is broken, and a way in once it is', async () => {
    const { allOutposts } = await O, { cityBars, cityStep, outOf, partOf } = await K, o = allOutposts().find((q) => q.kind === 'fort').settle(), g = partOf(o, 'gate'), y = g.y + 1, a = outOf(g, 0, 4), b = outOf(g, 0, -4), shut = () => false, open = (id) => id === 'gate';
    assert.ok(cityBars(o, a[0], y, a[1], b[0], y, b[1], shut)); assert.ok(!cityBars(o, a[0], y, a[1], b[0], y, b[1], open));
    const w = o.parts.find((p) => p.kind === 'plates'), m = {}; const [x0, z0] = outOf(w, 0, 1.4); [m.x, m.z] = outOf(w, 0, 0); cityStep(o, m, x0, z0, 0.5, shut); assert.ok(o.depth(m.x, w.y + 1, m.z) < -0.45, 'nobody walks through its plates');
    const mast = partOf(o, 'mast'); assert.ok(o.depth(mast.x, mast.y + 20, mast.z) > 0); assert.ok(o.depth(mast.x, mast.y + 20, mast.z, (id) => id === 'mast') < 0, 'a mast pulled down is gone from the air');
  });
  it('are taken when their guards are down and their work is stopped, and stay so in a save', async () => {
    const { allOutposts, freshOutposts, readOutposts, isTaken, takenOf, nextOutpost } = await O, { freshWar, standGuard, batterGate, undone } = await C, l = allOutposts(), o = l[1], s = freshOutposts(), w = (s.wars[o.id] = freshWar()), posts = new Map();
    const spawn = (g) => ({ id: g.id, hp: 10 }); standGuard(o, w, posts, o.x, o.z, spawn); assert.equal(posts.size, o.wards[0].guard.length); for (const m of posts.values()) { m.hp = 0; m.dead = true; } assert.equal(standGuard(o, w, posts, o.x, o.z, spawn).length, 4); assert.equal(undone(w, o.wards[0]).length, 1); assert.ok(!isTaken(s, o.id));
    assert.equal(batterGate(o, w, 'gate', 100).left, 1700); assert.deepEqual(readOutposts(JSON.parse(JSON.stringify(s))), s); assert.ok(batterGate(o, w, 'gate', 1800).broke); w.done.push('mast'); w.won.push('post'); s.seen.push(o.id);
    const back = readOutposts(JSON.parse(JSON.stringify(s))); assert.deepEqual(back, s); assert.equal(takenOf(back, 'north'), 1); assert.equal(takenOf(back, 'south'), 0); const n = nextOutpost(back, o.x, o.z); assert.ok(n && n !== o); assert.ok(l.every((q) => q === o || Math.hypot(q.x - o.x, q.z - o.z) >= Math.hypot(n.x - o.x, n.z - o.z) - 1e-6));
    assert.deepEqual(readOutposts(null), freshOutposts()); assert.deepEqual(readOutposts({ seen: [3, 'outpost:north:2'], wars: { bad: {}, 'outpost:north:1': 4 } }), { none: [], seen: ['outpost:north:2'], wars: {} }); assert.equal(standGuard(o, w, new Map(), o.x, o.z, spawn).length, 0);
  });
  it('weaken Ironhold by a step for every three, up to the fourth, and leave its Marshal as he was', async () => {
    const { stepOf, weaken, leavers, freshWar, isOpen, standGuard, holds } = await C, c = (await K).cityOf('north'); assert.deepEqual([0, 2, 3, 6, 9, 11, 12, 24].map(stepOf), [0, 0, 1, 2, 3, 3, 4, 4]);
    const w = freshWar(); assert.equal(weaken(c, w, 1), false); assert.deepEqual([w.down, w.open, w.slow], [[], [], 1]); weaken(c, w, 2); assert.equal(w.slow, 2); assert.equal(w.down.length, 0);
    assert.ok(weaken(c, w, 3)); assert.ok(!isOpen(c, w, 'gate')); const plain = c.wards.slice(0, 3).flatMap((q) => q.guard).filter((g) => !g.name && !g.stars && !g.still); assert.ok(Math.abs(w.down.length / plain.length - 0.25) < 0.05, `${w.down.length} of ${plain.length}`); assert.ok(leavers(c).every((id) => plain.some((g) => g.id === id)));
    w.hurt.gate = 300; assert.ok(weaken(c, w, 4)); assert.ok(isOpen(c, w, 'gate') && !isOpen(c, w, 'inner') && !isOpen(c, w, 'silo')); assert.equal(w.hurt.gate, undefined); assert.equal(weaken(c, w, 4), false, 'once is enough'); assert.equal(holds(w, c.wards[3]).length, c.wards[3].guard.length);
    const again = (step) => { const v = freshWar(), posts = new Map(), at = c.wards[1].guard[0]; weaken(c, v, step); const go = (t) => standGuard(c, v, posts, c.x + at.u, c.z + at.v, (g) => ({ id: g.id, hp: 10 }), t); go(0); const m = posts.get('f-master'); m.hp = 0; m.dead = true; go(1); return posts.get('f-master').until - 1; }; assert.equal(again(0), 35); assert.equal(again(2), 70);
  });
  it('have a mesh for every part they show, and goods that are raw', async () => {
    const { OUT_KINDS, allOutposts } = await O, { OUTPOST_KINDS, meshOutpost } = await import('../src/world/outpostmesh.js'), { ITEMS } = await import('../src/game/items.js');
    for (const k of [...Object.keys(OUT_KINDS), 'bars_down', 'mast_down', 'valve_shut', 'won']) assert.ok(OUTPOST_KINDS.includes(k), k); for (const k of OUTPOST_KINDS) for (const far of [true, false]) { const m = meshOutpost(k, far); assert.ok(m.p.length && m.p.every(Number.isFinite), k); assert.ok(m.i.length / 3 < (far ? 5000 : 26000), `${k}: ${m.i.length / 3}`); }
    for (const o of allOutposts()) for (const [id] of o.goods) assert.ok(ITEMS[id] && ['ore_tungsten', 'ore_iron', 'ore_copper', 'coal', 'resin'].includes(id), id);
  });
});
describe('What is met at sea', () => {
  const seq = (n) => () => (n = (n * 16807) % 2147483647) / 2147483647, deep = () => -20;
  const trip = (seas, secs, at = {}) => { const met = []; for (let k = 0; k < secs; k++) { const m = seas.sail(1, { x: 0, z: 0, rot: 0, speed: 8, ring: 3, land: 'west', ...at }); if (m) { met.push({ ...m, k }); if (m.hull) seas.drop(m.hull); } } return met; };
  it('sets something down ahead about every four minutes under way, wreckage first, and raiders only from the second ring', () => {
    const far = trip(createSeas({ landH: deep, rnd: seq(7) }), 40000), near = trip(createSeas({ landH: deep, rnd: seq(7) }), 40000, { ring: 1 });
    assert.equal(far[0].kind, 'drift'); assert.ok(far[0].k < 130); const every = 40000 / far.length; assert.ok(every > 200 && every < 260, `${every}`);
    assert.deepEqual([...new Set(far.map((m) => m.kind))].sort(), ['drift', 'hulk', 'raid', 'squall']); assert.ok(!near.some((m) => m.kind === 'raid'));
    far.forEach((m, i) => { if (i && m.kind !== 'drift') assert.notEqual(m.kind, far[i - 1].kind); if (m.kind !== 'raid') assert.ok(m.z < -60, 'ahead'); });
    assert.equal(trip(createSeas({ landH: deep }), 2000, { speed: 0.5 }).length, 0, 'not while lying to'); assert.equal(trip(createSeas({ landH: () => -3 }), 2000).length, 0, 'nor in the shallows');
  });
  it('keeps ships and wreckage to deep water, and lets go of what is left behind', () => {
    const landH = (x) => (x > 40 ? 3 : -20), seas = createSeas({ landH, rnd: seq(3) });
    for (const kind of ['drift', 'hulk', 'raid']) for (let k = 0; k < 30; k++) { const m = seas.meet(kind, { x: 0, z: 0, rot: 0, ring: 2, land: 'east' }); if (m) assert.ok(landH(m.x, m.z) < -6, kind); }
    assert.ok(seas.floats.length && seas.hulls.length); seas.update(1, 9000, 0, [0, 0]); assert.equal(seas.hulls.filter((h) => !h.crew?.length).length + seas.floats.length, 0);
    assert.equal(createSeas({ landH: () => 5 }).meet('hulk', { x: 0, z: 0, rot: 0, ring: 1, land: 'north' }), null);
  });
  it('holds raw goods that exist, once each, and remembers how long it is since the last', () => {
    for (const [id] of [...DRIFT, ...Object.values(HOLD).flat()]) assert.ok(ITEMS[id], id);
    const made = ['steel_sheet', 'prism_panel', 'obsidian_slab', 'plank', 'glass', 'tungsten_plate', 'laminate']; assert.ok(!Object.values(HOLD).flat().some(([id]) => made.includes(id)));
    for (const land in HOLD) for (let ring = 0; ring < 4; ring++) assert.equal(new Set(hold(ring, land, seq(5)).map(([id]) => id)).size, 3);
    for (const id of Object.values(CREW)) assert.equal(MOB_DEFS[id].role, 'ranged', id);
    const seas = createSeas({ landH: deep, rnd: seq(9) }); seas.meet('hulk', { x: 0, z: 0, rot: 0, ring: 2, land: 'south' }); const f = seas.floats[0]; assert.ok(seas.take(f).length >= 3); assert.equal(seas.take(f).length, 0);
    for (let k = 0; k < 50; k++) seas.sail(1, { x: 0, z: 0, rot: 0, speed: 8, ring: 1, land: 'south' }); assert.deepEqual(createSeas({ landH: deep, saved: seas.export() }).export(), seas.export()); assert.equal(seas.export().t, 50);
  });
  it('has raiders come up alongside and keep off your hull, but lose a faster boat', () => {
    const run = (v, secs) => { const r = { x: 60, z: 70, rot: 0, pace: 8 }; let z = 0, end = 'on', least = 1e9; for (let k = 0; k < secs * 30 && end === 'on'; k++) { z -= v / 30; end = chase(r, 1 / 30, 0, z, 0, -v); least = Math.min(least, Math.hypot(r.x, r.z - z)); } return { end, least, off: Math.hypot(r.x, r.z - z) }; };
    const slow = run(5, 90); assert.equal(slow.end, 'on'); assert.ok(slow.off > 8 && slow.off < 22, `${slow.off}`); assert.ok(slow.least > 6, `${slow.least}`);
    const still = run(0, 90); assert.ok(still.off < 24 && still.least > 6, `${still.off} ${still.least}`); assert.equal(run(12, 60).end, 'lost');
  });
  it('makes a squall a storm in one place, which takes a full sail after a warning', () => {
    const w = createWeather(5); w.force('clear'); for (let k = 0; k < 10; k++) w.step(1, 0, 0); const calm = w.at(0, 0).storm;
    w.squall = { x: 0, z: -900, r: 520, k: 1 }; assert.equal(w.at(0, 0).storm, calm); assert.ok(w.at(0, -900).storm > 0.95 && w.at(0, -900).wind > 0.95); w.squall = null; assert.ok(w.at(0, -900).storm < 0.1);
    const g = { t: 0 }, said = []; for (let k = 0; k < 100; k++) { const d = gust(g, 0.1, true, true); if (d) said.push(d); } assert.deepEqual(said, ['warns', 'breaks']);
    const h = { t: 0 }; for (let k = 0; k < 600; k++) assert.equal(gust(h, 0.1, false, true), null);
  });
  it('gives the ships met a deck to stand on where it is drawn, afloat', () => {
    for (const type of ['hulk', 'raider']) {
      const b = { type, x: 0, y: 0, z: 0, rot: 0.7 }, c = HULLS[type]; for (let i = 0; i < 200; i++) stepBoat(b, 1 / 60, i / 60, () => -30, 0, () => 0);
      assert.ok(Math.abs(b.y - c.ride) < 0.05); assert.ok(b.y + c.deck > 0.2, 'dry'); for (const z of [-3, 0, 3]) assert.ok(buildingPieceD(b, ...onBoat(b, 0.8, c.deck - 0.1, z)) > 0 && buildingPieceD(b, ...onBoat(b, 0.8, c.deck + 0.4, z)) < 0);
      const m = type === 'hulk' ? meshHulk() : meshRaider(); let deck = 0; for (let i = 0; i < m.p.length; i += 3) if (Math.abs(m.p[i + 1] - c.deck) < 0.01) deck++; assert.ok(deck > 20); assert.ok(m.p.every(Number.isFinite));
    }
  });
});
