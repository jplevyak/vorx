// ============================================================================
// Worx — Pure WebGPU First-Person Renderer, World Streamer & Game Loop
// ============================================================================
import { BRANCHES, meshBranch } from './world/branches.js';
import { GCELLS, GCELLW, GRASS, GRASS_STRIDE, clearGrass, createGrazing, grassBlades, grassIndices } from './world/grass.js';
import { LV, SV, SHADOW, AA, WATER, mob, keep } from './engine/quality.js';
import {
  sin, cos, sqrt, min, max, abs, floor, ceil, PI, atan2, hypot, exp, round,
  TAU, rnd, rseed, clamp, mix, sstep, hash1, qAxis, qMul,
  NY, VS, OY, CHK, CVX, MG, GN, CELLS, CELLW, RAD, KS, NCHUNK,
  SURF_R, SURF_S, SEA_MAX, swellY, sea,
  qRot } from './engine/math.js';
import { createWeather, snowLine, windMs, isSnow } from './world/weather.js';
import { createClouds } from './engine/clouds.js';
import { createPipelines } from './engine/pipelines.js';
import { HERBS, meshHerb } from './world/herbs.js';
import { FRUITS, TREE_SHAPES, canPick, createOrchard } from './world/fruits.js';
import { meshFruit, meshFruitTree } from './world/fruitMeshes.js';
import { createPlanting, homeOf, seedKind } from './world/planting.js';
import { FLOWER_MESHES, MAX_SHOWN, clearFlowers, createShow, meshFlower } from './world/flowers.js';
import { NIP, PREY, alarm, hurtPrey, loopYaw, newPrey, noise, posePrey, preyDamage, stepPrey } from './game/prey.js';
import { DECK, FAR as SIGHT, GIANT, MAST, allMasts, allPlaces, ashore, berth, chestsNear, partNearest, fromPlace, onPlace, placeById, placeD, placesNear } from './world/places.js';
import { LAMP_Y, PLACE_MESHES, partsOf } from './world/placemesh.js';
import { BEAM_Y, inLight, standsAt, trace } from './world/beams.js';
import { OUT_KINDS, allOutposts, isTaken, leaveOut, livedOn, nextOutpost, outpostAt, outpostsNear, takenOf } from './world/outposts.js';
import { FINE as OUT_FINE, OUTPOST_KINDS, SEEN as OUT_SEEN, meshOutpost } from './world/outpostmesh.js';
import { HALF as CITY_HALF, KINDS as CITY_PARTS, cityAt, cityBars, cityD, cityStep, cityStruck, cityOf, cityParts, cityRoof, citiesNear, isBelow, outOf, partOf } from './world/cities.js';
import { createCityDraw, sphereSeen } from './world/citydraw.js';
import { createRoadDraw } from './world/roaddraw.js';
import { roadD, roadOf, roadParts, roadsNear } from './world/roads.js';
import { STEPS, STEP_OF, stepOf, weaken, BURNS_ROOT, CORD, ELDER, HEALED, ROOTS, WATER as DRAWN, burrow, chorus, cutKnot, stepElder, DARK, FLAME, LAMPS, LORDS, MISCALLED, SPOILS, freshWar, getsUp, inLamp, known, ringAt, shroud, speakName, stepKeeper, turnRing, wardOf, holds, FEED, SUN as GLASS, VENT, batterGate, sear, shieldOf, stepHeliarch, sunStrikes, isOpen, scald, standGuard, stepMarshal, takeWard, turnTo, undone } from './game/conquest.js';
import { lightAt } from './world/sunlight.js';
import { DAY_LEN, LAND, packCells, unpackCells } from './world/rings.js';
import { beginWorld, biomeAt, biomeSpec, cardinalAt, isleAt, kindOf, landH, regionName, SHORES, WORLD_SEED } from './world/terrain.js';
import { learn } from './world/memo.js';
import { inOutcrop } from './world/outcrops.js';
import { steepness, STEEP, upCliff } from './world/relief.js';
import { current, footing, groundMap, isWet, waterAt, waterSurface } from './world/water.js';
import {
  W_DENS, W_DETAIL, W_BLIT, W_WATER, W_SOLID, W_LEAF, W_ANIM, W_BIRD,
  W_SURF, W_FRESH, W_SPR, W_RAYS, W_RBLUR, W_POST, W_GHOST, RAIN,
  CREATURE_BONES,
} from './shaders/wgsl.js';
import {
  chunkPrims, buildTerrain, buildCollide, makeChunk, zoneP, BX, BY, SPAWN_XZ,
} from './world/world.js';
import {
  meshChunk, meshLathe, meshCoral, meshTubes, meshFluke, meshShip,
  meshManta,
  meshTurtle, meshPalm, meshFanPalm, meshFern, meshElephantEar, meshFallenFrond, FROND_KINDS, meshCoconut, meshLizard, meshSkeleton, meshMob, meshShell, meshJelly, meshPine, meshOak, meshCrystal, meshBuilding, meshCableSeg, meshSpellOrb, meshDrone, meshImp, meshBeltItem, meshRabbit, meshDeer, meshWolf, meshLeopard, VM_PARTS, meshViewmodel,
} from './world/meshes.js';
import { meshBeltSeg, meshStriderLeg, meshRuin, meshSanctumForge } from './world/machines.js';
import { meshDungeon } from './world/masonry.js';
import { meshCrawler } from './world/crawlers.js';
import { meshReef } from './world/reefmesh.js';
import { CREATURES, CRITTERS, NESTS, meshCreature } from './world/creatures.js';
import { meshSwimmer, FISH as FISH_K, IDOL, BUTTERFLY, BOXFISH, TUNA as TUNA_K, BARRACUDA, CHEVRON, SHARK as SHARK_K, DOLPHIN as DOLPHIN_K, GREAT_WHITE } from './world/fish.js';
import { BIRDS, meshBird, meshTurkey } from './world/birds.js';
import { createFlocks } from './world/flocks.js';
import { LIGHT, MAX_CRITTERS, WATCH, createCritters, pilfer, raccoonAt } from './game/critters.js';
import { wreckD, wrecksNear } from './world/wrecks.js';
import { cavesNear, inCave } from './world/caves.js';
import { createFlotsam, mapPiece, meshCrate, wayTo } from './world/flotsam.js';
import { meshHulk, meshRaider } from './world/hulkmesh.js';
import { AIM, CREW, REACH, createSeas, chase, gust } from './game/seafare.js';
import { meshHand } from './world/hand.js';
import { BURNERS, MAX_FIRES, createFires, flicker } from './world/fire.js';
import { createBurning } from './world/burning.js';
import { FALL_FAR, createFelling, reachOf } from './world/felling.js';
import { CARCASS, MAX_CARCASSES, carcassAt, carcassMatrix, layCarcass, comeDown, matMul, wreckFire } from './game/bodies.js';
import { burnAux, cleanFire, createBlaze, refundPart } from './world/blaze.js';
import { FIRE_FLOATS, SMOKE_PUFFS, SPARKS, W_FIRE } from './shaders/fire.js';
import { LEAF_ATLAS, LEAF_HIGH, LEAF_STRIDE, makeLeafAtlas } from './world/foliage.js';
import { endSound, setSound, struckSound } from './engine/foley.js';
import { createSteps, surfaceOf } from './game/steps.js';
import { FRIGHT, HUNT, PAIN, createCallers, createSurvey, leavesOf, sideOf } from './game/earshot.js';
import { moodOf } from './engine/music.js';
import { createForge, createHelm, createWorkshop } from './game/workshop.js';
import { SCENES, bestWay, sceneAt, treadAt, ARCH } from './game/endings.js';
import { PROPS } from './world/endmesh.js';
import { createSpace } from './ui/space.js';
import { holdSounds, initAudio, playMusic, stopMusic, sound, mute, playSfx, thunder, weatherSound } from './engine/audio.js';
import { createPlayer } from './game/player.js';
import { FED } from './game/hunger.js';
import { WET } from './game/thirst.js';
import { fishOnLine, shellOnLine, softWalk } from './world/shoal.js';
import { HUNTERS, anger, notice, patrol, poseHunter, stepHunter } from './game/sharks.js';
import { REEF as REEFLIFE, REEF_KINDS, heed, poseReef, reefPos, startle, stepReef, stir, tucked } from './game/reeflife.js';
import { DMG_TYPE_META, FAUNA, weakText, dmgMult, hitText, profileOf, profileText, resolveHit } from './game/damage.js';
import { batter, between, hpOf, matOf, regrow, repairCost, soundness, stopAt } from './game/siege.js';
import { SWIM } from './game/skills.js';
import { useBed, wakeIn, wakeText } from './game/beds.js';
import { MARKS, dropMark, iconOf, markBy, markName, putMark } from './game/marks.js';
import { freshGoals, goalLine, goalNow, met, newPage } from './game/goals.js';
import { caseOnRay, caseSpot, meshCase } from './world/chartcase.js';
import { NECK, SHOULDER, WREN, bearing, moorings, pose, wrenD, wrenOnRay } from './world/wrenmesh.js';
import { SAYS as WREN_SAYS, deliver, freshWren, greet, passDays, sign, swap } from './game/wren.js';
import { DUSK, FIGHT_IN, LEAVE_AT, createRaids, crossed, reckon, report, undaunted, wakes } from './game/raids.js';
import { LEOPARD as AMBUSH, stepAmbush } from './game/ambush.js';
import { breedOf } from './game/breeds.js';
import { SWARMS as MOBBERS } from './game/swarm.js';
import { GUARD, SHAKE, coverOf, createDodge, createGuard, reel, shake, weightOf } from './game/guard.js';
import { AUGMENTS } from './game/augments.js';
import { GLASSES, GOGGLES, PACE, clearness, frameOf, landClear, lookedAt, nextStep, nightGain } from './game/sight.js';
import { DISH, chunksAbout, gathered, minutes, readVision } from './game/dish.js';
import { MIRROR, placesFor, viewOf } from './game/mirror.js';
import { PACK, createPacks } from './game/packs.js';
import { FAIR, NEAR as BRAWL, apart, maul, quarrel, spoils, yourShare } from './game/rivals.js';
import { HORSE, SORTS, sortOf, MAX_HORSES, TREATS, createHorses, getDown, mountUp, paces, rideStep } from './game/horse.js';
import { HOVER, charge, fill, hoverStep, mountHover, parkHover, steadiness } from './game/hovercar.js';
import { CARPET, buffet, carpetStep, dewOf, grounded, mountCarpet, parkCarpet, outOfReach } from './game/carpet.js';
import { STRIDER, bodyAt, joints, level, mountStrider, newLegs, packLegs, parkStrider, striderStep, turnOf, walkLegs } from './game/strider.js';
import { BIKE, COALS, bikeStep, crashHurt, landHurt, loudness, lumps, mountBike, parkBike, ramHurt } from './game/motorbike.js';
import { FOOD, MAX_PETS, TAME, canTame, createPets, hunting, posePet, quarry, turnOn, fairGame } from './game/pets.js';
import { enclosure, natural } from './game/enclosure.js';
import { AT_HAND, MAX_CHESTS, createLoot, timeLeft } from './game/loot.js';
import { createRelics } from './game/relics.js';
import { oilHit } from './game/oils.js';
import { cure, paceOf, strike, tickStatus } from './game/status.js';
import { ITEMS, UNIQUE_WEAPONS_BY_CIV, ammoAdds, stationsNear } from './game/items.js';
import { MOB_DEFS, SPAWNER_DEFS } from './game/encounters.js';
import { getDungeonSites, findNearestDungeon, mazeOf, mazeStep, mazeStruck, mazeWay } from './world/dungeons.js';
import { DYN_MOB_KEYS, createCombatAI } from './game/combatAI.js';
import { MAX_SWARMS, SWARMS, createInsects, insectHome, insectMood } from './world/insects.js';
import { BOATS, HULLS, SAILS, boatQ, boomAt, driveBoat, packSail, hullPoints, onBoat, stepBoat } from './game/boats.js';
import { BUILD_PIECES, PIECE_MAP, RIDDEN, BUILD_MATERIALS, BUILD_MAT_MAP, isMaterialPiece, costForMaterial, costNow, spareOf, buildingsD, buildingPieceD, snapPlacement, findNearestPort, buildBeltSpline, mastOf, isPowerNode, computePowerLinks, previewPowerTargets, catenarySegments } from './game/buildings.js';
import { ENOUGH, nightPower, TOOLS, POWER_GEN, POWER_USE, STORAGE_CAP, bufTotal, isMachineType, ensureMachineState, skyYield, tickFactory, windYield } from './game/factory.js';
import { createHud } from './ui/hud.js';
import { createDevConsole } from './ui/devconsole.js';
import { createTouch } from './ui/touch.js';
import { COMPASS, fmtClock, createMapHud } from './ui/minimap.js';
import { gammaOf, initBrightness, initFullscreen } from './ui/screen.js';
import { LORE_ENTRIES, MASTERS_SAY, SIGNERS, lineOf, askFor, cutBy, loreIn, loreTitle, nextPage } from './game/lore.js';
import { SLOT, chooseSlot, listWorlds, isHarvested, loadSave, writeSave, backupSave, clearSave, validateSaveData, setHarvestedList, markHarvested, getHarvestedList } from './engine/save.js';

const $ = (id) => document.getElementById(id);

async function boot() {
  // Clean up any stale Service Workers left on localhost:8080 by other dev apps
  navigator.serviceWorker?.getRegistrations?.().then((rs) => rs.forEach((r) => r.unregister())).catch(() => {});
  const canvas = $('c');
  const info = $('i');
  const body = document.body;
  const rot = matchMedia('(orientation:portrait) and (pointer:coarse)');

  let loaded = 0;
  let dead = false;
  const say = (m, to, ms) => {
    if (!dead) $('s').textContent = m;
    const a = $('b').animate(
      { transform: [`scaleX(${loaded})`, `scaleX(${to})`] },
      { duration: ms, fill: 'forwards', easing: 'cubic-bezier(.3,.5,.5,1)' },
    );
    loaded = to;
    return new Promise((r) => {
      a.ready.then(() => setTimeout(r));
      setTimeout(r, document.hidden ? 0 : 1e3);
    });
  };
  const fail = (m) => { throw new Error(m, { cause: 1 }); };

  if (!navigator.gpu) fail('Worx requires WebGPU. Please use a recent Chrome or Edge browser.');
  const adapter = await navigator.gpu.requestAdapter({ powerPreference: 'high-performance' });
  if (!adapter) fail('No WebGPU adapter found.');
  const gpuInfo = adapter.info || {};
  const gpuName = gpuInfo.description || gpuInfo.device || gpuInfo.vendor || 'WebGPU';
  $('w').hidden = !!navigator.userAgentData;

  const hasTS = adapter.features.has('timestamp-query');
  const device = await adapter.requestDevice({ requiredFeatures: hasTS ? ['timestamp-query'] : [] });
  device.addEventListener('uncapturederror', (e) => console.error('GPU:', e.error.message));
  device.lost.then((l) => {
    if (l.reason === 'destroyed') return;
    if (LV < 2) { keep('vorx', LV + 1); location.reload(); }
    dead = true;
    body.className = 'l e';
    $('s').textContent = 'The graphics device was lost. Reload the page to try again.';
  });

  const ctx = canvas.getContext('webgpu');
  const FMT = navigator.gpu.getPreferredCanvasFormat();
  const Q = device.queue;
  const HDR = 'rgba16float';
  const DEPTH = 'depth32float';
  const TU = GPUTextureUsage, BU = GPUBufferUsage, SS = GPUShaderStage;

  const mod = (code) => device.createShaderModule({ code }), pipes = createPipelines(device);
  const buf = (data, usage) => {
    const b = device.createBuffer({ size: (data.byteLength + 3) & ~3, usage: usage | BU.COPY_DST });
    Q.writeBuffer(b, 0, data.buffer || data, data.byteOffset || 0, data.byteLength);
    return b;
  };
  const tex = (w, h, format, usage, o = {}) =>
    device.createTexture({
      size: [w, h, o.d || 1],
      format,
      usage,
      mipLevelCount: o.mips || 1,
      sampleCount: o.samples || 1,
      dimension: o.d ? '3d' : '2d',
    });

  // ---------------------------------------------------------------- static resources
  const sRep = device.createSampler({ addressModeU: 'repeat', addressModeV: 'repeat', addressModeW: 'repeat', magFilter: 'linear', minFilter: 'linear', mipmapFilter: 'linear', maxAnisotropy: LV > 1 ? 1 : 8 });
  const sClamp = device.createSampler({ magFilter: 'linear', minFilter: 'linear' });
  const sCmp = device.createSampler({ compare: 'less-equal', magFilter: 'linear', minFilter: 'linear' });
  const sVol = device.createSampler({ addressModeU: 'repeat', addressModeW: 'repeat', magFilter: 'linear', minFilter: 'linear' });
  const sMap = device.createSampler({ addressModeU: 'repeat', addressModeV: 'repeat', magFilter: 'linear', minFilter: 'linear' });

  const tShadow = [0, 1].map(() => tex(SHADOW, SHADOW, DEPTH, TU.RENDER_ATTACHMENT | TU.TEXTURE_BINDING));
  const tRain = tex(RAIN.size, RAIN.size, DEPTH, TU.RENDER_ATTACHMENT | TU.TEXTURE_BINDING);
  const tDummy = tex(1, 1, DEPTH, TU.RENDER_ATTACHMENT | TU.TEXTURE_BINDING);
  const tWater = tex(WATER, WATER, HDR, TU.RENDER_ATTACHMENT | TU.TEXTURE_BINDING, { mips: 5 });
  const tDetail = tex(1024, 1024, 'rgba8unorm', TU.RENDER_ATTACHMENT | TU.TEXTURE_BINDING, { mips: 11 });
  const tVol = tex(KS * CVX / 2, NY / 2, 'rg8unorm', TU.TEXTURE_BINDING | TU.COPY_DST, { d: KS * CVX / 2 });
  const tMap = tex(KS * 128, KS * 128, 'rgba8unorm', TU.TEXTURE_BINDING | TU.COPY_DST);
  const tLand = tex(KS * 128, KS * 128, 'r32float', TU.TEXTURE_BINDING | TU.COPY_DST);

  const clouds = createClouds({ device, mod, pipes, format: HDR, sRep, sClamp });

  const UB = new Float32Array(228), UBS = [0, 1, 2].map(() => new Float32Array(228));
  UB[130] = gammaOf(100); // until the menu says otherwise
  const ubo = device.createBuffer({ size: UB.byteLength, usage: BU.UNIFORM | BU.COPY_DST });
  const uboS = [0, 1, 2].map(() => device.createBuffer({ size: UB.byteLength, usage: BU.UNIFORM | BU.COPY_DST }));
  const WT = new Float32Array(4);
  const uboW = device.createBuffer({ size: 16, usage: BU.UNIFORM | BU.COPY_DST });

  const VF = SS.VERTEX | SS.FRAGMENT;
  const bgl0 = device.createBindGroupLayout({
    entries: [
      { binding: 0, visibility: VF, buffer: {} },
      { binding: 1, visibility: VF, sampler: {} },
      { binding: 2, visibility: VF, sampler: {} },
      { binding: 3, visibility: VF, sampler: { type: 'comparison' } },
      { binding: 4, visibility: VF, texture: { sampleType: 'depth' } },
      { binding: 5, visibility: VF, texture: {} },
      { binding: 6, visibility: VF, texture: {} },
      { binding: 7, visibility: VF, texture: { viewDimension: '3d' } },
      { binding: 8, visibility: VF, texture: {} },
      { binding: 9, visibility: VF, sampler: {} },
      { binding: 10, visibility: VF, sampler: {} },
      { binding: 11, visibility: SS.VERTEX, texture: { sampleType: 'unfilterable-float' } },
      { binding: 12, visibility: VF, texture: { viewDimension: '2d-array' } },
      { binding: 13, visibility: VF, texture: {} },
      { binding: 14, visibility: VF, texture: { viewDimension: '3d' } },
      { binding: 15, visibility: VF, texture: { sampleType: 'depth' } },
      { binding: 16, visibility: VF, buffer: { type: 'read-only-storage' } },
    ],
  });
  const uboCr = device.createBuffer({ size: CREATURE_BONES.data.byteLength, usage: BU.STORAGE | BU.COPY_DST }); Q.writeBuffer(uboCr, 0, CREATURE_BONES.data); // the creatures' bones
  const mkBG0 = (u, sh, rn) => device.createBindGroup({
    layout: bgl0,
    entries: [
      { binding: 0, resource: { buffer: u } },
      { binding: 1, resource: sRep },
      { binding: 2, resource: sClamp },
      { binding: 3, resource: sCmp },
      { binding: 4, resource: sh.createView() },
      { binding: 5, resource: tWater.createView() },
      { binding: 6, resource: tDetail.createView() },
      { binding: 7, resource: tVol.createView() },
      { binding: 8, resource: tMap.createView() },
      { binding: 9, resource: sVol },
      { binding: 10, resource: sMap },
      { binding: 11, resource: tLand.createView() },
      { binding: 12, resource: clouds.vSky },
      { binding: 13, resource: clouds.vShadow },
      { binding: 14, resource: clouds.vNoise },
      { binding: 15, resource: rn.createView() },
      { binding: 16, resource: { buffer: uboCr } },
    ],
  });
  const bg0 = [0, 1].map((k) => mkBG0(ubo, tShadow[k], tRain));
  const bg0s = [0, 1, 2].map((k) => mkBG0(uboS[k], tDummy, tDummy)); // two shadow maps, and the rain map
  const pl0 = device.createPipelineLayout({ bindGroupLayouts: [bgl0] });

  const bglBlit = device.createBindGroupLayout({
    entries: [
      { binding: 0, visibility: SS.FRAGMENT, texture: {} },
      { binding: 1, visibility: SS.FRAGMENT, sampler: {} },
    ],
  });
  const plBlit = device.createPipelineLayout({ bindGroupLayouts: [bglBlit] });
  const mBlit = mod(W_BLIT);
  const blitPipe = (entry, format, add) => pipes.need({
    layout: plBlit,
    vertex: { module: mBlit, entryPoint: 'vs' },
    fragment: {
      module: mBlit,
      entryPoint: entry,
      targets: [{ format, blend: add ? { color: { srcFactor: 'one', dstFactor: 'one' }, alpha: { srcFactor: 'one', dstFactor: 'one' } } : undefined }],
    },
  });
  const pMip8 = blitPipe('fsMip', 'rgba8unorm');
  const pMip16 = blitPipe('fsMip', HDR);
  const pDown0 = blitPipe('fsDown0', HDR);
  const pDown = blitPipe('fsDown', HDR);
  const pUp = blitPipe('fsUp', HDR, true);
  const blitBG = (view) => device.createBindGroup({ layout: bglBlit, entries: [{ binding: 0, resource: view }, { binding: 1, resource: sClamp }] });
  // leaf-card atlas: generated once, with coverage-preserving mips
  const leafMips = makeLeafAtlas();
  const tLeaf = tex(LEAF_ATLAS, LEAF_HIGH, 'rgba8unorm', TU.TEXTURE_BINDING | TU.COPY_DST, { mips: leafMips.length });
  leafMips.forEach(({ size, high, data }, mipLevel) => Q.writeTexture({ texture: tLeaf, mipLevel }, data, { bytesPerRow: size * 4 }, [size, high]));
  const bglFol = device.createBindGroupLayout({ entries: [{ binding: 0, visibility: SS.FRAGMENT, texture: {} }] });
  const bgFol = device.createBindGroup({ layout: bglFol, entries: [{ binding: 0, resource: tLeaf.createView() }] });
  const plFol = device.createPipelineLayout({ bindGroupLayouts: [bgl0, bglFol] });
  const colorAtt = (view, clear) => ({ view, loadOp: clear ? 'clear' : 'load', storeOp: 'store', clearValue: [0, 0, 0, 0] });

  // vertex layouts
  const A = (shaderLocation, offset, format) => ({ shaderLocation, offset, format });
  const vbSolid = { arrayStride: 16, attributes: [A(0, 0, 'float32x3'), A(1, 12, 'snorm8x4')] };
  const ibSolid = { arrayStride: 48, stepMode: 'instance', attributes: [A(2, 0, 'float32x4'), A(3, 16, 'float32x4'), A(4, 32, 'float32x4')] };
  const vbFol = { arrayStride: LEAF_STRIDE, attributes: [A(0, 0, 'float32x3'), A(1, 12, 'snorm8x4'), A(5, 16, 'unorm16x2')] };
  const ibLeaf = { arrayStride: 36, stepMode: 'instance', attributes: [A(0, 0, 'float32x4'), A(1, 16, 'float32x4'), A(2, 32, 'unorm8x4')] };
  const ibAnim = { arrayStride: 32, stepMode: 'instance', attributes: [A(2, 0, 'float32x4'), A(3, 16, 'float32x4')] };
  const ibBub = { arrayStride: 32, stepMode: 'instance', attributes: [A(0, 0, 'float32x4'), A(1, 16, 'float32x4')] };
  const ibSnow = { arrayStride: 16, stepMode: 'instance', attributes: [A(0, 0, 'float32x4')] };

  const sceneDesc = (m, vsE, fsE, buffers, o = {}) => ({
    layout: o.layout || pl0,
    vertex: { module: m, entryPoint: vsE, buffers, constants: o.constants },
    fragment: { module: m, entryPoint: fsE, constants: o.fc, targets: [{ format: HDR, blend: o.blend }] },
    primitive: { topology: o.strip ? 'triangle-strip' : 'triangle-list', cullMode: o.cull || 'none' },
    depthStencil: { format: DEPTH, depthWriteEnabled: !o.blend, depthCompare: 'greater' },
    multisample: { count: AA, alphaToCoverageEnabled: !!o.a2c && AA > 1 },
  });
  const scenePipe = (...a) => pipes.need(sceneDesc(...a));
  const latePipe = (of, ...a) => pipes.later(sceneDesc(...a), of); // not drawn until it is there; `of`: see pipeRank
  const shadowPipe = (m, vsE, buffers, o = {}) => pipes.need({
    layout: o.layout || pl0,
    vertex: { module: m, entryPoint: vsE, buffers, constants: o.constants },
    fragment: o.fsE ? { module: m, entryPoint: o.fsE, targets: [] } : undefined,
    primitive: { topology: o.strip ? 'triangle-strip' : 'triangle-list', cullMode: o.cull || 'none' },
    depthStencil: { format: DEPTH, depthWriteEnabled: true, depthCompare: 'less', depthBias: 2, depthBiasSlopeScale: 1.5 },
  });

  await say('Compiling WebGPU shaders…', 0.08, 300);
  pipes.blank(sceneDesc(mod('@vertex fn vs() -> @builtin(position) vec4f { return vec4f(0., 0., -1., 1.); } @fragment fn fs() -> @location(0) vec4f { return vec4f(0.); }'), 'vs', 'fs', []));
  // these first: the ground cannot be built, nor the targets set up, without them
  const autoPipe = (code, format) => { const module = mod(code); return pipes.need({ layout: 'auto', vertex: { module, entryPoint: 'vs' }, fragment: { module, entryPoint: 'fs', targets: [{ format }] } }); };
  const pDens = pipes.need({ layout: 'auto', compute: { module: mod(W_DENS), entryPoint: 'main' } }, 'createComputePipelineAsync');
  const pWater = autoPipe(W_WATER, HDR), pRB = autoPipe(W_RBLUR, HDR), pRays = autoPipe(W_RAYS, HDR), pPost = autoPipe(W_POST, FMT), pDetail = autoPipe(W_DETAIL, 'rgba8unorm');
  const mSolid = mod(W_SOLID), mLeaf = mod(W_LEAF), mAnim = mod(W_ANIM + W_BIRD), mSurf = mod(W_SURF), mSpr = mod(W_SPR), mFire = mod(W_FIRE);
  const pTerrain = scenePipe(mSolid, 'vs', 'fs', [vbSolid, ibSolid], { cull: 'back' });
  const pSolid = scenePipe(mSolid, 'vs', 'fs', [vbSolid, ibSolid]);
  const pFol = scenePipe(mSolid, 'vsFol', 'fsFol', [vbFol, ibSolid], { layout: plFol, a2c: true });
  const pGrass = scenePipe(mSolid, 'vsGrass', 'fsGrass', [{ arrayStride: GRASS_STRIDE, stepMode: 'instance', attributes: [A(0, 0, 'float32x3'), A(1, 12, 'snorm8x4')] }]);
  const grassIdx = grassIndices(), ibGrass = buf(grassIdx.ib, BU.INDEX);
  const pLeaf = scenePipe(mLeaf, 'vs', 'fs', [ibLeaf], { strip: true, constants: { ROWS: 9 } });
  const pLeaf5 = scenePipe(mLeaf, 'vs', 'fs', [ibLeaf], { strip: true, constants: { ROWS: 5 } });
  const pLeafS = scenePipe(mLeaf, 'vs', 'fs', [ibLeaf], { strip: true, constants: { ROWS: 3, FAR: 70 } });
  const pLeafF = scenePipe(mLeaf, 'vs', 'fs', [ibLeaf], { strip: true, constants: { ROWS: 3 } });
  const pFish = latePipe('sea', mAnim, 'vsFish', 'fsFish', [vbSolid, ibAnim]);
  const pManta = latePipe('sea', mAnim, 'vsManta', 'fsManta', [vbSolid, ibAnim]);
  const pShark = latePipe('sea', mAnim, 'vsShark', 'fsShark', [vbSolid, ibAnim]);
  const pWhite = latePipe('sea', mAnim, 'vsShark', 'fsWhite', [vbSolid, ibAnim]);
  const pBarra = [latePipe('sea', mAnim, 'vsBarra', 'fsGreatBarra', [vbSolid, ibAnim]), latePipe('sea', mAnim, 'vsBarra', 'fsChevronBarra', [vbSolid, ibAnim])];
  const pCrawl = [latePipe('sea', mAnim, 'vsCrab', 'fsCrab', [vbSolid, ibAnim]), latePipe('sea', mAnim, 'vsLobster', 'fsLobster', [vbSolid, ibAnim])];
  const pDen = ['Moray', 'Octopus', 'Cuttle'].map((k) => latePipe('sea', mAnim, 'vs' + k, 'fs' + k, [vbSolid, ibAnim]));
  const pDolphin = latePipe('sea', mAnim, 'vsDolphin', 'fsDolphin', [vbSolid, ibAnim]);
  const pTuna = latePipe('sea', mAnim, 'vsTuna', 'fsTuna', [vbSolid, ibAnim]);
  const pReef = [
    latePipe('sea', mAnim, 'vsReef', 'fsIdol', [vbSolid, ibAnim]),
    latePipe('sea', mAnim, 'vsReef', 'fsButterfly', [vbSolid, ibAnim]),
    latePipe('sea', mAnim, 'vsBox', 'fsBoxBrown', [vbSolid, ibAnim]),
    latePipe('sea', mAnim, 'vsBox', 'fsBoxBlue', [vbSolid, ibAnim]),
  ];
  const pTurtle = [0, 1, 2].map((sp) => latePipe('sea', mAnim, 'vsTurtle', 'fsTurtle', [vbSolid, ibAnim], { fc: { SP: sp } }));
  const pBird = BIRDS.map((_, sp) => latePipe('sky', mAnim, 'vsBird', 'fsBird', [vbSolid, ibAnim], { constants: { SP: sp }, fc: { SP: sp } }));
  const pStand = BIRDS.map((b, sp) => b.stand && latePipe('sky', mAnim, 'vsStand', 'fsBird', [vbSolid, ibAnim], { constants: { SP: sp }, fc: { SP: sp } }));
  const pTurkey = latePipe('land', mAnim, 'vsTurkey', 'fsTurkey', [vbSolid, ibAnim]);
  const pRabbit = latePipe('land', mAnim, 'vsRabbit', 'fsRabbit', [vbSolid, ibAnim]);
  const pLizard = latePipe('land', mAnim, 'vsLizard', 'fsLizard', [vbSolid, ibAnim]);
  const pDeer = latePipe('land', mAnim, 'vsDeer', 'fsDeer', [vbSolid, ibAnim]);
  const pShoreCrab = latePipe('land', mAnim, 'vsShoreCrab', 'fsShoreCrab', [vbSolid, ibAnim]);
  const pCoconut = latePipe('night', mAnim, 'vsCoconut', 'fsCoconut', [vbSolid, ibAnim]);
  const pWolf = latePipe('land', mAnim, 'vsPredator', 'fsWolf', [vbSolid, ibAnim]);
  const pLeopard = latePipe('land', mAnim, 'vsPredator', 'fsLeopard', [vbSolid, ibAnim]);
  const pSurf = latePipe('under', mSurf, 'vs', 'fs', []);
  const pBack = scenePipe(mSurf, 'vsB', 'fsB', [], { strip: true });
  const PRE = { color: { srcFactor: 'one', dstFactor: 'one-minus-src-alpha' }, alpha: { srcFactor: 'one', dstFactor: 'one-minus-src-alpha' } };
  const pGhost = latePipe('build', mod(W_GHOST), 'vsGhost', 'fsGhost', [vbSolid, ibSolid], { blend: PRE });
  const pJelly = latePipe('sea', mAnim, 'vsJelly', 'fsJelly', [vbSolid, ibAnim], { blend: PRE });
  const pBub = latePipe('under', mSpr, 'vsBub', 'fsBub', [ibBub], { strip: true, blend: PRE });
  const pInk = latePipe('under', mSpr, 'vsInk', 'fsInk', [ibBub], { blend: PRE });
  const pSurfA = scenePipe(mSurf, 'vs', 'fsA', [], { blend: PRE });
  const pFresh = scenePipe(mod(W_FRESH), 'vs', 'fs', [{ arrayStride: 24, attributes: [A(0, 0, 'float32x3'), A(1, 12, 'float32x3')] }], { blend: PRE });
  const ADD = { color: { srcFactor: 'one', dstFactor: 'one' }, alpha: { srcFactor: 'one', dstFactor: 'one' } };
  const pSnow = latePipe('under', mSpr, 'vsSnow', 'fsSnow', [ibSnow], { strip: true, blend: ADD });
  const pRain = latePipe('rain', mSpr, 'vsRain', 'fsRain', [ibSnow], { strip: true, blend: PRE });
  const pFlake = latePipe('rain', mSpr, 'vsFlake', 'fsFlake', [ibSnow], { strip: true, blend: PRE });
  const pSplash = latePipe('rain', mSpr, 'vsSplash', 'fsSplash', [ibSnow], { strip: true, blend: PRE });
  const ibFire = { arrayStride: FIRE_FLOATS * 4, stepMode: 'instance', attributes: [A(0, 0, 'float32x4'), A(1, 16, 'float32x4'), A(2, 32, 'float32x4')] };
  const pFlame = latePipe('fire', mFire, 'vsFlame', 'fsFlame', [ibFire], { strip: true, blend: PRE });
  const pSmoke = latePipe('fire', mFire, 'vsSmoke', 'fsSmoke', [ibFire], { blend: PRE });
  const pSpark = latePipe('fire', mFire, 'vsSpark', 'fsSpark', [ibFire], { blend: ADD });
  const fireBuf = device.createBuffer({ size: MAX_FIRES * FIRE_FLOATS * 4, usage: BU.VERTEX | BU.COPY_DST });
  const pMidge = latePipe('bugs', mSpr, 'vsMidge', 'fsFlake', [ibBub], { blend: PRE }), pFirefly = latePipe('night', mSpr, 'vsFirefly', 'fsFirefly', [ibBub], { blend: ADD }), pFlutter = latePipe('bugs', mSpr, 'vsFlutter', 'fsFlutter', [ibBub], { blend: PRE });
  const bugs = createInsects({ landH, snowLine }), bugBuf = device.createBuffer({ size: bugs.data.byteLength, usage: BU.VERTEX | BU.COPY_DST });
  const pBolt = latePipe('rain', mSpr, 'vsBolt', 'fsBolt', [], { strip: true, blend: ADD });
  const pGl = latePipe('under', mLeaf, 'vsGl', 'fsGl', [ibBub], { strip: true, blend: ADD, constants: { ROWS: 7 } });
  // an animal whose shader is still being compiled cannot be seen: until it can, it does nothing to you, nor you to it
  const DRAWN_BY = {
    reefShark: pShark, greatWhite: pWhite, barracuda: pBarra[0], chevron: pBarra[1], moray: pDen[0], octopus: pDen[1], cuttlefish: pDen[2],
    wolf: pWolf, leopard: pLeopard, deer: pDeer, rabbit: pRabbit, turkey: pTurkey, lizard: pLizard, shoreCrab: pShoreCrab, coconutCrab: pCoconut,
  };
  const unseen = (f) => !pipes.there(DRAWN_BY[f.kind]);
  const mWipe = mod('@vertex fn vs(@builtin(vertex_index) i: u32) -> @builtin(position) vec4f { return vec4f(f32(i & 1u) * 4. - 1., f32(i >> 1u) * 4. - 1., 1., 1.); }');
  const pWipe = pipes.need({ layout: 'auto', vertex: { module: mWipe, entryPoint: 'vs' }, primitive: { topology: 'triangle-list' }, depthStencil: { format: DEPTH, depthWriteEnabled: true, depthCompare: 'always' } }); // takes the shadows off a spot
  const pSolidSh = shadowPipe(mSolid, 'vs', [vbSolid, ibSolid]);
  const pFolSh = shadowPipe(mSolid, 'vsFol', [vbFol, ibSolid], { layout: plFol, fsE: 'fsFolSh' });
  const pTerrSh = shadowPipe(mSolid, 'vs', [vbSolid, ibSolid], { cull: 'front' });
  const pLeafSh = shadowPipe(mLeaf, 'vs', [ibLeaf], { strip: true, constants: { ROWS: 3 } });

  const waterViews = [0, 1, 2, 3, 4].map((m) => tWater.createView({ baseMipLevel: m, mipLevelCount: 1 }));
  const waterBG = waterViews.map((v) => blitBG(v));
  const waterPass = waterViews.map((v) => ({ colorAttachments: [colorAtt(v, true)] }));


  // ---------------------------------------------------------------- dynamic day-night sun & shadow matrix
  let dayTime = 0.32; // 0 = midnight, 0.25 = sunrise, 0.5 = noon, 0.75 = sunset; start at bright morning ~07:40
  const SUN = [0.27, 0.92, -0.24];
  let lastSunSh = [0, 1, 0];

  function updateSunUniforms() {
    const { sunY, dir, k } = lightAt(dayTime);
    for (let i = 0; i < 3; i++) SUN[i] = dir[i];

    const dayF = sstep(-0.08, 0.22, sunY);
    const duskF = sstep(-0.12, 0.05, sunY) * sstep(0.32, 0.06, sunY);
    const starF = sstep(0.08, -0.10, sunY);

    // Horizon / haze color (UB[60..63]: rgb + dayF)
    const hr = mix(0.035, 0.80, dayF) + duskF * 0.42;
    const hg = mix(0.06, 0.99, dayF) + duskF * 0.05;
    const hb = mix(0.14, 1.25, dayF) - duskF * 0.28;
    UB[60] = max(hr, 0.02); UB[61] = max(hg, 0.03); UB[62] = max(hb, 0.06); UB[63] = dayF;

    // Sun / moon color (UB[64..67]: rgb + starF)
    const sr = mix(0.28, 1.70, dayF) + duskF * 0.45;
    const sg = mix(0.38, 1.60, dayF) - duskF * 0.22;
    const sb = mix(0.62, 1.45, dayF) - duskF * 0.55;
    UB[64] = max(sr, 0.12) * k; UB[65] = max(sg, 0.14) * k; UB[66] = max(sb, 0.20) * k; UB[67] = starF;
    for (let i = 0; i < 3; i++) UB[100 + i] = UB[64 + i]; // above the clouds

    for (let i = 0; i < 3; i++) UB[48 + i] = SUN[i];
  }

  // Eyes get used to a dull day: as cloud takes the light the picture is exposed for longer, which gives back a good half of what was lost (EYES; 0: none, 0.75: all, and a storm is as bright as a clear day).
  // It takes them a few seconds, so a dark cloud is still seen to come over. Mist is bright in itself and needs no help
  const EYES = 0.45, EYES_TAKE = 3, eyes = { gain: 1, at: -1 };
  function adaptEyes(over, lum, fog) {
    const want = (lum * (1 - 0.22 * over)) ** -EYES, to = mix(want, 1, min(1, fog)), dt = F[TIME] - eyes.at;
    eyes.gain = eyes.at < 0 || dt < 0 || dt > 5 ? to : mix(to, eyes.gain, exp(-dt / EYES_TAKE)); eyes.at = F[TIME];
  }
  // what the weather overhead does to the light, the haze and the wind-blown things
  function frameWeather() {
    weather.putSea(sea);
    const w = away?.shown ? away.sky : weather.here, st = weather.state;
    const lid = sstep(0.5, 0.95, w.cover), sheet = sstep(0.5, 0.95, w.mid);
    const over = max(lid, sheet * 0.8), lum = 1 - (0.1 * over + 0.28 * w.dark * lid) * mix(0.2, 1, UB[63]);
    adaptEyes(over, lum, w.fog);
    // low sun through a still, damp morning raises mist
    const dawn = sstep(0.2, 0.26, dayTime) * sstep(0.36, 0.29, dayTime) * (1 - sstep(0.3, 0.6, st.str));
    const haze = 0.0018 * 9 ** min(1, w.fog + 0.35 * dawn);
    const g = UB[60] * 0.25 + UB[61] * 0.6 + UB[62] * 0.15, tint = [0.95, 1.0, 1.06], k = max(over * 0.85, min(1, w.fog * 1.2) * 0.8);
    for (let i = 0; i < 3; i++) {
      UB[60 + i] = mix(UB[60 + i], g * tint[i], k) * lum;
      UB[64 + i] *= 1 - 0.6 * sheet; // altostratus veils the sun evenly; the low clouds cast shadows of their own
    }
    const day = UB[63], cov = 1 - lid;
    const top = [0.10, 0.17, 0.30].map((v, i) => mix([0.012, 0.018, 0.034][i], mix(v, [0.26, 0.28, 0.31][i], over * 0.8) * 1.7, day) * (1 - 0.45 * w.dark * lid));
    UB[76] = sin(st.ang) * st.str; UB[77] = -cos(st.ang) * st.str;
    const gl = 1 / 0.011; // the gust pattern repeats after this many metres
    UB[78] = ((st.ground[0] * 1.4) % gl + gl) % gl; UB[79] = ((st.ground[1] * 1.4) % gl + gl) % gl;
    UB[87] = isBelow(hereCity, F[CX], F[CY], F[CZ]) ? mix(haze, 0.0002, clamp((hereCity.y - F[CY] - 2) / 7, 0, 1)) : haze; // no haze under the ground
    UB[92] = -((st.high[0] / 15000) % 1000); UB[93] = -((st.high[1] / 15000) % 1000);
    UB[94] = -((st.mid[0] / 5200) % 1000); UB[95] = -((st.mid[1] / 5200) % 1000);
    UB[96] = w.high; UB[97] = w.mid; UB[98] = over; UB[99] = lum;
    cloudFrame.x = F[CX]; cloudFrame.z = F[CZ]; cloudFrame.top = top; cloudFrame.haze = 1 / 11000 + (haze - 0.0018) * 0.02;
    cloudFrame.sun = SUN; cloudFrame.left = mix(0.25, 0.9, cov);
    for (let i = 0; i < 3; i++) { cloudFrame.sunC[i] = UB[100 + i] * (1 - 0.45 * sheet); cloudFrame.hor[i] = UB[60 + i]; }
  }
  // rain and snow: how it falls, and the map of what stops it
  const WRAP = 144, fall = new Float64Array(6), rain = { x: 0, z: 0, sx: 0, sz: 0, at: -1e9, on: false, n: 0 };
  function frameRain(e, dt) {
    const w = away?.shown ? away.sky : weather.here, st = weather.state, ms = windMs(st.str), wx = sin(st.ang) * ms, wz = -cos(st.ang) * ms;
    const p = w.rain > 0.04 ? w.rain : 0, V = 10.5, sx = wx * 0.6 / V, sz = wz * 0.6 / V;
    [wx * 0.6, -V, wz * 0.6, wx * 0.45, -1.5, wz * 0.45].forEach((v, i) => { fall[i] = ((fall[i] + v * dt) % WRAP + WRAP) % WRAP; });
    const on = p > 0 || st.wet > 0.002 || st.snow > 0.002;
    // redrawn when the player or the wind has moved on, and now and then for doors, rafts and new walls
    const px = F[CX] + sx * F[CY], pz = F[CZ] + sz * F[CY];
    if (on && F[CY] > -2 && (!rain.on || rain.n++ > 40 || hypot(px - rain.x, pz - rain.z) > 7 || hypot(sx - rain.sx, sz - rain.sz) > 0.03)) {
      const m = UBS[2], k = 2 / RAIN.width, tx = RAIN.width / RAIN.size;
      rain.x = round(px / tx) * tx; rain.z = round(pz / tx) * tx; rain.sx = sx; rain.sz = sz; rain.n = 0;
      m.fill(0, 0, 16);
      m[0] = k; m[4] = k * sx; m[12] = -k * rain.x; m[5] = k * sz; m[9] = k; m[13] = -k * rain.z; m[6] = -1 / RAIN.span; m[14] = RAIN.top / RAIN.span; m[15] = 1;
      m[1] = 0; m[5] *= -1; m[9] *= -1; m[13] *= -1; // texture rows run down
      Q.writeBuffer(uboS[2], 0, m);
      bakeRain(e);
    }
    rain.on = on;
    UB.set([rain.sx, rain.sz, snowLine(F[CX], F[CZ], w.cold), p, rain.x, rain.z, 1 / RAIN.width, st.wet, fall[0], fall[1], fall[2], st.snow, fall[3], fall[4], fall[5], sea.k], 104); UB.set(sea.waves, 196);
    return p;
  }
  function bakeRain(e) {
    const r = e.beginRenderPass({ colorAttachments: [], depthStencilAttachment: { view: vRain, depthClearValue: 1, depthLoadOp: 'clear', depthStoreOp: 'store' } });
    r.setBindGroup(0, bg0s[2]); r.setPipeline(pSolidSh.gpu);
    const near = [], H = RAIN.width / 2 + 6;
    for (const c of chunks.values()) if (abs((c.ci + 0.5) * CHK - F[CX]) < CHK / 2 + H && abs((c.cj + 0.5) * CHK - F[CZ]) < CHK / 2 + H) near.push(c);
    for (const c of near) if (c.nv) { r.setVertexBuffer(0, c.vbT); r.setVertexBuffer(1, c.ibS); r.setIndexBuffer(c.ibT, 'uint32'); r.drawIndexed(c.nIdx, 1, 0, 0, c.nSolid); }
    r.setVertexBuffer(0, vbMesh); r.setIndexBuffer(ibMesh, 'uint32');
    const put = (M, o) => { if (o?.n && o.buf) { r.setVertexBuffer(1, o.buf); r.drawIndexed(M.ib.length, o.n, M.i0, M.v0, 0); } };
    for (const c of near) {
      for (let k = 0; k < 5; k++) put(RUIN[k], c.ruins[k]);
      for (let k = 0; k < 4; k++) put(SANCTUM_M[k], c.sanctumForges?.[k]);
      const D = DUNGEON_M[c.dungeonOf]; if (D) { put(D[0], c.dungeonWalls); put(D[1], c.dungeonPillars); }
    }
    for (let k = 0; k < NB_PIECES; k++) put(BMESH[k], bBufs[k]);
    if (strideLegs.n) STRIDE_M.forEach((q, k) => put(q, { n: strideLegs.n, buf: strideLegs.bufs[k] }));
    for (const t of TIER_KEYS) put(TIER_MESH[t], tierBufs[t]);
    r.end();
  }
  const vRain = tRain.createView();
  // lightning: at most two strokes a strike and one strike at a time, so it never strobes; gentler still if the system asks for less motion
  const calmFlash = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const bolt = { t: 1e9, again: 0, next: 4, x: 0, z: 0, gx: 0, gz: 0, seed: 0, dist: 0, ground: false };
  function frameStorm(dt) {
    bolt.t += dt;
    if ((bolt.next -= dt) <= 0) {
      bolt.next = 2.5 + Math.random() * 5;
      const s = weather.strike(F[CX], F[CZ], Math.random);
      if (s && weather.here.storm > 0.5 && Math.random() < (weather.here.rain < 0.3 ? 0.12 : 0.05)) { // now and then one comes down close: every two minutes or so under a storm, sooner in a dry one, as those are short and rare
        for (let i = 0; i < 5 && !s.tree; i++) {
          const a = Math.random() * TAU, r = 45 + Math.random() * 110, x = F[CX] + cos(a) * r, z = F[CZ] + sin(a) * r;
          s.tree = burning.target(chunksNear(x, z), x, z, [F[CX], F[CY], F[CZ]], buildings);
        }
        if (s.tree) s.ground = true;
      }
      if (s) strikeAt(s);
    }
    const t = bolt.t, pulse = (a, k) => (a < 0 ? 0 : min(1, a / 0.02) * exp(-a / k));
    const I = t > 2 ? 0 : calmFlash ? 0.35 * pulse(t, 0.35) : max(pulse(t, 0.09), 0.75 * pulse(t - bolt.again, 0.17));
    const land = I * exp(-bolt.dist / 1900) * (bolt.ground ? 0.95 : 0.6) * (F[CY] < 0 ? 0.4 : 1);
    UB.set([bolt.x, bolt.z, bolt.seed, I * 3.2, bolt.ground ? I : 0, bolt.gx, bolt.gz, land], 120); UB[72] = bolt.gy;
    UB[60] += land * 0.34; UB[61] += land * 0.41; UB[62] += land * 0.55;
    return bolt.ground && I > 0.01;
  }
  function strikeAt(s) {
    const a = Math.random() * TAU, r = Math.random() * 260;
    // close by, a bolt to the ground takes a tall tree if there is one
    const tree = s.tree || (s.ground ? burning.target(chunksNear(s.x + cos(a) * r, s.z + sin(a) * r), s.x + cos(a) * r, s.z + sin(a) * r, [F[CX], F[CY], F[CZ]], buildings) : null);
    if (tree && burning.ignite(tree.chunk, tree.nd)) {
      const { x, z } = tree.nd, d = hypot(x - F[CX], z - F[CZ]);
      s = { x: x + cos(a) * 60, z: z + sin(a) * 60, dist: d, ground: true, gx: x, gz: z, gy: burning.live[burning.live.length - 1].top[1] };
      scheduleSave();
    }
    Object.assign(bolt, { t: 0, again: 0.13 + Math.random() * 0.15, x: s.x, z: s.z, gx: s.gx ?? s.x + cos(a) * r, gz: s.gz ?? s.z + sin(a) * r, gy: s.gy ?? -3, seed: floor(Math.random() * 900), dist: s.dist, ground: s.ground });
    const dx = s.x - F[CX], dz = s.z - F[CZ], l = hypot(dx, dz) || 1;
    thunder(s.dist, (dx * cos(F[YAW]) + dz * sin(F[YAW])) / l, s.ground);
  }
  // what the ears get: rain, wind and sea, muffled under a roof or under water
  let roofT = 0;
  function frameSound(dt) {
    const w = weather.here, snowy = F[CY] > UB[106];
    weatherSound.rain = w.rain > 0.04 && !snowy ? w.rain : 0;
    weatherSound.wind = windStr * (snowy ? 0.85 : 1); weatherSound.sea = sea.k; weatherSound.under = F[CY] < 0 && !UB[59];
    if ((roofT -= dt) > 0) return;
    roofT = 0.3;
    weatherSound.cave = inCave(F[CX], F[CY], F[CZ]) || isBelow(hereCity, F[CX], F[CY], F[CZ]); weatherSound.roof = +(weatherSound.cave || roofOver(F[CX], F[CY], F[CZ]) || (!!hereWalls() && cityRoof(hereWalls(), F[CX], F[CY], F[CZ])));
  }
  // the country about you (earshot.js): surf, running water, leaves and crickets, and whoever calls
  const survey = createSurvey({ landH, waterAt }), callers = createCallers(), any = (l) => l[Math.random() * l.length | 0]; let earT = 0, leafN = 0, lv = leavesOf([]);
  const callMobs = [];
  const caller = {
    tree() { for (let k = 0; k < 14; k++) { const n = any(any(chunksNear(F[CX], F[CZ]))?.nodes || [0]), d = n ? hypot(n.x - F[CX], n.z - F[CZ]) : 0; if (n?.type === 'tree' && !n.dead && n.h > 2 && d > 7 && d < 50) return [n.x, n.y + n.h * 0.8, n.z]; } return null; },
    bird() {
      const l = []; flocks.near(F[CX], F[CZ], 50, (kind, x, y, z) => l.push({ kind, at: [x, y, z] }));
      for (const ch of chunksNear(F[CX], F[CZ])) for (let sp = 0; sp < (ch.birdData?.length || 0); sp++) for (let i = 0; i < ch.birdData[sp].length; i += 8) { const at = aloft(ch.birdData[sp], sp, i, F[TIME]); if (at && hypot(at[0] - F[CX], at[1] - F[CY], at[2] - F[CZ]) < 100) l.push({ kind: sp, at }); }
      return any(l);
    },
    beast(kind, far) { const l = []; for (const ch of chunks.values()) for (const f of ch.fauna || []) if (f.kind === kind && !f.dead && !unseen(f) && hypot(f.ax - F[CX], f.az - F[CZ]) < far) l.push(f); const f = any(l), p = f && !(f.ai && HUNT[kind]) && faunaPos(f, F[TIME]); return p ? [p[0], p[1] + 0.4, p[2]] : null; },
    frogs() { const q = critters.voice('frog', 45); if (q) return q; const p = ears?.pond; return p && [p[0] + (Math.random() - 0.5) * 9, p[1], p[2] + (Math.random() - 0.5) * 9]; },
    owl() { return critters.voice('owl', 70) || this.tree(); }, fox() { return critters.voice('fox', 70); },
    mobs: callMobs,
  };
  let ears = null;
  function frameEars(dt) {
    if (scene || (earT += dt) < 0.1) return; // an ending has sounds of its own
    const step = min(earT, 0.5), W = weatherSound, h = weather.here, x = F[CX], z = F[CZ], yaw = F[YAW]; earT = 0;
    ears = survey.look(x, F[CY], z);
    if (leafN-- <= 0) { leafN = 9; const l = []; for (const c of chunksNear(x, z)) for (const n of c.nodes || []) if (n.type === 'tree' && !n.dead && abs(n.x - x) < 38 && abs(n.z - z) < 38) l.push([n.x - x, n.z - z, n.h]); lv = leavesOf(l); }
    W.shore = ears.shore; W.shorePan = sideOf(ears.shoreX, ears.shoreZ, yaw); W.brook = ears.brook; W.brookPan = sideOf(ears.brookX, ears.brookZ, yaw); W.leaves = lv.leaves; W.leavesPan = sideOf(lv.x, lv.z, yaw);
    W.crickets = F[CY] > 0 ? insectMood(UB[63], h, weather.state.str).night * min(1, insectHome(x, z, snowLine(x, z, h.cold)) + 0.25 * lv.leaves) : 0;
    playMusic(step, moodOf({ card: cardinalAt(x, z), under: W.under, cave: W.cave && !isBelow(hereCity, x, F[CY], z), city: !!hereCity && !!cityAt(x, z) && hereCity.civ, raid: !!raiders || crewed() || !!(marshalOf() || heliarchOf() || keeperOf() || elderOf())?.aggro, threat: !!raids.plan && (dayTime >= DUSK || dayTime < DAWN) && hypot(raids.plan.x - x, raids.plan.z - z) < 150 }), UB[63] < 0.25);
    if (menu) { holdSounds({}); return; }
    callMobs.length = 0; for (const m of dynMobs) if (hypot(m.x - x, m.z - z) < 45) { m.fam ??= MOB_DEFS[m.mobId]?.fam; callMobs.push(m); }
    caller.day = UB[63]; caller.dawn = dayTime > 0.22 && dayTime < 0.34; caller.fair = clamp(1 - h.rain * 1.6, 0, 1) * (1 - h.storm); caller.cold = h.cold; caller.indoors = W.under || W.cave;
    for (const [kind, loud, at] of callers(step, caller)) playSfx(kind, loud, at);
  }
  // machines, turbines, boats and the tank (workshop.js)
  const workshop = createWorkshop(), helm = createHelm(), forge = createForge(); let oars = false, holdT = 0;
  function frameWorks(dt) {
    const x = F[CX], y = F[CY], z = F[CZ], at = (b) => [b.x, b.y + 0.3, b.z];
    const a = workshop({ dt, x, y, z, list: buildings, powered: (b) => (lastGrid.nodeGrid?.get(b.id)?.eff || 0) >= ENOUGH, spin: UB[128], wind: windStr, sun: lastGrid.daylight || 0 });
    const b = helm({ dt, t: F[TIME], boat: sailingRaft, spec: sailingRaft && BOATS[sailingRaft.type], speed: raftSpeed, at: sailingRaft && at(sailingRaft), wind: windStr, power: sailPowerPct, rowing: oars, sea: min(1, sea.k / SEA_MAX),
      moored: buildings.filter((q) => BOATS[q.type] && q !== sailingRaft && hypot(q.x - x, q.z - z) < 30 && landH(q.x, q.z) < q.y).map(at), tank: drivingTank && { at: at(drivingTank), speed: tankSpeed }, bike: mount?.kind === 'bike' && { at: [mount.x, mount.y + 0.5, mount.z], speed: mount.speed, gas: mount.gas, lit: lumps(mount.b) > 0 }, hover: mount?.kind === 'hover' && { at: [mount.x, mount.y + 0.4, mount.z], speed: mount.speed, gas: mount.gas, lit: charge(mount.b) > 0 } });
    const c = hereCity && forge({ dt, x, y, z, parts: cityParts(hereCity), near: (p) => (p.kind === 'furnace' ? 1.5 * (cityLook(hereCity, p) === p.kind) : p.kind === 'ladle' ? +!warOf(hereCity).won.includes('foundry') : p.kind === 'cooler' ? 1.6 : 0.7) }) || { shots: [], loops: {} };
    for (const s of [...a.shots, ...b.shots, ...c.shots]) playSfx(...s);
    if ((holdT += dt) > 0.1) { holdT = 0; holdSounds({ ...c.loops, ...a.loops, ...b.loops }); }
  }
  // your footsteps, and your strokes in the water (steps.js)
  const steps = createSteps();
  function underfoot() {
    const x = F[CX], z = F[CZ], y = mount ? mount.y : F[CY] - EYE, land = landH(x, z), w = waterAt(x, z), snowy = y > UB[106] + 1 && UB[115] > 0.3;
    let on = null; for (const b of buildings) if (abs(b.x - x) < 4 && abs(b.z - z) < 4 && buildingPieceD(b, x, y - 0.12, z) > -0.08) { on = b; break; }
    return surfaceOf({
      built: on && (matOf(on)?.id || { 15: 'wood', 16: 'stone' }[PIECE_MAP[on.type]?.mat] || 'steel'), over: y - land, y, snow: snowy, cave: inCave(x, y + 1, z) || isBelow(hereCity, x, y, z), rock: inOutcrop(x, z, 0.3) || !!cityAt(x, z),
      wet: (w ? w.level : swellY(x, z, F[TIME])) - y, steep: steepness(x, z), civ: cardinalAt(x, z).dominant,
    });
  }
  function frameSteps(dt) {
    const s = steps(dt, { x: F[CX], y: F[CY], z: F[CZ], up: F[CY] - EYE - F[GND], under: F[CY] < swellY(F[CX], F[CZ], F[TIME]) - 0.2, mode: menu || dev.fly || sailingRaft || drivingTank || mount ? null : F[WALK] ? 'walk' : 'swim' });
    if (!s) return;
    if (s.what === 'step') playSfx(underfoot(), s.loud); else if (s.what === 'land') { playSfx('land', s.loud); playSfx(underfoot(), s.loud); } else playSfx(s.what, s.loud);
  }
  const roofOver = (x, y, z) => buildings.some((b) => ROOFS.has(b.type) && b.y > y - 0.2 && b.y < y + 14 && abs(b.x - x) < 1.7 && abs(b.z - z) < 1.7);
  // rain on a campfire out in the open puts it out, in about a quarter of a minute when it is heavy; snow does not
  const openToRain = (b) => {
    if (roofOver(b.x, b.y + 0.5, b.z)) return false;
    for (let y = b.y + 1.5; y < b.y + 20; y += 0.6) if (rockD(b.x, y, b.z) > 0) return false;
    return true;
  };
  const rainOn = (b) => {
    const w = weather.at(b.x, b.z);
    return w.rain > 0.1 && !isSnow(w, b.x, b.y, b.z) && openToRain(b) ? w.rain : 0;
  };
  // open air over a fire, for its smoke
  const fires = createFires({ clearance: (x, y, z) => {
    for (let h = 0; h < 9; h += 0.4) if (buildingsD(buildings, x, y + h, z) > 0 || rockD(x, y + h, z) > 0) return h;
    return 30;
  } });
  // trees struck by lightning
  let burning = null;
  const TREE_LIST = { oaks: (c, v) => c.oaks[v], pines: (c, v) => c.pines[v], palms: (c) => c.palms, fanPalms: (c) => c.fanPalms, fruitTrees: (c, v) => c.fruitTrees[v] };
  const setTree = (c, nd, at, vals) => { const t = TREE_LIST[nd.bufKind](c, nd.variant), i = (nd.finalIdx ?? nd.instIdx) * 12 + at; if (t?.buf) { t.data.set(vals, i); Q.writeBuffer(t.buf, i * 4, t.data, i, vals.length); } }; // some of its twelve numbers
  const startBurning = (saved) => createBurning({
    rain: (x, y, z) => { const w = weather.at(x, z); return isSnow(w, x, y, z) ? 0 : w.rain; },
    paint: (c, nd, v) => { if (v % 2 > 0.12) dropClimbers(c, nd.id); if (!nd.dead) setTree(c, nd, 11, [v]); },
    crown: (c, nd) => { const [cell, o] = nd.capRefs[nd.capRefs.length - 1], a = c.propCol.cap[cell]; return [a[o + 3], a[o + 4], a[o + 5]]; },
  }, saved);
  burning = startBurning();
  const startOrchard = (saved) => createOrchard((c, nd) => { if (!nd.dead) setTree(c, nd, 10, [+nd.ripe]); }, saved);
  let orchard = startOrchard(), orchardT = 0;
  // trees that have just been cut through (felling.js)
  const thud = (nd, x, z) => playSfx('timber', 2 * clamp(nd.h / 7, 0.35, 1.3), [x, nd.y, z]);
  const felling = createFelling({
    ground: (x, z) => landH(x, z), blocked: (x, y, z) => buildingsD(buildings, x, y, z) > -0.3, loaded: (c) => chunks.get(c.key) === c, landed: thud,
    show: (c, nd, inst) => { setTree(c, nd, 0, inst); patchShadow(nd.id, nd.x, nd.y, nd.z, reachOf(nd)); },
    gone: (c, nd) => { setTree(c, nd, 0, ZERO_INST); patchShadow(nd.id, nd.x, nd.y, nd.z, reachOf(nd), true); },
  });
  const reshade = (c) => { for (const s of shS) s.set.delete(c.key); }; // its shadows are drawn again over the old ones
  const startPlanting = (saved) => createPlanting({
    chunkAt: (x, z) => chunkAt(x, z), burnt: (id) => burning.marked(id),
    add: (c, k, inst) => {
      const t = c.fruitTrees[k], cap = t.buf ? t.buf.size / 48 : 0;
      if (t.n >= cap) { // a bigger buffer; the old one goes with the chunk
        const b = buf(new Float32Array((cap + 8) * 12), BU.VERTEX | BU.COPY_SRC);
        if (t.n) { const e = device.createCommandEncoder(); e.copyBufferToBuffer(t.buf, 0, b, 0, t.n * 48); Q.submit([e.finish()]); }
        const d = new Float32Array((cap + 8) * 12); d.set(t.data); t.data = d;
        t.buf = b; c.bufs.push(b);
      }
      t.data.set(inst, t.n * 12); Q.writeBuffer(t.buf, t.n * 48, new Float32Array(inst));
      reshade(c);
      return t.n++;
    },
    resize: (c, nd, sc, bears) => {
      setTree(c, nd, 3, [sc]); setTree(c, nd, 10, [+bears]);
      reshade(c);
    },
  }, saved);
  let planting = startPlanting();
  // fire in buildings, and fire on the move
  let fireHarm = localStorage.vorxFire !== '0', alarmT = -1e9;
  const blaze = createBlaze({
    burning: () => burning, rainOn, loaded: (b) => !!chunkAt(b.x, b.z), painted: (b) => paintBuilding(b), chunksNear: (x, z) => chunksNear(x, z),
    rainAt: (x, z) => { const w = weather.at(x, z); return isSnow(w, x, landH(x, z), z) ? w.rain * 0.5 : w.rain; },
    caught: (b) => {
      if (F[TIME] - alarmT < 40) return;
      const dx = b.x - F[CX], dz = b.z - F[CZ], d = hypot(dx, dz);
      player.showLoot(`🔥 Fire! Your ${PIECE_MAP[b.type].name} is burning${d > 12 ? `, ${round(d)} m ${COMPASS[round(((atan2(dx, -dz) * 180 / PI) + 360) % 360 / 45) % 8]}` : ''}`, 3.2);
      alarmT = F[TIME]; scheduleSave();
    },
    fell: (b) => {
      if (machOpen === b) toggleMach(null);
      rebuildBuildingBuffers(); scheduleSave();
      steam(b.x, b.y + 0.8, b.z, 5);
      if (hypot(b.x - F[CX], b.z - F[CZ]) < 60) { playSfx('collapse', 2, [b.x, b.y + 1, b.z]); player.setStatus(`🔥 ${PIECE_MAP[b.type].name} burnt down`, 2.2); }
    },
  });
  const puffs = []; let knockAt = -1, pounded = -1;
  const steam = (x, y, z, life = 2.5) => { if (puffs.length > 11) puffs.shift(); puffs.push({ x, y, z, life, t: life }); };
  // enemies break what stands between them and you, if they are let
  let siegeHarm = localStorage.vorxSiege !== '0', goalsOn = localStorage.vorxGoals !== '0';
  function batterBuilding(b, amount, type, who) {
    if (!siegeHarm || !buildings.includes(b) || !batter(b, amount, type)) return;
    const name = `${matOf(b).name} ${PIECE_MAP[b.type].name}`;
    steam(b.x, b.y + 1, b.z, 0.8);
    if (b.hp > 0) { player.setStatus(`🔨 ${who} is breaking your ${name} (${ceil(b.hp)}/${matOf(b).hp})`, 1.2); return; }
    buildings.splice(buildings.indexOf(b), 1);
    if (raiders && raids.plan) raids.plan.broken++;
    if (machOpen === b) toggleMach(null);
    rebuildBuildingBuffers(); scheduleSave(); steam(b.x, b.y + 0.8, b.z, 3); playSfx('collapse', 2, [b.x, b.y + 1, b.z]);
    player.showLoot(`💥 ${who} broke down your ${name}`, 3);
  }
  // ---------------------------------------------------------------- night raids (game/raids.js)
  const startRaids = (saved) => createRaids(saved, { landH: footing, cardinalAt });
  let pets = createPets(); // trained animals (game/pets.js)
  let mount = null; const offMount = () => { if (!mount) return; if (mount.b) { ({ bike: parkBike, hover: parkHover, strider: parkStrider, carpet: parkCarpet })[mount.kind](mount, mount.kind === 'carpet' ? flyWay.under : landH); RIDDEN.b = null; updateBuildingGroupInPlace(mount.b.type); } else getDown(mount); mount = null; }; // what you are riding: a horse (game/horse.js), or, with b, what was built: a motorbike, a hovercar, a strider or a carpet (game/motorbike.js, hovercar.js, strider.js, carpet.js)
  const petHurt = (p, n) => { if (pets.hurt(p, n)) { player.showLoot(`🐾 ${p.name} is down! It will be up again at dawn`, 3.5); scheduleSave(); } };
  let raids = startRaids(), raiders = null, lastDay = null, news = null; // raiders: those in the field, when it is fought in earnest
  const baseWay = (p) => (hypot(p.x - F[CX], p.z - F[CZ]) < 60 ? 'here' : `to the ${wayTo(p.x - F[CX], p.z - F[CZ])}`);
  const tell = (text) => { news = text; }; // once what is being said has been. A function is asked then, from where you are by that time
  function duskFalls(sure = false) {
    const p = siegeHarm ? raids.dusk(buildings, sure) : null;
    if (p) scheduleSave();
    return p;
  }
  function endRaid(text) {
    for (const m of raiders || []) m.dead = true;
    raiders = null; raids.over(); scheduleSave(); if (text) tell(text);
  }
  function reckonRaid() { // without the player: what is left of them against the defences
    const p = raids.plan; if (!p) return;
    const force = raiders ? raiders.filter((m) => !m.dead).map((m) => ({ id: m.mobId, stars: m.stars, hp: m.hp })) : p.force;
    const guards = pets.guards(p.x, p.z, p.r), r = reckon(p, force, buildings, nightPower(buildings, lastGrid.output), Math.random, pets.strength(guards), footing, natural);
    if (r.came) for (const g of guards) g.hp = max(1, round(g.hp * 0.6));
    if (r.lost.length) { for (const b of r.lost) buildings.splice(buildings.indexOf(b), 1); rebuildBuildingBuffers(); }
    endRaid(force.length ? () => report(r, baseWay(p)) : null);
  }
  // ---- the endings (endings.js). scene: the one that is playing, or null. The world stands still: frame() does nothing else while there is one
  let scene = null;
  const endEl = $('ending'), endSky = $('end-sky'), endAsk = $('end-ask'), endSay = $('end-say'), space = createSpace(endSky), PROP_MAX = 128, propData = new Float32Array(PROP_MAX * 12), propBuf = device.createBuffer({ size: propData.byteLength, usage: BU.VERTEX | BU.COPY_DST });
  // path: 'tech', 'magic', or null for no more than the question of where a new world goes
  function startScene(path) {
    if (scene || dead || menu) return;
    const S = SCENES[path], b = S && buildings.filter((q) => q.type === S.piece).sort((p, q) => hypot(p.x - F[CX], p.z - F[CZ]) - hypot(q.x - F[CX], q.z - F[CZ]))[0], near = b && hypot(b.x - F[CX], b.z - F[CZ]) < 60;
    if (S && !near) { toggleMach({ id: 'victory', type: 'victory', path }); return; } // it was taken down since, or it stands elsewhere
    const saved = doSave(); if (machOpen) toggleMach(null, false); setGlass(null); release();
    scene = { path, S, b, t: 0, saved, runs: [], lights: [], heard: 0, said: null, was: F.slice(), day: dayTime, sky: weather, snuffed: new Set(), lamps: [], asked: false };
    body.className = 'g scene'; endEl.hidden = false; endAsk.hidden = endSky.hidden = true; $('end-skip').hidden = !S; $('end-white').style.opacity = 0; $('end-dark').style.opacity = 1; endSay.className = ''; stopMusic(); holdSounds({});
    if (!S) { newWorld(); return; }
    if (path === 'tech') space.ready();
    // room: nothing built, no rock and no trunk
    const ways = path === 'magic' ? [[sin(b.rot), cos(b.rot)], [-sin(b.rot), -cos(b.rot)]] : Array.from({ length: 16 }, (_, i) => [sin(i / 16 * TAU), cos(i / 16 * TAU)]), rest = buildings.filter((q) => q !== b);
    const room = (x, y, z) => { const X = b.x + x, Y = b.y + y, Z = b.z + z, c = chunkAt(X, Z); return Y > landH(X, Z) + 0.3 && buildingsD(rest, X, Y, Z) < -0.3 && (!c || propDChunk(c, X, Y, Z) < -0.2) && wallD(X, Y, Z) < -0.3; };
    scene.way = bestWay(ways, path === 'magic' ? [[9, 1.7, 1.9], [5.6, 1.15, -1.7], [-14, 8, 0], [-30, 17, 1]] : [[9.5, 1, 3.4], [15, 2.5, -4], [15, 9, -4]], room);
    if (path === 'tech') scene.fly = ways.map(([x, z]) => [[x, z], [20, 35, 50, 65, 80, 95, 110].filter((d) => landH(b.x - x * d, b.z - z * d) > 0.5).length]).sort((p, q) => q[1] - p[1])[0][0]; // over land, if there is any
    scene.lamps = buildings.filter((q) => (BURNERS[q.type] || q.type === 'lantern') && !q.out && hypot(q.x - b.x, q.z - b.z) < 60).sort((p, q) => hypot(q.x - b.x, q.z - b.z) - hypot(p.x - b.x, p.z - b.z)); // the furthest goes out first
    const [g, i] = drawnAt.get(b) || []; if (g?.buf) Q.writeBuffer(g.buf, i * 48 + 12, new Float32Array([0])); // its place is taken by pieces that can come apart
    dayTime = 0.03; weather = createWeather(WORLD_SEED); weather.force('clear'); weather.step(6, b.x, b.z); clouds.redraw(); vmDraw.length = 0; torchAt.on = false; viewT = TANH; eyes.at = -1;
  }
  const outThere = ([u, y, v]) => { const { b, way: [x, z] } = scene; return [b.x + x * u + z * v, b.y + y, b.z + z * u - x * v]; };
  function frameScene(dt) {
    const s = scene, { S, path } = s; if (!S || s.asked) return;
    const t = s.t += dt; if (t >= S.secs) { askEnding(); return; }
    const line = S.says.find(([at, secs]) => t >= at && t < at + secs) || null; if (line !== s.said) { s.said = line; endSay.className = line ? 'show' : ''; if (line) { endSay.firstChild.textContent = line[2]; endSay.lastChild.textContent = `“${line[3]}”`; } }
    for (; s.heard < S.hears.length && S.hears[s.heard][0] <= t; s.heard++) { const [, kind, loud, at] = S.hears[s.heard]; playSfx(kind, loud, at ? outThere(at) : null); }
    if (S.space && t >= S.space) { // home again, so that the land there is ready
      if (endSky.hidden) { endSky.hidden = false; for (const k of [CX, CY, CZ]) F[k] = s.was[k]; Object.assign(weatherSound, { void: true, rain: 0, wind: 0, fire: 0 }); } weatherSound.void = true; space.paint(t);
      $('end-dark').style.opacity = max(1 - sstep(S.space, S.space + 1.2, t), sstep(57.4, 58.8, t)); return;
    }
    if (s.fly && t >= 20) s.way = s.fly;
    const q = s.at = sceneAt(path, t), eye = outThere(q.eye), to = outThere(q.look); eye[1] = max(eye[1], landH(eye[0], eye[2]) + 0.55, 0.6); if (q.shake) for (let k = 0; k < 3; k++) eye[k] += q.shake * (Math.random() - 0.5);
    const dx = to[0] - eye[0], dy = to[1] - eye[1], dz = to[2] - eye[2]; [F[CX], F[CY], F[CZ]] = eye; F[YAW] = Math.atan2(dx, -dz); F[PIT] = clamp(Math.atan2(dy, hypot(dx, dz)), -1.55, 1.55); F[VX] = F[VY] = F[VZ] = 0;
    s.lamps.forEach((l, i) => { if (q.out > (i + 0.5) / s.lamps.length) s.snuffed.add(l); });
    // what stands about
    const list = {}, side = 2.9, yaw = Math.atan2(s.way[0], s.way[1]), Y = qAxis(0, 1, 0, yaw), O = qAxis(0, 1, 0, s.b.rot); s.lights.length = 0;
    const put = (kind, at, turn = Y, scale = 1) => (list[kind] ||= []).push([...outThere(at), scale, ...turn, PROPS[kind][1], PROPS[kind][2], 1, 0]);
    if (path === 'tech') {
      const R = qMul(Y, qAxis(1, 0, 0, -q.lean)), turn = q.up || q.lean > 1 ? R : O, foot = qRot(R, 0, 0.62, 0), W = outThere(q.ship); put('pad', [0, 0, 0], O); put('rocket', q.ship, q.lean > 1 ? qMul(R, O) : qMul(R, qMul(qAxis(0, 1, 0, -yaw), O)));
      if (q.burn > 0) { const f = q.burn * (0.92 + 0.08 * sin(t * 47) * sin(t * 31)); put('plume', q.ship, turn, f); const p = list.plume[0]; for (let k = 0; k < 3; k++) p[k] += foot[k]; s.lights.push([W[0], W[1] - 2, W[2], q.lean > 1 ? 105 : 70, q.lean > 1 ? [34 * f, 16 * f, 5 * f, 0.003] : [9 * f, 4.2 * f, 1.3 * f, 0.012], 1]); }
      if (t < 20 && (s.puff = (s.puff || 0) - dt) < 0) { s.puff = t < 8 ? 0.55 : 0.16; const a = Math.random() * TAU, r = t < 8 ? 1.4 : 2.2 + 2.5 * Math.random(); steam(s.b.x + r * cos(a), s.b.y + 0.3, s.b.z + r * sin(a), t < 8 ? 1.8 : 3); }
    } else {
      put('frame', [0, 0, 0], O); put(q.lamp > 0.5 ? 'lamp_lit' : 'lamp', [0.7, landH(...((p) => [p[0], p[2]])(outThere([0.7, 0, side]))) - s.b.y + 0.25, side], Y, 0.8);
      if (q.lamp) s.lights.push([...outThere([0.9, 1.7, side - 0.1]), 16, [1.5, 2.3, 2.7, 0.12], q.lamp * flicker(t, 3)]);
      if (q.open > 0) { put('ring', [0, ARCH, 0], Y, q.open); s.lights.push([...outThere([-1.2, 2.2, 0]), 26, [2.4, 3.4, 4, 0.06], q.open]); }
      for (let k = 0; k < q.treads; k++) put('tread', treadAt(k), Y, min(1, q.treads - k));
      if (q.there) put('watcher', [0.05, 0.57, -0.72], Y);
      if (q.heng) { const W = outThere(q.heng), d = hypot(W[0] - eye[0], W[1] - eye[1], W[2] - eye[2]); put('lantern', q.heng, Y, max(1.9, d * 0.095) * (1 - 0.65 * q.turn * (t < 50.5 ? sin((t - 47) * 0.9) : 0))); s.lights.push([...W, 30, [5, 2.6, 0.9, 0.05], 1]); }
      if (q.rabbit) { const at = q.rabbit.at.slice(), W = outThere(at); if (at[1] < 0.55) at[1] += landH(W[0], W[2]) - s.b.y; put('rabbit', at, qMul(qAxis(0, 1, 0, yaw + PI + (t < 60.6 ? 0.24 : 0)), qAxis(1, 0, 0, q.rabbit.tip)), 1.15); }
    }
    s.runs = []; let n = 0; for (const k in list) { const l = list[k].slice(0, PROP_MAX - n); l.forEach((d, i) => propData.set(d, (n + i) * 12)); if (l.length) s.runs.push([k, n, l.length]); n += l.length; } Q.writeBuffer(propBuf, 0, propData, 0, n * 12);
    $('end-dark').style.opacity = q.dark; $('end-white').style.opacity = q.white || 0; render();
  }
  function sceneFires() { // called once the fires of the place are reckoned
    for (const l of scene.lights) fires.light(...l);
    const q = scene.at; if (scene.path === 'tech' && q?.burn > 0) { const p = outThere([0, 0.45, 0]), k = q.burn * (1 - sstep(14, 60, q.up)); if (k > 0.02) for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; fires.add(p[0] + 1.1 * cos(a), p[1], p[2] + 1.1 * sin(a), 0.7 * k, 2.2 * k, { seed: i * 1.7, on: k, smoke: k, sound: 3 }); } }
  }
  function skipScene() { if (scene?.S && !scene.asked) askEnding(); }
  const askWith = (html) => { scene.asked = true; scene.runs = []; $('end-dark').style.opacity = 1; $('end-skip').hidden = true; endSay.className = ''; endAsk.innerHTML = html; endAsk.hidden = false; };
  function askEnding() { const a = scene.S.ask; askWith(`<b>${a.who}</b><p>“${a.line}”</p><div><button type="button" data-end="on">${a.on}<small>${a.onto}</small></button><button type="button" data-end="off">${a.off}<small>${a.back}</small></button></div>`); }
  async function newWorld() { // an empty place if there is one. If not they say which world is to go, twice
    let all; try { all = await listWorlds(); } catch { all = null; } if (!scene) return; const n = all ? all.findIndex((w, i) => !w && i !== SLOT) : -1, sorry = () => scene && askWith('<p>The world could not be saved, so nothing has been changed.</p><div><button type="button" data-end="off">Go Back</button></div>');
    if (!all || !(await scene.saved)) { sorry(); return; } if (n >= 0) { if (!(await goToWorld(n, true))) sorry(); return; }
    askWith(`<p>All three worlds are in use.</p><p class="small">A new one has to take the place of one of them. Which may go?</p><div>${all.map((w, i) => `<button type="button" data-end="${i}"><span>World ${i + 1}</span><small>${i === SLOT ? 'Playing now' : `Played ${new Date(w.savedAt).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}`} · ${w?.buildings || 0} built</small></button>`).join('')}</div><div><button type="button" data-end="off">Keep Them All</button></div>`);
  }
  function endScene() { // back where they stood, at the hour it was
    const s = scene, now = [F[TIME], F[LAST], F[HUDT]]; scene = null; F.set(s.was); [F[TIME], F[LAST], F[HUDT]] = now; dayTime = s.day; weather = s.sky; weatherSound.void = false; fires.snuffed = null; clouds.redraw(); eyes.at = -1; lkx = lky = l2x = l2y = mdx = mdy = 0; placesAt = [1e9, 0]; windowAt(F[CX], F[CZ]);
    if (s.b) rebuildBuildingBuffers(); endEl.hidden = true; endSky.hidden = true; body.className = 'g'; release(); hudUI.sync();
    if (s.path) toggleMach({ id: 'victory', type: 'victory', path: s.path }); else { suppressMenuUntil = performance.now() + 400; if (!mob) capture(); }
  }
  $('end-skip').onclick = () => skipScene();
  endAsk.onclick = (e) => {
    const b = e.target.closest('[data-end]'), what = b?.dataset.end; if (!b || !scene) return;
    if (what === 'off') { if (!leaving) endScene(); } else if (what === 'on') newWorld();
    else if (b.dataset.sure) { goToWorld(+what, true).then((ok) => { if (!ok && !dead && scene) askWith('<p>The world could not be saved, so nothing has been changed.</p><div><button type="button" data-end="off">Go Back</button></div>'); }); }
    else { for (const o of endAsk.querySelectorAll('[data-sure]')) { delete o.dataset.sure; o.firstChild.textContent = `World ${+o.dataset.end + 1}`; } b.dataset.sure = 1; b.firstChild.textContent = `⚠️ Again to erase World ${+what + 1}`; }
  };
  // ---- the Obsidian Scrying Mirror (mirror.js)
  const mirrorEl = $('mirror'), mirrorTag = $('mirror-tag');
  const mirrorPlaces = (b) => placesFor([{ id: 'home', kind: 'home', name: 'The Starting Islands', x: SPAWN_XZ[0], z: SPAWN_XZ[1] }, ...player.state.beds.map(([x, y, z]) => ({ id: `bed:${round(x)},${round(z)}`, kind: 'bed', name: 'Where you slept', x, y, z })),
    ...player.state.places.map(placeById).filter(Boolean).map((p) => ({ id: p.id, kind: p.type, name: p.name, x: p.x, z: p.z })), ...player.state.discoveredForges.map((f) => ({ id: `forge:${f.siteId}`, kind: 'forge', name: f.name, x: f.x, z: f.z }))], b.x, b.z).map((p) => ({ ...p, way: wayTo(p.x - b.x, p.z - b.z) }));
  function openMirror(b, id) {
    const p = mirrorPlaces(b).find((q) => q.id === id); if (!p || away) return;
    if (player.state.mana < MIRROR.cost) { player.setStatus(`The mirror wants ${MIRROR.cost} Mana`, 2); return; }
    player.state.mana -= MIRROR.cost; setGlass(null); release(); const v = viewOf(landH, p);
    away = { x: v.x, y: v.y, z: v.z, name: p.name, look: [v.yaw, v.pitch], face: [F[YAW], F[PIT]], hp: player.state.health, sky: {}, shown: false }; mirrorTag.textContent = `The black glass stirs… ${p.name}`; playSfx('mana');
  }
  function closeMirror(why) {
    const a = away; away = null; mirrorEl.hidden = true; if (a.shown) { [F[YAW], F[PIT]] = a.face; lkx = lky = l2x = l2y = 0; placesAt = [1e9, 0]; windowAt(F[CX], F[CZ]); }
    if (why) player.setStatus(why, 2.2);
  }
  function frameMirror(dt) {
    if (!away) return;
    if (dead || player.state.health < away.hp - 0.5) { closeMirror(dead ? '' : '🪞 A blow breaks the view!'); return; }
    if (kf || kb || kl || kr || kj || kd || menu || invOpen || machOpen) { closeMirror(''); return; }
    away.hp = player.state.health; mirrorEl.hidden = false; mirrorEl.classList.toggle('dim', !away.shown);
    if (!away.shown) { // until the land just about it is there
      const ci = floor(away.x / CHK), cj = floor(away.z / CHK); for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if (!chunks.has(ckey(ci + i, cj + j))) return;
      away.shown = true; [F[YAW], F[PIT]] = away.look; lkx = lky = l2x = l2y = 0; windowAt(away.x, away.z); mirrorTag.textContent = mob ? away.name : `${away.name} · E: look away`; return;
    }
    player.state.manaDelay = max(player.state.manaDelay, 0.5); player.state.mana = max(0, player.state.mana - MIRROR.drain * dt); if (player.state.mana <= 0) closeMirror('🪞 Your mana is spent, and the glass goes black');
  }
  // ---- the Dew Scrying Dish (dish.js). vision: what it shows now, { x, z, left, marks, todo }
  let vision = null;
  const startVision = (v) => (v ? { ...v, marks: [], todo: chunksAbout(v.x, v.z, DISH.life, CHK) } : null);
  function tonight() { // what it says of raids, and the raid itself
    const dark = dayTime >= DUSK || dayTime < DAWN, p = siegeHarm ? (dark ? raids.plan : raids.foresee(buildings)) : null; if (!p) return { omen: dark ? 'No more raiders come this night' : 'No raiders will come tonight' };
    const n = p.force.length; return { raid: p, omen: `🥁 ${n} raiders ${dark ? 'come' : 'will come'} from the ${wayTo(p.sx - p.x, p.sz - p.z)} at ${fmtClock(p.at)}${n > 2 ? `, led by a ${MOB_DEFS[p.force[0].id].name}` : ''}` }; // two come without a leader
  }
  function lookInDish(b) {
    if (!vision) {
      if (!player.hasIngredients(DISH.cost)) { player.setStatus('The dish wants 2 Spirit Dew', 2); return; }
      player.consumeIngredients(DISH.cost); vision = startVision({ x: b.x, z: b.z, left: DISH.lasts }); revealFogAt(b.x, b.z, DISH.land); playSfx('glint'); tonight(); hudUI.sync(); scheduleSave();
    }
    release(); mapHud.openNear();
  }
  const frameVision = (dt) => { if (vision && (vision.left -= dt) <= 0) { vision = null; player.setStatus('The water in the dish goes dark', 2.4); scheduleSave(); } };
  function frameRaids() {
    if (lastDay !== null && crossed(lastDay, dayTime, DAWN)) { pets.dawn(); horses.dawn(); }
    if (news && !(player.state.lootTimer > 0)) { player.showLoot(typeof news === 'function' ? news() : news, 7); news = null; }
    if (lastDay !== null && crossed(lastDay, dayTime, DUSK) && dayTime < 0.9) {
      const p = duskFalls(); if (p) { tell(`🥁 ${p.force.length} raiders are gathering near your base ${baseWay(p)}. They will come tonight${{ door: '. A door stands open!', gap: '. There is a gap in your walls!', bare: '. You have no walls there!' }[enclosure(p, buildings, footing, natural).how] || ''}`); playSfx('horn'); }
    }
    lastDay = dayTime;
    const p = raids.plan; if (!p) return;
    if (!siegeHarm) { endRaid(); return; }
    const d = hypot(p.x - F[CX], p.z - F[CZ]);
    if (raiders) {
      if (raiders.every((m) => m.dead)) endRaid('🛡️ The raid is beaten off!');
      else if (p.broken >= p.cap) endRaid('The raiders have had enough, and make off');
      else if (dayTime >= DAWN && dayTime < DUSK) endRaid('🌅 Day breaks, and the raiders melt away');
      else if (d > LEAVE_AT) reckonRaid();
    } else if (dayTime >= DAWN && dayTime < DUSK) endRaid(); // a night missed
    else if (raids.due(dayTime, DAWN)) {
      if (d > FIGHT_IN) { reckonRaid(); return; }
      const came = p.sure ? p.force : undaunted(p.force, p, buildings, Math.random); if (!came.length) { endRaid('🔥 Your fires have turned the raiders back'); return; }
      raiders = [];
      for (const [i, f] of came.entries()) {
        const a = i * 2.4, m = spawnDynMob(f.id, p.sx + cos(a) * (1 + i * 0.6), p.sz + sin(a) * (1 + i * 0.6), p.ring, null, f.stars);
        if (m) { m.raid = p; raiders.push(m); }
      }
      if (!raiders.length) { raiders = null; reckonRaid(); return; }
      tell(`⚔️ Raiders! ${raiders.length} of them, from the ${wayTo(p.sx - p.x, p.sz - p.z)}`); playSfx('horn');
    }
  }
  // the piece of building you are looking at
  function aimedPiece() {
    for (let t = 1.0; t <= 10.0; t += 0.2) for (let i = buildings.length - 1; i >= 0; i--) {
      if (buildings[i] !== sailingRaft && buildingPieceD(buildings[i], F[CX] + F[FX] * t, F[CY] + F[FY] * t, F[CZ] + F[FZ] * t) > -0.15) return buildings[i];
    }
    return null;
  }
  const priceOf = (cost) => Object.entries(cost).map(([id, n]) => `${n} ${ITEMS[id].name}`).join(', ');
  function repairAimed() { // true if there was something to mend
    const b = aimedPiece(), cost = b && repairCost(b); if (!cost) return false;
    if (!player.consumeIngredients(cost)) { player.setStatus(`Repairs need ${priceOf(cost)}`, 1.6); return true; }
    b.hp = matOf(b).hp; triggerVmSwing(player.getSelectedDef(), true); playSfx(setSound(matOf(b).id));
    player.gainSkillXp('construction', 4); player.setStatus(`🔨 ${matOf(b).name} ${PIECE_MAP[b.type].name} repaired`, 1.6); scheduleSave();
    return true;
  }
  // the bucket: filled at the water's edge, four throws to a fill
  // the water you are looking at within reach: 'fresh', 'salt' or null
  function aimWater() {
    const here = waterAt(F[CX], F[CZ]); if (here && F[CY] - EYE < here.level - 0.25) return 'fresh';
    for (let t = 0.4; t < 4.2; t += 0.2) {
      const x = F[CX] + F[FX] * t, y = F[CY] + F[FY] * t, z = F[CZ] + F[FZ] * t, f = waterAt(x, z);
      if (f && y < f.level + 0.05) return y > f.level - 1 ? 'fresh' : null;
      const h = landH(x, z); if (y < 0.1 && h < 0) return 'salt';
      if (y < h) return null;
    }
    return null;
  }
  // how hot it is, 0..1: the south by day, less under cloud
  const heatAt = (x, z) => cardinalAt(x, z).wS * clamp(sin((dayTime - 0.25) * TAU) * 1.4, 0, 1) * skyYield(weather.here);
  function useBucket(def) {
    const st = player.state;
    let wet = F[CY] < 0;
    for (let t = 0.5; t < 4.5 && !wet; t += 0.25) { const x = F[CX] + F[FX] * t, z = F[CZ] + F[FZ] * t; const f = waterAt(x, z), y = F[CY] + F[FY] * t; if (f && y < f.level + 0.1) { wet = true; break; } if (y < 0.1) { wet = landH(x, z) < 0; break; } }
    if (st.actionCooldown > 0) return;
    if (wet && st.water < 4) { st.water = 4; st.actionCooldown = 0.6; triggerVmSwing(def); playSfx('splash'); player.setStatus('🪣 Bucket filled', 1.2); scheduleSave(); return; }
    if (!st.water) { st.actionCooldown = 0.4; player.setStatus('🪣 Empty. Look at the sea or fresh water and click to fill it', 2); return; }
    if (!player.consumeSwing(def.staCost, def.atkSpeed)) return;
    st.water--; triggerVmSwing(def, true); playSfx('splash');
    player.setStatus(`🪣 ${st.water} of 4 left`, 1.2);
    for (let i = 0; i < 7; i++) {
      const r = () => (Math.random() - 0.5) * 2, v = 9.5 + Math.random() * 3;
      bolts.push({ x: F[CX] + F[FX] * 0.8, y: F[CY] + F[FY] * 0.8 - 0.25, z: F[CZ] + F[FZ] * 0.8, vx: F[FX] * v + r(), vy: F[FY] * v + 2 + r() * 0.8, vz: F[FZ] * v + r(), grav: 11, life: 1.6, dmg: 0, water: true, sz: 0.09 + Math.random() * 0.17, mat: 23 });
    }
    scheduleSave();
  }
  function moveWater(b, dt) { // true once it has landed
    b.vy -= b.grav * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.life -= dt;
    const onTree = burning.live.some((t) => !t.out && hypot(t.nd.x - b.x, t.nd.z - b.z) < 0.9 * t.s && b.y < t.nd.y + 6 * t.s);
    if (b.life > 0 && b.y > 0 && !onTree && rockD(b.x, b.y, b.z) <= 0 && buildingsD(buildings, b.x, b.y, b.z) <= 0) return false;
    if (blaze.douse(buildings, b.x, b.y, b.z)) { steam(b.x, b.y, b.z); if (Math.random() < 0.4) playSfx('douse', 1, [b.x, b.y, b.z]); }
    for (const c of buildings) if (c.type === 'campfire' && !c.out && hypot(c.x - b.x, c.y - b.y, c.z - b.z) < 1) { c.soak = (c.soak || 0) + 0.3; }
    return true;
  }
  // fire hurts: you in any flame, animals and raiders in one that is out of control
  let burnT = 0, mendT = 0;
  function tickBurns(dt) {
    if ((burnT += dt) < 0.5) return;
    const step = burnT; burnT = 0;
    const me = F[CY] > 0 ? fires.heat(F[CX], F[CY] - 1.5, F[CZ]) : 0;
    if (me > 0.2) { player.takeDamage(11 * me * step, '🔥 You are burning! Get out of the fire', 'fire'); playSfx('hurt'); }
    if (!burning.live.length && !blaze.alight.length) return;
    for (const c of new Set([...burning.live.map((b) => b.chunk), ...blaze.alight.map((b) => chunkAt(b.x, b.z)).filter(Boolean)])) for (const f of c.fauna || []) {
      if (f.dead) continue;
      const p = faunaPos(f, F[TIME]), k = fires.heat(p[0], p[1] - 0.3, p[2], 0.3, true);
      if (k > 0.2 && (f.hp -= 14 * k * step * dmgMult(f.kind, 'fire')) <= 0) { f.hp = 0; removeNodeFromChunk(c, f); scheduleSave(); }
    }
    for (const m of dynMobs) if (!m.dead) {
      const k = fires.heat(m.x, m.y, m.z, 0.4, true);
      if (k > 0.2 && (m.hp -= 14 * k * step * dmgMult(m.kind, 'fire')) <= 0) { m.hp = m.part ? 1 : 0; m.dead = !m.part; } // fire leaves nothing behind, so it never finishes one that carries a part
    }
  }
  const torchAt = { on: false, x: 0, y: 0, z: 0, s: 1, lx: 0, lz: 0 };
  const growTrees = (dt) => { orchard.tick(dt, () => chunks.values()); planting.tick(dt); flotsam.tick(dt); loot.tick(dt); wrenWaits(dt); };
  function frameFires(dt) {
    const yw = F[YAW], cp = cos(F[PIT]), right = [cos(yw), sin(yw)];
    fires.snuffed = scene?.snuffed || null; fires.update(dt, F[TIME], [F[CX], F[CY], F[CZ]], buildings, [UB[76], UB[77]], lightOrbs, UB[63] * UB[99]); cityFires(UB[63]); outFires(UB[63]); groundStirs();
    for (const c of cavesNear(F[CX], F[CZ], 75)) for (const [from, to, reach, k] of [[0, 3, 10, 1.1], [3, 7, 11, 0.8]]) { // sea caves are lit by their crystals, those on the ledge and those in the pool, till you mine them
      const left = c.gems.slice(from, to).filter((g, i) => !isHarvested(`${c.id}:${from + i}`)); if (!left.length) continue;
      const mid = (v) => left.reduce((t, g) => t + g[v], 0) / left.length; fires.light(mid('x'), mid('y') + 1.2, mid('z'), reach, CAVE_GLOW, k * (left.length / (to - from)));
    }
    if (torchAt.on && UB[59]) { // the flame trails behind a torch that is carried along
      const k = 1 - exp(-dt * 7), open = weatherSound.roof ? 0.1 : 0.5;
      torchAt.lx += (clamp(UB[76] * open - F[VX] * 0.13, -1.1, 1.1) - torchAt.lx) * k;
      torchAt.lz += (clamp(UB[77] * open - F[VZ] * 0.13, -1.1, 1.1) - torchAt.lz) * k;
      fires.add(torchAt.x, torchAt.y, torchAt.z, 0.036, 0.21, { seed: 4.2, lx: torchAt.lx, lz: torchAt.lz, open: 0.3, sound: 0.12, held: true });
    }
    if (!scene) wrenFires(); if (scene) sceneFires(); else burning.update(dt); felling.update(dt);
    for (const b of combatAI.bodies) { const k = wreckFire(b), s = b.m.scale; if (b.at && k > 0.02) fires.add(b.at.x, b.at.y + 0.35 * s, b.at.z, 0.22 * s, 0.7 * s, { on: k * 0.8, seed: b.m.cseed * 97 % 10, smoke: 0.8 * k, sound: 0.3 * k, wild: true, top: 40 }); } // a machine burns out
    if ((orchardT += dt) > 1) { growTrees(orchardT); orchardT = 0; }
    burning.emit(fires, F[TIME], [UB[76], UB[77]], UB[63] * UB[99]);
    blaze.emit(fires, F[TIME], [UB[76], UB[77]], UB[63] * UB[99], [F[CX], F[CY], F[CZ]]);
    for (const R of roadsNear(F[CX], F[CZ], 150)) for (const p of roadParts(R)) if (p.kind === 'burner' && SUN[1] > 0.15) { // while the sun is up its glass goes on drawing the line, to and fro
      const k = 7 + 7 * sin(F[TIME] * 0.09), o = qRot(p.q, 0.35 * sin(k * 0.55), 0.06, 1.9 + k * 0.42); fires.add(p.x + o[0], p.y + o[1], p.z + o[2], 0.1, 0.16, { on: 1, seed: 3.3, smoke: 0.35, top: 60 });
    } else if (p.kind === 'heldlamp') { // it goes out before whoever comes near, and is lit again when they have gone
      const d = hypot(p.x - F[CX], p.z - F[CZ]), on = p.lit === undefined ? d > 13 : p.lit ? d > 13 : d > 21; if (p.lit && !on) playSfx('douse', 0.8, [p.x, p.y + 1.7, p.z]); p.lit = on; if (on) fires.light(p.x, p.y + 1.9, p.z, 22, [1.7, 1.75, 2.3, 0.05], 1.6 * (1 - 0.7 * UB[63]));
    } else if (p.kind === 'table') { // laid for two. One of the two is still warm; and at night, if nobody is near enough to see, the bowl is pounded
      const d = hypot(p.x - F[CX], p.z - F[CZ]), beat = floor(F[TIME] / 1.15); if (d > 90 || beat === pounded) continue; pounded = beat; const o = qRot(p.q, 0, 0.6, 0.72), b = qRot(p.q, 1.9, 0.5, 0.9);
      if (beat % 2 === 0 && d < 60) steam(p.x + o[0], p.y + o[1], p.z + o[2], 1.3); if (UB[67] > 0.5 && d > 9 && beat % 9 < 6) playSfx('clunk', 0.7, [p.x + b[0], p.y + b[1], p.z + b[2]]);
    } else if ((p.kind === 'podlamp' || p.kind === 'sickpod' || p.kind === 'moongate') && UB[67] > 0.2 && hypot(p.x - F[CX], p.z - F[CZ]) < 55) {
      const o = p.kind === 'moongate' ? [0, 4.2, 0] : qRot(p.q, 0.68, 2.6, 0); fires.light(p.x + o[0], p.y + o[1], p.z + o[2], p.kind === 'moongate' ? 20 : 11, p.kind === 'sickpod' ? [1.6, 0.35, 1.3, 0.04] : [1.1, 2, 0.95, 0.04], 1.1 * UB[67]);
    } else if (p.kind === 'vent') { // the burst main by the Marshal: three knocks and a pause
      const d = hypot(p.x - F[CX], p.z - F[CZ]), at = F[TIME] % 4.6, k = at < 1.8 ? floor(at / 0.6) : -1; if (d > 140 || k === knockAt) continue; knockAt = k; if (k < 0) continue;
      const o = qRot(p.q, 0, 1.7, 0.9), to = qRot(p.q, 0, 2.6, 2.4); steam(p.x + o[0], p.y + o[1], p.z + o[2], 1.6); steam(p.x + to[0], p.y + to[1], p.z + to[2], 2.4); playSfx('hiss', 0.7, [p.x, p.y + 1.6, p.z]);
    }
    for (let i = puffs.length - 1; i >= 0; i--) {
      const p = puffs[i];
      if ((p.t -= dt) <= 0) puffs.splice(i, 1); else fires.add(p.x, p.y, p.z, 0.3, 0.3, { on: 0, seed: p.x % 10, smoke: 0.9 * p.t / p.life, top: 60 });
    }
    frameLoot(); // its lights too
    fires.pack([sin(yw) * cp, sin(F[PIT]), -cos(yw) * cp], right);
    weatherSound.fire = fires.roar; weatherSound.firePan = fires.pan;
    UB[129] = fires.nLights; UB.set(fires.lights, 132);
    if (fires.n) Q.writeBuffer(fireBuf, 0, fires.data, 0, fires.n * FIRE_FLOATS);
  }
  // birds that come down to feed. A spot is clear if nothing stands there
  const flocks = createFlocks({ landH, clear: (x, y, z) => !!chunkAt(x, z) && !isWet(x, z, 0.3) && standClear(x, y + 0.45, z) && !onPlace(x, z, 1) });
  const flockBuf = device.createBuffer({ size: flocks.data.byteLength, usage: BU.VERTEX | BU.COPY_DST });
  // foxes, rats, frogs and owls (critters.js), and what they know of the country
  const TIP = [11.9, 10.6, 8.7]; // how high the top of each pine is, at scale 1
  const critters = createCritters({
    say: (kind, loud, at) => playSfx(kind, loud, at), ready: (x, z) => !!chunkAt(x, z),
    ground(x, z, q) {
      if (q.fall) return groundUnder(x, z);
      if (!chunkAt(x, z)) return null;
      if (q.base !== null && q.base !== undefined) return wallD(x, q.base + 0.22, z) < -0.1 && wallD(x, q.base - 0.2, z) > 0 ? q.base : null; // on a storey of a capital
      if (hereCity && cityAt(x, z)) return null;
      if (q.rough) { for (let y = (q.y ?? 0) + 0.45, end = y - 1.3; y > end; y -= 0.05) if (groundD(x, y, z) > 0) return y > 0.12 && groundD(x, y + 0.35, z) < 0 ? y + 0.03 : null; return null; } // in a cave
      if (q.w?.climb) { // up onto a floor, and in by an open door
        if (isWet(x, z, 0.1) || inOutcrop(x, z, 0.4)) return null; let y = landH(x, z); const c = chunkAt(x, z);
        for (const b of buildings) if ((b.type === 'foundation' || b.type === 'floor') && b.y > y && b.y < q.y + q.w.climb && abs(b.x - x) < 3 && abs(b.z - z) < 3 && buildingPieceD(b, x, b.y - 0.1, z) > 0) y = b.y;
        return y < 0.4 || propDChunk(c, x, y + 0.45, z) > -0.1 || buildingsD(buildings, x, y + 0.45, z) > -0.15 || mazeStruck(q.x, q.y + 0.3, q.z, x, y + 0.3, z) !== null ? null : y;
      }
      const y = q.frog ? (standClear(x, landH(x, z) + 0.4, z) ? landH(x, z) : null) : preyGround(x, z);
      return y === null || y < 0.4 || (q.x !== undefined && mazeStruck(q.x, q.y + 0.3, q.z, x, y + 0.3, z) !== null) ? null : y;
    },
    shore(x, z) { const w = waterAt(x, z, 2); return w && { level: w.level, o: w.o, still: hypot(w.vx, w.vz) < 0.4 }; },
    perches(x, z, r) { const l = []; for (const c of chunksNear(x, z)) for (const n of c.nodes || []) if (n.bufKind === 'pines' && !n.dead && n.h > 5 && hypot(n.x - x, n.z - z) < r) l.push([n.x, n.y + TIP[n.variant] * n.h / 7.5, n.z]); return l; },
    haunts(x, z, r) {
      const l = [];
      if (hereCity && cityAt(x, z)) { // about you, on the storey you are on
        const i = floor(x / 26), j = floor(z / 26); let y = null; for (let d = 0; d < 4 && y === null; d += 0.04) if (wallD(x, F[CY] - EYE + 0.2 - d, z) > 0) y = F[CY] - EYE + 0.22 - d; if (y === null) return l;
        for (let b = j - 1; b <= j + 1; b++) for (let a = i - 1; a <= i + 1; a++) l.push({ key: `c${a},${b},${round(y / 4)}`, x: (a + 0.5) * 26, z: (b + 0.5) * 26, base: y, r: 8, what: y < hereCity.y - 3 && (a + b) % 2 ? 'roach' : 'rat' }); return l;
      }
      for (const c of chunksNear(x, z)) for (const n of c.nodes || []) if (n.type === 'ruin' && hypot(n.x - x, n.z - z) < r) l.push({ key: n.id, x: n.x, z: n.z, r0: n.r * 0.8, r: n.r + 3.5, hole: [n.x, n.z, n.r * 0.75] });
      for (const s of getDungeonSites()) if (hypot(s.x - x, s.z - z) < r + s.gridN * s.cellSize) { const { cs, ox, oz, N } = mazeOf(s); for (let j = 0; j < N; j++) for (let i = (j % 2); i < N; i += 2) { const px = ox + (i + 0.5) * cs, pz = oz + (j + 0.5) * cs; if (hypot(px - x, pz - z) < r) l.push({ key: `${s.siteId}:${i},${j}`, x: px, z: pz, r: cs * 0.35, what: (i + j * 3) % 4 === 1 ? 'roach' : 'rat' }); }
        if (s.civ === 'west') l.push({ what: 'bat', key: s.siteId, x: s.x, y: landH(s.x, s.z) + 3, z: s.z, dir: [sin(s.x), cos(s.x)] }); }
      for (const c of cavesNear(x, z, r)) { l.push({ what: 'roach', key: c.id, x: c.box.x, z: c.box.z, y: c.box.y, r: 2.6, rough: true }); if (!c.dive) l.push({ what: 'bat', key: c.id, x: c.mouth[0], y: 1, z: c.mouth[1], dir: [-cos(c.yaw), -sin(c.yaw)] }); }
      return l;
    },
    quarry(x, z, r, only) {
      let best = null, far = r; for (const c of chunksNear(x, z)) for (const f of c.fauna || []) { if (f.kind !== 'rabbit' || f.dead || (only && f !== only) || unseen(f)) continue; const p = faunaPos(f, F[TIME]), d = hypot(p[0] - x, p[2] - z); if (d < far) { far = d; best = { f, x: p[0], z: p[2] }; } }
      return best;
    },
    height: landH,
    larders(x, z, r) { return larders(x, z, r); },
    take(l, q) {
      const st = ensureMachineState(l.b), id = buildings.includes(l.b) && pilfer(st.outBuf, ITEMS); if (!id) return null;
      if (!--st.outBuf[id]) delete st.outBuf[id]; scheduleSave(); if (!q.loot && hypot(l.x - F[CX], l.z - F[CZ]) < 40) player.setStatus('🦝 Something is at your crate!', 2.5); return id;
    },
    scare(f, q) { alarm(f, wake(f)); f.hunter = q; f.hunted = F[TIME] + 0.5; },
    caught(f) { const p = faunaPos(f, F[TIME]), at = [p[0], p[1], p[2]], c = chunkAt(f.ax, f.az); if (!c?.fauna?.includes(f)) return; playSfx(PAIN.rabbit, 0.9, at); f.hp = 0; f.taken = true; removeNodeFromChunk(c, f); }, // another will be there when you come back
  });
  // crates with food in them that no light and no trained animal watches over
  const guarded = (b) => buildings.some((o) => ['lantern', 'torch_post', 'campfire', 'hearth'].includes(o.type) && !o.out && hypot(o.x - b.x, o.y - b.y, o.z - b.z) < LIGHT) || pets.list.some((p) => !p.down && p.mode !== 'leave' && hypot(p.x - b.x, p.z - b.z) < WATCH);
  const larders = (x, z, r) => buildings.filter((b) => b.type === 'storage' && hypot(b.x - x, b.z - z) < r && b.state?.outBuf && pilfer(b.state.outBuf, ITEMS) && !guarded(b)).map((b) => ({ key: b.id ?? `${b.x},${b.z}`, x: b.x, y: b.y, z: b.z, b }));
  // while you sleep: what raccoons had out of the crates about you that can be walked up to
  function nightThieves() {
    const got = {}; if (!raccoonAt(F[CX], F[CZ])) return null;
    for (const l of larders(F[CX], F[CZ], 60).slice(0, 4)) {
      if (Math.random() > 0.5 || l.y - landH(l.x, l.z) > 2.2 || !enclosure({ x: l.x, z: l.z, r: 0, sx: l.x + 29, sz: l.z + 29 }, buildings, footing, natural).reached) continue;
      for (let k = 0, n = 1 + floor(Math.random() * 3); k < n; k++) { const id = pilfer(l.b.state.outBuf, ITEMS); if (!id) break; if (!--l.b.state.outBuf[id]) delete l.b.state.outBuf[id]; got[id] = (got[id] || 0) + 1; }
    }
    const said = Object.entries(got).map(([id, n]) => `${n} ${ITEMS[id].name}`).join(' and '); return said && `🦝 Raccoons had ${said} out of your crates in the night. Walls, a light or a tamed animal would keep them off`;
  }
  const critterBuf = device.createBuffer({ size: MAX_CRITTERS * 48, usage: BU.VERTEX | BU.COPY_DST });
  const groundUnder = (x, z) => { let y = landH(x, z); if (hereCity) for (let d = 0; d < 12; d += 0.2) if (wallD(x, y + 6 - d, z) > 0) return y + 6.2 - d; return y; };
  const critterSees = (x, y, z) => mazeStruck(F[CX], F[CY], F[CZ], x, y, z) === null && !(hereCity && cityStruck(hereCity, F[CX], F[CY], F[CZ], x, y + 0.15, z, gatesOf(hereCity)));
  function frameCritters(dt) {
    const { here } = weather, v = hypot(F[VX], F[VZ]);
    critters.update(min(dt, 0.1), [F[CX], F[CY], F[CZ]], { t: F[TIME], day: dayTime, fair: here.storm < 0.5, cold: here.cold, threat: !dev.fly && !dev.noclip, loud: v < 1 ? 0.6 : v < 5.5 ? 1 : 1.5, sees: critterSees, lit: torchAt.on });
    if (critters.pack()) Q.writeBuffer(critterBuf, 0, critters.data, 0, critters.count * 12);
  }
  // ---- horses (game/horse.js)
  const horseGround = (x, z) => { const y = cityAt(x, z, 3) ? null : preyGround(x, z); return y === null || y < 0.4 || propDChunk(chunkAt(x, z), x, y + 1, z) > -0.35 ? null : y; };
  const startHorses = (saved) => createHorses({ ground: horseGround, ready: (x, z) => !!chunkAt(x, z), height: landH, spec: biomeSpec, gone: isHarvested, saved, say: (kind, loud, at) => playSfx(kind, loud, at),
    stop: (h, nx, nz) => stopAt(buildings, h.x, h.y, h.z, ...mazeStep(h.x, h.z, nx, nz, 0.6), 0.6) });
  let horses = startHorses(null);
  const horseBuf = device.createBuffer({ size: MAX_HORSES * 48, usage: BU.VERTEX | BU.COPY_DST }), horseFoes = [];
  const treatHeld = () => { const d = player.getSelectedDef(); return d && TREATS.has(d.id) && player.hasIngredients({ [d.id]: 1 }) ? d : null; };
  function frameHorses(dt) {
    horseFoes.length = 0; for (const m of dynMobs) if (!m.dead && (m.aggro || m.raid)) horseFoes.push(m); for (const [, f] of nearPreds) if (hunting(f)) horseFoes.push(f.ai);
    horses.update(min(dt, 0.05), { x: F[CX], z: F[CZ], yaw: PI - F[YAW], v: mount && !mount.b ? 2 : hypot(F[VX], F[VZ]), treat: !mount && !!treatHeld(), threat: !dev.fly && !dev.noclip, foes: horseFoes });
    for (const h of [...horses.mine, ...horses.wild]) { // hooves
      const v = abs(h.speed), n = v > 9 ? [0, 0.1, 0.5, 0.6] : [0, 0.25, 0.5, 0.75], k = n.findLastIndex((q) => h.phase % 1 >= q); if (v < 0.4 || h.air || h.beat === k) { h.beat = k; continue; }
      h.beat = k; const own = h === mount; if (!own && hypot(h.x - F[CX], h.z - F[CZ]) > 45) continue; playSfx('hoof', (own ? 0.5 : 0.9) * (0.5 + 0.04 * v), own ? undefined : [h.x, h.y, h.z]); if (own && k % 2 === 0) playSfx(underfoot(), 0.35);
    }
    if (horses.pack()) Q.writeBuffer(horseBuf, 0, horses.data, 0, horses.count * 12);
  }
  const horseName = (h) => (h.mine ? h.name : `Wild ${sortOf(h).coats[h.coat]} ${sortOf(h).name}`);
  function horseHint(h) {
    if (h.down) return 'Hurt · it will be up again at dawn';
    const t = treatHeld(); if (!h.mine) return t ? `[E] Offer ${t.name} (${h.trust}/${sortOf(h).need}) · ${paces(h)}` : `Hold out fruit or berries, and stand still · ${paces(h)} · [LMB] Hunt`;
    return `${t && (h.fed < 0.9 || h.hp < h.maxHp) ? `[E] Feed ${t.name}` : '[E] Ride'}${h.fed < 0.2 ? ' · Hungry' : ''} · ${sortOf(h).coats[h.coat]}, ${paces(h).toLowerCase()} · [X] Let go`;
  }
  function useHorse(h) {
    if (h.down) { player.setStatus(`${h.name} needs rest until dawn`, 1.6); return; }
    const t = treatHeld();
    if (t && (!h.mine || h.fed < 0.9 || h.hp < h.maxHp)) {
      if (h.eat > 0) return; if (!h.mine && horses.mine.length >= HORSE.most) { player.setStatus(`You can keep ${HORSE.most} animals to ride`, 1.8); return; }
      player.consumeIngredients({ [t.id]: 1 }); const r = horses.feed(h); playSfx('eat', 1.1, [h.x, h.y + 1.4, h.z]);
      if (r === 'mine') { markHarvested(h.key); player.gainSkillXp('athletics', 20); player.showLoot(`${sortOf(h).icon} ${h.name} the ${sortOf(h).name} is yours! [E] to ride · ${mob ? 'Whistle' : '[Y]'} to call`, 4.5); playSfx(sortOf(h).voice, 0.9, [h.x, h.y + 1.6, h.z]); aimTarget = null; hudUI.setTarget(null); }
      else player.setStatus(h.mine ? `🍎 ${h.name} eats` : `🍎 It eats out of your hand (${h.trust}/${sortOf(h).need})`, 1.8);
      hudUI.sync(); scheduleSave(); return;
    }
    if (!h.mine) { player.setStatus('It wants fruit or berries', 1.8); return; }
    mountUp(h); mount = h; horseHp = player.state.health; F[YAW] = PI - h.yaw; F[VX] = F[VY] = F[VZ] = 0; aimTarget = null; hudUI.setTarget(null); playSfx('snort', 0.7);
    player.setStatus(mob ? `Riding ${h.name} · push the stick right up to gallop` : `Riding ${h.name} · it goes where you look`, 2.4);
  }
  const LINE = 0.9; let lineT = 0; // while you guard, strike or shoot, and for so long after, s: what you ride keeps its line, and you may look aside
  let steedT = 0, steedOn = ''; // what is under its feet
  let horseHp = 0, horseSaid = -1e9; // your health a moment ago, for what your horse takes of a blow; when what you ride last said why it will not go on
  // down beside it, on whichever side there is room
  function dismount() {
    const h = mount; if (h?.kind === 'carpet' && h.over > 0.8) { h.down = !h.down; player.setStatus(h.down ? '🧞 Coming down' : '🧞 Up again', 1.2); return; } if (!h || h.air) return; const bike = !!h.b; if (bike && abs(h.speed) > 4) { player.setStatus('Brake first', 1); return; }
    if (h.kind === 'strider' && !level(h)) { player.setStatus('🕷️ Not on a cliff: find level ground first', 1.8); return; } offMount(); let dry = false;
    for (const [side, back] of [[1, 0], [-1, 0], [0, -1.9], [0, 2.1]]) {
      const far = h.kind === 'strider' ? 1.8 : 1, x = h.x + (cos(h.yaw) * side * 1.25 + sin(h.yaw) * back) * far, z = h.z + (cos(h.yaw) * back - sin(h.yaw) * side * 1.25) * far, g = ground(x, h.y + 1.2, z, 5);
      if (abs(g - h.y) > 1.1 || rockD(x, g + 0.9, z) > -0.3 || rockD(x, g + EYE, z) > -0.3) continue;
      F[CX] = x; F[CZ] = z; F[GND] = g; F[CY] = g + EYE; dry = true; break;
    }
    F[VX] = F[VY] = F[VZ] = 0; F[WALK] = 1;
    if (!dry && saddle.water(h.x, h.z, h.y) > 1.1) { F[CX] = h.x + cos(h.yaw) * 1.6; F[CZ] = h.z - sin(h.yaw) * 1.6; F[CY] = h.y - 0.25; F[WALK] = 0; playSfx('splash'); } // over the side
    player.setStatus(h.kind === 'hover' ? '🛸 Left where it is' : h.kind === 'strider' ? '🕷️ It folds its legs, and waits' : h.kind === 'carpet' ? '🧞 It lies on the air, and waits' : bike ? '🏍️ On its stand' : `${h.name} waits here · ${mob ? 'Whistle' : '[Y]'} to call`, 1.6); scheduleSave();
  }
  function hurtHorse(h, n) {
    const at = [h.x, h.y + 1.4, h.z], r = horses.hurt(h, n), S = sortOf(h); playSfx(S.voice, r ? 1.3 : 0.9, at);
    if (r === 'down') { if (h === mount) { h.air = false; dismount(); h.down = true; h.hold = 0; } player.showLoot(`${S.icon} ${h.name} is down! It will be up again at dawn`, 3.5); scheduleSave(); }
    if (r === 'dead') { markHarvested(h.key); const got = reward(S.drops, h.x, h.y + 0.5, h.z); player.gainSkillXp('combat', 8); player.showLoot(got ? (got[0] === '✨' ? got : `Hunted Wild ${S.name}: ${got}`) : 'Inventory full!'); hudUI.sync(); scheduleSave(); }
    else if (!h.mine) player.setStatus(`Wild ${S.name}: ${ceil(h.hp)}/${h.maxHp} HP`, 1);
  }
  function whistle() {
    playSfx('whistle', 1); const r = mount ? null : horses.call(F[CX], F[CZ]);
    if (r === 'far') player.setStatus('🐴 No mount of yours is near enough to hear', 2); else if (r) player.setStatus(`${sortOf(r.h).icon} ${r.h.name} ${r.d > 130 ? 'is on its way' : 'comes'}`, 1.6);
    else if (!mount) player.setStatus(horses.mine.length ? 'Your mount cannot come' : 'You have no mount to call', 1.6);
  }
  let horseGo = null;
  function letHorseGo(h) {
    if (!h.mine || h.down) return;
    if (horseGo?.h !== h || performance.now() - horseGo.at > 4000) { horseGo = { h, at: performance.now() }; player.setStatus(`Press X again to let ${h.name} go for good`, 4); return; }
    const { name } = h; horseGo = null; horses.release(h); aimTarget = null; hudUI.setTarget(null); player.setStatus(`${sortOf(h).icon} ${name} goes back to the wild`, 2.5); scheduleSave();
  }
  const saddle = {
    floor: (x, y, z) => { const g = ground(x, y + 0.95, z, 14); return g < -1e8 ? null : g; }, bar: (x, y, z) => rockD(x, y, z) > 0, ready: (x, z) => !!chunkAt(x, z) && !cityAt(x, z, 1),
    water(x, z, y) { const h = landH(x, z), w = waterAt(x, z), l = w ? w.level : 0; if (h >= l) return 0; const g = ground(x, y + 0.95, z, 4); return max(0, l - (g > -1e8 && g < 1e8 ? max(g, h) : h)); },
    cliff(x, z, nx, nz, y, steep) { if (y > landH(x, z) + 0.25) return false; const s = upCliff(x, z, nx, nz, steep); return s[0] !== nx || s[1] !== nz; },
  };
  // ---- the motorbike (game/motorbike.js)
  let bikeOn = 'step_gravel', bikeThick = false, bikeT = 0, ramT = 0, bikeSaid = false;
  function rideBike(b) {
    mount = mountBike(b); RIDDEN.b = b; horseHp = player.state.health; bikeT = 0; bikeSaid = false; F[YAW] = PI - mount.yaw; F[VX] = F[VY] = F[VZ] = 0; aimTarget = null; hudUI.setTarget(null); playSfx('setmetal');
    player.setStatus(lumps(b) > 0 || Object.keys(COALS).some((id) => player.hasIngredients({ [id]: 1 })) ? (mob ? 'Riding · push the stick right up for full throttle' : 'Riding · it goes where you look · [SHIFT] full throttle') : '🏍️ No coal: you can only push it', 2.4);
  }
  const bikeRoad = {
    slope: (x, z, yaw) => (abs(landH(x, z) - mount.y) > 0.7 ? 0 : (landH(x + sin(yaw) * 0.7, z + cos(yaw) * 0.7) - landH(x - sin(yaw) * 0.7, z - cos(yaw) * 0.7)) / 1.4),
    more() { for (const id in COALS) if (dev.creative || player.consumeIngredients({ [id]: 1 })) { bikeSaid = false; hudUI.sync(); return COALS[id]; } if (!bikeSaid) { bikeSaid = true; player.setStatus('🏍️ Out of coal: you can only push it', 2.5); } return 0; },
  };
  // what is before the wheel, or the bow, is run down. k: how hard, beside the motorbike
  function runDown(m, dt, k) {
    ramT = max(0, ramT - dt); const hit = ramT <= 0 && round(k * ramHurt(m.speed)); if (!hit) return; const yaw = m.way ?? m.yaw, icon = m.b ? PIECE_MAP[m.b.type].icon : sortOf(m).icon, front = m.kind === 'bike' ? 1.1 : 1.6, side = m.kind === 'bike' ? 0.45 : 0.9;
    for (const d of dynMobs) {
      if (d.dead || abs(d.y - m.y) > 2.5) continue; const dx = d.x - m.x, dz = d.z - m.z, on = dx * sin(yaw) + dz * cos(yaw), off = abs(dx * cos(yaw) - dz * sin(yaw)); if (on < 0 || on > front + (d.r || 0.5) || off > side + (d.r || 0.5)) continue;
      const h = strike(d, hit, 'blunt'); d.hp = max(0, d.hp - h.dmg); d.aggro = true; shook(d, h.dmg, 1.5); playSfx(struckSound(d), 1.4, [d.x, d.y + 1, d.z]); m.speed *= (d.r || 0.5) > 0.9 ? 0.25 : 0.72; ramT = 0.6; // one with no life left is seen to in the main loop
      if (d.hp > 0) player.setStatus(`${icon} ${d.name}: -${round(h.dmg)} (${ceil(d.hp)}/${d.maxHp} HP)`, 1); return;
    }
  }
  function frameBike(dt, o) { // o: fwd, turn, look, gallop. Returns how far it turned you
    const m = mount; let turned = 0, crash = 0, landed = 0, why = '';
    if ((bikeT -= dt) <= 0) { bikeT = 0.2; bikeOn = underfoot(); bikeThick = false; for (const c of chunksNear(m.x, m.z)) for (const n of c.nodes || []) if (n.type === 'tree' && !n.dead && hypot(n.x - m.x, n.z - m.z) < 4.5) { bikeThick = true; break; } }
    for (let i = 0, n = ceil(max(1, abs(m.speed) * dt / 0.3)); i < n; i++) { const r = bikeStep(m, dt / n, { ...saddle, ...bikeRoad, ...o, ground: bikeOn, thick: bikeThick, pace: dev.speed }); turned += r.turned; if (r.stopped) why = r.stopped; crash = max(crash, r.crash); landed = max(landed, r.landed); }
    const hurt = crashHurt(crash) + landHurt(landed); if (crash > 3) playSfx('clunk', min(1.6, 0.5 + crash / 12), [m.x, m.y + 0.6, m.z]); else if (landed > 3) playSfx('land', 0.9);
    if (hurt) player.takeDamage(hurt, (n) => (crash > landed ? `You ran into it at ${round(crash * 3.6)} km/h! (-${n} HP)` : `A hard landing! (-${n} HP)`), 'blunt');
    runDown(m, dt, 1);
    if (why && o.fwd && performance.now() - horseSaid > 2500) { const said = cityAt(m.x + sin(m.yaw) * 2, m.z + cos(m.yaw) * 2, 1) ? 'No engines in there' : { deep: 'Too deep to ride through', steep: 'Too steep', drop: 'It is a long way down' }[why]; if (said) { horseSaid = performance.now(); player.setStatus(`🏍️ ${said}`, 1.6); } }
    updateBuildingGroupInPlace('motorbike'); return turned;
  }
  // ---- the hovercar (game/hovercar.js)
  let hoverT = 0;
  function rideHover(b) {
    mount = mountHover(b); RIDDEN.b = b; bikeSaid = false; F[YAW] = PI - mount.yaw; F[VX] = F[VY] = F[VZ] = 0; aimTarget = null; hudUI.setTarget(null); playSfx('glint');
    player.setStatus(charge(b) > 0 || player.hasIngredients({ energy_cell: 1 }) ? (mob ? 'Riding · push the stick right up for full power' : 'Riding · it goes where you look · [SHIFT] full power') : '🛸 No charge: leave it beside a live power line, or bring Photonic Cells', 2.8);
  }
  const hoverRoad = {
    floor(x, y, z) { const g = saddle.floor(x, y, z), l = boatLevel(x, z, F[TIME]); return landH(x, z) < l && (g === null || g < l) ? l : g; },
    water: (x, z) => max(0, boatLevel(x, z) - landH(x, z)),
    slope(x, z, yaw) { const h = (k) => max(landH(x + sin(yaw) * k, z + cos(yaw) * k), boatLevel(x + sin(yaw) * k, z + cos(yaw) * k)); return abs(landH(x, z) - mount.y) > 0.7 ? 0 : (h(1.1) - h(-1.1)) / 2.2; },
    cliff(x, z, nx, nz, y) { if (y > landH(x, z) + 0.35) return landH(nx, nz) > y + 0.9; const d = hypot(nx - x, nz - z) || 1, k = 1.3 / d; return saddle.cliff(x, z, nx, nz, y) || (landH(x + (nx - x) * k, z + (nz - z) * k) - landH(x, z)) / 1.3 > HOVER.tilt; },
    more() { if (dev.creative) return 1; if (player.consumeIngredients({ energy_cell: 1 })) { bikeSaid = false; hudUI.sync(); return HOVER.cell; } if (!bikeSaid) { bikeSaid = true; player.setStatus('🛸 Out of charge: you can only paddle it along', 2.5); } return 0; },
  };
  function frameHover(dt, o) {
    const m = mount, w = weather.here, wet = landH(m.x, m.z) < 0 && !waterAt(m.x, m.z), steady = steadiness(w.storm, wet ? sea.k : 0); let turned = 0, crash = 0, landed = 0, why = '';
    for (let i = 0, n = ceil(max(1, abs(m.speed) * dt / 0.3)); i < n; i++) { const r = hoverStep(m, dt / n, { ...saddle, ...hoverRoad, ...o, steady, sun: lastGrid.daylight || 0, pace: dev.speed }); turned += r.turned; if (r.stopped) why = r.stopped; crash = max(crash, r.crash); landed = max(landed, r.landed); }
    const hurt = crashHurt(crash) + landHurt(landed); if (crash > 3) playSfx('clunk', min(1.4, 0.4 + crash / 14), [m.x, m.y + 0.6, m.z]);
    if (hurt) player.takeDamage(hurt, (n) => (crash > landed ? `You ran into it at ${round(crash * 3.6)} km/h! (-${n} HP)` : `A hard landing! (-${n} HP)`), 'blunt');
    runDown(m, dt, 0.7);
    if (why && o.fwd && performance.now() - horseSaid > 2500) { const said = cityAt(m.x + sin(m.yaw) * 2, m.z + cos(m.yaw) * 2, 1) ? 'It is kept out of there' : { deep: 'The water is too deep: it has nothing to push against', steep: 'Too steep to climb', drop: 'It is a long way down' }[why]; if (said) { horseSaid = performance.now(); player.setStatus(`🛸 ${said}`, 1.8); } }
    updateBuildingGroupInPlace('hovercar'); return turned;
  }
  // ---- the obsidian strider (game/strider.js)
  let strideDry = false; const striderOn = new Map(), strideLegs = { n: 0, bufs: [0, 1].map(() => device.createBuffer({ size: 48 * 6 * 16, usage: BU.VERTEX | BU.COPY_DST })), data: new Float32Array(12 * 6 * 16) };
  const legsOf = (b) => { let s = striderOn.get(b); if (!s) striderOn.set(b, s = newLegs()); return s; };
  function rideStrider(b) {
    mount = mountStrider(b); RIDDEN.b = b; strideDry = false; F[YAW] = PI - mount.yaw; F[VX] = F[VY] = F[VZ] = 0; aimTarget = null; hudUI.setTarget(null); playSfx('glint');
    player.setStatus(mob ? 'Riding · it climbs anything · push the stick right up to run' : 'Riding · it goes where you look, and climbs anything · [SHIFT] run', 2.6);
  }
  let strideUnder = false; const strideIn = (b) => { strideUnder = landH(b.x, b.z) > b.y + 3; }; // whether it is in a cave: the land ahead of it may be a cliff, but not the land over it
  const strideWay = {
    // the land itself, however steep, or what stands on it; under the land, the floor there
    floor(x, y, z, far = 14) { const l = landH(x, z); if (strideUnder) return saddle.floor(x, y, z); let g = ground(x, max(l, y) + 2.6, z, far); if (g > 1e8) g = ground(x, max(l, y) + 0.95, z, far); return g > 1e8 ? g : max(g, l); },
    bar: (x, y, z) => rockD(x, y, z) > 0 && (strideUnder || y > landH(x, z) + 0.4), cliff: () => false,
    slope(x, z, yaw) { const l = landH(x, z); return abs(l - mount.y) > 1.6 ? 0 : (landH(x + sin(yaw) * 0.8, z + cos(yaw) * 0.8) - landH(x - sin(yaw) * 0.8, z - cos(yaw) * 0.8)) / 1.6; },
    foot(x, y, z) { const g = strideWay.floor(x, y, z, 5); return g > 1e8 ? landH(x, z) : g; },
    spend(n) {
      const st = player.state; if (dev.creative) return true; if (strideDry && st.mana < 12) return false; strideDry = false;
      if (st.mana < n) { strideDry = true; player.setStatus('🕷️ Out of Mana: it can only crawl until some comes back', 2.4); return false; } st.mana -= n; st.manaDelay = max(st.manaDelay, 0.5); return true;
    },
  };
  function frameStrider(dt, o) {
    const m = mount; let turned = 0, why = '', landed = 0;
    for (let i = 0, n = ceil(max(1, abs(m.speed) * dt / 0.15)); i < n; i++) { strideIn(m); const r = striderStep(m, dt / n, { ...saddle, ...strideWay, ...o, pace: dev.speed }); turned += r.turned; if (r.stopped) why = r.stopped; landed = max(landed, r.landed); }
    if (landed > 3) playSfx('land', 1); runDown(m, dt, 0.6);
    const down = walkLegs(legsOf(m.b), m.b, dt, { v: m.speed, spin: m.spin, high: STRIDER.stand + m.deep, foot: strideWay.foot, air: m.air }); if (down) playSfx('glassfoot', 0.35 + 0.02 * abs(m.speed) + 0.1 * down);
    if (why && o.fwd && performance.now() - horseSaid > 2500) { const said = cityAt(m.x + sin(m.yaw) * 2, m.z + cos(m.yaw) * 2, 1) ? 'It will not go in there' : { deep: 'Deeper than its legs are long', drop: 'There is nothing down there to stand on' }[why]; if (said) { horseSaid = performance.now(); player.setStatus(`🕷️ ${said}`, 1.6); } }
    updateBuildingGroupInPlace('strider'); drawStriders(); return turned;
  }
  // ---- the flying carpet (game/carpet.js)
  let ksink = 0, dewSaid = false;
  function rideCarpet(b) {
    mount = mountCarpet(b); RIDDEN.b = b; dewSaid = false; horseHp = player.state.health; F[YAW] = PI - mount.yaw; F[PIT] = 0; F[VX] = F[VY] = F[VZ] = 0; ksink = 0; aimTarget = null; hudUI.setTarget(null); playSfx('sail');
    player.setStatus(dewOf(b) > 0 || player.hasIngredients({ spirit_dew: 1 }) || dev.creative ? (mob ? 'Flying · it goes where you look, up and down too · Jump rises, Dodge sinks' : 'Flying · it goes where you look, up and down too · [SPACE] rise · [C] sink') : '🧞 It has no Spirit Dew, and will not rise', 3.4);
  }
  const flyWay = {
    under(x, y, z) { const l = landH(x, z), w = boatLevel(x, z), g = y < l - 3 ? ground(x, y + 0.9, z, 14) : ground(x, y + 0.9, z, 9), s = y < l - 3 ? -1e9 : max(l, w); return g > 1e8 ? s : max(g, s); },
    bar: (x, y, z) => rockD(x, y, z) > 0, ready(x, z) { const c = cityAt(x, z, 1); return !!chunkAt(x, z) && (!c || warOf(c).won.includes(c.prize.last)); },
    more() { if (dev.creative) return 1; if (player.consumeIngredients({ spirit_dew: 1 })) { dewSaid = false; hudUI.sync(); playSfx('glint', 0.5); return 1; } if (!dewSaid) { dewSaid = true; player.setStatus('🧞 Out of Spirit Dew: it sinks', 2.4); } return 0; },
  };
  function frameCarpet(dt, o) {
    const m = mount, was = m.soak >= CARPET.wet, lost = horseHp - player.state.health; horseHp = player.state.health; if (lost >= 3) buffet(m, lost);
    const w = weather.here, rain = w.rain < 0.05 || isSnow(w, m.x, min(m.y, landH(m.x, m.z)), m.z) || !openToRain(m) || (hereCity && isBelow(hereCity, m.x, m.y, m.z)) ? 0 : w.rain; let turned = 0, why = '', landed = false;
    for (let i = 0, n = ceil(max(1, hypot(m.speed, m.vy) * dt / 0.35)); i < n; i++) { const r = carpetStep(m, dt / n, { ...flyWay, ...o, rain, pace: dev.speed }); turned += r.turned; if (r.stopped) why = r.stopped; landed ||= r.landed; }
    if (grounded(m) && !was) player.setStatus('🌧️ The carpet is soaked: it sinks, and must dry before it flies again', 3);
    if (why === 'land' && o.fwd && performance.now() - horseSaid > 2500 && cityAt(m.x + sin(m.yaw) * 3, m.z + cos(m.yaw) * 3, 1)) { horseSaid = performance.now(); player.setStatus('🧞 A ward turns it back: take the capital first', 2); }
    updateBuildingGroupInPlace('carpet'); if (landed) dismount(); return turned;
  }
  // the legs of all that are near, into their buffers
  function drawStriders() {
    let o = 0; const all = []; for (const [b, s] of striderOn) if (s.feet && all.length < 16) all.push(joints(s, b));
    for (const part of [0, 1]) { o = 0; for (const J of all) o = packLegs(J, part, strideLegs.data, o); if (o) Q.writeBuffer(strideLegs.bufs[part], 0, strideLegs.data, 0, o); } strideLegs.n = o / 12;
  }
  // those left standing fold their legs, and then keep still
  function parkedStriders(dt) {
    let moved = false; for (const b of striderOn.keys()) if (b !== mount?.b && (!buildings.includes(b) || hypot(b.x - F[CX], b.z - F[CZ]) > 170)) { striderOn.delete(b); moved = true; }
    for (const b of buildings) {
      if (b.type !== 'strider' || b === mount?.b || hypot(b.x - F[CX], b.z - F[CZ]) > 160) continue; const s = legsOf(b); if (s.feet && s.rise < 0.01 && s.still) continue;
      if (!chunkAt(b.x, b.z)) continue; strideIn(b); walkLegs(s, b, dt, { foot: strideWay.foot }); s.still = s.rise < 0.01 && !s.feet.some((f) => f.up); moved = true;
    }
    if (moved) { updateBuildingGroupInPlace('strider'); drawStriders(); }
  }
  // those left standing: they ride on the water, and charge
  function parkedHovers(dt) {
    if ((hoverT -= dt) > 0) return; hoverT = 0.5; let moved = false;
    for (const b of buildings) {
      if (b.type !== 'hovercar' || b === mount?.b) continue; const l = boatLevel(b.x, b.z); if (landH(b.x, b.z) < l && hypot(b.x - F[CX], b.z - F[CZ]) < 150) { b.y = l; moved = true; }
      if (charge(b) < 1) fill(b, 0.5, buildings.some((q) => isPowerNode(q.type) && hypot(q.x - b.x, q.y - b.y, q.z - b.z) < HOVER.near && (lastGrid.nodeGrid?.get(q.id)?.eff || 0) >= ENOUGH), lastGrid.daylight || 0);
    }
    if (moved) updateBuildingGroupInPlace('hovercar');
  }
  // its headlamp, on the road ahead, and the glow under a hovercar
  const bikeLamp = () => { const m = mount; if (!m?.b || !(m.kind === 'bike' ? lumps(m.b) > 0 : m.kind === 'strider' || m.kind === 'carpet' || charge(m.b) > 0) || UB[63] > 0.6) return; if (m.kind === 'carpet') { fires.light(m.x, m.y + 0.6, m.z, 9, [1.8, 1.2, 0.5, 0.05], 0.8 * (1 - UB[63] / 0.6)); return; } if (m.kind === 'strider') { fires.light(m.x + sin(m.yaw) * 2, m.y + 2.2, m.z + cos(m.yaw) * 2, 15, [1.1, 0.55, 2, 0.05], 1.1 * (1 - UB[63] / 0.6)); return; } if (m.kind === 'hover') fires.light(m.x, m.y + 0.25, m.z, 6, [0.4, 1.5, 2, 0.05], 0.9 * (1 - UB[63] / 0.6)); for (const [d, k, r] of [[5, 0.9, 11], [15, 1.3, 18]]) { const x = m.x + sin(m.yaw) * d, z = m.z + cos(m.yaw) * d; fires.light(x, max(landH(x, z), m.y - 3) + 1.8, z, r, [2.2, 1.9, 1.3, 0.05], k * (1 - UB[63] / 0.6)); } };
  const BALK = { deep: 'It will not swim', steep: 'Too steep for it', drop: 'It will not go over the edge' };
  // struck by hand or by a shot
  function hitCritter(q, dmg) {
    const at = [q.x, q.y + 0.2, q.z]; playSfx('flesh', 1, at); if (!critters.hurt(q, dmg, [F[CX], F[CY], F[CZ]])) { if (q.kind !== 'owl') playSfx(q.kind === 'raccoon' ? 'churr' : q.w.r > 0.2 ? 'yelp' : 'squeak', 0.9, at); player.setStatus(`${q.w.name}: ${ceil(q.hp)}/${q.w.hp} HP`, 1); return; }
    if (q.kind === 'roach') return;
    const all = { ...q.w.drops }; for (const id in q.loot) all[id] = (all[id] || 0) + q.loot[id]; q.loot = null; // and what it had stolen
    const got = reward(all, q.x, q.y, q.z); player.gainSkillXp('combat', 4); playSfx('drop', 0.6);
    player.showLoot(got ? (got[0] === '✨' ? got : `Hunted ${q.w.name}: ${got}`) : 'Inventory full!'); hudUI.sync(); scheduleSave();
  }
  const grazing = createGrazing((x, z) => chunksNear(x, z), (c, from, to) => Q.writeBuffer(c.grass.buf, from * GRASS_STRIDE, c.grass.data, from * GRASS_STRIDE, (to - from) * GRASS_STRIDE));
  // what the sea has left on the beaches
  const startFlotsam = (saved) => createFlotsam({ landH, saved, wrecks: (x, z, r) => [...wrecksNear(x, z, r), ...cavesNear(x, z, r), ...chestsNear(x, z, r), ...outpostsNear(x, z, r + 30), ...allMasts().filter((p) => hypot(p.x - x, p.z - z) <= r)], clear: (x, y, z) => (chunkAt(x, z) ? standClear(x, y, z) : null) });
  const startLoot = (saved) => createLoot(saved, { landH });
  let loot = startLoot(); // what fell far off (game/loot.js)
  const lootBuf = device.createBuffer({ size: MAX_CHESTS * 48, usage: BU.VERTEX | BU.COPY_DST }), GOLD = [2.4, 1.5, 0.45, 0.05];
  const frameLoot = () => { bikeLamp(); if (loot.pack([F[CX], F[CY], F[CZ]], F[TIME], (x, z) => boatLevel(x, z, F[TIME]), (x, y, z, k) => fires.light(x, y, z, 12, GOLD, k * (1.3 - 0.85 * UB[63] * UB[99])))) Q.writeBuffer(lootBuf, 0, loot.data, 0, loot.count * 12); };
  // what (x, y, z) leaves: into the pack if you are by, else into a chest there. Returns what to say of it, or '' for nothing
  function reward(drops, x, y, z) {
    if (hypot(x - F[CX], y - F[CY], z - F[CZ]) > AT_HAND) {
      const top = footing(x, z), deep = y < top - 2.5 && top > 0.2; let at = deep ? y : landH(x, z);
      if (hereCity && (y > hereCity.y + 5 || isBelow(hereCity, x, y, z))) for (let d = 0; d < 9; d += 0.2) if (wallD(x, y - d, z) > 0) { at = y - d + 0.2; break; } // on the storey it fell on
      if (!deep) for (const b of buildings) if ((b.type === 'foundation' || b.type === 'floor') && b.y > at && b.y < at + 2.2 && buildingPieceD(b, x, b.y - 0.1, z) > 0) at = b.y; // not under the floor
      return loot.drop(x, at, z, drops, deep) ? `✨ Its loot glows ${round(hypot(x - F[CX], z - F[CZ]))} m to the ${wayTo(x - F[CX], z - F[CZ])}, for a day` : '';
    }
    const parts = [];
    for (const [id, qty] of Object.entries(drops || {})) { const got = qty - player.addItem(id, qty); if (got > 0 && ITEMS[id]) parts.push(`+${got} ${ITEMS[id].icon} ${ITEMS[id].name}`); }
    return parts.join(' · ');
  }
  function openLoot(c) {
    const got = loot.take(c, (id, n) => player.addItem(id, n)).map(([id, n]) => `+${n} ${ITEMS[id].icon} ${ITEMS[id].name}`), rest = Object.keys(c.items).length > 0;
    playSfx(got.length ? 'crystal' : 'rummage'); player.showLoot(`${got.join(' · ')}${rest ? `${got.length ? ' · ' : ''}No room for the rest` : ''}`, 3);
    aimTarget = null; hudUI.setTarget(null); scheduleSave(); hudUI.sync();
  }
  // the first hour: what has been done is looked at a few times a second, and the pages come loose once no panel is in the way
  const caseBuf = device.createBuffer({ size: 48, usage: BU.VERTEX | BU.COPY_DST }), caseThere = () => player.state.goals && !player.state.goals.open; let goalT = 0, caseAt = null;
  const DID = {
    axe: (s) => Object.keys(s.bag).some((id) => s.bag[id] > 0 && ITEMS[id]?.wclass === 'axe'), hammer: () => player.countItem('hammer') > 0, bed: (s) => s.beds.length > 0,
    pack: (s) => s.bagTier > 0 && (!!s.carry.drink || Object.keys(s.bag).some((id) => s.bag[id] > 0 && ITEMS[id]?.carrier === 'drink')), boat: () => !!sailingRaft,
    land: () => !sailingRaft && !dev.fly && F[WALK] && cardinalAt(F[CX], F[CZ]).ring > 0 && isleAt(F[CX], F[CZ]) <= 0 && landH(F[CX], F[CZ]) > 0.5, ruin: (s) => s.codex.some((id) => !id.startsWith('cast')),
  };
  function frameGoals(dt) {
    const g = player.state.goals; if (caseThere() && caseAt !== g) { caseAt = g; Q.writeBuffer(caseBuf, 0, new Float32Array([...g.at, 1.35, 0, 0, 0, 1, 15, 0.4, 1, 0])); }
    if ((goalT += dt) < 0.3 || invOpen || machOpen) return; goalT = 0; hudUI.syncGoal(goalsOn ? goalLine(g) : null); if (!g || !goalNow(g)) return;
    const was = goalNow(g); for (const id in DID) if (!g.did.includes(id) && DID[id](player.state)) { met(g, id); scheduleSave(); }
    if (!goalNow(g) && goalsOn) { player.showLoot('📖 That was the last of Wren’s goals', 3); playSfx('glint'); }
    const p = newPage(g); if (p) { scheduleSave(); if (goalsOn) { hudUI.speak(`Wren’s diary · Day ${p.day}`, p.text, 11, true); playSfx('rummage'); } }
    if (was !== goalNow(g) && goalsOn) hudUI.syncGoal(goalLine(g));
  }
  // ---- Wren (wren.js, wrenmesh.js). wrenHere: the harbour where they lie, and what is worked out of it, while the player is anywhere about
  const wrenBuf = device.createBuffer({ size: 48 * Object.keys(WREN).length, usage: BU.VERTEX | BU.COPY_DST }), wrenData = new Float32Array(12 * Object.keys(WREN).length); let wrenHere = null, wrenT = 0;
  const wrenWaits = (secs) => { // days go by: at sea, asleep, or a second at a time
    const w = player.state.wren, p = w && placeById(w.at); if (!p) return; const seen = hypot(p.x - F[CX], p.z - F[CZ]) < 300 || machOpen?.type === 'wren';
    if (passDays(w, secs / DAY_LEN, player.state.places.filter((id) => { const q = placeById(id); return q?.type === 'harbor' && hypot(q.x - F[CX], q.z - F[CZ]) > 300; }), seen)) { wrenHere = null; mapHud?.markDirty?.(); scheduleSave(); }
  };
  function frameWren(dt) {
    let w = player.state.wren; if ((wrenT -= dt) < 0) { wrenT = 0.5;
      if (!w) { const p = closePlaces.find((q) => q.type === 'harbor' && hypot(q.x - F[CX], q.z - F[CZ]) < 320); if (p) { w = player.state.wren = freshWren(p.id); scheduleSave(); } } // the first harbour they come to
      const p = w && placeById(w.at); if (!p) wrenHere = null; else { if (wrenHere?.p !== p) wrenHere = { p, home: moorings(p, (x, z) => -landH(x, z)), y: 0, near: false, wave: -1, waved: false, turn: 0 }; wrenHere.near = hypot(p.x - F[CX], p.z - F[CZ]) < 170; if (!wrenHere.near) wrenHere.waved = false; }
    }
    const H = wrenHere; if (!H?.near) return; const { p, home } = H, [x, z] = home.at, [bx, bz] = home.boat, t = F[TIME], d = hypot(F[CX] - x, F[CZ] - z), talk = machOpen?.type === 'wren';
    H.y = swellY(bx, bz, t); if (d < 16 && !H.waved) { H.waved = true; H.wave = 0; } else if (H.wave >= 0) { H.wave += dt; if (H.wave > 3) H.wave = -1; }
    const to = d < 12 ? bearing(p, x, z, F[CX], F[CZ]) : 0; H.turn += atan2(sin(to - H.turn), cos(to - H.turn)) * (1 - exp(-dt * 4)); const q = pose(t, H.turn, d < 12, H.wave, talk);
    const B = qMul(qAxis(0, 1, 0, p.rot), qMul(qAxis(1, 0, 0, 0.018 * sin(t * 0.8)), qAxis(0, 0, 1, 0.03 * sin(t * 1.1 + 1)))), Y = qAxis(0, 1, 0, p.rot + q.yaw), N = qMul(qAxis(0, 1, 0, p.rot + q.yaw + q.head), qAxis(1, 0, 0, q.nod)), A = qMul(Y, qAxis(0, 0, 1, -q.lift - q.swing));
    const foot = [x, DECK, z], on = (Q, at, o) => { const v = qRot(Q, ...o); return [at[0] + v[0], at[1] + v[1], at[2] + v[2]]; }, sh = on(Y, foot, SHOULDER), nk = on(Y, foot, NECK), bt = [bx, H.y, bz], lampAt = on(B, bt, [0.32, 2.78, -0.55]); nk[1] += q.rise;
    const at = { boat: [bt, B], body: [foot, Y], skin: [foot, Y], head: [nk, N], hat: [nk, N], arm: [sh, A], hand: [sh, A], lamp: [lampAt, B] };
    Object.keys(WREN).forEach((k, i) => wrenData.set([...at[k][0], 1, ...at[k][1], WREN[k][1], 0.42, 1, 0], i * 12)); Q.writeBuffer(wrenBuf, 0, wrenData);
  }
  function wrenFires() { const H = wrenHere; if (!H?.near) return; const s = qRot(qAxis(0, 1, 0, H.p.rot), 0.3, 0, 0.95), l = qRot(qAxis(0, 1, 0, H.p.rot), 0.32, 0, -0.55); fires.add(H.home.boat[0] + s[0], H.y + 1.7, H.home.boat[1] + s[2], 0.1, 0.12, { on: 0, seed: 6.1, smoke: 0.55, lx: UB[76] * 0.4, lz: UB[77] * 0.4 }); if (UB[67] > 0.05) fires.light(H.home.boat[0] + l[0], H.y + 2.7, H.home.boat[1] + l[2], 17, [3.6, 1.7, 0.6, 0.12], UB[67]); }
  function talkToWren() { const w = player.state.wren, first = !w.met, line = greet(w, player.state); player.discoverPlace(placeById(w.at)); toggleMach({ id: 'wren', type: 'wren', says: line, first }); if (first) mapHud?.markDirty?.(); playSfx('rummage', 0.4); scheduleSave(); }
  // what: ask, swap, load or sign, as pressed in the panel
  function dealWithWren(what, v) {
    const w = player.state.wren, b = machOpen; if (!w || b?.type !== 'wren') return;
    if (what === 'ask') { b.says = WREN_SAYS[v]; if (v !== 'bye' && !w.said.includes(v)) w.said.push(v); if (v === 'list' && !w.list) { w.list = true; if (!player.state.codex.includes('cast7')) player.state.codex.push('cast7'); playSfx('rummage'); } }
    if (what === 'swap') { const [give, take, n] = v.split(':'); if (swap(w, give, take, +n, player)) playSfx('craft'); }
    if (what === 'load' && deliver(w, v, player)) { // the nearest place out that way that is not on their map yet
      const s = player.state, L = { north: 'N', south: 'S', west: 'W', east: 'E' }[v], p = ['landmark', 'harbor'].flatMap((k) => [1, 2, 3].flatMap((r) => ['a', 'b'].map((q) => placeById(`${k}:${L}${r}${q}`)))).filter((q) => q && !s.places.includes(q.id) && !s.charted.includes(q.id)).sort((m, n) => hypot(m.x - F[CX], m.z - F[CZ]) - hypot(n.x - F[CX], n.z - F[CZ]))[0];
      b.says = p ? WREN_SAYS.load : WREN_SAYS.loaded; b.marked = p ? p.name : null; if (p) { player.chartPlace(p); revealFogAt(p.x, p.z, 160); mapHud?.markDirty?.(); } playSfx('build');
    }
    if (what === 'sign' && sign(w, v)) { b.says = WREN_SAYS.signed; b.marked = null; playSfx('glint'); }
    scheduleSave(); hudUI.sync(); hudUI.syncMachine();
  }
  function openCase() { const g = player.state.goals; g.open = true; goalT = 1; playSfx('rummage'); player.showLoot(`📖 A chart case, and a diary. ${mob ? 'Tap the goal' : 'J'} to read it again`, 5); aimTarget = null; hudUI.setTarget(null); scheduleSave(); }
  $('inv-codex').onclick = () => { toggleInv(false); toggleMach({ id: 'codex', type: 'codex' }); }; // a phone has no J
  $('goal').onclick = () => { if (!machOpen && !invOpen) toggleMach({ id: 'codex', type: 'codex' }); };
  let flotsam = startFlotsam();
  const flotsamBuf = device.createBuffer({ size: flotsam.data.byteLength, usage: BU.VERTEX | BU.COPY_DST });
  function frameFlotsam() {
    flotsam.update([F[CX], F[CY], F[CZ]]);
    if (flotsam.pack()) Q.writeBuffer(flotsamBuf, 0, flotsam.data, 0, flotsam.count * 12);
  }
  // ---- what is met on open water (game/seafare.js)
  const startSeas = (saved) => createSeas({ landH, saved }), seaBuf = device.createBuffer({ size: 48 * 40, usage: BU.VERTEX | BU.COPY_DST }), seaData = new Float32Array(12 * 40), seaRuns = [], squallG = { t: 0 };
  const USE = mob ? 'Act' : 'E'; let seas = startSeas(); const CALLS = { drift: 'drift', hulk: 'hulk', squall: 'squall', raid: 'raid' };
  const hulkUnder = () => seas.hulls.find((h) => hypot(h.x - F[CX], h.z - F[CZ]) < HULLS[h.type].len && F[WALK] && abs(F[GND] - h.y - HULLS[h.type].deck) < 0.5); // the one you stand on
  const shipNear = () => buildings.filter((b) => BOATS[b.type]).map((b) => [hypot(b.x - F[CX], b.z - F[CZ]), b]).filter(([d]) => d < 18).sort((a, b) => a[0] - b[0])[0]?.[1]; // to go back to
  const crewed = () => seas.hulls.some((h) => h.crew?.length);
  function sight({ kind, x, z, hull }) {
    const where = `${round(hypot(x - F[CX], z - F[CZ]) / 10) * 10} m to the ${wayTo(x - F[CX], z - F[CZ])}`;
    if (hull?.crew) for (let k = 0; k < (hull.ring > 2 ? 3 : 2); k++) { const m = spawnDynMob(CREW[hull.land] || CREW.east, x, z, max(2, hull.ring), null, 0); if (m) { Object.assign(m, { apart: true, speed: 0, aggro: true, aggroR: 60, dmg: m.dmg * AIM.dmg, cd: m.cd * AIM.cd, seat: [k % 2 ? 0.55 : -0.55, [-2.6, 1.6, 3.2][k]] }); hull.crew.push(m); } }
    player.setStatus({ drift: `🪵 Wreckage adrift, ${where}. Look at a piece from your deck and press ${USE} to hook it`, hulk: `🚢 A ship with no sail set, ${where}. Come alongside and press ${USE} to go aboard`,
      squall: `⛈️ A squall ahead, ${where}. Go round it, or take in some sail and ride its wind`, raid: `🏴 A raiding boat is making for you, ${where}! Outrun it, or beat its crew` }[kind], 8);
    playSfx(kind === 'raid' ? 'klaxon' : kind === 'squall' ? 'splash' : 'glint', kind === 'raid' ? 1 : 0.6);
  }
  function frameSeas(dt) {
    const b = sailingRaft && !BOATS[sailingRaft.type].paddled ? sailingRaft : null, c = b && cardinalAt(b.x, b.z), t = F[TIME], wx = sin(weather.state.ang) * weather.state.str * 9, wz = -cos(weather.state.ang) * weather.state.str * 9;
    const met = b && !dev.fly && seas.sail(dt, { x: b.x, z: b.z, rot: b.rot, speed: raftSpeed, ring: c.ring, land: c.dominant }); if (met) sight(met);
    seas.update(dt, F[CX], F[CZ], [wx, wz]); weather.squall = seas.squall;
    if (b && !dev.god) { const s = seas.squall, did = gust(squallG, dt, b.sail === 3, !!s && s.k > 0.5 && hypot(s.x - b.x, s.z - b.z) < s.r * 0.7);
      if (did === 'warns') { player.setStatus('💨 Too much sail for this wind! Take it in', 3); playSfx('creak'); }
      if (did === 'breaks') { b.sail = 0; raftSpeed *= 0.3; b.rot += Math.random() < 0.5 ? 0.6 : -0.6; player.takeDamage(14, (k) => `🌊 A gust tears your sail loose, and a wave breaks over you (-${k} HP)`, 'blunt'); playSfx('splash'); } }
    for (const h of [...seas.hulls]) {
      if (h.crew?.length) {
        h.crew = h.crew.filter((m) => !m.dead && !m.left);
        if (!h.crew.length && hypot(h.x - F[CX], h.z - F[CZ]) < 60) { player.showLoot(`🏴 The raiding boat is yours to search. Come alongside and press ${USE}`, 4); playSfx('glint'); }
        else if (chase(h, dt, F[CX], F[CZ], F[VX], F[VZ]) === 'lost' || !h.crew.length || landH(h.x - sin(h.rot) * 12, h.z - cos(h.rot) * 12) > -2) { // too far behind, or too near the land for them
          for (const m of h.crew) m.dead = true; seas.drop(h); player.setStatus('🏴 The raiders have given up the chase', 3); continue;
        }
      }
      stepBoat(h, dt, t, landH, h.crew ? 0 : 0.07, boatLevel);
      for (const m of h.crew || []) { const p = onBoat(h, m.seat[0], HULLS[h.type].deck, m.seat[1]); m.x = p[0]; m.base = p[1]; m.z = p[2]; }
    }
    let o = 0; seaRuns.length = 0; const run = (mesh, list, put) => { const first = o; for (const q of list) if (o < 40) put(q, o++ * 12); if (o > first) seaRuns.push([mesh, first, o - first]); };
    for (const type of ['hulk', 'raider']) run(type, seas.hulls.filter((h) => h.type === type), (h, i) => seaData.set([h.x, h.y, h.z, 1, ...boatQ(h), 15, h.seed, 1, type === 'raider' ? packSail({ sail: h.crew?.length ? 3 : 0, swing: 0 }) : 0], i));
    for (const f of seas.floats) {
      if (f.hull) { const [x, z] = f.at || [-0.2, 3.1]; [f.x, f.y, f.z] = onBoat(f.hull, x, HULLS.hulk.deck + 0.03, z); f.q = qMul(boatQ(f.hull), qAxis(0, 1, 0, f.box ? PI : 0.6)); }
      else { f.y = swellY(f.x, f.z, t) - (f.whole ? 0.27 : 0.1); f.q = qMul(qAxis(0, 1, 0, f.seed * TAU + t * 0.03), qMul(qAxis(1, 0, 0, 0.09 * sin(t * 1.1 + f.seed * 40)), qAxis(0, 0, 1, 0.11 * sin(t * 0.9 + f.seed * 70)))); }
    }
    for (let k = 0; k < 5; k++) run(k, seas.floats.filter((f) => (f.box ? 3 + !!f.open : f.whole ? +!!f.open : 2) === k), (f, i) => seaData.set([f.x, f.y, f.z, 1, ...f.q, 15, f.seed, 1, 0], i));
    if (o) Q.writeBuffer(seaBuf, 0, seaData, 0, o * 12);
  }
  // hook or open what the eye is on, or go aboard
  function useSea(node) {
    const { float: f, hull: h } = node;
    if (h) {
      const left = sailingRaft; if (left) { left.sail = 0; left.sailVis = 0; sailingRaft = null; raftSpeed = 0; rebuildBuildingBuffers(); }
      const p = onBoat(h, 0.2, HULLS[h.type].deck + 0.04, 1.3); F[CX] = p[0]; F[CY] = p[1] + EYE; F[CZ] = p[2]; F[VX] = F[VY] = F[VZ] = 0; F[WALK] = 1; F[GND] = p[1]; playSfx('splash');
      player.setStatus(`🚢 Aboard${h.crew ? '' : '. Nobody answers'}. Look for what they left, then press ${USE} to go back to your boat`, 4);
    } else {
      const chart = f.box && !f.open && !f.hull.crew, parts = [];
      for (const [id, n] of seas.take(f)) { const left = player.addItem(id, n); if (n > left) parts.push(`+${n - left} ${ITEMS[id].icon} ${ITEMS[id].name}`); }
      playSfx('rummage'); if (!f.hull) playSfx('splash', 0.5);
      const s = player.state, p = chart && allPlaces().filter((q) => !s.places.includes(q.id) && !s.charted.includes(q.id)).sort((m, n) => hypot(m.x - F[CX], m.z - F[CZ]) - hypot(n.x - F[CX], n.z - F[CZ]))[0];
      if (p) { player.chartPlace(p); mapHud?.markDirty?.(); parts.push(`🗺️ Their chart shows ${p.name}, ${(hypot(p.x - F[CX], p.z - F[CZ]) / 1000).toFixed(1)} km to the ${wayTo(p.x - F[CX], p.z - F[CZ])}`); }
      player.showLoot(parts.join(' · ') || 'No room for it in your pack', 4);
    }
    aimTarget = null; hudUI.setTarget(null); scheduleSave(); hudUI.sync();
  }
  // what is cut into a quay, or the wall of a dungeon without one: where the nearest part for that people's tool of the ring lies
  const PEOPLE = ['north', 'south', 'west', 'east'];
  const toolOf = (civ, ring) => Object.keys(TOOLS).find((k) => TOOLS[k].civ === civ && TOOLS[k].ring === ring), cutAt = new Map();
  // the words, as cut at x, z: how far it is told from px, pz. Or null
  function cutText(civ, ring, x, z, px, pz) {
    const tool = toolOf(civ, ring), key = `${civ}${ring}:${x},${z}`; if (!cutAt.has(key)) cutAt.set(key, tool && partNearest(TOOLS[tool].part, x, z)); const q = cutAt.get(key); if (!q) return null;
    const d = hypot(q.x - px, q.z - pz), far = d < 100 ? 'close by' : `${d < 2000 ? `${round(d / 100) * 100} m` : `${(d / 1000).toFixed(1)} km`} ${wayTo(q.x - px, q.z - pz)}`;
    return { q, says: cutBy(civ, ring, { p: ITEMS[q.part].name, t: PIECE_MAP[tool].name.replace(/ \(.*/, ''), at: q.name.replace(/^(The )?/, 'the '), far, who: q.guard && MOB_DEFS[q.guard].name.replace(/^\W+/, '') }) };
  }
  function carving(civ, ring, x, z, on) {
    const c = cutText(civ, ring, x, z, x, z); if (!c || hypot(c.q.x - x, c.q.z - z) < 30) return;
    player.setStatus(`Cut into the ${on} by ${c.says}`, 14);
  }
  // all that have been read, for the codex: the last come upon of each people and ring, told from where you stand
  function carvings() {
    const l = new Map(), s = player.state;
    for (const f of s.discoveredForges) if (PEOPLE.includes(f.civ)) l.set(`${f.civ}${f.ring}`, f);
    for (const id of s.places) { const p = placeById(id); if (p?.type === 'harbor' && p.kind < 4) l.set(`${PEOPLE[p.kind]}${p.ring}`, { civ: PEOPLE[p.kind], ring: p.ring, x: p.x, z: p.z }); }
    return [...l.values()].sort((a, b) => a.ring - b.ring).map(({ civ, ring, x, z }) => {
      const tool = toolOf(civ, ring), c = tool && cutText(civ, ring, x, z, F[CX], F[CZ]); if (!c) return null;
      return { civ, ring, says: c.says, have: buildings.some((b) => b.type === tool) ? 'built' : player.countItem(TOOLS[tool].part) > 0 ? 'part' : '', asks: askFor(civ, PIECE_MAP[tool].cost, TOOLS, (k) => ITEMS[k].name) };
    }).filter(Boolean);
  }
  const quayTalk = (p) => { if (p.type === 'harbor' && p.kind < 4) carving(PEOPLE[p.kind], p.ring, p.x, p.z, 'quay'); };
  // ---------------------------------------------------------------- the capitals (world/cities.js, game/conquest.js)

  // ---------------------------------------------------------------- the outposts of the third ring (world/outposts.js): small cities, each with one ward, that are held by whoever took them last
  let hereOut = null, outT = 0; const outMen = new Map(), steamAt = new Map(), felt = new WeakMap(); // about you; its guards; when a boiler blew off; which step each capital's war has been told of
  const hereWalls = () => hereCity || hereOut, SORT = { station: 'a pumping station', fort: 'a rail fort' };
  const outLook = (o, p) => { const w = warOf(o); return p.kind === 'bars' && gatesOf(o)(p.id) ? 'bars_down' : p.kind === 'mast' && w.done.includes(p.id) ? 'mast_down' : p.kind === 'valve' && w.done.includes(p.id) ? 'valve_shut' : p.kind === 'beacon' && w.won.length ? 'won' : p.kind; };
  const outBeds = () => allOutposts().filter((o) => isTaken(player.state.outposts, o.id)).map((o) => { const p = partOf(o, 'bunk'); return { id: `${o.id}:bunk`, type: 'bed', x: p.x, y: p.y + 0.5, z: p.z, rot: 0 }; });
  const locked = (f) => /^outpost/.test(f.key || '') && !isTaken(player.state.outposts, f.key);
  function seeOutpost(o) { const s = player.state.outposts; if (s.seen.includes(o.id)) return false; s.seen.push(o.id); mapHud?.markDirty?.(); scheduleSave(); return true; }
  function frameOut(dt) {
    const x = F[CX], z = F[CZ], was = hereOut, s = player.state.outposts;
    if ((outT -= dt) <= 0) { outT = 0.7; for (const o of outpostsNear(x, z, 260)) if (seeOutpost(o)) { playSfx('mana', 0.6); player.showLoot(`⚑ ${o.name}, ${SORT[o.kind]}, on your map`, 3.5); } }
    hereOut = hereCity ? null : outpostAt(x, z, 85); if (hereOut !== was) outMen.clear(); const o = hereOut; if (!o) return;
    const w = (s.wars[o.id] ||= freshWar()), fell = standGuard(o, w, outMen, x, z, (g) => spawnDynMob(g.mob, o.x + g.u, o.z + g.v, 3, `${o.id}:${g.id}`, g.stars), F[TIME]);
    if (fell.length) { takeOutpost(o, w); scheduleSave(); }
  }
  // its guards are down and its work is stopped: it is yours, for good
  function takeOutpost(o, w) {
    const [ward] = o.wards, left = holds(w, ward).length, todo = undone(w, ward).length; if (w.won.length) return;
    if (left || todo) { const jobs = o.kind === 'fort' ? 'pull down the signal mast' : `shut ${todo} valve${todo > 1 ? 's' : ''}`; player.setStatus(`${o.name}: ${[left && `${left} of its guards left`, todo && jobs].filter(Boolean).join(', ')}`, 3); return; }
    w.won.push(ward.id); player.setStatus('', 0); seeOutpost(o); mapHud?.markDirty?.(); outDraw.again(); playSfx('mana', 1.4); const n = takenOf(player.state.outposts, o.civ), step = stepOf(n), c = cityOf(o.civ);
    const next = n % STEP_OF === 0 && n / STEP_OF === step ? `${n} taken. ${c.name}: ${STEPS[step].replace(/^\w/, (l) => l.toLowerCase())}` : step < 4 ? `${STEP_OF - n % STEP_OF} more and ${c.name} will feel it` : '';
    player.showLoot(`⚑ ${o.name} is yours. Its bunk is a bed for you, and its strongbox is unlocked${next ? ` · ${next}` : ''}`, 7); if (step) feelLoss(c); scheduleSave();
  }
  // what a capital has lost with its outposts (conquest.js)
  function feelLoss(c) {
    const step = stepOf(takenOf(player.state.outposts, c.civ)), w = player.state.cities[c.civ]; if (!step) return; if (!w) { player.state.cities[c.civ] = freshWar(); mapHud?.markDirty?.(); return feelLoss(c); }
    if (felt.get(w) === step) return; felt.set(w, step); if (weaken(c, w, step)) scheduleSave();
  }
  const outNode = (o, p) => {
    const w = warOf(o), won = !!w.won.length, node = { id: `${o.id}:${p.id}`, type: 'city', part: p, hp: 1, maxHp: 1 }, say = (name, hint, more) => ({ ...node, id: `${node.id}:${hint}`, name, hint, ...more });
    if (p.kind === 'bunk') return won ? { ...node, type: 'bed', name: 'Garrison Bunk', building: outBeds().find((b) => b.id === node.id) } : say('Garrison Bunk', 'Yours to sleep in once the place is taken');
    if (p.kind === 'valve') return say('Well Valve', w.done.includes(p.id) ? 'Shut' : '[E] Shut the Valve · the boiler will blow off steam');
    if (p.kind === 'mast') return say('Signal Mast', w.done.includes(p.id) ? 'It will pass no more word' : '[E] Pull It Down');
    const G = o.gates[p.id], hp = G.hp - (w.hurt[p.id] || 0); return { ...say(G.name, 'Beat it down', { hp, maxHp: G.hp }), id: node.id };
  };
  function useOut(o, p) {
    const w = warOf(o), at = [p.x, p.y + 1.2, p.z]; if (w === NO_WAR) return;
    if (p.kind === 'bars') { player.setStatus('It is barred from within. Beat it down: blunt weapons and shells do most', 2.6); return; } if (w.done.includes(p.id) || !['valve', 'mast'].includes(p.kind)) return;
    w.done.push(p.id); rouse(o, p.x, p.z, 60); outDraw.again(); patchShadow(`${o.id}:${p.id}`, p.x, p.y + 8, p.z, 30);
    if (p.kind === 'valve') {
      const b = o.parts.find((q) => q.kind === 'boiler'); steamAt.set(o.id, F[TIME]); playSfx('clunk', 1, at); playSfx('steam', 2, [b.x, b.y + 4, b.z]); let n = 0;
      for (const m of dynMobs) if (!m.dead && hypot(m.x - b.x, m.z - b.z) < VENT.reach) { m.stun = VENT.stun * 0.6; n++; }
      if (n) player.setStatus('💨 Steam bursts from the boiler, and staggers those beside it', 2.4);
    } else { playSfx('erupt', 1.8, at); playSfx('setmetal', 1.6, at); }
    takeOutpost(o, w); scheduleSave(); hudUI.sync();
  }
  function outFires(day) {
    const o = hereOut; if (!o) return; const w = warOf(o), WARM = [2.3, 1.35, 0.55, 0.05], blew = F[TIME] - (steamAt.get(o.id) ?? -99), idle = w.done.length >= 3;
    for (const p of o.parts) {
      if (p.kind === 'lamp' && day < 0.5) fires.light(p.x, p.y + 6, p.z, 20, WARM, 1 - day * 2); else if (p.kind === 'hut') fires.light(p.x, p.y + 2.8, p.z, 7, WARM, 0.7);
      else if (p.kind === 'boiler') {
        const [sx, sz] = outOf(p, 0, -2.8), [vx, vz] = outOf(p, 0, 0.9); if (!idle) { const [fx, fz] = outOf(p, 0, 4.4); fires.light(fx, p.y + 1.6, fz, 9, [3, 1.1, 0.25, 0.06], 0.9); fires.add(sx, p.y + 14.2, sz, 0.7, 0.5, { seed: p.x % 7, on: 0, smoke: 1.2 }); }
        if (blew < 4) fires.add(vx, p.y + 5.2, vz, 1.6, 0.9, { seed: F[TIME] % 5, on: 0, smoke: 2.2 });
      }
    }
  }
  let cityT = 0, hereCity = null; // the one whose walls are near enough to walk into
  const NO_WAR = freshWar(), warOf = (c) => (c.type === 'outpost' ? player.state.outposts.wars[c.id] : player.state.cities[c.civ]) || NO_WAR, gateKeys = new Map(), posts = new Map();
  function gatesOf(c) { let f = gateKeys.get(c); if (!f) gateKeys.set(c, f = c.type === 'outpost' ? (id) => isOpen(c, warOf(c), id) || warOf(c).done.includes(id) : (id) => isOpen(c, warOf(c), id)); return f; }
  const wallD = (x, y, z) => (hereCity ? cityD(hereCity, x, y, z, gatesOf(hereCity)) : hereOut ? hereOut.depth(x, y, z, gatesOf(hereOut)) : -1e3);
  // a bunk in every ward you hold is as good as a bed of your own
  const cityBeds = () => Object.keys(player.state.cities).map(cityOf).filter(Boolean).flatMap((c) => c.wards.filter((w) => w.bunk && warOf(c).won.includes(w.id)).map((w) => { const p = partOf(c, w.bunk); return { id: `${c.id}:${p.id}`, type: 'bed', x: p.x, y: p.y + 0.5, z: p.z, rot: 0 }; }));
  const gunYaw = new Map(), gunCd = new Map(), ventAt = new Map(); // by part id: which way a gun points, when it may fire again; when a vent was opened
  const alive = (id) => { const m = posts.get(id); return m && !m.dead && m.mobId ? m : null; }, marshalOf = () => alive('marshal'), heliarchOf = () => alive('heliarch'), keeperOf = () => alive('keeper'), elderOf = () => alive('elder');
  // Gravendeep's lamps: those you have lit, those of wards you hold, and in the vault all that the Gatekeeper has not put out
  const snuffed = new Set(), isLamp = (p) => p.kind in LAMPS, burns = (c, p) => { const w = warOf(c); return p.kind === 'brazier' ? !snuffed.has(p.id) : !p.id || w.done.includes(p.id) || w.won.includes(p.ward); };
  const GRAVEN = { desk: 'lectern', bunk: 'cot', beacon: 'flame', bars: 'gatestone' };
  const gravenLook = (c, p) => { const w = warOf(c); return isLamp(p) ? (burns(c, p) ? `${p.kind}_lit` : p.kind) : p.id === 'rubble' ? 'rubble' : p.id === 'vault-desk' ? (w.won.includes('vault') ? 'lectern' : 'cradle') : p.kind === 'beacon' && w.won.includes(p.ward) ? 'flame_won' : p.kind === 'deadgate' && w.won.includes('vault') ? 'livegate' : p.kind === 'stele' && w.done.includes(p.id) ? 'stele_read' : GRAVEN[p.kind] || p.kind; };
  // Elderbough: what is healed is green and lit, and what is not is grey. Its houses go by the nearest heart-tree
  const cordsUp = new Set(), healedAt = (c, x, z, r) => c.wards.some((k) => k.spring && warOf(c).won.includes(k.id) && (([p]) => hypot(p.x - x, p.z - z) < r)([partOf(c, k.desk)])), quarter = (p) => (p.u < -66 ? 'market' : p.v < -66 ? 'weavers' : p.v > 66 ? 'choir' : p.u > 90 ? 'nursery' : 'heart');
  const groveLook = (c, p) => { const w = warOf(c), well = w.won.includes(p.ward || quarter(p)); switch (p.kind) { case 'treehome': case 'longhall': return well ? p.kind : `${p.kind}_sick`; case 'lamp': return well ? 'glowpod' : 'glowpod_dim'; case 'hearttree': return well ? 'hearttree_well' : p.kind; case 'knot': return w.done.includes(p.id) || well ? 'knot_cut' : p.kind; case 'cord': return cordsUp.has(p.id) ? 'cord_grown' : p.kind; case 'bunk': return 'mossbed'; case 'desk': return well ? 'seedbed' : 'seedbed_full'; case 'bars': return p.id === 'heart' ? 'barkdoor' : 'thorns'; default: return p.kind; } };
  const cityLook = (c, p) => { if (c.delved) return gravenLook(c, p); if (c.civ === 'east') return groveLook(c, p); const w = warOf(c), up = gatesOf(c); return p.kind === 'eye' ? (w.done.includes(p.id) || up(p.gate) ? 'eye_lit' : 'eye') : p.kind === 'lift' ? (up(p.gate) ? 'lift_on' : 'lift') : p.kind === 'bridge' ? (up('bridge') ? 'bridge_on' : 'bridge') : p.kind === 'bars' && c.civ === 'south' ? 'pane' : p.kind === 'beacon' ? (w.won.includes(p.ward) ? 'won' : p.kind) : (p.kind === 'furnace' || p.kind === 'breaker') && (w.done.includes(p.id) || w.won.includes(p.ward)) ? `${p.kind}_off` : p.kind; };
  function frameCity(dt) {
    const x = F[CX], z = F[CZ]; hereCity = citiesNear(x, z, CITY_HALF * 1.5 + 60)[0] || null; const c = hereCity; if (!c) { posts.clear(); lamps = []; ride = null; water = 0; heldT = 0; return; }
    if (!player.state.cities[c.civ]) {
      if (max(abs(x - c.x), abs(z - c.z)) > CITY_HALF + 45) return;
      player.state.cities[c.civ] = freshWar(); mapHud?.markDirty?.(); scheduleSave(); playSfx('mana');
      player.showLoot(`♜ ${c.name}, ${c.title}, on your map`, 4.5);
    }
    feelLoss(c); const w = warOf(c), fell = standGuard(c, w, posts, x, z, (g, ward) => { const m = spawnDynMob(g.mob, c.x + g.u, c.z + g.v, 3, `${c.id}:${g.id}`, g.stars); if (m) { if (ward.up) { m.base = c.y + ward.up; m.y = m.base + m.hoverY; } if (g.name) m.name = g.name; if (g.still) { m.still = true; m.yaw = 0; } } return m; }, F[TIME], F[CY] - EYE - c.y);
    const M = MASTERS_SAY[c.civ], master = alive(M.id), line = master ? lineOf(master) : -1; if (line >= 0) hudUI.speak(M.who, M.says[line]);
    for (const g of fell) { if (g.id === M.id) hudUI.speak(M.who, M.says[5], 9); const ward = c.wards.find((q) => q.guard.includes(g)), left = holds(w, ward).length; player.setStatus(left ? `${ward.name}: ${left} of its garrison left` : ward.id === c.prize.last ? BOSS[c.civ].fell : `${ward.name} has no defenders left. ${c.civ === 'east' ? 'Heal its heart-tree' : 'Take its command post'}`, 3); scheduleSave(); }
    const boss = marshalOf(); if (boss && stepMarshal(boss, dt) === 'lock') {
      player.setStatus('🔒 The Marshal locks his armour! Draw him to a steam vent and open it', 4); playSfx('klaxon', 1.2, [boss.x, boss.y + 2, boss.z]);
      for (const s of [-1, 1]) { const t = spawnDynMob('shield_trooper', c.x + s * 9, c.z - 32, 3, `${c.id}:called`, 0); if (t) t.aggro = true; }
    }
    frameGuns(c, w); if (c.civ === 'south') frameLight(c, w, dt); if (c.delved) frameDark(c, w, dt); if (c.civ === 'east') frameGrove(c, w, dt);
  }
  // ---- Elderbough: the water you carry, the song, what goes under the ground, and the Elder with its cords. water: seconds it has left
  let water = 0, waterHp = 0, heldT = 0, dirgeT = 3; const cordHurt = new Map();
  function frameGrove(c, w, dt) {
    const x = F[CX], z = F[CZ], hp = player.state.health; heldT = max(0, heldT - dt);
    if (water > 0) {
      const was = water; water = max(0, water - dt - (hp < waterHp - 1.5 ? DRAWN.spills : 0)); const step = water < 10 ? 2 : 5; if (hp < waterHp - 1.5 && water) player.setStatus('💧 Some of it spills', 1); else if (ceil(water / step) !== ceil(was / step) && water) player.setStatus(`💧 Living water: ${ceil(water)} s before it goes flat`, 1.6);
      if (!water) player.setStatus('💧 The water has gone flat. Draw it fresh', 3);
    }
    waterHp = hp; const calm = (m) => healedAt(c, m.x, m.z, HEALED.reach), own = dynMobs.filter((m) => m.spawnerId?.startsWith(c.id));
    if (hp > 0 && healedAt(c, x, z, HEALED.reach) && hp < player.state.maxHealth) player.state.health = min(player.state.maxHealth, hp + HEALED.hp * dt);
    const on = chorus(own, dt, calm); if ((dirgeT -= dt) <= 0) { dirgeT = 3.2 + Math.random(); const s = on[0]; if (s) playSfx('dirge', 0.9, [s.x, s.y + 1.6, s.z]); }
    for (const m of own) if (m.special === 'burrows' && !m.dead) {
      const d = hypot(m.x - x, m.z - z), high = abs(F[CY] - EYE - m.y) > 2.5, did = burrow(m, high ? 99 : d, dt, calm(m)); if (did) playSfx(did === 'grabs' ? 'erupt' : 'rummage', did === 'grabs' ? 1.6 : 0.8, [m.x, m.y, m.z]);
      if (did === 'grabs' && canBeSeen()) { heldT = ROOTS.holds; m.swingT = m.swingDur = 0.42; player.takeDamage(m.dmg, '🌱 Roots burst from the ground and hold you!', m.atk); playSfx('hurt'); }
    }
    const b = elderOf(); if (!b) { cordsUp.clear(); return; } const four = cityParts(c).filter((p) => p.kind === 'cord'), did = stepElder(b, dt, cordsUp.size);
    if (did === 'roots') { for (const p of four) { cordsUp.add(p.id); cordHurt.delete(p.id); } player.setStatus('🌳 The Elder takes root and mends! Cut three of the cords that feed it', 4.5); playSfx('erupt', 2, [b.x, b.y + 1, b.z]); for (const s of [-1, 1]) { const m = spawnDynMob('root_strangler', c.x + 12 + s * 8, c.z + s * 14, 3, `${c.id}:called`, 0); if (m) m.aggro = true; } }
    else if (did === 'torn') { player.setStatus('🪓 It is torn from its roots! Strike now', 3.5); playSfx('erupt', 2, [b.x, b.y + 2, b.z]); }
  }
  // a blow at one of its knots or cords. They want an edge, or fire
  function hitRoot(c, p, dmg, type) {
    const w = warOf(c), at = [p.x, p.y + 1, p.z], took = dmg * (BURNS_ROOT[type] ?? 0.7);
    if (p.kind === 'cord') {
      if (!cordsUp.has(p.id)) return false; const left = CORD - (cordHurt.get(p.id) || 0) - took; playSfx('build', 1.2, at); if (left > 0) { cordHurt.set(p.id, CORD - left); player.setStatus(`Feeding Cord: ${ceil(left)}/${CORD}`, 1); return true; }
      cordsUp.delete(p.id); cordHurt.delete(p.id); playSfx('erupt', 1.4, at); const n = cordsUp.size - ELDER.left; if (n > 0) player.setStatus(`🪓 The cord parts. ${n} more`, 2); return true;
    }
    if (groveLook(c, p) !== 'knot') return false; const r = cutKnot(w, p.id, took); if (!r) return false; playSfx('build', 1.2, at); rouse(c, p.x, p.z, 30);
    if (r.cut) { const ward = wardOf(c, p.ward), n = undone(w, ward).length; playSfx('erupt', 1.4, at); player.showLoot(n ? `🪓 The knot parts. ${n} still choke${n > 1 ? '' : 's'} the heart-tree` : `🪓 The last knot parts. ${ward.name} is ready for living water`, 3.5); } else player.setStatus(`Blight-Knot: ${ceil(r.left)} left`, 1);
    scheduleSave(); return true;
  }
  const waterFrom = (c, p) => c.wards.find((k) => k.id === p.ward)?.spring;
  function groveNode(c, p, w, say) {
    const ward = c.wards.find((k) => k.id === p.ward), G = p.kind === 'bars' && c.gates[p.id];
    if (p.kind === 'spring') return say('Living Spring', water > DRAWN.lasts - 3 ? 'Your hands are full of it' : `[E] Draw Living Water · it keeps ${DRAWN.lasts} s, less if you are struck`);
    if (p.kind === 'knot') return say('Blight-Knot', groveLook(c, p) === 'knot' ? 'It chokes the heart-tree. Cut it, or burn it' : 'Cut through'); if (p.kind === 'cord') return say('Feeding Cord', cordsUp.has(p.id) ? 'The Elder drinks through it. Cut it' : 'Cut through');
    if (p.kind === 'hearttree') { const n = undone(w, ward).length, left = holds(w, ward).length; return say(`Heart-Tree · ${ward.name}`, w.won.includes(ward.id) ? 'Healed. It heals who stands under it' : n ? `Choked by ${n} blight-knot${n > 1 ? 's' : ''}` : left ? `The blighted still hold this quarter: ${left} left` : water > 0 ? '[E] Pour the Living Water' : 'It wants living water, fresh from a spring'); }
    if (G?.asks && !gatesOf(c)(p.id)) return say(G.name, `${ceil(G.hp - (w.hurt[p.id] || 0))}/${G.hp} · ${water > 0 ? '[E] Give it the living water' : player.countItem('spirit_dew') >= DRAWN.dew ? `[E] Offer ${DRAWN.dew} ${ITEMS.spirit_dew.name}` : `It parts for living water or ${DRAWN.dew} ${ITEMS.spirit_dew.name}`}, or cut or burn a way`);
    return null;
  }
  // true: dealt with
  function useGrove(c, w, p, at) {
    if (p.kind === 'spring') { water = DRAWN.lasts; waterHp = player.state.health; playSfx('rummage', 0.6, at); player.setStatus(`💧 Living water in your hands. It keeps for ${DRAWN.lasts} seconds`, 3); return true; }
    if (p.kind === 'bars' && c.gates[p.id].asks) {
      if (gatesOf(c)(p.id)) return true; if (water > 0) water = 0; else if (player.hasIngredients({ spirit_dew: DRAWN.dew })) player.consumeIngredients({ spirit_dew: DRAWN.dew }); else { player.setStatus(`It parts for living water, or ${DRAWN.dew} ${ITEMS.spirit_dew.name}`, 2.5); return true; }
      w.open.push(p.id); delete w.hurt[p.id]; liftGate(c, p.id); playSfx('mend', 1, at); player.showLoot(`🌿 ${c.gates[p.id].name} draw${p.id === 'gate' ? 's' : ''} back for you`, 3); return true;
    }
    if (p.kind === 'knot' || p.kind === 'cord') return true; if (p.kind !== 'hearttree') return false;
    const ward = wardOf(c, p.ward), n = undone(w, ward).length, left = holds(w, ward).length; if (w.won.includes(ward.id)) return true;
    if (n || left || !water) { player.setStatus(n ? `🌳 ${n} blight-knot${n > 1 ? 's' : ''} still choke${n > 1 ? '' : 's'} it` : left ? `⚔️ ${left} of the blighted still hold ${ward.name}` : `💧 Bring it living water${waterFrom(c, p) ? ' from the nearest spring' : ''}`, 2.6); return true; }
    water = 0; playSfx('mend', 2, at); return false;
  }
  // ---- the dark in Gravendeep: it wears down whoever stands in it without a flame, and hides what is at home there
  let lamps = [], darkT = 0, hushT = 6; const misT = new Map(); // by door: when it was told a wrong name
  const flameNear = (x, y, z) => (torchAt.on && hypot(x - F[CX], z - F[CZ]) < FLAME && abs(y - F[CY]) < 6) || lightOrbs.some((o) => hypot(o.x - x, o.y - y, o.z - z) < FLAME + 2);
  const shaded = (m, t) => { const b = isBelow(hereCity, m.x, m.y, m.z); return shroud(m, !b || inLamp(lamps, m.x, m.y, m.z), flameNear(m.x, m.y, m.z), t); };
  const callDead = (c, up, spots) => { for (const [x, z] of spots) { if (cityD(c, x, c.y + up + 0.9, z, gatesOf(c)) > -0.6) continue; const m = spawnDynMob('wraith', x, z, 3, `${c.id}:called`, 0); if (m) { if (up) m.base = c.y + up; m.y = c.y + up + m.hoverY; m.aggro = true; } } };
  function frameDark(c, w, dt) {
    lamps = cityParts(c).filter((p) => isLamp(p) && burns(c, p)).map((p) => ({ x: p.x, y: p.y + 1.5, z: p.z, reach: LAMPS[p.kind] }));
    const x = F[CX], y = F[CY], z = F[CZ], down = y < c.y - 6 && isBelow(c, x, y, z), dark = down && canBeSeen() && !inLamp(lamps, x, y, z) && !flameNear(x, y, z);
    if (!dark) darkT = max(0, darkT - dt * 3); else {
      const was = darkT; darkT += dt; if (was < 0.8 && darkT >= 0.8) player.setStatus('🌑 The dark closes in. Carry a flame, or light a lamp', 3);
      if (darkT > DARK.grace) { darkT -= DARK.every; player.takeDamage(DARK.dmg, '🌑 The dark is eating at you!', 'dark'); playSfx('whisper', 1); }
    }
    if (down && (hushT -= dt) <= 0) { hushT = 9 + Math.random() * 16; const a = Math.random() * TAU; playSfx(Math.random() < 0.25 ? 'toll' : 'whisper', 0.35, [x + sin(a) * 9, y, z + cos(a) * 9]); }
    const b = keeperOf(), four = cityParts(c).filter((p) => p.kind === 'brazier'); if (!b) { snuffed.clear(); return; }
    const did = stepKeeper(b, dt, four.filter((p) => burns(c, p)).length);
    if (did === 'dark') { for (const p of four) snuffed.add(p.id); player.setStatus('🌑 The Gatekeeper draws the dark about him! Light three of the braziers again', 4.5); playSfx('toll', 1.6, [b.x, b.y + 3, b.z]); callDead(c, b.base - c.y, [[b.x + 9, b.z + 4], [b.x - 9, b.z + 4]]); } else if (did === 'bared') { player.setStatus('🔥 The dark is torn off him! Strike now', 3.5); playSfx('kindle', 2, [b.x, b.y + 2, b.z]); }
  }
  // what is said of its stones, rings, mouths and lamps, and what they do
  function gravenNode(c, p, w, say) {
    if (isLamp(p)) return say(p.kind === 'greatlamp' ? 'Great Lamp' : p.kind === 'brazier' ? 'Brazier' : 'Soul-Lamp', burns(c, p) ? 'It holds back the dark' : torchAt.on ? '[E] Light it from your torch' : `[E] Light it with 1 ${ITEMS.mana_shard.name}, or bring a torch`);
    if (p.kind === 'deadgate') return say('The First Gate', w.won.includes('vault') ? 'It is awake, and leads nowhere yet' : 'Dead stone');
    if (!p.door) return null; const L = LORDS[p.door], up = gatesOf(c)(p.door), k = ringAt(w, p.door);
    if (p.kind === 'stele') return w.done.includes(p.id) ? say(L.lords[p.lord][0], `“${L.lords[p.lord][1]}”`) : say('Stone of the Dead', '[E] Read it');
    if (p.kind === 'namering') return say('Ring of Names', up ? 'It is still' : k === null ? 'It turns to names you have read on the stones of the dead near by' : `It stands at ${L.lords[k][0]}${known(w, p.door).length > 1 ? ' · [E] Turn' : ''}`);
    return say('The Mouth', up ? 'It has nothing more to ask' : F[TIME] - (misT.get(p.door) ?? -99) < MISCALLED ? 'It will not speak to you' : `“${L.asks}”${k === null ? '' : ` · [E] Say “${L.lords[k][0]}”`}`);
  }
  function useGraven(c, w, p, at) {
    if (isLamp(p)) {
      if (burns(c, p)) return; if (!torchAt.on) { if (!player.hasIngredients({ mana_shard: 1 })) { player.setStatus('It wants a flame: a torch in your hand, or a Mana Shard', 2.5); return; } player.consumeIngredients({ mana_shard: 1 }); }
      playSfx('kindle', 1.4, at); if (p.kind === 'brazier') { snuffed.delete(p.id); return; } w.done.push(p.id); if (p.kind !== 'greatlamp') return;
      const n = undone(w, wardOf(c, 'deep')).length; rouse(c, p.x, p.z, 45); player.showLoot(n ? `🔥 The dark draws back. ${n} great lamp${n > 1 ? 's' : ''} still cold` : '🔥 All three burn. What falls in the deep city now stays down', 3.5); return;
    }
    if (!p.door || gatesOf(c)(p.door) && p.kind !== 'stele') return; const L = LORDS[p.door];
    if (p.kind === 'stele') { if (!w.done.includes(p.id)) w.done.push(p.id); playSfx('rummage', 0.7, at); player.setStatus(`🪦 ${L.lords[p.lord][0]}: “${L.lords[p.lord][1]}”`, 6); return; }
    if (p.kind === 'namering') { const k = turnRing(w, p.door); if (k !== null) { playSfx('clunk', 0.8, at); player.setStatus(`The ring stands at ${L.lords[k][0]}`, 2); } return; }
    if (F[TIME] - (misT.get(p.door) ?? -99) < MISCALLED) return; const was = speakName(w, p.door); if (!was) { player.setStatus('You have no name to give it. Read the stones of the dead', 3); return; }
    if (was === 'open') { playSfx('toll', 1.6, at); liftGate(c, p.door); player.showLoot(`🗝️ “${L.lords[L.answer][0]}.” ${c.gates[p.door].name} opens`, 4); return; }
    misT.set(p.door, F[TIME]); playSfx('whisper', 2, at); player.takeDamage(10, '🌑 That is not the name. The dead have heard you!', 'dark'); const [a, b] = [outOf(p, 5, 6), outOf(p, -4, 7)]; callDead(c, p.up, [a, b]); rouse(c, p.x, p.z, 40);
  }
  const BOSS = { east: { fell: '👑 The Hollow Elder has fallen. A seed lies in the heart of the tree', stands: 'The Elder holds the heart of the tree', desk: 'The Seedbed', plans: 'What the Communion knew is yours', icon: '✨' }, west: { fell: '👑 The last Gatekeeper has fallen. The Keystone lies in its cradle', stands: 'The Gatekeeper holds the vault', desk: 'The Keystone’s Cradle', plans: 'The theorems of the Conclave are yours', icon: '🌀' }, north: { fell: '👑 The Marshal has fallen. The silo’s console is yours to use', stands: 'The Marshal holds the silo', desk: 'Launch Console', plans: 'The Dominion’s plans are yours', icon: '🚀' }, south: { fell: '👑 The Heliarch has fallen. The Star Lens lies in its cradle', stands: 'The Heliarch holds the summit', desk: 'The Lens Cradle', plans: 'The charts of the Lattice are yours', icon: '🌌' } };
  // ---- the light in Meridian: traced afresh when a mirror is turned; it burns what stands in it, and lights eyes
  let rays = [], raysKey = '', beamParts = [], searT = 0, flash = null; const mirrorYaw = new Map(), sunAt = new Map();
  const beamPart = (c, x, y, z, yaw, len) => { const out = [], dx = sin(yaw), dz = cos(yaw); let a = 0; for (; a + 8 <= len; a += 8) out.push({ kind: 'beam', x: x + dx * a, y, z: z + dz * a, yaw, turn: 0, city: c }); for (; a < len; a++) out.push({ kind: 'beam1', x: x + dx * a, y, z: z + dz * a, yaw, turn: 0, city: c }); return out; };
  function layLight(c, w) {
    const key = `${c.id}${JSON.stringify(w.turns)}${w.open.length},${w.done.length},${w.won.length}`; if (key === raysKey) return; raysKey = key;
    rays = trace(c, w.turns, gatesOf(c)); beamParts = rays.flatMap((q) => q.legs.flatMap(([x0, z0, x1, z1]) => beamPart(c, x0, c.y + q.up + BEAM_Y, z0, Math.atan2(x1 - x0, z1 - z0), hypot(x1 - x0, z1 - z0))));
    for (const q of rays) if (q.lit && !w.done.includes(q.lit)) lightEye(c, w, partOf(c, q.lit));
  }
  function lightEye(c, w, p) {
    const was = gatesOf(c)(p.gate); w.done.push(p.id); playSfx('glint', 2, [p.x, p.y + 1.6, p.z]); scheduleSave(); const G = c.gates[p.gate], up = gatesOf(c)(p.gate);
    player.showLoot(up || was ? `🔆 The eye is lit. ${G.name} ${p.gate === 'door' ? 'opens' : p.gate === 'bridge' ? 'bears your weight' : 'will carry you'}` : `🔆 The eye is lit, but ${G.name.replace(/^The/, 'the')} answers only to ${wardsLeft(c, w, G)}`, 4); if (up && !was && p.gate === 'door') liftGate(c, 'door');
  }
  const wardsLeft = (c, w, G) => `who holds ${G.needs.filter((q) => !w.won.includes(q)).map((q) => c.wards.find((k) => k.id === q).name.replace(/^The/, 'the')).join(' and ')}`;
  const mirrorTo = (p, w) => standsAt(p, w.turns) * PI / 4;
  function frameLight(c, w, dt) {
    if (w === NO_WAR) return; layLight(c, w); const up = F[CY] - EYE;
    for (const p of cityParts(c)) if (p.kind === 'mirror') { const to = mirrorTo(p, w), at = mirrorYaw.get(p.id) ?? to; let d = (to - at) % PI; if (d < 0) d += PI; mirrorYaw.set(p.id, d < 0.02 ? to : at + min(d, dt * 3.4)); }
    for (const m of dynMobs) if (!m.dead && (m.special === 'veil' || m.special === 'mirror') && inLight(c, rays, m.x, m.y + 1, m.z, 0.5 + m.r * 0.5)) { m.exposed = 1.5; if (m.special === 'veil') m.shown = 1.5; }
    if ((searT -= dt) <= 0) {
      searT = 0.5; if (canBeSeen() && inLight(c, rays, F[CX], up + 0.5, F[CZ], 0.45)) { player.takeDamage(7, '🔆 The beam burns you! Step out of the light', 'fire'); playSfx('hurt'); }
      for (const m of dynMobs) if (!m.dead && m.aggro && inLight(c, rays, m.x, m.y + 1, m.z, 0.4 + m.r * 0.4)) m.hp = max(1, m.hp - strike(m, 16, 'fire').dmg);
    }
    const b = heliarchOf(); if (b && stepHeliarch(b, dt) === 'split') {
      player.setStatus('🔆 The Heliarch hides among his images! Throw the sun on him from a sun-glass', 4); playSfx('glint', 2, [b.x, b.y + 2, b.z]); b.x = c.x + (Math.random() - 0.5) * 30; b.z = c.z + 8 + Math.random() * 12;
      for (const [u, v] of [[-14, -12], [14, -12], [0, 19]]) { const m = spawnDynMob('sun_image', c.x + u, c.z + v, 1, `${c.id}:image`, 0); if (m) { m.base = b.base; m.aggro = true; } }
    }
    if (flash && F[TIME] > flash.until) flash = null;
  }
  // a sun-glass on the summit throws the sun where you look
  function throwSun(c, p) {
    const dx = F[FX], dz = F[FZ], l = hypot(dx, dz) || 1, x = p.x, z = p.z, hit = sunStrikes(dynMobs.filter((m) => abs(m.y - p.y) < 5), x, z, dx, dz); sunAt.set(p.id, F[TIME]); let real = null, broke = 0;
    for (const m of hit) if (m.mobId === 'heliarch') real = [m, sear(m)]; else if (m.mobId === 'sun_image') { m.hp = 0; m.dead = true; broke++; } else { m.stun = 3; m.exposed = 3; m.aggro = true; }
    flash = { until: F[TIME] + GLASS.lasts, parts: beamPart(c, x, p.y + 2.2, z, Math.atan2(dx / l, dz / l), GLASS.reach) }; mirrorYaw.set(p.id, Math.atan2(dx, dz)); playSfx('glint', 2, [x, p.y + 2, z]);
    player.setStatus(real ? (real[1] ? '🔆 The sun burns his halo away! Strike now' : '🔆 The sun staggers him') : broke ? `🔆 ${broke > 1 ? `${broke} images burst` : 'An image bursts'}. That was not he` : '🔆 The sun strikes nobody', 3);
  }
  // riding a lift: up or down its shaft at an even pace, and nothing else to do meanwhile
  let ride = null;
  const partYaw = (p) => (p.yaw !== undefined ? p.yaw : p.kind === 'barrel' ? gunYaw.get(p.id) || 0 : p.kind === 'mirror' || p.kind === 'sunglass' ? mirrorYaw.get(p.id) ?? (p.kind === 'mirror' ? p.first * PI / 4 : 0) : undefined);
  // the guns on their mounts: manned, they fire at you; once the ward is yours, at your enemies
  const canBeSeen = () => !dev.fly && !dev.noclip && !dev.god && calmTimer <= 0 && !menu;
  function frameGuns(c, w) {
    for (const p of cityParts(c)) {
      if (p.kind !== 'barrel' || hypot(p.x - F[CX], p.z - F[CZ]) > 90) continue;
      const y = c.y + 2.15, ready = F[TIME] >= (gunCd.get(p.id) || 0);
      if (w.won.includes(p.ward)) {
        const n = bolts.length; if (!ready || !fireAt(p.x, y, p.z, 48, 3.2, 60, { life: 1.2, dmg: 70, dmgType: 'ballistic', mat: 18 })) continue;
        const b = bolts[n]; gunYaw.set(p.id, Math.atan2(b.vx, b.vz)); gunCd.set(p.id, F[TIME] + 0.9); playSfx('cannon', 1.6, [p.x, y, p.z]); continue;
      }
      const ward = c.wards.find((q) => q.id === p.ward), crew = posts.get(ward.guard.find((g) => g.still)?.id);
      if (!crew || crew.dead || !crew.mobId || crew.stun > 0 || hypot(crew.x - p.x, crew.z - p.z) > 7) continue;
      const dx = F[CX] - p.x, dy = F[CY] - 0.3 - y, dz = F[CZ] - p.z, d = hypot(dx, dy, dz); if (d > 52 || d < 4 || !canBeSeen() || !crew.aggro && d > 40) continue;
      const f = 3.2 / d; if (cityBars(c, p.x + dx * f, y + dy * f, p.z + dz * f, F[CX], F[CY], F[CZ], gatesOf(c))) continue;
      gunYaw.set(p.id, turnTo(gunYaw.get(p.id) || 0, Math.atan2(dx, dz), 0.2)); crew.aggro = true; if (!ready) continue;
      gunCd.set(p.id, F[TIME] + 1.7); playSfx('cannon', 1.8, [p.x, y, p.z]);
      const t = d / 34 * 0.5, ax = dx + F[VX] * t, az = dz + F[VZ] * t, l = hypot(ax, dy, az), v = 34; gunYaw.set(p.id, Math.atan2(ax, az));
      combatAI.enemyBolts.push({ x: p.x + ax / l * 3.2, y: y + dy / l * 3.2, z: p.z + az / l * 3.2, vx: ax / l * v, vy: dy / l * v, vz: az / l * v, dmg: 34, dmgType: 'ballistic', life: 1.8, src: 'the ward’s gun', mat: 20 });
    }
  }
  // what is said of the thing looked at in a city, and what it does
  const cityNode = (c, p) => {
    const w = warOf(c), node = { id: `${c.id}:${p.id}`, type: 'city', part: p, hp: 1, maxHp: 1 }, say = (name, hint, more) => ({ ...node, id: `${node.id}:${hint}`, name, hint, ...more }), up = gatesOf(c);
    const ward = c.wards.find((q) => q.id === p.ward), won = !!ward && w.won.includes(ward.id), left = ward ? holds(w, ward).length : 0;
    if (p.kind === 'bunk') return won ? { ...node, type: 'bed', name: c.civ === 'east' ? 'Moss Bed' : 'Garrison Bunk', building: cityBeds().find((b) => b.id === node.id) } : say(c.civ === 'east' ? 'Moss Bed' : 'Garrison Bunk', c.civ === 'east' ? 'Yours to sleep in once the heart-tree is healed' : 'Yours to sleep in once the ward is taken');
    if (pageOn(c, p)) return say(p.kind === 'desk' && ward.id === c.prize.last ? BOSS[c.civ].desk : ward.name, `[E] Read the page ${SIGNERS[c.civ].who} left here`);
    if (p.kind === 'desk' && ward.id === c.prize.last) { const K = BOSS[c.civ], it = ITEMS[c.prize.item].name; return say(K.desk, won ? (needsCore(c) ? `[E] Take Another ${it}` : K.plans) : left ? K.stands : `[E] Take the ${it}`); }
    if (p.kind === 'desk') return say(`Command Post · ${ward.name}`, won ? 'The ward is yours' : left ? `Its garrison still holds it: ${left} left` : '[E] Take the Ward');
    const g = c.delved ? gravenNode(c, p, w, say) : c.civ === 'east' && groveNode(c, p, w, say); if (g) return g;
    if (p.kind === 'winch') return say('Gate Winch', up(p.lifts) ? 'The gate is up' : p.needs && !w.won.includes(p.needs) ? `Locked from the command post of ${c.wards.find((q) => q.id === p.needs).name}` : `[E] Raise ${c.gates[p.lifts].name.replace(/^The/, 'the')}`);
    if (p.kind === 'furnace') return say('Line Furnace', cityLook(c, p) !== p.kind ? 'Cold. It will build no more' : '[E] Damp the Fire · while the three burn, the line rebuilds the garrison');
    if (p.kind === 'breaker') return say('Field Breaker', cityLook(c, p) !== p.kind ? 'Thrown' : '[E] Throw the Breaker · the three of them feed the garrison’s shields');
    if (p.kind === 'vent') { const ready = F[TIME] - (ventAt.get(p.id) ?? -99) > VENT.rest; return say('Steam Vent', ready ? '[E] Open the Vent · it scalds what stands close by' : 'Building pressure'); }
    if (p.kind === 'mirror') return say('Turning Mirror', '[E] Turn');
    if (p.kind === 'lantern') return say('Sun Lantern', 'Its light goes where the mirrors send it');
    if (p.kind === 'sunglass') return say('Sun-Glass', F[TIME] - (sunAt.get(p.id) ?? -99) > GLASS.rest ? '[E] Throw the Sun where you look' : 'Gathering light');
    if (p.kind === 'eye') { const G = c.gates[p.gate], on = w.done.includes(p.id); return say(`Eye of ${G.name}`, up(p.gate) ? 'Lit' : on ? `Lit, but it answers to ${wardsLeft(c, w, G)}` : `Bring the light to it${p.gate === 'lift3' ? '' : `, or [E] feed it: ${Object.entries(FEED).map(([id, n]) => `${n} ${ITEMS[id].name}`).join(', ')}`}`); }
    if (p.kind === 'lift') return say(c.gates[p.gate].name, up(p.gate) ? `[E] Go ${p.to > p.up ? 'Up' : 'Down'}` : 'Dark until its eye is lit');
    if (p.kind === 'bridge') return say(c.gates.bridge.name, up('bridge') ? 'Solid light' : 'Dark until its eye is lit');
    const G = c.gates[p.id], hp = G.hp ? G.hp - (w.hurt[p.id] || 0) : 1;
    return { ...say(G.name, G.needs ? `Sealed until ${G.needs.filter((q) => !w.won.includes(q)).map((q) => c.wards.find((k) => k.id === q).name.replace(/^The/, 'the')).join(' and ')} ${G.needs.filter((q) => !w.won.includes(q)).length > 1 ? 'are' : 'is'} taken` : p.id === 'rubble' ? 'Fallen stone, loosely packed. Beat a way through' : c.delved ? 'Sealed. The mouth beside it asks after one of the dead. Or beat it down' : p.id === 'door' ? 'Opens to light in the eye beside it, or to blows. A pane is broken high in the west wall' : p.id === 'gate' ? 'Raised from within, or beaten down. Water has worn a way under the west wall' : 'Its winch answers to the Gate Ward. Or beat it down, or go over the wall'), hp, maxHp: G.hp || 1 };
  };
  // the signer's pages lie where a ward was held from, once it is yours
  const pageOn = (c, p) => ((p.kind === 'desk' || p.kind === 'hearttree') && warOf(c).won.includes(p.ward) && !(p.ward === c.prize.last && needsCore(c)) ? nextPage(c.civ, player.state.codex, 3, true) : null);
  const needsCore = ({ prize }) => !player.state.capstones[prize.cap] && !player.countItem(prize.item) && !buildings.some((b) => b.type === prize.piece);
  function useCity(c, p) {
    const w = warOf(c), at = [p.x, p.y + 1.4, p.z]; if (w === NO_WAR) return; const page = pageOn(c, p);
    if (page) { player.discoverLore(page.id); playSfx('crystal'); scheduleSave(); hudUI.sync(); toggleMach({ id: 'codex', type: 'codex', read: page.id }); return; }
    if (isLamp(p) || p.door) { useGraven(c, w, p, at); scheduleSave(); hudUI.sync(); return; }
    if (c.civ === 'east' && useGrove(c, w, p, at)) { scheduleSave(); hudUI.sync(); return; }
    if (p.kind === 'mirror') { w.turns[p.id] = (standsAt(p, w.turns) + 1) % 4; playSfx('clunk', 0.7, at); layLight(c, w); scheduleSave(); hudUI.sync(); return; }
    if (p.kind === 'sunglass') { if (F[TIME] - (sunAt.get(p.id) ?? -99) > GLASS.rest) throwSun(c, p); hudUI.sync(); return; }
    if (p.kind === 'lift') { if (gatesOf(c)(p.gate) && !ride) { ride = { c, x: p.x, z: p.z, y: c.y + p.to + 0.1 }; playSfx('mana', 1, at); } return; }
    if (p.kind === 'eye') {
      if (w.done.includes(p.id) || gatesOf(c)(p.gate) || p.gate === 'lift3') return; if (!player.hasIngredients(FEED)) { player.setStatus(`It wants light, or ${Object.entries(FEED).map(([id, n]) => `${n} ${ITEMS[id].name}`).join(' and ')}`, 3); return; }
      player.consumeIngredients(FEED); lightEye(c, w, p); hudUI.sync(); return;
    }
    if (p.kind === 'winch' && !gatesOf(c)(p.lifts) && (!p.needs || w.won.includes(p.needs))) { w.open.push(p.lifts); liftGate(c, p.lifts); player.showLoot(`⚙️ ${c.gates[p.lifts].name} goes up`, 3); }
    if ((p.kind === 'furnace' || p.kind === 'breaker') && cityLook(c, p) === p.kind) {
      w.done.push(p.id); const ward = c.wards.find((q) => q.id === p.ward), n = undone(w, ward).length; playSfx(p.kind === 'furnace' ? 'steam' : 'clunk', 1.6, at); rouse(c, p.x, p.z, 45);
      player.showLoot(p.kind === 'furnace' ? (n ? `🔥 The fire is out. ${n} still feed the line` : '🔥 The line stands still. What falls now stays down') : n ? `⚡ The shields weaken. ${n} breakers left` : '⚡ The field is down. The garrison has no more shields', 3.2);
    }
    if (p.kind === 'vent' && F[TIME] - (ventAt.get(p.id) ?? -99) > VENT.rest) {
      ventAt.set(p.id, F[TIME]); playSfx('steam', 2, at); const boss = marshalOf(), was = boss && scald(boss, p.x, p.z);
      for (const m of dynMobs) if (m !== boss && !m.dead && hypot(m.x - p.x, m.z - p.z) < VENT.reach) { m.stun = VENT.stun * 0.6; m.aggro = true; }
      player.setStatus(was ? '💨 The steam bursts his armour open! Strike now' : boss?.stun > 0 ? '💨 The steam staggers him' : '💨 Steam, and nobody in it', 3); hudUI.sync(); return;
    }
    if (p.kind === 'desk' || p.kind === 'hearttree') {
      const all = Object.keys(c.gates), were = all.filter((id) => gatesOf(c)(id)), t = takeWard(c, w, p.id); if (!t) return; const silo = t.ward.id === c.prize.last, K = BOSS[c.civ];
      if (t.had && !(silo && needsCore(c))) return;
      if (t.left) { playSfx('hit'); player.setStatus(silo ? `⚔️ ${K.stands}` : `⚔️ ${t.left} of the garrison still hold ${t.ward.name}`, 2.4); return; }
      playSfx('mana'); const now = all.filter((id) => gatesOf(c)(id) && !were.includes(id)), doors = now.find((id) => c.gates[id].needs); for (const id of now) liftGate(c, id);
      const got = Object.entries(t.had ? { [c.prize.item]: 1 } : SPOILS[t.ward.id] || {}).map(([id, n]) => [id, n - player.addItem(id, n)]).filter(([, n]) => n > 0).map(([id, n]) => `+${n} ${ITEMS[id].icon} ${ITEMS[id].name}`).join(' · ');
      player.showLoot(silo ? `${K.icon} ${t.had ? '' : `${c.name} is yours. `}With its ${ITEMS[c.prize.item].name} and plans you can build the ${PIECE_MAP[c.prize.piece].name}${got ? ` · ${got}` : ' · your pack is too full to take it'}` : `${p.kind === 'hearttree' ? `🌳 The heart-tree wakes, and ${t.ward.name.replace(/^The/, 'the')} with it. There is a bed for you under it` : `♜ ${t.ward.name} is yours. Its bunk is a bed for you`}${doors ? `. ${c.gates[doors].name} is open to you` : ''}${got ? ` · ${got}` : ''}`, 6);
    }
    scheduleSave(); hudUI.sync();
  }
  const rouse = (c, x, z, r) => { for (const m of dynMobs) if (!m.dead && m.spawnerId?.startsWith(`${c.id}:`) && hypot(m.x - x, m.z - z) < r) m.aggro = true; };
  // a blow at a gate, from a hand weapon or a shell: loud, and heard by all who hold it
  const GATE_TAKES = { blunt: 1.5, ballistic: 1, fire: 0.5, acid: 1.3, slash: 0.5, pierce: 0.35 };
  function hitGate(p, dmg, type) {
    if (hereCity?.civ === 'east' && (p?.kind === 'knot' || p?.kind === 'cord') && warOf(hereCity) !== NO_WAR) return hitRoot(hereCity, p, dmg, type);
    const c = hereWalls(), r = c && p?.kind === 'bars' && warOf(c) !== NO_WAR && batterGate(c, warOf(c), p.id, dmg * ((c.civ === 'east' ? BURNS_ROOT : GATE_TAKES)[type] ?? 0.7)); if (!r) return false;
    playSfx('build', 1.8, [p.x, p.y + 2, p.z]); rouse(c, p.x, p.z, 70);
    if (r.broke) { playSfx('cannon', 1.5, [p.x, p.y + 2, p.z]); liftGate(c, p.id); if (c === hereOut) outDraw.again(); player.showLoot(`💥 ${c.gates[p.id].name} gives way`, 3); } else player.setStatus(`${c.gates[p.id].name}: ${ceil(r.left)}/${c.gates[p.id].hp}`, 1);
    scheduleSave(); return true;
  }
  // light in the streets after dark and in the rooms at all hours, and steam and smoke
  function cityFires(day) {
    const c = hereCity; if (!c || hypot(c.x - F[CX], c.z - F[CZ]) > 340) return; const w = warOf(c), WARM = [2.3, 1.35, 0.55, 0.05];
    for (const p of cityParts(c)) {
      const d = hypot(p.x - F[CX], p.z - F[CZ]); if (d > 110) continue; const k = p.kind;
      if (abs(p.y - F[CY]) > (c.delved ? 11 : 26) && k !== 'base') continue;
      if (isLamp(p)) { if (burns(c, p) && d < 75) fires.light(p.x, p.y + (k === 'greatlamp' ? 5.6 : k === 'brazier' ? 2.6 : 1.9), p.z, LAMPS[k] * (k === 'greatlamp' ? 1.7 : k === 'brazier' ? 2.2 : 1.5), [1.7, 1.75, 2.3, 0.05], p.up < 0 ? { soullamp: 2.8, brazier: 13, greatlamp: 12 }[k] : 1 - day); continue; }
      if (c.civ === 'east') { // pods along the lanes, green or sick, the heart-trees, and the hall in the tree
        const well = w.won.includes(p.ward), GREEN = [1.1, 2, 0.95, 0.04], SICK = [1.6, 0.35, 1.3, 0.04]; if (k === 'lamp' && day < 0.5 && d < 60) { const [x, z] = outOf(p, 1, 0.1); fires.light(x, p.y + 5.9, z, well ? 19 : 11, well ? GREEN : SICK, (1 - day * 2) * (well ? 1.2 : 0.7)); }
        else if (k === 'hearttree' && d < 80) { const [x, z] = outOf(p, 0, 4); fires.light(x, p.y + 3, z, well ? 24 : 12, well ? GREEN : SICK, 1.1 - day * 0.5); } else if (k === 'worldtree' && d < 60) for (const [u, v] of [[-13, 0], [13, 0], [0, 13], [0, -13]]) fires.light(p.x + u, c.y + 10, p.z + v, 30, elderOf()?.locked ? [3, 0.3, 1.6, 0.04] : elderOf() ? [1.7, 0.9, 1.5, 0.04] : GREEN, 1.7); continue;
      }
      if (k === 'lamp' && (day < 0.5 || p.inside) && d < 70) fires.light(p.x, p.y + 6, p.z, p.inside ? 26 : 20, WARM, p.inside ? 1.2 : 1 - day * 2);
      else if (k === 'lantern' && d < 50) fires.light(p.x, p.y + 2, p.z, 16, WARM, 1.2);
      else if ((k === 'command' || k === 'chapel') && d < 40) { const [x, z] = outOf(p, 0, 0); fires.light(x, c.y + 4.4, z, 15, WARM, 0.8); } else if (k === 'keep' && d < 60) {
        const hot = marshalOf()?.locked ? [3, 0.5, 0.2, 0.04] : WARM; for (const [u, v] of [[-15, 0], [15, 0], [0, 15], [0, -15]]) fires.light(p.x + u, c.y + 9, p.z + v, 30, hot, 1.5);
      } else if (k === 'furnace' && cityLook(c, p) === k) { const [x, z] = outOf(p, 0, 3.6); fires.light(x, c.y + 1.8, z, 14, [3, 1.1, 0.25, 0.06], 1); fires.add(p.x, c.y + 11.4, p.z, 0.5, 0.4, { seed: p.x % 7, on: 0, smoke: 1 }); } else if (k === 'cooler' && !w.won.includes('reactor')) fires.add(p.x, c.y + 33, p.z, 2.5, 0.5, { seed: 3, on: 0, smoke: 1.4 });
      else if (k === 'vent' && F[TIME] - (ventAt.get(p.id) ?? -99) < 3.5) { const [x, z] = outOf(p, -0.4, 1.4); fires.add(x, c.y + 1.6, z, 1.1, 0.6, { seed: F[TIME] % 5, on: 0, smoke: 2 }); }
    }
  }
  // the earth moving over what goes under it
  function groundStirs() { if (hereCity?.civ === 'east') for (const m of dynMobs) if (m.under && !m.dead && m.aggro && hypot(m.x - F[CX], m.z - F[CZ]) < 40) fires.add(m.x, m.y + 0.1, m.z, 0.55, 0.25, { seed: m.cseed * 90 % 7, on: 0, smoke: 0.9 }); }
  function liftGate(c, id) { const p = partOf(c, id); playSfx('setmetal', 1.4, [p.x, p.y + 3, p.z]); patchShadow(`${c.id}:${id}`, p.x, p.y + 4, p.z, 18); }
  // the first thing in a city that the eye's line meets, within a reach: { t, part: one of those that do something, or null }
  function cityAim(ox, oy, oz, dx, dy, dz, reach) {
    if (!hereWalls()) return null;
    for (let s = 0.4; s < reach; s += 0.15) {
      const x = ox + dx * s, y = oy + dy * s, z = oz + dz * s; if (wallD(x, y, z) < -0.05) continue;
      return { t: s, part: cityPartAt(x, y, z) };
    }
    return null;
  }
  const PASSED = new Set(['beacon', 'lamp']);
  const cityPartAt = (x, y, z) => cityParts(hereWalls()).find((p) => p.id && !PASSED.has(p.kind) && abs(p.y - y) < 12 && abs(p.x - x) < 6 && abs(p.z - z) < 6 && !(p.kind === 'bars' && gatesOf(hereWalls())(p.id)) && (hereCity ? CITY_PARTS : OUT_KINDS)[p.kind].solid.some((b) => { const [ax, az] = outOf(p, b[0], b[4]), [bx, bz] = outOf(p, b[1], b[5]), e = 0.2; return x > min(ax, bx) - e && x < max(ax, bx) + e && z > min(az, bz) - e && z < max(az, bz) + e && y - p.y < b[3] + e; })) || null;
  // the pack was too full for the part a master carried
  function noRoom(m) { if (m.part && !player.countItem(m.part)) player.setStatus(`No room for the ${ITEMS[m.part].name}! Make some, go a good way off, and its keeper will be back`, 12); }
  function searchFlotsam(f) {
    if (locked(f)) { player.setStatus('🔒 Locked. It is yours once the place is', 2.2); return; }
    const { map, items, chart } = flotsam.take(f), parts = [], from = f.box ? 'Strongbox' : f.whole ? 'Crate' : 'Broken Crate';
    const piece = map && mapPiece({ x: f.x, z: f.z, landH, cell: FOG_CELL, known: (i, j) => fogAllRevealed || explored.has(`${i},${j}`), rnd: Math.random });
    playSfx(map ? 'crystal' : 'rummage');
    for (const [id, n] of map && !piece ? [...items, ['pulped_book', 1]] : items) { const left = player.addItem(id, n); if (n > left) parts.push(`+${n - left} ${ITEMS[id].icon} ${ITEMS[id].name}`); }
    if (piece) {
      for (const k of piece.cells) explored.add(k);
      mapHud?.markDirty();
      player.showLoot(`🗺️ Piece of a Map! It shows country ${round(hypot(piece.x - f.x, piece.z - f.z) / 10) * 10} m to the ${wayTo(piece.x - f.x, piece.z - f.z)}${parts.length ? ` · ${parts.join(' · ')}` : ''}`, 4);
    } else {
      player.showLoot(parts.length ? `${from}: ${parts.join(' · ')}` : `${from}: nothing but wet sand`, 2.4);
    }
    const o = /^outpost/.test(f.key || '') && nextOutpost(player.state.outposts, f.x, f.z); if (o) { // and in an outpost's, where the next of them is
      seeOutpost(o); const d = hypot(o.x - f.x, o.z - f.z); player.setStatus(`📜 A chart: ${o.name}, ${SORT[o.kind]}, lies ${(d / 1000).toFixed(1)} km to the ${wayTo(o.x - f.x, o.z - f.z)}`, 7);
    }
    const c = chart && cityOf(chart); if (c) { // where that people's capital lies
      if (!player.state.cities[c.civ]) { player.state.cities[c.civ] = freshWar(); mapHud?.markDirty?.(); }
      const d = hypot(c.x - f.x, c.z - f.z); player.setStatus(`📜 A chart: ${c.name}, ${c.title}, lies ${(d / 1000).toFixed(1)} km to the ${wayTo(c.x - f.x, c.z - f.z)}. These things will serve you there`, 9);
    }
    aimTarget = null; hudUI.setTarget(null); scheduleSave(); hudUI.sync();
  }
  function frameFlocks(dt) {
    const eye = [F[CX], F[CY], F[CZ]], { here } = weather, quiet = F[CY] > 0 ? hypot(F[VX], F[VZ]) : 0;
    flocks.update(min(dt, 0.1), F[TIME], eye, UB[63] > 0.2 && here.storm < 0.5 && here.rain < 0.6, quiet > 6.5 ? 1.5 : quiet > 0.5 ? 1 : 0.75);
    grazing.update(dt, [...flocks.grounds(), ...critters.grounds()]);
    if (flocks.pack(eye, (LV > 1 ? 10 : 22) / det)) Q.writeBuffer(flockBuf, 0, flocks.data, 0, flocks.count * 8);
  }
  // where a bird on the wing is: number i of kind sp in a chunk's list; null if it has been shot
  function aloft(arr, sp, i, t) {
    if (arr[i + 6] <= 0) return null;
    const oval = sp === 0 || (sp >= 5 && sp <= 7) ? 0.8 : 1, bob = sp === 0 ? 2.2 : sp >= 3 && sp <= 7 ? 1.4 : 0.3, a = t * arr[i + 5] + arr[i + 4], R = arr[i + 3];
    return [arr[i] + R * cos(a), arr[i + 1] + bob * sin(2 * a + arr[i + 7] * 6), arr[i + 2] + R * oval * sin(a)];
  }
  function shotBird(hit) {
    const { w } = hit.bird, parts = [];
    for (const [id, n] of [['feather', w.f], ['raw_meat', w.m]]) { const got = n - player.addItem(id, n); if (got > 0) parts.push(`+${got} ${ITEMS[id].icon} ${ITEMS[id].name}`); }
    flocks.take(hit, [F[CX], F[CY], F[CZ]]);
    player.gainSkillXp('combat', 6); playSfx('drop', 0.6);
    player.showLoot(parts.length ? `🪶 Hunted ${w.name}: ${parts.join(' · ')}` : 'Inventory full!');
    hudUI.sync(); scheduleSave();
  }
  function frameInsects() {
    const { n } = bugs;
    bugs.update(F[TIME], F[CX], F[CZ], insectMood(UB[63], weather.here, weather.state.str), buildings, weather.here.cold);
    if (n.day || n.night || n.wing) Q.writeBuffer(bugBuf, 0, bugs.data);
  }
  let fireT = 0;
  // on to the next dawn, asleep or after dying: the sky moves on, trees grow, and you get hungry
  const DAWN = 0.27; // 06:30
  function passNight(until = DAWN) {
    const before = dayTime, secs = ((until - dayTime + 1) % 1) * DAY_LEN, st = player.state, whole = until === DAWN;
    for (let left = secs; left > 0; left--) { weather.step(min(left, 1), F[CX], F[CZ]); tickFires(1, true); }
    growTrees(secs); clouds.redraw(); dayTime = until;
    if (whole && crossed(before, DAWN, DUSK)) duskFalls();
    const thieves = crossed(before, until, 0.02) ? nightThieves() : null;
    pets.pass(secs); horses.pass(secs); if (whole) reckonRaid(); if (thieves) { const was = news; news = was ? () => `${typeof was === 'function' ? was() : was} · ${thieves}` : thieves; } if (whole) { pets.dawn(); horses.dawn(); } lastDay = dayTime;
    st.fed = max(0, st.fed - secs * 0.4); st.wet = max(0, st.wet - secs * 0.35);
  }
  // ---- to bed. Raiders on their way to this very base wake you as they come, unless you press again to sleep through
  let dozing = null; // { b, t }: seconds left to say so
  const DOZE = 4;
  function sleep(through = false) {
    if (dozing) player.setStatus('', 0);
    dozing = null; const st = player.state, p = raids.plan;
    if (siegeHarm && !through && p) {
      const came = undaunted(p.force, p, buildings, Math.random);
      if (!came.length) endRaid('🔥 Your fires turned the raiders back while you slept');
      else {
        const part = ((p.at - dayTime + 1) % 1) / ((DAWN - dayTime + 1) % 1); // how much of the night you had
        p.force = came; p.sure = true; passNight(p.at);
        if (st.fed > 0 && st.wet > 0) st.health += (st.maxHealth - st.health) * part;
        st.stamina = st.maxStamina; st.mana += (st.maxMana - st.mana) * part;
        player.setStatus('🥁 Drums! You start from your sleep', 3.5); return;
      }
    }
    passNight();
    const ate = st.fed > 0 && st.wet > 0;
    if (ate) st.health = st.maxHealth; // nobody heals on an empty stomach
    st.stamina = st.maxStamina; st.mana = st.maxMana; playSfx('mana');
    player.showLoot(ate ? '🛏️ Slept until dawn · Spawn point set & Vitals restored!' : '🛏️ Slept until dawn, but too hungry or thirsty to heal', 2.8);
  }
  function frameDoze(dt) {
    if (!dozing) return;
    if (raiders || dead || hypot(dozing.b.x - F[CX], dozing.b.z - F[CZ]) > 7 || blaze.near(dozing.b.x, dozing.b.z, 60)) { dozing = null; return; } // got up again
    if ((dozing.t -= dt) <= 0) { sleep(!wakes(raids.plan, dozing.b)); scheduleSave(); hudUI.sync(); }
  }
  function tickFires(dt, asleep = false) {
    if ((fireT += dt) < 1) return;
    const step = fireT; fireT = 0;
    if (!asleep) blaze.tick(step, buildings, [UB[76], UB[77]], fireHarm);
    for (const b of buildings) {
      if (b.type !== 'campfire' || b.out || !chunkAt(b.x, b.z)) continue;
      const r = rainOn(b);
      b.soak = r ? (b.soak || 0) + r * step / 15 : max(0, (b.soak || 0) - step / 20);
      if (b.soak < 1) continue;
      b.out = true; b.soak = 0;
      updateBuildingGroupInPlace('campfire');
      if (machOpen === b) toggleMach(null);
      if (hypot(b.x - F[CX], b.y - F[CY], b.z - F[CZ]) < 40) { playSfx('douse', 1.5, [b.x, b.y, b.z]); player.setStatus('🌧 Rain put out your campfire', 2.4); }
      scheduleSave();
    }
  }
  function relight(b) {
    if (rainOn(b)) player.setStatus('🌧 Too wet to light. It needs a roof, or a dry spell', 2.2);
    else if (!player.hasIngredients({ wood: 1 })) player.setStatus('Needs 1 wood to light again', 1.8);
    else {
      player.consumeIngredients({ wood: 1 });
      b.out = false; b.soak = 0;
      updateBuildingGroupInPlace('campfire');
      playSfx('craft'); player.setStatus('🔥 Campfire lit (-1 wood)', 1.6); hudUI.sync(); scheduleSave();
    }
  }
  const ROOFS = new Set(['floor', 'foundation', 'roof']);
  let striking = false;
  let raining = 0, rainT = 0;
  const cloudFrame = { x: 0, z: 0, sun: SUN, sunC: [0, 0, 0], top: [0, 0, 0], hor: [0, 0, 0], haze: 0, left: 1 };
  let weather = createWeather(WORLD_SEED);
  weather.step(0.01, 0, 0);

  function shadowMat(k, cx, cz) {
    const L = SUN;
    let lrx = L[1], lry = -L[0], lrz = 0;
    const lrl = hypot(lrx, lry, lrz) || 1;
    lrx /= lrl; lry /= lrl;
    const lux = L[1] * lrz - L[2] * lry, luy = L[2] * lrx - L[0] * lrz, luz = L[0] * lry - L[1] * lrx;
    const R = 225, d0 = -175, d1 = 125, m = UBS[k];
    m[16] = lrx / R; m[20] = lry / R; m[24] = lrz / R; m[28] = -(lrx * cx + lrz * cz) / R;
    m[17] = lux / R; m[21] = luy / R; m[25] = luz / R; m[29] = -(lux * cx + luz * cz) / R;
    m[18] = -L[0] / (d1 - d0); m[22] = -L[1] / (d1 - d0); m[26] = -L[2] / (d1 - d0); m[30] = (L[0] * cx + L[2] * cz + d1) / (d1 - d0);
    m[19] = 0; m[23] = 0; m[27] = 0; m[31] = 1;
    for (let i = 0; i < 3; i++) m[48 + i] = SUN[i];
    for (let i = 76; i < 80; i++) m[i] = UB[i]; // trees cast their shadow leaning as they stand
    m.copyWithin(0, 16, 32); // the shadow pass projects with g.vp, so it must hold the light matrix too
    Q.writeBuffer(uboS[k], 0, m);
  }
  updateSunUniforms();
  for (const k of [0, 1, 2]) {
    for (let i = 0; i < 3; i++) UBS[k][48 + i] = SUN[i];
    UBS[k][32] = 0; UBS[k][33] = -20; UBS[k][34] = 0; UBS[k][35] = 0; UBS[k][58] = 1;
  }

  // ---------------------------------------------------------------- compute density & frame-sliced chunking
  keep('vorxLoad', 1);
  addEventListener('pagehide', () => keep('vorxLoad', ''));

  let deadline = 1e9, blocking = true;
  const waiters = [];
  const nextFrame = () => (blocking ? Promise.resolve() : new Promise((r) => waiters.push(r)));
  async function drive(g) {
    let r;
    while (!(r = g.next()).done) if (performance.now() > deadline) await nextFrame();
    return r.value;
  }

  const bdD = device.createBuffer({ size: GN * NY * GN * 4, usage: BU.STORAGE | BU.COPY_SRC });
  const brD = device.createBuffer({ size: GN * NY * GN * 4, usage: BU.MAP_READ | BU.COPY_DST });

  // H: the ground under it, from groundMap()
  async function density(nx, ny, nz, ox, oy, oz, pr, slab, H = groundMap(nx, nz, ox, oz, VS)) {
    if (!pDens.gpu) await pDens.ready;
    const size = nx * ny * nz * 4, bp = buf(pr.data, BU.STORAGE), bh = buf(H, BU.STORAGE);
    for (let z = 0; z < nz; z += slab) {
      const u = new ArrayBuffer(48), uu = new Uint32Array(u), uf = new Float32Array(u);
      uu[0] = nx; uu[1] = ny; uu[2] = nz; uu[3] = z;
      uf[4] = ox; uf[5] = oy; uf[6] = oz; uf[7] = VS;
      uu[8] = pr.n[0]; uu[9] = pr.n[1]; uu[10] = pr.n[2]; uu[11] = pr.n[3];
      const bu = buf(new Uint8Array(u), BU.UNIFORM);
      const bg = device.createBindGroup({
        layout: pDens.gpu.getBindGroupLayout(0),
        entries: [
          { binding: 0, resource: { buffer: bu } },
          { binding: 1, resource: { buffer: bdD } },
          { binding: 2, resource: { buffer: bp } },
          { binding: 3, resource: { buffer: bh } },
        ],
      });
      const e = device.createCommandEncoder(), c = e.beginComputePass();
      c.setPipeline(pDens.gpu); c.setBindGroup(0, bg);
      c.dispatchWorkgroups(ceil(nx / 4), ceil(ny / 4), ceil(min(slab, nz - z) / 4));
      c.end();
      const last = z + slab >= nz;
      if (last) e.copyBufferToBuffer(bdD, 0, brD, 0, size);
      Q.submit([e.finish()]);
      bu.destroy();
      if (!last) await nextFrame();
    }
    await brD.mapAsync(GPUMapMode.READ, 0, size);
    const D = new Float32Array(brD.getMappedRange(0, size).slice(0));
    brD.unmap();
    bp.destroy(); bh.destroy();
    return D;
  }

  const CAVE_GLOW = [1.15, 1.05, 2.0, 0.06];
  const landOver = (x, y, z) => (inCave(x, y, z) || isBelow(hereCity, x, y - EYE, z) ? -9 : landH(x, z)); // the land you would be lifted onto if you had sunk into it: none from inside a cave, or from the halls under a city
  async function groundY(x, z) {
    const D = await density(1, NY, 1, x, OY, z, chunkPrims(floor(x / CHK), floor(z / CHK)), NY);
    let y = -45;
    for (let g = NY - 2; g >= 0; g--) {
      if (D[g + 1] <= 0 && D[g] > 0) {
        y = OY + (g + D[g] / (D[g] - D[g + 1])) * VS;
        break;
      }
    }
    return y;
  }

  function* clean(D) {
    const S = GN * NY, R = new Uint8Array(D.length), O = [1, -1, GN, -GN, S, -S], b = new Uint8Array(GN), L = [];
    for (let i = 0, z = 0; i < D.length; z++) {
      yield;
      b.fill(1);
      for (let y = 0; y < NY; y++) {
        for (let x = 0; x < GN; x++, i++) {
          if (D[i] <= 0) b[x] = 0;
          else if (b[x] || x === 0 || x === GN - 1 || z === 0 || z === GN - 1) R[i] = 1;
          else L.push(i);
        }
      }
    }
    for (let k = 1; k; L.reverse()) {
      yield;
      k = 0;
      for (const i of L) if (!R[i] && O.some((o) => R[i + o])) R[i] = k = 1;
    }
    for (const i of L) if (!R[i]) D[i] = -D[i];
  }

  // ---------------------------------------------------------------- camera & player state
  const F = new Float64Array(32);
  const CX = 0, CY = 1, CZ = 2, YAW = 3, PIT = 4, FX = 5, FY = 6, FZ = 7, RX = 8, RZ = 9, UX = 10, UY = 11, UZ = 12, VX = 13, VY = 14, VZ = 15, TIME = 16, LAST = 18, GPU = 19, HUDT = 20, MX = 22, MY = 23, MZ = 24, WALK = 25, GND = 26;

  function lookAt(x, y, z, tx, ty, tz) {
    const dx = tx - x, dy = ty - y, dz = tz - z;
    F[CX] = x; F[CY] = y; F[CZ] = z;
    F[YAW] = atan2(dx, -dz);
    F[PIT] = atan2(dy, sqrt(dx * dx + dz * dz));
  }

  const player = createPlayer();
  let invOpen = false;
  let machOpen = null;
  let suppressMenuUntil = 0;
  let lastGrid = { gen: 0, demand: 0, eff: 0, machineCount: 0, beltItems: [] };
  let beltItemBuf = null, beltItemCap = 0, beltItemCount = 0;
  let saveTimer = null;
  let buildings = []; // placed modular structures: { id, type, x, y, z, rot }
  let buildPieceIdx = 0;
  let buildMatIdx = 0;
  const activeBuildMat = () => {
    const m = BUILD_MATERIALS[buildMatIdx] || BUILD_MATERIALS[0];
    if (!player.isBuildMatUnlocked(m.id)) { buildMatIdx = 0; return BUILD_MATERIALS[0]; }
    return m;
  };
  let buildRot = 0;
  let buildMode = 'snap'; // 'snap' | 'grid' | 'free'
  let buildYOff = 0;
  let buildLocked = false;
  let buildPreview = null; // { x, y, z, rot, snapped, ok, piece }
  let beltStart = null; // { x, y, z, dx, dz, buildingId, label }
  const bBufs = BUILD_PIECES.map(() => ({ n: 0, buf: null }));
  const TIERED = ['foundation', 'floor', 'wall', 'doorway', 'door', 'ramp', 'roof', 'pillar'];
  // each material has its own shape for these; the stone ones are BMESH
  const TIER_KEYS = ['wood', 'steel', 'solaris', 'obsidian', 'heartwood'].flatMap((k) => TIERED.map((t) => k + '_' + t));
  const tierBufs = Object.fromEntries(TIER_KEYS.map((t) => [t, { n: 0, buf: null }]));
  const wilds = []; let quarrelT = 0, brawlT = 0; // the wolves, leopards and crabs about, as foes; when they next look about them, and when a brawl was last told of
  const packs = createPacks(), packBreaks = (m, at) => { playSfx('yelp', 1.2, at); player.setStatus(`🐾 The pack breaks, and runs!`, 2.2); };
  // an animal of yours, or one of another side (rivals.js), is hurt by an enemy
  function foeHurt(p, n, by, type) {
    playSfx('bite', 1.2, [p.x, (p.y ?? 0) + 0.5, p.z]);
    if (p.type === 'pet') { petHurt(p, n); return; }
    const m = p.wild || p; if (m.dead || m.hp <= 0) return;
    maul(m, resolveHit(m.kind, n * (m.guard ?? 1), type || 'blunt').dmg, by); if (p.wild) hurting.set(m, p.ch); // where what has no life left is seen to
  }
  // Your guard, and what of a blow gets by it (guard.js). by: whoever struck, if it can reel
  const guard = createGuard(), dodge = createDodge();
  function shook(m, dmg, weight) { if ((m.type === 'dynMob' || WILD[m.kind]) && shake(m, dmg, weight, performance.now() / 1000)) { player.setStatus(`💫 ${m.name} reels! Strike now`, 1.4); playSfx('hit', 1.4); } }
  const WILD = { wolf: 1, leopard: 1, coconutCrab: 1 }; // the beasts that can be set reeling
  function meet(amount, from, by = null, heavy = false) {
    if (dodge.safe) return 0; // it went by
    const st = player.state, r = guard.meet(amount, from, { x: F[CX], z: F[CZ], fx: F[FX], fz: F[FZ] }, coverOf(player.getSelectedDef(), st.augments.offhand), st.stamina, heavy);
    if (!r.did) return amount;
    if (!st.god) { st.stamina = max(0, st.stamina - r.cost); st.staminaDelay = max(st.staminaDelay, 0.7); }
    if (r.did === 'parries') { playSfx('clang', 1.3); vmParry = 1; player.gainSkillXp('combat', 6); const near = (by?.mobId || WILD[by?.kind]) && hypot((by.ai || by).x - F[CX], (by.ai || by).z - F[CZ]) < GUARD.near; if (near) reel(by); player.setStatus(near ? `⚔️ Parried! ${by.name} reels` : '⚔️ Parried!', 1.4); }
    else if (r.did === 'breaks') { playSfx('clang', 0.8); player.setStatus('💢 Your guard is broken! You are out of breath', 1.6); } else { playSfx('clang', 0.6); player.gainSkillXp('combat', 1); }
    return r.take;
  }
  // a beast's blow: true if any of it got by
  function struckYou(amount, reason, type, at, by = null) { const n = meet(amount, at, by); if (n > 0) player.takeDamage(n, reason, type); return n > 0; }
  const combatAI = createCombatAI({
    device, queue: Q, BU, player, playSfx,
    onDamageFlash: (v) => { player.state.damagePulse = max(player.state.damagePulse || 0, v); },
    buildings: () => buildings, onBatter: (b, amount, type, who) => batterBuilding(b, amount, type, who), onPet: (p, n, by, type) => foeHurt(p, n, by, type), wilds, packs, onMeet: meet, onBrace: (m) => player.setStatus(`🛡️ ${m.name.split(' · ')[0]} braces, and calls its guards! Blows do little for a moment`, 3.5), onSwarm: (S) => player.setStatus(`🐜 A swarm of ${S.name}s! ${S.hint}`, 3), onWarn: (m) => player.setStatus(`⚠️ ${m.name} warns you off. Back away!`, 1.8), onBreak: (m) => packBreaks(m, [m.x, m.y + 1, m.z]), gates: (c) => gatesOf(c),
  });
  const { dynMobs, enemyBolts, dynMobBufs, spawnDynMob, spawnDevSpawner } = combatAI;
  const beltSegBuf = { n: 0, buf: null };
  const cableBuf = { n: 0, buf: null };
  const MAX_GHOST = 32;
  const ghostData = new Float32Array(MAX_GHOST * 12);
  const ghostBuf = device.createBuffer({ size: MAX_GHOST * 48, usage: BU.VERTEX | BU.COPY_DST });
  let ghostCount = 0;
  let ghostIsBeltSeg = false;
  const MAX_CABLE_GHOST = 128;
  const cableGhostData = new Float32Array(MAX_CABLE_GHOST * 12);
  const cableGhostBuf = device.createBuffer({ size: MAX_CABLE_GHOST * 48, usage: BU.VERTEX | BU.COPY_DST });
  let cableGhostCount = 0;
  let sailingRaft = null;
  const PASSAGE = 25; // m/s a passage between harbours makes good
  let machOpenLast = null; // the harbour whose bell was last rung
  let seenPlaces = [], closePlaces = []; // harbours and landmarks in sight, and those near enough to walk into
  let raftSpeed = 0, raftDrift = 0; // drift: m/s to the right
  let drivingTank = null;
  let tankSpeed = 0;
  let nextBuildingSeq = 1;
  const makeBuildingId = () => `b_${Date.now().toString(36)}_${nextBuildingSeq++}`;
  const BIRD_LOOT = [
    { name: 'Seagull', f: 2, m: 1 }, { name: 'Pelican', f: 3, m: 1 }, { name: 'Frigatebird', f: 3, m: 1 },
    { name: 'Crow', f: 2, m: 1 }, { name: 'Raven', f: 3, m: 1 }, { name: 'Giant Condor', f: 5, m: 2 },
    { name: 'Red-Tailed Hawk', f: 3, m: 1 }, { name: 'Bald Eagle', f: 5, m: 2 }, { name: 'Scarlet Ibis', f: 3, m: 1 },
  ];
  const ZERO8 = new Float32Array(8);
  let windAngle = weather.state.ang; // direction wind blows toward (0 = N, PI/2 = E)
  let windStr = weather.state.str;
  let sailPowerPct = 0;
  const PRED_INST = new Float32Array(8);
  const INK_MAX = 8, INK_PUFFS = 22, INK_LASTS = 9, inkRow = new Float32Array(8), inkBuf = device.createBuffer({ size: 32 * INK_MAX, usage: BU.VERTEX | BU.COPY_DST });
  let inkUntil = 0, inkNext = 0;
  const nearPreds = [], petFoes = [], petRows = new Float32Array(8 * MAX_PETS), petBuf = device.createBuffer({ size: 32 * MAX_PETS, usage: BU.VERTEX | BU.COPY_DST });
  let predAtkCd = 0;
  const dev = { creative: false, fly: false, noclip: false, god: false, speed: 1, debug: false };
  let devOpen = false;
  const bolts = [];
  const lightOrbs = [];
  const MAX_ORBS = 160;
  const orbData = new Float32Array(MAX_ORBS * 12);
  const orbBuf = device.createBuffer({ size: MAX_ORBS * 48, usage: BU.VERTEX | BU.COPY_DST });
  let orbCount = 0;
  const MAX_DRONES = 16;
  const droneData = new Float32Array(MAX_DRONES * 12);
  const droneBuf = device.createBuffer({ size: MAX_DRONES * 48, usage: BU.VERTEX | BU.COPY_DST });
  let droneCount = 0;
  let droneGatherT = 0;
  const imps = []; // { life, cd, phase }
  const MAX_IMPS = 6;
  const impData = new Float32Array(MAX_IMPS * 12);
  const impBuf = device.createBuffer({ size: MAX_IMPS * 48, usage: BU.VERTEX | BU.COPY_DST });
  let impCount = 0;
  let calmTimer = 0;

  // First-person held tool / weapon viewmodel & chopping/attacking animation state
  const vmData = new Float32Array(4 * 12); // what is in one hand, then the shield in the other: two parts each
  const vmBuf = device.createBuffer({ size: 4 * 48, usage: BU.VERTEX | BU.COPY_DST });
  const vmDraw = [];
  let vmSwing = 0;       // 0 = idle, (0..1] = active swing progress
  let vmDur = 0.30;      // active swing duration in seconds
  let vmStyle = 'punch'; // 'chop' | 'mine' | 'slash' | 'punch' | 'recoil'
  let vmEquip = 0;       // 0..1 raise-in progress on hotbar switch
  let vmLastId = '';
  let vmBob = 0;
  let vmBobAmp = 0;
  let vmGuard = 0, vmParry = 0; // how far the guard is raised; the jolt of a parry
  const relicHit = createRelics();

  // on the left arm: low at your side, brought up before you to block
  const VM_SHIELD = {
    oh_buckler: { scale: 1, parts: [{ part: 'buckler_board', mat: 15, seed: 0.42 }, { part: 'buckler_iron', mat: 18, seed: 0.42 }] },
    oh_iron_kite: { scale: 1, parts: [{ part: 'kite_plate', mat: 18, seed: 0.42 }, { part: 'kite_back', mat: 15, seed: 0.42 }] },
    oh_aegis: { scale: 1, parts: [{ part: 'aegis_frame', mat: 18, seed: 0.88 }, { part: 'aegis_field', mat: 18, seed: 0.42 }] },
  };
  function vmConfig(def) {
    const id = def?.id || 'hands';
    const wc = def?.wclass || '';
    const isSol = id.includes('solaris') || id === 'uniq_sunsplitter' || id === 'laser_rifle' || id === 'arc_carbine' || id === 'plasma_lance';
    const isObs = id.includes('obsidian') || id === 'uniq_ashreaver' || id === 'ashwood_recurve' || id === 'runic_crossbow';
    const isHrt = id.includes('heartwood') || id.includes('verdant') || id === 'uniq_thornpiercer' || id === 'worldroot_warbow';
    const headMat = isObs || isHrt ? 17 : (id === 'axe' || id === 'crude_axe' || id === 'pickaxe' || id === 'stone_club' || id === 'bone_spear' || id === 'wooden_spear') ? 16 : 18;
    const headSeed = isSol || isHrt ? 0.88 : 0.42;
    if (id === 'crude_axe') return { parts: [{ part: 'crude_haft', mat: 6, seed: 0.42 }, { part: 'crude_axe_head', mat: 7, seed: 0.05 }], style: 'chop', scale: 0.58, off: [0.22, -0.21, -0.36], rot: [-0.14, 0.46, 0.10] };
    if (wc === 'axe') return { parts: [{ part: 'haft', mat: 15, seed: 0.42 }, { part: 'axe_head', mat: headMat, seed: headSeed }], style: 'chop', scale: def?.tier >= 4 || def?.unique ? 0.64 : 0.56, off: [0.22, -0.21, -0.36], rot: [-0.14, 0.24, 0.10] };
    if (wc === 'pick') return { parts: [{ part: 'haft', mat: 15, seed: 0.42 }, { part: 'pick_head', mat: headMat, seed: headSeed }], style: 'mine', scale: 0.56, off: [0.22, -0.21, -0.36], rot: [-0.12, 0.22, 0.08] };
    if (wc === 'hammer') return { parts: [{ part: 'haft', mat: 15, seed: 0.42 }, { part: 'hammer_head', mat: 18, seed: 0.42 }], style: 'mine', scale: 0.54, off: [0.23, -0.22, -0.36], rot: [-0.16, 0.20, 0.08] };
    if (wc === 'mace') return { parts: [{ part: 'haft', mat: isHrt ? 17 : 15, seed: isHrt ? 0.88 : 0.42 }, { part: 'mace_head', mat: headMat, seed: headSeed }], style: 'mine', scale: def?.twoHanded ? 0.62 : 0.52, off: [0.23, -0.22, -0.36], rot: [-0.14, 0.22, 0.08] };
    if (wc === 'spear') return { parts: [{ part: 'haft', mat: isHrt ? 17 : 15, seed: isHrt ? 0.88 : 0.42 }, { part: 'spear_head', mat: headMat, seed: headSeed }], style: 'thrust', scale: 0.56, off: [0.22, -0.22, -0.34], rot: [-0.72, 0.14, 0.06] };
    if (wc === 'sword1h') return { parts: [{ part: 'sword_hilt', mat: 15, seed: 0.42 }, { part: 'shortsword_blade', mat: headMat, seed: headSeed }], style: 'slash', scale: 0.56, off: [0.23, -0.22, -0.36], rot: [-0.20, 0.24, 0.12] };
    if (wc === 'sword2h') return { parts: [{ part: 'sword_hilt', mat: isObs ? 17 : 15, seed: 0.42 }, { part: 'sword_blade', mat: headMat, seed: headSeed }], style: 'slash', scale: 0.60, off: [0.24, -0.24, -0.38], rot: [-0.22, 0.26, 0.14] };
    if (wc === 'wand') {
      const gemMat = def?.boltMat || 17;
      const shaftMat = id.includes('petrified') ? 16 : id.includes('verdant') ? 6 : 15;
      return { parts: [{ part: 'wand_shaft', mat: shaftMat, seed: 0.42 }, { part: 'wand_gem', mat: gemMat, seed: isHrt ? 0.88 : 0.42 }], style: 'recoil', scale: 0.64, off: [0.22, -0.17, -0.34], rot: [-0.06, 0.14, 0.06] };
    }
    if (wc === 'staff') {
      const gemMat = def?.boltMat || 17;
      const shaftMat = id.includes('abyssal') || id.includes('obsidian') ? 16 : id === 'arcane_conduit' || id.includes('worldroot') ? 17 : 15;
      return { parts: [{ part: 'haft', mat: shaftMat, seed: 0.42 }, { part: 'staff_head', mat: gemMat, seed: id === 'arcane_conduit' || isHrt ? 0.88 : 0.42 }], style: 'recoil', scale: def?.tier >= 3 ? 0.60 : 0.54, off: [0.23, -0.22, -0.37], rot: [-0.18, 0.16, 0.06] };
    }
    if (id === 'looking_tube') return { parts: [{ part: 'tube_wood', mat: 15, seed: 0.42 }, { part: 'tube_shell', mat: 16, seed: 0.88 }], style: 'recoil', scale: 0.8, off: [0.22, -0.20, -0.42], rot: [-0.75, 0.25, 0.10] };
    if (id === 'spyglass') return { parts: [{ part: 'spy_brass', mat: 18, seed: 0.42 }, { part: 'spy_leather', mat: 15, seed: 0.42 }], style: 'recoil', scale: 0.8, off: [0.22, -0.20, -0.42], rot: [-0.75, 0.25, 0.10] };
    if (wc === 'bucket') return { parts: [{ part: 'bucket', mat: 15, seed: 0.42 }, ...(player.state.water ? [{ part: 'bucket_water', mat: 23, seed: 0.42 }] : [])], style: 'chop', scale: 0.80, off: [0.25, -0.12, -0.50], rot: [0.12, 0.5, 0] };
    if (wc === 'torch') return { parts: [{ part: 'haft', mat: 15, seed: 0.42 }, { part: 'torch_head', mat: 16, seed: 0.50 }], style: 'chop', scale: 0.52, off: [0.24, -0.22, -0.36], rot: [-0.20, 0.12, 0.08] };
    if (wc === 'sling') return { parts: [{ part: 'sling', mat: 6, seed: 0.42 }], style: 'slash', scale: 0.40, off: [0.19, -0.075, -0.42], rot: [-0.10, 0.30, 0.10] };
    if (wc === 'bow') return { parts: [{ part: 'bow_body', mat: isHrt ? 17 : isObs ? 20 : 15, seed: isHrt ? 0.88 : 0.42 }], style: 'recoil', scale: id === 'crude_bow' ? 0.52 : 0.58, off: [0.21, -0.15, -0.38], rot: [-0.08, 0.18, 0.22] };
    if (wc === 'crossbow') return { parts: [{ part: 'crossbow_body', mat: headMat, seed: headSeed }], style: 'recoil', scale: id === 'light_crossbow' ? 0.56 : 0.64, off: [0.21, -0.16, -0.35], rot: [-0.02, 0.06, 0.02] };
    if (wc === 'gun') return { parts: [{ part: 'gun_body', mat: isSol ? 17 : 18, seed: isSol ? 0.88 : 0.42 }], style: 'recoil', scale: id === 'rivet_revolver' ? 0.48 : (id === 'rail_rifle' || id === 'plasma_lance' ? 0.70 : 0.62), off: [0.21, -0.17, -0.35], rot: [-0.02, 0.06, 0.02] };
    return { parts: [{ part: 'hand', mat: 22, seed: 0.42 }], style: 'punch', scale: 0.68, off: [0.160, -0.105, -0.31], rot: [0.50, 0.36, 0.24] };
  }

  function triggerVmSwing(def, hit = false) {
    const cfg = vmConfig(def);
    vmStyle = cfg.style;
    vmDur = clamp(def?.atkSpeed ?? (vmStyle === 'slash' ? 0.34 : 0.30), 0.18, 0.52);
    vmSwing = 0.001;
    if (hit && (vmStyle === 'chop' || vmStyle === 'mine' || vmStyle === 'slash' || vmStyle === 'thrust')) {
      lky += 0.012; // subtle weighty camera impact kick
    }
  }

  const vehScratch = new Float32Array(256 * 12);
  // the instance's fourth number: a raft's sail, a campfire that is out, charred timber
  const auxOf = (b) => (BOATS[b.type] ? packSail(b) : b.type === 'campfire' ? (b.out ? -1 : 0) : burnAux(b));
  const drawnAt = new WeakMap(); // building -> [its instance list, its place there]
  const paintBuilding = (b) => { const [g, i] = drawnAt.get(b) || []; if (g?.buf && i < g.n) Q.writeBuffer(g.buf, i * 48 + 44, new Float32Array([auxOf(b)])); };
  const bikeQ = (b) => qMul(qAxis(0, 1, 0, b.rot), qMul(qAxis(1, 0, 0, b.nose || 0), qAxis(0, 0, 1, -(b.lean ?? (b.type === 'motorbike' ? -0.14 : 0))))); // its nose is at -z
  const waveOf = (b) => (b.type !== 'carpet' ? 1 : 2 + (b === mount?.b ? 0.55 + 0.45 * min(1, abs(mount.speed) / 9) : 0.4)); // how a carpet ripples
  const heldAt = (b) => (b.type === 'strider' && striderOn.has(b) ? bodyAt(b, striderOn.get(b)) : [b.x, b.y, b.z]);
  function updateBuildingGroupInPlace(type) {
    const def = PIECE_MAP[type];
    if (!def) return;
    const slot = bBufs[def.idx];
    if (!slot || !slot.buf || slot.n <= 0) { rebuildBuildingBuffers(); return; }
    let count = 0;
    for (let i = 0; i < buildings.length; i++) {
      const b = buildings[i];
      if (b.type !== type) continue;
      if (count >= 256) break;
      const rot = b.type === 'door' && b.open ? b.rot + PI * 0.5 : b.rot;
      const q = BOATS[b.type] ? boatQ(b) : b.type === 'strider' ? turnOf(b) : b.type === 'motorbike' || b.type === 'hovercar' || b.type === 'carpet' ? bikeQ(b) : qAxis(0, 1, 0, rot);
      const auxW = auxOf(b);
      const mt = b.matTier ? BUILD_MAT_MAP[b.matTier] : null;
      const o = count * 12;
      const at = heldAt(b); vehScratch[o] = at[0]; vehScratch[o + 1] = at[1]; vehScratch[o + 2] = at[2]; vehScratch[o + 3] = 1;
      vehScratch[o + 4] = q[0]; vehScratch[o + 5] = q[1]; vehScratch[o + 6] = q[2]; vehScratch[o + 7] = q[3];
      vehScratch[o + 8] = mt ? mt.mat : def.mat; vehScratch[o + 9] = mt ? mt.seed : 0.42; vehScratch[o + 10] = waveOf(b); vehScratch[o + 11] = auxW;
      count++;
    }
    if (count !== slot.n) { rebuildBuildingBuffers(); return; }
    Q.writeBuffer(slot.buf, 0, vehScratch.subarray(0, count * 12));
  }

  function rebuildBuildingBuffers() {
    for (const c of chunks.values()) for (const f of c.flowers) if (f.n) clearFlowers(f, buildings);
    for (const c of chunks.values()) if (c.grass.n && clearGrass(c.grass, c.ci, c.cj, buildings)) Q.writeBuffer(c.grass.buf, 0, c.grass.data);
    const groups = BUILD_PIECES.map(() => []);
    const tierGroups = Object.fromEntries(TIER_KEYS.map((t) => [t, []]));
    const beltSegs = [];
    for (const b of buildings) {
      const def = PIECE_MAP[b.type];
      if (!def) continue;
      if (b.type === 'conveyor' && Array.isArray(b.segs) && b.segs.length) {
        for (let j = 0; j < b.segs.length; j++) {
          const s = b.segs[j];
          beltSegs.push(s.x, s.y, s.z, 1, s.q[0], s.q[1], s.q[2], s.q[3], 19, 0.42, 1, 0);
        }
        continue;
      }
      const rot = b.type === 'door' && b.open ? b.rot + PI * 0.5 : b.rot;
      const q = BOATS[b.type] ? boatQ(b) : b.type === 'strider' ? turnOf(b) : b.type === 'motorbike' || b.type === 'hovercar' || b.type === 'carpet' ? bikeQ(b) : qAxis(0, 1, 0, rot);
      const auxW = auxOf(b);
      const matTierId = b.matTier || def.defaultMat || null;
      const mt = matTierId ? BUILD_MAT_MAP[matTierId] : null;
      const targetGroup = tierGroups[matTierId + '_' + b.type] || groups[def.idx];
      drawnAt.set(b, [tierBufs[matTierId + '_' + b.type] || bBufs[def.idx], targetGroup.length / 12]);
      targetGroup.push(...heldAt(b), 1, q[0], q[1], q[2], q[3], mt ? mt.mat : def.mat, mt ? mt.seed : 0.42, waveOf(b), auxW);
    }
    for (let i = 0; i < BUILD_PIECES.length; i++) {
      if (bBufs[i].buf) { bBufs[i].buf.destroy(); bBufs[i].buf = null; }
      const g = groups[i];
      bBufs[i].n = g.length / 12;
      if (bBufs[i].n > 0) bBufs[i].buf = buf(new Float32Array(g), BU.VERTEX);
    }
    for (const t of TIER_KEYS) {
      if (tierBufs[t].buf) { tierBufs[t].buf.destroy(); tierBufs[t].buf = null; }
      const g = tierGroups[t];
      tierBufs[t].n = g.length / 12;
      if (tierBufs[t].n > 0) tierBufs[t].buf = buf(new Float32Array(g), BU.VERTEX);
    }
    if (beltSegBuf.buf) { beltSegBuf.buf.destroy(); beltSegBuf.buf = null; }
    beltSegBuf.n = beltSegs.length / 12;
    if (beltSegBuf.n > 0) beltSegBuf.buf = buf(new Float32Array(beltSegs), BU.VERTEX);

    // Rebuild sagging catenary power cables for all auto-linked power nodes
    const net = computePowerLinks(buildings, POWER_GEN, POWER_USE);
    const cables = [];
    for (let i = 0; i < net.links.length; i++) {
      const lk = net.links[i];
      const p0 = mastOf(lk.a);
      const p1 = mastOf(lk.b);
      const segs = catenarySegments(p0, p1);
      const live = lk.powered ? 1 : 0;
      for (let j = 0; j < segs.length; j++) {
        const s = segs[j];
        cables.push(s.x, s.y, s.z, 1, s.q[0], s.q[1], s.q[2], s.q[3], 20, 0.5, live, 0);
      }
    }
    if (cableBuf.buf) { cableBuf.buf.destroy(); cableBuf.buf = null; }
    cableBuf.n = cables.length / 12;
    if (cableBuf.n > 0) cableBuf.buf = buf(new Float32Array(cables), BU.VERTEX);
  }

  const FOG_CELL = 24;
  const FOG_REVEAL_R = 140;
  const explored = new Set();
  let fogAllRevealed = false;
  let lastFogX = 1e9, lastFogZ = 1e9;
  let mapHud = null;

  function revealFogAt(wx, wz, rad = FOG_REVEAL_R) {
    lastFogX = wx; lastFogZ = wz;
    const rCells = ceil(rad / FOG_CELL);
    const cx0 = floor(wx / FOG_CELL), cz0 = floor(wz / FOG_CELL);
    const r2 = rad * rad;
    let added = false;
    for (let dz = -rCells; dz <= rCells; dz++) {
      for (let dx = -rCells; dx <= rCells; dx++) {
        const cx = cx0 + dx, cz = cz0 + dz;
        const px = (cx + 0.5) * FOG_CELL - wx, pz = (cz + 0.5) * FOG_CELL - wz;
        if (px * px + pz * pz <= r2) {
          const k = `${cx},${cz}`;
          if (!explored.has(k)) { explored.add(k); added = true; }
        }
      }
    }
    if (added) mapHud?.markDirty();
    return added;
  }

  function fogVis(wx, wz) {
    if (fogAllRevealed) return 1;
    const fx = wx / FOG_CELL - 0.5, fz = wz / FOG_CELL - 0.5;
    const x0 = floor(fx), z0 = floor(fz);
    const tx = fx - x0, tz = fz - z0;
    const sx = tx * tx * (3 - 2 * tx), sz = tz * tz * (3 - 2 * tz);
    const v00 = explored.has(`${x0},${z0}`) ? 1 : 0;
    const v10 = explored.has(`${x0 + 1},${z0}`) ? 1 : 0;
    const v01 = explored.has(`${x0},${z0 + 1}`) ? 1 : 0;
    const v11 = explored.has(`${x0 + 1},${z0 + 1}`) ? 1 : 0;
    return mix(mix(v00, v10, sx), mix(v01, v11, sx), sz);
  }

  const doSave = async (toast = false) => {
    if (dead) return false; // the page is on its way out: a late save would undo a wipe or an import
    if (scene) return scene.saved; // it was saved as the scene began, and nothing has happened since
    const kept = await writeSave({
      seed: WORLD_SEED, land: LAND, shores: SHORES,
      dayTime,
      pos: [F[CX], F[CY], F[CZ]],
      yaw: F[YAW],
      pitch: F[PIT],
      walk: F[WALK],
      gnd: F[GND],
      player: player.exportState(),
      buildings,
      explored: packCells(explored),
      weather: weather.export(),
      burnt: burning.export(), picked: orchard.export(), planted: planting.export(), flotsam: flotsam.export(), raids: raids.export(), seas: seas.export(), vision: readVision(vision), pets: pets.export(), horses: horses.export(), loot: loot.export(),
    });
    if (toast) { player.showLoot(kept ? '💾 Game Saved' : '⚠️ The game could not be saved', 1.6); hudUI.sync(); }
    return !!kept;
  };
  const scheduleSave = () => {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => { doSave(false); }, 1200);
  };
  const toggleInv = (open = !invOpen, reCapture = true, tab = null) => {
    if (menu || dead) return;
    invOpen = open;
    hudUI.setInventoryOpen(invOpen, tab);
    if (invOpen) {
      release();
      if (document.pointerLockElement) document.exitPointerLock?.();
    } else {
      suppressMenuUntil = performance.now() + 400;
      if (reCapture && !mob) capture();
    }
  };
  const toggleMach = (b, reCapture = true) => {
    if (menu || dead) return;
    machOpen = b || null; if (b?.type === 'harbor') machOpenLast = b.id;
    hudUI.setMachineOpen(machOpen, lastGrid);
    if (machOpen) {
      release();
      if (document.pointerLockElement) document.exitPointerLock?.();
    } else {
      suppressMenuUntil = performance.now() + 400;
      if (reCapture && !mob) capture();
    }
  };
  const toggleDev = (open = !devOpen, reCapture = false) => {
    if (menu || dead) return;
    devOpen = open;
    devCon.setOpen(devOpen);
    if (devOpen) {
      release();
      if (document.pointerLockElement) document.exitPointerLock?.();
    } else {
      suppressMenuUntil = performance.now() + 400;
      if (reCapture && !mob) capture();
    }
  };
  const devCon = createDevConsole({
    touch: mob,
    onClose: () => toggleDev(false, false),
    spawnMob: (id, stars) => {
      if (id === 'swarm') { const [from, S] = Object.entries(MOBBERS)[max(0, stars) % 4], n = combatAI.spawnSwarm(from, F[CX] + F[FX] * 14, F[CZ] + F[FZ] * 14, max(1, cardinalAt(F[CX], F[CZ]).ring)); return n ? `${n} ${S.name}s, 14 m ahead. ${S.hint}` : 'No room for another swarm'; }
      if (Object.hasOwn(SORTS, id)) { const h = horses.putWild(F[CX] + sin(F[YAW]) * 12, F[CZ] - cos(F[YAW]) * 12, id); return h ? `${horseName(h)}, 12 m ahead (${paces(h)})` : 'No footing for it there'; }
      if (id === 'pack') return spawnDevSpawner(0, F[CX], F[CZ], F[FX], F[FZ]);
      const spIdx = SPAWNER_DEFS.findIndex((s) => s.id === id);
      if (spIdx >= 0) return spawnDevSpawner(spIdx, F[CX], F[CZ], F[FX], F[FZ]);
      const m = spawnDynMob(id, F[CX] + F[FX] * 9, F[CZ] + F[FZ] * 9, max(1, cardinalAt(F[CX], F[CZ]).ring), null, stars);
      return m ? `Spawned ${m.name} (${m.maxHp} HP · ${m.role} · ${profileText(m.kind, 13)})` : null;
    },
    tpIsles: (nth) => {
      const p = allMasts().slice().sort((a, b) => hypot(a.x - F[CX], a.z - F[CZ]) - hypot(b.x - F[CX], b.z - F[CZ]))[nth - 1]; if (!p) return null;
      const [x, z] = fromPlace(p, 0, 9), y = landH(x, z);
      sailingRaft = null; drivingTank = null; offMount(); F[CX] = x; F[CY] = y + EYE + 0.05; F[CZ] = z; F[VX] = F[VY] = F[VZ] = 0; F[WALK] = 1; F[GND] = y; F[YAW] = -p.rot; placesAt = [1e9, 0]; revealFogAt(x, z);
      return `Teleported to ${p.name} → (${round(x)}, ${round(z)})`;
    },
    tpPlace: (what, dir, ring, second) => {
      const p = placeById(`${what === 'port' ? 'harbor' : 'landmark'}:${dir}${ring}${second ? 'b' : 'a'}`); if (!p) return null;
      const [x, y, z] = p.type === 'harbor' ? ashore(p) : [...fromPlace(p, 0, -48), 0].map((v, i, a) => (i === 1 ? landH(a[0], a[1]) : i === 2 ? a[1] : v));
      sailingRaft = null; drivingTank = null; offMount(); F[CX] = x; F[CY] = y + EYE + 0.05; F[CZ] = z; F[VX] = F[VY] = F[VZ] = 0; F[WALK] = 1; F[GND] = y; F[YAW] = p.type === 'harbor' ? -p.rot : PI - p.rot; placesAt = [1e9, 0]; revealFogAt(x, z); return `Teleported to ${p.name} → (${round(x)}, ${round(z)})`;
    },
    tpCity: (dir) => {
      const c = cityOf({ N: 'north', S: 'south', E: 'east', W: 'west' }[dir]); if (!c) return null; const W = c.civ === 'west' ? 1 : c.civ === 'east' ? -1 : 0, x = c.x + W * (CITY_HALF + 40), z = c.z + (W ? 0 : CITY_HALF + 40), y = landH(x, z);
      sailingRaft = null; drivingTank = null; offMount(); F[CX] = x; F[CY] = y + EYE + 0.05; F[CZ] = z; F[VX] = F[VY] = F[VZ] = 0; F[WALK] = 1; F[GND] = y; F[YAW] = W * -PI / 2; F[PIT] = 0.1; revealFogAt(x, z); return `Teleported before ${c.name} → (${round(x)}, ${round(z)})`;
    },
    tpOutpost: (n) => {
      const o = allOutposts()[n - 1]?.settle(); if (!o) return null; const [x, z] = outOf(o, 0, 62), y = landH(x, z);
      sailingRaft = null; drivingTank = null; offMount(); F[CX] = x; F[CY] = max(y, 0.5) + EYE + 0.05; F[CZ] = z; F[VX] = F[VY] = F[VZ] = 0; F[WALK] = 1; F[GND] = y; F[YAW] = Math.atan2(o.x - x, -(o.z - z)); F[PIT] = 0.05; revealFogAt(x, z); return `Teleported before ${o.name}, ${SORT[o.kind]} → (${round(x)}, ${round(z)})`;
    },
    outposts: (n) => {
      const s = player.state.outposts, l = allOutposts(); if (Number.isFinite(n)) { l.forEach((o, i) => { if (i < n && !isTaken(s, o.id)) { s.wars[o.id] = { ...freshWar(), won: ['post'], done: [...o.wards[0].jobs], down: o.wards[0].guard.map((g) => g.id) }; seeOutpost(o); } }); feelLoss(cityOf('north')); outDraw.again(); mapHud?.markDirty?.(); scheduleSave(); }
      const t = takenOf(s, 'north'); return `${t} of ${l.length} northern outposts taken · ${STEPS.slice(1, stepOf(t) + 1).join(' · ') || 'Ironhold has not felt it yet'}`;
    },
    tpForge: (dir, ring) => {
      const cmap = { N: 'north', S: 'south', E: 'east', W: 'west', NORTH: 'north', SOUTH: 'south', EAST: 'east', WEST: 'west' };
      const civ = cmap[dir] || 'west';
      const site = findNearestDungeon(civ, ring, F[CX], F[CZ]);
      if (!site) return null;
      const enterZ = site.z - (site.gridN * site.cellSize) * 0.5 - 3.5;
      const gy = landH(site.x, enterZ);
      F[CX] = site.x; F[CZ] = enterZ; F[CY] = max(gy, 0) + 1.85;
      F[VX] = F[VY] = F[VZ] = 0; F[WALK] = 1;
      F[YAW] = 0; F[PIT] = -0.05;
      revealFogAt(F[CX], F[CZ]);
      player.discoverForge(site);
      mapHud?.markDirty?.();
      return `Teleported to ${site.icon} ${site.dungeonName} (${site.name} · ${civ.toUpperCase()} R${ring}) → (${site.x}, ${round(enterZ)})`;
    },
    biomeInfo: () => {
      const sp = biomeSpec(F[CX], F[CZ]);
      return `${regionName(F[CX], F[CZ])} | ring=${sp.tier} dom=${sp.card.dominant} sub=${sp.subBiome} h=${sp.h.toFixed(1)}m moist=${sp.moist.toFixed(2)} dynMobs=${dynMobs.length}`;
    },
    getFlags: () => ({ ...dev }),
    toggleFlag: (key, force) => {
      dev[key] = force !== undefined ? Boolean(force) : !dev[key];
      if (key === 'creative') player.state.creative = dev.creative;
      if (key === 'god') player.state.god = dev.god;
      hudUI.sync();
      return dev[key];
    },
    setSpeed: (v) => { dev.speed = v; },
    teleport: (tx, tz, ty) => {
      sailingRaft = null; drivingTank = null; offMount(); raftSpeed = 0; tankSpeed = 0;
      let bx = tx, bz = tz, gy = landH(tx, tz);
      if (ty === null && gy < 2.2) {
        // Spiral search nearby for solid dry inland ground (well above surf/waves)
        let bestH = gy;
        outer: for (let r = 14; r <= 700; r += 14) {
          const steps = max(8, floor((TAU * r) / 16));
          for (let k = 0; k < steps; k++) {
            const a = (k / steps) * TAU;
            const cx = tx + cos(a) * r, cz = tz + sin(a) * r;
            const h = landH(cx, cz);
            if (h > bestH) { bestH = h; bx = cx; bz = cz; }
            if (h >= 2.6) { gy = h; break outer; }
          }
        }
        gy = bestH;
      }
      const y = ty !== null ? ty : max(gy, 0.5) + EYE;
      F[CX] = bx; F[CY] = y; F[CZ] = bz;
      F[VX] = F[VY] = F[VZ] = 0;
      F[WALK] = y > 0.2 ? 1 : 0;
      F[GND] = max(gy, 0);
      return [bx, y, bz];
    },
    setWet: (pct) => { player.state.wet = WET.full * pct / 100; player.state.parch = 0; hudUI.sync(); },
    setFed: (pct) => { player.state.fed = FED.full * pct / 100; player.state.starve = 0; hudUI.sync(); },
    heal: () => {
      player.state.fed = max(player.state.fed, FED.full); player.state.wet = WET.full;
      player.state.health = player.state.maxHealth;
      player.state.stamina = player.state.maxStamina;
      player.state.mana = player.state.maxMana;
      player.state.oxygen = player.state.maxOxygen;
      player.state.exhausted = false;
      hudUI.sync();
    },
    giveItem: (id, qty) => {
      const rem = player.addItem(id, qty);
      hudUI.sync();
      scheduleSave();
      return qty - rem;
    },
    giveBatch: (all, qty) => {
      let n = 0;
      for (const def of Object.values(ITEMS)) {
        if (!all && def.kind !== 'mat') continue;
        if (all && def.id === 'hands') continue;
        const left = player.addItem(def.id, def.maxStack === 1 ? 1 : qty);
        if (left < (def.maxStack === 1 ? 1 : qty)) n++;
      }
      hudUI.sync();
      scheduleSave();
      return n;
    },
    clearInv: (all) => {
      player.clearBag(all);
      hudUI.sync();
      scheduleSave();
    },
    raid: () => { // tonight, and at once
      if (raiders || raids.plan) return 'A raid is already on its way';
      const p = duskFalls(true); if (!p) return 'Nothing to raid: it takes 8 pieces of structure, away from the home islands, with dry land beside them';
      dayTime = lastDay = 0.82; p.at = 0.82; return `${p.force.length} raiders on their way`;
    },
    setTime: (hr) => { dayTime = (((hr / 24) % 1) + 1) % 1; },
    setWind: (deg, str) => {
      weather.lockWind(deg, str);
    },
    burn: () => {
      for (let t = 1; t < 12; t += 0.2) {
        const x = F[CX] + F[FX] * t, y = F[CY] + F[FY] * t, z = F[CZ] + F[FZ] * t;
        for (const b of buildings) if (buildingPieceD(b, x, y, z) > -0.15) return blaze.light(b, 0) ? `Set alight: ${PIECE_MAP[b.type].name}` : `${PIECE_MAP[b.type].name} does not burn, or burns already.`;
        for (const c of chunksNear(x, z)) for (const nd of c.nodes) if (burning.fit(nd) && hypot(nd.x - x, nd.z - z) < nd.r && y < nd.y + nd.h && burning.ignite(c, nd)) return `Set alight: ${nd.whole.name}`;
      }
      return null;
    },
    critter: (kind, d) => critters.call(kind, F[CX] + sin(F[YAW]) * d, F[CZ] - cos(F[YAW]) * d),
    birds: (name, d) => flocks.call(name, F[CX] + sin(F[YAW]) * d, F[CZ] - cos(F[YAW]) * d, d * 0.3),
    caves: () => cavesNear(F[CX], F[CZ], 1500).map((w) => ({ ...w, d: hypot(w.mouth[0] - F[CX], w.mouth[1] - F[CZ]), way: wayTo(w.mouth[0] - F[CX], w.mouth[1] - F[CZ]) })).sort((a, b) => a.d - b.d),
    wrecks: () => wrecksNear(F[CX], F[CZ], 1500).map((w) => ({ ...w, d: hypot(w.x - F[CX], w.z - F[CZ]), way: wayTo(w.x - F[CX], w.z - F[CZ]) })).sort((a, b) => a.d - b.d),
    crates: () => [...flotsam.all.values()].filter((f) => !f.open).map((f) => ({ ...f, d: hypot(f.x - F[CX], f.z - F[CZ]), way: wayTo(f.x - F[CX], f.z - F[CZ]) })).sort((a, b) => a.d - b.d),
    sea: (kind = 'drift') => { // one thing met now, off the way you look
      const c = cardinalAt(F[CX], F[CZ]), met = Object.hasOwn(CALLS, kind) && seas.meet(CALLS[kind], { x: F[CX], z: F[CZ], rot: sailingRaft ? sailingRaft.rot : -F[YAW], ring: c.ring, land: c.dominant }); if (!met) return CALLS[kind] ? 'No open water that way' : 'sea [drift|hulk|squall|raid]';
      sight(met); return `${kind}: ${round(hypot(met.x - F[CX], met.z - F[CZ]))} m to the ${wayTo(met.x - F[CX], met.z - F[CZ])}`;
    },
    crate: (whole) => flotsam.call(F[CX] + sin(F[YAW]) * 2.6, F[CZ] - cos(F[YAW]) * 2.6, whole),
    grow: (days) => { growTrees(days * DAY_LEN); scheduleSave(); return planting.count(); },
    strikeTree: () => {
      const me = [F[CX], F[CY], F[CZ]], d = 22, t = burning.target(chunksNear(me[0], me[2]), me[0] + sin(F[YAW]) * d, me[2] - cos(F[YAW]) * d, me, buildings);
      if (t) strikeAt({ x: t.nd.x, z: t.nd.z, dist: d, ground: true, tree: t });
      return t?.nd.name;
    },
    strike: () => { const a = F[YAW] + (Math.random() - 0.5), d = 500 + Math.random() * 1200; strikeAt({ x: F[CX] + sin(a) * d, z: F[CZ] - cos(a) * d, dist: d, ground: true }); },
    setWeather: (name) => weather.force(name),
    getWeather: () => `${weather.name()}${weather.forced ? ` (held: ${weather.forced})` : ''} | ${Object.entries(weather.here).map(([k, v]) => `${k}=${v.toFixed(2)}`).join(' ')}`,
    setResearch: (arg) => {
      const r = player.state.research;
      if (arg === 'all') { r.t1 = r.t2 = r.t3 = r.t4 = true; player.applyUpgrades(); scheduleSave(); return 'Unlocked all Research Tiers (t1–t4).'; }
      if (arg === 'reset') { r.t1 = r.t2 = r.t3 = r.t4 = false; player.applyUpgrades(); scheduleSave(); return 'Reset all Research Tiers.'; }
      if (arg in r) { r[arg] = !r[arg]; player.applyUpgrades(); scheduleSave(); return `Research ${arg}: ${r[arg] ? 'UNLOCKED' : 'LOCKED'}`; }
      return `Unknown tier "${arg}".`;
    },
    setUpgrade: (arg) => {
      const u = player.state.upgrades;
      if (arg === 'all') { u.tunic = u.satchel = u.amulet = u.glider = true; player.applyUpgrades(); scheduleSave(); return 'Equipped all Workbench upgrades.'; }
      if (arg === 'reset') { u.tunic = u.satchel = u.amulet = u.glider = false; player.applyUpgrades(); scheduleSave(); return 'Reset all Workbench upgrades.'; }
      if (arg in u) { u[arg] = !u[arg]; player.applyUpgrades(); scheduleSave(); return `Upgrade ${arg}: ${u[arg] ? 'ON' : 'OFF'}`; }
      return `Unknown upgrade "${arg}".`;
    },
    giveGear: (id) => { // put straight on: rings and the like in the next place free, or the last
      const many = { ring: 'rings', piercing: 'piercings', tattoo: 'tattoos' }[AUGMENTS[id].slot], slot = AUGMENTS[id].slot + (many ? min(9, player.state.augments[many].length) : '');
      if (!player.equipAugment(slot, id)) return false; hudUI.sync(); scheduleSave(); return true;
    },
    setAugment: (slot, augId) => {
      if (slot === 'reset') {
        const a = player.state.augments;
        a.head = a.body = a.legs = a.feet = a.socket = a.offhand = a.implant = a.relic = null;
        a.rings = []; a.piercings = []; a.tattoos = [];
        player.applyUpgrades(); scheduleSave();
        return 'Cleared all equipped augments.';
      }
      if (player.equipAugment(slot, augId === 'none' ? null : augId)) {
        hudUI.sync(); scheduleSave();
        const syn = player.state.augBonuses.synergies;
        return `Equipped ${augId || 'none'} in ${slot}.${syn.length ? ` Synergies: ${syn.join(', ')}` : ''}`;
      }
      return `Cannot equip "${augId}" in slot "${slot}". Use "augment list".`;
    },
    setSkill: (sk, lv) => {
      if (!player.setSkillLevel(sk, lv)) return `Unknown skill "${sk}"`;
      hudUI.sync(); scheduleSave();
      return sk === 'all' ? `Set all skills to Lv. ${Math.round(clamp(lv, 0, 100))}` : `Set ${sk} to Lv. ${Math.round(clamp(lv, 0, 100))}`;
    },
    setFog: (arg) => {
      if (arg === 'all') { fogAllRevealed = true; mapHud?.markDirty(); return 'Discovery Fog disabled (entire map revealed).'; }
      if (arg === 'reset') { fogAllRevealed = false; explored.clear(); revealFogAt(F[CX], F[CZ]); mapHud?.markDirty(); scheduleSave(); return 'Discovery Fog reset to current area.'; }
      const r = Number(arg);
      if (Number.isFinite(r) && r > 0) { fogAllRevealed = false; revealFogAt(F[CX], F[CZ], clamp(r, 40, 2000)); scheduleSave(); return `Revealed ${round(clamp(r, 40, 2000))} m around player.`; }
      return 'Usage: reveal <all|reset|radius>';
    },
    setCapstones: (arg) => {
      const c = player.state.capstones;
      if (arg === 'all') { c.north = c.south = c.west = c.east = true; scheduleSave(); return 'Unlocked all 4 Civilization Capstones (N+S Starship & W+E Interplanar Gate ready!).'; }
      if (arg === 'reset') { c.north = c.south = c.west = c.east = false; scheduleSave(); return 'Reset all Civilization Capstones.'; }
      if (arg in c) { c[arg] = !c[arg]; scheduleSave(); return `Capstone ${arg}: ${c[arg] ? 'UNLOCKED' : 'LOCKED'}`; }
      return 'Usage: capstones <all|reset|north|south|west|east>';
    },
    inspect: () => {
      const card = cardinalAt(F[CX], F[CZ]);
      const r = player.state.resonance;
      const flags = Object.entries(dev).filter(([k, v]) => k !== 'speed' && v).map(([k]) => k.toUpperCase()).join(' ') || 'NONE';
      const lines = [
        `Pos: (${F[CX].toFixed(1)}, ${F[CY].toFixed(1)}, ${F[CZ].toFixed(1)}) · ${regionName(F[CX], F[CZ])}`,
        `Ring ${card.ring} (${round(card.dist)} m) · N:${(card.wN * 100) | 0}% S:${(card.wS * 100) | 0}% E:${(card.wE * 100) | 0}% W:${(card.wW * 100) | 0}% · WarZone:${(card.warZone * 100) | 0}%`,
        `Resonance: ${r.mode} (Tech ${r.techLoad.toFixed(1)} @ ${round(r.techEff * 100)}% | Magic ${r.magicLoad.toFixed(1)} @ ${round(r.magicEff * 100)}%)`,
        `Buildings: ${buildings.length} · Power: ${lastGrid.demand}/${lastGrid.gen} W · Codex: ${player.state.codex.length}/${LORE_ENTRIES.length} · Flags: ${flags}`,
      ];
      if (aimTarget?.node) lines.push(`Aim Target: ${aimTarget.node.name} [${aimTarget.node.type}] @ ${aimTarget.dist.toFixed(1)} m`);
      return lines;
    },
    resonanceReport: () => {
      const r = player.state.resonance;
      return `Resonance [${r.mode}] — TechLoad: ${r.techLoad.toFixed(2)} (${round(r.techEff * 100)}% eff) | MagicLoad: ${r.magicLoad.toFixed(2)} (${round(r.magicEff * 100)}% eff) | Interference: ${round(r.interference * 100)}%`;
    },
    save: () => doSave(true),
    clearBuildings: () => {
      const n = buildings.length;
      buildings.length = 0;
      sailingRaft = null;
      rebuildBuildingBuffers();
      scheduleSave();
      return n;
    },
    resetWorld: async (seed) => {
      dead = true;
      await clearSave();
      beginWorld((seed || (Math.random() * 0x7fffffff)) | 1);
      location.reload();
    },
  });
  player.setStations(() => stationsNear(buildings, F[CX], F[CY] - EYE, F[CZ]));
  const hudUI = createHud(player, {
    carvings: () => carvings(),
    dishLooks: () => !!vision, mirrorPlaces: (b) => mirrorPlaces(b), onMirror: (b, id) => openMirror(b, id),
    onCraft: () => { playSfx('craft'); scheduleSave(); },
    onInventoryClose: () => toggleInv(false),
    onSelectBuildPiece: (idx) => { beltStart = null; buildPieceIdx = idx; hudUI.syncBuild(true, buildPieceIdx, false, buildMode, buildLocked, buildYOff, null, activeBuildMat().id); },
    onSelectBuildMat: (idx) => {
      const next = ((idx % BUILD_MATERIALS.length) + BUILD_MATERIALS.length) % BUILD_MATERIALS.length;
      if (player.isBuildMatUnlocked(BUILD_MATERIALS[next].id)) buildMatIdx = next;
      hudUI.syncBuild(player.getSelectedDef()?.kind === 'build', buildPieceIdx, false, buildMode, buildLocked, buildYOff, null, activeBuildMat().id);
    },
    onMachineClose: () => toggleMach(null),
    onMachineChanged: () => { rebuildBuildingBuffers(); scheduleSave(); },
    getBuildings: () => buildings,
    onWren: (what, v) => dealWithWren(what, v), onNewWorld: () => startScene(null), onEnding: (path) => startScene(path),
    voyages: (id) => {
      const from = placeById(id), boat = mooredAt(from), HOME = { id: 'home', name: 'The Starting Islands', x: SPAWN_XZ[0], z: SPAWN_XZ[1] };
      return { boat: boat && PIECE_MAP[boat.type].name, to: [HOME, ...player.state.places.filter((k) => k !== id).map(placeById).filter((p) => p?.type === 'harbor')].map((p) => {
        const dist = hypot(p.x - from.x, p.z - from.z); return { id: p.id, name: p.name, dist, way: wayTo(p.x - from.x, p.z - from.z), hours: dist / PASSAGE / DAY_LEN * 24 };
      }).sort((a, b) => a.dist - b.dist) };
    },
    onVoyage: (id) => voyage(id),
    onGateTeleport: (tx, ty, tz) => {
      sailingRaft = null; drivingTank = null; offMount(); raftSpeed = 0; tankSpeed = 0;
      const gy = landH(tx, tz);
      F[CX] = tx; F[CY] = max(ty, max(gy, 0.5) + EYE); F[CZ] = tz;
      F[VX] = F[VY] = F[VZ] = 0; F[WALK] = 1; F[GND] = max(gy, 0);
      playSfx('mana');
      player.showLoot(`🌀 Warped via Planetary Gate → (${round(tx)}, ${round(tz)})`, 2.2);
      scheduleSave();
    },
    onQuickStack: () => {
      const crates = buildings.filter((b) => b.type === 'storage' && hypot(b.x - F[CX], b.y - F[CY], b.z - F[CZ]) <= 18);
      if (!crates.length) { player.setStatus('No Storage Crate within 18 m', 1.4); return; }
      const pinned = new Set(player.state.hotbars.filter(Boolean));
      let moved = 0;
      let anyFull = false;
      for (const [id, cnt] of Object.entries(player.state.bag)) {
        if (cnt <= 0 || pinned.has(id) || ITEMS[id]?.kind !== 'mat') continue;
        let rem = cnt;
        const ordered = [
          ...crates.filter((c) => (ensureMachineState(c).outBuf[id] || 0) > 0),
          ...crates.filter((c) => !(ensureMachineState(c).outBuf[id] || 0)),
        ];
        for (const c of ordered) {
          if (rem <= 0) break;
          const buf = ensureMachineState(c).outBuf;
          const space = max(0, STORAGE_CAP - bufTotal(buf));
          if (space <= 0) continue;
          const take = min(rem, space);
          buf[id] = (buf[id] || 0) + take;
          rem -= take;
          moved += take;
        }
        if (rem <= 0) delete player.state.bag[id];
        else { player.state.bag[id] = rem; anyFull = true; }
      }
      if (moved > 0) {
        playSfx('rummage');
        player.showLoot(anyFull ? `📦 Quick-stacked ${moved} materials (crates full)` : `📦 Quick-stacked ${moved} materials into nearby Storage`, 1.8);
        scheduleSave();
      } else if (anyFull) {
        player.setStatus('Nearby Storage Crates are full (500 cap)', 1.5);
      } else {
        player.setStatus('No unpinned materials to quick-stack', 1.3);
      }
    },
  });
  initAudio(() => [F[CX], F[CY], F[CZ], F[YAW]], $('vs'), $('vn'), $('ms'), $('mn'));

  // ---------------------------------------------------------------- procedural meshes
  await say('Building procedural geometry…', 0.14, 900);
  // oaks: [lod][variant] wood meshes, each with its leaf cards; Low quality starts one level down
  const OAK_LOD = (LV > 1 ? [1, 2, 2] : [0, 1, 2]).map((lod) => [0, 1].map((k) => meshOak(k, lod).build()));
  const SPONGE = [
    [[[0, 0, 0.5], [0.34, 0, 0.6], [0.5, 0.2, 0.85], [0.6, 0.6, 1], [0.55, 0.95, 1], [0.47, 1.08, 1], [0.38, 1.1, 0.9], [0.3, 1.0, 0.45], [0.26, 0.6, 0.15], [0, 0.35, 0.05]], 18, 0.3, 9],
    [[[0, 0, 0.5], [0.2, 0, 0.6], [0.26, 0.5, 0.85], [0.4, 1.25, 1], [0.4, 1.42, 1], [0.33, 1.48, 0.9], [0.26, 1.38, 0.4], [0.18, 0.8, 0.12], [0, 0.5, 0.05]], 16, 0.35, 8],
    [[[0, 0, 0.5], [0.5, 0, 0.7], [0.72, 0.18, 1], [0.74, 0.38, 1], [0.62, 0.5, 0.9], [0.48, 0.42, 0.45], [0.4, 0.2, 0.15], [0, 0.14, 0.06]], 18, 0.25, 10],
  ];
  const meshes = [
    meshChunk(1, 3), meshChunk(7, 3), meshChunk(13, 3), meshChunk(22, 3),
    ...SPONGE.map((p) => meshLathe(...p)),
    meshCoral(0), meshCoral(1), meshTubes(),
  ].map((m) => m.build());

  meshes.push(
    meshFluke(), meshShip().build(), meshManta().build(), meshSwimmer(FISH_K).build(),
    meshChunk(3).build(), meshChunk(11).build(), meshChunk(29).build(),
    meshChunk(5, 3).build(), meshChunk(17, 3).build(), meshChunk(41, 3).build(),
    meshChunk(9, 1).build(), meshCoral(0, 1).build(), meshCoral(1, 1).build(),
    meshChunk(5, 2, 1).build(), meshChunk(17, 2, 1).build(), meshChunk(41, 2, 1).build(),
    ...[BARRACUDA, CHEVRON, DOLPHIN_K, TUNA_K].map((k) => meshSwimmer(k).build()),
    meshSwimmer(SHARK_K).build(), meshTurtle(0).build(), meshTurtle(1).build(), meshTurtle(2).build(),
    meshSwimmer(IDOL).build(), meshSwimmer(BUTTERFLY).build(), meshSwimmer(BOXFISH).build(),
    meshPalm().build(),
    meshBird(0).build(), meshBird(1).build(), meshBird(2).build(),
    meshShell(0).build(), meshShell(1).build(), meshShell(2).build(), meshShell(3).build(),
    meshJelly().build(), meshPine(0).build(), meshPine(1).build(), meshPine(2).build(), OAK_LOD[0][0], OAK_LOD[0][1], meshCrystal().build(),
    meshRabbit().build(), meshDeer(0).build(), meshDeer(1).build(), meshWolf().build(), meshLeopard().build(),
    ...BUILD_PIECES.map((p) => meshBuilding(p.id).build()),
    meshBeltItem().build(),
    meshBeltSeg().build(),
    meshCableSeg().build(),
    meshSpellOrb().build(),
    meshDrone().build(),
    meshImp().build(),
    meshRuin(0).build(), meshRuin(1).build(), meshRuin(2).build(), meshRuin(3).build(), meshRuin(4).build(),
  );

  const NB_PIECES = BUILD_PIECES.length;
  const RUIN = meshes.slice(-5);
  const IMP = meshes[meshes.length - 6];
  const DRONE = meshes[meshes.length - 7];
  const SPELL_ORB = meshes[meshes.length - 8];
  const CABLE_SEG = meshes[meshes.length - 9];
  const BELT_SEG = meshes[meshes.length - 10];
  const BELT_ITEM = meshes[meshes.length - 11];
  const BMESH = meshes.slice(-NB_PIECES - 11, -11);
  const M_PRE = meshes.slice(0, -NB_PIECES - 11);
  const LEOPARD = M_PRE[M_PRE.length - 1], WOLF = M_PRE[M_PRE.length - 2];
  const DEER = M_PRE.slice(-4, -2), RABBIT = M_PRE[M_PRE.length - 5];
  const CRYSTAL = M_PRE[M_PRE.length - 6];
  const VM_MESH = {};
  for (const part of VM_PARTS) {
    const m = part.startsWith('hand') ? meshHand({ hand: 0.5, hand_half: 0.75, hand_fist: 1 }[part]) : meshViewmodel(part).build();
    VM_MESH[part] = m;
    meshes.push(m);
  }
  const CRAWL = [0, 1, 2].map((k) => [false, true].map((far) => { const cm = meshCrawler(k, far).build(); meshes.push(cm); return cm; })); // crab, lobster, coconut crab: near, far
  const DEN_M = [0, 1, 2].map((k) => [false, true].map((far) => { const cm = meshReef(k, far).build(); meshes.push(cm); return cm; })); // moray, octopus, cuttlefish: near, far
  const FAN_PALM = meshFanPalm().build(); meshes.push(FAN_PALM);
  const FERN_M = meshFern().build(); meshes.push(FERN_M);
  const ELEPHANT_M = meshElephantEar().build(); meshes.push(ELEPHANT_M);
  const FROND_M = Array.from({ length: FROND_KINDS }, (_, k) => meshFallenFrond(k).build()); meshes.push(...FROND_M);
  const BRANCH_M = BRANCHES.map((_, k) => meshBranch(k).build()); meshes.push(...BRANCH_M);
  const COCONUT_M = meshCoconut().build(); meshes.push(COCONUT_M);
  const HERB_M = HERBS.map((_, k) => meshHerb(k).build()); meshes.push(...HERB_M);
  const SHAPE_M = Object.fromEntries(Object.keys(TREE_SHAPES).map((s) => [s, (LV > 1 ? [1, 2, 2] : [0, 1, 2]).map((lod) => meshFruitTree(s, lod).build())]));
  const FRUIT_TREE_M = FRUITS.map((f) => SHAPE_M[f.shape]), FRUIT_M = FRUITS.map((_, k) => [false, true].map((far) => meshFruit(k, far).build())); meshes.push(...Object.values(SHAPE_M).flat(), ...FRUIT_M.flat());
  const FLOWER_M = [false, true].map((far) => FLOWER_MESHES.map((f) => meshFlower(f, far).build())); meshes.push(...FLOWER_M.flat()); // near, far
  const LIZARD_M = meshLizard().build(); meshes.push(LIZARD_M);
  const SKELETON_M = meshSkeleton().build(); meshes.push(SKELETON_M);
  const STRIDE_M = [0, 1].map((k) => meshStriderLeg(k).build()); meshes.push(...STRIDE_M);
  const CASE_M = meshCase().build(); meshes.push(CASE_M);
  const WREN_M = Object.fromEntries(Object.entries(WREN).map(([k, [make]]) => [k, make().build()])); meshes.push(...Object.values(WREN_M));
  const PROP_M = Object.fromEntries(Object.entries(PROPS).map(([k, [make]]) => [k, make().build()])); meshes.push(...Object.values(PROP_M));
  const SEA_M = { hulk: meshHulk().build(), raider: meshRaider().build() }; meshes.push(...Object.values(SEA_M));
  const CRATE_M = [0, 1, 2, 3, 4].map((k) => meshCrate(k).build()); meshes.push(...CRATE_M);
  const TIER_MESH = {};
  for (const t of TIER_KEYS) {
    const lm = meshBuilding(t.replace(/^wood_/, 'log_')).build();
    TIER_MESH[t] = lm;
    meshes.push(lm);
  }
  const SPAWNER_M = NESTS.map((k) => { const sm = meshCreature(k).build(); meshes.push(sm); return sm; }); // the nests, on skeletons like the mobs
  const DUNGEON_M = Object.fromEntries(['steel', 'solaris', 'obsidian', 'heartwood'].map((k) => [k, ['wall', 'pillar'].map((p) => { const dm = meshDungeon(k, p).build(); meshes.push(dm); return dm; })]));
  const SANCTUM_M = [0, 1, 2, 3].map((k) => { const sm = meshSanctumForge(k).build(); meshes.push(sm); return sm; });
  const DYN_MOB_M = {
    moth: (() => { const mm = meshMob('moth').build(); meshes.push(mm); return mm; })(),
    ...Object.fromEntries(CREATURES.map((k) => { const mm = meshCreature(k).build(); meshes.push(mm); return [k, mm]; })),
  };
  const CRITTER_M = Object.fromEntries(CRITTERS.map((k) => { const cm = meshCreature(k).build(); meshes.push(cm); return [k, cm]; }));
  const BIRD_EXTRA = [3, 4, 5, 6, 7, 8, 9, 10, 11].map((k) => { const bm = meshBird(k).build(); meshes.push(bm); return bm; });
  const far = (m) => { const b = m.build(); meshes.push(b); return b; }; // the same animals for a distance
  const FAR = new Map([FISH_K, IDOL, BUTTERFLY, BOXFISH, TUNA_K, BARRACUDA, CHEVRON, SHARK_K, DOLPHIN_K].map((k) => [k, far(meshSwimmer(k, true))]));
  const WHITE_M = [far(meshSwimmer(GREAT_WHITE)), far(meshSwimmer(GREAT_WHITE, true))];
  const BIRD_FAR = BIRDS.map((_, k) => far(meshBird(k, true))), STAND_M = BIRDS.map((b, k) => b.stand && [far(meshBird(k, false, true)), far(meshBird(k, true, true))]);
  const TURKEY_M = [far(meshTurkey()), far(meshTurkey(true))];
  const ROCK_SEED = [1, 7, 13, 22], BIG_SEED = [5, 17, 41];
  const ROCK_M = ROCK_SEED.map((k, i) => [meshes[i], far(meshChunk(k, 2, 1)), far(meshChunk(k, 1, 1))]);
  const STONE_FAR = [...[3, 11, 29].map((k) => far(meshChunk(k, 1))), ...BIG_SEED.map((k) => far(meshChunk(k, 1, 1)))];
  const SPONGE_FAR = SPONGE.map(([p, , lump]) => far(meshLathe(p, 8, lump))), TUBES_FAR = far(meshTubes(true)), JELLY_FAR = far(meshJelly(true));
  const PINE_LOD1 = [0, 1, 2].map((k) => { const pm = meshPine(k, 1).build(); meshes.push(pm); return pm; });
  const PINE_LOD2 = [0, 1, 2].map((k) => { const pm = meshPine(k, 2).build(); meshes.push(pm); return pm; });
  meshes.push(...OAK_LOD[1], ...OAK_LOD[2]);
  const PLACE_M = PLACE_MESHES.map((f) => { const pm = f().build(); meshes.push(pm); return pm; });
  let nV = 0, nI = 0;
  for (const m of meshes) { m.v0 = nV; m.i0 = nI; nV += m.nv; nI += m.ib.length; }
  const allV = new Uint8Array(nV * 16), allI = new Uint32Array(nI);
  for (const m of meshes) { allV.set(new Uint8Array(m.vb), m.v0 * 16); allI.set(m.ib, m.i0); }
  const vbMesh = buf(allV, BU.VERTEX), ibMesh = buf(allI, BU.INDEX);
  // leaf cards: own buffers, because their vertices carry UVs
  const folM = [...new Set(meshes.map((m) => m.leaves).filter(Boolean))];
  let nFV = 0, nFI = 0;
  for (const l of folM) { l.v0 = nFV; l.i0 = nFI; nFV += l.nv; nFI += l.ib.length; }
  const folV = new Uint8Array(nFV * LEAF_STRIDE), folI = new Uint32Array(nFI);
  for (const l of folM) { folV.set(new Uint8Array(l.vb), l.v0 * LEAF_STRIDE); folI.set(l.ib, l.i0); }
  const vbFolM = buf(folV, BU.VERTEX), ibFolM = buf(folI, BU.INDEX);
  const PINE = M_PRE.slice(-11, -8), JELLY = M_PRE[M_PRE.length - 12];
  const PINE_LOD = [PINE, PINE_LOD1, PINE_LOD2];
  const SHELL = M_PRE.slice(-16, -12), BIRD_BASE = M_PRE.slice(-19, -16), PALM = M_PRE[M_PRE.length - 20], M0 = M_PRE.slice(0, -20);
  const BIRD = [...BIRD_BASE, ...BIRD_EXTRA];
  const MANTA = M0[12], FISH = M0[13], BARRA = M0.slice(-11, -9), DOLPHIN = M0[M0.length - 9], TUNA = M0[M0.length - 8], SHARK = M0[M0.length - 7], TURTLE = M0.slice(-6, -3), REEF = [...M0.slice(-3, -1), M0[M0.length - 1], M0[M0.length - 1]];
  // [near, far]
  const HERD = {
    fish: [FISH, FAR.get(FISH_K)], shark: [SHARK, FAR.get(SHARK_K)], dolphin: [DOLPHIN, FAR.get(DOLPHIN_K)], tuna: [TUNA, FAR.get(TUNA_K)],
    barra: [[BARRA[0], FAR.get(BARRACUDA)], [BARRA[1], FAR.get(CHEVRON)]], reef: [IDOL, BUTTERFLY, BOXFISH, BOXFISH].map((k, i) => [REEF[i], FAR.get(k)]), bird: BIRD.map((b, i) => [b, BIRD_FAR[i]]),
  };

  rseed(15);
  const ibSnowB = buf(Float32Array.from({ length: 9000 * 4 }, rnd), BU.VERTEX), nSnow = 9000;
  const nFall = LV > 1 ? 7000 : LV ? 14000 : 22000, ibFall = buf(Float32Array.from({ length: nFall * 4 }, rnd), BU.VERTEX); // raindrops and flakes

  // ---------------------------------------------------------------- bake rock detail texture
  await pipes.ready(pWater, pRB, pRays, pPost, pDetail, pMip8);
  const bgWater = device.createBindGroup({ layout: pWater.gpu.getBindGroupLayout(0), entries: [{ binding: 0, resource: { buffer: uboW } }] });
  {
    const e = device.createCommandEncoder();
    let r = e.beginRenderPass({ colorAttachments: [colorAtt(tDetail.createView({ baseMipLevel: 0, mipLevelCount: 1 }), true)] });
    r.setPipeline(pDetail.gpu); r.draw(3); r.end();
    for (let i = 1; i < 11; i++) {
      r = e.beginRenderPass({ colorAttachments: [colorAtt(tDetail.createView({ baseMipLevel: i, mipLevelCount: 1 }), true)] });
      r.setPipeline(pMip8.gpu); r.setBindGroup(0, blitBG(tDetail.createView({ baseMipLevel: i - 1, mipLevelCount: 1 }))); r.draw(3); r.end();
    }
    Q.submit([e.finish()]);
  }

  // ---------------------------------------------------------------- chunk streaming
  const chunks = new Map();
  const ckey = (i, j) => (i + 32768) * 65536 + (j + 32768);
  const slot = (i) => ((i % KS) + KS) % KS;
  let building = false, chunkVer = 0;
  let away = null; // what the Scrying Mirror shows: { x, y, z, name, shown, sky, face }

  // Off-thread Web Worker for procedural chunk meshing, flora, fauna & collision
  let chunkWorker = null;
  let workerSeq = 0;
  const workerJobs = new Map();
  try {
    if (typeof Worker !== 'undefined' && typeof __CHUNK_WORKER_SRC__ === 'string') {
      const wBlob = new Blob([`self.__WORX_SEED=${WORLD_SEED};self.__WORX_SHORES=${SHORES};self.__WORX_LV=${LV};${__CHUNK_WORKER_SRC__}`], { type: 'application/javascript' });
      const wUrl = URL.createObjectURL(wBlob);
      chunkWorker = new Worker(wUrl);
      URL.revokeObjectURL(wUrl);
      chunkWorker.onmessage = (ev) => {
        const { id, col, T, Wd, ground, sights, plan, news, error } = ev.data;
        if (news) learn(news);
        const job = workerJobs.get(id);
        if (!job) return;
        workerJobs.delete(id);
        if (error) job.reject(new Error(error));
        else job.resolve(ground || sights || plan || { col, T, Wd });
      };
      chunkWorker.onerror = (err) => {
        console.warn('[worx] chunkWorker fallback:', err?.message || err);
        chunkWorker = null;
        for (const [, job] of workerJobs) job.reject(err);
        workerJobs.clear();
      };
    }
  } catch (e) {
    console.warn('[worx] chunkWorker unavailable, using main thread:', e);
    chunkWorker = null;
  }

  const askWorker = (msg, xfer = []) => new Promise((resolve, reject) => {
    const id = ++workerSeq;
    workerJobs.set(id, { resolve, reject });
    chunkWorker.postMessage({ id, ...msg }, xfer);
  });
  const rockOf = (ci, cj, { H, pr = chunkPrims(ci, cj) } = {}) => density(GN, NY, GN, ci * CHK - MG * VS, OY, cj * CHK - MG * VS, pr, 36, H);
  // who lives in a chunk too far off to be there: it is made as any other, and thrown away
  async function askWhoLives([ci, cj]) {
    const D = await rockOf(ci, cj, await askWorker({ ci, cj })), v = vision, sights = await askWorker({ ci, cj, D, harvested: getHarvestedList(), look: true }, [D.buffer]);
    if (vision && vision === v) v.marks.push(...sights);
  }
  async function buildChunk(ci, cj) {
    const rock = (ground) => rockOf(ci, cj, ground);
    let D = null;
    if (chunkWorker) {
      try {
        D = await rock(await askWorker({ ci, cj }));
        const { col, T, Wd } = await askWorker({ ci, cj, D, harvested: getHarvestedList() }, [D.buffer]);
        return uploadChunk(ci, cj, col, T, Wd);
      } catch (err) {
        console.warn('[worx] worker build failed, retrying on main thread:', err);
        D = null;
      }
    }
    D ||= await rock();
    await drive(clean(D));
    const col = await drive(buildCollide(D));
    const T = await drive(buildTerrain(D, ci, cj));
    const Wd = await drive(makeChunk(D, T, ci, cj));
    await nextFrame();
    return uploadChunk(ci, cj, col, T, Wd);
  }

  // the light, the ground and its height near the eye are windows of KS by KS chunks that wrap round (wgsl.js), so only one place at a time can be in them
  const beside = (c, x, z) => abs(c.ci - floor(x / CHK)) <= RAD + 1 && abs(c.cj - floor(z / CHK)) <= RAD + 1;
  function putMaps({ ci, cj, maps: [vol, gm, hm] }) {
    Q.writeTexture({ texture: tVol, origin: [slot(ci) * CVX / 2, 0, slot(cj) * CVX / 2] }, vol, { bytesPerRow: CVX, rowsPerImage: NY / 2 }, [CVX / 2, NY / 2, CVX / 2]);
    Q.writeTexture({ texture: tMap, origin: [slot(ci) * 128, slot(cj) * 128] }, gm, { bytesPerRow: 512 }, [128, 128]);
    Q.writeTexture({ texture: tLand, origin: [slot(ci) * 128, slot(cj) * 128] }, hm, { bytesPerRow: 512 }, [128, 128]);
  }
  const windowAt = (x, z) => { for (const c of chunks.values()) if (beside(c, x, z)) putMaps(c); };
  function uploadChunk(ci, cj, col, T, Wd) {
    const c = { ci, cj, key: ckey(ci, cj), col, propCol: Wd.propCol, nodes: Wd.nodes, fauna: Wd.fauna, bufs: [], nv: T.nv, nIdx: T.ib.length, size: CHK, T: { start: T.start, lo: T.lo, hi: T.hi }, dist: 0 };
    const mk = (data, usage) => { const b = buf(data, usage); c.bufs.push(b); return b; };
    if (T.nv) { c.vbT = mk(new Uint8Array(T.vb), BU.VERTEX); c.ibT = mk(T.ib, BU.INDEX); }
    const nSolid = Wd.solids.data.length / 12;
    const solidData = new Float32Array((nSolid + 1) * 12);
    solidData.set(Wd.solids.data);
    solidData.set([0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1, 0], nSolid * 12);
    const gr = Wd.grass;
    clearGrass(gr, ci, cj, buildings);
    c.grass = { n: gr.n, data: gr.data, start: gr.start, lo: gr.lo, hi: gr.hi, buf: gr.n ? mk(gr.data, BU.VERTEX | BU.COPY_DST) : null };
    const fresh = waterSurface(ci, cj, landH);
    c.fresh = fresh && { n: fresh.ib.length, vb: mk(fresh.data, BU.VERTEX), ib: mk(fresh.ib, BU.INDEX) };
    c.ibS = mk(solidData, BU.VERTEX); c.nSolid = nSolid; c.solids = Wd.solids.ranges; c.rocks = Wd.solids.rocks;
    const inst = (o, data) => ({ n: o.n, start: o.start, lo: o.lo, hi: o.hi, buf: o.n && data ? mk(data, BU.VERTEX) : null });
    c.shells = Wd.shells.map((o) => ({ ...inst(o, null), data: o.data, buf: o.n ? mk(o.data, BU.VERTEX | BU.COPY_DST) : null })); // kept, to be picked up
    c.rk = Wd.chunks.map((o) => inst(o, o.data));
    c.pr = Wd.props.map((o) => inst(o, o.data));
    c.big = inst(Wd.big, new Uint8Array(Wd.big.buf));
    c.bigF = inst(Wd.bigF, new Uint8Array(Wd.bigF.buf));
    c.small = inst(Wd.small, new Uint8Array(Wd.small.buf));
    const list = (data, w) => ({ n: data.length / w, data, buf: data.length ? mk(data, BU.VERTEX) : null });
    const crawlers = (data) => list(data, 8); // their numbers are kept, to choose a mesh by distance (drawCrawlers, drawHerd)
    c.fish = crawlers(Wd.fish); c.mantas = list(Wd.mantas, 8); c.sharks = crawlers(Wd.sharks); c.whites = crawlers(Wd.whites);
    c.dolphins = crawlers(Wd.dolphins); c.tunas = crawlers(Wd.tunas);
    c.crawl = Wd.crawl.map(crawlers); c.barras = Wd.barras.map(crawlers); c.den = Wd.den.map(crawlers);
    c.turtles = Wd.turtles.map((t) => list(t, 8)); c.reef = Wd.reef.map(crawlers);
    c.bubbles = list(Wd.bubbles, 8); c.palms = list(Wd.palms, 12);
    c.fanPalms = list(Wd.fanPalms || [], 12); c.ferns = list(Wd.ferns || [], 12);
    c.elephantEars = list(Wd.elephantEars || [], 12); c.fronds = Wd.fronds.map((f) => list(f, 12)); c.branches = Wd.branches.map((b) => list(b, 12));
    c.herbs = Wd.herbs.map((h) => list(h, 12)); c.flowerHosts = Wd.flowerHosts; c.fruitTrees = Wd.fruitTrees.map((t) => ({ n: t.length / 12, data: t, buf: t.length ? mk(t, BU.VERTEX | BU.COPY_SRC) : null })); // copied from, when one is planted
    c.flowers = Wd.flowers.map((data) => {
      const n = data.length / 12, f = { n, data, live: new Uint8Array(n).fill(1), sizes: Float32Array.from({ length: n }, (_, i) => data[i * 12 + 3]) };
      if (n) clearFlowers(f, buildings);
      return f;
    });
    c.skeletons = list(Wd.skeletons || [], 12);
    c.pines = Wd.pines.map((p) => list(p, 12)); c.oaks = Wd.oaks.map((o) => list(o, 12)); c.crystals = list(Wd.crystals, 12);
    c.birds = Wd.birds.map(crawlers); c.glints = inst(Wd.glints, Wd.glints.data);
    c.birdData = c.birds.map((b) => b.data);
    c.jellies = list(Wd.jellies, 8);
    c.rabbits = list(Wd.rabbits, 8);
    c.deer = Wd.deer.map((d) => list(d, 8));
    c.shoreCrabs = crawlers(Wd.shoreCrabs);
    c.wolves = list(Wd.wolves, 8);
    c.leopards = list(Wd.leopards, 8);
    c.lizards = list(Wd.lizards || [], 8);
    c.coconutCrabs = crawlers(Wd.coconutCrabs || new Float32Array(0));
    c.turkeys = crawlers(Wd.turkeys || new Float32Array(0));
    c.ruins = Wd.ruins.map((r) => list(r, 12));
    c.spawners = (Wd.spawners || [[], [], [], [], [], []]).map((s) => list(s, 12));
    c.dungeonWalls = list(Wd.dungeonWalls || [], 12);
    c.dungeonPillars = list(Wd.dungeonPillars || [], 12);
    c.dungeonOf = Wd.dungeonPillars?.length ? (Wd.dungeonPillars[9] > 0.78 ? { 18: 'solaris', 17: 'heartwood' } : { 18: 'steel', 17: 'obsidian' })[Wd.dungeonPillars[8]] : null;
    c.sanctumForges = (Wd.sanctumForges || [[], [], [], []]).map((s) => list(s, 12));
    c.solitarySpawns = Wd.solitarySpawns || [];
    c.maps = [Wd.volD, Wd.gm, Wd.hm]; const eye = away?.shown ? away : { x: F[CX], z: F[CZ] }; if (beside(c, eye.x, eye.z)) putMaps(c);
    return c;
  }

  const addChunk = (c) => { chunks.set(c.key, c); grazing.restore(c); planting.restore(c); orchard.restore(c); burning.restore(c); chunkVer++; };
  const chunksNear = (x, z) => [...chunks.values()].filter((c) => abs((c.ci + 0.5) * CHK - x) < CHK && abs((c.cj + 0.5) * CHK - z) < CHK);
  function dropChunk(c) { burning.drop(c); for (const b of c.bufs) b.destroy(); chunks.delete(c.key); chunkVer++; }
  const chunkAt = (x, z) => chunks.get(ckey(floor(x / CHK), floor(z / CHK)));

  function wanted(x, z) {
    const ci = floor(x / CHK), cj = floor(z / CHK);
    let best = null, bd = 1e9;
    for (let j = cj - RAD; j <= cj + RAD; j++) {
      for (let i = ci - RAD; i <= ci + RAD; i++) {
        if (chunks.has(ckey(i, j))) continue;
        const d = hypot((i + 0.5) * CHK - x, (j + 0.5) * CHK - z);
        if (d < bd) { bd = d; best = [i, j]; }
      }
    }
    return best;
  }

  function stream() {
    for (const c of [...chunks.values()]) if (!beside(c, F[CX], F[CZ]) && !(away && beside(c, away.x, away.z))) dropChunk(c);
    if (building) return;
    const w = wanted(F[CX], F[CZ]) || (away && wanted(away.x, away.z));
    if (!w && vision?.todo.length && chunkWorker) { building = true; askWhoLives(vision.todo.shift()).catch((e) => console.warn('[worx] the dish:', e)).finally(() => { building = false; }); }
    if (!w) return;
    building = true;
    buildChunk(w[0], w[1]).then(addChunk).catch((e) => console.error(e)).finally(() => { building = false; });
  }

  // ---------------------------------------------------------------- harbours and landmarks: drawn from much further off than the chunks they stand in
  const MAX_PARTS = 160, placeData = new Float32Array(MAX_PARTS * 12), placeBuf = device.createBuffer({ size: placeData.byteLength, usage: BU.VERTEX | BU.COPY_DST });
  const placeParts = []; // [mesh, first instance, how many]; and which place each instance belongs to
  let placeOwner = [], placesAt = [1e9, 0];
  function framePlaces() {
    const cx = F[CX], cz = F[CZ];
    if (hypot(cx - placesAt[0], cz - placesAt[1]) > 60) { placesAt = [cx, cz]; const all = placesNear(cx, cz, SIGHT); seenPlaces = all; if (!away?.shown) closePlaces = all.filter((p) => hypot(p.x - cx, p.z - cz) < 320); }
    const parts = seenPlaces.flatMap((p) => partsOf(p).map((q) => [p, ...q])).sort((a, b) => a[1] - b[1]).slice(0, MAX_PARTS), night = UB[67];
    placeParts.length = 0; placeOwner = parts.map((q) => q[0]);
    parts.forEach(([p, k, mat, seed], i) => {
      const last = placeParts[placeParts.length - 1]; if (last && last[0] === k) last[2]++; else placeParts.push([k, i, 1]);
      let x = p.x, y = p.y, z = p.z, sc = p.type === 'landmark' ? GIANT : 1;
      if (k === 1 && p.type === 'isles') { const a = fromPlace(p, 5.2, -4); x -= a[0] - p.x; z -= a[1] - p.z; y += MAST - LAMP_Y; } // the same lamp, but at the masthead
      if (k === 1 && night > 0.05) { // a light at night looks as large from far off as its glare
        sc = 1 + clamp((hypot(x - cx, z - cz) - 150) / 260, 0, 8) * night; const a = fromPlace(p, 5.2, -4); x -= (a[0] - p.x) * (sc - 1); z -= (a[1] - p.z) * (sc - 1); y -= LAMP_Y * (sc - 1);
      }
      placeData.set([x, y, z, sc, 0, sin(p.rot / 2), 0, cos(p.rot / 2), mat, seed, 1.25, 0], i * 12); // 1.25: seen from afar (fogFar)
    });
    if (parts.length) Q.writeBuffer(placeBuf, 0, placeData, 0, parts.length * 12);
  }
  const cityDraw = createCityDraw({ device, queue: Q, BU, buf, onReady: () => { lastSunSh = [0, -1, 0]; } }); // the shadows are drawn anew once there is something to cast them
  // those whose ground has been worked out, which the worker is asked for as they come in sight
  const asked = new Set(), outpostsReady = (x, z, r) => outpostsNear(x, z, r).filter((o) => {
    if (o.ready || !chunkWorker) return true; if (!asked.has(o.id)) { asked.add(o.id); askWorker({ outpost: o.id }).then((p) => { o.adopt(p); }).catch(() => {}).finally(() => { asked.delete(o.id); outDraw.again(); }); } return false;
  });
  const outDraw = createCityDraw({ device, queue: Q, BU, buf, onReady: () => { lastSunSh = [0, -1, 0]; }, all: { find: outpostsReady, kinds: OUTPOST_KINDS, mesh: meshOutpost, of: OUT_KINDS, high: Object.fromEntries(Object.entries(OUT_KINDS).map(([k, v]) => [k, v.high || 8])), seen: OUT_SEEN, fine: OUT_FINE, far: 1500, looks: outLook } });
  const roadDraw = createRoadDraw({ device, queue: Q, BU, buf, onReady: () => { lastSunSh = [0, -1, 0]; } });
  // ---------------------------------------------------------------- rolling shadow maps
  const shS = [0, 1].map(() => ({ cx: 0, cz: 0, set: new Set(), clear: true, view: null }));
  shS[0].view = tShadow[0].createView(); shS[1].view = tShadow[1].createView();
  let shAct = 0, shPend = -1;

  // a spot whose shadows have changed: wiped, and drawn again by the chunks that reach it, now or within the twentieth of a second
  const patches = new Map();
  function patchShadow(id, x, y, z, r, now = false) { const p = patches.get(id); if (p) { p.now ||= now; p.r = max(p.r, r); } else patches.set(id, { x, y, z, r, now }); }
  let patchT = 0;
  function patchShadows(e) {
    if (!patches.size || (F[TIME] - patchT < 0.05 && F[TIME] >= patchT && ![...patches.values()].some((p) => p.now))) return;
    patchT = F[TIME];
    for (const p of patches.values()) for (const k of [shAct, shPend]) {
      const s = shS[k]; if (!s || s.clear) continue;
      const m = UBS[k], on = (i, x, y, z) => m[i] * x + m[i + 4] * y + m[i + 8] * z, w = p.r / 225;
      const u = on(16, p.x, p.y, p.z) + m[28], v = on(17, p.x, p.y, p.z) + m[29], px = (t) => clamp(round((t * 0.5 + 0.5) * SHADOW), 0, SHADOW);
      const x0 = px(u - w), x1 = px(u + w), y0 = px(-v - w), y1 = px(-v + w); if (x1 <= x0 || y1 <= y0) continue;
      const rect = [x0, y0, x1 - x0, y1 - y0], h = CHK / 2 + 4;
      const r = e.beginRenderPass({ colorAttachments: [], depthStencilAttachment: { view: s.view, depthLoadOp: 'load', depthStoreOp: 'store' } });
      r.setPipeline(pWipe.gpu); r.setScissorRect(...rect); r.draw(3); r.end();
      for (const c of chunks.values()) {
        if (!s.set.has(c.key)) continue;
        const cx = (c.ci + 0.5) * CHK, cz = (c.cj + 0.5) * CHK, reach = (i) => abs(m[i]) * h + abs(m[i + 4]) * 48 + abs(m[i + 8]) * h + w;
        if (abs(on(16, cx, 28, cz) + m[28] - u) < reach(16) && abs(on(17, cx, 28, cz) + m[29] - v) < reach(17)) bakeChunk(e, k, c, rect);
      }
    }
    patches.clear();
  }

  function bakeChunk(e, k, c, rect = null) {
    const r = e.beginRenderPass({ colorAttachments: [], depthStencilAttachment: { view: shS[k].view, depthLoadOp: 'load', depthStoreOp: 'store' } });
    if (rect) r.setScissorRect(...rect);
    r.setBindGroup(0, bg0s[k]);
    if (c.nv) { r.setPipeline(pTerrSh.gpu); r.setVertexBuffer(0, c.vbT); r.setVertexBuffer(1, c.ibS); r.setIndexBuffer(c.ibT, 'uint32'); r.drawIndexed(c.nIdx, 1, 0, 0, c.nSolid); }
    r.setPipeline(pSolidSh.gpu); r.setVertexBuffer(0, vbMesh); r.setVertexBuffer(1, c.ibS); r.setIndexBuffer(ibMesh, 'uint32');
    for (let i = 0; i < 13; i++) { const g = c.solids[i], m = i < 12 ? meshes[i] : COCONUT_M; if (g[1]) r.drawIndexed(m.ib.length, g[1], m.i0, m.v0, g[0]); }
    if (c.palms.n) { r.setVertexBuffer(1, c.palms.buf); r.drawIndexed(PALM.ib.length, c.palms.n, PALM.i0, PALM.v0, 0); }
    if (c.fanPalms.n) { r.setVertexBuffer(1, c.fanPalms.buf); r.drawIndexed(FAN_PALM.ib.length, c.fanPalms.n, FAN_PALM.i0, FAN_PALM.v0, 0); }
    for (let k = 0; k < 3; k++) if (c.pines[k].n) { const m = PINE_LOD1[k]; r.setVertexBuffer(1, c.pines[k].buf); r.drawIndexed(m.ib.length, c.pines[k].n, m.i0, m.v0, 0); }
    for (let k = 0; k < 2; k++) if (c.oaks[k].n) { const m = OAK_LOD[1][k]; r.setVertexBuffer(1, c.oaks[k].buf); r.drawIndexed(m.ib.length, c.oaks[k].n, m.i0, m.v0, 0); }
    c.fruitTrees.forEach((t, k) => { if (t.n) { const m = FRUIT_TREE_M[k][1]; r.setVertexBuffer(1, t.buf); r.drawIndexed(m.ib.length, t.n, m.i0, m.v0, 0); } });
    if (c.crystals.n) { r.setVertexBuffer(1, c.crystals.buf); r.drawIndexed(CRYSTAL.ib.length, c.crystals.n, CRYSTAL.i0, CRYSTAL.v0, 0); }
    for (let k = 0; k < 5; k++) if (c.ruins[k].n) { r.setVertexBuffer(1, c.ruins[k].buf); r.drawIndexed(RUIN[k].ib.length, c.ruins[k].n, RUIN[k].i0, RUIN[k].v0, 0); }
    if (!LV) for (let i = 0; i < NCHUNK; i++) if (c.rk[i].n) { r.setVertexBuffer(1, c.rk[i].buf); r.drawIndexed(meshes[14 + i].ib.length, c.rk[i].n, meshes[14 + i].i0, meshes[14 + i].v0, 0); }
    if (!LV) for (let i = 0; i < 6; i++) if (c.pr[i].n) { r.setVertexBuffer(1, c.pr[i].buf); r.drawIndexed(meshes[4 + i].ib.length, c.pr[i].n, meshes[4 + i].i0, meshes[4 + i].v0, 0); }
    if (c.palms.n || c.fanPalms.n || [...c.oaks, ...c.pines, ...c.fruitTrees].some((o) => o.n)) {
      r.setPipeline(pFolSh.gpu); r.setBindGroup(1, bgFol); r.setVertexBuffer(0, vbFolM); r.setIndexBuffer(ibFolM, 'uint32');
      for (let k = 0; k < 2; k++) drawLeaves(r, c.oaks[k], OAK_LOD[1][k]);
      for (let k = 0; k < 3; k++) drawLeaves(r, c.pines[k], PINE_LOD1[k]);
      drawLeaves(r, c.palms, PALM); drawLeaves(r, c.fanPalms, FAN_PALM);
      c.fruitTrees.forEach((t, k) => drawLeaves(r, t, FRUIT_TREE_M[k][1]));
    }
    if (placeParts.length && closePlaces.some((p) => floor(p.x / CHK) === c.ci && floor(p.z / CHK) === c.cj)) {
      r.setPipeline(pSolidSh.gpu); r.setVertexBuffer(0, vbMesh); r.setIndexBuffer(ibMesh, 'uint32'); r.setVertexBuffer(1, placeBuf);
      for (const [k, first, n] of placeParts) for (let i = first; i < first + n; i++) { const p = placeOwner[i], m = PLACE_M[k]; if (floor(p.x / CHK) === c.ci && floor(p.z / CHK) === c.cj) r.drawIndexed(m.ib.length, 1, m.i0, m.v0, i); }
    }
    if (cityDraw.casts(c.ci, c.cj)) { r.setPipeline(pSolidSh.gpu); cityDraw.shade(r, c.ci, c.cj, (id) => !!hereCity && gatesOf(hereCity)(id)); }
    if (outDraw.casts(c.ci, c.cj)) { r.setPipeline(pSolidSh.gpu); outDraw.shade(r, c.ci, c.cj, () => false); }
    if (roadDraw.casts(c.ci, c.cj)) { r.setPipeline(pSolidSh.gpu); roadDraw.shade(r, c.ci, c.cj); }
    if (c.big.n) { r.setPipeline(pLeafSh.gpu); r.setVertexBuffer(0, c.big.buf); r.draw(6, c.big.n); }
    r.end();
  }

  const SUN_STEP = LV > 1 ? 0.998 : 0.9994; // cosine of how far the sun moves before its shadows are drawn anew, all at once: 3.6 or 2 degrees
  function updateShadow(e, per) {
    const sunShift = SUN[0] * lastSunSh[0] + SUN[1] * lastSunSh[1] + SUN[2] * lastSunSh[2];
    if (shPend < 0 && (hypot(F[CX] - shS[shAct].cx, F[CZ] - shS[shAct].cz) > 70 || sunShift < SUN_STEP)) {
      shPend = 1 - shAct;
      const p = shS[shPend];
      p.cx = (floor(F[CX] / CHK) + 0.5) * CHK; p.cz = (floor(F[CZ] / CHK) + 0.5) * CHK;
      p.set.clear(); p.clear = true; shadowMat(shPend, p.cx, p.cz);
      lastSunSh = [SUN[0], SUN[1], SUN[2]];
    }
    const ready = [...chunks.values()].sort((a, b) => hypot(a.ci * CHK - F[CX], a.cj * CHK - F[CZ]) - hypot(b.ci * CHK - F[CX], b.cj * CHK - F[CZ]));
    for (const k of [shAct, shPend]) {
      if (k < 0) continue;
      const s = shS[k]; let n = 0;
      if (s.clear) { e.beginRenderPass({ colorAttachments: [], depthStencilAttachment: { view: s.view, depthClearValue: 1, depthLoadOp: 'clear', depthStoreOp: 'store' } }).end(); s.clear = false; }
      for (const c of ready) if (n < per && !s.set.has(c.key)) { bakeChunk(e, k, c); s.set.add(c.key); n++; }
    }
    if (shPend >= 0 && ready.every((c) => shS[shPend].set.has(c.key))) { shAct = shPend; shPend = -1; }
  }

  // ---------------------------------------------------------------- render targets
  const PIXMAX = 2560 * 1440, PIXMIN = mob ? 25e4 : 5e5, DETMIN = 0.4;
  let W = 0, H = 0, DW = 0, DH = 0;
  let pix = +SV[1] || (LV > 1 ? 41e4 : mob ? 1280 * 720 : PIXMAX);
  let det = +SV[2] || 1;
  let dynN = 0, dynT = 0, dynG = 0, dynGN = 0, dynBad = 0, dynOk = 0, dynWait = 3;
  let passScene, passRays, passBlur, bgBlur, passPost, bgRays = [], bgPost, bloomPass = [], bloomBG = [], targets = [];
  const NB = 6;

  function resize() {
    const dprCap = LV === 0 ? 1.5 : LV === 1 ? 1.25 : 1.0;
    const rDpr = min(devicePixelRatio || 1, dprCap);
    DW = max(2, round(canvas.clientWidth * rDpr));
    DH = max(2, round(canvas.clientHeight * rDpr));
    const s = min(1, sqrt(pix / (DW * DH)));
    const w = max(2, round(DW * s) & ~1), h = max(2, round(DH * s) & ~1);
    if (w === W && h === H) return;
    dynN = dynG = dynGN = 0; dynT = -300;
    W = w; H = h; canvas.width = W; canvas.height = H;
    ctx.configure({ device, format: FMT, alphaMode: 'opaque' });
    for (const t of targets) t.destroy();
    const tMS = tex(AA > 1 ? W : 1, H, HDR, TU.RENDER_ATTACHMENT, { samples: AA });
    const tDp = tex(W, H, DEPTH, TU.RENDER_ATTACHMENT | TU.TEXTURE_BINDING, { samples: AA });
    const tRes = tex(W, H, HDR, TU.RENDER_ATTACHMENT | TU.TEXTURE_BINDING);
    const tRay = tex(W / 2, H / 2, HDR, TU.RENDER_ATTACHMENT | TU.TEXTURE_BINDING);
    const tRay2 = tex(W / 2, H / 2, HDR, TU.RENDER_ATTACHMENT | TU.TEXTURE_BINDING);
    targets = [tMS, tDp, tRes, tRay, tRay2];
    const bl = [];
    for (let i = 0; i < NB; i++) {
      const t = tex(max(1, W >> (i + 1)), max(1, H >> (i + 1)), HDR, TU.RENDER_ATTACHMENT | TU.TEXTURE_BINDING);
      bl.push(t); targets.push(t);
    }
    const vDp = tDp.createView(), vRes = tRes.createView(), vRay = tRay.createView(), vRay2 = tRay2.createView(), vBl = bl.map((t) => t.createView());
    passScene = {
      colorAttachments: [{ view: AA > 1 ? tMS.createView() : vRes, resolveTarget: AA > 1 ? vRes : undefined, loadOp: 'clear', storeOp: AA > 1 ? 'discard' : 'store', clearValue: [0, 0, 0, 1] }],
      depthStencilAttachment: { view: vDp, depthClearValue: 0, depthLoadOp: 'clear', depthStoreOp: 'store' },
    };
    passRays = { colorAttachments: [colorAtt(vRay, true)] };
    passBlur = { colorAttachments: [colorAtt(vRay2, true)] };
    bgBlur = device.createBindGroup({ layout: pRB.gpu.getBindGroupLayout(0), entries: [{ binding: 0, resource: vRay }] });
    passPost = { colorAttachments: [{ view: null, loadOp: 'clear', storeOp: 'store', clearValue: [0, 0, 0, 1] }] };
    bgRays = [0, 1].map((k) => device.createBindGroup({
      layout: pRays.gpu.getBindGroupLayout(0),
      entries: [
        { binding: 0, resource: { buffer: ubo } }, { binding: 1, resource: sRep }, { binding: 2, resource: sCmp },
        { binding: 3, resource: shS[k].view }, { binding: 4, resource: tWater.createView() }, { binding: 5, resource: vDp },
        { binding: 6, resource: tVol.createView() }, { binding: 7, resource: sVol },
      ],
    }));
    bgPost = device.createBindGroup({
      layout: pPost.gpu.getBindGroupLayout(0),
      entries: [
        { binding: 0, resource: { buffer: ubo } }, { binding: 1, resource: sClamp }, { binding: 2, resource: vRes },
        { binding: 3, resource: vRay2 }, { binding: 4, resource: vBl[0] }, { binding: 5, resource: vDp },
      ],
    });
    bloomPass = []; bloomBG = [];
    for (let i = 0; i < NB; i++) { bloomPass.push({ colorAttachments: [colorAtt(vBl[i], true)] }); bloomBG.push(blitBG(i ? vBl[i - 1] : vRes)); }
    for (let i = NB - 1; i > 0; i--) { bloomPass.push({ colorAttachments: [colorAtt(vBl[i - 1], false)] }); bloomBG.push(blitBG(vBl[i])); }
    UB[52] = W; UB[53] = H; UB[54] = 1 / W; UB[55] = 1 / H;
  }
  resize();
  addEventListener('resize', resize);

  // ---------------------------------------------------------------- GPU timestamp queries
  let qs, qResolve, qRead = [], tsBegin, tsEnd;
  if (hasTS) {
    qs = device.createQuerySet({ type: 'timestamp', count: 2 });
    qResolve = device.createBuffer({ size: 16, usage: BU.QUERY_RESOLVE | BU.COPY_SRC });
    for (let i = 0; i < 6; i++) {
      const b = device.createBuffer({ size: 16, usage: BU.MAP_READ | BU.COPY_DST });
      const o = { b, busy: false, done: null };
      o.done = () => {
        const a = new BigInt64Array(b.getMappedRange());
        const ms = Number(a[1] - a[0]) / 1e6;
        F[GPU] = ms; b.unmap(); o.busy = false;
        if (dynT > 0 && ms > 0 && ms < 1e3) { dynG += ms; dynGN++; }
      };
      qRead.push(o);
    }
    tsBegin = { querySet: qs, beginningOfPassWriteIndex: 0 };
    tsEnd = { querySet: qs, endOfPassWriteIndex: 1 };
  }

  // ---------------------------------------------------------------- render pass
  const TANH = 0.6; let gogGain = 1, viewT = TANH; // half of what is seen up and down, as a slope; less through a glass
  const NEAR = 0.1, EXPO = 0.62, EXPO_A = 0.27, RAYS = 0.54;
  const submitList = [null];
  const rowOrd = new Uint8Array(CELLS);

  // crabs and lobsters one by one: the fine mesh close by, the light one further off, nothing once they are specks
  function drawCrawlers(r, o, k, M = CRAWL) {
    for (let i = 0, run = 0, was = -1; i <= o.n; i++) {
      let lod = -1;
      if (i < o.n) {
        const j = i * 8, D = o.data, sz = D[j + 6], d = (hypot(D[j] - F[CX], D[j + 2] - F[CZ]) - max(D[j + 3], 0)) / (sz * det);
        lod = d < 11 ? 0 : d < 85 ? 1 : -1;
      }
      if (lod === was && i < o.n) continue;
      if (was >= 0) { const m = M[k][was]; r.setVertexBuffer(1, o.buf); r.drawIndexed(m.ib.length, i - run, m.i0, m.v0, run); }
      run = i; was = lod;
    }
  }
  // fish and birds: each goes round an oval (kz how narrow) as oval and school in wgsl.js say; near metres or closer it gets
  // the detailed mesh. kz 0: it stays about its place
  function drawHerd(r, o, M, kz, near, school = false) {
    if (!o?.n) return;
    const D = o.data, t = F[TIME], lim = near * (LV > 1 ? 0.45 : 1) / det;
    r.setVertexBuffer(1, o.buf);
    for (let i = 0, run = 0, was = 0; i <= o.n; i++) {
      let m = null;
      if (i < o.n) {
        const j = i * 8, R = D[j + 3];
        const ta = school ? t * D[j + 5] + D[j + 7] * 6.3 + (hash1(D[j + 4]) - 0.5) * 26 / R : t * D[j + 5] + D[j + 4];
        m = hypot(D[j] + (kz ? R * cos(ta) : 0) - F[CX], (D[j + 1] - F[CY]) * (kz ? 0.7 : 0), D[j + 2] + R * kz * sin(ta) - F[CZ]) < lim + (school ? 2 : 0) ? M[0] : M[1];
      }
      if (m === was) continue;
      if (was) r.drawIndexed(was.ib.length, i - run, was.i0, was.v0, run);
      run = i; was = m;
    }
  }
  // how far away (m) rocks take their second and third meshes, and small stones, sponges and tubes their second
  const ROCK_AT = [0, 20, 60, 1e4], STONE_AT = 24;
  function drawCells(r, ch, start, lo, hi, mar, indexed, verts, minD, maxD) {
    const cx = F[CX], cy = F[CY], cz = F[CZ], fx = F[FX], fy = F[FY], fz = F[FZ], rx = F[RX], rz = F[RZ], ux = F[UX], uy = F[UY], uz = F[UZ];
    const ox = ch.ci * CHK, oz = ch.cj * CHK, ds = indexed === 1 ? 1 : det * det;
    const tx = viewT * W / H, hw = CELLW * 0.5, ex = hw + mar, min2 = minD * minD * ds, max2 = maxD * maxD * ds;
    {
      let cr = floor((cz - oz) / CELLW) | 0;
      cr = cr < 0 ? 0 : cr > CELLS - 1 ? CELLS - 1 : cr;
      let n = 0; rowOrd[n++] = cr;
      for (let d = 1; d < CELLS; d++) { if (cr - d >= 0) rowOrd[n++] = cr - d; if (cr + d < CELLS) rowOrd[n++] = cr + d; }
    }
    for (let k = 0; k < CELLS; k++) {
      const rw = rowOrd[k], row = rw * CELLS, pz = oz + (rw + 0.5) * CELLW - cz, hz = max(abs(pz) - hw, 0);
      let run = -1;
      for (let x = 0; x <= CELLS; x++) {
        const c = row + x; let v = false;
        if (x < CELLS) {
          const l = lo[c], h = hi[c];
          if (l <= h) {
            const px = ox + (x + 0.5) * CELLW - cx, py = (l + h) * 0.5 - cy, ey = (h - l) * 0.5 + mar;
            const hx = max(abs(px) - hw, 0), h2 = hx * hx + hz * hz;
            if (h2 < max2 && h2 >= min2) {
              const lim = px * fx + py * fy + pz * fz + ex * abs(fx) + ey * abs(fy) + ex * abs(fz);
              if (lim >= 0 && abs(px * rx + pz * rz) - ex * (abs(rx) + abs(rz)) <= lim * tx) {
                v = abs(px * ux + py * uy + pz * uz) - ex * (abs(ux) + abs(uz)) - ey * abs(uy) <= lim * viewT;
              }
            }
          }
        }
        if (v) { if (run < 0) run = c; }
        else if (run >= 0) {
          const a = start[run], n = start[c] - a;
          if (n > 0) {
            if (indexed === 1) r.drawIndexed(n * 6, 1, a * 6, 0, ch.nSolid);
            else if (indexed) r.drawIndexed(indexed.ib.length, n, indexed.i0, indexed.v0, a);
            else r.draw(verts, n, 0, a);
          }
          run = -1;
        }
      }
    }
  }

  // grass: each visible cell draws only as many blades per clump as survive at its nearest point
  function drawGrass(r, c) {
    const G = c.grass, gd = sqrt(det), hw = GCELLW / 2, ex = hw + 0.8, tx = viewT * W / H;
    if (!G.n) return;
    const fx = F[FX], fy = F[FY], fz = F[FZ], rx = F[RX], rz = F[RZ], ux = F[UX], uy = F[UY], uz = F[UZ];
    let bound = false;
    for (let i = 0; i < GCELLS * GCELLS; i++) {
      const n = G.start[i + 1] - G.start[i];
      if (!n) continue;
      const px = c.ci * CHK + (i % GCELLS + 0.5) * GCELLW - F[CX], pz = c.cj * CHK + (floor(i / GCELLS) + 0.5) * GCELLW - F[CZ];
      const py = (G.lo[i] + G.hi[i]) / 2 - F[CY], hy = (G.hi[i] - G.lo[i]) / 2, ey = hy + 0.8;
      const d = hypot(max(abs(px) - hw, 0), max(abs(py) - hy, 0), max(abs(pz) - hw, 0)), blades = grassBlades(d, gd);
      if (!blades) continue;
      const lim = px * fx + py * fy + pz * fz + ex * (abs(fx) + abs(fz)) + ey * abs(fy);
      if (lim < 0 || abs(px * rx + pz * rz) - ex * (abs(rx) + abs(rz)) > lim * tx) continue;
      if (abs(px * ux + py * uy + pz * uz) - ex * (abs(ux) + abs(uz)) - ey * abs(uy) > lim * viewT) continue;
      if (!bound) { r.setVertexBuffer(0, G.buf); bound = true; }
      const L = grassIdx.lods[d < 12 * gd ? 0 : d < 30 * gd ? 1 : 2];
      r.drawIndexed(L.per * blades, n, L.first, 0, G.start[i]);
    }
  }

  // draws the leaf cards of one plant list; the foliage pipeline and buffers must be bound
  const drawLeaves = (r, list, mesh) => { const l = mesh.leaves; if (l && list.n) { r.setVertexBuffer(1, list.buf); r.drawIndexed(l.ib.length, list.n, l.i0, l.v0, 0); } };
  const vis = [], HERB_FAR = 130 * 130, flora = createShow(), floraBuf = device.createBuffer({ size: MAX_SHOWN * 48, usage: BU.VERTEX | BU.COPY_DST }); // food plants are too small to see beyond this
  const treeLod = (c) => (c.dist < 55 * 55 ? 0 : c.dist < 115 * 115 ? 1 : 2); // c.dist is squared
  function render() {
    let home = null; // through the Scrying Mirror only the picture is of another place: all else goes on about you
    if (away?.shown) { home = F.slice(); F[CX] = away.x; F[CY] = away.y; F[CZ] = away.z; weather.at(away.x, away.z, away.sky); }
    const cx = F[CX], cy = F[CY], cz = F[CZ], pitch = F[PIT], yaw = F[YAW];
    const cp = cos(pitch), fy = sin(pitch), rx = cos(yaw), rz = sin(yaw), fx = cp * rz, fz = -cp * rx;
    const ux = -rz * fy, uy = rz * fx - rx * fz, uz = rx * fy;
    F[FX] = fx; F[FY] = fy; F[FZ] = fz; F[RX] = rx; F[RZ] = rz; F[UX] = ux; F[UY] = uy; F[UZ] = uz;

    const asp = W / H, sx = 1 / (viewT * asp), sy = 1 / viewT, m = UB;
    m[0] = rx * sx; m[4] = 0; m[8] = rz * sx; m[12] = -(rx * cx + rz * cz) * sx;
    m[1] = ux * sy; m[5] = uy * sy; m[9] = uz * sy; m[13] = -(ux * cx + uy * cy + uz * cz) * sy;
    m[2] = 0; m[6] = 0; m[10] = 0; m[14] = NEAR;
    m[3] = fx; m[7] = fy; m[11] = fz; m[15] = -(fx * cx + fy * cy + fz * cz);
    m[32] = cx; m[33] = cy; m[34] = cz; m[35] = F[TIME];
    m[36] = rx; m[37] = 0; m[38] = rz; m[39] = viewT * asp;
    m[40] = ux; m[41] = uy; m[42] = uz; m[43] = viewT;
    m[44] = fx; m[45] = fy; m[46] = fz; m[47] = NEAR;
    m[51] = zoneP(cx, cz);
    let ek = (-cy - 8) / 26; ek = ek < 0 ? 0 : ek > 1 ? 1 : ek;
    const air = cy > swellY(cx, cz, F[TIME]);
    m[56] = air ? EXPO_A : EXPO * (0.6 + 0.4 * ek); m[57] = RAYS; m[58] = det; m[59] = +air;
    updateSunUniforms();
    frameWeather();
    m[56] *= eyes.gain * gogGain;
    // Held light source (Torch emits warm flickering firelight above water; Mana Focus emits cool cyan glow anywhere)
    const heldId = scene ? null : player.getSelectedDef()?.id;
    if (heldId === 'torch' && air) {
      const flk = flicker(F[TIME], 4.2);
      m[68] = 3.2 * flk; m[69] = 1.55 * flk; m[70] = 0.48 * flk; m[71] = 18.0;
    } else if (heldId === 'staff' || heldId === 'arcane_conduit') {
      const pls = 0.88 + 0.12 * sin(F[TIME] * 3.2);
      const isT2 = heldId === 'arcane_conduit';
      m[68] = (isT2 ? 0.85 : 0.45) * pls; m[69] = (isT2 ? 2.1 : 1.65) * pls; m[70] = (isT2 ? 3.2 : 2.4) * pls; m[71] = isT2 ? 22.0 : 14.0;
    } else {
      m[68] = 0; m[69] = 0; m[70] = 0; m[71] = 0;
    }
    const act = shAct;
    UB.set(UBS[act].subarray(16, 32), 16);
    WT[0] = F[TIME]; Q.writeBuffer(uboW, 0, WT);

    vis.length = 0;
    const fTx = viewT * asp;
    const cEx = CHK * 0.5 + 18, cEy = 80;
    const cFLim = cEx * (abs(fx) + abs(fz)) + cEy * abs(fy);
    const cRLim = cEx * (abs(rx) + abs(rz));
    const cULim = cEx * (abs(ux) + abs(uz)) + cEy * abs(uy);
    for (const c of chunks.values()) {
      const pcx = (c.ci + 0.5) * CHK - cx, pcz = (c.cj + 0.5) * CHK - cz;
      const dx = max(abs(pcx) - CHK / 2, 0), dz = max(abs(pcz) - CHK / 2, 0);
      const d2 = dx * dx + dz * dz;
      if (d2 >= 205 * 205) continue;
      const pcy = 15 - cy;
      const lim = pcx * fx + pcy * fy + pcz * fz + cFLim;
      if (lim < 0 || abs(pcx * rx + pcz * rz) - cRLim > lim * fTx || abs(pcx * ux + pcy * uy + pcz * uz) - cULim > lim * viewT) continue;
      c.dist = d2;
      vis.push(c);
    }
    vis.sort((a, b) => a.dist - b.dist);

    framePlaces();
    const eyeAt = { x: cx, y: cy, z: cz, sees: sphereSeen(cx, cy, cz, [fx, fy, fz], [rx, 0, rz], [ux, uy, uz], fTx, viewT) }; roadDraw.frame(eyeAt, clamp(F[TIME] - cityT, 0, 0.1)); outDraw.frame(eyeAt, 0, () => false, outLook, () => undefined);
    cityDraw.frame(eyeAt, clamp(F[TIME] - cityT, 0, 0.1), (c, id) => gatesOf(c)(id), cityLook, partYaw, hereCity?.civ === 'south' ? (flash ? [...beamParts, ...flash.parts] : beamParts) : []); cityT = F[TIME];
    const e = device.createCommandEncoder();
    updateShadow(e, blocking ? 1e9 : 3); patchShadows(e);
    let tsSlot = null;
    if (hasTS) { for (let i = 0; i < qRead.length; i++) if (!qRead[i].busy) { tsSlot = qRead[i]; break; } }
    waterPass[0].timestampWrites = tsSlot ? tsBegin : undefined;
    passPost.timestampWrites = tsSlot ? tsEnd : undefined;

    let r = e.beginRenderPass(waterPass[0]); r.setPipeline(pWater.gpu); r.setBindGroup(0, bgWater); r.draw(3); r.end();
    for (let i = 1; i < 5; i++) { r = e.beginRenderPass(waterPass[i]); r.setPipeline(pMip16.gpu); r.setBindGroup(0, waterBG[i - 1]); r.draw(3); r.end(); }
    clouds.update(e, cloudFrame, weather, UB, 80);
    const wdt = min(F[TIME] - rainT, 0.1); rainT = F[TIME];
    raining = frameRain(e, wdt); const eyeF = home && F.slice(); if (home) F.set(home);
    striking = frameStorm(wdt); frameSound(wdt); frameEars(wdt); frameFires(wdt); frameInsects(); frameFlocks(wdt); frameCritters(wdt); frameHorses(wdt); frameFlotsam(); if (!scene) frameWren(wdt); if (!menu && !scene) { frameGoals(wdt); frameMarks(); }
    Q.writeBuffer(ubo, 0, UB); frameCarcasses(wdt); if (home) { home = F.slice(); F.set(eyeF); }

    flora.gather(vis.filter((c) => c.dist < 110 * 110), { x: cx, y: cy, z: cz, f: [fx, fy, fz], r: [rx, 0, rz], u: [ux, uy, uz], tx: viewT * asp, ty: viewT, det });
    if (flora.n) Q.writeBuffer(floraBuf, 0, flora.data, 0, flora.n * 12);
    r = e.beginRenderPass(passScene);
    r.setBindGroup(0, bg0[act]);
    r.setPipeline(pTerrain.gpu);
    for (const c of vis) if (c.nv) { r.setVertexBuffer(0, c.vbT); r.setVertexBuffer(1, c.ibS); r.setIndexBuffer(c.ibT, 'uint32'); drawCells(r, c, c.T.start, c.T.lo, c.T.hi, 1.5, 1, 0, 0, 200); }
    r.setPipeline(pSolid.gpu); r.setVertexBuffer(0, vbMesh); r.setIndexBuffer(ibMesh, 'uint32');
    for (const c of vis) {
      r.setVertexBuffer(1, c.ibS);
      c.rocks.forEach((o, i) => { if (o.n) for (let k = 0; k < 3; k++) drawCells(r, c, o.start, o.lo, o.hi, 3, ROCK_M[i][k], 0, ROCK_AT[k], ROCK_AT[k + 1]); });
    }
    for (const c of vis) { r.setVertexBuffer(1, c.ibS); for (let i = 4; i < 13; i++) { const g = c.solids[i], m = i < 12 ? meshes[i] : COCONUT_M; if (g[1]) r.drawIndexed(m.ib.length, g[1], m.i0, m.v0, g[0]); } }
    for (const c of vis) if (c.palms.n) { r.setVertexBuffer(1, c.palms.buf); r.drawIndexed(PALM.ib.length, c.palms.n, PALM.i0, PALM.v0, 0); }
    for (const c of vis) if (c.fanPalms.n) { r.setVertexBuffer(1, c.fanPalms.buf); r.drawIndexed(FAN_PALM.ib.length, c.fanPalms.n, FAN_PALM.i0, FAN_PALM.v0, 0); }
    for (const c of vis) if (c.ferns.n) { r.setVertexBuffer(1, c.ferns.buf); r.drawIndexed(FERN_M.ib.length, c.ferns.n, FERN_M.i0, FERN_M.v0, 0); }
    for (const c of vis) if (c.elephantEars.n) { r.setVertexBuffer(1, c.elephantEars.buf); r.drawIndexed(ELEPHANT_M.ib.length, c.elephantEars.n, ELEPHANT_M.i0, ELEPHANT_M.v0, 0); }
    for (const c of vis) c.fronds.forEach((f, k) => { const m = FROND_M[k]; if (f.n) { r.setVertexBuffer(1, f.buf); r.drawIndexed(m.ib.length, f.n, m.i0, m.v0, 0); } });
    for (const c of vis) if (c.dist < HERB_FAR) c.branches.forEach((b, k) => { const m = BRANCH_M[k]; if (b.n) { r.setVertexBuffer(1, b.buf); r.drawIndexed(m.ib.length, b.n, m.i0, m.v0, 0); } });
    for (const c of vis) if (c.dist < HERB_FAR) c.herbs.forEach((h, k) => { if (h.n) { r.setVertexBuffer(1, h.buf); r.drawIndexed(HERB_M[k].ib.length, h.n, HERB_M[k].i0, HERB_M[k].v0, 0); } });
    if (flora.n) { r.setVertexBuffer(1, floraBuf); for (const [k, far, first, n] of flora.draws) { const m = FLOWER_M[far][k]; r.drawIndexed(m.ib.length, n, m.i0, m.v0, first); } }
    for (const c of vis) if (c.skeletons.n) { r.setVertexBuffer(1, c.skeletons.buf); r.drawIndexed(SKELETON_M.ib.length, c.skeletons.n, SKELETON_M.i0, SKELETON_M.v0, 0); }
    if (strideLegs.n) STRIDE_M.forEach((q, k) => { r.setVertexBuffer(1, strideLegs.bufs[k]); r.drawIndexed(q.ib.length, strideLegs.n, q.i0, q.v0, 0); });
    if (loot.count) { r.setVertexBuffer(1, lootBuf); r.drawIndexed(CRATE_M[3].ib.length, loot.count, CRATE_M[3].i0, CRATE_M[3].v0, 0); }
    if (caseThere() && caseAt && hypot(caseAt.at[0] - F[CX], caseAt.at[2] - F[CZ]) < 130) { r.setVertexBuffer(1, caseBuf); r.drawIndexed(CASE_M.ib.length, 1, CASE_M.i0, CASE_M.v0, 0); }
    if (wrenHere?.near) { r.setVertexBuffer(1, wrenBuf); Object.keys(WREN).forEach((k, i) => r.drawIndexed(WREN_M[k].ib.length, 1, WREN_M[k].i0, WREN_M[k].v0, i)); }
    if (scene?.runs.length) { r.setVertexBuffer(1, propBuf); for (const [k, first, n] of scene.runs) r.drawIndexed(PROP_M[k].ib.length, n, PROP_M[k].i0, PROP_M[k].v0, first); }
    if (seaRuns.length) { r.setVertexBuffer(1, seaBuf); for (const [k, first, n] of seaRuns) { const m = SEA_M[k] || CRATE_M[k]; r.drawIndexed(m.ib.length, n, m.i0, m.v0, first); } }
    if (flotsam.count) { r.setVertexBuffer(1, flotsamBuf); for (const [k, first, n] of flotsam.draws) r.drawIndexed(CRATE_M[k].ib.length, n, CRATE_M[k].i0, CRATE_M[k].v0, first); }
    for (let k = 0; k < 3; k++) for (const c of vis) if (c.pines[k].n) { const m = PINE_LOD[treeLod(c)][k]; r.setVertexBuffer(1, c.pines[k].buf); r.drawIndexed(m.ib.length, c.pines[k].n, m.i0, m.v0, 0); }
    for (let k = 0; k < 2; k++) for (const c of vis) if (c.oaks[k].n) { const m = OAK_LOD[treeLod(c)][k]; r.setVertexBuffer(1, c.oaks[k].buf); r.drawIndexed(m.ib.length, c.oaks[k].n, m.i0, m.v0, 0); }
    for (const c of vis) c.fruitTrees.forEach((t, k) => {
      if (!t.n) return;
      r.setVertexBuffer(1, t.buf);
      for (const m of [FRUIT_TREE_M[k][treeLod(c)], c.dist < 120 * 120 && FRUIT_M[k][c.dist < 20 * 20 ? 0 : 1]]) if (m) r.drawIndexed(m.ib.length, t.n, m.i0, m.v0, 0);
    });
    r.setPipeline(pFol.gpu); r.setBindGroup(1, bgFol); r.setVertexBuffer(0, vbFolM); r.setIndexBuffer(ibFolM, 'uint32');
    for (const c of vis) {
      const lod = treeLod(c);
      for (let k = 0; k < 2; k++) drawLeaves(r, c.oaks[k], OAK_LOD[lod][k]);
      for (let k = 0; k < 3; k++) drawLeaves(r, c.pines[k], PINE_LOD[lod][k]);
      drawLeaves(r, c.palms, PALM); drawLeaves(r, c.fanPalms, FAN_PALM); drawLeaves(r, c.ferns, FERN_M);
      drawLeaves(r, c.elephantEars, ELEPHANT_M); c.fronds.forEach((f, k) => drawLeaves(r, f, FROND_M[k]));
      if (c.dist < HERB_FAR) { c.herbs.forEach((h, k) => drawLeaves(r, h, HERB_M[k])); c.branches.forEach((b, k) => drawLeaves(r, b, BRANCH_M[k])); }
      c.fruitTrees.forEach((t, k) => drawLeaves(r, t, FRUIT_TREE_M[k][lod]));
    }
    if (F[CY] > 0) { r.setPipeline(pGrass.gpu); r.setIndexBuffer(ibGrass, 'uint16'); for (const c of vis) if (c.dist < GRASS.range * GRASS.range) drawGrass(r, c); }
    r.setPipeline(pSolid.gpu); r.setVertexBuffer(0, vbMesh); r.setIndexBuffer(ibMesh, 'uint32');
    if ([cityDraw.draw(r), roadDraw.draw(r), outDraw.draw(r)].some(Boolean)) { r.setVertexBuffer(0, vbMesh); r.setIndexBuffer(ibMesh, 'uint32'); }
    if (placeParts.length && F[CY] > -2) { r.setVertexBuffer(1, placeBuf); for (const [k, first, n] of placeParts) r.drawIndexed(PLACE_M[k].ib.length, n, PLACE_M[k].i0, PLACE_M[k].v0, first); }
    for (const c of vis) if (c.crystals.n) { r.setVertexBuffer(1, c.crystals.buf); r.drawIndexed(CRYSTAL.ib.length, c.crystals.n, CRYSTAL.i0, CRYSTAL.v0, 0); }
    for (let k = 0; k < 5; k++) for (const c of vis) if (c.ruins[k].n) { r.setVertexBuffer(1, c.ruins[k].buf); r.drawIndexed(RUIN[k].ib.length, c.ruins[k].n, RUIN[k].i0, RUIN[k].v0, 0); }
    for (let k = 0; k < 6; k++) for (const c of vis) if (c.spawners?.[k]?.n) { r.setVertexBuffer(1, c.spawners[k].buf); r.drawIndexed(SPAWNER_M[k].ib.length, c.spawners[k].n, SPAWNER_M[k].i0, SPAWNER_M[k].v0, 0); }
    for (const c of vis) if (c.dungeonWalls?.n) { const dm = DUNGEON_M[c.dungeonOf][0]; r.setVertexBuffer(1, c.dungeonWalls.buf); r.drawIndexed(dm.ib.length, c.dungeonWalls.n, dm.i0, dm.v0, 0); }
    for (const c of vis) if (c.dungeonPillars?.n) { const dm = DUNGEON_M[c.dungeonOf][1]; r.setVertexBuffer(1, c.dungeonPillars.buf); r.drawIndexed(dm.ib.length, c.dungeonPillars.n, dm.i0, dm.v0, 0); }
    for (let k = 0; k < 4; k++) for (const c of vis) if (c.sanctumForges?.[k]?.n) { r.setVertexBuffer(1, c.sanctumForges[k].buf); r.drawIndexed(SANCTUM_M[k].ib.length, c.sanctumForges[k].n, SANCTUM_M[k].i0, SANCTUM_M[k].v0, 0); }
    if (horses.count) { r.setVertexBuffer(1, horseBuf); for (const [k, first, n] of horses.draws) { const hm = CRITTER_M[k]; r.drawIndexed(hm.ib.length, n, hm.i0, hm.v0, first); } }
    if (critters.count) { r.setVertexBuffer(1, critterBuf); for (const [k, first, n] of critters.draws) { const cm = CRITTER_M[k]; r.drawIndexed(cm.ib.length, n, cm.i0, cm.v0, first); } }
    for (const k of DYN_MOB_KEYS) if (dynMobBufs[k].n > 0) { const dm = DYN_MOB_M[k]; r.setVertexBuffer(1, dynMobBufs[k].buf); r.drawIndexed(dm.ib.length, dynMobBufs[k].n, dm.i0, dm.v0, 0); }
    for (let k = 0; k < NB_PIECES; k++) if (bBufs[k].n) { r.setVertexBuffer(1, bBufs[k].buf); r.drawIndexed(BMESH[k].ib.length, bBufs[k].n, BMESH[k].i0, BMESH[k].v0, 0); }
    for (const t of TIER_KEYS) if (tierBufs[t].n) { const lm = TIER_MESH[t]; r.setVertexBuffer(1, tierBufs[t].buf); r.drawIndexed(lm.ib.length, tierBufs[t].n, lm.i0, lm.v0, 0); }
    if (beltSegBuf.n > 0 && beltSegBuf.buf) { r.setVertexBuffer(1, beltSegBuf.buf); r.drawIndexed(BELT_SEG.ib.length, beltSegBuf.n, BELT_SEG.i0, BELT_SEG.v0, 0); }
    if (cableBuf.n > 0 && cableBuf.buf) { r.setVertexBuffer(1, cableBuf.buf); r.drawIndexed(CABLE_SEG.ib.length, cableBuf.n, CABLE_SEG.i0, CABLE_SEG.v0, 0); }
    if (orbCount > 0) { r.setVertexBuffer(1, orbBuf); r.drawIndexed(SPELL_ORB.ib.length, orbCount, SPELL_ORB.i0, SPELL_ORB.v0, 0); }
    if (droneCount > 0) { r.setVertexBuffer(1, droneBuf); r.drawIndexed(DRONE.ib.length, droneCount, DRONE.i0, DRONE.v0, 0); }
    if (impCount > 0) { r.setVertexBuffer(1, impBuf); r.drawIndexed(IMP.ib.length, impCount, IMP.i0, IMP.v0, 0); }
    if (beltItemCount > 0 && beltItemBuf) { r.setVertexBuffer(1, beltItemBuf); r.drawIndexed(BELT_ITEM.ib.length, beltItemCount, BELT_ITEM.i0, BELT_ITEM.v0, 0); }
    if (vmDraw.length > 0) {
      r.setVertexBuffer(1, vmBuf);
      for (let k = 0; k < vmDraw.length; k++) {
        const d = vmDraw[k];
        r.drawIndexed(d.ib.length, 1, d.i0, d.v0, k);
      }
    }
    for (let k = 0; k < 4; k++) for (const c of vis) { const o = c.shells[k]; if (o.n) { r.setVertexBuffer(1, o.buf); drawCells(r, c, o.start, o.lo, o.hi, 1, SHELL[k], 0, 0, 25); } }
    for (let i = 0; i < NCHUNK; i++) {
      const big = i > 2 && i < 6;
      for (const c of vis) {
        const o = c.rk[i]; if (!o.n) continue;
        r.setVertexBuffer(1, o.buf);
        drawCells(r, c, o.start, o.lo, o.hi, 3, meshes[14 + i], 0, 0, i > 5 ? 30 : big ? ROCK_AT[1] : STONE_AT);
        if (big) drawCells(r, c, o.start, o.lo, o.hi, 3, meshes[20 + i], 0, ROCK_AT[1], ROCK_AT[2]);
        if (i < 6) drawCells(r, c, o.start, o.lo, o.hi, 3, STONE_FAR[i], 0, big ? ROCK_AT[2] : STONE_AT, big ? 150 : 96);
      }
    }
    for (let i = 0; i < 6; i++) {
      const near = i === 3 || i === 4 ? 6 : STONE_AT, m = i < 3 ? SPONGE_FAR[i] : i === 5 ? TUBES_FAR : meshes[18 + i];
      for (const c of vis) {
        const o = c.pr[i]; if (!o.n) continue;
        r.setVertexBuffer(1, o.buf);
        drawCells(r, c, o.start, o.lo, o.hi, 3, meshes[4 + i], 0, 0, near);
        drawCells(r, c, o.start, o.lo, o.hi, 3, m, 0, near, 110);
      }
    }
    r.setPipeline(pManta.gpu); for (const c of vis) if (c.mantas.n) { r.setVertexBuffer(1, c.mantas.buf); r.drawIndexed(MANTA.ib.length, c.mantas.n, MANTA.i0, MANTA.v0, 0); }
    const seen = [...vis, ...chunksNear(F[CX], F[CZ]).filter((c) => !vis.includes(c))]; // one that is after you may be far from its own chunk
    r.setPipeline(pShark.gpu); for (const c of seen) drawHerd(r, c.sharks, HERD.shark, 0.7, 14);
    r.setPipeline(pWhite.gpu); for (const c of seen) drawHerd(r, c.whites, WHITE_M, 0.7, 30);
    for (let k = 0; k < 2; k++) { r.setPipeline(pBarra[k].gpu); for (const c of seen) drawHerd(r, c.barras[k], HERD.barra[k], 0.7, 11); }
    for (let k = 0; k < 2; k++) { r.setPipeline(pCrawl[k].gpu); for (const c of vis) drawCrawlers(r, c.crawl[k], k); }
    for (let k = 0; k < 3; k++) { r.setPipeline(pDen[k].gpu); for (const c of seen) if (c.den[k].n) drawCrawlers(r, c.den[k], k, DEN_M); }
    r.setPipeline(pDolphin.gpu); for (const c of vis) drawHerd(r, c.dolphins, HERD.dolphin, 0.7, 16);
    r.setPipeline(pTuna.gpu); for (const c of vis) drawHerd(r, c.tunas, HERD.tuna, 0.7, 12);
    for (let k = 0; k < 3; k++) { r.setPipeline(pTurtle[k].gpu); for (const c of vis) if (c.turtles[k].n) { r.setVertexBuffer(1, c.turtles[k].buf); r.drawIndexed(TURTLE[k].ib.length, c.turtles[k].n, TURTLE[k].i0, TURTLE[k].v0, 0); } }
    for (let k = 0; k < 4; k++) { r.setPipeline(pReef[k].gpu); for (const c of vis) drawHerd(r, c.reef[k], HERD.reef[k], 0.6, 8, true); }
    if (air) {
      for (let k = 0; k < 9; k++) { r.setPipeline(pBird[k].gpu); for (const c of vis) drawHerd(r, c.birds[k], HERD.bird[k], k === 0 || (k > 4 && k < 8) ? 0.8 : 1, 26); }
      for (const [k, up, dist, first, n] of flocks.draws) { const m = (up ? HERD.bird : STAND_M)[k][dist]; r.setPipeline((up ? pBird : pStand)[k].gpu); r.setVertexBuffer(1, flockBuf); r.drawIndexed(m.ib.length, n, m.i0, m.v0, first); }
      r.setPipeline(pRabbit.gpu); for (const c of vis) if (c.rabbits.n) { r.setVertexBuffer(1, c.rabbits.buf); r.drawIndexed(RABBIT.ib.length, c.rabbits.n, RABBIT.i0, RABBIT.v0, 0); }
      r.setPipeline(pLizard.gpu); for (const c of vis) if (c.lizards.n) { r.setVertexBuffer(1, c.lizards.buf); r.drawIndexed(LIZARD_M.ib.length, c.lizards.n, LIZARD_M.i0, LIZARD_M.v0, 0); }
      r.setPipeline(pTurkey.gpu); for (const c of vis) drawHerd(r, c.turkeys, TURKEY_M, 0, 22);
      r.setPipeline(pDeer.gpu); for (let k = 0; k < 2; k++) for (const c of vis) if (c.deer[k].n) { r.setVertexBuffer(1, c.deer[k].buf); r.drawIndexed(DEER[k].ib.length, c.deer[k].n, DEER[k].i0, DEER[k].v0, 0); }
      r.setPipeline(pShoreCrab.gpu); for (const c of vis) drawCrawlers(r, c.shoreCrabs, 0);
      r.setPipeline(pWolf.gpu); for (const c of vis) if (c.wolves.n) { r.setVertexBuffer(1, c.wolves.buf); r.drawIndexed(WOLF.ib.length, c.wolves.n, WOLF.i0, WOLF.v0, 0); }
      for (const [i, p] of pets.list.entries()) {
        if (hypot(p.x - F[CX], p.z - F[CZ]) > 140) continue;
        const M = p.kind === 'wolf' ? WOLF : LEOPARD; r.setPipeline((p.kind === 'wolf' ? pWolf : pLeopard).gpu); r.setVertexBuffer(1, petBuf); r.drawIndexed(M.ib.length, 1, M.i0, M.v0, i);
      }
      if (dayTime < 0.25 || dayTime > 0.73) {
        r.setPipeline(pCoconut.gpu); for (const c of vis) drawCrawlers(r, c.coconutCrabs, 2);
      }
      r.setPipeline(pLeopard.gpu); for (const c of vis) if (c.leopards.n) { r.setVertexBuffer(1, c.leopards.buf); r.drawIndexed(LEOPARD.ib.length, c.leopards.n, LEOPARD.i0, LEOPARD.v0, 0); }
    }
    drawCarcasses(r);
    r.setPipeline(pFish.gpu); for (const c of vis) drawHerd(r, c.fish, HERD.fish, 0.6, 6, true);
    r.setPipeline(pLeaf.gpu); for (const c of vis) if (c.big.n) { r.setVertexBuffer(0, c.big.buf); drawCells(r, c, c.big.start, c.big.lo, c.big.hi, 5, false, 18, 0, 24); }
    r.setPipeline(pLeaf5.gpu); for (const c of vis) if (c.big.n) { r.setVertexBuffer(0, c.big.buf); drawCells(r, c, c.big.start, c.big.lo, c.big.hi, 5, false, 10, 24, 58); }
    r.setPipeline(pLeafF.gpu); for (const c of vis) if (c.bigF.n) { r.setVertexBuffer(0, c.bigF.buf); drawCells(r, c, c.bigF.start, c.bigF.lo, c.bigF.hi, 5, false, 6, 58, 150); }
    r.setPipeline(pLeafS.gpu); for (const c of vis) if (c.small.n) { r.setVertexBuffer(0, c.small.buf); drawCells(r, c, c.small.start, c.small.lo, c.small.hi, 1.5, false, 6, 0, 70); }

    if (air) {
      r.setPipeline(pBack.gpu); r.draw(4);
      r.setPipeline(pJelly.gpu); r.setVertexBuffer(0, vbMesh); r.setIndexBuffer(ibMesh, 'uint32');
      for (const c of vis) if (c.jellies.n) { r.setVertexBuffer(1, c.jellies.buf); const m = c.dist > 30 * 30 ? JELLY_FAR : JELLY; r.drawIndexed(m.ib.length, c.jellies.n, m.i0, m.v0, 0); }
      if (buildPreview && ghostCount > 0) {
        const bm = ghostIsBeltSeg ? BELT_SEG : TIER_MESH[BUILD_MATERIALS[buildMatIdx]?.id + '_' + buildPreview.piece.id] || BMESH[buildPreview.piece.idx];
        r.setPipeline(pGhost.gpu); r.setVertexBuffer(0, vbMesh); r.setVertexBuffer(1, ghostBuf); r.setIndexBuffer(ibMesh, 'uint32');
        r.drawIndexed(bm.ib.length, ghostCount, bm.i0, bm.v0, 0);
      }
      if (buildPreview && cableGhostCount > 0) {
        r.setPipeline(pGhost.gpu); r.setVertexBuffer(0, vbMesh); r.setVertexBuffer(1, cableGhostBuf); r.setIndexBuffer(ibMesh, 'uint32');
        r.drawIndexed(CABLE_SEG.ib.length, cableGhostCount, CABLE_SEG.i0, CABLE_SEG.v0, 0);
      }
      r.setPipeline(pSurfA.gpu); r.draw(SURF_R * SURF_S * 6);
      r.setPipeline(pFresh.gpu); for (const c of vis) if (c.fresh) { r.setVertexBuffer(0, c.fresh.vb); r.setIndexBuffer(c.fresh.ib, 'uint32'); r.drawIndexed(c.fresh.n); }
      if (striking) { r.setPipeline(pBolt.gpu); r.draw(122, 14); }
      if (fires.n) {
        r.setVertexBuffer(0, fireBuf);
        r.setPipeline(pSmoke.gpu); r.draw(6 * SMOKE_PUFFS, fires.n);
        r.setPipeline(pFlame.gpu); r.draw(4, fires.n);
        r.setPipeline(pSpark.gpu); r.draw(6 * SPARKS, fires.n);
      }
      if (bugs.n.day + bugs.n.night + bugs.n.wing) {
        r.setVertexBuffer(0, bugBuf);
        if (bugs.n.day) { r.setPipeline(pMidge.gpu); r.draw(6 * SWARMS.day.many, bugs.n.day); }
        if (bugs.n.wing) { r.setPipeline(pFlutter.gpu); r.draw(18 * SWARMS.wing.many, bugs.n.wing, 0, MAX_SWARMS * 2); }
        if (bugs.n.night) { r.setPipeline(pFirefly.gpu); r.draw(6 * SWARMS.night.many, bugs.n.night, 0, MAX_SWARMS); }
      }
      if (raining) {
        const n = (nFall * min(1, raining)) | 0, line = UB[106];
        r.setVertexBuffer(0, ibFall);
        if (cy > line - 26) { r.setPipeline(pFlake.gpu); r.draw(4, n); }
        if (cy < line + 26) { r.setPipeline(pSplash.gpu); r.draw(4, n >> 3); r.setPipeline(pRain.gpu); r.draw(4, n); }
      }
    } else {
      r.setPipeline(pSurf.gpu); r.draw(SURF_R * SURF_S * 6);
      r.setPipeline(pBack.gpu); r.draw(4);
      r.setPipeline(pJelly.gpu); r.setVertexBuffer(0, vbMesh); r.setIndexBuffer(ibMesh, 'uint32');
      for (const c of vis) if (c.jellies.n) { r.setVertexBuffer(1, c.jellies.buf); const m = c.dist > 30 * 30 ? JELLY_FAR : JELLY; r.drawIndexed(m.ib.length, c.jellies.n, m.i0, m.v0, 0); }
      if (buildPreview && ghostCount > 0) {
        const bm = ghostIsBeltSeg ? BELT_SEG : TIER_MESH[BUILD_MATERIALS[buildMatIdx]?.id + '_' + buildPreview.piece.id] || BMESH[buildPreview.piece.idx];
        r.setPipeline(pGhost.gpu); r.setVertexBuffer(0, vbMesh); r.setVertexBuffer(1, ghostBuf); r.setIndexBuffer(ibMesh, 'uint32');
        r.drawIndexed(bm.ib.length, ghostCount, bm.i0, bm.v0, 0);
      }
      if (buildPreview && cableGhostCount > 0) {
        r.setPipeline(pGhost.gpu); r.setVertexBuffer(0, vbMesh); r.setVertexBuffer(1, cableGhostBuf); r.setIndexBuffer(ibMesh, 'uint32');
        r.drawIndexed(CABLE_SEG.ib.length, cableGhostCount, CABLE_SEG.i0, CABLE_SEG.v0, 0);
      }
      r.setPipeline(pBub.gpu); for (const c of vis) if (c.bubbles.n) { r.setVertexBuffer(0, c.bubbles.buf); r.draw(4, c.bubbles.n); }
      r.setPipeline(pGl.gpu); for (const c of vis) if (c.glints.n) { r.setVertexBuffer(0, c.glints.buf); drawCells(r, c, c.glints.start, c.glints.lo, c.glints.hi, 1, 0, 4, 0, 80); }
      if (F[TIME] < inkUntil) { r.setPipeline(pInk.gpu); r.setVertexBuffer(0, inkBuf); r.draw(6 * INK_PUFFS, INK_MAX); }
      r.setPipeline(pSnow.gpu); r.setVertexBuffer(0, ibSnowB); r.draw(4, nSnow);
    }
    r.end();

    r = e.beginRenderPass(passRays); if (!air) { r.setPipeline(pRays.gpu); r.setBindGroup(0, bgRays[act]); r.draw(3); } r.end();
    r = e.beginRenderPass(passBlur); r.setPipeline(pRB.gpu); r.setBindGroup(0, bgBlur); r.draw(3); r.end();
    for (let i = 0; i < bloomPass.length; i++) {
      r = e.beginRenderPass(bloomPass[i]); r.setPipeline((i === 0 ? pDown0 : i < NB ? pDown : pUp).gpu); r.setBindGroup(0, bloomBG[i]); r.draw(3); r.end();
    }
    passPost.colorAttachments[0].view = ctx.getCurrentTexture().createView();
    r = e.beginRenderPass(passPost); r.setPipeline(pPost.gpu); r.setBindGroup(0, bgPost); r.draw(3); r.end();

    if (tsSlot) { e.resolveQuerySet(qs, 0, 2, qResolve, 0); e.copyBufferToBuffer(qResolve, 0, tsSlot.b, 0, 16); }
    submitList[0] = e.finish();
    Q.submit(submitList);
    if (tsSlot) { tsSlot.busy = true; tsSlot.b.mapAsync(GPUMapMode.READ).then(tsSlot.done); }
    if (home) F.set(home);
  }

  // ---------------------------------------------------------------- terrain collision
  const CE = new Float64Array([0, 0, 0, 0.375, 0, 0, -0.375, 0, 0, 0, 0.375, 0, 0, -0.375, 0, 0, 0, 0.375, 0, 0, -0.375]);
  const CS = new Float64Array(7);
  let cvC = null, cvK = -1, cvV = -1;
  const cv = (x, y, z) => {
    if (y < 0) return 127;
    if (y >= NY) return -127;
    const k = ckey(x >> 7, z >> 7);
    if (k !== cvK || cvV !== chunkVer) { cvK = k; cvV = chunkVer; cvC = chunks.get(k); }
    if (!cvC) return -127;
    const lx = x & 127, lz = z & 127, b = cvC.col.CI[(lx >> 2) + BX * ((y >> 2) + BY * (lz >> 2))];
    return b > 1 ? cvC.col.CG[b * 64 - 128 + (lx & 3) + 4 * (y & 3) + 16 * (lz & 3)] : b * 254 - 127;
  };
  function propDChunk(c, px, py, pz) {
    const pc = c.propCol;
    if (!pc) return -1e3;
    const lx = px - c.ci * CHK, lz = pz - c.cj * CHK;
    const cx = floor(lx / CELLW), cz = floor(lz / CELLW);
    const ix = cx < 0 ? 0 : cx >= CELLS ? CELLS - 1 : cx;
    const iz = cz < 0 ? 0 : cz >= CELLS ? CELLS - 1 : cz;
    const cell = ix + CELLS * iz;
    let best = -1e3;
    const sph = pc.sph[cell];
    for (let i = 0; i < sph.length; i += 4) {
      const d = sph[i + 3] - hypot(px - sph[i], py - sph[i + 1], pz - sph[i + 2]);
      if (d > best) best = d;
    }
    const cap = pc.cap[cell];
    for (let i = 0; i < cap.length; i += 7) {
      const ax = cap[i], ay = cap[i + 1], az = cap[i + 2];
      const bx = cap[i + 3] - ax, by = cap[i + 4] - ay, bz = cap[i + 5] - az;
      const pax = px - ax, pay = py - ay, paz = pz - az;
      const bb = bx * bx + by * by + bz * bz;
      let h = bb > 1e-6 ? (pax * bx + pay * by + paz * bz) / bb : 0;
      if (h < 0) h = 0; else if (h > 1) h = 1;
      const d = cap[i + 6] - hypot(pax - bx * h, pay - by * h, paz - bz * h);
      if (d > best) best = d;
    }
    return best;
  }
  // Live world position of a roaming land creature (matches vsRabbit & vsDeer in wgsl.js)
  const FPOS = [0, 0, 0];
  const midY = (f) => (f.kind === 'coconutCrab' ? 0.3 : 0.62) * f.sz; // height of a predator's middle
  function faunaPos(f, t) {
    if (HUNTERS[f.kind]) { const p = f.ai ? [f.ai.x, f.ai.y, f.ai.z] : patrol(f, t); FPOS[0] = p[0]; FPOS[1] = p[1]; FPOS[2] = p[2]; return FPOS; }
    if (REEFLIFE[f.kind]) { const p = reefPos(f, t); FPOS[0] = p[0]; FPOS[1] = p[1]; FPOS[2] = p[2]; return FPOS; }
    if (f.ai && PREY[f.kind]) { FPOS[0] = f.ai.x; FPOS[1] = f.ai.y + PREY[f.kind].mid * f.sz; FPOS[2] = f.ai.z; return FPOS; }
    if (f.kind === 'lizard') {
      const ta = softWalk(t * 0.22 + f.sd * 13, 0.7) * f.spd * 2.6 + f.ph;
      const px = f.ax + f.R * cos(ta), pz = f.az + f.R * 0.75 * sin(ta);
      FPOS[0] = px; FPOS[1] = landH(px, pz) + 0.15 * f.sz; FPOS[2] = pz;
    } else if (f.kind === 'rabbit') {
      const cyc = t * 0.22 + f.sd * 13;
      const fl = floor(cyc), fr = cyc - fl;
      const runT = fl * 0.70 + min(fr, 0.70);
      const ta = runT * f.spd * 4.5 + f.ph;
      const px = f.ax + f.R * cos(ta), pz = f.az + f.R * 0.75 * sin(ta);
      FPOS[0] = px; FPOS[1] = landH(px, pz) + 0.22 * f.sz; FPOS[2] = pz;
    } else if (f.kind === 'turkey') {
      const ta = softWalk(t * 0.16 + f.sd * 17, 0.65) * f.spd * 3.8 + f.ph;
      const px = f.ax + f.R * cos(ta), pz = f.az + f.R * 0.75 * sin(ta);
      FPOS[0] = px; FPOS[1] = landH(px, pz) + 0.48 * f.sz; FPOS[2] = pz;
    } else if (f.kind === 'shoreCrab') {
      const ta = softWalk(t * 0.2 + f.sd * 13, 0.6) * f.spd * 7 + f.ph;
      const px = f.ax + f.R * cos(ta), pz = f.az + f.R * 0.7 * sin(ta);
      FPOS[0] = px; FPOS[1] = landH(px, pz) + 0.14 * f.sz; FPOS[2] = pz;
    } else if (f.kind === 'coconutCrab' && !f.ai) {
      const ta = softWalk(t * 0.09 + f.sd * 11, 0.78) * f.spd * 11 + f.ph;
      const px = f.ax + f.R * cos(ta), pz = f.az + f.R * 0.75 * sin(ta);
      FPOS[0] = px; FPOS[1] = landH(px, pz) + midY(f); FPOS[2] = pz;
    } else if (f.kind === 'wolf' || f.kind === 'leopard' || f.kind === 'coconutCrab') {
      if (f.ai) {
        if (f.ai.y === undefined) f.ai.y = landH(f.ai.x, f.ai.z);
        FPOS[0] = f.ai.x; FPOS[1] = f.ai.y + midY(f); FPOS[2] = f.ai.z;
      } else {
        const cyc = t * 0.09 + f.sd * 11;
        const fl = floor(cyc), fr = cyc - fl;
        const walkT = fl * 0.78 + min(fr, 0.78);
        const ta = walkT * f.spd * 11 + f.ph;
        const px = f.ax + f.R * cos(ta), pz = f.az + f.R * 0.75 * sin(ta);
        FPOS[0] = px; FPOS[1] = landH(px, pz) + 0.62 * f.sz; FPOS[2] = pz;
      }
    } else {
      const cyc = t * 0.075 + f.sd * 9;
      const fl = floor(cyc), fr = cyc - fl;
      const walkT = fl * 0.72 + min(fr, 0.72);
      const ta = walkT * f.spd * 13 + f.ph;
      const px = f.ax + f.R * cos(ta), pz = f.az + f.R * 0.72 * sin(ta);
      FPOS[0] = px; FPOS[1] = landH(px, pz) + 0.95 * f.sz; FPOS[2] = pz;
    }
    return FPOS;
  }

  // ---------------------------------------------------------------- prey (game/prey.js)
  let handTips = 3; // how many more times to say that fists are a poor way to hunt
  function wake(f) { // from where it is on its loop, facing the way it was going
    if (f.ai) return f.ai;
    const [x, , z] = faunaPos(f, F[TIME]);
    return (f.ai = newPrey(f, x, landH(x, z), z, loopYaw(f, x, z)));
  }
  function scareHerd(ch, f) { for (const o of ch.fauna) if (o !== f && !o.dead && o.kind === f.kind) { const p = faunaPos(o, F[TIME]); if (hypot(p[0] - f.ai.x, p[2] - f.ai.z) < PREY[f.kind].herd) alarm(o, wake(o)); } }
  // an animal has been hit and lives: from a distance, or within its own reach
  function struck(ch, f) {
    if (TAME[f.kind]) f.trust = f.calm = 0; // so much for making friends
    const p = faunaPos(f, F[TIME]), d = hypot(p[0] - F[CX], p[2] - F[CZ]);
    if (PAIN[f.kind]) playSfx(PAIN[f.kind], 1, [...p]);
    if (HUNTERS[f.kind]) provoke(ch, f);
    else if (REEFLIFE[f.kind]) disturb(ch, f, true);
    else if (PREY[f.kind]) { hurtPrey(f, wake(f), d < PREY[f.kind].reach + 0.8, Math.random); scareHerd(ch, f); }
    else if (NIP[f.kind] && d < 3 && Math.random() < NIP[f.kind][0]) { player.takeDamage(NIP[f.kind][1], (n) => `${f.name} ${f.kind === 'lizard' ? 'bit' : 'pinched'} you! (-${n} HP)`, FAUNA[f.kind].atk); playSfx('bite'); }
  }
  const preyGround = (x, z) => { const c = chunkAt(x, z); if (!c || isWet(x, z, 0.3) || inOutcrop(x, z, 0.5) || hypot(landH(x + 0.5, z) - landH(x - 0.5, z), landH(x, z + 0.5) - landH(x, z - 0.5)) > STEEP) return null; const y = landH(x, z); return y < 0.4 || propDChunk(c, x, y + 0.5, z) > -0.12 || buildingsD(buildings, x, y + 0.5, z) > -0.2 ? null : y; };
  const HOME = [0, 0], preyEnv = { ground: preyGround, home: HOME, rnd: Math.random };
  function framePrey(dt, threat, bold) {
    const e = preyEnv, pv = hypot(F[VX], F[VZ]);
    for (const ch of chunksNear(F[CX], F[CZ])) for (const f of ch.fauna || []) {
      const P = PREY[f.kind]; if (!P || f.dead || unseen(f)) continue;
      const fox = f.hunted > F[TIME] ? f.hunter : null; e.px = fox ? fox.x : F[CX]; e.pz = fox ? fox.z : F[CZ]; e.pv = fox ? 6 : pv; e.threat = threat || !!fox; e.bold = bold && !fox; // it runs from the fox, not from you
      e.dt = min(dt, 0.05) * paceOf(f);
      if (!f.ai) {
        const lim = P.see * 1.25 + f.R; if (!e.threat || (f.ax - e.px) ** 2 + (f.az - e.pz) ** 2 > lim * lim) continue;
        const p = faunaPos(f, F[TIME]); if (hypot(p[0] - e.px, p[2] - e.pz) > P.see * noise(e.pv)) continue;
        wake(f);
      }
      const a = f.ai; f.ai = null; const h = faunaPos(f, F[TIME]); HOME[0] = h[0]; HOME[1] = h[2]; f.ai = a; // where it would be on its loop by now
      const what = stepPrey(f, a, e);
      if (what === 'home' || (a.state === 'home' && hypot(a.x - e.px, a.z - e.pz) > 110)) { f.ai = null; PRED_INST.set([f.ax, 0, f.az, f.R, f.ph, f.spd, f.sz, f.sd]); } else posePrey(f, a, PRED_INST);
      if (what === 'fled') { scareHerd(ch, f); if (FRIGHT[f.kind]) playSfx(FRIGHT[f.kind], 1, [a.x, a.y + 0.8, a.z]); }
      if (what === 'hit') { player.takeDamage(round(preyDamage(f)), (n) => `${f.name} ${f.kind === 'deer' ? (f.variant ? 'gored' : 'kicked') : f.kind === 'turkey' ? 'pecked' : 'scratched'} you! (-${n} HP)`, f.variant && f.kind === 'deer' ? 'pierce' : FAUNA[f.kind].atk); playSfx('hurt'); }
      const list = herdOf(ch, f); if (list?.buf) { list.data.set(PRED_INST, f.instIdx * 8); Q.writeBuffer(list.buf, f.instIdx * 32, PRED_INST); }
    }
  }

  // ---------------------------------------------------------------- sharks and barracudas (game/sharks.js)
  const hunterList = (ch, f) => (REEFLIFE[f.kind] ? ch.den[REEF_KINDS.indexOf(f.kind)] : f.kind === 'greatWhite' ? ch.whites : f.kind === 'reefShark' ? ch.sharks : ch.barras[f.kind === 'chevron' ? 1 : 0]);
  function provoke(ch, f) { // it comes for you, and so do the nearest of its kind
    const [x, y, z] = faunaPos(f, F[TIME]), far = (o) => { const p = faunaPos(o, F[TIME]); return hypot(p[0] - x, p[1] - y, p[2] - z); };
    anger(f, F[TIME]);
    for (const [, o] of ch.fauna.filter((o) => o !== f && !o.dead && o.kind === f.kind).map((o) => [far(o), o]).filter(([d]) => d < 12).sort((a, b) => a[0] - b[0]).slice(0, HUNTERS[f.kind].pack)) anger(o, F[TIME]);
  }
  const openWater = (x, y, z) => rockD(x, y, z) < -0.35, seaEnv = { clear: openWater };
  function frameHunters(dt, bold) {
    const e = seaEnv; e.x = F[CX]; e.y = F[CY] - 0.6; e.z = F[CZ]; e.bold = bold;
    for (const ch of chunks.values()) for (const f of ch.fauna || []) {
      const P = HUNTERS[f.kind]; if (!P || f.dead || unseen(f)) continue;
      if (!f.ai) {
        const lim = f.R + 32; if (!bold || abs(f.ax - e.x) > lim || abs(f.az - e.z) > lim) continue;
        const p = patrol(f, F[TIME]); if (!notice(f, hypot(p[0] - e.x, p[1] - e.y, p[2] - e.z), dt)) continue;
        provoke(ch, f); player.setStatus(P.see ? `🦈 A ${P.name} is coming for you!` : `The ${P.name} has had enough of you!`, 2.4); playSfx('swish', 2.4);
      }
      const a = f.ai; e.dt = min(dt, 0.05) * paceOf(f); e.home = patrol(f, F[TIME]);
      const what = stepHunter(f, a, e), list = hunterList(ch, f);
      if (what === 'bite') { player.takeDamage(P.dmg, (n) => `${f.name} bit you! (-${n} HP)`, FAUNA[f.kind].atk); playSfx('bite'); }
      if (what === 'home' || (a.state === 'home' && hypot(a.x - e.x, a.z - e.z) > 90)) { f.ai = null; PRED_INST.set([f.ax, f.ay, f.az, f.R, f.ph, f.spd, f.sz, f.sd]); } else poseHunter(f, a, PRED_INST);
      list.data.set(PRED_INST, f.instIdx * 8); Q.writeBuffer(list.buf, f.instIdx * 32, PRED_INST);
    }
  }

  // ---------------------------------------------------------------- morays, octopuses and cuttlefish (game/reeflife.js)
  function seabedUnder(x, y, z) { // height of it, or null if there is none within 30 m
    let a = y; while (a > y - 30 && rockD(x, a, z) <= 0) a -= 0.4;
    if (a <= y - 30) return null;
    let b = a + 0.4; for (let i = 0; i < 6; i++) { const m = (a + b) / 2; if (rockD(x, m, z) > 0) a = m; else b = m; }
    return b;
  }
  const reefEnv = { clear: (x, y, z) => rockD(x, y, z) < -0.3 && propD(x, y, z) < -0.1, floor: seabedUnder };
  function letInk(f) {
    const [x, y, z] = reefPos(f, F[TIME]);
    inkRow.set([x, y, z, F[TIME], Math.random(), INK_LASTS, f.kind === 'octopus' ? 1.5 : 1.15, 0]); Q.writeBuffer(inkBuf, inkNext * 32, inkRow);
    inkNext = (inkNext + 1) % INK_MAX; inkUntil = F[TIME] + INK_LASTS; playSfx('splash');
  }
  function disturb(ch, f, hurt) { // it is off, and those with it
    const e = reefEnv, p = [...faunaPos(f, F[TIME])];
    if ((hurt ? startle(f, F[TIME], e) : stir(f, F[TIME], e)) === 'ink') letInk(f);
    if (f.kind === 'cuttlefish') for (const o of ch.fauna) if (o !== f && !o.dead && !o.ai && o.kind === f.kind) { const q = faunaPos(o, F[TIME]); if (hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]) < 6) stir(o, F[TIME], e); } // one cloud will do for all
  }
  function frameReef(dt, bold) {
    const e = reefEnv; e.x = F[CX]; e.y = F[CY] - 0.6; e.z = F[CZ]; e.pv = hypot(F[VX], F[VY], F[VZ]); e.t = F[TIME]; e.bold = bold; e.wet = F[CY] < 0.5 && !waterAt(F[CX], F[CZ]);
    for (const ch of chunksNear(F[CX], F[CZ])) for (const f of ch.fauna || []) {
      const P = REEFLIFE[f.kind]; if (!P || f.dead || unseen(f)) continue;
      e.dt = min(dt, 0.05) * paceOf(f);
      if (!f.ai) {
        const lim = f.R + 9; if (abs(f.ax - e.x) > lim || abs(f.az - e.z) > lim || !heed(f, F[TIME], e)) continue;
        disturb(ch, f, false); if (f.kind === 'moray') player.setStatus('A Moray Eel gapes at you from its hole', 1.8);
      }
      const what = stepReef(f, f.ai, e), list = hunterList(ch, f);
      if (what === 'ink') letInk(f);
      if (what === 'bite') { player.takeDamage(P.dmg, (n) => `${f.name} bit you! (-${n} HP)`, FAUNA[f.kind].atk); playSfx('bite'); }
      if (what === 'home') f.ai = null;
      poseReef(f, f.ai, PRED_INST); list.data.set(PRED_INST, f.instIdx * 8); Q.writeBuffer(list.buf, f.instIdx * 32, PRED_INST);
    }
  }

  // ---------------------------------------------------------------- trained animals (game/pets.js)
  function offerMeat(ch, f) {
    const T = TAME[f.kind];
    if (pets.list.length >= MAX_PETS) { player.setStatus(`You can keep ${MAX_PETS} animals`, 1.8); return; }
    if (!player.consumeIngredients({ [FOOD]: 1 })) { player.setStatus('It would take raw meat', 1.8); return; }
    f.trust = (f.trust || 0) + 1; f.calm = 9; playSfx('eat');
    if (f.trust < T.need) { player.setStatus(`🍖 It eats, watching you (${f.trust}/${T.need})`, 2); hudUI.sync(); return; }
    const [x, , z] = faunaPos(f, F[TIME]), p = pets.add(f, x, landH(x, z), z);
    removeNodeFromChunk(ch, f); hurting.delete(f); aimTarget = null; hudUI.setTarget(null);
    player.gainSkillXp('combat', 30); player.showLoot(`🐾 ${p.name} the ${breedOf(f.kind, f.sd)?.name || T.name} is yours! It follows you now`, 4); playSfx('yelp', 0.6); hudUI.sync(); scheduleSave();
  }
  function petOrder(p) {
    if (p.down) { player.setStatus(`${p.name} needs rest until dawn`, 1.6); return; }
    if (pets.wants(p) && player.consumeIngredients({ [FOOD]: 1 })) { pets.feed(p); playSfx('eat', 1.2, [p.x, p.y + 0.5, p.z]); player.setStatus(`🍖 ${p.name} eats`, 1.6); hudUI.sync(); }
    else player.setStatus(pets.order(p) === 'guard' ? `🛡️ ${p.name} will guard this place` : `🐾 ${p.name} follows you`, 1.8);
    scheduleSave();
  }
  let letGo = null; // the one you have asked once to let go, and when
  function petRelease(p) {
    if (p.down) { player.setStatus(`${p.name} needs rest until dawn`, 1.6); return; }
    if (letGo?.p !== p || performance.now() - letGo.at > 4000) { letGo = { p, at: performance.now() }; player.setStatus(`Press X again to let ${p.name} go for good`, 4); return; }
    letGo = null; pets.release(p); aimTarget = null; hudUI.setTarget(null); player.setStatus(`🐾 ${p.name} goes back to the wild`, 2.5); scheduleSave();
  }
  const petDry = (x, z) => footing(x, z) > 0.2;
  function framePets(dt, bite) {
    if (!pets.list.length) return;
    petFoes.length = 0;
    for (const m of dynMobs) if (!m.dead && (m.aggro || m.raid) && m.role !== 'swoop') petFoes.push(m);
    for (const [ch, f] of nearPreds) if (hunting(f)) { const w = (f.asFoe ||= { r: 0.6, wild: f }); w.x = f.ai.x; w.z = f.ai.z; w.dead = f.dead; w.ch = ch; petFoes.push(w); }
    pets.step({ dt: min(dt, 0.05), x: F[CX], z: F[CZ], ashore: !!F[WALK] && !sailingRaft && footing(F[CX], F[CZ]) > 0.2, foes: petFoes, dry: petDry, ground: footing, bite,
      walled: (x, z, tx, tz) => mazeStruck(x, footing(x, z) + 0.8, z, tx, footing(tx, tz) + 0.8, tz) !== null, way: mazeWay,
      stop: (x, y, z, nx, nz, p) => { const c = cityAt(x, z, 2) || outpostAt(x, z, 4), at = { x: nx, z: nz, round: p.round }; if (c) { cityStep(c, at, x, z, 0.45, gatesOf(c)); p.round = at.round; } return stopAt(buildings, x, y, z, ...mazeStep(x, z, at.x, at.z, 0.45), 0.45); } });
    for (const [i, p] of pets.list.entries()) posePet(p, petRows, i * 8);
    Q.writeBuffer(petBuf, 0, petRows, 0, pets.list.length * 8);
  }

  const standClear = (x, y, z) => { const c = chunkAt(x, z); return propDChunk(c, x, y, z) < -0.2 && buildingsD(buildings, x, y, z) < -0.3; };
  function faunaD(px, py, pz) {
    const ci = floor(px / CHK), cj = floor(pz / CHK);
    const t = F[TIME];
    let best = -1e3;
    for (let dj = -1; dj <= 1; dj++) {
      for (let di = -1; di <= 1; di++) {
        const ch = chunks.get(ckey(ci + di, cj + dj));
        if (!ch || !ch.fauna || !ch.fauna.length) continue;
        for (let i = 0; i < ch.fauna.length; i++) {
          const f = ch.fauna[i];
          if (f.dead || HUNTERS[f.kind] || REEFLIFE[f.kind]) continue;
          if (f.ai) {
            const adx = px - f.ai.x, adz = pz - f.ai.z;
            if (adx * adx + adz * adz > 4) continue;
          } else {
            const adx = px - f.ax, adz = pz - f.az, mr = f.R + 2;
            if (adx * adx + adz * adz > mr * mr) continue;
          }
          const p = faunaPos(f, t);
          const dx = px - p[0], dz = pz - p[2];
          if (dx * dx + dz * dz > 4) continue;
          const r = f.kind === 'deer' ? 0.62 * f.sz : (f.kind === 'wolf' || f.kind === 'leopard') ? 0.52 * f.sz : 0.24 * f.sz;
          const d = r - hypot(dx, (py - p[1]) * 0.65, dz);
          if (d > best) best = d;
        }
      }
    }
    return best;
  }

  function propD(px, py, pz) {
    const ci = floor(px / CHK), cj = floor(pz / CHK);
    let best = -1e3;
    const c0 = chunks.get(ckey(ci, cj));
    if (c0) best = propDChunk(c0, px, py, pz);
    const lx = px - ci * CHK, lz = pz - cj * CHK;
    const ox = lx < 4 ? -1 : lx > CHK - 4 ? 1 : 0;
    const oz = lz < 4 ? -1 : lz > CHK - 4 ? 1 : 0;
    if (ox) { const c = chunks.get(ckey(ci + ox, cj)); if (c) { const d = propDChunk(c, px, py, pz); if (d > best) best = d; } }
    if (oz) { const c = chunks.get(ckey(ci, cj + oz)); if (c) { const d = propDChunk(c, px, py, pz); if (d > best) best = d; } }
    if (ox && oz) { const c = chunks.get(ckey(ci + ox, cj + oz)); if (c) { const d = propDChunk(c, px, py, pz); if (d > best) best = d; } }
    if (buildings.length) {
      const bd = buildingsD(buildings, px, py, pz);
      if (bd > best) best = bd;
    }
    best = max(best, flotsam.depth(px, py, pz)); for (const h of seas.hulls) best = max(best, buildingPieceD(h, px, py, pz));
    for (const w of wrecksNear(px, pz, 28)) best = max(best, wreckD(w, px, py, pz));
    for (const p of closePlaces) best = max(best, placeD(p, px, py, pz)); if (wrenHere?.near) best = max(best, wrenD(wrenHere.p, wrenHere.home, wrenHere.y, px, py, pz));
    best = max(best, roadD(px, py, pz));
    best = max(best, wallD(px, py, pz));
    const fd = max(faunaD(px, py, pz), horses.depth(px, py, pz));
    if (fd > best) best = fd;
    return best;
  }
  function raftObstacleD(px, py, pz, selfRaft) {
    const x = px / VS, y = (py - OY) / VS, z = pz / VS;
    const ix = floor(x), iy = floor(y), iz = floor(z), u = x - ix, v = y - iy;
    const a = cv(ix, iy, iz), b = cv(ix, iy + 1, iz), c = cv(ix, iy, iz + 1), d = cv(ix, iy + 1, iz + 1);
    const p = a + (cv(ix + 1, iy, iz) - a) * u, q = b + (cv(ix + 1, iy + 1, iz) - b) * u;
    const r = c + (cv(ix + 1, iy, iz + 1) - c) * u, s = d + (cv(ix + 1, iy + 1, iz + 1) - d) * u;
    const e = p + (q - p) * v;
    let best = (e + (r + (s - r) * v - e) * (z - iz)) / 127;
    const ci = floor(px / CHK), cj = floor(pz / CHK);
    const lx = px - ci * CHK, lz = pz - cj * CHK;
    const ox = lx < 10 ? -1 : lx > CHK - 10 ? 1 : 0;
    const oz = lz < 10 ? -1 : lz > CHK - 10 ? 1 : 0;
    const ch0 = chunks.get(ckey(ci, cj));
    if (ch0) { const pd = propDChunk(ch0, px, py, pz); if (pd > best) best = pd; }
    if (ox) { const ch = chunks.get(ckey(ci + ox, cj)); if (ch) { const pd = propDChunk(ch, px, py, pz); if (pd > best) best = pd; } }
    if (oz) { const ch = chunks.get(ckey(ci, cj + oz)); if (ch) { const pd = propDChunk(ch, px, py, pz); if (pd > best) best = pd; } }
    if (ox && oz) { const ch = chunks.get(ckey(ci + ox, cj + oz)); if (ch) { const pd = propDChunk(ch, px, py, pz); if (pd > best) best = pd; } }
    for (let i = 0; i < buildings.length; i++) {
      const ob = buildings[i];
      if (ob === selfRaft) continue;
      const bd = buildingPieceD(ob, px, py, pz);
      if (bd > best) best = bd;
    }
    for (const h of seas.hulls) best = max(best, buildingPieceD(h, px, py, pz));
    for (const p of closePlaces) best = max(best, placeD(p, px, py, pz, true)); if (wrenHere?.near) best = max(best, wrenD(wrenHere.p, wrenHere.home, wrenHere.y, px, py, pz));
    best = max(best, roadD(px, py, pz));
    return best;
  }
  // the height of the water a boat floats on: a lake's or a stream's, or the sea's. (At a mouth, whichever is higher.) still: without the waves
  const boatLevel = (x, z, t) => { const w = waterAt(x, z, 0.6), s = t === undefined ? 0 : w && w.level > 1.5 ? -9 : swellY(x, z, t); return w ? max(w.level, s) : s; };
  // can a boat lie at nx, nz: deep enough, and clear of rocks, trees and walls? One that is aground may always move to deeper water
  function boatClear(b, nx, nz) {
    if (!chunkAt(nx, nz)) return false;
    const { draft, fresh, slim } = BOATS[b.type], under = (px, pz) => landH(px, pz) - boatLevel(px, pz), h = under(nx, nz), rfx = -sin(b.rot), rfz = -cos(b.rot);
    if (!fresh && waterAt(nx, nz) && landH(nx, nz) > -draft) return false; // the big ones keep to the sea
    const off = h < 0.8 && h < under(b.x, b.z) - 1e-5;
    if (!off && h >= (slim ? -0.03 : -draft)) return false; // a canoe scrapes over the shallows
    const pts = hullPoints(b.type);
    for (let i = 0; i < pts.length; i++) {
      const [lx, lz] = pts[i], px = nx - rfz * lx - rfx * lz, pz = nz + rfx * lx - rfz * lz;
      if (!off && under(px, pz) >= (slim ? 0.1 : -draft - 0.07)) return false; // a slim one's ends ride up a bank a little
      if (raftObstacleD(px, b.y + 0.35, pz, b) > (slim ? -0.12 : -0.32)) return false;
      if (i < 3 && raftObstacleD(px, b.y + 1.05, pz, b) > -0.25) return false;
    }
    return true;
  }
  let raftBumpCd = 0, swamp = 0; // swamp: seconds of water shipped by a canoe on a rough sea

  // how deep a point is in the ground alone: no trees, buildings or animals
  function groundD(px, py, pz) {
    const x = px / VS, y = (py - OY) / VS, z = pz / VS;
    const ix = floor(x), iy = floor(y), iz = floor(z), u = x - ix, v = y - iy;
    const a = cv(ix, iy, iz), b = cv(ix, iy + 1, iz), c = cv(ix, iy, iz + 1), d = cv(ix, iy + 1, iz + 1);
    const p = a + (cv(ix + 1, iy, iz) - a) * u, q = b + (cv(ix + 1, iy + 1, iz) - b) * u;
    const r = c + (cv(ix + 1, iy, iz + 1) - c) * u, s = d + (cv(ix + 1, iy + 1, iz + 1) - d) * u;
    const e = p + (q - p) * v;
    return (e + (r + (s - r) * v - e) * (z - iz)) / 127;
  }
  const rockD = (px, py, pz) => max(groundD(px, py, pz), propD(px, py, pz)); // and in anything solid
  const sd = (j) => { CS[j] = rockD(F[CX] + CE[j * 3], F[CY] + CE[j * 3 + 1], F[CZ] + CE[j * 3 + 2]); };
  function ground(x, y0, z, range) {
    if (rockD(x, y0, z) > 0) return 1e9;
    for (let hi = y0, y = y0 - 0.3; y > y0 - range; hi = y, y -= 0.3) {
      if (rockD(x, y, z) > 0) {
        let lo = y;
        for (let i = 0; i < 6; i++) { const m = (lo + hi) * 0.5; if (rockD(x, m, z) > 0) lo = m; else hi = m; }
        return (lo + hi) * 0.5;
      }
    }
    return -1e9;
  }

  const CR = 0.5, EYE = 1.7, AFLOAT = 1.25; // AFLOAT: how much of you is under fresh water when your feet leave the bed
  let wadeWas = 0;
  function collide() {
    const n = floor(sqrt(F[MX] * F[MX] + F[MY] * F[MY] + F[MZ] * F[MZ]) / 0.4) + 1;
    for (let i = 0; i < n; i++) {
      F[CX] += F[MX] / n; F[CY] += F[MY] / n; F[CZ] += F[MZ] / n;
      for (let k = 0; k < 2; k++) {
        sd(0);
        const s = CS[0] + CR;
        if (s <= 0) break;
        for (let j = 1; j < 7; j++) sd(j);
        let gx = CS[1] - CS[2], gy = CS[3] - CS[4], gz = CS[5] - CS[6];
        const l = sqrt(gx * gx + gy * gy + gz * gz);
        if (l < 0.075) break;
        gx /= l; gy /= l; gz /= l;
        const vn = F[VX] * gx + F[VY] * gy + F[VZ] * gz;
        F[CX] -= gx * s; F[CY] -= gy * s; F[CZ] -= gz * s;
        if (vn > 0) { F[VX] -= gx * vn; F[VY] -= gy * vn; F[VZ] -= gz * vn; }
      }
      if (F[WALK]) {
        const wy = F[CY] - 0.72, wr = 0.38, e = 0.2;
        for (let k = 0; k < 2; k++) {
          const s = propD(F[CX], wy, F[CZ]) + wr;
          if (s <= 0) break;
          let gx = propD(F[CX] + e, wy, F[CZ]) - propD(F[CX] - e, wy, F[CZ]);
          let gz = propD(F[CX], wy, F[CZ] + e) - propD(F[CX], wy, F[CZ] - e);
          const l = hypot(gx, gz);
          if (l < 1e-4) break;
          gx /= l; gz /= l;
          const vn = F[VX] * gx + F[VZ] * gz;
          F[CX] -= gx * s; F[CZ] -= gz * s;
          if (vn > 0) { F[VX] -= gx * vn; F[VZ] -= gz * vn; }
        }
      }
    }
  }

  // ---------------------------------------------------------------- biome minimap, world map & wind gauge (src/ui/minimap.js)
  mapHud = createMapHud({
    getState: () => ({ x: F[CX], y: F[CY], z: F[CZ], yaw: F[YAW], dayTime, menu, windAngle, windStr, sailingRaft, sailPowerPct, sea: seas.spot, marks: player.state.marks, discoveredForges: player.state.discoveredForges, places: player.state.places, charted: player.state.charted, wren: player.state.wren?.met ? placeById(player.state.wren.at) : null, horses: horses.mine.filter((h) => h.state !== 'ride' && !(h.arrive > 0)), vision: vision && !bmBox.hidden ? { ...vision, ...tonight(), r: DISH.life, left: minutes(vision.left), more: vision.todo.length, marks: gathered(vision.marks.filter((m) => !isHarvested(m.id))) } : null, cities: Object.keys(player.state.cities).map(cityOf).filter(Boolean).map((c) => (stepOf(takenOf(player.state.outposts, c.civ)) ? { ...c, chart: c.wards.map((w) => ({ name: w.name, won: warOf(c).won.includes(w.id), ...(({ x, z }) => ({ x, z }))(partOf(c, w.desk)) })) } : c)), outposts: allOutposts().filter((o) => player.state.outposts.seen.includes(o.id)).map((o) => ({ x: o.x, z: o.z, name: o.name, won: isTaken(player.state.outposts, o.id) })) }),
    fogVis,
    sky: { at: (x, z, out) => weather.at(x, z, out), forecast: (times) => weather.forecast(F[CX], F[CY], F[CZ], times), day: DAY_LEN },
    onMoveReveal: (px, pz) => {
      if (hypot(px - lastFogX, pz - lastFogZ) > 16) {
        revealFogAt(px, pz);
        for (const p of placesNear(px, pz, 220)) if (hypot(p.x - px, p.z - pz) < { harbor: 90, landmark: 160, isles: 220 }[p.type] && player.discoverPlace(p)) { mapHud?.markDirty?.(); scheduleSave(); quayTalk(p); }
        for (const site of getDungeonSites()) {
          if (hypot(px - site.x, pz - site.z) < 48) {
            if (player.discoverForge(site)) { mapHud?.markDirty?.(); scheduleSave(); carving(site.civ, site.ring, site.x, site.z, 'wall'); }
          }
        }
      }
    },
  });
  const { mmBox, bmBox, minimap, windGauge, bigMap } = mapHud;
  // the marks they put on the map: with the map open, a number puts one where they stand and X takes it away. On a phone the row of them is asked for first
  const markRow = $('bm-marks'), markable = () => !bmBox.hidden && !menu && !invOpen && !machOpen && !dead && !away; let rowWas = null;
  function mark(kind) {
    const { mark: m, how } = putMark(player.state.marks, F[CX], F[CZ], kind); player.setStatus(how === 'same' ? `${iconOf(m)} ${markName(m)} is here already` : `${iconOf(m)} ${markName(m)} ${how === 'new' ? 'marked' : 'it is now'}`, 1.8);
    markRow.classList.remove('open'); if (how !== 'same') { playSfx('craft'); scheduleSave(); }
  }
  function unmark() { const m = dropMark(player.state.marks, F[CX], F[CZ]); player.setStatus(m ? `${iconOf(m)} ${markName(m)} taken off the map` : 'You are not standing by a mark', 1.8); if (m) { playSfx('rummage'); scheduleSave(); } }
  function mapKey(code) { // true if the key was meant for the map
    if (!markable()) return false; const k = MARKS[/^Digit[1-8]$/.test(code) ? +code[5] - 1 : -1];
    if (k) mark(k.id); else if (code === 'KeyX') unmark(); else if (code === 'MapMark') markRow.classList.toggle('open'); else return false; return true;
  }
  function frameMarks() {
    if (bmBox.hidden) { markRow.classList.remove('open'); return; } const by = markBy(player.state.marks, F[CX], F[CZ]), now = by ? markName(by) : ''; if (now === rowWas) return; rowWas = now;
    markRow.innerHTML = MARKS.map((q, i) => `<button type="button" data-mark="${q.id}"><b>${i + 1}</b>${q.icon} ${q.name}</button>`).join('') + (by ? `<button type="button" class="rm" data-mark=""><b>X</b>Remove ${now}</button>` : '');
  }
  markRow.onclick = (e) => { const b = e.target.closest('button'); if (!b || !markable()) return; if (b.dataset.mark) mark(b.dataset.mark); else unmark(); };
  addEventListener('wheel', (e) => { if (!bmBox.hidden && !menu && !invOpen && !machOpen && !devOpen) mapHud.zoomBy(Math.sign(e.deltaY)); }, { passive: true });

  // ---------------------------------------------------------------- raycast targeting & harvesting
  const ZERO_INST = new Float32Array(12);
  const ZERO_ANIM = new Float32Array(8);
  let aimTarget = null; // { chunk, node, dist }

  function raycastNodes() {
    const ox = F[CX], oy = F[CY], oz = F[CZ];
    const dx = F[FX], dy = F[FY], dz = F[FZ];
    const maxDist = 6.8;
    const held = inHand(player.getSelectedDef()), faunaDist = (held?.reach || held?.range || maxDist) + (player.state.augBonuses.rangeAdd || 0); // reach: how near a living thing has to be
    const ci = floor(ox / CHK), cj = floor(oz / CHK);
    const t = F[TIME];
    let best = null, bestT = max(faunaDist, maxDist);
    for (let dj = -1; dj <= 1; dj++) {
      for (let di = -1; di <= 1; di++) {
        const ch = chunks.get(ckey(ci + di, cj + dj));
        if (!ch) continue;
        if (ch.nodes) for (const nd of ch.nodes) {
          if (nd.dead) continue;
          const bx = nd.x - ox, bz = nd.z - oz;
          if (bx * bx + bz * bz > (maxDist + nd.r + 1) * (maxDist + nd.r + 1)) continue;
          const limT = min(bestT, maxDist);
          if (nd.h > 0) {
            const tProj = clamp((bx * dx + (nd.y + nd.h * 0.4 - oy) * dy + bz * dz), 0.2, limT);
            const px = ox + dx * tProj, py = oy + dy * tProj, pz = oz + dz * tProj;
            const cy = clamp(py, nd.y, nd.y + nd.h);
            const dist2 = (px - nd.x) ** 2 + (py - cy) ** 2 + (pz - nd.z) ** 2;
            if (dist2 <= nd.r * nd.r && tProj < limT) { bestT = tProj; best = { chunk: ch, node: nd, dist: tProj }; }
          } else {
            const by = nd.y - oy;
            const proj = bx * dx + by * dy + bz * dz;
            const big = nd.type === 'landmark'; if (proj < (big ? -nd.r : 0.2) || proj > limT + (big ? nd.r : 0)) continue; // the middle of a landmark is out of reach, its side is not
            const d2 = (bx * bx + by * by + bz * bz) - proj * proj;
            if (d2 <= nd.r * nd.r) {
              let tHit = proj - sqrt(nd.r * nd.r - d2); if (big && tHit < 0.15) tHit = maxDist - 0.1; // among its feet: behind all else
              if (tHit >= 0.15 && tHit < limT) { bestT = tHit; best = { chunk: ch, node: nd, dist: tHit }; }
            }
          }
        }
        // Also raycast live land fauna (pre-cull by anchor distance BEFORE calling faunaPos/landH)
        const isNightRay = dayTime < 0.25 || dayTime > 0.73;
        if (ch.fauna) for (const f of ch.fauna) {
          if (f.dead || tucked(f) || unseen(f)) continue;
          if (f.kind === 'coconutCrab' && !isNightRay) continue;
          const rad = f.kind === 'deer' ? 0.95 * f.sz : (f.kind === 'wolf' || f.kind === 'leopard' || f.kind === 'coconutCrab') ? 0.78 * f.sz : HUNTERS[f.kind] ? 0.55 * f.sz : 0.42 * f.sz;
          const ax = (f.ai?.x ?? f.ax) - ox, az = (f.ai?.z ?? f.az) - oz; // a moray stays by its door
          const maxR = faunaDist + rad + (f.ai ? 1.5 : (f.R || 0) + 1.5);
          if (ax * ax + az * az > maxR * maxR) continue;
          const p = faunaPos(f, t);
          const bx = p[0] - ox, by = p[1] - oy, bz = p[2] - oz;
          if (bx * bx + bz * bz > (faunaDist + rad + 1) * (faunaDist + rad + 1)) continue;
          const proj = bx * dx + by * dy + bz * dz;
          if (proj < 0.2 || proj - rad > bestT) continue;
          const d2 = (bx * bx + by * by + bz * bz) - proj * proj;
          if (d2 <= rad * rad) {
            const tHit = max(0.15, proj - sqrt(rad * rad - d2));
            if (tHit < bestT && tHit <= faunaDist) { bestT = tHit; best = { chunk: ch, node: f, dist: tHit }; }
          }
        }
      }
    }
    {
      const far = min(bestT, faunaDist), f = flocks.onLine([ox, oy, oz], [ox + dx * far, oy + dy * far, oz + dz * far], 0.05);
      if (f) { bestT = f.at * far; best = { chunk: null, dist: bestT, node: { id: `bird${f.bird.seed}`, type: 'bird', name: f.bird.w.name, hp: 1, maxHp: 1, bird: f } }; }
    }
    {
      const far = min(bestT, faunaDist), f = critters.onLine([ox, oy, oz], [ox + dx * far, oy + dy * far, oz + dz * far], 0.05);
      if (f) { bestT = f.at * far; best = { chunk: null, dist: bestT, node: { id: `critter${f.q.seed}`, type: 'critter', name: f.q.w.name, hp: ceil(f.q.hp), maxHp: f.q.w.hp, critter: f.q } }; }
    }
    {
      const far = min(bestT, max(faunaDist, 4.8)), f = horses.onLine([ox, oy, oz], [ox + dx * far, oy + dy * far, oz + dz * far]);
      if (f) { bestT = f.at * far; best = { chunk: null, dist: bestT, node: { id: f.h.key, type: 'horse', name: horseName(f.h), hp: ceil(f.h.hp), maxHp: f.h.maxHp, horse: f.h, hint: horseHint(f.h) } }; }
    }
    {
      const l = loot.onRay([ox, oy, oz], [dx, dy, dz], min(bestT, 4.5));
      if (l) { bestT = l.dist; best = { chunk: null, dist: l.dist, node: { id: l.c.id, type: 'loot', name: 'Glowing Chest', hp: 1, maxHp: 1, loot: l.c, hint: `[E] Take · fades in ${timeLeft(l.c)}` } }; }
    }
    if (wrenHere?.near) { const u = wrenOnRay(wrenHere.home.at, [ox, oy, oz], [dx, dy, dz], min(bestT, 4.5)); if (u) { bestT = u; best = { chunk: null, dist: u, node: { id: 'wren', type: 'wren', name: player.state.wren.met ? 'Wren' : 'Somebody', hp: 1, maxHp: 1 } }; } }
    if (caseThere()) { const u = caseOnRay(player.state.goals.at, [ox, oy, oz], [dx, dy, dz], min(bestT, 4.5)); if (u) { bestT = u; best = { chunk: null, dist: u, node: { id: 'case', type: 'case', name: 'Chart Case', hp: 1, maxHp: 1 } }; } }
    if (seas.floats.length) {
      const far = min(bestT, sailingRaft ? REACH : 4.5), f = seas.onRay([ox, oy, oz], [dx, dy, dz], far), on = hulkUnder();
      if (f && (!f.f.hull || on === f.f.hull)) { bestT = f.dist; best = { chunk: null, dist: f.dist, node: { id: f.f.id, type: 'sea', name: f.f.box ? 'Ship’s Chest' : f.f.whole ? (f.f.hull ? 'Crate' : 'Floating Crate') : 'Broken Timbers', hp: 1, maxHp: 1, float: f.f, hint: f.f.hull ? '[E] Open' : '[E] Hook It' } }; }
      else for (const h of seas.hulls) for (let s = 0.5; h !== on && !h.crew?.length && s < far; s += 0.25) if (buildingPieceD(h, ox + dx * s, oy + dy * s, oz + dz * s) > -0.4) { bestT = s; best = { chunk: null, dist: s, node: { id: h.id, type: 'sea', name: h.crew ? 'Raiding Boat' : 'Abandoned Ship', hp: 1, maxHp: 1, hull: h, hint: '[E] Go Aboard' } }; break; }
    }
    {
      const f = flotsam.onRay([ox, oy, oz], [dx, dy, dz], min(bestT, 4.5));
      if (f) { bestT = f.dist; best = { chunk: null, dist: f.dist, node: { id: `flotsam${f.f.key}`, type: 'flotsam', name: f.f.box ? (locked(f.f) ? 'Locked Strongbox' : 'Strongbox') : f.f.whole ? 'Washed-Up Crate' : 'Broken Crate', hp: 1, maxHp: 1, flotsam: f.f } }; }
    }
    if (oy < 3) {
      const near = [];
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { const ch = chunks.get(ckey(ci + di, cj + dj)); if (ch) near.push(ch); }
      const f = fishOnLine(near, t, [ox, oy, oz], [dx, dy, dz], min(bestT, 6), 0.4);
      if (f) { bestT = f.dist; best = { chunk: null, dist: f.dist, node: { id: `fish${f.at}`, type: 'fish', name: f.name, hp: 1, maxHp: 1, fish: f, pinches: f.item !== 'raw_fish' } }; }
    }
    if (oy < 5) {
      const s = shellOnLine(chunksNear(ox, oz), [ox, oy, oz], [dx, dy, dz], min(bestT + 0.3, 4.5));
      if (s) { bestT = s.dist; best = { chunk: null, dist: s.dist, node: { id: `shell${s.kind}:${s.at}`, type: 'shell', name: ITEMS[s.item].name, hp: 1, maxHp: 1, shell: s } }; }
    }
    for (const p of pets.list) {
      if (p.foe || p.mode === 'leave') continue; // not in your way in a fight
      const bx = p.x - ox, by = p.y + 0.6 * p.sz - oy, bz = p.z - oz, along = bx * dx + by * dy + bz * dz; if (along < 0.2 || along > min(bestT, 6)) continue;
      if (bx * bx + by * by + bz * bz - along * along < 0.6) { bestT = along; p.hint = pets.hint(p, player.hasIngredients({ [FOOD]: 1 })); best = { chunk: null, node: p, dist: along }; }
    }
    for (let i = 0; i < dynMobs.length; i++) {
      const m = dynMobs[i];
      if (m.dead || (m.hidden && hypot(m.x - ox, m.z - oz) > 5)) continue;
      const bx = m.x - ox, by = (m.y + m.h * 0.5) - oy, bz = m.z - oz;
      const maxR = faunaDist + m.r + 1;
      if (bx * bx + bz * bz > maxR * maxR) continue;
      const proj = bx * dx + by * dy + bz * dz;
      if (proj < 0.2 || proj - m.r > bestT) continue;
      const d2 = (bx * bx + by * by + bz * bz) - proj * proj;
      if (d2 <= m.r * m.r) {
        const tHit = max(0.15, proj - sqrt(m.r * m.r - d2));
        if (tHit < bestT && tHit <= faunaDist) { bestT = tHit; best = { chunk: null, node: m, dist: tHit }; }
      }
    }
    const stone = cityAim(ox, oy, oz, dx, dy, dz, min(bestT, maxDist)); // nothing is reached through a city's walls
    if (stone) { bestT = stone.t; best = stone.part ? { chunk: null, node: hereCity ? cityNode(hereCity, stone.part) : outNode(hereOut, stone.part), dist: stone.t } : null; }
    { const far = min(bestT, faunaDist), k = mazeStruck(ox, oy, oz, ox + dx * far, oy + dy * far, oz + dz * far); if (k !== null && k * far < bestT - 0.1) { bestT = k * far; best = null; } } // nor through a dungeon's
    for (let i = 0; i < buildings.length; i++) {
      const b = buildings[i];
      if ((sailingRaft && b === sailingRaft) || (drivingTank && b === drivingTank) || b === mount?.b) continue;
      if (!isMachineType(b.type) && b.type !== 'scrying_dish' && b.type !== 'scrying_mirror' && b.type !== 'workbench' && b.type !== 'campfire' && b.type !== 'hearth' && b.type !== 'culinary_forge' && !BOATS[b.type] && b.type !== 'tank' && b.type !== 'motorbike' && b.type !== 'hovercar' && b.type !== 'strider' && b.type !== 'carpet' && b.type !== 'door' && b.type !== 'bed' && b.type !== 'crude_bed') continue;
      const bx = b.x - ox, bz = b.z - oz;
      const reach = maxDist + (BOATS[b.type]?.reach || 3) + (b.length || 0) * 0.6;
      if (bx * bx + bz * bz > reach * reach) continue;
      const limT = min(bestT, maxDist);
      const testB = b.type === 'door' && b.open ? { ...b, rot: b.rot + PI * 0.5, open: false } : b;
      for (let s = 0.5; s < limT; s += 0.25) {
        if (buildingPieceD(testB, ox + dx * s, oy + dy * s, oz + dz * s) > -0.15) {
          bestT = s;
          const nt =
            b.type === 'workbench' ? 'workbench' :
            b.type === 'campfire' ? (b.out ? 'campfire_out' : 'campfire') :
            b.type === 'hearth' ? 'hearth' :
            b.type === 'culinary_forge' ? 'culinary_forge' :
            b.type === 'hub' ? 'hub' :
            BOATS[b.type] ? 'boat' :
            b.type === 'tank' ? 'tank' :
            b.type === 'motorbike' || b.type === 'hovercar' || b.type === 'strider' || b.type === 'carpet' ? b.type :
            b.type === 'door' ? 'door' :
            (b.type === 'bed' || b.type === 'crude_bed') ? 'bed' :
            b.type === 'booster' ? 'booster' :
            b.type === 'stardrive' ? 'stardrive' :
            b.type === 'alembic' ? 'alembic' :
            b.type === 'plan_gate' ? 'plan_gate' :
            b.type === 'sanctuary' ? 'sanctuary' :
            b.type === 'scrying_dish' ? 'dish' :
            b.type === 'scrying_mirror' ? 'mirror' :
            b.type === 'planar_altar' ? 'planar_altar' :
            'machine';
          best = { chunk: null, node: { id: b.id + (b.open || b.out ? '_o' : ''), name: PIECE_MAP[b.type].name, type: nt, hp: 1, maxHp: 1, building: b }, dist: s };
          break;
        }
      }
    }
    aimTarget = best;
    hudUI.setTarget(glassUp || away ? null : best ? best.node : soilTarget());
  }

  function uploadBeltItems(items) {
    beltItemCount = items.length;
    if (!beltItemCount) return;
    if (beltItemCount > beltItemCap) {
      if (beltItemBuf) beltItemBuf.destroy();
      beltItemCap = max(32, beltItemCount * 2);
      beltItemBuf = device.createBuffer({ size: beltItemCap * 48, usage: BU.VERTEX | BU.COPY_DST });
    }
    const arr = new Float32Array(beltItemCount * 12);
    for (let i = 0; i < beltItemCount; i++) {
      const [wx, wy, wz, rot] = items[i];
      const q = qAxis(0, 1, 0, rot);
      const o = i * 12;
      arr[o] = wx; arr[o + 1] = wy; arr[o + 2] = wz; arr[o + 3] = 1;
      arr[o + 4] = q[0]; arr[o + 5] = q[1]; arr[o + 6] = q[2]; arr[o + 7] = q[3];
      arr[o + 8] = 18; arr[o + 9] = 0.5; arr[o + 10] = 1; arr[o + 11] = 0;
    }
    Q.writeBuffer(beltItemBuf, 0, arr);
  }

  // a felled or burnt tree takes what grew on it along
  function dropClimbers(ch, id) {
    for (const [k, i, host] of ch.flowerHosts) if (host === id && ch.flowers[k].live[i]) {
      const f = ch.flowers[k]; f.live[i] = 0; f.data[i * 12 + 3] = 0;
    }
  }
  // by hand, whatever is held; the tree stays, and bears again in time
  function pickFruit(ch, nd) {
    const n = orchard.pick(ch, nd), { item } = nd.fruit, got = n - player.addItem(item, n);
    playSfx('pick'); player.state.hitPulse = 1;
    const [sap, m] = (n && nd.fruit.sap) || [], bled = sap ? m - player.addItem(sap, m) : 0;
    player.showLoot([[got, item], [bled, sap]].filter(([k]) => k > 0).map(([k, id]) => `+${k} ${ITEMS[id].icon} ${ITEMS[id].name}`).join(' · ') || 'Inventory full!');
    hudUI.setTarget(null); hudUI.sync(); scheduleSave();
  }
  // where the fruit or nut in hand would be planted: { k, x, y, z }, or { why } it cannot be, or null if that is not what you are doing
  function plantSpot() {
    const def = player.getSelectedDef(), k = def?.kind === 'food' && F[CY] > 0 ? seedKind(def.id, homeOf(cardinalAt(F[CX], F[CZ]))) : -1;
    if (k < 0) return null;
    let hit = 0;
    for (let t = 0.6; t < 5.5 && !hit; t += 0.2) if (rockD(F[CX] + F[FX] * t, F[CY] + F[FY] * t, F[CZ] + F[FZ] * t) > 0) hit = t;
    if (!hit) return null;
    const x = F[CX] + F[FX] * hit, z = F[CZ] + F[FZ] * hit, y = ground(x, F[CY] + F[FY] * hit + 0.8, z, 2.4), lh = landH(x, z), near = (d, hs) => hs.some((h) => d(x, lh + h, z) > -0.9);
    if (near((a, b, c) => buildingsD(buildings, a, b, c), [0.3, 1.5, 3])) return { k, why: 'Too close to a building' };
    if (abs(y - lh) > 1.2 || !chunkAt(x, z)) return { k, why: 'Needs open ground' };
    if (y < 1.6) return { k, why: 'Too close to the sea' };
    if (hypot(landH(x + 0.5, z) - landH(x - 0.5, z), landH(x, z + 0.5) - landH(x, z - 0.5)) > 0.75) return { k, why: 'Too steep' };
    const nodes = chunksNear(x, z).flatMap((c) => c.nodes), tree = planting.crowded(k, x, z, nodes);
    if (tree) return { k, why: `Too close to the ${tree.name}` };
    if (propD(x, y + 0.6, z) > -0.35 || nodes.some((n) => !n.dead && n.type !== 'tree' && hypot(n.x - x, n.y - y, n.z - z) < (n.r || 0.5) + 0.3)) return { k, why: 'Something is in the way' };
    return { k, x, y, z };
  }
  function soilTarget() {
    const s = plantSpot();
    return s && { id: `soil:${s.k}:${s.why || ''}`, type: 'soil', hp: 1, name: s.why || 'Open Ground', hint: s.why ? `No place for ${FRUITS[s.k].plural}` : `[E] Plant ${FRUITS[s.k].name}` };
  }
  function plantSeed() {
    const s = plantSpot();
    if (!s) return false;
    if (s.why) { player.setStatus(`🌱 ${s.why}`, 1.6); hudUI.sync(); return true; }
    const f = FRUITS[s.k];
    if (!player.consumeIngredients({ [f.id]: 1 })) return true;
    planting.plant(s.k, s.x, s.y, s.z);
    triggerVmSwing(ITEMS[f.id], true); playSfx('dig');
    player.showLoot(`🌱 Planted: ${f.name}. It bears fruit in three days`, 2.4);
    hudUI.sync(); scheduleSave();
    return true;
  }
  function removeNodeFromChunk(ch, nd) {
    if (nd.type === 'fauna' && nd.hp <= 0) layDown(ch, nd); // not one that was tamed
    nd.dead = true;
    if (nd.type === 'dynMob') return;
    if (nd.type === 'tree') dropClimbers(ch, nd.id);
    if (!planting.forget(nd.id) && !nd.taken && nd.type !== 'coconut' && nd.type !== 'herb' && !(HUNTERS[nd.kind] || REEFLIFE[nd.kind])?.back) markHarvested(nd.id); // these have grown back by the time you return
    burning.forget(nd.id); orchard.forget(nd.id);
    if (nd.type === 'fauna') {
      const sea = (HUNTERS[nd.kind] || REEFLIFE[nd.kind]) && hunterList(ch, nd); if (sea) sea.data[nd.instIdx * 8 + 6] = 0;
      const gpuBuf =
        sea ? sea.buf :
        nd.kind === 'rabbit' ? ch.rabbits?.buf :
        nd.kind === 'lizard' ? ch.lizards?.buf :
        nd.kind === 'turkey' ? ch.turkeys?.buf :
        nd.kind === 'shoreCrab' ? ch.shoreCrabs?.buf :
        nd.kind === 'coconutCrab' ? ch.coconutCrabs?.buf :
        nd.kind === 'wolf' ? ch.wolves?.buf :
        nd.kind === 'leopard' ? ch.leopards?.buf :
        ch.deer?.[nd.variant]?.buf;
      if (gpuBuf) Q.writeBuffer(gpuBuf, nd.instIdx * 32, ZERO_ANIM);
      return;
    }
    if (ch.propCol) {
      for (const [cell, off] of nd.sphRefs) ch.propCol.sph[cell][off + 3] = 0;
      for (const [cell, off] of nd.capRefs) ch.propCol.cap[cell][off + 6] = 0;
    }
    const tree = nd.type === 'tree' && nd.hp <= 0 && TREE_LIST[nd.bufKind]?.(ch, nd.variant);
    if (tree?.buf && hypot(nd.x - F[CX], nd.z - F[CZ]) < FALL_FAR) {
      const o = (nd.finalIdx ?? nd.instIdx) * 12, inst = tree.data.slice(o, o + 12); if (nd.bufKind === 'fruitTrees') inst[10] = 0; // its fruit is in the bag
      felling.fell(ch, nd, inst, F[CX], F[CZ]); playSfx('creak', 1.5, [nd.x, nd.y + 1, nd.z]); return;
    }
    let gpuBuf = null;
    if (nd.bufKind === 'palms') gpuBuf = ch.palms.buf;
    else if (nd.bufKind === 'fanPalms') gpuBuf = ch.fanPalms.buf;
    else if (nd.bufKind === 'ferns') gpuBuf = ch.ferns.buf;
    else if (nd.bufKind === 'elephantEars') gpuBuf = ch.elephantEars.buf;
    else if (nd.bufKind === 'fronds') gpuBuf = ch.fronds[nd.variant].buf;
    else if (nd.bufKind === 'branches') gpuBuf = ch.branches[nd.variant].buf;
    else if (nd.bufKind === 'herbs') gpuBuf = ch.herbs[nd.variant].buf;
    else if (nd.bufKind === 'fruitTrees') gpuBuf = ch.fruitTrees[nd.variant].buf;
    else if (nd.bufKind === 'pines') gpuBuf = ch.pines[nd.variant]?.buf;
    else if (nd.bufKind === 'oaks') gpuBuf = ch.oaks[nd.variant]?.buf;
    else if (nd.bufKind === 'crystals') gpuBuf = ch.crystals.buf;
    else if (nd.bufKind === 'spawners') gpuBuf = ch.spawners?.[nd.variant]?.buf;
    else if (nd.bufKind === 'solid') gpuBuf = ch.ibS;
    if (gpuBuf) { Q.writeBuffer(gpuBuf, (nd.finalIdx ?? nd.instIdx) * 48, ZERO_INST); patchShadow(nd.id, nd.x, nd.y, nd.z, max(nd.h || 0, 2 * (nd.r || 1)) + 1, true); }
  }

  // ---- wild animals just killed (bodies.js): each drawn with numbers of its own, in which time stands still and the view is turned instead of the body
  const carcasses = [], carcassBuf = device.createBuffer({ size: MAX_CARCASSES * 32, usage: BU.VERTEX | BU.COPY_DST }), carcassU = new Float32Array(UB.length);
  const carcassSlot = Array.from({ length: MAX_CARCASSES }, () => { const u = device.createBuffer({ size: UB.byteLength, usage: BU.UNIFORM | BU.COPY_DST }); return { u, bg: [0, 1].map((k) => mkBG0(u, tShadow[k], tRain)) }; });
  const herdOf = (ch, f) => (HUNTERS[f.kind] || REEFLIFE[f.kind] ? hunterList(ch, f) : f.kind === 'deer' ? ch.deer[f.variant] : ch[{ rabbit: 'rabbits', lizard: 'lizards', turkey: 'turkeys', shoreCrab: 'shoreCrabs', coconutCrab: 'coconutCrabs', wolf: 'wolves', leopard: 'leopards' }[f.kind]]);
  const CARCASS_M = (c) => ({ rabbit: RABBIT, lizard: LIZARD_M, turkey: TURKEY_M[0], deer: DEER[c.variant], wolf: WOLF, leopard: LEOPARD, shoreCrab: CRAWL[0][0], coconutCrab: CRAWL[2][0], reefShark: SHARK, greatWhite: WHITE_M[0], barracuda: BARRA[0], chevron: BARRA[1], moray: DEN_M[0][0], octopus: DEN_M[1][0], cuttlefish: DEN_M[2][0] })[c.kind];
  function layDown(ch, f) {
    const list = herdOf(ch, f), C = CARCASS[f.kind]; if (!list?.buf || !C || unseen(f)) return;
    const [x, y, z] = faunaPos(f, F[TIME]); if (hypot(x - F[CX], z - F[CZ]) > 90) return;
    const yaw = f.ai?.yaw ?? loopYaw(f, x, z), used = new Set(carcasses.map((c) => c.slot));
    if (carcasses.length >= MAX_CARCASSES) used.delete(carcasses.shift().slot);
    const c = layCarcass(f, [x, C.sea ? y : landH(x, z), z], yaw, C.sea ? seabedUnder(x, y, z) ?? -1e9 : -1e9, C.sea ? null : (x, z) => { const h = landH(x, z); if (groundD(x, h + 0.05, z) <= 0) return h; let y = h; while (y < h + 2 && groundD(x, y, z) > 0) y += 0.1; return y; }); // rough rock stands a little above the lie of the land; not rockD, in which the animal is still solid itself
    c.slot = carcassSlot.findIndex((_, i) => !used.has(i)); c.time = F[TIME]; carcasses.push(c);
    c.row = list.data.slice(f.instIdx * 8, f.instIdx * 8 + 8);
  }
  function frameCarcasses(dt) {
    for (let i = carcasses.length - 1; i >= 0; i--) {
      const c = carcasses[i], at = carcassAt(c); c.t += dt; if (!at) { carcasses.splice(i, 1); continue; }
      const { m, q } = carcassMatrix(c, at), U = carcassU; U.set(UB); matMul(UB, m, U);
      U[35] = c.time; U.set(qRot([-q[0], -q[1], -q[2], q[3]], UB[48], UB[49], UB[50]), 48); // the sun, as the turned body sees it
      Q.writeBuffer(carcassSlot[c.slot].u, 0, U); if (!c.still) { c.still = c.t > 0.4; Q.writeBuffer(carcassBuf, c.slot * 32, comeDown(c, c.row, PRED_INST)); }
    }
  }
  function drawCarcasses(r) {
    for (const c of carcasses) { const M = CARCASS_M(c), s = carcassSlot[c.slot]; r.setPipeline(DRAWN_BY[c.kind].gpu); r.setBindGroup(0, s.bg[shAct]); r.setVertexBuffer(1, carcassBuf); r.drawIndexed(M.ib.length, 1, M.i0, M.v0, c.slot); }
    if (carcasses.length) r.setBindGroup(0, bg0[shAct]);
  }

  function landFish(f) { // out of the school and into the bag
    f.list.data[f.at + 6] = 0;
    Q.writeBuffer(f.list.buf, f.at * 4, ZERO8);
    const it = ITEMS[f.item], got = f.meat - player.addItem(f.item, f.meat);
    player.gainSkillXp('combat', 6);
    playSfx('splash');
    player.showLoot(got ? `${f.name}: +${got} ${it.icon} ${it.name}` : 'Inventory full!');
    scheduleSave();
  }
  function pickShell(s) { // more will have washed up by the time you return
    if (player.addItem(s.item, 1)) { player.showLoot('Inventory full!'); return; }
    s.list.data[s.at + 3] = 0; Q.writeBuffer(s.list.buf, s.at * 4, ZERO_INST);
    player.state.actionCooldown = 0.16; player.state.hitPulse = 1; playSfx('pick');
    player.showLoot(`+1 ${ITEMS[s.item].icon} ${ITEMS[s.item].name}`);
    aimTarget = null; hudUI.setTarget(null); hudUI.sync(); scheduleSave();
  }
  function catchFish(node, def) {
    if (!player.consumeSwing(def.staCost ?? 7, def.atkSpeed ?? 0.30)) { hudUI.sync(); return; }
    triggerVmSwing(def, true);
    if (def.id === 'hands' && node.pinches && Math.random() > 0.6) { player.takeDamage(2, (n) => `The ${node.name} pinched you! (-${n} HP)`, 'blunt'); playSfx('bite'); }
    else if (def.id === 'hands' && !node.pinches && Math.random() > 0.3) player.setStatus('🐟 It slipped through your fingers. A spear would be surer', 1.6);
    else { landFish(node.fish); aimTarget = null; hudUI.setTarget(null); }
    hudUI.sync();
  }

  function updateBuildPreview() {
    const isBuild = player.getSelectedDef()?.kind === 'build' && !menu && !invOpen && !machOpen && !devOpen;
    if (!isBuild) {
      buildPreview = null;
      buildLocked = false;
      beltStart = null;
      ghostCount = 0;
      cableGhostCount = 0;
      hudUI.syncBuild(false, buildPieceIdx, false, buildMode, false, 0, null);
      return;
    }
    const piece = BUILD_PIECES[buildPieceIdx];
    const ox = F[CX], oy = F[CY], oz = F[CZ];
    const dx = F[FX], dy = F[FY], dz = F[FZ];

    // Rubberband click-to-click Conveyor Belt placement with IN/OUT port snapping
    if (piece.id === 'conveyor') {
      cableGhostCount = 0;
      const maxR = beltStart ? 18.0 : 12.0;
      let hitT = -1;
      for (let t = 1.6; t <= maxR; t += 0.25) {
        if (rockD(ox + dx * t, oy + dy * t, oz + dz * t) > 0) {
          let lo = t - 0.25, hi = t;
          for (let k = 0; k < 4; k++) {
            const m = (lo + hi) * 0.5;
            if (rockD(ox + dx * m, oy + dy * m, oz + dz * m) > 0) hi = m; else lo = m;
          }
          hitT = hi;
          break;
        }
      }
      if (hitT < 0) hitT = beltStart ? 10.0 : 7.0;
      let hx = ox + dx * hitT, hy = oy + dy * hitT, hz = oz + dz * hitT;
      if (!beltStart) {
        const port = findNearestPort(buildings, hx, hy, hz, 'out', null, 2.3);
        let sx = hx, sy = hy, sz = hz, sdx = null, sdz = null, rot = buildRot;
        if (port) {
          sx = port.x; sy = port.y; sz = port.z;
          sdx = port.dx; sdz = port.dz;
          rot = atan2(-port.dx, -port.dz);
        } else {
          const gy = ground(hx, hy + 4, hz, 18);
          if (gy > -1e8 && gy < 1e8) sy = gy + 0.30;
        }
        const ok = player.hasIngredients(piece.cost);
        const q = qAxis(0, 1, 0, rot);
        ghostData.set([sx, sy - 0.16, sz, 1, q[0], q[1], q[2], q[3], 19, 0.5, ok ? 1 : 0, 0], 0);
        Q.writeBuffer(ghostBuf, 0, ghostData.subarray(0, 12));
        ghostCount = 1;
        ghostIsBeltSeg = true;
        buildPreview = { x: sx, y: sy, z: sz, dx: sdx, dz: sdz, rot, snapped: !!port, ok, piece, startPort: port };
        hudUI.syncBuild(true, buildPieceIdx, !!port, buildMode, false, 0, { phase: 'start', snapLabel: port ? port.label : null, cost: piece.cost, ok });
      } else {
        const port = findNearestPort(buildings, hx, hy, hz, 'in', beltStart.buildingId, 2.3);
        let ex = hx, ey = hy, ez = hz;
        if (port) {
          ex = port.x; ey = port.y; ez = port.z;
        } else {
          const gy = ground(hx, hy + 4, hz, 18);
          if (gy > -1e8 && gy < 1e8) ey = gy + 0.30;
        }
        const sp = buildBeltSpline(
          [beltStart.x, beltStart.y, beltStart.z],
          beltStart.dx != null ? [beltStart.dx, 0, beltStart.dz] : null,
          [ex, ey, ez],
          port ? [port.dx, 0, port.dz] : null,
        );
        if (sp) {
          const ok = player.hasIngredients(sp.cost);
          const n = min(sp.segs.length, MAX_GHOST);
          for (let i = 0; i < n; i++) {
            const s = sp.segs[i];
            const o = i * 12;
            ghostData[o] = s.x; ghostData[o + 1] = s.y; ghostData[o + 2] = s.z; ghostData[o + 3] = 1;
            ghostData[o + 4] = s.q[0]; ghostData[o + 5] = s.q[1]; ghostData[o + 6] = s.q[2]; ghostData[o + 7] = s.q[3];
            ghostData[o + 8] = 19; ghostData[o + 9] = 0.5; ghostData[o + 10] = ok ? 1 : 0; ghostData[o + 11] = 0;
          }
          Q.writeBuffer(ghostBuf, 0, ghostData.subarray(0, n * 12));
          ghostCount = n;
          ghostIsBeltSeg = true;
          buildPreview = { x: ex, y: ey, z: ez, rot: 0, snapped: !!port, ok, piece, spline: sp, endPort: port };
          hudUI.syncBuild(true, buildPieceIdx, !!port, buildMode, false, 0, { phase: 'drag', snapLabel: port ? port.label : 'Ground', cost: sp.cost, segs: sp.segs.length, ok });
        } else {
          ghostCount = 0;
          buildPreview = { x: ex, y: ey, z: ez, rot: 0, snapped: false, ok: false, piece, spline: null, endPort: port };
          hudUI.syncBuild(true, buildPieceIdx, false, buildMode, false, 0, { phase: 'drag', snapLabel: 'Move further (1–36 m)', cost: piece.cost, segs: 0, ok: false });
        }
      }
      return;
    }

    beltStart = null;
    const isMat = isMaterialPiece(piece.id);
    const matObj = isMat ? activeBuildMat() : null;
    const reqCost = isMat ? costForMaterial(piece, matObj.id) : costNow(piece, player);
    let ok = player.hasIngredients(reqCost);
    if (buildLocked && buildPreview) {
      buildPreview.piece = piece;
      buildPreview.cost = reqCost;
      buildPreview.matObj = matObj;
      buildPreview.ok = ok;
      buildPreview.rot = buildRot;
    } else {
      let hitT = -1;
      const maxBuildR = dev.creative ? 24.0 : 12.0;
      for (let t = 1.8; t <= maxBuildR; t += 0.25) {
        if (rockD(ox + dx * t, oy + dy * t, oz + dz * t) > 0) {
          let lo = t - 0.25, hi = t;
          for (let k = 0; k < 4; k++) {
            const m = (lo + hi) * 0.5;
            if (rockD(ox + dx * m, oy + dy * m, oz + dz * m) > 0) hi = m; else lo = m;
          }
          hitT = hi;
          break;
        }
      }
      if (hitT < 0) hitT = 7.0;
      const flat = hypot(dx, dz) || 1e-3, off = BOATS[piece.id]?.len > 5 ? max(hitT * flat, BOATS[piece.id].len + 1.5) / flat : hitT; // a great boat clear of where you stand
      const hx = ox + dx * off, hz = oz + dz * off;
      const hy = oy + dy * hitT;
      const pl = snapPlacement(piece.id, hx, hy, hz, buildRot, buildings, buildMode);
      if (BOATS[piece.id]) {
        const wy = boatLevel(pl.x, pl.z, F[TIME]);
        const gy = ground(pl.x, hy + 4, pl.z, 18);
        const { draft, ride } = BOATS[piece.id];
        pl.y = gy + draft > wy + ride && gy < 1e8 ? gy + draft : wy + ride;
        if (!BOATS[piece.id].fresh && isWet(pl.x, pl.z)) ok = false; // too big for a lake
      } else if (!pl.snapped && buildMode !== 'grid') {
        const gy = ground(pl.x, hy + 4, pl.z, 18);
        if (gy > -1e8 && gy < 1e8) pl.y = piece.id === 'foundation' ? gy + 0.55 : gy;
      }
      pl.y += buildYOff;
      buildPreview = { ...pl, ok, piece, cost: reqCost, matObj };
    }
    const q = qAxis(0, 1, 0, buildPreview.rot);
    ghostData.set([buildPreview.x, buildPreview.y, buildPreview.z, 1, q[0], q[1], q[2], q[3], matObj ? matObj.mat : piece.mat, matObj ? matObj.seed : 0.5, ok ? 1 : 0, 0], 0);
    Q.writeBuffer(ghostBuf, 0, ghostData.subarray(0, 12));
    ghostCount = 1;
    ghostIsBeltSeg = false;
    cableGhostCount = 0;
    if (isPowerNode(piece.id)) {
      const targets = previewPowerTargets(buildings, piece.id, buildPreview.x, buildPreview.y, buildPreview.z);
      const p0 = mastOf({ ...buildPreview, type: piece.id });
      let n = 0;
      for (let ti = 0; ti < targets.length && n < MAX_CABLE_GHOST; ti++) {
        const t = targets[ti];
        const segs = catenarySegments(p0, mastOf(t));
        for (let si = 0; si < segs.length && n < MAX_CABLE_GHOST; si++) {
          const s = segs[si];
          const o = n * 12;
          cableGhostData[o] = s.x; cableGhostData[o + 1] = s.y; cableGhostData[o + 2] = s.z; cableGhostData[o + 3] = 1;
          cableGhostData[o + 4] = s.q[0]; cableGhostData[o + 5] = s.q[1]; cableGhostData[o + 6] = s.q[2]; cableGhostData[o + 7] = s.q[3];
          cableGhostData[o + 8] = 20; cableGhostData[o + 9] = 0.5; cableGhostData[o + 10] = 1; cableGhostData[o + 11] = 0;
          n++;
        }
      }
      if (n > 0) Q.writeBuffer(cableGhostBuf, 0, cableGhostData.subarray(0, n * 12));
      cableGhostCount = n;
    }
    hudUI.syncBuild(true, buildPieceIdx, buildPreview.snapped, buildMode, buildLocked, buildYOff, null, matObj ? matObj.id : undefined);
  }

  function nudgeBuild(forwardStep, rightStep, upStep = 0) {
    if (!buildLocked || !buildPreview) return;
    const step = buildMode === 'free' ? 0.25 : 1.5;
    // Camera horizontal forward snapped to nearest cardinal axis (in snap/grid) or exact camera dir (in free)
    let fx = sin(F[YAW]), fz = -cos(F[YAW]);
    if (buildMode !== 'free') {
      if (abs(fx) >= abs(fz)) { fx = fx >= 0 ? 1 : -1; fz = 0; }
      else { fz = fz >= 0 ? 1 : -1; fx = 0; }
    }
    const rx = -fz, rz = fx;
    buildPreview.x += (fx * forwardStep + rx * rightStep) * step;
    buildPreview.z += (fz * forwardStep + rz * rightStep) * step;
    buildPreview.y += upStep * 0.25;
  }

  function dismantleAimedBuilding() {
    const removed = aimedPiece(), held = player.getSelectedDef()?.kind === 'build';
    if (!removed) { if (held) player.setStatus('Nothing of yours to take down there. Look at a piece you built, within 10 m', 2); return; }
    if (!held) { player.setStatus(`Hold your ${ITEMS.hammer.name} to take down the ${PIECE_MAP[removed.type]?.name || 'piece'}`, 2); return; }
    buildings.splice(buildings.indexOf(removed), 1);
    if (machOpen && machOpen.id === removed.id) toggleMach(null);
    const def = PIECE_MAP[removed.type];
    if (def) {
      const left = refundPart(removed) * soundness(removed), refund = Object.fromEntries(Object.entries(removed.cost || def.cost).map(([k, n]) => [k, left < 1 ? floor(n * left) : n]));
      const parts = [];
      for (const [id, qty] of Object.entries(refund)) {
        if (qty <= 0) continue;
        player.addItem(id, qty);
        if (ITEMS[id]) parts.push(`+${qty} ${ITEMS[id].icon}`);
      }
      player.showLoot(`Dismantled ${def.name} (${parts.join(' ')})`);
    }
    rebuildBuildingBuffers();
    playSfx('collapse', 0.8);
    scheduleSave();
    hudUI.sync();
  }

  function board(b) {
    sailingRaft = b;
    raftSpeed = 0; raftDrift = 0;
    playSfx('splash');
    swamp = 0;
    if (BOATS[sailingRaft.type].paddled) player.setStatus('Got into the canoe · W/S Paddle · A/D Steer · E Get Out · R Pick Up', 2.2);
    else player.setStatus(`Boarded ${PIECE_MAP[sailingRaft.type].name} · Space Sail · W/S Row · A/D Steer · E Disembark`, 2.2);
  }
  // passage from a harbour to another one, or home. The boat moored at the pier comes along
  function mooredAt(p) {
    const [x, z] = fromPlace(p, 0, -28);
    return buildings.filter((b) => BOATS[b.type] && b.type !== 'canoe').map((b) => [hypot(b.x - x, b.z - z), b]).filter(([d]) => d < 40).sort((a, b) => a[0] - b[0])[0]?.[1];
  }
  function voyage(id) {
    const from = machOpenLast && placeById(machOpenLast), to = id === 'home' ? null : placeById(id); if (!from || (id !== 'home' && !to)) return;
    const boat = mooredAt(from), [tx, ty, tz] = to ? ashore(to) : [SPAWN_XZ[0], max(landH(...SPAWN_XZ), 0), SPAWN_XZ[1]], secs = hypot(tx - from.x, tz - from.z) / PASSAGE;
    for (let left = secs; left > 0; left--) weather.step(min(left, 1), tx, tz);
    growTrees(secs); clouds.redraw(); dayTime = (dayTime + secs / DAY_LEN) % 1;
    for (const k of ['fed', 'wet']) player.state[k] = max(min(player.state[k], 90), player.state[k] - secs * 0.4); // there is a little to eat aboard
    if (boat) {
      const c = BOATS[boat.type]; let at = to && berth(to, c.len, c.wid);
      for (let k = 0; !at && k < 4000; k++) { const a = k * 2.39996, r = 20 + k * 0.09, x = tx + cos(a) * r, z = tz + sin(a) * r; if ([[0, 0], [9, 0], [-9, 0], [0, 9], [0, -9]].every(([u, v]) => landH(x + u, z + v) < -2.2)) at = [x, z, 0]; }
      if (at) { [boat.x, boat.z, boat.rot] = at; boat.y = swellY(boat.x, boat.z, F[TIME]) + c.ride; boat.sail = 0; boat.lift = 0; rebuildBuildingBuffers(); }
    }
    F[CX] = tx; F[CY] = ty + EYE + 0.05; F[CZ] = tz; F[VX] = F[VY] = F[VZ] = 0; F[WALK] = 1; F[GND] = ty; if (to) F[YAW] = -to.rot;
    placesAt = [1e9, 0]; revealFogAt(tx, tz); playSfx('splash');
    player.showLoot(`⚓ ${to ? to.name : 'The Starting Islands'}, after ${max(1, round(secs / DAY_LEN * 24))} h at sea${boat ? ` with your ${PIECE_MAP[boat.type].name}` : ''}`, 3.4);
    scheduleSave(); hudUI.sync();
  }
  // the canoe is carried in the pack: set down on the water you look at, and picked up again
  function launchCanoe() {
    if (sailingRaft || player.state.actionCooldown > 0) return;
    player.state.actionCooldown = 0.4;
    const flat = hypot(F[FX], F[FZ]) || 1, dx = F[FX] / flat, dz = F[FZ] / flat;
    for (let t = 1.8; t < 6; t += 0.2) { // broadside on, clear of where you stand; along a stream
      const x = F[CX] + dx * t, z = F[CZ] + dz * t, lv = boatLevel(x, z, F[TIME]);
      if (F[CY] + F[FY] / flat * t > lv + 0.1) continue;
      const run = current(x, z);
      const b = { id: makeBuildingId(), type: 'canoe', x, y: lv + BOATS.canoe.ride, z, rot: run ? atan2(-run.vx, -run.vz) : -F[YAW] + PI / 2, matTier: null, hp: 100, maxHp: 100, cost: { canoe: 1 } };
      if (landH(x, z) > boatLevel(x, z) - BOATS.canoe.draft - 0.05 || !boatClear(b, x, z)) continue;
      if (!player.consumeIngredients({ canoe: 1 })) return;
      buildings.push(b); rebuildBuildingBuffers(); playSfx('splash');
      player.setStatus('🛶 [E] Get In · [R] Pick Up', 2); scheduleSave();
      return;
    }
    player.setStatus('🛶 Look at open water close by to set it down', 1.8);
  }
  function takeCanoe(b) {
    const i = buildings.indexOf(b); if (i < 0) return;
    buildings.splice(i, 1);
    if (sailingRaft === b) { sailingRaft = null; raftSpeed = 0; }
    aimTarget = null;
    player.addItem('canoe', 1); player.showLoot('🛶 Canoe picked up', 1.6);
    rebuildBuildingBuffers(); playSfx('splash'); scheduleSave(); hudUI.sync();
  }

  // a stone or a log in the hand is no tool: it does what the bare hand would
  // ---- looking through a glass (sight.js)
  let glassUp = null, glassOf = null, glassT = 0, glassSaid = '', zoomed = 1, glassHp = 0; const glassEl = $('glass'), glassTag = $('glass-tag');
  function setGlass(id) { if (glassUp === id) return; glassUp = id; glassOf = null; glassT = 0; glassHp = player.state.health; if (!id) glassTag.textContent = glassSaid = ''; playSfx('glint', 0.4); }
  function chartSeen() {
    const p = glassOf?.thing.place; if (!p) { player.setStatus('Nothing here to mark', 1.2); return; }
    if (!player.chartPlace(p)) { player.setStatus(`${p.name} is on your map already`, 1.4); return; }
    revealFogAt(p.x, p.z, 160); mapHud?.markDirty?.(); scheduleSave(); playSfx('build', 0.7); glassT = 0; player.showLoot(`🗺️ ${p.name} marked on your map${p.type === 'harbor' ? '. Go there to be able to sail to it' : ''}`, 3);
  }
  // the living things within `far` m, as sight.js wants them; of: the creature itself
  function living(far) {
    const list = [];
    for (const m of dynMobs) if (!m.dead && !m.hidden && !(m.sunk > 0.5)) list.push({ x: m.x, y: m.y, z: m.z, r: m.r, h: m.h, far, name: m.name, near: 2, of: m, foe: true });
    for (const c of chunks.values()) for (const f of c.fauna || []) if (!f.dead && !unseen(f) && hypot(f.ax - F[CX], f.az - F[CZ]) < far + 40) { const p = faunaPos(f, F[TIME]); list.push({ x: p[0], y: p[1] - 0.5, z: p[2], r: 0.6, h: 1.2, far, name: f.name, near: 2, of: f, foe: !!HUNTERS[f.kind] }); }
    return list;
  }
  const plain = (eye, t, d) => landClear(landH, eye, t.x, t.y + (t.h || 1) * 0.85, t.z, t.near || (t.r + 4)) && (d > 300 || !between(buildings, eye.x, eye.y, eye.z, t.x, t.y + 0.8, t.z));
  // ---- the Enhancement Goggles. gog: which of their steps they are at, -1 off; gogLeft: seconds left in the cell
  let gog = -1, gogLeft = 0, gogT = 0, gogSaid = '', gogSeen = [], gogSize = [1, 1]; const gogEl = $('goggles'), gogTag = $('goggles-tag'), gogBoxes = [], gogWorn = () => player.state.augments.head === GOGGLES.id;
  function stepGoggles() {
    if (!gogWorn()) return; const to = nextStep(gog);
    if (gog < 0 && gogLeft <= 0 && !freshCell()) { player.setStatus(`The goggles need a ${ITEMS[GOGGLES.cell].name}`, 2); return; }
    gog = to; gogT = 0; playSfx('glint', 0.4);
  }
  function freshCell() { if (!player.consumeIngredients({ [GOGGLES.cell]: 1 })) return false; gogLeft = GOGGLES.lasts; hudUI.sync(); return true; }
  function frameGoggles(dt) {
    if (gog >= 0) {
      if (!gogWorn() || dead) gog = -1;
      else if ((gogLeft -= dt) <= 0 && !freshCell()) { gog = -1; gogLeft = 0; player.setStatus('The goggles go dark: no more cells', 2.4); }
    }
    const on = gog >= 0, to = on ? nightGain(UB[63], isBelow(hereCity, F[CX], F[CY], F[CZ])) : 1; gogGain += (to - gogGain) * (1 - exp(-dt * 9)); if (abs(gogGain - to) < 0.01) gogGain = to;
    gogEl.hidden = !on || !!glassUp || !!away; if (gogEl.hidden) { gogSeen = []; return; }
    if ((gogT -= dt) <= 0) { // whom they see is worked out now and then, and where those are for every picture
      gogT = 0.2; gogSize = [gogEl.clientWidth, gogEl.clientHeight]; const eye = { x: F[CX], y: F[CY], z: F[CZ] }, far = GOGGLES.far * clearness(weather.here, 1), away = (t) => hypot(t.x - eye.x, t.z - eye.z);
      const ahead = living(far).map((t) => [away(t), t]).filter(([d, t]) => d < far && (t.x - eye.x) * F[FX] + (t.y + t.h / 2 - eye.y) * F[FY] + (t.z - eye.z) * F[FZ] > 0).sort((a, b) => b[1].foe - a[1].foe || a[0] - b[0]); gogSeen = []; // those that bite come first
      for (const [d, t] of ahead) { if (gogSeen.length >= GOGGLES.most) break; if (plain(eye, t, d)) gogSeen.push(t); }
      const n = player.countItem(GOGGLES.cell), said = `${GOGGLES.steps[gog]}×  ·  🔋 ${ceil(gogLeft)} s  ·  ${n} ${n === 1 ? 'cell' : 'cells'} left`; if (said !== gogSaid) gogTag.textContent = gogSaid = said;
    }
    const v = { x: F[CX], y: F[CY], z: F[CZ], f: [F[FX], F[FY], F[FZ]], r: [F[RX], 0, F[RZ]], u: [F[UX], F[UY], F[UZ]], tx: viewT * W / H, ty: viewT };
    let mid = null, midD = gogSize[1] * 0.16; // the harmless are named only when looked at
    for (let i = 0; i < max(gogSeen.length, gogBoxes.length); i++) {
      const t = gogSeen[i]; let b = gogBoxes[i]; if (!b) { const el = document.createElement('div'); el.className = 'gog'; el.innerHTML = '<p></p><i><b></b></i>'; gogEl.append(el); b = gogBoxes[i] = { el, p: el.firstChild, bar: el.querySelector('b'), said: '', hp: -1 }; }
      let q = null; if (t && !t.of.dead && t.of.hp > 0) { const m = t.of; let x = m.x, y = m.y, z = m.z; if (!dynMobs.includes(m)) { const p = faunaPos(m, F[TIME]); x = p[0]; y = p[1] - 0.5; z = p[2]; } q = frameOf(v, x, y, z, t.r, t.h, ...gogSize); }
      if (b.el.hidden !== !q) b.el.hidden = !q; if (!q) continue;
      const off = hypot(q.x - gogSize[0] / 2, q.y - gogSize[1] / 2); if (!t.foe && off < midD) { midD = off; mid = b; } b.foe = t.foe;
      b.el.style.transform = `translate(${(q.x - q.w / 2).toFixed(1)}px,${(q.y - q.h / 2).toFixed(1)}px)`; b.el.style.width = `${round(q.w)}px`; b.el.style.height = `${round(q.h)}px`;
      const weak = profileOf(t.of.kind)?.weak.slice(0, 2).map((k) => `${DMG_TYPE_META[k].icon} ${DMG_TYPE_META[k].label}`).join('  '), said = weak ? `${t.name}\nWeak: ${weak}` : t.name; if (said !== b.said) b.p.textContent = b.said = said;
      const hp = clamp(t.of.hp / t.of.maxHp, 0, 1); if (hp !== b.hp) b.bar.style.transform = `scaleX(${b.hp = hp})`; b.el.classList.toggle('foe', t.foe);
    }
    for (const b of gogBoxes) if (!b.el.hidden && b.p.hidden !== !(b.foe || b === mid)) b.p.hidden = !b.p.hidden;
  }
  function frameGlass(dt) {
    if (glassUp && (player.getSelectedDef()?.id !== glassUp || menu || invOpen || machOpen || dead || drivingTank || player.state.health < glassHp - 0.5 || (ks && (kf || kb || kl || kr)))) setGlass(null); // a blow, or a run, and it is down
    if (glassUp) glassHp = player.state.health;
    const G = GLASSES[glassUp], want = G ? G.zoom : GOGGLES.steps[gog] || 1; zoomed *= (want / zoomed) ** (1 - exp(-dt * 14)); if (abs(zoomed - want) < 0.01) zoomed = want; viewT = TANH / zoomed;
    glassEl.hidden = !G || zoomed < 1 + (want - 1) * 0.5; if (!G || (glassT -= dt) > 0) return; glassT = 0.15;
    const eye = { x: F[CX], y: F[CY], z: F[CZ], yaw: F[YAW], pitch: F[PIT] }, k = clearness(weather.here, UB[63]), list = [];
    for (const p of seenPlaces) list.push({ x: p.x, y: p.y, z: p.z, r: p.type === 'landmark' ? 16 : 10, h: p.type === 'landmark' ? 90 : 12, far: G.places * k, name: p.name, place: p });
    for (const c of citiesNear(F[CX], F[CZ], G.places * k)) list.push({ x: c.x, y: c.y, z: c.z, r: CITY_HALF, h: 50, far: G.places * k, name: c.name });
    for (const o of outpostsNear(F[CX], F[CZ], min(1500, G.places * k))) list.push({ x: o.x, y: o.y, z: o.z, r: 14, h: 50, far: G.places * k, name: o.name });
    list.push(...living(G.beasts * k));
    glassOf = lookedAt(list, eye, 0.24 / G.zoom, /* half way out to the rim */ (t, d) => plain(eye, t, d));
    const p = glassOf?.thing.place, on = p && (player.state.places.includes(p.id) || player.state.charted.includes(p.id));
    const said = glassOf ? `${glassOf.thing.name} · ${glassOf.d < 1000 ? `${round(glassOf.d)} m` : `${(glassOf.d / 1000).toFixed(1)} km`}${p ? (on ? ' · on your map' : mob ? '' : ' · E: mark it') : ''}` : k < 0.5 ? (weather.here.fog > 0.4 ? 'Too thick to see far' : weather.here.rain > 0.3 ? 'The rain hides what is far' : '') : '';
    if (said !== glassSaid) glassTag.textContent = glassSaid = said;
  }
  const inHand = (def) => (def && !def.wclass && !['food', 'oil', 'coat', 'boat', 'build'].includes(def.kind) ? ITEMS.hands : def);
  // One shot from a turret, a drone or an imp at x, y, z: at an enemy that is attacking or raiding, else at a predator on the hunt, within `far` m and with
  // nothing solid between. It starts `clear` m out, past whatever fires it; b: the rest of the bolt. Returns whether there was anything to fire at
  function fireAt(x, y, z, far, clear, speed, b) {
    const shot = (tx, ty, tz) => {
      const d = hypot(tx - x, ty - y, tz - z) || 1; if (d > far) return false;
      const ux = (tx - x) / d, uy = (ty - y) / d, uz = (tz - z) / d, q = min(clear, d);
      for (let k = clear; k < d - 0.5; k += 0.4) if (rockD(x + ux * k, y + uy * k, z + uz * k) > 0) return false;
      bolts.push({ x: x + ux * q, y: y + uy * q, z: z + uz * q, vx: ux * speed, vy: uy * speed, vz: uz * speed, ...b });
      return true;
    };
    for (const m of dynMobs) if (!m.dead && (m.aggro || m.raid) && shot(m.x, m.y + m.h * 0.5, m.z)) return true;
    for (const [, f] of nearPreds) if (fairGame(f)) { const p = faunaPos(f, F[TIME]); if (shot(p[0], p[1], p[2])) return true; }
    return false;
  }
  const hurting = new Map(); // wild animals with something the matter with them (status.js), and the chunk each is in
  // what to load: the most damaging to the creature in the sights, if there is one
  const LIVING = { fauna: 1, dynMob: 1, spawner: 1 };
  const ammoFor = (def, type) => {
    const nd = aimTarget?.node, kind = nd && LIVING[nd.type] ? nd.kind : '';
    return player.findBestAmmo(type, (a) => ((def.huntDmg || 50) + ammoAdds(def, a)) * dmgMult(kind, a.dmgType || def.dmgType || 'pierce'));
  };
  function primaryAction() {
    if (away) return;
    if (drivingTank) {
      if (player.state.actionCooldown > 0) return;
      player.state.actionCooldown = 0.55;
      player.state.hitPulse = 1.0;
      const tEff = (player.state.resonance.techEff || 1) * (player.state.augBonuses.toolMult || 1);
      bolts.push({
        x: F[CX] + F[FX] * 2.2, y: F[CY] + F[FY] * 2.2 - 0.1, z: F[CZ] + F[FZ] * 2.2,
        vx: F[FX] * 55, vy: F[FY] * 55, vz: F[FZ] * 55,
        life: 2.0, dmg: round(160 * tEff), dmgType: 'ballistic', mat: 18,
      });
      playSfx('cannon');
      hudUI.sync();
      return;
    }
    const def = inHand(player.getSelectedDef());
    if (def.wclass === 'glass') { if (player.state.actionCooldown <= 0) { player.state.actionCooldown = 0.25; setGlass(glassUp ? null : def.id); } return; }
    if (def.id === 'bucket') { useBucket(def); hudUI.sync(); return; }
    if (def.kind === 'boat') { launchCanoe(); hudUI.sync(); return; }
    if (def.kind === 'build') {
      if (!buildPreview) return;
      if (buildPreview.piece.id === 'conveyor') {
        if (!beltStart) {
          beltStart = {
            x: buildPreview.x,
            y: buildPreview.y,
            z: buildPreview.z,
            dx: buildPreview.dx ?? null,
            dz: buildPreview.dz ?? null,
            buildingId: buildPreview.startPort?.building?.id || null,
            label: buildPreview.startPort?.label || 'Ground',
          };
          playSfx('setmetal');
          player.setStatus(`Belt anchored at ${beltStart.label} — click where it should end`, 1.6);
          hudUI.sync();
          return;
        }
        if (!buildPreview.spline) {
          player.setStatus('Aim 1.5–36 m away to complete belt', 1.3);
          hudUI.sync();
          return;
        }
        if (!buildPreview.ok) {
          player.setStatus('Not enough materials', 1.2);
          hudUI.sync();
          return;
        }
        const sp = buildPreview.spline;
        if (!player.consumeIngredients(sp.cost)) return;
        const mid = sp.segs[floor(sp.segs.length / 2)];
        const newB = {
          id: makeBuildingId(),
          type: 'conveyor',
          x: mid.x,
          y: mid.y,
          z: mid.z,
          rot: mid.yaw,
          pts: sp.pts,
          segs: sp.segs,
          length: sp.length,
          fromId: beltStart.buildingId || null,
          toId: buildPreview.endPort?.building?.id || null,
          cost: sp.cost,
        };
        ensureMachineState(newB);
        buildings.push(newB);
        const dstLbl = buildPreview.endPort?.label || 'Ground';
        player.showLoot(`Connected ➡ Belt (${beltStart.label} → ${dstLbl})`);
        beltStart = null;
        rebuildBuildingBuffers();
        playSfx('setmetal');
        scheduleSave();
        hudUI.sync();
        return;
      }
      if (!buildPreview.ok) {
        player.setStatus(BOATS[buildPreview.piece.id] && player.hasIngredients(buildPreview.cost || buildPreview.piece.cost) ? 'Too big for fresh water. A raft or a canoe will float here' : 'Not enough materials', 1.6);
        hudUI.sync();
        return;
      }
      const reqCost = buildPreview.cost || buildPreview.piece.cost;
      if (!player.consumeIngredients(reqCost)) return;
      const matObj = buildPreview.matObj || null;
      const paidCost = { ...reqCost };
      let refundedMat = null;
      if (!player.state.creative && Math.random() < (player.state.skillBonuses.buildRefundChance || 0)) {
        const firstMat = spareOf(paidCost, ITEMS);
        if (firstMat && paidCost[firstMat] > 0) {
          player.addItem(firstMat, 1);
          paidCost[firstMat] -= 1;
          if (paidCost[firstMat] <= 0) delete paidCost[firstMat];
          refundedMat = firstMat;
        }
      }
      const newB = {
        id: makeBuildingId(),
        type: buildPreview.piece.id,
        x: buildPreview.x,
        y: buildPreview.y,
        z: buildPreview.z,
        rot: buildPreview.rot,
        matTier: matObj ? matObj.id : null,
        hp: matObj ? matObj.hp : 100,
        maxHp: matObj ? matObj.hp : 100,
        cost: paidCost,
      };
      ensureMachineState(newB);
      buildings.push(newB);
      buildLocked = false;
      rebuildBuildingBuffers();
      triggerVmSwing(def, true);
      playSfx(setSound(matOf(newB)?.id || { 15: 'wood', 16: 'stone' }[buildPreview.piece.mat] || 'steel'));
      player.gainSkillXp('construction', 10);
      if (buildPreview.piece.machine) player.gainSkillXp('industry', 5);
      const pieceLabel = matObj ? `${matObj.icon} ${matObj.name} ${buildPreview.piece.name}` : `${buildPreview.piece.icon} ${buildPreview.piece.name}`;
      if (refundedMat) {
        player.showLoot(`Placed ${pieceLabel} (🔨 +1 ${ITEMS[refundedMat]?.icon || refundedMat} saved!)`);
      } else {
        player.showLoot(`Placed ${pieceLabel}`);
      }
      scheduleSave();
      hudUI.sync();
      return;
    }
    if (def.kind === 'food' || def.kind === 'oil' || def.kind === 'coat') {
      if (player.useSelected()) { playSfx(def.kind === 'food' ? 'eat' : 'drink'); scheduleSave(); hudUI.sync(); }
      return;
    }
    if (def.ammoType || def.kind === 'gun' || def.kind === 'laser') {
      if (player.state.actionCooldown > 0) return;
      const isGun = def.kind === 'gun' || def.kind === 'laser';
      const isLaser = def.kind === 'laser';
      const isBow = def.wclass === 'bow';
      const staNeed = def.staCost || 0;
      if (staNeed > 0 && !dev.god && player.state.stamina < staNeed) {
        player.setStatus('Out of Stamina', 0.9);
        hudUI.sync();
        return;
      }
      const ammoType = def.ammoType || (isLaser ? 'cell' : 'slug');
      const ammo = ammoFor(def, ammoType);
      if (!ammo) {
        const msg = ammoType === 'stone' ? '🪨 Out of Stones — pick some up off the ground' : ammoType === 'arrow'
          ? '🏹 Out of Arrows — craft Flint Arrows (Logs + Stone + Feathers from birds)'
          : ammoType === 'bolt'
            ? '🎯 Out of Bolts — craft Crossbow Bolts (Feathers + Ingots/Plates)'
            : ammoType === 'slug'
              ? '🔫 Out of Slugs — craft Dominion Slugs at a Workbench'
              : '⚡ Out of Energy Cells — craft Solaris Photonic Cells at a Workbench';
        player.setStatus(msg, 2.2);
        hudUI.sync();
        return;
      }
      if (!dev.god && !dev.creative) player.consumeIngredients({ [ammo.id]: 1 });
      if (staNeed > 0 && !dev.god) {
        player.state.stamina = max(0, player.state.stamina - staNeed);
        player.state.staminaDelay = 0.7;
      }
      const skb = player.state.skillBonuses;
      const axisEff = def.axis === 'tech' ? (player.state.resonance.techEff || 1) : def.axis === 'magic' ? (player.state.resonance.magicEff || 1) : 1;
      const mult = axisEff * (player.state.augBonuses.toolMult || 1) * (skb.combatMult || 1) * (isGun ? (skb.techDmgMult || 1) : 1);
      if (isGun) player.gainSkillXp('industry', 3);
      player.gainSkillXp('combat', 3);
      player.state.actionCooldown = def.atkSpeed || (isLaser ? 0.18 : 0.28);
      player.state.hitPulse = 1.0;
      triggerVmSwing(def, true);
      const spd = def.projSpd || (isLaser ? 85 : isBow ? 44 : 58);
      const pellets = def.pellets || 1;
      const spread = def.spread || 0;
      const baseDmg = (def.huntDmg || 50) + ammoAdds(def, ammo);
      const crit = def.special === 'silent_crit' && Math.random() < 0.35 ? 2.0 : 1.0;
      const shotDmg = max(1, round(baseDmg * mult * crit));
      const shotLife = clamp((def.range || 45) / spd + 0.35, 0.75, 2.6);
      const rx = -F[FZ], rz = F[FX];
      const rLen = max(0.001, hypot(rx, rz));
      const ux = rx / rLen, uz = rz / rLen;
      for (let p = 0; p < pellets; p++) {
        const sx = spread ? (Math.random() - 0.5) * 2 * spread : 0;
        const sy = spread ? (Math.random() - 0.5) * 1.5 * spread : 0;
        const dx = F[FX] + ux * sx, dy = F[FY] + sy, dz = F[FZ] + uz * sx;
        const dLen = max(0.001, hypot(dx, dy, dz));
        bolts.push({
          x: F[CX] + F[FX] * 0.9, y: F[CY] + F[FY] * 0.9 - 0.08, z: F[CZ] + F[FZ] * 0.9,
          vx: (dx / dLen) * spd, vy: (dy / dLen) * spd, vz: (dz / dLen) * spd,
          grav: def.grav || 0,
          life: shotLife,
          dmg: shotDmg,
          dmgType: ammo.dmgType || def.dmgType || 'pierce',
          splash: def.splash || 0,
          sz: def.splash ? 0.92 : isBow ? 0.34 : (def.wclass === 'crossbow' ? 0.42 : 0.52),
          mat: ammo.mat || (isLaser ? 17 : ammoType === 'stone' ? 16 : 18),
        });
      }
      playSfx(isLaser ? 'laser' : isGun ? 'cannon' : isBow || def.wclass === 'crossbow' ? 'bow' : 'throw');
      if (crit > 1) player.setStatus(`🌙 Whisperwind Crit! (${shotDmg} dmg)`, 1.0);
      else if (def.axis !== 'neutral' && player.state.resonance.interference > 0.2) player.setStatus(`⚠ Tech/Magic Interference (${round(axisEff * 100)}% power)`, 1.4);
      hudUI.sync();
      return;
    }
    if (aimTarget?.node.type === 'loot') { if (player.consumeSwing(2, 0.4)) { triggerVmSwing(def, true); openLoot(aimTarget.node.loot); } return; }
    if (aimTarget?.node.type === 'wren') { if (player.state.actionCooldown <= 0) { player.state.actionCooldown = 0.4; talkToWren(); } return; } // nobody raises a hand to Wren
    if (aimTarget?.node.type === 'case') { if (player.consumeSwing(2, 0.4)) { triggerVmSwing(def, true); openCase(); } return; }
    if (aimTarget?.node.type === 'sea') { if (player.consumeSwing(2, 0.4)) { if (!sailingRaft) triggerVmSwing(def, true); useSea(aimTarget.node); } return; }
    if (aimTarget?.node.type === 'flotsam') { if (player.consumeSwing(2, 0.4)) { triggerVmSwing(def, true); searchFlotsam(aimTarget.node.flotsam); } return; }
    if (aimTarget?.node.type === 'shell') { if (player.state.actionCooldown <= 0) { triggerVmSwing(def, true); pickShell(aimTarget.node.shell); } return; }
    if (aimTarget?.node.type === 'pet' && !def.ammoType && def.kind !== 'wand') return; // never at your own
    if (aimTarget?.node.type === 'horse' && def.kind !== 'wand' && !def.ammoType) {
      const { horse: h } = aimTarget.node; if (treatHeld()) { if (player.state.actionCooldown <= 0) { player.state.actionCooldown = 0.4; useHorse(h); } return; } if (h.mine) return;
      if (player.consumeSwing(def.staCost ?? 7, def.atkSpeed ?? 0.30)) { triggerVmSwing(def, true); hurtHorse(h, def.huntDmg || 14); aimTarget = null; hudUI.setTarget(null); }
      hudUI.sync(); return;
    }
    if (aimTarget?.node.type === 'fish') { catchFish(aimTarget.node, def); return; }
    if (aimTarget?.node.type === 'city' && ['bars', 'knot', 'cord'].includes(aimTarget.node.part.kind) && !def.ammoType && def.kind !== 'wand') {
      if (player.consumeSwing(def.staCost ?? 7, def.atkSpeed ?? 0.30)) { triggerVmSwing(def, true); if (def.id === 'hands') player.setStatus('Your fists do nothing to it', 1.4); else hitGate(aimTarget.node.part, def.huntDmg || 14, def.dmgType || 'blunt'); }
      hudUI.sync(); return;
    }
    if (aimTarget?.node.type === 'critter' && def.kind !== 'wand') {
      if (player.consumeSwing(def.staCost ?? 7, def.atkSpeed ?? 0.30)) { triggerVmSwing(def, true); hitCritter(aimTarget.node.critter, def.huntDmg || 14); aimTarget = null; hudUI.setTarget(null); }
      hudUI.sync(); return;
    }
    if (aimTarget?.node.type === 'bird' && def.kind !== 'wand') {
      if (player.consumeSwing(def.staCost ?? 7, def.atkSpeed ?? 0.30)) { triggerVmSwing(def, true); shotBird(aimTarget.node.bird); aimTarget = null; hudUI.setTarget(null); }
      hudUI.sync(); return;
    }
    if (aimTarget && !aimTarget.node.dead && aimTarget.node.type !== 'pet' && aimTarget.node.type !== 'horse' && aimTarget.node.type !== 'city' && aimTarget.node.type !== 'harbor' && aimTarget.node.type !== 'landmark' && aimTarget.node.type !== 'sanctum_forge' && aimTarget.node.type !== 'machine' && aimTarget.node.type !== 'workbench' && aimTarget.node.type !== 'campfire' && aimTarget.node.type !== 'hearth' && aimTarget.node.type !== 'culinary_forge' && aimTarget.node.type !== 'hub' && aimTarget.node.type !== 'boat' && aimTarget.node.type !== 'tank' && aimTarget.node.type !== 'door' && aimTarget.node.type !== 'bed' && aimTarget.node.type !== 'booster' && aimTarget.node.type !== 'stardrive' && aimTarget.node.type !== 'alembic' && aimTarget.node.type !== 'plan_gate' && aimTarget.node.type !== 'sanctuary' && aimTarget.node.type !== 'planar_altar' && aimTarget.node.type !== 'ruin' && aimTarget.node.type !== 'skeleton') {
      const { chunk, node } = aimTarget;
      if (def.id === 'hands' && canPick(node)) { player.state.actionCooldown = 0.3; triggerVmSwing(def, true); pickFruit(chunk, node); return; }
      if (node.type === 'tree' && def.id === 'hands') {
        player.setStatus('🪓 Need an Axe — combine Fallen Fronds + Small Stones to craft a Crude Frond Axe', 2.2);
        triggerVmSwing(def, false);
        hudUI.sync();
        return;
      }
      if (node.type === 'rock' && def.id === 'hands') {
        player.setStatus('🪓 Need a Crude Frond Axe or Pickaxe to break boulders (pick up Small Stones by hand)', 2.2);
        triggerVmSwing(def, false);
        hudUI.sync();
        return;
      }
      const isPickup = node.type === 'pebble' || node.type === 'frond' || node.type === 'branch' || node.type === 'coconut' || node.type === 'herb';
      const isManaHarvest = def.kind === 'mana' && node.type === 'crystal';
      if (isPickup) {
        player.state.actionCooldown = 0.16;
        player.state.hitPulse = 1.0;
      } else if (isManaHarvest) {
        if (player.state.mana < 8) { player.setStatus('Not enough Mana', 1.1); hudUI.sync(); return; }
        player.state.mana = max(0, player.state.mana - 8);
        player.state.manaDelay = 0.8;
        player.state.actionCooldown = 0.30;
        player.state.hitPulse = 1.0;
      } else {
        if (!player.consumeSwing(def.staCost ?? 7, def.atkSpeed ?? 0.30)) { hudUI.sync(); return; }
      }
      triggerVmSwing(def, true);
      const res = player.state.resonance;
      const skb = player.state.skillBonuses;
      const skDmgMult = node.type === 'tree' ? (skb.treeMult || 1) : (node.type === 'fauna' || node.type === 'dynMob') ? (skb.combatMult || 1) : (skb.mineMult || 1);
      const axMult = (def.axis === 'tech' ? res.techEff : def.axis === 'magic' ? res.magicEff : 1) * (player.state.augBonuses.toolMult || 1) * skDmgMult;
      const rawDmg = node.type === 'tree'
        ? (def.treeDmg || 12)
        : node.type === 'crystal'
          ? (def.crystalDmg || 12)
          : (node.type === 'fauna' || node.type === 'dynMob' || node.type === 'spawner')
            ? (def.huntDmg || 14)
            : (def.rockDmg || 10);
      const dType = def.dmgType || 'blunt';
      const living = !!LIVING[node.type];
      const hit = living ? strike(node, rawDmg * axMult, dType) : resolveHit('', rawDmg * axMult, dType);
      let dmg = hit.dmg;
      let specNote = '', oiled = 0;
      if (node.type === 'spawner') {
        combatAI.alertSpawnerPack(node.id);
      } else if (node.type === 'dynMob') {
        node.aggro = true;
      }
      // Resource hardness / tool-tier gating (Ring 1 = T1, Ring 2 = T2, Ring 3 = T3)
      const minT = node.minTier || 0;
      const toolT = def.tier ?? 0;
      if (minT > 0 && !player.state.creative && node.type !== 'fauna' && node.type !== 'spawner' && toolT < minT) {
        dmg = max(1, round(dmg * 0.15));
        const reqLbl = minT === 1 ? 'Tier-1 Stone tool' : 'Tier-2 Copper/Antler tool';
        specNote = ` · ⚠ Hard (Needs ${minT > 2 ? (node.type === 'tree' ? 'a Great Felling Axe' : 'a Deep-Rock Pick') + ', made at any second-ring forge' : reqLbl})`;
      }
      if (living) {
        const at = node.type === 'fauna' ? faunaPos(node, F[TIME]) : [node.x, 0, node.z];
        const r = relicHit(def, node, dmg, player.state, (rad) => {
          const wave = (o) => (share) => { o.hp = max(0, o.hp - strike(o, rawDmg * axMult * share, dType).dmg); };
          const out = [];
          for (const m of dynMobs) if (!m.dead && m !== node && hypot(m.x - at[0], m.z - at[2]) <= rad) out.push({ hurt: (n) => { wave(m)(n); m.aggro = true; } });
          for (const c of chunksNear(at[0], at[2])) for (const f of c.fauna || []) {
            if (f.dead || f === node) continue;
            const p = faunaPos(f, F[TIME]);
            if (hypot(p[0] - at[0], p[2] - at[2]) <= rad) out.push({ hurt: (n) => { wave(f)(n); hurting.set(f, c); } }); // any it kills falls on the next frame, and is paid for there
          }
          return out;
        });
        const o = oilHit(player.state.oil, def, node, rawDmg * axMult);
        oiled = o.dmg; dmg = r.dmg + oiled; specNote += r.note + o.note;
        if (node.type === 'fauna' && node.fx) hurting.set(node, chunk);
      }
      if (living) {
        const said = hitText({ mult: hit.mult, dmg: dmg - oiled }, dType, specNote + (hit.note || ''));
        if (said) player.setStatus(said, 1.2);
      }
      node.hp = max(0, node.hp - dmg); if (living) shook(node, dmg, weightOf(def));
      if (node.type === 'fauna' && node.hp > 0) {
        struck(chunk, node);
        if (def.id === 'hands' && handTips > 0) { handTips--; player.setStatus('✊ Bare hands barely hurt it — a Sling needs only 5 Fiber, and throws Stones', 2.6); }
      }
      player.gainSkillXp(node.type === 'tree' ? 'woodcutting' : node.type === 'fauna' ? 'combat' : 'mining', 4);
      playSfx(struckSound(node));
      if (node.hp <= 0) {
        removeNodeFromChunk(chunk, node);
        player.gainSkillXp(node.type === 'tree' ? 'woodcutting' : node.type === 'fauna' ? 'combat' : 'mining', 12);
        const bonusChance = node.type === 'tree' ? (skb.woodBonusChance || 0) : node.type === 'fauna' ? 0 : (skb.oreBonusChance || 0);
        const parts = [];
        for (const [itemId, qty] of Object.entries(node.drops)) {
          const extra = bonusChance > 0 && Math.random() < bonusChance ? 1 : 0;
          const totalQty = qty + extra;
          const left = player.addItem(itemId, totalQty);
          const got = totalQty - left;
          if (got > 0 && ITEMS[itemId]) parts.push(`+${got} ${ITEMS[itemId].icon} ${ITEMS[itemId].name}`);
        }
        if (endSound(node)) playSfx(endSound(node)); noRoom(node);
        player.showLoot(parts.length ? parts.join(' · ') : 'Inventory full!');
        aimTarget = null;
        hudUI.setTarget(null);
        scheduleSave();
      } else {
        hudUI.setTarget(node);
      }
      hudUI.sync();
      return;
    }
    if (def.kind === 'wand') {
      if (player.state.actionCooldown > 0) return;
      const res = player.state.resonance;
      const skb = player.state.skillBonuses;
      const mEff = (res.magicEff || 1) * (player.state.augBonuses.spellMult || 1) * (skb.spellMult || 1);
      const cost = dev.god ? 0 : max(1, round((def.mpCost || 7) * (player.state.research.t3 ? 0.75 : 1) * (skb.spellCostMult || 1) / (res.magicEff || 1)));
      if (cost > 0 && player.state.mana < cost) { player.setStatus(`Need ${cost} Mana`, 1.0); hudUI.sync(); return; }
      player.state.mana = max(0, player.state.mana - cost);
      player.state.manaDelay = 0.75;
      player.state.actionCooldown = def.atkSpeed || 0.24;
      player.state.hitPulse = 1.0;
      triggerVmSwing(def, true);
      player.gainSkillXp('arcane', 5);
      const spd = def.projSpd || 58;
      bolts.push({
        x: F[CX] + F[FX] * 0.85, y: F[CY] + F[FY] * 0.85 - 0.08, z: F[CZ] + F[FZ] * 0.85,
        vx: F[FX] * spd, vy: F[FY] * spd, vz: F[FZ] * spd,
        life: clamp((def.range || 42) / spd + 0.25, 0.7, 1.8),
        dmg: max(1, round((def.spellDmg || 42) * mEff)),
        dmgType: def.dmgType || 'arcane',
        siphonHp: def.siphonHp || 0,
        sz: 0.48,
        mat: def.boltMat || 20,
      });
      playSfx('bolt');
      if (res.interference > 0.2) player.setStatus(`⚠ Tech/Magic Interference (${round(mEff * 100)}% power)`, 1.4);
      hudUI.sync();
      return;
    }
    if (def.kind === 'mana') {
      const sp = player.getActiveSpell();
      const res = player.state.resonance;
      const skb = player.state.skillBonuses;
      const mEff = (res.magicEff || 1) * (player.state.augBonuses.spellMult || 1) * (skb.spellMult || 1);
      const baseCost = sp.id === 'bolt' ? (def.mpCost || sp.cost) : sp.cost;
      const cost = dev.god ? 0 : max(1, round(baseCost * (player.state.research.t3 ? 0.75 : 1) * (skb.spellCostMult || 1) / (res.magicEff || 1)));
      if (player.state.actionCooldown > 0) return;
      if (cost > 0 && player.state.mana < cost) { player.setStatus(`Need ${cost} Mana`, 1.1); hudUI.sync(); return; }
      player.state.mana = max(0, player.state.mana - cost);
      player.state.manaDelay = 0.85;
      player.state.actionCooldown = def.atkSpeed || 0.35;
      player.state.hitPulse = 1.0;
      triggerVmSwing(def, true);
      player.gainSkillXp('arcane', 8);
      if (res.interference > 0.2) player.setStatus(`⚠ Tech/Magic Interference (${round(mEff * 100)}% power)`, 1.5);
      if (sp.id === 'bolt') {
        const spd = def.projSpd || 44;
        const pellets = def.pellets || 1;
        const spread = def.spread || 0;
        const shotDmg = max(1, round((def.spellDmg || 55) * mEff));
        const rx = -F[FZ], rz = F[FX];
        const rLen = max(0.001, hypot(rx, rz));
        const ux = rx / rLen, uz = rz / rLen;
        for (let p = 0; p < pellets; p++) {
          const frac = pellets > 1 ? (p - (pellets - 1) * 0.5) * spread : 0;
          const dx = F[FX] + ux * frac, dy = F[FY], dz = F[FZ] + uz * frac;
          const dLen = max(0.001, hypot(dx, dy, dz));
          bolts.push({
            x: F[CX] + F[FX] * 0.9, y: F[CY] + F[FY] * 0.9 - 0.1, z: F[CZ] + F[FZ] * 0.9,
            vx: (dx / dLen) * spd, vy: (dy / dLen) * spd, vz: (dz / dLen) * spd,
            life: clamp((def.range || 52) / spd + 0.35, 1.0, 2.4),
            dmg: shotDmg,
            dmgType: def.dmgType || 'arcane',
            splash: def.splash || 0,
            siphonHp: def.siphonHp || 0,
            sz: def.splash ? 0.96 : 0.72,
            mat: def.boltMat || 17,
          });
        }
        playSfx('bolt');
      } else if (sp.id === 'orb') {
        if (lightOrbs.length >= 6) lightOrbs.shift();
        lightOrbs.push({ x: F[CX] + F[FX] * 2.6, y: F[CY] + F[FY] * 2.6 + 0.35, z: F[CZ] + F[FZ] * 2.6, life: round(60 * mEff) });
        playSfx('mana');
        player.setStatus(`Light Orb summoned (${round(60 * mEff)} s)`, 1.5);
      } else if (sp.id === 'summon') {
        if (imps.length >= MAX_IMPS) imps.shift();
        imps.push({ life: 45 * mEff, cd: 0.4, phase: F[TIME] + imps.length * 1.4 });
        playSfx('mana');
        player.showLoot(`😈 Bound Ash-Imp summoned (${round(45 * mEff)} s)`, 2.2);
      } else if (sp.id === 'briar') {
        player.state.health = min(player.state.maxHealth, player.state.health + round(45 * mEff));
        player.state.stamina = min(player.state.maxStamina, player.state.stamina + round(40 * mEff));
        calmTimer = max(calmTimer, 10 * mEff);
        playSfx('craft');
        player.showLoot(`🌿 Verdant Mend (+${round(45 * mEff)} HP · Predators calmed ${round(10 * mEff)} s)`, 2.4);
      } else if (sp.id === 'mind') {
        const ci = floor(F[CX] / CHK), cj = floor(F[CZ] / CHK);
        let bestR = null, bestRd = 1e9;
        for (let dj = -2; dj <= 2; dj++) for (let di = -2; di <= 2; di++) {
          const ch = chunks.get(ckey(ci + di, cj + dj));
          if (!ch || !ch.nodes) continue;
          for (const nd of ch.nodes) {
            if (nd.dead || (nd.type !== 'ruin' && nd.type !== 'crystal')) continue;
            const d = hypot(nd.x - F[CX], nd.z - F[CZ]);
            if (d < bestRd) { bestRd = d; bestR = nd; }
          }
        }
        playSfx('crystal');
        if (bestR) {
          const dir = COMPASS[round(((atan2(bestR.x - F[CX], -(bestR.z - F[CZ])) * 180 / PI) + 360) % 360 / 45) % 8];
          player.showLoot(`👁 Mind Sight: ${bestR.name} ${round(bestRd)} m ${dir}`, 2.8);
        } else {
          player.showLoot('👁 Mind Sight: No ruins or crystals within 200 m', 2.2);
        }
      } else if (sp.id === 'pulse') {
        const isT2 = def.id === 'arcane_conduit';
        const rad = 8.5, pDmg = round((isT2 ? 68 : 42) * mEff);
        const ci = floor(F[CX] / CHK), cj = floor(F[CZ] / CHK);
        let hits = 0;
        for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
          const ch = chunks.get(ckey(ci + di, cj + dj));
          if (!ch || !ch.nodes) continue;
          for (const nd of ch.nodes) {
            if (nd.dead || !nd.drops || nd.type === 'ruin' || nd.type === 'skeleton' || nd.type === 'spawner' || nd.type === 'sanctum' || nd.type === 'dungeon') continue;
            if (hypot(nd.x - F[CX], nd.y - F[CY], nd.z - F[CZ]) <= rad) {
              nd.hp = max(0, nd.hp - pDmg);
              hits++;
              if (nd.hp <= 0) {
                removeNodeFromChunk(ch, nd);
                for (const [id, qty] of Object.entries(nd.drops)) player.addItem(id, qty);
              }
            }
          }
        }
        playSfx('crystal');
        player.showLoot(hits ? `🌀 Harvest Pulse struck ${hits} node${hits === 1 ? '' : 's'}` : '🌀 Harvest Pulse (no nodes in 8 m)');
        if (hits) scheduleSave();
      }
      hudUI.sync();
      return;
    }
    if (player.useSelected()) {
      triggerVmSwing(def, false);
      hudUI.sync();
    }
  }

  // ---------------------------------------------------------------- input & menu
  let hudStats = false, menu = true;
  let kf = 0, kb = 0, kl = 0, kr = 0, ku = 0, kj = 0, kd = 0, ks = 0, kg = 0, kdodge = 0; // kg: the guard
  let mdx = 0, mdy = 0, lkx = 0, lky = 0, l2x = 0, l2y = 0;
  let hN = 0, hMax = 0, hMin = 1e9;

  const bPlay = $('d'), full = initFullscreen($('fs'), $('fs').querySelectorAll('button'));
  initBrightness($('bs'), $('bn'), (p) => { UB[130] = p; });
  let touch = null; // the controls of a touch screen (ui/touch.js)
  const release = () => { touch?.reset(); kf = kb = kl = kr = ku = kj = kd = ks = kg = kdodge = ksink = 0; };
  const ui = (m) => {
    if (dead) return;
    menu = m;
    body.className = m ? 'm' : document.pointerLockElement ? 'g p' : 'g';
    if (m) { release(); showWorlds(); setTimeout(() => menu && bPlay.focus(), 100); }
    else document.activeElement?.blur?.();
  };
  const capture = () => {
    sound();
    const p = canvas.requestPointerLock?.({ unadjustedMovement: true });
    if (p && p.catch) p.catch(() => canvas.requestPointerLock()).catch(() => 0);
  };
  const go = () => {
    sound(); ui(false); bPlay.textContent = 'Resume';
    full.enter();
    if (!mob) capture();
  };
  bPlay.onclick = go;
  $('o').onclick = () => ui(true);
  $('btn-console').hidden = !mob; $('btn-console').onclick = () => { go(); toggleDev(true); }; // a touch screen has no key for it
  $('q').querySelectorAll('button').forEach((b, i) => {
    if (i === 2 - LV) b.className = 'on';
    else b.onclick = () => { keep('vorx', 2 - i); location.reload(); };
  });
  const fireBtns = $('fb').querySelectorAll('button'), showFire = () => fireBtns.forEach((b, i) => { b.className = fireHarm === !!i ? 'on' : ''; });
  fireBtns.forEach((b, i) => { b.onclick = () => { fireHarm = !!i; keep('vorxFire', i); showFire(); }; });
  showFire();
  const siegeBtns = $('sb').querySelectorAll('button'), showSiege = () => siegeBtns.forEach((b, i) => { b.className = siegeHarm === !!i ? 'on' : ''; });
  siegeBtns.forEach((b, i) => { b.onclick = () => { siegeHarm = !!i; keep('vorxSiege', i); showSiege(); }; });
  showSiege();
  const goalBtns = $('go').querySelectorAll('button'), showGoals = () => goalBtns.forEach((b, i) => { b.className = goalsOn === !!i ? 'on' : ''; });
  goalBtns.forEach((b, i) => { b.onclick = () => { goalsOn = !!i; keep('vorxGoals', i); showGoals(); }; });
  showGoals();
  document.addEventListener('pointerlockchange', () => {
    if (scene) return;
    if (!document.pointerLockElement && !invOpen && !machOpen && !devOpen && performance.now() > suppressMenuUntil) ui(true);
    else if (document.pointerLockElement) ui(false);
  });

  // Save / Export / Import / Start Over buttons in Pause Menu
  $('btn-save').onclick = () => doSave(true);
  $('btn-export').onclick = async () => {
    const rec = await writeSave({
      seed: WORLD_SEED, land: LAND, shores: SHORES, dayTime, pos: [F[CX], F[CY], F[CZ]], yaw: F[YAW], pitch: F[PIT], walk: F[WALK], gnd: F[GND],
      player: player.exportState(), buildings, explored: packCells(explored), weather: weather.export(), burnt: burning.export(), picked: orchard.export(), planted: planting.export(), flotsam: flotsam.export(), raids: raids.export(), seas: seas.export(), vision: readVision(vision), pets: pets.export(), horses: horses.export(), loot: loot.export(),
    });
    if (!rec) return;
    const blob = new Blob([JSON.stringify(rec, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `worx-save-${WORLD_SEED}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  const impFile = $('imp-file');
  $('btn-import').onclick = () => impFile.click();
  impFile.onchange = async () => {
    const f = impFile.files?.[0];
    if (!f) return;
    try {
      const data = JSON.parse(await f.text());
      const check = validateSaveData(data, LAND);
      if (!check.ok) {
        player.setStatus(`Import rejected: ${check.error}`, 3.0);
        hudUI.sync();
        impFile.value = '';
        return;
      }
      dead = true;
      await backupSave();
      if (Array.isArray(data.harvested)) setHarvestedList(data.harvested);
      if (data.seed) beginWorld(data.seed, kindOf(data.shores));
      await writeSave(data);
      location.reload();
    } catch (err) {
      console.error('Import failed:', err);
      player.setStatus('Import failed: invalid JSON file', 2.8);
      hudUI.sync();
      impFile.value = '';
    }
  };
  // ---- three worlds side by side: the one you leave is saved first
  let leaving = false;
  async function showWorlds() {
    let all; try { all = await listWorlds(); } catch { $('worlds').hidden = true; return; }
    $('worlds').innerHTML = all.map((w, i) => {
      const day = w?.savedAt ? new Date(w.savedAt).toLocaleDateString(undefined, { day: 'numeric', month: 'short' }) : '';
      return `<button type="button" data-world="${i}" class="${i === SLOT ? 'on' : ''}"><b>World ${i + 1}</b><small>${i === SLOT ? 'Playing now' : w ? `${day ? `Played ${day}` : 'Saved'}${w.buildings ? ` · ${w.buildings} built` : ''}` : 'Empty: start new'}</small></button>`;
    }).join('');
  }
  // fresh: a new world there, whatever was in it
  async function goToWorld(n, fresh = false) {
    if (leaving || (n === SLOT && !fresh) || dead) return false;
    leaving = true;
    try {
      const to = (await listWorlds())[n]; if (!(await doSave())) throw new Error('not saved');
      if (!chooseSlot(n)) throw new Error('not kept');
      dead = true; if (fresh && to) { await backupSave(undefined, n); await clearSave(n); }
      if (to?.seed && !fresh) beginWorld(to.seed, to.shores); else beginWorld();
      location.reload(); return true;
    } catch (err) { console.error('[worx] cannot change worlds:', err); leaving = false; const say = $('worlds').querySelector(`[data-world="${n}"] small`); if (say) say.textContent = 'Could not save this world, so you are still in it'; return false; }
  }
  $('worlds').onclick = (e) => { const b = e.target.closest('[data-world]'); if (b) goToWorld(+b.dataset.world); };
  showWorlds();
  let resetConfirmT = 0;
  const resetBtn = $('btn-reset');
  const resetBtnLabel = resetBtn.textContent;
  resetBtn.onclick = async () => {
    const now = performance.now();
    if (now > resetConfirmT) {
      resetConfirmT = now + 4000;
      resetBtn.textContent = `⚠️ Again to Wipe World ${SLOT + 1}`;
      setTimeout(() => {
        if (performance.now() >= resetConfirmT) resetBtn.textContent = resetBtnLabel;
      }, 4100);
      return;
    }
    dead = true;
    await backupSave();
    await clearSave();
    beginWorld();
    location.reload();
  };

  const key = (e, v) => {
    switch (e.code) {
      case 'KeyW': kf = v; break;
      case 'KeyS': kb = v; break;
      case 'KeyA': kl = v; break;
      case 'KeyD': kr = v; break;
      case 'KeyE':
        if (v && !e.repeat) {
          if (away) { closeMirror(''); break; }
          if (glassUp) { chartSeen(); break; }
          if (!sailingRaft && !drivingTank && !invOpen && !machOpen && player.getSelectedDef()?.kind === 'build' && repairAimed()) { hudUI.sync(); break; }
          if (!invOpen && !machOpen && aimTarget?.node?.type === 'sea') { useSea(aimTarget.node); break; }
          if (sailingRaft) {
            sailingRaft.sail = 0;
            sailingRaft.sailVis = 0;
            const left = PIECE_MAP[sailingRaft.type].name;
            sailingRaft = null; raftSpeed = 0;
            rebuildBuildingBuffers();
            playSfx('splash');
            player.setStatus(`Disembarked ${left}`, 1.4);
            break;
          }
          if (drivingTank) {
            drivingTank = null; tankSpeed = 0;
            playSfx('setmetal');
            player.setStatus('Exited Armored Tank', 1.3);
            break;
          }
          if (machOpen) { toggleMach(null); break; }
          if (mount) { if (!invOpen) dismount(); break; }
          if (!invOpen && aimTarget?.node?.type === 'horse') { useHorse(aimTarget.node.horse); break; }
          if (!invOpen && !aimTarget) { // nothing nearer in the way
            const on = buildings.find((b) => BOATS[b.type] && hypot(b.x - F[CX], b.z - F[CZ]) < BOATS[b.type].len && abs(F[GND] - b.y) < 0.8); // the boat you stand in
            const back = on || (hulkUnder() && shipNear()); if (back) { board(back); break; }
            const w = aimWater();
            if (w === 'fresh') { if (player.drinkFresh()) { playSfx('drink'); scheduleSave(); } hudUI.sync(); break; }
            if (w === 'salt' && player.state.wet < WET.full * 0.6) { player.setStatus('🌊 Salt water. It would only make you thirstier', 1.8); break; }
          }
          if (!invOpen && canPick(aimTarget?.node)) { pickFruit(aimTarget.chunk, aimTarget.node); break; }
          if (!invOpen && aimTarget?.node?.type === 'motorbike') { rideBike(aimTarget.node.building); break; }
          if (!invOpen && aimTarget?.node?.type === 'hovercar') { rideHover(aimTarget.node.building); break; }
          if (!invOpen && aimTarget?.node?.type === 'strider') { rideStrider(aimTarget.node.building); break; }
          if (!invOpen && aimTarget?.node?.type === 'carpet') { rideCarpet(aimTarget.node.building); break; }
          if (!invOpen && aimTarget?.node?.type === 'tank') {
            drivingTank = aimTarget.node.building;
            tankSpeed = 0;
            playSfx('setmetal');
            player.setStatus('Driving Armored Tank · W/S Drive · A/D Steer · LMB Cannon · E Exit', 2.2);
            break;
          }
          if (!invOpen && aimTarget?.node?.type === 'door') {
            const db = aimTarget.node.building;
            db.open = !db.open;
            rebuildBuildingBuffers();
            playSfx(db.open ? 'dooropen' : 'doorshut');
            player.setStatus(db.open ? '🚪 Door Opened' : '🚪 Door Closed', 1.1);
            scheduleSave();
            hudUI.sync();
            break;
          }
          if (!invOpen && aimTarget?.node?.type === 'campfire_out') { relight(aimTarget.node.building); break; }
          if (!invOpen && aimTarget?.node?.type === 'bed') {
            const bb = aimTarget.node.building;
            if (raiders) { player.setStatus('⚔️ You cannot sleep with raiders about', 2); break; }
            if (blaze.near(bb.x, bb.z, 60)) { player.setStatus('🔥 You cannot sleep with a fire near by', 2); break; }
            player.state.beds = useBed(player.state.beds, bb);
            const isNight = dayTime < 0.25 || dayTime > 0.72;
            if (isNight) {
              if (siegeHarm && !dozing && wakes(raids.plan, bb)) {
                dozing = { b: bb, t: DOZE }; player.setStatus(`🥁 Raiders will wake you tonight. ${mob ? 'Act' : 'E'} again: sleep on`, DOZE);
              } else sleep(true);
            } else {
              playSfx('craft');
              player.showLoot('🛏️ Respawn point set! (Rest here after dusk to sleep until dawn)', 2.4);
            }
            scheduleSave();
            hudUI.sync();
            break;
          }
          if (!invOpen && aimTarget?.node?.type === 'boat') {
            board(aimTarget.node.building);
            break;
          }
          if (!invOpen && aimTarget?.node?.type === 'pet') { petOrder(aimTarget.node); break; }
          if (!invOpen && aimTarget?.node?.type === 'fauna' && aimTarget.dist < 6 && canTame(aimTarget.node)) { offerMeat(aimTarget.chunk, aimTarget.node); break; }
          if (!invOpen && aimTarget?.node?.type === 'shell') { pickShell(aimTarget.node.shell); break; }
          if (!invOpen && aimTarget?.node?.type === 'loot') { openLoot(aimTarget.node.loot); break; }
          if (!invOpen && aimTarget?.node?.type === 'wren') { talkToWren(); break; }
          if (!invOpen && aimTarget?.node?.type === 'case') { openCase(); break; }
          if (!invOpen && aimTarget?.node?.type === 'flotsam') { searchFlotsam(aimTarget.node.flotsam); break; }
          if (!invOpen && (aimTarget?.node?.type === 'ruin' || aimTarget?.node?.type === 'skeleton')) {
            const nd = aimTarget.node;
            let read = null;
            if (!nd.scanned) {
              const { isNew, entry } = player.discoverLore(nd.type === 'ruin' ? loreIn(nd.loreId, cardinalAt(nd.x, nd.z).ring, player.state.codex).id : nd.loreId); read = entry.id;
              nd.scanned = true;
              markHarvested(nd.id);
              const parts = [];
              for (const [id, qty] of Object.entries(nd.drops || {})) {
                const got = qty - player.addItem(id, qty);
                if (got > 0) parts.push(`+${got} ${ITEMS[id].icon}`);
              }
              playSfx('crystal');
              let relicMsg = '';
              if (nd.type === 'ruin') {
                const cAt = cardinalAt(nd.x, nd.z);
                if (cAt.ring >= 2) {
                  const civKey = cAt.warZone > 0.35 ? 'war' : cAt.dominant;
                  const uid = UNIQUE_WEAPONS_BY_CIV[civKey];
                  if (uid && ITEMS[uid] && player.countItem(uid) === 0) {
                    player.addItem(uid, 1);
                    relicMsg = ` · ✨ UNIQUE RELIC: ${ITEMS[uid].name}!`;
                  }
                }
              }
              player.showLoot(`📜 ${isNew ? 'Journal Found: ' : ''}${loreTitle(entry)}${parts.length ? ` (${parts.join(' ')})` : ''}${relicMsg}`, 3.2);
              scheduleSave();
            }
            toggleMach({ id: 'codex', type: 'codex', read });
            break;
          }
          if (!invOpen && aimTarget?.node?.type === 'harbor') { const p = placeById(aimTarget.node.id); player.discoverPlace(p); playSfx('build'); toggleMach(aimTarget.node); break; }
          if (!invOpen && aimTarget?.node?.type === 'city') { if (hereCity) useCity(hereCity, aimTarget.node.part); else if (hereOut) useOut(hereOut, aimTarget.node.part); break; }
          if (!invOpen && aimTarget?.node?.type === 'landmark') {
            const nd = aimTarget.node; if (nd.scanned || isHarvested(nd.id)) { nd.scanned = true; player.setStatus('You have surveyed the land from here', 1.6); break; }
            nd.scanned = true; markHarvested(nd.id); player.discoverPlace(placeById(nd.id)); revealFogAt(nd.x, nd.z, 1500); mapHud?.markDirty?.();
            playSfx('mana'); player.showLoot(`🗺 From ${nd.name} you chart the land for 1.5 km around`, 3.4); scheduleSave(); break;
          }
          if (!invOpen && aimTarget?.node?.type === 'sanctum_forge') {
            if (player.discoverForge(aimTarget.node)) { mapHud?.markDirty?.(); scheduleSave(); carving(aimTarget.node.civ, aimTarget.node.ring, aimTarget.node.x, aimTarget.node.z, 'wall'); }
            toggleMach(aimTarget.node);
            break;
          }
          if (!invOpen && (aimTarget?.node?.type === 'machine' || aimTarget?.node?.type === 'workbench' || aimTarget?.node?.type === 'campfire' || aimTarget?.node?.type === 'hearth' || aimTarget?.node?.type === 'culinary_forge' || aimTarget?.node?.type === 'hub' || aimTarget?.node?.type === 'booster' || aimTarget?.node?.type === 'stardrive' || aimTarget?.node?.type === 'alembic' || aimTarget?.node?.type === 'plan_gate' || aimTarget?.node?.type === 'sanctuary' || aimTarget?.node?.type === 'planar_altar')) { toggleMach(aimTarget.node.building); break; }
          if (!invOpen && aimTarget?.node?.type === 'mirror') { toggleMach(aimTarget.node.building); break; }
          if (!invOpen && aimTarget?.node?.type === 'dish') { lookInDish(aimTarget.node.building); break; }
          if (!invOpen && plantSeed()) break;
        }
        ku = v;
        break;
      case 'Space':
        if (v && !e.repeat && sailingRaft && BOATS[sailingRaft.type].paddled) break;
        if (v && !e.repeat && sailingRaft) {
          sailingRaft.sail = ((sailingRaft.sail || 0) + 1) % 4;
          const lbl = SAILS[sailingRaft.sail];
          playSfx('sail');
          player.setStatus(`⛵ ${lbl}${sailingRaft.sail === 1 ? ` · ${BOATS[sailingRaft.type].say}` : ''}`, sailingRaft.sail === 1 ? 3.5 : 1.4);
          break;
        }
        kj = v;
        break;
      case 'KeyC': if (!v || mount?.kind === 'carpet') ksink = v; break;
      case 'KeyQ': kd = v; break;
      case 'KeyB': kg = v; break;
      case 'ShiftLeft': case 'ShiftRight': ks = v; break;
      default:
        if (v && !e.repeat) {
          if (e.code === 'F3' || e.code === 'KeyH') { e.preventDefault(); hudStats = !hudStats; F[HUDT] = 1; if (!hudStats) info.textContent = ''; }
          else if (e.code === 'KeyP') mute();
          else if (mapKey(e.code)) e.preventDefault();
          else if (e.code === 'KeyM') bmBox.hidden = !bmBox.hidden;
          else if (e.code === 'KeyY' && !invOpen && !machOpen && !dead) whistle();
          else if (e.code === 'KeyN') mmBox.hidden = !mmBox.hidden;
          else if (e.code === 'KeyJ') { if (machOpen?.type === 'codex') toggleMach(null); else toggleMach({ id: 'codex', type: 'codex' }); }
          else if ((e.code === 'Backquote' && e.shiftKey) || e.key === '~') { e.preventDefault(); toggleDev(); }
          else if (e.code === 'Tab') {
            e.preventDefault();
            if (invOpen) toggleInv(false);
            else toggleInv(true, true, player.getSelectedDef()?.kind === 'build' ? 'build' : 'pack');
          }
          else if (e.code === 'KeyI') {
            e.preventDefault();
            if (invOpen) toggleInv(false);
            else toggleInv(true, true, 'pack');
          }
          else if (e.code === 'PageUp' || e.code === 'PageDown') {
            e.preventDefault();
            const dir = e.code === 'PageUp' ? -1 : 1;
            if (e.shiftKey && player.getSelectedDef()?.kind === 'build') {
              hudUI.cycleModePage(dir);
            } else {
              beltStart = null;
              player.cycleHotbarPage(dir);
              hudUI.sync();
            }
          }
          else if (e.code === 'Escape') {
            e.preventDefault();
            if (away) closeMirror('');
            else if (machOpen) toggleMach(null, false);
            else if (invOpen) toggleInv(false, false);
            else if (beltStart) { beltStart = null; player.setStatus('Belt cancelled', 1.1); }
            else { doSave(false); ui(true); if (document.pointerLockElement) document.exitPointerLock?.(); } // in full screen the browser leaves this to us
          }
          else if ((e.code >= 'Digit1' && e.code <= 'Digit9') || e.code === 'Digit0') {
            const idx = e.code === 'Digit0' ? 9 : (e.code.charCodeAt(5) - 49);
            if (e.shiftKey && idx < 9 && hudUI.selectModeSlot(idx)) {
              // Mode Hotbar (Shift+1..9) handled build piece or spell selection
            } else {
              beltStart = null;
              player.selectSlot(idx);
              hudUI.sync();
            }
          }
          else if (e.code === 'KeyF') { primaryAction(); }
          else if (!bmBox.hidden && (e.code === 'Minus' || e.code === 'Equal')) mapHud.zoomBy(e.code === 'Minus' ? 1 : -1);
          else if (e.code === 'KeyZ' && player.getSelectedDef()?.kind === 'build') { beltStart = null; buildPieceIdx = (buildPieceIdx + BUILD_PIECES.length - 1) % BUILD_PIECES.length; }
          else if (e.code === 'KeyC' && player.getSelectedDef()?.kind !== 'build') { if (!e.repeat) kdodge = 1; }
          else if (e.code === 'KeyC' && player.getSelectedDef()?.kind === 'build') { beltStart = null; buildPieceIdx = (buildPieceIdx + 1) % BUILD_PIECES.length; }
          else if (e.code === 'KeyG' && player.getSelectedDef()?.kind === 'build') {
            buildMode = buildMode === 'snap' ? 'grid' : buildMode === 'grid' ? 'free' : 'snap';
            player.setStatus(`Build Mode: ${buildMode.toUpperCase()}`, 1.2);
          }
          else if (e.code === 'KeyT' && player.getSelectedDef()?.kind === 'build') {
            for (let step = 1; step <= BUILD_MATERIALS.length; step++) {
              const cand = (buildMatIdx + step) % BUILD_MATERIALS.length;
              if (player.isBuildMatUnlocked(BUILD_MATERIALS[cand].id)) { buildMatIdx = cand; break; }
            }
            const m = activeBuildMat();
            player.setStatus(`Material: ${m.icon} ${m.name} (${m.hp} HP · ${round(m.resist * 100)}% resist · weak to ${weakText(m)})`, 1.5);
            hudUI.sync();
          }
          else if (e.code === 'KeyR' && !invOpen && (sailingRaft?.type === 'canoe' || (!sailingRaft && aimTarget?.node?.building?.type === 'canoe'))) takeCanoe(sailingRaft || aimTarget.node.building);
          else if (e.code === 'KeyR' && sailingRaft) {
            sailingRaft.sail = ((sailingRaft.sail || 0) + 1) % 4;
            const lbl = SAILS[sailingRaft.sail];
            playSfx('sail');
            player.setStatus(`⛵ ${lbl}${sailingRaft.sail === 1 ? ` · ${BOATS[sailingRaft.type].say}` : ''}`, sailingRaft.sail === 1 ? 3.5 : 1.4);
          }
          else if (e.code === 'KeyR' && player.getSelectedDef()?.kind === 'mana') {
            player.cycleSpell();
            hudUI.sync();
          }
          else if (e.code === 'KeyR' && player.getSelectedDef()?.kind === 'build') {
            const fine = e.shiftKey || buildMode === 'free';
            const step = fine ? PI / 12 : PI * 0.5;
            buildRot = (buildRot + step) % TAU;
            if (!fine) buildRot = Math.round(buildRot / (PI * 0.5)) * (PI * 0.5);
          }
          else if (e.code === 'KeyV' && player.getSelectedDef()?.kind !== 'build') stepGoggles();
          else if (e.code === 'KeyV') {
            if (buildPreview) {
              buildLocked = !buildLocked;
              if (buildLocked) buildRot = buildPreview.rot;
              player.setStatus(buildLocked ? 'Hologram Locked (Arrows to nudge)' : 'Hologram Unlocked', 1.4);
            }
          }
          else if (e.code === 'Minus' && player.getSelectedDef()?.kind === 'build') {
            if (buildLocked) nudgeBuild(0, 0, -1); else buildYOff = clamp(buildYOff - 0.25, -2.5, 3.0);
          }
          else if (e.code === 'Equal' && player.getSelectedDef()?.kind === 'build') {
            if (buildLocked) nudgeBuild(0, 0, 1); else buildYOff = clamp(buildYOff + 0.25, -2.5, 3.0);
          }
          else if (e.code === 'Backspace' && player.getSelectedDef()?.kind === 'build') { buildYOff = 0; }
          else if (e.code === 'ArrowUp' || e.code === 'ArrowDown') {
            e.preventDefault();
            if (buildLocked) {
              nudgeBuild(e.code === 'ArrowUp' ? 1 : -1, 0);
            } else {
              const dir = e.code === 'ArrowUp' ? -1 : 1;
              if (e.shiftKey && player.getSelectedDef()?.kind === 'build') {
                hudUI.cycleModePage(dir);
              } else {
                beltStart = null;
                player.cycleHotbarPage(dir);
                hudUI.sync();
              }
            }
          }
          else if (e.code === 'ArrowLeft' && buildLocked) { e.preventDefault(); nudgeBuild(0, -1); }
          else if (e.code === 'ArrowRight' && buildLocked) { e.preventDefault(); nudgeBuild(0, 1); }
          else if (e.code === 'KeyX' && !e.repeat && !invOpen && aimTarget?.node?.type === 'pet') { petRelease(aimTarget.node); }
          else if (e.code === 'KeyX' && !e.repeat && !invOpen && aimTarget?.node?.type === 'horse') { letHorseGo(aimTarget.node.horse); }
          else if (e.code === 'KeyX' && !e.repeat && !invOpen) { dismantleAimedBuilding(); }
          else if (e.code === 'BracketLeft') { dayTime = (dayTime - 0.04 + 1) % 1; }
          else if (e.code === 'BracketRight') { dayTime = (dayTime + 0.04) % 1; }
        }
    }
  };
  addEventListener('keydown', (e) => {
    if (scene) { if (!scene.asked && !e.repeat && ['Escape', 'Space', 'Enter', 'KeyE'].includes(e.code)) { e.preventDefault(); skipScene(); } return; }
    if (menu && e.code !== 'F3' && e.code !== 'KeyH' && e.code !== 'KeyP') return;
    if (devOpen) return;
    if (invOpen && e.code !== 'Tab' && e.code !== 'KeyI' && e.code !== 'Escape' && e.code !== 'F3') return;
    if (machOpen && e.code !== 'KeyE' && e.code !== 'KeyJ' && e.code !== 'Escape' && e.code !== 'F3') return;
    if (e.code === 'Space' || e.code === 'Tab' || e.code === 'F3') e.preventDefault();
    sound(); key(e, 1);
  });
  addEventListener('keyup', (e) => key(e, 0));
  // Wheel / two-finger trackpad scroll intentionally unbound (no-op in gameplay)
  canvas.addEventListener('mousedown', (e) => {
    if (scene) return;
    if (devOpen) { toggleDev(false, true); return; }
    if (menu || invOpen || machOpen) return;
    if (document.pointerLockElement !== canvas) { capture(); return; }
    if (e.button === 0) primaryAction();
    else if (e.button === 2 && beltStart) { beltStart = null; player.setStatus('Belt cancelled', 1.1); hudUI.sync(); }
    else if (e.button === 2 && player.getSelectedDef()?.kind === 'build') dismantleAimedBuilding();
    else if (e.button === 2) kg = 1;
  });
  addEventListener('mouseup', (e) => { if (e.button === 2) kg = 0; });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  addEventListener('mousemove', (e) => { if (document.pointerLockElement === canvas) { mdx += e.movementX; mdy += e.movementY; } });
  addEventListener('blur', release);

  if (mob) touch = createTouch({
    canvas, turned: () => rot.matches, onTouch: sound,
    look: (dx, dy) => { const s = 1100 / min(innerWidth, innerHeight); mdx += dx * s; mdy += dy * s; },
    onStick: ({ f, r, fast }) => { if (menu || invOpen || machOpen || devOpen) return; kf = max(0, f); kb = max(0, -f); kr = max(0, r); kl = max(0, -r); ks = +fast; },
  });
  // what the buttons that come and go should be, and whether the Use button is down
  function frameTouch(def) {
    const nd = aimTarget?.node, list = [], riding = sailingRaft || drivingTank;
    if (!bmBox.hidden) list.push(['Equal', 'Zoom In'], ['Minus', 'Zoom Out'], ['KeyM', 'Close Map'], ['MapMark', 'Mark Map'], ...(markBy(player.state.marks, F[CX], F[CZ]) ? [['KeyX', 'Unmark']] : []));
    else if (beltStart) list.push(['Escape', 'Cancel']);
    else if (away) list.push(['KeyE', 'Look Away']);
    else if (glassUp) { if (glassOf?.thing.place) list.push(['KeyE', 'Mark']); }
    else if (riding) { if (sailingRaft) list.push(['KeyR', sailingRaft.type === 'canoe' ? 'Pick Up' : 'Sail']); }
    else if (nd?.building?.type === 'canoe') list.push(['KeyR', 'Pick Up']);
    else if (def?.kind === 'build') list.push(['Equal', 'Higher'], ['Minus', 'Lower'], ['KeyT', 'Material'], ['KeyR', 'Turn'], ['KeyG', { snap: 'Snap', grid: 'Grid', free: 'Free' }[buildMode]], ['KeyX', 'Remove']);
    else if (def?.kind === 'mana') list.push(['KeyR', 'Spell']);
    if (nd?.type === 'pet' || (nd?.type === 'horse' && nd.horse.mine)) list.push(['KeyX', 'Let Go']);
    if (!mount && !riding && def?.kind !== 'build' && horses.mine.some((h) => !h.down && h.state !== 'come' && hypot(h.x - F[CX], h.z - F[CZ]) > 9)) list.push(['KeyY', 'Whistle']);
    if (def?.kind !== 'build' && !glassUp && gogWorn()) list.push(['KeyV', ['Goggles', 'Nearer', 'Goggles Off'][gog + 1]]);
    if (!F[WALK]) list.push(['KeyQ', 'Dive']);
    touch.offer(list);
    if (touch.use(drivingTank ? { kind: 'gun' } : def, player.state.actionCooldown <= 0)) primaryAction();
  }

  // ---------------------------------------------------------------- main frame loop
  function frame(now) {
    requestAnimationFrame(frame);
    const dtr = now - F[LAST]; F[LAST] = now;
    let dt = dtr / 1000; if (dt > 0.1) dt = 0.1;

    // dynamic resolution scaling
    if (dtr < 1e3 && (dynT += dtr) > 0 && (dynN++, dynT > (menu ? 400 : 1000))) {
      const a = dynT / dynN, g = dynGN ? dynG / dynGN : 0; let k = 1;
      if (g) { if (g > 13.6 || g < 9.8) k = 11.7 / g; }
      else if (a > 17.6) { dynOk = 0; if (++dynBad > 1) { k = 15 / a; dynBad = 0; dynWait = min(dynWait * 2, 60); } }
      else { dynBad = 0; if (a < 12.5) k = 15 / a; else if (++dynOk > dynWait) { k = 1.17; dynOk = 0; } }
      k = k < 0.5 ? 0.5 : k > 1.7 ? 1.7 : k;
      const top = min(PIXMAX, DW * DH), mid = max(top / 2, PIXMIN), was = pix + det;
      if (k < 1 ? pix > mid || det <= DETMIN : pix < mid || det >= 1) {
        const end = k < 1 ? (det > DETMIN ? mid : PIXMIN) : det < 1 ? mid : top;
        pix *= k; if (k < 1 ? pix < end : pix > end) pix = end;
      } else { det *= sqrt(k); det = det < DETMIN ? DETMIN : det > 1 ? 1 : det; }
      if (was !== pix + det) keep('vorx', [LV, pix < top ? pix | 0 : '', det]);
      dynN = dynT = dynG = dynGN = 0; resize();
    }

    F[TIME] += dt;
    if (scene) { deadline = performance.now() + 5; for (const w of waiters.splice(0)) w(); stream(); frameScene(dt); return; } // the world waits
    if (!menu) dayTime = (dayTime + dt / DAY_LEN) % 1;
    deadline = performance.now() + (menu ? 12 : 5);
    for (const w of waiters.splice(0)) w();
    stream();

    {
      const kq = 1 - exp(-dt * 30);
      lkx += mdx * 0.0022 / zoomed; lky += mdy * 0.0022 / zoomed; mdx = 0; mdy = 0;
      const ax = lkx * kq, ay = lky * kq; lkx -= ax; lky -= ay; l2x += ax; l2y += ay;
      const dyw = l2x * kq, dpt = l2y * kq; l2x -= dyw; l2y -= dpt;
      let yaw = F[YAW] + dyw;
      let pitch = F[PIT] - dpt;
      pitch = pitch < -1.55 ? -1.55 : pitch > 1.55 ? 1.55 : pitch;

      const wantFast = !!ks;
      guard.step(dt, !!kg && !menu && !invOpen && !machOpen && !devOpen && !dead && !sailingRaft && !drivingTank && player.getSelectedDef()?.kind !== 'build', player.state.actionCooldown <= 0 && !dodge.on && !glassUp);
      lineT = kg || player.state.actionCooldown > 0 ? LINE : max(0, lineT - dt); const heading = lineT > 0 && mount ? mount.yaw : PI - yaw;
      if (guard.up) player.state.staminaDelay = max(player.state.staminaDelay, 0.15); body.classList.toggle('guard', guard.up);
      const fast = wantFast && (!!mount || (!guard.up && player.canSprint())); // what you ride has a breath of its own
      const mf = kf - kb;
      const mr = kr - kl;
      const moving = abs(mf) > 0.01 || abs(mr) > 0.01;
      const cp = cos(pitch), sy = sin(yaw), cw = cos(yaw);
      dodge.step(dt); frameGlass(dt); frameGoggles(dt); frameVision(dt);
      if (kdodge) {
        kdodge = 0; const ok = !menu && !invOpen && !machOpen && !devOpen && !dead && !sailingRaft && !drivingTank && !mount && !dev.fly && !dev.noclip && heldT <= 0 && F[WALK] && F[CY] - EYE - F[GND] < 0.4, b = moving ? mf : -1, r = moving ? mr : 0;
        const cost = ok ? dodge.go(sy * b + cw * r, -cw * b + sy * r, player.state.augBonuses.dmgReduce || 0, player.state.stamina) : 0;
        if (cost) { if (!dev.god) { player.state.stamina = max(0, player.state.stamina - cost); player.state.staminaDelay = 0.7; } player.gainSkillXp('athletics', 2); playSfx('swing', 1.2); } else if (ok && player.state.stamina < 30 && !dodge.on) player.setStatus('Too tired to dodge', 1);
      }

      let vx, vy, vz, x, y, z;
      let gliding = false;
      const skb = player.state.skillBonuses;
      const moveMult = (player.state.research.t4 ? 1.2 : 1.0) * (player.state.augBonuses.moveMult || 1) * (skb.moveMult || 1) * dev.speed * max(0.35, paceOf(player.state)) * (heldT > 0 ? 0.08 : 1) * (guard.up ? GUARD.pace : 1) * (glassUp ? PACE : 1);
      weather.step(dt, F[CX], F[CZ]);
      UB[128] = (UB[128] + dt * (0.4 + 3.2 * weather.state.str)) % TAU;
      windAngle = weather.state.ang; windStr = weather.state.str; weather.putSea(sea);
      const windX = sin(windAngle), windZ = -cos(windAngle);
      let sailWindLbl = '';
      if (mount && (dev.fly || dev.noclip)) offMount();
      if (dev.fly || dev.noclip) {
        const sp = (fast ? 26 : 12) * dev.speed;
        const mu = (ku || kj) - kd;
        const k = 1 - exp(-dt * 8);
        vx = F[VX] + ((sy * cp * mf + cw * mr) * sp - F[VX]) * k;
        vy = F[VY] + ((sin(pitch) * mf + mu) * sp - F[VY]) * k;
        vz = F[VZ] + ((-cw * cp * mf + sy * mr) * sp - F[VZ]) * k;
        x = F[CX] + vx * dt; y = F[CY] + vy * dt; z = F[CZ] + vz * dt;
        F[WALK] = 1;
      } else if (drivingTank) {
        const dRot = (kl - kr) * 1.25 * dt;
        drivingTank.rot = (drivingTank.rot + dRot) % TAU;
        yaw -= dRot;
        const tgtSp = (kf > 0 ? 15.0 : kb > 0 ? -7.5 : 0) * moveMult;
        tankSpeed += (tgtSp - tankSpeed) * (1 - exp(-dt * 4.0));
        const tfx = -sin(drivingTank.rot), tfz = -cos(drivingTank.rot);
        const nx = drivingTank.x + tfx * tankSpeed * dt;
        const nz = drivingTank.z + tfz * tankSpeed * dt;
        const nh = landH(nx, nz);
        if (chunkAt(nx, nz) && nh > 0.15) {
          drivingTank.x = nx; drivingTank.z = nz;
          drivingTank.y = nh;
        } else {
          tankSpeed = 0;
        }
        updateBuildingGroupInPlace('tank');
        x = drivingTank.x; y = drivingTank.y + 2.35; z = drivingTank.z;
        vx = tfx * tankSpeed; vy = 0; vz = tfz * tankSpeed;
        F[WALK] = 1; F[GND] = drivingTank.y;
      } else if (sailingRaft) {
        const boat = BOATS[sailingRaft.type];
        const dRot = (kl - kr) * boat.turn * (skb.sailTurnMult || 1) * dt;
        sailingRaft.rot = (sailingRaft.rot + dRot) % TAU;
        yaw -= dRot; // rotate player view with the raft so mouse look is relative to the boat
        const targetVis = (sailingRaft.sail || 0) / 3; // 0 = reefed, 1 = low, 2 = half, 3 = full
        sailingRaft.sailVis = (sailingRaft.sailVis ?? targetVis) + (targetVis - (sailingRaft.sailVis ?? targetVis)) * (1 - exp(-dt * 6));
        const rfx = -sin(sailingRaft.rot), rfz = -cos(sailingRaft.rot);
        const dr = driveBoat(sailingRaft, [windX, windZ], windStr, kf > 0 ? 1 : kb > 0 ? -1 : 0, F[TIME], sea.k / SEA_MAX);
        sailPowerPct = dr.power; oars = !(sailingRaft.sail > 0) && kf + kb > 0; sailWindLbl = dr.label;
        sailingRaft.swing = (sailingRaft.swing || 0) + (boomAt(sailingRaft, [windX, windZ], sailingRaft.swing) - (sailingRaft.swing || 0)) * (1 - exp(-dt * 2.5));
        raftDrift += (dr.drift - raftDrift) * (1 - exp(-dt * boat.gain));
        raftSpeed += (dr.speed * moveMult * (skb.sailSpeedMult || 1) - raftSpeed) * (1 - exp(-dt * boat.gain));
        if (abs(raftSpeed) > 1.2 && dr.speed) player.gainSkillXp('sailing', dt * 2.2);
        raftBumpCd = max(0, raftBumpCd - dt);
        const cur = boat.fresh && current(sailingRaft.x, sailingRaft.z);
        if (cur && boat.slim) { // a stream swings the bow round to run with it, and keeps you off the banks
          const run = hypot(cur.vx, cur.vz), side = (-rfz * cur.vx + rfx * cur.vz) / run, along = (rfx * cur.vx + rfz * cur.vz) / run;
          const turn = (along < -0.2 ? Math.sign(side || 1) : side) * min(run, 3) * (kl || kr ? 0.5 : 1.3) * (kb > 0 ? 0 : 1) * dt;
          sailingRaft.rot -= turn; yaw += turn;
        }
        const push = cur ? 1.5 : 0;
        let nx = sailingRaft.x + (rfx * raftSpeed + (cur ? cur.vx * push + cur.inX * 1.6 : 0)) * dt;
        let nz = sailingRaft.z + (rfz * raftSpeed + (cur ? cur.vz * push + cur.inZ * 1.6 : 0)) * dt;
        // the wind pushes it sideways too, but not on to the land
        if (boatClear(sailingRaft, nx - rfz * raftDrift * dt, nz + rfx * raftDrift * dt)) { nx -= rfz * raftDrift * dt; nz += rfx * raftDrift * dt; } else raftDrift = 0;
        if (boatClear(sailingRaft, nx, nz)) {
          sailingRaft.x = nx; sailingRaft.z = nz;
        } else if (abs(nx - sailingRaft.x) > 1e-4 && boatClear(sailingRaft, nx, sailingRaft.z)) {
          sailingRaft.x = nx; raftSpeed *= 0.65;
        } else if (abs(nz - sailingRaft.z) > 1e-4 && boatClear(sailingRaft, sailingRaft.x, nz)) {
          sailingRaft.z = nz; raftSpeed *= 0.65;
        } else {
          if (abs(raftSpeed) > 1.8 && raftBumpCd <= 0) { playSfx('stone'); raftBumpCd = 0.55; }
          raftSpeed = 0;
        }
        // The hull rides the waves as they are drawn, or rests on the sand; running down the face of one speeds it up
        if (boat.foil) sailingRaft.lift = (sailingRaft.lift || 0) + (sstep(7, 12, raftSpeed) - (sailingRaft.lift || 0)) * (1 - exp(-dt * 1.2));
        const lie = stepBoat(sailingRaft, dt, F[TIME], landH, dr.heel, boatLevel);
        if (boat.slim && !waterAt(sailingRaft.x, sailingRaft.z) && landH(sailingRaft.x, sailingRaft.z) < -3 && sea.k > 1.15) { // a rough sea fills an open canoe
          if (!swamp) player.setStatus('🌊 Your canoe is taking on water! Make for the shore', 3);
          swamp += dt * (sea.k - 0.9) * 2;
        } else swamp = max(0, swamp - dt);
        if (!lie.touch) raftSpeed -= 9.81 * lie.slope * boat.surf * dt;
        updateBuildingGroupInPlace(sailingRaft.type);
        // The view goes where the helm goes, but stays level: a horizon that rolls makes people ill
        [x, y, z] = onBoat(sailingRaft, 0, boat.eye, boat.helm);
        vx = rfx * raftSpeed - rfz * raftDrift + (cur ? cur.vx * push : 0); vy = 0; vz = rfz * raftSpeed + rfx * raftDrift + (cur ? cur.vz * push : 0);
        F[WALK] = 1; F[GND] = sailingRaft.y + boat.deck;
        if (swamp > 14) { swamp = 0; sailingRaft = null; raftSpeed = 0; F[WALK] = 0; playSfx('splash'); player.showLoot('🌊 A wave tips you out of your canoe', 3); }
      } else if (mount?.kind === 'carpet') {
        const m = mount; yaw += frameCarpet(dt, { fwd: kf - kb, turn: kr - kl, look: heading, tilt: lineT > 0 ? 0 : pitch, gallop: fast, rise: (kj ? 1 : 0) - (ksink ? 1 : 0) });
        if (mount) { x = m.x; y = m.y + CARPET.eye + 0.035 * sin(F[TIME] * 1.9) * min(1, m.over); z = m.z; vx = sin(m.yaw) * m.speed; vz = cos(m.yaw) * m.speed; vy = m.vy; F[WALK] = 1; F[GND] = m.y; wadeWas = 0; } else { x = F[CX]; y = F[CY]; z = F[CZ]; vx = vy = vz = 0; }
      } else if (mount?.kind === 'strider') {
        const m = mount, tip = m.nose; yaw += frameStrider(dt, { fwd: kf - kb, turn: kr - kl, look: heading, gallop: fast }); const s = legsOf(m.b), up = qRot(turnOf(m.b), 0, 1, 0), h = s.rise + STRIDER.eye + 0.02 * sin(s.phase * TAU * 2) * min(1, abs(m.speed) / 5), k = m.speed; pitch = clamp(pitch + (m.nose - tip) * 0.85, -1.5, 1.5); // you are tipped back with the throne
        x = m.x + up[0] * h; y = m.y + up[1] * h; z = m.z + up[2] * h; vx = sin(m.yaw) * k; vz = cos(m.yaw) * k; vy = 0; F[WALK] = 1; F[GND] = m.y; wadeWas = 0;
      } else if (mount?.b) {
        const m = mount, H = m.kind === 'hover'; yaw += (H ? frameHover : frameBike)(dt, { fwd: kf - kb, turn: kr - kl, look: heading, gallop: fast });
        x = m.x; y = m.y + (H ? HOVER.eye + HOVER.lift * m.lift + 0.02 * sin(F[TIME] * 2.1) * m.lift : BIKE.eye); z = m.z; vx = sin(m.way ?? m.yaw) * m.speed; vz = cos(m.way ?? m.yaw) * m.speed; vy = 0; F[WALK] = 1; F[GND] = m.y; wadeWas = 0;
      } else if (mount) {
        const h = mount, out = { turned: 0 }, n = ceil(max(1, abs(h.speed) * dt / 0.3)), lost = horseHp - player.state.health, S = sortOf(h); horseHp = player.state.health; if ((steedT -= dt) <= 0) { steedT = 0.25; steedOn = underfoot(); }
        const seat = S.steep ? { ...saddle, cliff: (x, z, nx, nz, y) => saddle.cliff(x, z, nx, nz, y, S.steep) } : saddle;
        for (let i = 0; i < n; i++) { const o = rideStep(h, dt / n, { ...seat, ground: steedOn, fwd: kf - kb, turn: kr - kl, look: heading, gallop: fast, jump: !!kj, pace: dev.speed }); yaw += o.turned; if (o.stopped) out.stopped = o.stopped; if (o.landed) out.landed = o.landed; }
        x = h.x; if (S.hooks) runDown(h, dt, S.hooks); y = h.y + S.eye * h.size + (h.air ? 0 : 0.035 * sin(h.phase * TAU * (abs(h.speed) > 9 ? 1 : 2)) * min(1, abs(h.speed) / 6)); z = h.z; vx = sin(h.yaw) * h.speed; vz = cos(h.yaw) * h.speed; vy = 0; F[WALK] = 1; F[GND] = h.y; wadeWas = 0;
        if (out.stopped && (kf || kb) && performance.now() - horseSaid > 2500) { const why = cityAt(h.x + sin(h.yaw) * 2, h.z + cos(h.yaw) * 2, 1) ? 'It will not go in there' : BALK[out.stopped]; if (why) { horseSaid = performance.now(); player.setStatus(`${S.icon} ${why}`, 1.6); playSfx('snort', 0.8); } }
        if (out.landed > 3) playSfx('land', 0.8); const jar = max(0, (out.landed || 0) - 11) * 9;
        if (lost >= 4 || jar > 1) { hurtHorse(h, max(lost, 0) * 0.6 + jar); if (!mount) { x = F[CX]; y = F[CY]; z = F[CZ]; vx = vz = 0; } }
      } else if (F[WALK] && !chunkAt(F[CX], F[CZ])) {
        vx = vy = vz = 0; x = F[CX]; y = F[CY]; z = F[CZ];
      } else if (ride) { // on a lift of light
        const to = ride.y + EYE, d = to - F[CY], k = 1 - exp(-dt * 6); vx = vz = 0; vy = 0; x = F[CX] + (ride.x - F[CX]) * k; z = F[CZ] + (ride.z - F[CZ]) * k;
        y = F[CY] + clamp(d, -11 * dt, 11 * dt); F[GND] = y - EYE; if (abs(to - y) < 0.02) { y = to; F[GND] = ride.y; ride = null; }
      } else if (F[WALK]) {
        const pond = waterAt(F[CX], F[CZ]), wade = pond ? clamp((pond.level - (F[CY] - EYE)) / AFLOAT, 0, 1) : 0; // how deep you stand in fresh water: 1 is out of your depth
        const sp = (fast ? 9.2 : 4.4) * moveMult * (1 - 0.5 * wade), k = 1 - exp(-dt * 8);
        if (wade > 0.25 && wadeWas <= 0.25 && F[VY] <= 0) playSfx('splash');
        wadeWas = wade;
        if (fast && moving) player.gainSkillXp('athletics', dt * 2.0);
        vx = F[VX] + ((sy * mf + cw * mr) * sp - F[VX]) * k;
        vz = F[VZ] + ((-cw * mf + sy * mr) * sp - F[VZ]) * k;
        if (dodge.on) { vx = dodge.x * (1 - 0.5 * wade); vz = dodge.z * (1 - 0.5 * wade); }
        vy = F[VY];
        x = F[CX] + vx * dt; y = F[CY]; z = F[CZ] + vz * dt;
        if (wade > 0.4) { x += pond.vx * wade * 0.45 * dt; z += pond.vz * wade * 0.45 * dt; } // the current
        if (chunkAt(F[CX], F[CZ]) && !chunkAt(x, z)) { x = F[CX]; z = F[CZ]; }
        { // cliffs are not to be walked up, nor hopped up; what is built against one still is
          const feet = y - EYE, [sx, sz] = upCliff(F[CX], F[CZ], x, z), top = landH(x, z);
          if ((sx !== x || sz !== z) && top > feet - 1.6 && !inCave(x, y, z) && !(top < feet + 0.65 && F[GND] > landH(F[CX], F[CZ]) + 0.25 && buildings.some((b) => hypot(b.x - F[CX], b.z - F[CZ]) < 5))) { x = sx; z = sz; }
        }
        // Allow stepping up ~0.65 m ledges (foundations, stairs, low rocks) and jumping onto taller ledges
        const floorAt = (gx, gz) => { const g = ground(gx, y + 0.2, gz, 14), w = waterAt(gx, gz); return w && g > -1e8 && g < w.level - AFLOAT && y > w.level - 3 ? w.level - AFLOAT : g; }; // you float, head up, where it is deep
        let g = floorAt(x, z);
        const footY = max(F[GND], y - EYE);
        if (g > footY + 0.65 + 1.2 * hypot(x - F[CX], z - F[CZ])) {
          x = F[CX]; z = F[CZ]; vx = vz = 0; g = floorAt(x, z);
        }
        F[GND] = g;
        const lhWalk = landOver(x, y, z);
        if (g > 1e8 && lhWalk > 0.5) {
          // Clipped into a slope/rock/bed — lift cleanly onto the surface instead of dropping underground
          const safeG = max(lhWalk, footY);
          F[GND] = safeG;
          y = safeG + EYE + 0.15;
          vy = 0;
        } else if (g < -1e8 || g > 1e8 || swellY(x, z, F[TIME]) - g > 1.9) {
          if (lhWalk > 0.8) {
            F[GND] = lhWalk;
            y = lhWalk + EYE;
            vy = 0;
          } else {
            F[WALK] = 0;
          }
        } else {
          const tgt = g + EYE;
          if (vy > 0 || y > tgt + 0.4) {
            if ((kj || ku) && vy < -0.4 && player.hasGlider() && player.state.mana > 2) {
              gliding = true;
              vy = max(vy - 16 * dt, -2.2);
              const gSp = 11.5 * moveMult;
              vx = sy * gSp; vz = -cw * gSp;
              x = F[CX] + vx * dt; z = F[CZ] + vz * dt;
              player.state.mana = max(0, player.state.mana - (player.state.research.t3 ? 5.2 : 7.0) * (player.state.augBonuses.gliderMult || 1) * (skb.gliderMpMult || 1) * dt);
              player.state.manaDelay = 0.5;
              player.gainSkillXp('athletics', dt * 3.0);
            } else {
              vy -= 16 * dt;
            }
            y += vy * dt;
            if (y < tgt) { y = tgt; vy = 0; }
          } else {
            y += (tgt - y) * (1 - exp(-dt * (tgt - y > 0.4 ? 5 : 14)));
            if ((ku || kj) && player.consumeJump()) vy = 5.4;
            else vy = 0;
          }
        }
      } else {
        const sp = (fast ? SWIM.fast : SWIM.speed) * (skb.swimSpeedMult || 1), k = 1 - exp(-dt * 4.5), mu = (ku || kj) - kd;
        const w0 = swellY(F[CX], F[CZ], F[TIME]);
        if (moving) player.gainSkillXp('swimming', dt * SWIM.xp * (F[CY] <= w0 + 0.05 ? SWIM.dive : 1)); // more for holding your breath
        const atSurface = F[CY] >= w0 - 0.15 && mu >= 0 && !(mf > 0 && pitch < -0.25);
        const hcp = atSurface ? 1 : cp;
        vx = F[VX] + ((sy * hcp * mf + cw * mr) * sp - F[VX]) * k;
        if (atSurface) {
          // Tread water / swim smoothly along the surface with head above the waves
          vy = ((w0 + 0.65) - F[CY]) * 6;
        } else {
          vy = F[VY] + ((sin(pitch) * mf + mu) * sp - F[VY]) * k;
        }
        vz = F[VZ] + ((-cw * hcp * mf + sy * mr) * sp - F[VZ]) * k;
        x = F[CX] + vx * dt; y = F[CY] + vy * dt; z = F[CZ] + vz * dt;
        if (chunkAt(F[CX], F[CZ]) && !chunkAt(x, z)) { x = F[CX]; z = F[CZ]; }
        const w = swellY(x, z, F[TIME]), top = w + 0.65;
        if (y > top) { y = top; if (vy > 0) vy = 0; }
        if (y < -52) y = -52;
        const g = ground(x, y + 0.6, z, 3);
        if (g > -1e8 && g < 1e8 && w - g < 1.6) { F[WALK] = 1; F[GND] = g; }
      }

      if (touch && !menu && !invOpen && !machOpen && !devOpen) frameTouch(player.getSelectedDef());
      if (!menu) {
        const moored = new Set();
        for (const b of buildings) {
          if (!BOATS[b.type] || b === sailingRaft || hypot(b.x - F[CX], b.z - F[CZ]) > 140) continue;
          if (b.lift) b.lift = max(0, b.lift - dt * 0.6);
          stepBoat(b, dt, F[TIME], landH, 0, boatLevel); moored.add(b.type);
        }
        for (const type of moored) updateBuildingGroupInPlace(type);
        frameSeas(dt);

        const sunFactor = clamp(sin((dayTime - 0.25) * TAU) * 1.4, 0, 1);
        lastGrid = tickFactory(buildings, dt, {
          beltMult: player.state.research.t1 ? 1.45 : 1.0,
          genBonus: player.state.research.t2 ? 20 : 0,
          sunFactor: sunFactor * skyYield(weather.here),
          windFactor: windYield(windStr),
        });
        lastGrid.daylight = sunFactor; frameWorks(dt); parkedHovers(dt); parkedStriders(dt); lastGrid.windMph = round(5 + windStr * 17);
        tickFires(dt); tickBurns(dt); if ((mendT += dt) > 1) { regrow(buildings, mendT); mendT = 0; }
        uploadBeltItems(lastGrid.beltItems);
        hudUI.syncPower(lastGrid);
        if (machOpen) hudUI.syncMachine(lastGrid);

        // Update flying Projectiles (Arrows, Crossbow Bolts, Slugs, Laser/Plasma & Arcane Bolts) & Light Orbs
        const tNow = F[TIME];
        const killDynMob = (dm) => {
          if (getsUp(dm, !isBelow(hereCity, dm.x, dm.y, dm.z) && UB[63] > 0.4 || inLamp(lamps, dm.x, dm.y, dm.z), dm.lastBlow)) { playSfx('whisper', 1.6, [dm.x, dm.y, dm.z]); player.setStatus(`💀 The ${dm.name} gets up again! Fell it in lamplight, or with fire`, 2.5); return; }
          dm.dead = true;
          const near = hypot(dm.x - F[CX], dm.y - F[CY], dm.z - F[CZ]) <= AT_HAND, yours = yourShare(dm) >= FAIR, left = spoils(dm), got = yours || Object.keys(left).length > 0, said = got ? reward(left, dm.x, dm.y, dm.z) : '';
          if (yours) player.gainSkillXp('combat', dm.xp ?? 14);
          playSfx(endSound(dm), 1.3, [dm.x, dm.y, dm.z]); if (near && yours) noRoom(dm);
          if (got && (said || !dm.clutch)) player.showLoot(said ? `${dm.name}: ${said}` : `${dm.name} defeated!`);
          scheduleSave();
        };
        const killFauna = (ch, f) => {
          const [x, y, z] = faunaPos(f, F[TIME]); removeNodeFromChunk(ch, f);
          const left = spoils(f), got = yourShare(f) >= FAIR || Object.keys(left).length > 0, said = got ? reward(left, x, y, z) : '';
          playSfx('drop', 1.3, [x, y, z]);
          if (got) player.showLoot(said ? `${f.name}: ${said}` : 'Inventory full!');
          scheduleSave();
        };
        // what burns, poisons and bleeds goes on hurting
        for (const dm of dynMobs) if (!dm.dead && (dm.hp = max(0, dm.hp - tickStatus(dm, dt))) <= 0) killDynMob(dm);
        for (const [f, ch] of hurting) {
          if (!f.dead && chunks.get(ch.key) === ch) f.hp = max(0, f.hp - tickStatus(f, dt)); else { hurting.delete(f); continue; }
          if (f.hp <= 0) killFauna(ch, f);
          if (f.dead || !Object.keys(f.fx || {}).length) hurting.delete(f);
        }
        for (let i = bolts.length - 1; i >= 0; i--) {
          const b = bolts[i];
          if (b.water) { if (moveWater(b, dt)) bolts.splice(i, 1); continue; }
          if (b.grav) b.vy -= b.grav * dt;
          b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
          b.life -= dt;
          const bird = flocks.onLine([b.x - b.vx * dt, b.y - b.vy * dt, b.z - b.vz * dt], [b.x, b.y, b.z], 0.34);
          if (bird) { shotBird(bird); bolts.splice(i, 1); continue; }
          const small = critters.onLine([b.x - b.vx * dt, b.y - b.vy * dt, b.z - b.vz * dt], [b.x, b.y, b.z], 0.12);
          if (small) { hitCritter(small.q, b.dmg); bolts.splice(i, 1); continue; }
          const steed = horses.onLine([b.x - b.vx * dt, b.y - b.vy * dt, b.z - b.vz * dt], [b.x, b.y, b.z], 0.1);
          if (steed) { if (!steed.h.mine) hurtHorse(steed.h, b.dmg); bolts.splice(i, 1); continue; }
          const walls = hereWalls(), struck = walls && cityStruck(walls, b.x - b.vx * dt, b.y - b.vy * dt, b.z - b.vz * dt, b.x, b.y, b.z, gatesOf(walls)); if (struck) [b.x, b.y, b.z] = struck;
          let hit = !!struck || mazeStruck(b.x - b.vx * dt, b.y - b.vy * dt, b.z - b.vz * dt, b.x, b.y, b.z) !== null || b.life <= 0 || rockD(b.x, b.y, b.z) > 0;
          if (hit) { flocks.startle(b.x, b.y, b.z, 5); critters.startle(b.x, b.y, b.z, 5); horses.startle(b.x, b.z, 9); }
          if (struck) hitGate(cityPartAt(b.x, b.y, b.z), b.dmg, b.dmgType || 'pierce');
          const bType = b.dmgType || 'pierce';
          // 1) Dynamic Mobs (Ring 1–3 raiders, giants, serpents, dragons, bosses)
          if (!hit) {
            for (const dm of dynMobs) {
              if (dm.dead) continue;
              if (hypot(b.x - dm.x, b.z - dm.z) < max(1.1, dm.r * 1.15) && b.y >= dm.y - 0.5 && b.y <= dm.y + dm.h + 0.8) {
                if (dm.special === 'mirror' && !(dm.exposed > 0) && !b.back && shieldOf(dm.yaw, F[CX] - dm.x, F[CZ] - dm.z, dm.swingT > 0) < 1) { // thrown back by the mirror
                  const l = hypot(b.vx, b.vy, b.vz) || 1, v = min(30, l) / l; combatAI.enemyBolts.push({ x: b.x, y: b.y, z: b.z, vx: -b.vx * v, vy: -b.vy * v, vz: -b.vz * v, dmg: min(40, round(b.dmg * 0.5)), dmgType: bType, life: 2, src: 'your own shot, thrown back', mat: 20 });
                  playSfx('glint', 1.4, [b.x, b.y, b.z]); player.setStatus('🪞 Its mirror throws your shot back! Go round it, or strike as it strikes', 2); dm.aggro = true; hit = true; break;
                }
                hit = true;
                const h = strike(dm, b.dmg, bType);
                dm.hp = max(0, dm.hp - h.dmg); shook(dm, h.dmg, SHAKE.shot);
                dm.aggro = true;
                if (b.siphonHp > 0 && h.dmg > 0) player.state.health = min(player.state.maxHealth, player.state.health + b.siphonHp);
                playSfx(struckSound(dm), 1.5, [b.x, b.y, b.z]);
                if (dm.hp <= 0) killDynMob(dm);
                else { const said = hitText(h, bType, h.note); if (said) player.setStatus(`${said} (${ceil(dm.hp)}/${dm.maxHp} HP)`, 1.0); }
                break;
              }
            }
          }
          // 2) Fauna (Wild Turkeys, Deer, Rabbits, Wolves, Leopards, Lizards, Crabs), Spawners & Flying Sky Birds
          if (!hit) {
            const ci = floor(b.x / CHK), cj = floor(b.z / CHK);
            for (let dj = -1; dj <= 1 && !hit; dj++) for (let di = -1; di <= 1 && !hit; di++) {
              const ch = chunks.get(ckey(ci + di, cj + dj));
              if (!ch) continue;
              if (ch.fauna) {
                for (const f of ch.fauna) {
                  if (f.dead || tucked(f) || unseen(f)) continue;
                  const p = faunaPos(f, tNow);
                  if (hypot(b.x - p[0], b.y - p[1], b.z - p[2]) < (HUNTERS[f.kind] || REEFLIFE[f.kind] ? 0.75 : 1.35) * f.sz) {
                    hit = true;
                    const h = strike(f, b.dmg, bType), said = hitText(h, bType, h.note);
                    if (f.fx) hurting.set(f, ch);
                    f.hp = max(0, f.hp - h.dmg); shook(f, h.dmg, SHAKE.shot);
                    if (said) player.setStatus(said, 1.0);
                    if (f.hp > 0) struck(ch, f);
                    if (b.siphonHp > 0) player.state.health = min(player.state.maxHealth, player.state.health + b.siphonHp);
                    playSfx('flesh', 1.5, [b.x, b.y, b.z]);
                    if (f.hp <= 0) {
                      killFauna(ch, f);
                    }
                    break;
                  }
                }
              }
              if (!hit && ch.nodes) {
                for (const nd of ch.nodes) {
                  if (nd.dead || nd.type !== 'spawner') continue;
                  if (hypot(b.x - nd.x, b.z - nd.z) < (nd.r || 2.0) + 0.5 && b.y >= nd.y - 0.5 && b.y <= nd.y + (nd.h || 3.5) + 0.8) {
                    hit = true;
                    combatAI.alertSpawnerPack(nd.id);
                    const h = strike(nd, b.dmg, bType), said = hitText(h, bType);
                    nd.hp = max(0, nd.hp - h.dmg);
                    if (said) player.setStatus(said, 1.0);
                    playSfx('mine', 1.5, [b.x, b.y, b.z]);
                    if (nd.hp <= 0) {
                      removeNodeFromChunk(ch, nd);
                      const said = reward(nd.drops, nd.x, nd.y, nd.z);
                      playSfx('crumble', 1.5, [nd.x, nd.y + 1, nd.z]);
                      player.showLoot(said ? `${nd.name} destroyed: ${said}` : `${nd.name} destroyed!`);
                      scheduleSave();
                    }
                    break;
                  }
                }
              }
              if (!hit && b.y < 1) {
                const l = hypot(b.vx, b.vy, b.vz) || 1, step = l * dt;
                const f = fishOnLine([ch], tNow, [b.x - b.vx * dt, b.y - b.vy * dt, b.z - b.vz * dt], [b.vx / l, b.vy / l, b.vz / l], step, 0.4);
                if (f) { hit = true; landFish(f); }
              }
              // 3) Flying Sky Birds (Gulls, Pelicans, Crows, Ravens, Condors, Hawks, Eagles, Ibis -> Feathers!)
              if (!hit && ch.birdData) {
                for (let sp = 0; sp < ch.birdData.length && !hit; sp++) {
                  const arr = ch.birdData[sp];
                  if (!arr || !arr.length || !ch.birds[sp]?.buf) continue;
                  for (let bi = 0; bi < arr.length; bi += 8) {
                    const at = aloft(arr, sp, bi, tNow); if (!at) continue;
                    const [bx, by, bz] = at, sz = arr[bi + 6];
                    if (hypot(b.x - bx, b.y - by, b.z - bz) < max(2.2, 2.7 * sz)) {
                      hit = true;
                      arr[bi + 6] = 0;
                      Q.writeBuffer(ch.birds[sp].buf, (bi / 8) * 32, ZERO8);
                      const bl = BIRD_LOOT[sp] || BIRD_LOOT[0];
                      const parts = [];
                      const gf = bl.f - player.addItem('feather', bl.f);
                      if (gf > 0) parts.push(`+${gf} ${ITEMS.feather.icon} ${ITEMS.feather.name}`);
                      const gm = bl.m - player.addItem('raw_meat', bl.m);
                      if (gm > 0) parts.push(`+${gm} ${ITEMS.raw_meat.icon} ${ITEMS.raw_meat.name}`);
                      player.gainSkillXp('combat', 6);
                      playSfx('drop', 0.6);
                      player.showLoot(`🪶 Hunted ${bl.name}: ${parts.join(' · ')}`);
                      scheduleSave();
                      break;
                    }
                  }
                }
              }
            }
          }
          // Plasma Cannon AoE Splash on impact
          if (hit && b.splash > 0) {
            for (const dm of dynMobs) {
              if (dm.dead) continue;
              if (hypot(b.x - dm.x, b.z - dm.z) < b.splash) {
                dm.hp = max(0, dm.hp - strike(dm, b.dmg * 0.55, b.dmgType || 'pierce').dmg);
                dm.aggro = true;
                if (dm.hp <= 0) killDynMob(dm);
              }
            }
          }
          if (hit) bolts.splice(i, 1);
        }
        for (let i = lightOrbs.length - 1; i >= 0; i--) {
          lightOrbs[i].life -= dt;
          if (lightOrbs[i].life <= 0) lightOrbs.splice(i, 1);
        }
        orbCount = min(MAX_ORBS, bolts.length + lightOrbs.length + enemyBolts.length + combatAI.motes.length);
        if (orbCount > 0) {
          let k = 0;
          for (let i = 0; i < bolts.length && k < MAX_ORBS; i++, k++) {
            const b = bolts[i], o = k * 12;
            orbData[o] = b.x; orbData[o + 1] = b.y; orbData[o + 2] = b.z; orbData[o + 3] = b.sz || (b.mat === 18 ? 0.65 : 0.85);
            orbData[o + 4] = 0; orbData[o + 5] = 0; orbData[o + 6] = 0; orbData[o + 7] = 1;
            orbData[o + 8] = b.mat || 17; orbData[o + 9] = 0.5; orbData[o + 10] = 1; orbData[o + 11] = 0;
          }
          for (let i = 0; i < enemyBolts.length && k < MAX_ORBS; i++, k++) {
            const eb = enemyBolts[i], o = k * 12;
            orbData[o] = eb.x; orbData[o + 1] = eb.y; orbData[o + 2] = eb.z; orbData[o + 3] = 0.72;
            orbData[o + 4] = 0; orbData[o + 5] = 0; orbData[o + 6] = 0; orbData[o + 7] = 1;
            orbData[o + 8] = eb.mat || 20; orbData[o + 9] = 0.5; orbData[o + 10] = 1; orbData[o + 11] = 0;
          }
          for (let i = 0; i < lightOrbs.length && k < MAX_ORBS; i++, k++) {
            const lo = lightOrbs[i], o = k * 12;
            orbData[o] = lo.x; orbData[o + 1] = lo.y + sin(tNow * 2.5 + i) * 0.12; orbData[o + 2] = lo.z; orbData[o + 3] = 1.15;
            orbData[o + 4] = 0; orbData[o + 5] = 0; orbData[o + 6] = 0; orbData[o + 7] = 1;
            orbData[o + 8] = 17; orbData[o + 9] = 0.5; orbData[o + 10] = 1; orbData[o + 11] = 0;
          }
          for (let i = 0; i < combatAI.motes.length && k < MAX_ORBS; i++, k++) { const p = combatAI.motes[i]; orbData.set([p.x, p.y, p.z, p.sz, 0, 0, 0, 1, p.mat, 0.5, 1, 0], k * 12); } // signs of what is coming (foes.js)
          Q.writeBuffer(orbBuf, 0, orbData.subarray(0, orbCount * 12));
        }

        // Orbiting Autonomous Solaris Drones (for each powered drone_hub: patrol, zap enemies and predators on the hunt, gather silicon/ore)
        droneCount = 0;
        droneGatherT += dt;
        const doGather = droneGatherT >= 7.5;
        if (doGather) droneGatherT = 0;
        for (let bi = 0; bi < buildings.length && droneCount < MAX_DRONES; bi++) {
          const dh = buildings[bi];
          if (dh.type !== 'drone_hub') continue;
          const powered = (lastGrid.nodeGrid?.get(dh.id)?.eff || 0) >= ENOUGH;
          const a = tNow * (powered ? 0.95 : 0.0) + bi * 1.7;
          const rad = powered ? 6.5 : 0.0;
          const dx = dh.x + cos(a) * rad;
          const dy = dh.y + (powered ? 5.2 + sin(tNow * 2.2 + bi) * 0.45 : 0.95);
          const dz = dh.z + sin(a) * rad;
          const q = qAxis(0, 1, 0, -a);
          const o = droneCount * 12;
          droneData[o] = dx; droneData[o + 1] = dy; droneData[o + 2] = dz; droneData[o + 3] = 1;
          droneData[o + 4] = q[0]; droneData[o + 5] = q[1]; droneData[o + 6] = q[2]; droneData[o + 7] = q[3];
          droneData[o + 8] = 18; droneData[o + 9] = 0.5; droneData[o + 10] = 1; droneData[o + 11] = 0;
          droneCount++;
          const dhSt = ensureMachineState(dh);
          if (dhSt.cd > 0) dhSt.cd = max(0, dhSt.cd - dt);
          if (powered && doGather) {
            const gotId = (bi & 1) ? 'ore_copper' : 'silicon';
            dhSt.outBuf[gotId] = min(99, (dhSt.outBuf[gotId] || 0) + 1);
          }
          if (powered && !(dhSt.cd > 0) && fireAt(dx, dy, dz, 34, 0, 80, { life: 0.7, dmg: 55, dmgType: 'electric', mat: 17 })) { playSfx('laser', 1.5, [dx, dy, dz]); dhSt.cd = 0.9; }
        }
        if (droneCount > 0) Q.writeBuffer(droneBuf, 0, droneData.subarray(0, droneCount * 12));

        // Automated Gun Emplacements (turret): powered bunkers shoot enemies, and predators on the hunt, within 28 m
        for (let bi = 0; bi < buildings.length; bi++) {
          const tb = buildings[bi];
          if (tb.type !== 'turret') continue;
          const tbSt = ensureMachineState(tb);
          if (tbSt.cd > 0) tbSt.cd = max(0, tbSt.cd - dt);
          if (tbSt.cd > 0) continue;
          if ((lastGrid.nodeGrid?.get(tb.id)?.eff || 0) < ENOUGH) continue;
          if (fireAt(tb.x, tb.y + 1.65, tb.z, 28, 1.6, 48, { life: 1.0, dmg: 45, dmgType: 'ballistic', mat: 18 })) { playSfx('cannon', 2, [tb.x, tb.y + 1.6, tb.z]); tbSt.cd = 1.1; }
        }

        // Bound Western Ash-Imps orbiting the player & hurling firebolts at enemies, and predators on the hunt
        if (calmTimer > 0) calmTimer = max(0, calmTimer - dt);
        impCount = 0;
        for (let i = imps.length - 1; i >= 0; i--) {
          const im = imps[i];
          im.life -= dt;
          if (im.life <= 0) { imps.splice(i, 1); continue; }
          if (im.cd > 0) im.cd -= dt;
          const a = tNow * 1.9 + im.phase;
          const ix = F[CX] + cos(a) * 2.4;
          const iy = F[CY] + 0.5 + sin(tNow * 3.5 + i) * 0.3;
          const iz = F[CZ] + sin(a) * 2.4;
          const q = qAxis(0, 1, 0, -a);
          const o = impCount * 12;
          impData[o] = ix; impData[o + 1] = iy; impData[o + 2] = iz; impData[o + 3] = 1;
          impData[o + 4] = q[0]; impData[o + 5] = q[1]; impData[o + 6] = q[2]; impData[o + 7] = q[3];
          impData[o + 8] = 18; impData[o + 9] = 0.5; impData[o + 10] = 1; impData[o + 11] = 0;
          impCount++;
          if (im.cd <= 0 && fireAt(ix, iy, iz, 26, 0, 38, { life: 1.0, dmg: 38, dmgType: 'fire', mat: 18 })) { playSfx('bolt', 1.2, [ix, iy, iz]); im.cd = 1.1; }
        }
        if (impCount > 0) Q.writeBuffer(impBuf, 0, impData.subarray(0, impCount * 12));

        // Predator AI: Aggro, Pack Alert, Active Chase, Crouch Telegraph & Leaping Lunge Attack
        let inSanctuary = false;
        for (let i = 0; i < buildings.length; i++) {
          const b = buildings[i];
          if (b.type === 'sanctuary' && hypot(F[CX] - b.x, F[CY] - b.y, F[CZ] - b.z) <= 20) {
            inSanctuary = true;
            player.state.health = min(player.state.maxHealth, player.state.health + 6 * dt);
            player.state.mana = min(player.state.maxMana, player.state.mana + 12 * dt);
            break;
          }
        }
        if (predAtkCd > 0) predAtkCd = max(0, predAtkCd - dt);
        const canAggro = (!sailingRaft || crewed()) && !drivingTank && !invOpen && !machOpen && calmTimer <= 0 && !inSanctuary && !dev.fly && !dev.god && (landOver(F[CX], F[CY], F[CZ]) > -0.35 || crewed() || isBelow(hereCity, F[CX], F[CY] - EYE, F[CZ])); // nothing that walks the land can get at you in a sea cave
        const ciP = floor(F[CX] / CHK), cjP = floor(F[CZ] / CHK);
        const isNightPred = dayTime < 0.25 || dayTime > 0.73;
        // Dynamic Spawners, Solitary Roamers, Mob Subtype AI & Enemy Bolts
        combatAI.tick({ dt, tNow, loud: mount?.kind === 'bike' ? loudness(mount) : 1, px: F[CX], py: F[CY], pz: F[CZ], vx: F[VX], vz: F[VZ], shaded, canAggro, fx: F[FX], fz: F[FZ], ciP, cjP, chunks, ckey,
          dark: isNightPred, lit: torchAt.on, lures: [...lightOrbs, ...buildings.filter((b) => b.type === 'campfire' && !b.out)] });
        frameCity(dt); frameOut(dt); frameRaids(); frameDoze(dt);
        frameHunters(dt, !sailingRaft && !drivingTank && !invOpen && !machOpen && calmTimer <= 0 && !inSanctuary && !dev.fly && !dev.noclip && !dev.god && F[CY] - EYE < -0.9 && !waterAt(F[CX], F[CZ]));
        frameReef(dt, !dev.god && F[CY] - EYE < -0.9 && !inSanctuary && calmTimer <= 0 && !invOpen && !machOpen);
        framePrey(dt, !dev.fly && !dev.noclip && !drivingTank, canAggro);
        nearPreds.length = 0;
        for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
          const ch = chunks.get(ckey(ciP + di, cjP + dj));
          if (!ch || !ch.fauna) continue;
          for (const f of ch.fauna) {
            if (f.dead || unseen(f)) continue;
            if (f.kind === 'wolf' || f.kind === 'leopard' || (f.kind === 'coconutCrab' && isNightPred)) nearPreds.push([ch, f]);
          }
        }
        packs.tick(dt); { // wolves and lions: whose turn it is
          const by = new Map(), l = hypot(F[FX], F[FZ]) || 1;
          for (const [ch, f] of nearPreds) { if (f.cowed > 0) f.cowed -= dt; if (!f.pack || f.hp <= 0) continue; if (!by.has(f.pack)) by.set(f.pack, []); const p = f.ai || f; by.get(f.pack).push({ m: f, ch, x: p.x ?? f.ax, z: p.z ?? f.az }); }
          for (const [k, all] of by) { const after = all.filter(({ m }) => hunting(m) && !(m.foe && m.foeT > 0)); if (after.length && packs.step(k, all, after, { x: F[CX], z: F[CZ], fx: F[FX] / l, fz: F[FZ] / l }, dt)) { packBreaks(all[0].m, [all[0].x, F[CY], all[0].z]); for (const { m } of all) if (m.ai && !(m.calm > 0)) m.ai.state = 'return'; } }
        }
        const startAggro = (f, state = 'chase') => {
          if (f.ai) { f.ai.state = state; return; }
          const p = faunaPos(f, tNow);
          const ang = atan2(F[CZ] - p[2], F[CX] - p[0]);
          f.ai = { state, x: p[0], y: p[1] - midY(f), z: p[2], yaw: ang, timer: 0, lungeT: 0, didHit: false, gait: 2.2, walked: 0, rear: 0 };
          if (predAtkCd <= 0 && state === 'chase') { playSfx(HUNT[f.kind] || 'growl', 1.2, p); predAtkCd = 0.65; }
        };
        wilds.length = 0;
        for (const [ch, f] of nearPreds) { const p = faunaPos(f, tNow), w = (f.asFoe ||= { r: 0.6, wild: f }); w.x = p[0]; w.y = p[1] - midY(f); w.z = p[2]; w.dead = f.dead; w.ch = ch; wilds.push(w); }
        if ((quarrelT -= dt) <= 0) {
          quarrelT = 0.3; const about = [], add = (m, foe, roused, asleep) => { const dP = hypot(foe.x - F[CX], foe.z - F[CZ]); if (dP < BRAWL + 15) about.push({ m, foe, x: foe.x, z: foe.z, dP, roused, asleep }); };
          for (const m of dynMobs) if (!m.dead && m.hp > 0 && !m.hidden && !(m.sunk > 0.5) && !apart(m)) add(m, m, m.aggro || !!m.foe, false);
          for (const w of wilds) if (w.wild.hp > 0) add(w.wild, w, hunting(w.wild), !w.wild.ai);
          for (const f of quarrel(about, 0.3)) { startAggro(f); f.ai.brawl = true; }
          const a = about.find(({ m }) => m.foe && m.foe.type !== 'pet' && m.foeT > 0); if (a && tNow > brawlT) { brawlT = tNow + 90; player.setStatus(`⚔️ ${a.m.name} and ${(a.m.foe.wild || a.m.foe).name} turn on each other!`, 2.4); }
        }
        framePets(dt, (foe, n, p) => {
          const f = foe.wild, m = f || foe; m.hp = max(0, m.hp - strike(m, n, FAUNA[p.kind].atk).dmg); playSfx('bite', 1.2, [p.x, p.y + 0.5, p.z]);
          if (f) { turnOn(f, p, 5); if (m.fx) hurting.set(f, foe.ch); if (m.hp <= 0) killFauna(foe.ch, f); } else { m.aggro ||= !m.raid; turnOn(m, p, 3); if (m.hp <= 0) killDynMob(m); }
          if (m.hp <= 0) { foe.dead = true; pets.won(p); }
        });
        const time = dt, goHome = (ch, f) => { // back on its rounds
          f.ai = null;
          const gpuBuf = f.kind === 'wolf' ? ch.wolves?.buf : f.kind === 'coconutCrab' ? ch.coconutCrabs?.buf : ch.leopards?.buf;
          if (gpuBuf) {
            PRED_INST[0] = f.ax; PRED_INST[1] = 0; PRED_INST[2] = f.az; PRED_INST[3] = f.R;
            PRED_INST[4] = f.ph; PRED_INST[5] = f.spd; PRED_INST[6] = f.sz; PRED_INST[7] = f.sd;
            Q.writeBuffer(gpuBuf, f.instIdx * 32, PRED_INST);
            herdOf(ch, f).data.set(PRED_INST, f.instIdx * 8);
          }
        };
        for (const [ch, f] of nearPreds) {
          if (f.dead) continue;
          const dt = time * paceOf(f);
          const lone = f.kind === 'leopard' && !f.pack; if (lone && f.shy > 0) f.shy -= dt;
          if (f.calm > 0 && f.ai) { f.calm -= dt; f.ai.state = f.calm > 0 ? 'calm' : 'chase'; f.ai.gait = 0; f.ai.lungeT = 0; } // busy with what you gave it
          let px, pz;
          if (f.ai) {
            px = f.ai.x; pz = f.ai.z;
          } else {
            const ax = f.ax - F[CX], az = f.az - F[CZ];
            const maxA = (f.hp < f.maxHp ? 42 : lone ? AMBUSH.see : 22) + (f.R || 0) + 2;
            if (ax * ax + az * az > maxA * maxA) continue;
            const p = faunaPos(f, tNow);
            px = p[0]; pz = p[2];
          }
          const dPlayer = hypot(F[CX] - px, F[CZ] - pz);
          const aggroR = f.hp < f.maxHp ? 42 : 22;
          if (!f.ai && lone) { // alone: ambush.js
            const hurt = f.hp < (f.atRest ?? f.maxHp); f.atRest = f.hp;
            if (canAggro && (hurt || (dPlayer < AMBUSH.see && !(f.shy > 0)))) startAggro(f, hurt ? 'flee' : 'stalk'); else continue;
          }
          if (!f.ai) {
            if (canAggro && dPlayer < aggroR && !(f.cowed > 0)) {
              startAggro(f);
              // Pack alert: nearby packmates within 18 m join the hunt
              for (const [, ally] of nearPreds) {
                if (ally !== f && !ally.ai && ally.kind === f.kind && ally.pack === f.pack && !(ally.cowed > 0)) {
                  const ap = faunaPos(ally, tNow);
                  if (hypot(ap[0] - px, ap[2] - pz) < 18) startAggro(ally);
                }
              }
            }
            continue;
          }
          const ai = f.ai;
          const dHome = hypot(ai.x - f.ax, ai.z - f.az);
          const breed = breedOf(f.kind, f.sd), runSpd = f.kind === 'leopard' ? 8.2 : f.kind === 'coconutCrab' ? 5.4 : 6.8;
          const steerToward = (tx, tz, sp, turnRate = 6.5) => {
            const want = atan2(tz - ai.z, tx - ai.x);
            let diff = ((want - ai.yaw + PI * 3) % TAU) - PI;
            ai.yaw += clamp(diff, -turnRate * dt, turnRate * dt);
            const nx = ai.x + cos(ai.yaw) * sp * dt;
            const nz = ai.z + sin(ai.yaw) * sp * dt;
            const nh = footing(nx, nz);
            if (nh > -0.35) { [ai.x, ai.z] = stopAt(buildings, ai.x, ai.y, ai.z, nx, nz, 0.45); ai.y = nh; }
          };

          const wasX = ai.x, wasZ = ai.z;
          const prey = quarry(f, ai.x, ai.z, dt, 14), qx = prey ? prey.x : F[CX], qz = prey ? prey.z : F[CZ], keen = !!prey || canAggro; // you, or the animal of yours that bit it
          const dPrey = prey ? hypot(qx - ai.x, qz - ai.z) : dPlayer;
          if (lone && prey && !['chase', 'telegraph', 'lunge', 'recover'].includes(ai.state)) ai.state = 'chase';
          if (f.reel > 0) { f.reel -= dt; ai.gait = 0; ai.lungeT = 0; if (f.reel <= 0 && !lone) { ai.state = 'recover'; ai.timer = 0.4; } // it can do nothing
          } else if (lone && !prey) {
            const did = stepAmbush(f, ai, { dt, x: F[CX], z: F[CZ], fx: F[FX], fz: F[FZ], vx: F[VX], vz: F[VZ], bold: canAggro, level: abs(F[CY] - EYE - ai.y) < 3.5, home: dHome, rnd: Math.random,
              shut: () => between(buildings, ai.x, ai.y + 0.8, ai.z, F[CX], F[CY] - 0.3, F[CZ]) || mazeStruck(ai.x, ai.y + 0.8, ai.z, F[CX], F[CY] - 0.3, F[CZ]) !== null,
              steer: (x, z, sp, turn) => steerToward(x ?? f.ax, z ?? f.az, sp, turn), leap: (m) => { const nx = ai.x + cos(ai.yaw) * m, nz = ai.z + sin(ai.yaw) * m, h = footing(nx, nz); if (h > -0.35) { [ai.x, ai.z] = stopAt(buildings, ai.x, ai.y, ai.z, nx, nz, 0.45); ai.y = h; } } });
            if (did === 'growl') playSfx('growl', 1.4, [ai.x, ai.y + 0.6, ai.z]);
            else if (did === 'hit') { playSfx('bite', 1.3, [ai.x, ai.y + 0.6, ai.z]); if (struckYou(ai.swipe ? breed.swipe : breed.dmg, (n) => `${f.name} ${ai.swipe ? 'clawed' : 'sprang on'} you! (-${n} HP)`, FAUNA.leopard.atk, ai, f)) playSfx('hurt'); }
            else if (did === 'home') { f.shy = AMBUSH.shy; f.atRest = f.hp; goHome(ch, f); continue; }
          } else if (ai.state === 'chase') {
            ai.lungeT = 0; ai.gait = 2.2; if (prey || dPlayer < aggroR) ai.brawl = ai.brawl && !!prey;
            if (!keen || dPrey > 48 || dHome > 68 || (ai.brawl && !prey)) { // or it was only the other it was after
              ai.state = 'return';
            } else if (!prey && f.pack && f.order?.go === 'round') { // it is another's turn: round you
              const d = hypot(f.order.x - ai.x, f.order.z - ai.z); ai.gait = d > 2 ? 1.8 : 0.9; if (d > 0.5) steerToward(f.order.x, f.order.z, min(runSpd, 1.5 + d * 1.6), 7); else ai.gait = 0;
            } else if (dPrey <= 3.8) {
              ai.state = 'telegraph';
              ai.timer = 0.35;
              ai.gait = 0;
              ai.yaw = atan2(qz - ai.z, qx - ai.x);
            } else {
              steerToward(qx, qz, runSpd, 7.0);
            }
          } else if (ai.state === 'telegraph') {
            ai.gait = 0; ai.lungeT = 0;
            ai.yaw = atan2(qz - ai.z, qx - ai.x);
            ai.timer -= dt;
            if (!keen) ai.state = 'return';
            else if (ai.timer <= 0) {
              ai.state = 'lunge';
              ai.timer = 0.42;
              ai.didHit = false;
              playSfx('bite', 1.3, [ai.x, ai.y + 0.6, ai.z]);
            }
          } else if (ai.state === 'lunge') {
            ai.timer -= dt;
            ai.lungeT = clamp(1 - ai.timer / 0.42, 0, 1);
            ai.gait = 2.4;
            const nx = ai.x + cos(ai.yaw) * 8.6 * dt;
            const nz = ai.z + sin(ai.yaw) * 8.6 * dt;
            if (landH(nx, nz) > -0.35) [ai.x, ai.z] = stopAt(buildings, ai.x, ai.y, ai.z, nx, nz, 0.45);
            if (!ai.didHit && ai.lungeT >= 0.35 && keen && hypot(qx - ai.x, qz - ai.z) < 2.8 && (prey || !outOfReach(F[CY] - EYE, ai.y)) && !between(buildings, ai.x, ai.y + 0.8, ai.z, qx, prey ? prey.y + 0.6 : F[CY] - 0.3, qz)) {
              ai.didHit = true;
              const dmg = breed?.swipe || breed?.dmg || 12; f.landed = true;
              if (prey) foeHurt(prey, dmg, f.asFoe, FAUNA[f.kind].atk); else if (struckYou(dmg, (n) => `${f.name} lunged! (-${n} HP)`, FAUNA[f.kind].atk, ai, f)) playSfx('hurt'); else { ai.state = 'recover'; ai.timer = 2; } // turned aside
            }
            if (ai.timer <= 0) {
              ai.state = 'recover';
              ai.timer = 0.95;
              ai.lungeT = 0; f.landed = true;
            }
          } else if (ai.state === 'recover') {
            ai.lungeT = 0; ai.gait = 1.0;
            ai.timer -= dt;
            // Brief circling recovery before next chase/lunge
            const sideA = atan2(qz - ai.z, qx - ai.x) + (f.sd % 1 > 0.5 ? 1.15 : -1.15);
            steerToward(ai.x + cos(sideA) * 4, ai.z + sin(sideA) * 4, 3.0, 5.0);
            if (!keen) ai.state = 'return';
            else if (ai.timer <= 0) ai.state = 'chase';
          } else if (ai.state === 'return') {
            ai.lungeT = 0; ai.gait = 1.1;
            if (f.cowed > PACK.cowed - PACK.runs && dPlayer < 45) { // away from you first, and only then home
              const lame = f.hp <= f.maxHp * 0.5; ai.gait = lame ? 1.1 : 2.2; steerToward(ai.x * 2 - F[CX], ai.z * 2 - F[CZ], lame ? 4 : 7.5, 7);
            } else if (canAggro && dPlayer < 16 && dHome < 42 && !(f.cowed > 0)) {
              ai.state = 'chase';
            } else if (dHome < 4.5) {
              // Seamlessly restore GPU patrol loop
              goHome(ch, f);
              continue;
            } else {
              steerToward(f.ax, f.az, 4.5, 4.5);
            }
          }

          ai.walked += hypot(ai.x - wasX, ai.z - wasZ);

          // Upload live AI pose into GPU instance buffer (R < 0 signals AI mode in vsPredator)
          const gpuBuf = f.kind === 'wolf' ? ch.wolves?.buf : f.kind === 'coconutCrab' ? ch.coconutCrabs?.buf : ch.leopards?.buf;
          if (gpuBuf && f.ai) {
            PRED_INST[0] = ai.x;
            PRED_INST[1] = 0;
            PRED_INST[2] = ai.z;
            PRED_INST[3] = -1.0 - ai.lungeT;
            PRED_INST[4] = ai.yaw;
            PRED_INST[5] = ai.gait;
            PRED_INST[6] = f.sz;
            PRED_INST[7] = f.sd;
            if (f.kind === 'coconutCrab') {
              // its legs follow the distance walked; it rears up with spread claws when close, most of all before a lunge
              const want = ai.state === 'telegraph' || ai.state === 'lunge' ? 1 : ai.state === 'return' ? 0 : dPlayer < 9 ? 0.45 : 0.15;
              ai.rear += (want - ai.rear) * (1 - exp(-dt * 9));
              PRED_INST[1] = ai.walked; PRED_INST[5] = ai.rear;
            }
            herdOf(ch, f).data.set(PRED_INST, f.instIdx * 8);
            Q.writeBuffer(gpuBuf, f.instIdx * 32, PRED_INST);
          }
        }
        // Compute live Tech vs. Magic Resonance (hotbar + upgrades + augments + nearby buildings, dampened by Faraday Shield Walls)
        let nearT = 0, nearM = 0, hasFaraday = false;
        for (let i = 0; i < buildings.length; i++) {
          const b = buildings[i];
          const d = hypot(F[CX] - b.x, F[CY] - b.y, F[CZ] - b.z);
          if (d <= 10 && b.type === 'faraday_wall') hasFaraday = true;
          if (d > 14) continue;
          if (b.type === 'generator' || b.type === 'miner' || b.type === 'smelter' || b.type === 'assembler' || b.type in TOOLS) nearT = min(nearT + 1.2, 4.0);
          else if (b.type === 'spire') nearM = min(nearM + 1.5, 4.0);
        }
        if (hasFaraday) { nearT *= 0.35; nearM *= 0.35; }
        const res = player.computeResonance(nearT, nearM);
        hudUI.syncResonance(res);

        // Wireless Mana Spire aura: +18 MP/s recharge when standing within 16 m of any Spire
        for (let i = 0; i < buildings.length; i++) {
          const b = buildings[i];
          if (b.type === 'spire' && hypot(F[CX] - b.x, F[CY] - b.y, F[CZ] - b.z) <= 16.0) {
            player.state.mana = min(player.state.maxMana, player.state.mana + 18 * dt);
            break;
          }
        }
        // Safe respawn if HP drops to 0 (predators or drowning)
        if (player.state.health <= 0) {
          sailingRaft = null; drivingTank = null; offMount(); raftSpeed = 0; tankSpeed = 0;
          calmTimer = 3.5; // brief respawn grace while chunks settle
          passNight();
          player.state.fed = max(player.state.fed, FED.respawn); player.state.starve = 0;
          player.state.wet = max(player.state.wet, WET.respawn); player.state.parch = 0;
          player.state.health = player.state.maxHealth; player.state.fx = {};
          player.state.stamina = player.state.maxStamina;
          player.state.mana = player.state.maxMana;
          player.state.oxygen = player.state.maxOxygen;
          const woke = wakeIn(player.state.beds, [...buildings, ...cityBeds(), ...outBeds()], (b) => blaze.near(b.x, b.z, 25)), { bed } = woke;
          player.state.beds = woke.beds; ride = null;
          if (bed) {
            const baseY = max(bed.y + 0.6, landOver(bed.x, bed.y + 1.6, bed.z), 1.5);
            F[CX] = bed.x; F[CY] = baseY + EYE + 0.35; F[CZ] = bed.z;
            F[WALK] = 1; F[GND] = baseY;
            F[VX] = F[VY] = F[VZ] = 0;
          } else {
            F[CX] = SPAWN_XZ[0]; F[CZ] = SPAWN_XZ[1];
            const gy = landH(SPAWN_XZ[0], SPAWN_XZ[1]);
            const baseY = max(gy, 1.5);
            F[CY] = baseY + EYE + 0.35; F[WALK] = 1; F[GND] = baseY;
            F[VX] = F[VY] = F[VZ] = 0;
          }
          x = F[CX]; y = F[CY]; z = F[CZ]; vx = vy = vz = 0; // or the step taken before dying would carry you straight back
          player.showLoot(`${wakeText(woke)} at Dawn`, 3); scheduleSave();
        }
      }

      if (!menu && !invOpen && !machOpen && !devOpen) {
        if (!dev.fly && !dev.noclip && !sailingRaft && !drivingTank && !mount) {
          const lhSafe = landOver(F[CX], F[CY], F[CZ]);
          if (lhSafe > 0.8 && F[CY] < lhSafe + 0.35) {
            F[CY] = lhSafe + EYE;
            F[VY] = 0;
            F[WALK] = 1;
            F[GND] = lhSafe;
          }
        }
        frameSteps(dt);
        const submerged = !F[WALK] && !sailingRaft && !dev.fly && F[CY] <= swellY(F[CX], F[CZ], F[TIME]) + 0.05;
        if (wadeWas > 0.25 || F[CY] < 1) cure(player.state, ['burn']); // water puts you out
        player.tick(dt, {
          sprinting: Boolean(F[WALK] && wantFast && !sailingRaft && !mount && !dev.fly),
          swimmingFast: Boolean(!F[WALK] && wantFast),
          moving,
          inWater: submerged,
          heat: heatAt(F[CX], F[CZ]),
          thirstK: mount && !mount.b ? sortOf(mount).thirst : 1, // a camel carries you slowly past the wells
        });
        raycastNodes();
        updateBuildPreview();
        const selDef = player.getSelectedDef(); let mending;
        if (drivingTank) {
          hudUI.syncActionHint(`🚜 ARMORED TANK · ${abs(tankSpeed).toFixed(1)} m/s · [W/S] Drive · [A/D] Steer · [LMB] Cannon (160 dmg) · [E] Exit`);
        } else if (sailingRaft) {
          const sName = ['REEFED', 'LOW SAIL', 'HALF SAIL', 'FULL SAIL'][sailingRaft.sail || 0];
          let wDeg = (windAngle * 180 / PI) % 360; if (wDeg < 0) wDeg += 360;
          const wDir = COMPASS[round(wDeg / 45) % 8];
          const ctrl = (sailingRaft.sail || 0) === 0 ? '[W/S] Row Fwd/Back · [SPACE] Raise Sail' : '[SPACE] Sail · [A/D] Steer';
          if (BOATS[sailingRaft.type].paddled) hudUI.syncActionHint(`🛶 CANOE · ${hypot(F[VX], F[VZ]).toFixed(1)} m/s · [W/S] Paddle · [A/D] Steer · [E] Get Out · [R] Pick Up`);
          else hudUI.syncActionHint(`${PIECE_MAP[sailingRaft.type].icon} ${sName} · ${abs(raftSpeed).toFixed(1)} m/s · 🌬 Wind ${wDir} (${sailWindLbl}) · ${ctrl} · [E] Disembark`);
        } else if (mount?.kind === 'carpet') {
          const n = player.countItem('spirit_dew'), over = max(0, mount.over - CARPET.low);
          hudUI.syncActionHint(`🧞 ${round(abs(mount.speed) * 3.6)} km/h · ${round(over)} m up · Dew ${n}${dewOf(mount.b) > 0 ? ` + ${round(dewOf(mount.b) * 100)}%` : ''}${grounded(mount) ? ' · Soaked' : mount.soak > 0.12 ? ' · Getting wet' : ''} · ${mob ? '' : '[SHIFT] Faster · '}[E] ${over > 0.5 ? (mount.down ? 'Stay Up' : 'Land') : 'Get Off'}`);
        } else if (mount?.kind === 'strider') {
          hudUI.syncActionHint(`🕷️ ${round(abs(mount.speed) * 3.6)} km/h · Mana ${round(player.state.mana)}${strideDry ? ' · Crawling' : mount.nose > 0.5 ? ' · Climbing' : ''} · ${mob ? '' : '[SHIFT] Run · '}[E] Get Down`);
        } else if (mount?.kind === 'hover') {
          hudUI.syncActionHint(`🛸 ${round(abs(mount.speed) * 3.6)} km/h · Charge ${round(charge(mount.b) * 100)}%${weather.here.storm > 0.3 ? ' · Storm' : ''} · ${mob ? '' : '[SHIFT] Full Power · '}[E] Get Out`);
        } else if (mount?.kind === 'bike') {
          hudUI.syncActionHint(`🏍️ ${round(abs(mount.speed) * 3.6)} km/h · Coal ${lumps(mount.b).toFixed(1)}${bikeThick ? ' · Undergrowth' : bikeOn === 'step_snow' ? ' · Snow' : bikeOn === 'step_sand' ? ' · Loose sand' : ''} · ${mob ? '' : '[SHIFT] Full Throttle · '}[E] Get Off`);
        } else if (mount) {
          hudUI.syncActionHint(`${sortOf(mount).icon} ${mount.name.toUpperCase()} · ${abs(mount.speed).toFixed(1)} m/s · Breath ${round(mount.wind * 100)}%${mount.fed < 0.2 ? ` · ${mount.fed <= 0.02 ? 'Too hungry to gallop' : 'Hungry'}` : ''} · ${mob ? '' : '[SHIFT] Gallop · [SPACE] Jump · '}[E] Get Down`);
        } else if (gliding) {
          hudUI.syncActionHint('🪂 Mana Gliding · Release [SPACE] to drop');
        } else if (selDef?.kind === 'coat') {
          hudUI.syncActionHint(`${selDef.icon} ${selDef.name} · [LMB] Put on your armor`);
        } else if (selDef?.kind === 'oil') {
          hudUI.syncActionHint(`${selDef.icon} ${selDef.name} · [LMB] Put on your weapon`);
        } else if (selDef?.ammoType) {
          const bestA = ammoFor(selDef, selDef.ammoType);
          const cntA = player.countAmmoType(selDef.ammoType);
          const aLbl = bestA ? `${bestA.icon} ${bestA.name} · ${DMG_TYPE_META[bestA.dmgType || selDef.dmgType || 'pierce'].label} (${dev.god || dev.creative ? '∞' : `×${cntA}`})` : '⚠ No Ammo';
          hudUI.syncActionHint(`${selDef.icon} ${selDef.name} · ${aLbl} · [LMB] Shoot`);
        } else if (selDef?.kind === 'build' && (mending = aimedPiece()) && soundness(mending) < 1) {
          hudUI.syncActionHint(`🔨 ${matOf(mending).name} ${PIECE_MAP[mending.type].name} ${ceil(hpOf(mending))}/${matOf(mending).hp} HP · [E] Repair (${priceOf(repairCost(mending))})`);
        } else if (selDef?.kind === 'wand') {
          const c = Math.round((selDef.mpCost || 7) * (player.state.research.t3 ? 0.75 : 1));
          hudUI.syncActionHint(`${selDef.icon} ${selDef.name} (${c} MP${selDef.siphonHp ? ` · +${selDef.siphonHp} HP/hit` : ''}) · [LMB] Cast`);
        } else if (selDef?.kind === 'mana') {
          const sp = player.getActiveSpell();
          const c = Math.round(sp.cost * (player.state.research.t3 ? 0.75 : 1));
          hudUI.syncActionHint(`${sp.icon} ${sp.name} (${c} MP) · [LMB] Cast · [R] Switch`);
        } else {
          const st = player.state, fl = st.carry.drink, dry = !aimTarget && (st.wet < WET.full - 30 || (fl && fl.water < ITEMS[fl.id].sips));
          hudUI.syncActionHint(!aimTarget && hulkUnder() && shipNear() ? '⛵ [E] Back to Your Boat' : dry && aimWater() === 'fresh' ? `💧 [E] Drink${fl && fl.water < ITEMS[fl.id].sips ? ' and fill your flask' : ''}` : '');
        }
        hudUI.sync();
      }
      if (!menu && dev.debug) {
        const card = cardinalAt(F[CX], F[CZ]);
        const fl = [dev.creative && 'CREATIVE', dev.fly && 'FLY', dev.noclip && 'NOCLIP', dev.god && 'GOD', dev.speed !== 1 && `${dev.speed}x`].filter(Boolean).join(' ');
        devCon.syncDebug(`XYZ ${F[CX].toFixed(1)}, ${F[CY].toFixed(1)}, ${F[CZ].toFixed(1)} · ${regionName(F[CX], F[CZ])}\nRing ${card.ring} (${round(card.dist)}m) · N:${(card.wN * 100) | 0} S:${(card.wS * 100) | 0} E:${(card.wE * 100) | 0} W:${(card.wW * 100) | 0} WZ:${(card.warZone * 100) | 0} · ${fl || 'SURVIVAL'}`);
      } else {
        devCon.syncDebug('');
      }

      F[YAW] = yaw; F[PIT] = pitch; F[VX] = vx; F[VY] = vy; F[VZ] = vz;
      F[MX] = x - F[CX]; F[MY] = y - F[CY]; F[MZ] = z - F[CZ];
      if (!sailingRaft && !drivingTank && !mount && !dev.noclip && !ride) collide();
      else { F[CX] = x; F[CY] = y; F[CZ] = z; }

      // Update first-person held tool / weapon viewmodel AFTER camera & collision (zero 1-frame lag)
      vmDraw.length = 0; torchAt.on = false;
      if (!menu && !drivingTank && !sailingRaft && !glassUp) {
        const def = player.getSelectedDef();
        const hid = def?.id || 'hands';
        if (hid !== vmLastId) { vmLastId = hid; vmEquip = 1.0; vmSwing = 0; }
        if (vmEquip > 0) vmEquip = max(0, vmEquip - dt * 5.2);
        if (vmSwing > 0) {
          vmSwing += dt / vmDur;
          if (vmSwing >= 1.0) vmSwing = 0;
        }
        const bobTgt = (moving && F[WALK]) ? (fast ? 1.0 : 0.55) : 0;
        vmBobAmp += (bobTgt - vmBobAmp) * (1 - exp(-dt * 10));
        vmBob += dt * (fast ? 11.5 : 7.5) * (0.25 + 0.75 * vmBobAmp);

        const cfg = vmConfig(def);
        let lx = cfg.off[0], ly = cfg.off[1], lz = cfg.off[2];
        let lp = cfg.rot[0], lyw = cfg.rot[1], lr = cfg.rot[2];

        const tB = F[TIME];
        lx += cos(vmBob) * 0.012 * vmBobAmp;
        ly += abs(sin(vmBob)) * 0.014 * vmBobAmp + sin(tB * 2.1) * 0.004 - vmEquip * vmEquip * 0.18;
        lp -= vmEquip * vmEquip * 0.55;
        if (dodge.on) { const u = sin(dodge.part * PI); ly -= 0.07 * u; lr += 0.25 * u; }

        vmGuard += ((guard.up ? 1 : 0) - vmGuard) * (1 - exp(-dt * 22)); vmParry = max(0, vmParry - dt * 4);
        const shield = !def?.twoHanded && VM_SHIELD[player.state.augments.offhand];
        if (vmGuard > 0.01) { const g = vmGuard * (shield ? 0.25 : 1), j = vmParry * vmParry; lx -= 0.15 * g; ly += (0.07 + 0.03 * j) * g; lz -= (0.02 + 0.10 * j) * g; lp += 0.12 * g; lyw += 0.30 * g; lr += (0.95 - 0.5 * j) * g; } // held across you
        if (vmSwing > 0) {
          const p = vmSwing;
          if (vmStyle === 'chop') {
            if (p < 0.24) {
              const u = sstep(0, 0.24, p);
              lx += 0.07 * u; ly += 0.09 * u; lz += 0.04 * u;
              lp += 0.48 * u; lyw -= 0.28 * u; lr -= 0.36 * u;
            } else if (p < 0.54) {
              const u = sstep(0.24, 0.54, p);
              lx += mix(0.07, -0.22, u); ly += mix(0.09, -0.13, u); lz += mix(0.04, -0.14, u);
              lp += mix(0.48, -1.22, u); lyw += mix(-0.28, 0.68, u); lr += mix(-0.36, 0.88, u);
            } else {
              const u = sstep(0.54, 1.0, p);
              lx += -0.22 * (1 - u); ly += -0.13 * (1 - u); lz += -0.14 * (1 - u);
              lp += -1.22 * (1 - u); lyw += 0.68 * (1 - u); lr += 0.88 * (1 - u);
            }
          } else if (vmStyle === 'mine') {
            if (p < 0.26) {
              const u = sstep(0, 0.26, p);
              ly += 0.12 * u; lz += 0.04 * u;
              lp += 0.66 * u;
            } else if (p < 0.52) {
              const u = sstep(0.26, 0.52, p);
              ly += mix(0.12, -0.14, u); lz += mix(0.04, -0.13, u);
              lp += mix(0.66, -1.32, u); lr += 0.16 * u;
            } else {
              const u = sstep(0.52, 1.0, p);
              ly += -0.14 * (1 - u); lz += -0.13 * (1 - u);
              lp += -1.32 * (1 - u); lr += 0.16 * (1 - u);
            }
          } else if (vmStyle === 'slash') {
            if (p < 0.22) {
              const u = sstep(0, 0.22, p);
              lx += 0.11 * u; ly += 0.06 * u; lz += 0.03 * u;
              lp += 0.24 * u; lyw -= 0.52 * u; lr -= 0.52 * u;
            } else if (p < 0.50) {
              const u = sstep(0.22, 0.50, p);
              lx += mix(0.11, -0.32, u); ly += mix(0.06, -0.08, u); lz += mix(0.03, -0.13, u);
              lp += mix(0.24, -0.72, u); lyw += mix(-0.52, 1.15, u); lr += mix(-0.52, 1.22, u);
            } else {
              const u = sstep(0.50, 1.0, p);
              lx += -0.32 * (1 - u); ly += -0.08 * (1 - u); lz += -0.13 * (1 - u);
              lp += -0.72 * (1 - u); lyw += 1.15 * (1 - u); lr += 1.22 * (1 - u);
            }
          } else if (vmStyle === 'thrust') {
            if (p < 0.20) {
              const u = sstep(0, 0.20, p);
              lz += 0.08 * u; lp += 0.14 * u;
            } else if (p < 0.48) {
              const u = sstep(0.20, 0.48, p);
              lx += -0.10 * u; ly += 0.04 * u; lz += mix(0.08, -0.26, u);
              lp += mix(0.14, -0.22, u);
            } else {
              const u = sstep(0.48, 1.0, p);
              lx += -0.10 * (1 - u); ly += 0.04 * (1 - u); lz += -0.26 * (1 - u);
              lp += -0.22 * (1 - u);
            }
          } else if (vmStyle === 'punch') {
            if (p < 0.18) {
              const u = sstep(0, 0.18, p);
              lz += 0.04 * u;
            } else if (p < 0.46) {
              const u = sstep(0.18, 0.46, p);
              lx += -0.14 * u; ly += 0.04 * u; lz += mix(0.04, -0.19, u);
              lp += -0.32 * u; lyw += 0.24 * u; lr += 0.42 * u;
            } else {
              const u = sstep(0.46, 1.0, p);
              lx += -0.14 * (1 - u); ly += 0.04 * (1 - u); lz += -0.19 * (1 - u);
              lp += -0.32 * (1 - u); lyw += 0.24 * (1 - u); lr += 0.42 * (1 - u);
            }
          } else {
            const k = p < 0.22 ? sstep(0, 0.22, p) : 1 - sstep(0.22, 1.0, p);
            lz += 0.09 * k; ly += 0.025 * k; lp += 0.30 * k;
          }
        }

        const cyaw = F[YAW], cpit = F[PIT];
        const ccp = cos(cpit), cfy = sin(cpit), crx = cos(cyaw), crz = sin(cyaw);
        const cfx = ccp * crz, cfz = -ccp * crx;
        const cux = -crz * cfy, cuy = crz * cfx - crx * cfz, cuz = crx * cfy;
        const wx = F[CX] + crx * lx + cux * ly + cfx * (-lz);
        const wy = F[CY] + 0   * lx + cuy * ly + cfy * (-lz);
        const wz = F[CZ] + crz * lx + cuz * ly + cfz * (-lz);
        const qCam = qMul(qAxis(0, 1, 0, -cyaw), qAxis(1, 0, 0, cpit));
        const qLoc = qMul(qAxis(0, 1, 0, lyw), qMul(qAxis(1, 0, 0, lp), qAxis(0, 0, 1, lr)));
        const qW = qMul(qCam, qLoc);
        const held = (msh, X, Y, Z, scale, q, pt) => {
          const o = vmDraw.length * 12;
          vmData[o] = X; vmData[o + 1] = Y; vmData[o + 2] = Z; vmData[o + 3] = scale;
          vmData[o + 4] = q[0]; vmData[o + 5] = q[1]; vmData[o + 6] = q[2]; vmData[o + 7] = q[3];
          vmData[o + 8] = pt.mat; vmData[o + 9] = pt.seed; vmData[o + 10] = 1; vmData[o + 11] = -1;
          vmDraw.push(msh);
        };
        for (let k = 0; k < cfg.parts.length && k < 2; k++) {
          const pt = cfg.parts[k];
          // the half-closed hand clenches for a punch, and eases again
          const msh = VM_MESH[pt.part !== 'hand' || vmSwing <= 0 ? pt.part : vmSwing < 0.10 || vmSwing > 0.86 ? 'hand_half' : 'hand_fist'];
          if (!msh) continue;
          held(msh, wx, wy, wz, cfg.scale, qW, pt);
          if (pt.part === 'torch_head') { const o2 = qRot(qW, 0, 0.36 * cfg.scale, 0); Object.assign(torchAt, { on: true, x: wx + o2[0], y: wy + o2[1], z: wz + o2[2] }); }
        }
        if (shield) {
          const g = vmGuard, j = vmParry * vmParry * g, sx = mix(-0.36, -0.13, g) - cos(vmBob) * 0.010 * vmBobAmp, sy = mix(-0.33, -0.13, g) + 0.03 * j + abs(sin(vmBob)) * 0.012 * vmBobAmp + sin(tB * 2.1 + 1) * 0.003, sz = -mix(0.50, 0.46, g) - 0.12 * j;
          const q = qMul(qCam, qMul(qAxis(0, 1, 0, mix(0.75, 0.12, g)), qMul(qAxis(1, 0, 0, mix(-0.25, 0.05, g)), qAxis(0, 0, 1, mix(0.35, 0.06, g)))));
          for (const pt of shield.parts) held(VM_MESH[pt.part], F[CX] + crx * sx + cux * sy - cfx * sz, F[CY] + cuy * sy - cfy * sz, F[CZ] + crz * sx + cuz * sy - cfz * sz, shield.scale, q, pt);
        }
        if (vmDraw.length > 0) Q.writeBuffer(vmBuf, 0, vmData.subarray(0, vmDraw.length * 12));
      }
    }

    frameMirror(dt); // once you have turned and moved
    render();
    minimap(dtr);
    windGauge(dtr);
    bigMap();

    if (hudStats) {
      hN++; if (dtr > hMax) hMax = dtr; if (dtr < hMin) hMin = dtr;
      F[HUDT] += dtr / 1000;
      if (F[HUDT] > 0.35) {
        const fps = (hN / F[HUDT]).toFixed(0);
        const card = cardinalAt(F[CX], F[CZ]);
        let hd = (F[YAW] * 180 / PI) % 360; if (hd < 0) hd += 360;
        const dir = COMPASS[round(hd / 45) % 8];
        const ci = floor(F[CX] / CHK), cj = floor(F[CZ] / CHK);
        const mph = round(5 + windStr * 17);
        const fl = [dev.creative && 'CREATIVE', dev.fly && 'FLY', dev.noclip && 'NOCLIP', dev.god && 'GOD', dev.speed !== 1 && `${dev.speed}x`].filter(Boolean).join(' ') || 'SURVIVAL';
        info.textContent =
          `Worx [F3]  ·  ${fps} fps  ·  worst ${hMax.toFixed(1)} ms  ·  GPU ${F[GPU].toFixed(2)} ms  ·  ${W}x${H} (${(W * 100 / DW) | 0}%)\n` +
          `GPU: ${gpuName}  ·  Detail: ${['High', 'Medium', 'Low'][LV]}  ·  MSAA ${AA}x  ·  Shadow ${SHADOW}px\n` +
          `XYZ: ${F[CX].toFixed(1)}, ${F[CY].toFixed(1)}, ${F[CZ].toFixed(1)}  ·  Chunk (${ci}, ${cj})  ·  Facing ${dir} (${hd.toFixed(0)}° / ${(F[PIT] * 180 / PI).toFixed(0)}°)\n` +
          `Region: ${regionName(F[CX], F[CZ])}  ·  Ring ${card.ring} (${round(card.dist)}m)  ·  N:${round(card.wN * 100)} S:${round(card.wS * 100)} E:${round(card.wE * 100)} W:${round(card.wW * 100)} WZ:${round(card.warZone * 100)}\n` +
          `World: ${fmtClock(dayTime)}  ·  ${raining && F[CY] > UB[106] ? 'Snow' : weather.name()}  ·  Wind ${mph} mph  ·  Chunks ${chunks.size}  ·  Buildings ${buildings.length}  ·  ${fl}`;
        F[HUDT] = 0; hN = 0; hMax = 0; hMin = 1e9;
      }
    }
  }

  // ---------------------------------------------------------------- load IndexedDB save & initial world build
  await say('Loading saved world…', 0.16, 400);
  let saved = await loadSave();
  if (saved && saved.land === LAND && saved.seed && (saved.seed !== WORLD_SEED || kindOf(saved.shores) !== SHORES)) { // the browser has forgotten which world this is: what was saved knows
    beginWorld(saved.seed, kindOf(saved.shores)); let kept = false; try { kept = localStorage.vorxShores === String(kindOf(saved.shores)) && +localStorage.vorxSeed === saved.seed >>> 0; } catch {}
    if (kept) { dead = true; location.reload(); return; }
  }
  if (saved && (saved.land !== LAND || saved.seed !== WORLD_SEED)) { // made on other land: what it says of places means nothing here
    if (saved.land !== LAND) { await backupSave(`before:${LAND}${SLOT ? `:${SLOT}` : ''}`); player.showLoot('🗺 The world has been remade, and old saves no longer fit it. This is a new game', 9); }
    setHarvestedList([]); saved = null;
  }
  await say('Sculpting starting coast…', 0.20, 800);
  for (const civ of ['north', 'south', 'west', 'east']) { cityOf(civ); roadOf(civ); } // sought now, not in the middle of a voyage
  allOutposts();
  if (saved && Array.isArray(saved.pos)) {
    F[CX] = saved.pos[0]; F[CY] = saved.pos[1]; F[CZ] = saved.pos[2];
    F[YAW] = saved.yaw || 0; F[PIT] = saved.pitch || 0;
    F[WALK] = saved.walk ? 1 : 0; F[GND] = saved.gnd ?? (saved.pos[1] - EYE);
    if (isleAt(F[CX], F[CZ]) > 0 && F[CY] < landH(F[CX], F[CZ])) { F[GND] = landH(F[CX], F[CZ]); F[CY] = F[GND] + EYE; F[WALK] = 1; } // an island has risen where they were at sea
    if (typeof saved.dayTime === 'number') dayTime = saved.dayTime;
    if (saved.weather) { weather = createWeather(WORLD_SEED, saved.weather); weather.step(0.01, F[CX], F[CZ]); }
    burning = startBurning(saved.burnt); orchard = startOrchard(saved.picked); planting = startPlanting(saved.planted); flotsam = startFlotsam(saved.flotsam); raids = startRaids(saved.raids); seas = startSeas(saved.seas); vision = startVision(readVision(saved.vision)); pets = createPets(saved.pets); horses = startHorses(saved.horses); loot = startLoot(saved.loot);
    player.loadState(saved.player);
    hereCity = citiesNear(F[CX], F[CZ], CITY_HALF * 1.5 + 60)[0] || null;
    if (hereCity && !player.state.cities[hereCity.civ] && cityAt(F[CX], F[CZ])) { F[CX] = hereCity.x; F[CZ] = hereCity.z + CITY_HALF + 40; F[GND] = landH(F[CX], F[CZ]); F[CY] = F[GND] + EYE; F[WALK] = 1; } // a city has risen where they were
    if (Array.isArray(saved.buildings)) {
      buildings = saved.buildings; buildings.forEach(cleanFire); for (const b of buildings) if (b.up) { b.y -= b.up; b.up = b.lean = b.nose = 0; } // a hovercar, saved as it was ridden
      rebuildBuildingBuffers();
    }
    if (saved.player && !saved.player.outposts) { // from before there were any: none stands where they have built, or where they are
      player.state.outposts.none = livedOn([...buildings, { x: F[CX], z: F[CZ] }]);
    }
    leaveOut(player.state.outposts.none);
    if (Array.isArray(saved.explored)) {
      unpackCells(saved.explored, explored);
    }
    revealFogAt(F[CX], F[CZ], 150);
    hudUI.sync();
  } else {
    const spawnGnd = await groundY(SPAWN_XZ[0], SPAWN_XZ[1]);
    const gxS = biomeAt(SPAWN_XZ[0] + 12, SPAWN_XZ[1]).h - biomeAt(SPAWN_XZ[0] - 12, SPAWN_XZ[1]).h;
    const gzS = biomeAt(SPAWN_XZ[0], SPAWN_XZ[1] + 12).h - biomeAt(SPAWN_XZ[0], SPAWN_XZ[1] - 12).h;
    const glS = hypot(gxS, gzS) || 1;
    const lookDx = (-gzS * 0.7 - gxS * 0.4) / glS;
    const lookDz = (gxS * 0.7 - gzS * 0.4) / glS;
    lookAt(SPAWN_XZ[0], spawnGnd + EYE, SPAWN_XZ[1], SPAWN_XZ[0] + lookDx * 30, spawnGnd + EYE + 1.2, SPAWN_XZ[1] + lookDz * 30);
    F[WALK] = 1;
    F[GND] = spawnGnd;
    revealFogAt(SPAWN_XZ[0], SPAWN_XZ[1], 150);
    player.state.goals = freshGoals(caseSpot(SPAWN_XZ[0], SPAWN_XZ[1], F[YAW], landH));
  }

  setInterval(() => { if (!menu && !dead) doSave(false); }, 15000);
  addEventListener('pagehide', () => { if (!dead) doSave(false); });

  {
    const ci = floor(F[CX] / CHK), cj = floor(F[CZ] / CHK), todo = [];
    for (let j = cj - 1; j <= cj + 1; j++) for (let i = ci - 1; i <= ci + 1; i++) todo.push([i, j]);
    todo.sort((a, b) => hypot((a[0] + 0.5) * CHK - F[CX], (a[1] + 0.5) * CHK - F[CZ]) - hypot((b[0] + 0.5) * CHK - F[CX], (b[1] + 0.5) * CHK - F[CZ]));
    for (let n = 0; n < todo.length; n++) {
      await say(n < 3 ? 'Sculpting terrain…' : n < 6 ? 'Populating flora…' : 'Waking ocean…', 0.18 + 0.78 * (n + 1) / todo.length, 1200);
      addChunk(await buildChunk(todo[n][0], todo[n][1]));
    }
    shS[0].cx = (ci + 0.5) * CHK; shS[0].cz = (cj + 0.5) * CHK; shadowMat(0, shS[0].cx, shS[0].cz);
    lastSunSh = [SUN[0], SUN[1], SUN[2]];
  }

  await say('Compiling the last shaders…', 0.97, 1200);
  await Promise.all([clouds.baked, pipes.needed((n, all) => { if (n < all) $('s').textContent = `Compiling shaders… ${n} of ${all}`; })]);
  await say('Starting renderer…', 1, 400);
  render();
  await Q.onSubmittedWorkDone();
  blocking = false;
  { // the rest of the shaders: first what is about you
    const pipeRank = (of) => {
      const wet = F[CY] < 0, dark = dayTime < 0.25 || dayTime > 0.73;
      if (of === 'under') return wet ? 0 : 3;
      if (of === 'sea') return wet ? 1 : 5;
      if (of === 'rain') return raining ? 1 : 7;
      if (of === 'fire') return fires.n ? 1 : 4;
      if (of === 'build') return buildPreview ? 0 : 2;
      if (of === 'night') return dark ? 2 : 8;
      return of === 'sky' ? 2 : of === 'land' ? 3 : 6;
    };
    pipes.release({ rank: pipeRank, busy: () => !menu });
  }
  setTimeout(keep, 15e3, 'vorxLoad', '');
  ui(true);
  requestAnimationFrame((t) => { F[LAST] = t; requestAnimationFrame(frame); });
}

boot().catch((e) => {
  console.error(e);
  document.body.className = 'l e';
  const s = document.getElementById('s');
  if (s) s.textContent = (e?.cause ? '' : 'Failed to start: ') + (e?.message || String(e));
});
