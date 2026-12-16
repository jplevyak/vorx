// ============================================================================
// Vorx — Pure WebGPU First-Person Renderer, World Streamer & Game Loop
// ============================================================================
import { LV, SV, SHADOW, AA, WATER, mob, keep } from './engine/quality.js';
import {
  sin, cos, sqrt, min, max, abs, floor, ceil, PI, atan2, hypot, exp, round,
  TAU, rnd, rseed, clamp, mix, sstep, qAxis, qMul,
  NY, VS, OY, CHK, CVX, MG, GN, CELLS, CELLW, RAD, KS, NCHUNK,
  SURF_R, SURF_S, swellY,
} from './engine/math.js';
import { biomeAt, biomeSpec, cardinalAt, landH, regionName, WORLD_SEED } from './world/terrain.js';
import {
  W_DENS, W_DETAIL, W_BLIT, W_WATER, W_SOLID, W_LEAF, W_ANIM, W_BIRD,
  W_SURF, W_SPR, W_RAYS, W_RBLUR, W_POST, W_GHOST,
} from './shaders/wgsl.js';
import {
  chunkPrims, buildTerrain, buildCollide, makeChunk, zoneP, BX, BY, SPAWN_XZ,
} from './world/world.js';
import {
  meshChunk, meshLathe, meshCoral, meshTubes, meshFluke, meshShip,
  meshManta, meshFish, meshBarracuda, meshDolphin, meshTuna, meshShark,
  meshTurtle, meshReef, meshBoxfish, meshCrawler, meshPalm, meshFanPalm, meshFern, meshElephantEar, meshFallenFrond, meshLizard, meshTurkey, meshSkeleton, meshSpawner, meshMob, meshBird, meshShell, meshJelly, meshPine, meshOak, meshCrystal, meshBuilding, meshBeltSeg, meshCableSeg, meshSpellOrb, meshDrone, meshImp, meshRuin, meshBeltItem, meshRabbit, meshDeer, meshWolf, meshLeopard, VM_PARTS, meshViewmodel,
} from './world/meshes.js';
import { initAudio, sound, mute, playSfx } from './engine/audio.js';
import { createPlayer } from './game/player.js';
import { ITEMS, MOB_RESIST, DMG_TYPE_META, UNIQUE_WEAPONS_BY_CIV } from './game/items.js';
import { SPAWNER_DEFS, MOB_DEFS, rollStars, starStats } from './game/encounters.js';
import { BUILD_PIECES, PIECE_MAP, BUILD_MATERIALS, BUILD_MAT_MAP, isMaterialPiece, costForMaterial, buildingsD, buildingPieceD, snapPlacement, findNearestPort, buildBeltSpline, POWER_MAST_Y, isPowerNode, computePowerLinks, previewPowerTargets, catenarySegments } from './game/buildings.js';
import { POWER_GEN, POWER_USE, isMachineType, ensureMachineState, tickFactory } from './game/factory.js';
import { createHud } from './ui/hud.js';
import { createDevConsole } from './ui/devconsole.js';
import { loadSave, writeSave, clearSave, markHarvested, getHarvestedList } from './engine/save.js';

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

  if (!navigator.gpu) fail('Vorx requires WebGPU. Please use a recent Chrome or Edge browser.');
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

  const mod = (code) => device.createShaderModule({ code });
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
  const sRep = device.createSampler({ addressModeU: 'repeat', addressModeV: 'repeat', magFilter: 'linear', minFilter: 'linear', mipmapFilter: 'linear', maxAnisotropy: LV > 1 ? 1 : 8 });
  const sClamp = device.createSampler({ magFilter: 'linear', minFilter: 'linear' });
  const sCmp = device.createSampler({ compare: 'less-equal', magFilter: 'linear', minFilter: 'linear' });
  const sVol = device.createSampler({ addressModeU: 'repeat', addressModeW: 'repeat', magFilter: 'linear', minFilter: 'linear' });
  const sMap = device.createSampler({ addressModeU: 'repeat', addressModeV: 'repeat', magFilter: 'linear', minFilter: 'linear' });

  const tShadow = [0, 1].map(() => tex(SHADOW, SHADOW, DEPTH, TU.RENDER_ATTACHMENT | TU.TEXTURE_BINDING));
  const tDummy = tex(1, 1, DEPTH, TU.RENDER_ATTACHMENT | TU.TEXTURE_BINDING);
  const tWater = tex(WATER, WATER, HDR, TU.RENDER_ATTACHMENT | TU.TEXTURE_BINDING, { mips: 5 });
  const tDetail = tex(1024, 1024, 'rgba8unorm', TU.RENDER_ATTACHMENT | TU.TEXTURE_BINDING, { mips: 11 });
  const tVol = tex(KS * CVX / 2, NY / 2, 'rg8unorm', TU.TEXTURE_BINDING | TU.COPY_DST, { d: KS * CVX / 2 });
  const tMap = tex(KS * 128, KS * 128, 'rgba8unorm', TU.TEXTURE_BINDING | TU.COPY_DST);

  const UB = new Float32Array(76), UBS = [new Float32Array(76), new Float32Array(76)];
  const ubo = device.createBuffer({ size: 304, usage: BU.UNIFORM | BU.COPY_DST });
  const uboS = [0, 1].map(() => device.createBuffer({ size: 304, usage: BU.UNIFORM | BU.COPY_DST }));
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
    ],
  });
  const mkBG0 = (u, sh) => device.createBindGroup({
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
    ],
  });
  const bg0 = [0, 1].map((k) => mkBG0(ubo, tShadow[k]));
  const bg0s = [0, 1].map((k) => mkBG0(uboS[k], tDummy));
  const pl0 = device.createPipelineLayout({ bindGroupLayouts: [bgl0] });

  const bglBlit = device.createBindGroupLayout({
    entries: [
      { binding: 0, visibility: SS.FRAGMENT, texture: {} },
      { binding: 1, visibility: SS.FRAGMENT, sampler: {} },
    ],
  });
  const plBlit = device.createPipelineLayout({ bindGroupLayouts: [bglBlit] });
  const mBlit = mod(W_BLIT);
  const blitPipe = (entry, format, add) => device.createRenderPipeline({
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
  const colorAtt = (view, clear) => ({ view, loadOp: clear ? 'clear' : 'load', storeOp: 'store', clearValue: [0, 0, 0, 0] });

  // vertex layouts
  const A = (shaderLocation, offset, format) => ({ shaderLocation, offset, format });
  const vbSolid = { arrayStride: 16, attributes: [A(0, 0, 'float32x3'), A(1, 12, 'snorm8x4')] };
  const ibSolid = { arrayStride: 48, stepMode: 'instance', attributes: [A(2, 0, 'float32x4'), A(3, 16, 'float32x4'), A(4, 32, 'float32x4')] };
  const ibLeaf = { arrayStride: 36, stepMode: 'instance', attributes: [A(0, 0, 'float32x4'), A(1, 16, 'float32x4'), A(2, 32, 'unorm8x4')] };
  const ibAnim = { arrayStride: 32, stepMode: 'instance', attributes: [A(2, 0, 'float32x4'), A(3, 16, 'float32x4')] };
  const ibBub = { arrayStride: 32, stepMode: 'instance', attributes: [A(0, 0, 'float32x4'), A(1, 16, 'float32x4')] };
  const ibSnow = { arrayStride: 16, stepMode: 'instance', attributes: [A(0, 0, 'float32x4')] };

  const scenePipe = (m, vsE, fsE, buffers, o = {}) => device.createRenderPipeline({
    layout: pl0,
    vertex: { module: m, entryPoint: vsE, buffers, constants: o.constants },
    fragment: { module: m, entryPoint: fsE, constants: o.fc, targets: [{ format: HDR, blend: o.blend }] },
    primitive: { topology: o.strip ? 'triangle-strip' : 'triangle-list', cullMode: o.cull || 'none' },
    depthStencil: { format: DEPTH, depthWriteEnabled: !o.blend, depthCompare: 'greater' },
    multisample: { count: AA },
  });
  const shadowPipe = (m, vsE, buffers, o = {}) => device.createRenderPipeline({
    layout: pl0,
    vertex: { module: m, entryPoint: vsE, buffers, constants: o.constants },
    primitive: { topology: o.strip ? 'triangle-strip' : 'triangle-list', cullMode: o.cull || 'none' },
    depthStencil: { format: DEPTH, depthWriteEnabled: true, depthCompare: 'less', depthBias: 2, depthBiasSlopeScale: 1.5 },
  });

  await say('Compiling WebGPU shaders…', 0.08, 300);
  const mSolid = mod(W_SOLID), mLeaf = mod(W_LEAF), mAnim = mod(W_ANIM + W_BIRD), mSurf = mod(W_SURF), mSpr = mod(W_SPR);
  const pTerrain = scenePipe(mSolid, 'vs', 'fs', [vbSolid, ibSolid], { cull: 'back' });
  const pSolid = scenePipe(mSolid, 'vs', 'fs', [vbSolid, ibSolid]);
  const pLeaf = scenePipe(mLeaf, 'vs', 'fs', [ibLeaf], { strip: true, constants: { ROWS: 9 } });
  const pLeaf5 = scenePipe(mLeaf, 'vs', 'fs', [ibLeaf], { strip: true, constants: { ROWS: 5 } });
  const pLeafS = scenePipe(mLeaf, 'vs', 'fs', [ibLeaf], { strip: true, constants: { ROWS: 3, FAR: 70 } });
  const pLeafF = scenePipe(mLeaf, 'vs', 'fs', [ibLeaf], { strip: true, constants: { ROWS: 3 } });
  const pFish = scenePipe(mAnim, 'vsFish', 'fsFish', [vbSolid, ibAnim]);
  const pManta = scenePipe(mAnim, 'vsManta', 'fsManta', [vbSolid, ibAnim]);
  const pShark = scenePipe(mAnim, 'vsShark', 'fsShark', [vbSolid, ibAnim]);
  const pBarra = [scenePipe(mAnim, 'vsBarra', 'fsGreatBarra', [vbSolid, ibAnim]), scenePipe(mAnim, 'vsBarra', 'fsChevronBarra', [vbSolid, ibAnim])];
  const pCrawl = [scenePipe(mAnim, 'vsCrab', 'fsCrab', [vbSolid, ibAnim]), scenePipe(mAnim, 'vsLobster', 'fsLobster', [vbSolid, ibAnim])];
  const pDolphin = scenePipe(mAnim, 'vsDolphin', 'fsDolphin', [vbSolid, ibAnim]);
  const pTuna = scenePipe(mAnim, 'vsTuna', 'fsTuna', [vbSolid, ibAnim]);
  const pReef = [
    scenePipe(mAnim, 'vsFish', 'fsIdol', [vbSolid, ibAnim]),
    scenePipe(mAnim, 'vsFish', 'fsButterfly', [vbSolid, ibAnim]),
    scenePipe(mAnim, 'vsFish', 'fsBoxBrown', [vbSolid, ibAnim]),
    scenePipe(mAnim, 'vsFish', 'fsBoxBlue', [vbSolid, ibAnim]),
  ];
  const pTurtle = [0, 1, 2].map((sp) => scenePipe(mAnim, 'vsTurtle', 'fsTurtle', [vbSolid, ibAnim], { fc: { SP: sp } }));
  const pBird = [0, 1, 2, 3, 4, 5, 6, 7, 8].map((sp) => scenePipe(mAnim, 'vsBird', 'fsBird', [vbSolid, ibAnim], { constants: { SP: sp }, fc: { SP: sp } }));
  const pTurkey = scenePipe(mAnim, 'vsTurkey', 'fsTurkey', [vbSolid, ibAnim]);
  const pRabbit = scenePipe(mAnim, 'vsRabbit', 'fsRabbit', [vbSolid, ibAnim]);
  const pLizard = scenePipe(mAnim, 'vsLizard', 'fsLizard', [vbSolid, ibAnim]);
  const pDeer = scenePipe(mAnim, 'vsDeer', 'fsDeer', [vbSolid, ibAnim]);
  const pShoreCrab = scenePipe(mAnim, 'vsShoreCrab', 'fsShoreCrab', [vbSolid, ibAnim]);
  const pWolf = scenePipe(mAnim, 'vsPredator', 'fsWolf', [vbSolid, ibAnim]);
  const pLeopard = scenePipe(mAnim, 'vsPredator', 'fsLeopard', [vbSolid, ibAnim]);
  const pSurf = scenePipe(mSurf, 'vs', 'fs', []);
  const pBack = scenePipe(mSurf, 'vsB', 'fsB', [], { strip: true });
  const PRE = { color: { srcFactor: 'one', dstFactor: 'one-minus-src-alpha' }, alpha: { srcFactor: 'one', dstFactor: 'one-minus-src-alpha' } };
  const pGhost = scenePipe(mod(W_GHOST), 'vsGhost', 'fsGhost', [vbSolid, ibSolid], { blend: PRE });
  const pJelly = scenePipe(mAnim, 'vsJelly', 'fsJelly', [vbSolid, ibAnim], { blend: PRE });
  const pBub = scenePipe(mSpr, 'vsBub', 'fsBub', [ibBub], { strip: true, blend: PRE });
  const pSurfA = scenePipe(mSurf, 'vs', 'fsA', [], { blend: PRE });
  const ADD = { color: { srcFactor: 'one', dstFactor: 'one' }, alpha: { srcFactor: 'one', dstFactor: 'one' } };
  const pSnow = scenePipe(mSpr, 'vsSnow', 'fsSnow', [ibSnow], { strip: true, blend: ADD });
  const pGl = scenePipe(mLeaf, 'vsGl', 'fsGl', [ibBub], { strip: true, blend: ADD, constants: { ROWS: 7 } });
  const pSolidSh = shadowPipe(mSolid, 'vs', [vbSolid, ibSolid]);
  const pTerrSh = shadowPipe(mSolid, 'vs', [vbSolid, ibSolid], { cull: 'front' });
  const pLeafSh = shadowPipe(mLeaf, 'vs', [ibLeaf], { strip: true, constants: { ROWS: 3 } });

  const mWater = mod(W_WATER);
  const pWater = device.createRenderPipeline({ layout: 'auto', vertex: { module: mWater, entryPoint: 'vs' }, fragment: { module: mWater, entryPoint: 'fs', targets: [{ format: HDR }] } });
  const bgWater = device.createBindGroup({ layout: pWater.getBindGroupLayout(0), entries: [{ binding: 0, resource: { buffer: uboW } }] });
  const waterViews = [0, 1, 2, 3, 4].map((m) => tWater.createView({ baseMipLevel: m, mipLevelCount: 1 }));
  const waterBG = waterViews.map((v) => blitBG(v));
  const waterPass = waterViews.map((v) => ({ colorAttachments: [colorAtt(v, true)] }));

  const mRays = mod(W_RAYS), mPost = mod(W_POST), mRB = mod(W_RBLUR);
  const pRB = device.createRenderPipeline({ layout: 'auto', vertex: { module: mRB, entryPoint: 'vs' }, fragment: { module: mRB, entryPoint: 'fs', targets: [{ format: HDR }] } });
  const pRays = device.createRenderPipeline({ layout: 'auto', vertex: { module: mRays, entryPoint: 'vs' }, fragment: { module: mRays, entryPoint: 'fs', targets: [{ format: HDR }] } });
  const pPost = device.createRenderPipeline({ layout: 'auto', vertex: { module: mPost, entryPoint: 'vs' }, fragment: { module: mPost, entryPoint: 'fs', targets: [{ format: FMT }] } });

  // ---------------------------------------------------------------- dynamic day-night sun & shadow matrix
  let dayTime = 0.32; // 0 = midnight, 0.25 = sunrise, 0.5 = noon, 0.75 = sunset; start at bright morning ~07:40
  const DAY_LEN = 720; // 12 minutes per full day-night cycle
  const SUN = [0.27, 0.92, -0.24];
  let lastSunSh = [0, 1, 0];

  function updateSunUniforms() {
    const ang = (dayTime - 0.25) * TAU; // 0 at sunrise, PI/2 at noon, PI at sunset
    const sunY = sin(ang);
    const sunX = cos(ang);
    const sunZ = -0.32;
    const isNight = sunY < 0.04;
    // During night, point shadow/glint light from a high moon so shadows stay crisp and never invert
    let lx = isNight ? -sunX * 0.7 : sunX;
    let ly = isNight ? max(-sunY * 0.85, 0.35) : max(sunY, 0.14);
    let lz = isNight ? 0.28 : sunZ;
    const ll = hypot(lx, ly, lz) || 1;
    SUN[0] = lx / ll; SUN[1] = ly / ll; SUN[2] = lz / ll;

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
    UB[64] = max(sr, 0.12); UB[65] = max(sg, 0.14); UB[66] = max(sb, 0.20); UB[67] = starF;

    for (let i = 0; i < 3; i++) UB[48 + i] = SUN[i];
  }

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
    Q.writeBuffer(uboS[k], 0, m);
  }
  updateSunUniforms();
  for (const k of [0, 1]) {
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

  const pDens = device.createComputePipeline({ layout: 'auto', compute: { module: mod(W_DENS), entryPoint: 'main' } });
  const bdD = device.createBuffer({ size: GN * NY * GN * 4, usage: BU.STORAGE | BU.COPY_SRC });
  const brD = device.createBuffer({ size: GN * NY * GN * 4, usage: BU.MAP_READ | BU.COPY_DST });

  async function density(nx, ny, nz, ox, oy, oz, pr, slab) {
    const size = nx * ny * nz * 4, bp = buf(pr.data, BU.STORAGE);
    for (let z = 0; z < nz; z += slab) {
      const u = new ArrayBuffer(64), uu = new Uint32Array(u), uf = new Float32Array(u);
      uu[0] = nx; uu[1] = ny; uu[2] = nz; uu[3] = z;
      uf[4] = ox; uf[5] = oy; uf[6] = oz; uf[7] = VS;
      uu[8] = pr.n[0]; uu[9] = pr.n[1]; uu[10] = pr.n[2]; uu[11] = pr.n[3]; uu[12] = pr.n[4];
      const bu = buf(new Uint8Array(u), BU.UNIFORM);
      const bg = device.createBindGroup({
        layout: pDens.getBindGroupLayout(0),
        entries: [
          { binding: 0, resource: { buffer: bu } },
          { binding: 1, resource: { buffer: bdD } },
          { binding: 2, resource: { buffer: bp } },
        ],
      });
      const e = device.createCommandEncoder(), c = e.beginComputePass();
      c.setPipeline(pDens); c.setBindGroup(0, bg);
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
    bp.destroy();
    return D;
  }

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
  const LOG_TYPES = ['foundation', 'floor', 'wall', 'doorway', 'door', 'ramp', 'roof', 'pillar'];
  const logBufs = Object.fromEntries(LOG_TYPES.map((t) => [t, { n: 0, buf: null }]));
  const DYN_MOB_KEYS = ['goblin', 'golem', 'walker', 'strider', 'beast', 'serpent', 'insect', 'dragon', 'mythic', 'imp', 'drone'];
  const MAX_DYN_MOBS = 24;
  const dynMobs = [];
  let dynMobSeq = 1;
  const dynMobBufs = Object.fromEntries(DYN_MOB_KEYS.map((k) => [
    k,
    { n: 0, buf: device.createBuffer({ size: MAX_DYN_MOBS * 48, usage: BU.VERTEX | BU.COPY_DST }), data: new Float32Array(MAX_DYN_MOBS * 12) },
  ]));
  const enemyBolts = [];

  function spawnDynMob(mobId, x, z, ring = 1, spawnerId = null, forceStars = -1) {
    const def = MOB_DEFS[mobId];
    if (!def || dynMobs.length >= 28) return null;
    const stars = forceStars >= 0 ? forceStars : rollStars(Math.random(), ring);
    const st = starStats(def, stars, ring);
    const gy = landH(x, z);
    const drops = {};
    for (const [k, v] of Object.entries(def.drops)) drops[k] = v * st.dropMult;
    const m = {
      id: `dm:${dynMobSeq++}`,
      type: 'dynMob',
      mobId,
      kind: mobId,
      name: st.name,
      role: def.role,
      special: def.special || '',
      mesh: def.mesh,
      mat: def.mat,
      seed: def.seed,
      scale: st.scale,
      x, y: gy + (def.hoverY || 0), z,
      yaw: Math.random() * TAU,
      hp: st.maxHp, maxHp: st.maxHp,
      dmg: st.dmg,
      speed: def.speed,
      atkRange: def.atkRange,
      aggroR: def.aggroR,
      cd: def.cd,
      atkT: 0.6 + Math.random() * 0.6,
      weakTo: def.weakTo,
      hoverY: def.hoverY || 0,
      r: (def.mesh === 'golem' || def.mesh === 'walker' ? 1.15 : 0.72) * st.scale,
      h: (def.mesh === 'golem' || def.mesh === 'walker' ? 2.4 : 1.5) * st.scale,
      drops,
      stars,
      spawnerId,
      aggro: false,
      dead: false,
      strafeDir: Math.random() < 0.5 ? 1 : -1,
      strafeT: 1.8 + Math.random() * 2.5,
      sprintT: 0,
      sprintCd: 2.5 + Math.random() * 3.0,
      jumpY: 0,
      jumpVy: 0,
      jumpCd: 3.0 + Math.random() * 3.5,
      rangedCd: 3.5 + Math.random() * 2.5,
      swingT: 0,
    };
    dynMobs.push(m);
    return m;
  }

  function spawnDevSpawner(kind = 0) {
    const def = SPAWNER_DEFS[clamp(kind | 0, 0, SPAWNER_DEFS.length - 1)];
    const x = F[CX] + F[FX] * 10, z = F[CZ] + F[FZ] * 10;
    const ring = max(1, cardinalAt(x, z).ring);
    spawnDynMob(def.subtypes[0], x + 2.5, z + 1.5, ring, null, 0);
    spawnDynMob(def.subtypes[def.subtypes.length - 1], x - 2.5, z - 1.5, ring, null, 1);
    return `${def.name} pack spawned near (${round(x)}, ${round(z)})`;
  }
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
  let raftSpeed = 0;
  let drivingTank = null;
  let tankSpeed = 0;
  let turretCd = 0;
  let windAngle = 0.75; // direction wind blows toward (0 = N, PI/2 = E)
  let windStr = 0.82;
  let windLocked = false;
  let sailPowerPct = 0;
  const PRED_INST = new Float32Array(8);
  const nearPreds = [];
  let predAtkCd = 0;
  const dev = { creative: false, fly: false, noclip: false, god: false, speed: 1, debug: false };
  let devOpen = false;
  const bolts = [];
  const lightOrbs = [];
  const MAX_ORBS = 24;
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
  const vmData = new Float32Array(2 * 12);
  const vmBuf = device.createBuffer({ size: 2 * 48, usage: BU.VERTEX | BU.COPY_DST });
  const vmDraw = [];
  let vmSwing = 0;       // 0 = idle, (0..1] = active swing progress
  let vmDur = 0.30;      // active swing duration in seconds
  let vmStyle = 'punch'; // 'chop' | 'mine' | 'slash' | 'punch' | 'recoil'
  let vmEquip = 0;       // 0..1 raise-in progress on hotbar switch
  let vmLastId = '';
  let vmBob = 0;
  let vmBobAmp = 0;
  let solarCombo = 0;

  function vmConfig(def) {
    const id = def?.id || 'hands';
    const wc = def?.wclass || '';
    const isSol = id.includes('solaris') || id === 'uniq_sunsplitter' || id === 'laser_rifle';
    const isObs = id.includes('obsidian') || id === 'uniq_ashreaver';
    const isHrt = id.includes('heartwood') || id.includes('verdant') || id === 'uniq_thornpiercer';
    const headMat = isObs || isHrt ? 17 : (id === 'axe' || id === 'crude_axe' || id === 'pickaxe' || id === 'stone_club' || id === 'bone_spear') ? 16 : 18;
    const headSeed = isSol || isHrt ? 0.88 : 0.42;
    if (id === 'crude_axe') return { parts: [{ part: 'crude_haft', mat: 6, seed: 0.42 }, { part: 'crude_axe_head', mat: 7, seed: 0.05 }], style: 'chop', scale: 0.58, off: [0.22, -0.21, -0.36], rot: [-0.14, 0.46, 0.10] };
    if (wc === 'axe') return { parts: [{ part: 'haft', mat: 15, seed: 0.42 }, { part: 'axe_head', mat: headMat, seed: headSeed }], style: 'chop', scale: def?.tier >= 4 || def?.unique ? 0.64 : 0.56, off: [0.22, -0.21, -0.36], rot: [-0.14, 0.24, 0.10] };
    if (wc === 'pick') return { parts: [{ part: 'haft', mat: 15, seed: 0.42 }, { part: 'pick_head', mat: headMat, seed: headSeed }], style: 'mine', scale: 0.56, off: [0.22, -0.21, -0.36], rot: [-0.12, 0.22, 0.08] };
    if (wc === 'hammer') return { parts: [{ part: 'haft', mat: 15, seed: 0.42 }, { part: 'hammer_head', mat: 18, seed: 0.42 }], style: 'mine', scale: 0.54, off: [0.23, -0.22, -0.36], rot: [-0.16, 0.20, 0.08] };
    if (wc === 'mace') return { parts: [{ part: 'haft', mat: isHrt ? 17 : 15, seed: isHrt ? 0.88 : 0.42 }, { part: 'mace_head', mat: headMat, seed: headSeed }], style: 'mine', scale: def?.twoHanded ? 0.62 : 0.52, off: [0.23, -0.22, -0.36], rot: [-0.14, 0.22, 0.08] };
    if (wc === 'spear') return { parts: [{ part: 'haft', mat: isHrt ? 17 : 15, seed: isHrt ? 0.88 : 0.42 }, { part: 'spear_head', mat: headMat, seed: headSeed }], style: 'thrust', scale: 0.56, off: [0.22, -0.22, -0.34], rot: [-0.72, 0.14, 0.06] };
    if (wc === 'sword1h') return { parts: [{ part: 'sword_hilt', mat: 15, seed: 0.42 }, { part: 'shortsword_blade', mat: headMat, seed: headSeed }], style: 'slash', scale: 0.56, off: [0.23, -0.22, -0.36], rot: [-0.20, 0.24, 0.12] };
    if (wc === 'sword2h') return { parts: [{ part: 'sword_hilt', mat: isObs ? 17 : 15, seed: 0.42 }, { part: 'sword_blade', mat: headMat, seed: headSeed }], style: 'slash', scale: 0.60, off: [0.24, -0.24, -0.38], rot: [-0.22, 0.26, 0.14] };
    if (wc === 'staff') return { parts: [{ part: 'haft', mat: id === 'arcane_conduit' ? 17 : 15, seed: 0.42 }, { part: 'staff_head', mat: 17, seed: id === 'arcane_conduit' ? 0.88 : 0.42 }], style: 'recoil', scale: 0.54, off: [0.23, -0.22, -0.37], rot: [-0.18, 0.16, 0.06] };
    if (wc === 'torch') return { parts: [{ part: 'haft', mat: 15, seed: 0.42 }, { part: 'torch_head', mat: 20, seed: 0.50 }], style: 'chop', scale: 0.52, off: [0.24, -0.22, -0.36], rot: [-0.20, 0.12, 0.08] };
    if (wc === 'bow') return { parts: [{ part: 'bow_body', mat: isHrt ? 17 : 15, seed: isHrt ? 0.88 : 0.42 }], style: 'recoil', scale: 0.58, off: [0.21, -0.15, -0.38], rot: [-0.08, 0.18, 0.22] };
    if (wc === 'crossbow') return { parts: [{ part: 'crossbow_body', mat: headMat, seed: headSeed }], style: 'recoil', scale: 0.64, off: [0.21, -0.16, -0.35], rot: [-0.02, 0.06, 0.02] };
    if (wc === 'gun') return { parts: [{ part: 'gun_body', mat: 18, seed: isSol ? 0.88 : 0.42 }], style: 'recoil', scale: 0.62, off: [0.21, -0.17, -0.35], rot: [-0.02, 0.06, 0.02] };
    return { parts: [{ part: 'hand', mat: 22, seed: 0.42 }], style: 'punch', scale: 0.68, off: [0.21, -0.17, -0.34], rot: [-0.06, 0.24, 0.12] };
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
      const q = qAxis(0, 1, 0, rot);
      const auxW = b.type === 'raft' ? (b.sailVis ?? ((b.sail || 0) / 3)) : 0;
      const mt = b.matTier ? BUILD_MAT_MAP[b.matTier] : null;
      const o = count * 12;
      vehScratch[o] = b.x; vehScratch[o + 1] = b.y; vehScratch[o + 2] = b.z; vehScratch[o + 3] = 1;
      vehScratch[o + 4] = q[0]; vehScratch[o + 5] = q[1]; vehScratch[o + 6] = q[2]; vehScratch[o + 7] = q[3];
      vehScratch[o + 8] = mt ? mt.mat : def.mat; vehScratch[o + 9] = mt ? mt.seed : 0.42; vehScratch[o + 10] = 1; vehScratch[o + 11] = auxW;
      count++;
    }
    if (count !== slot.n) { rebuildBuildingBuffers(); return; }
    Q.writeBuffer(slot.buf, 0, vehScratch.subarray(0, count * 12));
  }

  function rebuildBuildingBuffers() {
    const groups = BUILD_PIECES.map(() => []);
    const logGroups = Object.fromEntries(LOG_TYPES.map((t) => [t, []]));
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
      const q = qAxis(0, 1, 0, rot);
      const auxW = b.type === 'raft' ? (b.sailVis ?? ((b.sail || 0) / 3)) : 0;
      const matTierId = b.matTier || def.defaultMat || null;
      const mt = matTierId ? BUILD_MAT_MAP[matTierId] : null;
      const targetGroup = (matTierId === 'wood' && logGroups[b.type]) ? logGroups[b.type] : groups[def.idx];
      targetGroup.push(b.x, b.y, b.z, 1, q[0], q[1], q[2], q[3], mt ? mt.mat : def.mat, mt ? mt.seed : 0.42, 1, auxW);
    }
    for (let i = 0; i < BUILD_PIECES.length; i++) {
      if (bBufs[i].buf) { bBufs[i].buf.destroy(); bBufs[i].buf = null; }
      const g = groups[i];
      bBufs[i].n = g.length / 12;
      if (bBufs[i].n > 0) bBufs[i].buf = buf(new Float32Array(g), BU.VERTEX);
    }
    for (const t of LOG_TYPES) {
      if (logBufs[t].buf) { logBufs[t].buf.destroy(); logBufs[t].buf = null; }
      const g = logGroups[t];
      logBufs[t].n = g.length / 12;
      if (logBufs[t].n > 0) logBufs[t].buf = buf(new Float32Array(g), BU.VERTEX);
    }
    if (beltSegBuf.buf) { beltSegBuf.buf.destroy(); beltSegBuf.buf = null; }
    beltSegBuf.n = beltSegs.length / 12;
    if (beltSegBuf.n > 0) beltSegBuf.buf = buf(new Float32Array(beltSegs), BU.VERTEX);

    // Rebuild sagging catenary power cables for all auto-linked power nodes
    const net = computePowerLinks(buildings, POWER_GEN, POWER_USE);
    const cables = [];
    for (let i = 0; i < net.links.length; i++) {
      const lk = net.links[i];
      const p0 = [lk.a.x, lk.a.y + POWER_MAST_Y[lk.a.type], lk.a.z];
      const p1 = [lk.b.x, lk.b.y + POWER_MAST_Y[lk.b.type], lk.b.z];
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
  let mmDirty = true, bmDirty = true;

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
    if (added) { mmDirty = true; bmDirty = true; }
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
    await writeSave({
      seed: WORLD_SEED,
      dayTime,
      pos: [F[CX], F[CY], F[CZ]],
      yaw: F[YAW],
      pitch: F[PIT],
      walk: F[WALK],
      gnd: F[GND],
      player: player.exportState(),
      buildings,
      explored: Array.from(explored),
    });
    if (toast) { player.showLoot('💾 Game Saved', 1.6); hudUI.sync(); }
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
    machOpen = b || null;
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
    onClose: () => toggleDev(false, false),
    spawnMob: (id, stars) => {
      if (id === 'pack') return spawnDevSpawner(0);
      const spIdx = SPAWNER_DEFS.findIndex((s) => s.id === id);
      if (spIdx >= 0) return spawnDevSpawner(spIdx);
      const m = spawnDynMob(id, F[CX] + F[FX] * 9, F[CZ] + F[FZ] * 9, max(1, cardinalAt(F[CX], F[CZ]).ring), null, stars);
      return m ? `Spawned ${m.name} (${m.maxHp} HP · ${m.role} · Weak: ${m.weakTo})` : null;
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
      sailingRaft = null; drivingTank = null; raftSpeed = 0; tankSpeed = 0;
      let bx = tx, bz = tz, gy = landH(tx, tz);
      if (ty === null && gy < 2.2) {
        // Spiral search nearby for solid dry inland ground (well above surf/waves)
        let bestH = gy;
        outer: for (let r = 14; r <= 260; r += 14) {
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
    heal: () => {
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
    setTime: (hr) => { dayTime = (((hr / 24) % 1) + 1) % 1; },
    setWind: (deg, str) => {
      if (deg === null) { windLocked = false; return; }
      windLocked = true;
      windAngle = (((deg * PI) / 180) % TAU + TAU) % TAU;
      windStr = clamp(str, 0, 1);
    },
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
      if (arg === 'all') { fogAllRevealed = true; mmDirty = true; bmDirty = true; return 'Discovery Fog disabled (entire map revealed).'; }
      if (arg === 'reset') { fogAllRevealed = false; explored.clear(); revealFogAt(F[CX], F[CZ]); mmDirty = true; bmDirty = true; scheduleSave(); return 'Discovery Fog reset to current area.'; }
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
        `Buildings: ${buildings.length} · Power: ${lastGrid.demand}/${lastGrid.gen} W · Codex: ${player.state.codex.length}/16 · Flags: ${flags}`,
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
      keep('vorxSeed', (seed || (Math.random() * 0x7fffffff)) | 1);
      location.reload();
    },
  });
  const hudUI = createHud(player, {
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
    onNewWorld: async () => {
      dead = true;
      await clearSave();
      keep('vorxSeed', (Math.random() * 0x7fffffff) | 1);
      location.reload();
    },
    onGateTeleport: (tx, ty, tz) => {
      sailingRaft = null; drivingTank = null; raftSpeed = 0; tankSpeed = 0;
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
      for (const [id, cnt] of Object.entries(player.state.bag)) {
        if (cnt <= 0 || pinned.has(id) || ITEMS[id]?.kind !== 'mat') continue;
        const tgt = crates.find((c) => (ensureMachineState(c).outBuf[id] || 0) > 0) || crates[0];
        const buf = ensureMachineState(tgt).outBuf;
        buf[id] = (buf[id] || 0) + cnt;
        moved += cnt;
        delete player.state.bag[id];
      }
      if (moved > 0) {
        playSfx('craft');
        player.showLoot(`📦 Quick-stacked ${moved} materials into nearby Storage`, 1.8);
        scheduleSave();
      } else {
        player.setStatus('No unpinned materials to quick-stack', 1.3);
      }
    },
  });
  initAudio(() => [F[CX], F[CY], F[CZ]], $('vs'), $('vn'));

  // ---------------------------------------------------------------- procedural meshes
  await say('Building procedural geometry…', 0.14, 900);
  const meshes = [
    meshChunk(1, 3), meshChunk(7, 3), meshChunk(13, 3), meshChunk(22, 3),
    meshLathe([[0, 0, 0.5], [0.34, 0, 0.6], [0.5, 0.2, 0.85], [0.6, 0.6, 1], [0.55, 0.95, 1], [0.47, 1.08, 1], [0.38, 1.1, 0.9], [0.3, 1.0, 0.45], [0.26, 0.6, 0.15], [0, 0.35, 0.05]], 18, 0.3, 9),
    meshLathe([[0, 0, 0.5], [0.2, 0, 0.6], [0.26, 0.5, 0.85], [0.4, 1.25, 1], [0.4, 1.42, 1], [0.33, 1.48, 0.9], [0.26, 1.38, 0.4], [0.18, 0.8, 0.12], [0, 0.5, 0.05]], 16, 0.35, 8),
    meshLathe([[0, 0, 0.5], [0.5, 0, 0.7], [0.72, 0.18, 1], [0.74, 0.38, 1], [0.62, 0.5, 0.9], [0.48, 0.42, 0.45], [0.4, 0.2, 0.15], [0, 0.14, 0.06]], 18, 0.25, 10),
    meshCoral(0), meshCoral(1), meshTubes(),
  ].map((m) => m.build());

  meshes.push(
    meshFluke(), meshShip().build(), meshManta().build(), meshFish().build(),
    meshChunk(3).build(), meshChunk(11).build(), meshChunk(29).build(),
    meshChunk(5, 3).build(), meshChunk(17, 3).build(), meshChunk(41, 3).build(),
    meshChunk(9, 1).build(), meshCoral(0, 1).build(), meshCoral(1, 1).build(),
    meshChunk(5, 2, 1).build(), meshChunk(17, 2, 1).build(), meshChunk(41, 2, 1).build(),
    meshBarracuda(0).build(), meshBarracuda(1).build(), meshDolphin().build(), meshTuna().build(),
    meshShark().build(), meshTurtle(0).build(), meshTurtle(1).build(), meshTurtle(2).build(),
    meshReef(0).build(), meshReef(1).build(), meshBoxfish().build(),
    meshCrawler(0).build(), meshCrawler(1).build(), meshPalm().build(),
    meshBird(0).build(), meshBird(1).build(), meshBird(2).build(),
    meshShell(0).build(), meshShell(1).build(), meshShell(2).build(), meshShell(3).build(),
    meshJelly().build(), meshPine(0).build(), meshPine(1).build(), meshPine(2).build(), meshOak(0).build(), meshOak(1).build(), meshCrystal().build(),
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
    const m = meshViewmodel(part).build();
    VM_MESH[part] = m;
    meshes.push(m);
  }
  const FAN_PALM = meshFanPalm().build(); meshes.push(FAN_PALM);
  const FERN_M = meshFern().build(); meshes.push(FERN_M);
  const ELEPHANT_M = meshElephantEar().build(); meshes.push(ELEPHANT_M);
  const FROND_M = meshFallenFrond().build(); meshes.push(FROND_M);
  const LIZARD_M = meshLizard().build(); meshes.push(LIZARD_M);
  const SKELETON_M = meshSkeleton().build(); meshes.push(SKELETON_M);
  const LOG_MESH = {};
  for (const t of LOG_TYPES) {
    const lm = meshBuilding('log_' + t).build();
    LOG_MESH[t] = lm;
    meshes.push(lm);
  }
  const SPAWNER_M = [0, 1, 2, 3, 4, 5].map((k) => { const sm = meshSpawner(k).build(); meshes.push(sm); return sm; });
  const DYN_MOB_M = {
    goblin:  (() => { const mm = meshMob('goblin').build(); meshes.push(mm); return mm; })(),
    golem:   (() => { const mm = meshMob('golem').build(); meshes.push(mm); return mm; })(),
    walker:  (() => { const mm = meshMob('walker').build(); meshes.push(mm); return mm; })(),
    strider: (() => { const mm = meshMob('strider').build(); meshes.push(mm); return mm; })(),
    beast:   (() => { const mm = meshMob('beast').build(); meshes.push(mm); return mm; })(),
    serpent: (() => { const mm = meshMob('serpent').build(); meshes.push(mm); return mm; })(),
    insect:  (() => { const mm = meshMob('insect').build(); meshes.push(mm); return mm; })(),
    dragon:  (() => { const mm = meshMob('dragon').build(); meshes.push(mm); return mm; })(),
    mythic:  (() => { const mm = meshMob('mythic').build(); meshes.push(mm); return mm; })(),
    imp: IMP,
    drone: DRONE,
  };
  const BIRD_EXTRA = [3, 4, 5, 6, 7, 8].map((k) => { const bm = meshBird(k).build(); meshes.push(bm); return bm; });
  const TURKEY_M = meshTurkey().build(); meshes.push(TURKEY_M);
  let nV = 0, nI = 0;
  for (const m of meshes) { m.v0 = nV; m.i0 = nI; nV += m.nv; nI += m.ib.length; }
  const allV = new Uint8Array(nV * 16), allI = new Uint32Array(nI);
  for (const m of meshes) { allV.set(new Uint8Array(m.vb), m.v0 * 16); allI.set(m.ib, m.i0); }
  const vbMesh = buf(allV, BU.VERTEX), ibMesh = buf(allI, BU.INDEX);
  const OAK = M_PRE.slice(-8, -6), PINE = M_PRE.slice(-11, -8), JELLY = M_PRE[M_PRE.length - 12];
  const SHELL = M_PRE.slice(-16, -12), BIRD_BASE = M_PRE.slice(-19, -16), PALM = M_PRE[M_PRE.length - 20], M0 = M_PRE.slice(0, -20);
  const BIRD = [...BIRD_BASE, ...BIRD_EXTRA];
  const MANTA = M0[12], FISH = M0[13], BARRA = M0.slice(-13, -11), DOLPHIN = M0[M0.length - 11], TUNA = M0[M0.length - 10], SHARK = M0[M0.length - 9], TURTLE = M0.slice(-8, -5), REEF = [...M0.slice(-5, -3), M0[M0.length - 3], M0[M0.length - 3]], CRAWL = M0.slice(-2);

  rseed(15);
  const ibSnowB = buf(Float32Array.from({ length: 9000 * 4 }, rnd), BU.VERTEX), nSnow = 9000;

  // ---------------------------------------------------------------- bake rock detail texture
  {
    const m = mod(W_DETAIL);
    const p = device.createRenderPipeline({ layout: 'auto', vertex: { module: m, entryPoint: 'vs' }, fragment: { module: m, entryPoint: 'fs', targets: [{ format: 'rgba8unorm' }] } });
    const e = device.createCommandEncoder();
    let r = e.beginRenderPass({ colorAttachments: [colorAtt(tDetail.createView({ baseMipLevel: 0, mipLevelCount: 1 }), true)] });
    r.setPipeline(p); r.draw(3); r.end();
    for (let i = 1; i < 11; i++) {
      r = e.beginRenderPass({ colorAttachments: [colorAtt(tDetail.createView({ baseMipLevel: i, mipLevelCount: 1 }), true)] });
      r.setPipeline(pMip8); r.setBindGroup(0, blitBG(tDetail.createView({ baseMipLevel: i - 1, mipLevelCount: 1 }))); r.draw(3); r.end();
    }
    Q.submit([e.finish()]);
  }

  // ---------------------------------------------------------------- chunk streaming
  const chunks = new Map();
  const ckey = (i, j) => (i + 32768) * 65536 + (j + 32768);
  const slot = (i) => ((i % KS) + KS) % KS;
  let building = false, chunkVer = 0;

  // Off-thread Web Worker for procedural chunk meshing, flora, fauna & collision
  let chunkWorker = null;
  let workerSeq = 0;
  const workerJobs = new Map();
  try {
    if (typeof Worker !== 'undefined' && typeof __CHUNK_WORKER_SRC__ === 'string') {
      const wBlob = new Blob([`self.__VORX_SEED=${WORLD_SEED};self.__VORX_LV=${LV};${__CHUNK_WORKER_SRC__}`], { type: 'application/javascript' });
      const wUrl = URL.createObjectURL(wBlob);
      chunkWorker = new Worker(wUrl);
      URL.revokeObjectURL(wUrl);
      chunkWorker.onmessage = (ev) => {
        const { id, col, T, Wd, error } = ev.data;
        const job = workerJobs.get(id);
        if (!job) return;
        workerJobs.delete(id);
        if (error) job.reject(new Error(error));
        else job.resolve({ col, T, Wd });
      };
      chunkWorker.onerror = (err) => {
        console.warn('[vorx] chunkWorker fallback:', err?.message || err);
        chunkWorker = null;
        for (const [, job] of workerJobs) job.reject(err);
        workerJobs.clear();
      };
    }
  } catch (e) {
    console.warn('[vorx] chunkWorker unavailable, using main thread:', e);
    chunkWorker = null;
  }

  async function buildChunk(ci, cj) {
    let D = await density(GN, NY, GN, ci * CHK - MG * VS, OY, cj * CHK - MG * VS, chunkPrims(ci, cj), 36);
    if (chunkWorker) {
      try {
        const { col, T, Wd } = await new Promise((resolve, reject) => {
          const id = ++workerSeq;
          workerJobs.set(id, { resolve, reject });
          chunkWorker.postMessage({ id, ci, cj, D, harvested: getHarvestedList() }, [D.buffer]);
        });
        return uploadChunk(ci, cj, col, T, Wd);
      } catch (err) {
        console.warn('[vorx] worker build failed, retrying on main thread:', err);
        D = await density(GN, NY, GN, ci * CHK - MG * VS, OY, cj * CHK - MG * VS, chunkPrims(ci, cj), 36);
      }
    }
    await drive(clean(D));
    const col = await drive(buildCollide(D));
    const T = await drive(buildTerrain(D, ci, cj));
    const Wd = await drive(makeChunk(D, T, ci, cj));
    await nextFrame();
    return uploadChunk(ci, cj, col, T, Wd);
  }

  function uploadChunk(ci, cj, col, T, Wd) {
    const c = { ci, cj, key: ckey(ci, cj), col, propCol: Wd.propCol, nodes: Wd.nodes, fauna: Wd.fauna, bufs: [], nv: T.nv, nIdx: T.ib.length, T: { start: T.start, lo: T.lo, hi: T.hi }, dist: 0 };
    const mk = (data, usage) => { const b = buf(data, usage); c.bufs.push(b); return b; };
    if (T.nv) { c.vbT = mk(new Uint8Array(T.vb), BU.VERTEX); c.ibT = mk(T.ib, BU.INDEX); }
    const nSolid = Wd.solids.data.length / 12;
    const solidData = new Float32Array((nSolid + 1) * 12);
    solidData.set(Wd.solids.data);
    solidData.set([0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1, 0], nSolid * 12);
    c.ibS = mk(solidData, BU.VERTEX); c.nSolid = nSolid; c.solids = Wd.solids.ranges;
    const inst = (o, data) => ({ n: o.n, start: o.start, lo: o.lo, hi: o.hi, buf: o.n ? mk(data, BU.VERTEX) : null });
    c.shells = Wd.shells.map((o) => inst(o, o.data));
    c.rk = Wd.chunks.map((o) => inst(o, o.data));
    c.pr = Wd.props.map((o) => inst(o, o.data));
    c.big = inst(Wd.big, new Uint8Array(Wd.big.buf));
    c.bigF = inst(Wd.bigF, new Uint8Array(Wd.bigF.buf));
    c.small = inst(Wd.small, new Uint8Array(Wd.small.buf));
    const list = (data, w) => ({ n: data.length / w, buf: data.length ? mk(data, BU.VERTEX) : null });
    c.fish = list(Wd.fish, 8); c.mantas = list(Wd.mantas, 8); c.sharks = list(Wd.sharks, 8);
    c.dolphins = list(Wd.dolphins, 8); c.tunas = list(Wd.tunas, 8);
    c.crawl = Wd.crawl.map((b) => list(b, 8)); c.barras = Wd.barras.map((b) => list(b, 8));
    c.turtles = Wd.turtles.map((t) => list(t, 8)); c.reef = Wd.reef.map((t) => list(t, 8));
    c.bubbles = list(Wd.bubbles, 8); c.palms = list(Wd.palms, 12);
    c.fanPalms = list(Wd.fanPalms || [], 12); c.ferns = list(Wd.ferns || [], 12);
    c.elephantEars = list(Wd.elephantEars || [], 12); c.fronds = list(Wd.fronds || [], 12);
    c.skeletons = list(Wd.skeletons || [], 12);
    c.pines = Wd.pines.map((p) => list(p, 12)); c.oaks = Wd.oaks.map((o) => list(o, 12)); c.crystals = list(Wd.crystals, 12);
    c.birds = Wd.birds.map((b) => list(b, 8)); c.glints = list(Wd.glints, 8);
    c.jellies = list(Wd.jellies, 8);
    c.rabbits = list(Wd.rabbits, 8);
    c.deer = Wd.deer.map((d) => list(d, 8));
    c.shoreCrabs = list(Wd.shoreCrabs, 8);
    c.wolves = list(Wd.wolves, 8);
    c.leopards = list(Wd.leopards, 8);
    c.lizards = list(Wd.lizards || [], 8);
    c.coconutCrabs = list(Wd.coconutCrabs || [], 8);
    c.turkeys = list(Wd.turkeys || [], 8);
    c.ruins = Wd.ruins.map((r) => list(r, 12));
    c.spawners = (Wd.spawners || [[], [], [], [], [], []]).map((s) => list(s, 12));
    c.solitarySpawns = Wd.solitarySpawns || [];
    Q.writeTexture({ texture: tVol, origin: [slot(ci) * CVX / 2, 0, slot(cj) * CVX / 2] }, Wd.volD, { bytesPerRow: CVX, rowsPerImage: NY / 2 }, [CVX / 2, NY / 2, CVX / 2]);
    Q.writeTexture({ texture: tMap, origin: [slot(ci) * 128, slot(cj) * 128] }, Wd.gm, { bytesPerRow: 512 }, [128, 128]);
    return c;
  }

  const addChunk = (c) => { chunks.set(c.key, c); chunkVer++; };
  function dropChunk(c) { for (const b of c.bufs) b.destroy(); chunks.delete(c.key); chunkVer++; }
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
    const ci = floor(F[CX] / CHK), cj = floor(F[CZ] / CHK);
    for (const c of [...chunks.values()]) if (abs(c.ci - ci) > RAD + 1 || abs(c.cj - cj) > RAD + 1) dropChunk(c);
    if (building) return;
    const w = wanted(F[CX], F[CZ]);
    if (!w) return;
    building = true;
    buildChunk(w[0], w[1]).then(addChunk).catch((e) => console.error(e)).finally(() => { building = false; });
  }

  // ---------------------------------------------------------------- rolling shadow maps
  const shS = [0, 1].map(() => ({ cx: 0, cz: 0, set: new Set(), clear: true, view: null }));
  shS[0].view = tShadow[0].createView(); shS[1].view = tShadow[1].createView();
  let shAct = 0, shPend = -1;

  function bakeChunk(e, k, c) {
    const r = e.beginRenderPass({ colorAttachments: [], depthStencilAttachment: { view: shS[k].view, depthLoadOp: 'load', depthStoreOp: 'store' } });
    r.setBindGroup(0, bg0s[k]);
    if (c.nv) { r.setPipeline(pTerrSh); r.setVertexBuffer(0, c.vbT); r.setVertexBuffer(1, c.ibS); r.setIndexBuffer(c.ibT, 'uint32'); r.drawIndexed(c.nIdx, 1, 0, 0, c.nSolid); }
    r.setPipeline(pSolidSh); r.setVertexBuffer(0, vbMesh); r.setVertexBuffer(1, c.ibS); r.setIndexBuffer(ibMesh, 'uint32');
    for (let i = 0; i < 12; i++) { const g = c.solids[i]; if (g[1]) r.drawIndexed(meshes[i].ib.length, g[1], meshes[i].i0, meshes[i].v0, g[0]); }
    if (c.palms.n) { r.setVertexBuffer(1, c.palms.buf); r.drawIndexed(PALM.ib.length, c.palms.n, PALM.i0, PALM.v0, 0); }
    for (let k = 0; k < 3; k++) if (c.pines[k].n) { r.setVertexBuffer(1, c.pines[k].buf); r.drawIndexed(PINE[k].ib.length, c.pines[k].n, PINE[k].i0, PINE[k].v0, 0); }
    for (let k = 0; k < 2; k++) if (c.oaks[k].n) { r.setVertexBuffer(1, c.oaks[k].buf); r.drawIndexed(OAK[k].ib.length, c.oaks[k].n, OAK[k].i0, OAK[k].v0, 0); }
    if (c.crystals.n) { r.setVertexBuffer(1, c.crystals.buf); r.drawIndexed(CRYSTAL.ib.length, c.crystals.n, CRYSTAL.i0, CRYSTAL.v0, 0); }
    for (let k = 0; k < 5; k++) if (c.ruins[k].n) { r.setVertexBuffer(1, c.ruins[k].buf); r.drawIndexed(RUIN[k].ib.length, c.ruins[k].n, RUIN[k].i0, RUIN[k].v0, 0); }
    if (!LV) for (let i = 0; i < NCHUNK; i++) if (c.rk[i].n) { r.setVertexBuffer(1, c.rk[i].buf); r.drawIndexed(meshes[14 + i].ib.length, c.rk[i].n, meshes[14 + i].i0, meshes[14 + i].v0, 0); }
    if (!LV) for (let i = 0; i < 6; i++) if (c.pr[i].n) { r.setVertexBuffer(1, c.pr[i].buf); r.drawIndexed(meshes[4 + i].ib.length, c.pr[i].n, meshes[4 + i].i0, meshes[4 + i].v0, 0); }
    if (c.big.n) { r.setPipeline(pLeafSh); r.setVertexBuffer(0, c.big.buf); r.draw(6, c.big.n); }
    r.end();
  }

  function updateShadow(e, per) {
    const sunShift = SUN[0] * lastSunSh[0] + SUN[1] * lastSunSh[1] + SUN[2] * lastSunSh[2];
    if (shPend < 0 && (hypot(F[CX] - shS[shAct].cx, F[CZ] - shS[shAct].cz) > 70 || sunShift < 0.992)) {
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
    bgBlur = device.createBindGroup({ layout: pRB.getBindGroupLayout(0), entries: [{ binding: 0, resource: vRay }] });
    passPost = { colorAttachments: [{ view: null, loadOp: 'clear', storeOp: 'store', clearValue: [0, 0, 0, 1] }] };
    bgRays = [0, 1].map((k) => device.createBindGroup({
      layout: pRays.getBindGroupLayout(0),
      entries: [
        { binding: 0, resource: { buffer: ubo } }, { binding: 1, resource: sRep }, { binding: 2, resource: sCmp },
        { binding: 3, resource: shS[k].view }, { binding: 4, resource: tWater.createView() }, { binding: 5, resource: vDp },
        { binding: 6, resource: tVol.createView() }, { binding: 7, resource: sVol },
      ],
    }));
    bgPost = device.createBindGroup({
      layout: pPost.getBindGroupLayout(0),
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
  const TANH = 0.6, NEAR = 0.1, EXPO = 0.62, EXPO_A = 0.27, RAYS = 0.54;
  const submitList = [null];
  const rowOrd = new Uint8Array(CELLS);

  function drawCells(r, ch, start, lo, hi, mar, indexed, verts, minD, maxD) {
    const cx = F[CX], cy = F[CY], cz = F[CZ], fx = F[FX], fy = F[FY], fz = F[FZ], rx = F[RX], rz = F[RZ], ux = F[UX], uy = F[UY], uz = F[UZ];
    const ox = ch.ci * CHK, oz = ch.cj * CHK, ds = indexed === 1 ? 1 : det * det;
    const tx = TANH * W / H, hw = CELLW * 0.5, ex = hw + mar, min2 = minD * minD * ds, max2 = maxD * maxD * ds;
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
                v = abs(px * ux + py * uy + pz * uz) - ex * (abs(ux) + abs(uz)) - ey * abs(uy) <= lim * TANH;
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

  const vis = [];
  function render() {
    const cx = F[CX], cy = F[CY], cz = F[CZ], pitch = F[PIT], yaw = F[YAW];
    const cp = cos(pitch), fy = sin(pitch), rx = cos(yaw), rz = sin(yaw), fx = cp * rz, fz = -cp * rx;
    const ux = -rz * fy, uy = rz * fx - rx * fz, uz = rx * fy;
    F[FX] = fx; F[FY] = fy; F[FZ] = fz; F[RX] = rx; F[RZ] = rz; F[UX] = ux; F[UY] = uy; F[UZ] = uz;

    const asp = W / H, sx = 1 / (TANH * asp), sy = 1 / TANH, m = UB;
    m[0] = rx * sx; m[4] = 0; m[8] = rz * sx; m[12] = -(rx * cx + rz * cz) * sx;
    m[1] = ux * sy; m[5] = uy * sy; m[9] = uz * sy; m[13] = -(ux * cx + uy * cy + uz * cz) * sy;
    m[2] = 0; m[6] = 0; m[10] = 0; m[14] = NEAR;
    m[3] = fx; m[7] = fy; m[11] = fz; m[15] = -(fx * cx + fy * cy + fz * cz);
    m[32] = cx; m[33] = cy; m[34] = cz; m[35] = F[TIME];
    m[36] = rx; m[37] = 0; m[38] = rz; m[39] = TANH * asp;
    m[40] = ux; m[41] = uy; m[42] = uz; m[43] = TANH;
    m[44] = fx; m[45] = fy; m[46] = fz; m[47] = NEAR;
    m[51] = zoneP(cx, cz);
    let ek = (-cy - 8) / 26; ek = ek < 0 ? 0 : ek > 1 ? 1 : ek;
    const air = cy > swellY(cx, cz, F[TIME]);
    m[56] = air ? EXPO_A : EXPO * (0.6 + 0.4 * ek); m[57] = RAYS; m[58] = det; m[59] = +air;
    updateSunUniforms();
    // Held light source (Torch emits warm flickering firelight above water; Mana Focus emits cool cyan glow anywhere)
    const heldId = player.getSelectedDef()?.id;
    if (heldId === 'torch' && air) {
      const flk = 0.88 + 0.12 * sin(F[TIME] * 11.3) * cos(F[TIME] * 17.7) + 0.06 * sin(F[TIME] * 29.1);
      m[68] = 3.2 * flk; m[69] = 1.55 * flk; m[70] = 0.48 * flk; m[71] = 18.0;
    } else if (heldId === 'staff' || heldId === 'arcane_conduit') {
      const pls = 0.88 + 0.12 * sin(F[TIME] * 3.2);
      const isT2 = heldId === 'arcane_conduit';
      m[68] = (isT2 ? 0.85 : 0.45) * pls; m[69] = (isT2 ? 2.1 : 1.65) * pls; m[70] = (isT2 ? 3.2 : 2.4) * pls; m[71] = isT2 ? 22.0 : 14.0;
    } else {
      m[68] = 0; m[69] = 0; m[70] = 0; m[71] = 0;
    }
    // Nearest placed Mana Lantern, Mana Spire, or player-cast Light Orb (baseL: xyz + radius)
    let nearL = null, nearD2 = 34 * 34;
    for (let i = 0; i < buildings.length; i++) {
      const b = buildings[i];
      if (b.type !== 'lantern' && b.type !== 'spire' && b.type !== 'campfire' && b.type !== 'hearth' && b.type !== 'culinary_forge') continue;
      const ly = b.type === 'spire' ? b.y + 2.4 : b.type === 'lantern' ? b.y + 1.3 : b.y + 0.8;
      const rad = b.type === 'spire' ? 26.0 : b.type === 'lantern' || b.type === 'culinary_forge' ? 20.0 : b.type === 'hearth' ? 18.0 : 16.0;
      const d2 = (b.x - cx) ** 2 + (ly - cy) ** 2 + (b.z - cz) ** 2;
      if (d2 < nearD2) { nearD2 = d2; nearL = [b.x, ly, b.z, rad]; }
    }
    for (let i = 0; i < lightOrbs.length; i++) {
      const o = lightOrbs[i];
      const d2 = (o.x - cx) ** 2 + (o.y - cy) ** 2 + (o.z - cz) ** 2;
      if (d2 < nearD2) { nearD2 = d2; nearL = [o.x, o.y, o.z, 24.0]; }
    }
    if (nearL) { m[72] = nearL[0]; m[73] = nearL[1]; m[74] = nearL[2]; m[75] = nearL[3]; }
    else { m[72] = 0; m[73] = 0; m[74] = 0; m[75] = 0; }
    const act = shAct;
    UB.set(UBS[act].subarray(16, 32), 16);
    Q.writeBuffer(ubo, 0, UB);
    WT[0] = F[TIME]; Q.writeBuffer(uboW, 0, WT);

    vis.length = 0;
    for (const c of chunks.values()) {
      const dx = max(abs((c.ci + 0.5) * CHK - cx) - CHK / 2, 0), dz = max(abs((c.cj + 0.5) * CHK - cz) - CHK / 2, 0);
      if (dx * dx + dz * dz < 205 * 205) { c.dist = dx * dx + dz * dz; vis.push(c); }
    }
    vis.sort((a, b) => a.dist - b.dist);

    const e = device.createCommandEncoder();
    updateShadow(e, blocking ? 1e9 : 3);
    let tsSlot = null;
    if (hasTS) { for (let i = 0; i < qRead.length; i++) if (!qRead[i].busy) { tsSlot = qRead[i]; break; } }
    waterPass[0].timestampWrites = tsSlot ? tsBegin : undefined;
    passPost.timestampWrites = tsSlot ? tsEnd : undefined;

    let r = e.beginRenderPass(waterPass[0]); r.setPipeline(pWater); r.setBindGroup(0, bgWater); r.draw(3); r.end();
    for (let i = 1; i < 5; i++) { r = e.beginRenderPass(waterPass[i]); r.setPipeline(pMip16); r.setBindGroup(0, waterBG[i - 1]); r.draw(3); r.end(); }

    r = e.beginRenderPass(passScene);
    r.setBindGroup(0, bg0[act]);
    r.setPipeline(pTerrain);
    for (const c of vis) if (c.nv) { r.setVertexBuffer(0, c.vbT); r.setVertexBuffer(1, c.ibS); r.setIndexBuffer(c.ibT, 'uint32'); drawCells(r, c, c.T.start, c.T.lo, c.T.hi, 1.5, 1, 0, 0, 200); }
    r.setPipeline(pSolid); r.setVertexBuffer(0, vbMesh); r.setIndexBuffer(ibMesh, 'uint32');
    for (const c of vis) { r.setVertexBuffer(1, c.ibS); for (let i = 0; i < 12; i++) { const g = c.solids[i]; if (g[1]) r.drawIndexed(meshes[i].ib.length, g[1], meshes[i].i0, meshes[i].v0, g[0]); } }
    for (const c of vis) if (c.palms.n) { r.setVertexBuffer(1, c.palms.buf); r.drawIndexed(PALM.ib.length, c.palms.n, PALM.i0, PALM.v0, 0); }
    for (const c of vis) if (c.fanPalms.n) { r.setVertexBuffer(1, c.fanPalms.buf); r.drawIndexed(FAN_PALM.ib.length, c.fanPalms.n, FAN_PALM.i0, FAN_PALM.v0, 0); }
    for (const c of vis) if (c.ferns.n) { r.setVertexBuffer(1, c.ferns.buf); r.drawIndexed(FERN_M.ib.length, c.ferns.n, FERN_M.i0, FERN_M.v0, 0); }
    for (const c of vis) if (c.elephantEars.n) { r.setVertexBuffer(1, c.elephantEars.buf); r.drawIndexed(ELEPHANT_M.ib.length, c.elephantEars.n, ELEPHANT_M.i0, ELEPHANT_M.v0, 0); }
    for (const c of vis) if (c.fronds.n) { r.setVertexBuffer(1, c.fronds.buf); r.drawIndexed(FROND_M.ib.length, c.fronds.n, FROND_M.i0, FROND_M.v0, 0); }
    for (const c of vis) if (c.skeletons.n) { r.setVertexBuffer(1, c.skeletons.buf); r.drawIndexed(SKELETON_M.ib.length, c.skeletons.n, SKELETON_M.i0, SKELETON_M.v0, 0); }
    for (let k = 0; k < 3; k++) for (const c of vis) if (c.pines[k].n) { r.setVertexBuffer(1, c.pines[k].buf); r.drawIndexed(PINE[k].ib.length, c.pines[k].n, PINE[k].i0, PINE[k].v0, 0); }
    for (let k = 0; k < 2; k++) for (const c of vis) if (c.oaks[k].n) { r.setVertexBuffer(1, c.oaks[k].buf); r.drawIndexed(OAK[k].ib.length, c.oaks[k].n, OAK[k].i0, OAK[k].v0, 0); }
    for (const c of vis) if (c.crystals.n) { r.setVertexBuffer(1, c.crystals.buf); r.drawIndexed(CRYSTAL.ib.length, c.crystals.n, CRYSTAL.i0, CRYSTAL.v0, 0); }
    for (let k = 0; k < 5; k++) for (const c of vis) if (c.ruins[k].n) { r.setVertexBuffer(1, c.ruins[k].buf); r.drawIndexed(RUIN[k].ib.length, c.ruins[k].n, RUIN[k].i0, RUIN[k].v0, 0); }
    for (let k = 0; k < 6; k++) for (const c of vis) if (c.spawners?.[k]?.n) { r.setVertexBuffer(1, c.spawners[k].buf); r.drawIndexed(SPAWNER_M[k].ib.length, c.spawners[k].n, SPAWNER_M[k].i0, SPAWNER_M[k].v0, 0); }
    for (const k of DYN_MOB_KEYS) if (dynMobBufs[k].n > 0) { const dm = DYN_MOB_M[k]; r.setVertexBuffer(1, dynMobBufs[k].buf); r.drawIndexed(dm.ib.length, dynMobBufs[k].n, dm.i0, dm.v0, 0); }
    for (let k = 0; k < NB_PIECES; k++) if (bBufs[k].n) { r.setVertexBuffer(1, bBufs[k].buf); r.drawIndexed(BMESH[k].ib.length, bBufs[k].n, BMESH[k].i0, BMESH[k].v0, 0); }
    for (const t of LOG_TYPES) if (logBufs[t].n) { const lm = LOG_MESH[t]; r.setVertexBuffer(1, logBufs[t].buf); r.drawIndexed(lm.ib.length, logBufs[t].n, lm.i0, lm.v0, 0); }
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
        drawCells(r, c, o.start, o.lo, o.hi, 3, meshes[14 + i], 0, 0, i > 5 ? 30 : big ? 40 : 96);
        if (big) drawCells(r, c, o.start, o.lo, o.hi, 3, meshes[20 + i], 0, 40, 150);
      }
    }
    for (let i = 0; i < 6; i++) {
      const lod = i === 3 || i === 4;
      for (const c of vis) {
        const o = c.pr[i]; if (!o.n) continue;
        r.setVertexBuffer(1, o.buf);
        drawCells(r, c, o.start, o.lo, o.hi, 3, meshes[4 + i], 0, 0, lod ? 6 : 110);
        if (lod) drawCells(r, c, o.start, o.lo, o.hi, 3, meshes[18 + i], 0, 6, 110);
      }
    }
    r.setPipeline(pManta); for (const c of vis) if (c.mantas.n) { r.setVertexBuffer(1, c.mantas.buf); r.drawIndexed(MANTA.ib.length, c.mantas.n, MANTA.i0, MANTA.v0, 0); }
    r.setPipeline(pShark); for (const c of vis) if (c.sharks.n) { r.setVertexBuffer(1, c.sharks.buf); r.drawIndexed(SHARK.ib.length, c.sharks.n, SHARK.i0, SHARK.v0, 0); }
    for (let k = 0; k < 2; k++) { r.setPipeline(pBarra[k]); for (const c of vis) if (c.barras[k].n) { r.setVertexBuffer(1, c.barras[k].buf); r.drawIndexed(BARRA[k].ib.length, c.barras[k].n, BARRA[k].i0, BARRA[k].v0, 0); } }
    for (let k = 0; k < 2; k++) { r.setPipeline(pCrawl[k]); for (const c of vis) if (c.crawl[k].n) { r.setVertexBuffer(1, c.crawl[k].buf); r.drawIndexed(CRAWL[k].ib.length, c.crawl[k].n, CRAWL[k].i0, CRAWL[k].v0, 0); } }
    r.setPipeline(pDolphin); for (const c of vis) if (c.dolphins.n) { r.setVertexBuffer(1, c.dolphins.buf); r.drawIndexed(DOLPHIN.ib.length, c.dolphins.n, DOLPHIN.i0, DOLPHIN.v0, 0); }
    r.setPipeline(pTuna); for (const c of vis) if (c.tunas.n) { r.setVertexBuffer(1, c.tunas.buf); r.drawIndexed(TUNA.ib.length, c.tunas.n, TUNA.i0, TUNA.v0, 0); }
    for (let k = 0; k < 3; k++) { r.setPipeline(pTurtle[k]); for (const c of vis) if (c.turtles[k].n) { r.setVertexBuffer(1, c.turtles[k].buf); r.drawIndexed(TURTLE[k].ib.length, c.turtles[k].n, TURTLE[k].i0, TURTLE[k].v0, 0); } }
    for (let k = 0; k < 4; k++) { r.setPipeline(pReef[k]); for (const c of vis) if (c.reef[k].n) { r.setVertexBuffer(1, c.reef[k].buf); r.drawIndexed(REEF[k].ib.length, c.reef[k].n, REEF[k].i0, REEF[k].v0, 0); } }
    if (air) {
      for (let k = 0; k < 9; k++) { r.setPipeline(pBird[k]); for (const c of vis) if (c.birds[k]?.n) { r.setVertexBuffer(1, c.birds[k].buf); r.drawIndexed(BIRD[k].ib.length, c.birds[k].n, BIRD[k].i0, BIRD[k].v0, 0); } }
      r.setPipeline(pRabbit); for (const c of vis) if (c.rabbits.n) { r.setVertexBuffer(1, c.rabbits.buf); r.drawIndexed(RABBIT.ib.length, c.rabbits.n, RABBIT.i0, RABBIT.v0, 0); }
      r.setPipeline(pLizard); for (const c of vis) if (c.lizards.n) { r.setVertexBuffer(1, c.lizards.buf); r.drawIndexed(LIZARD_M.ib.length, c.lizards.n, LIZARD_M.i0, LIZARD_M.v0, 0); }
      r.setPipeline(pTurkey); for (const c of vis) if (c.turkeys.n) { r.setVertexBuffer(1, c.turkeys.buf); r.drawIndexed(TURKEY_M.ib.length, c.turkeys.n, TURKEY_M.i0, TURKEY_M.v0, 0); }
      r.setPipeline(pDeer); for (let k = 0; k < 2; k++) for (const c of vis) if (c.deer[k].n) { r.setVertexBuffer(1, c.deer[k].buf); r.drawIndexed(DEER[k].ib.length, c.deer[k].n, DEER[k].i0, DEER[k].v0, 0); }
      r.setPipeline(pShoreCrab); for (const c of vis) if (c.shoreCrabs.n) { r.setVertexBuffer(1, c.shoreCrabs.buf); r.drawIndexed(CRAWL[0].ib.length, c.shoreCrabs.n, CRAWL[0].i0, CRAWL[0].v0, 0); }
      r.setPipeline(pWolf); for (const c of vis) if (c.wolves.n) { r.setVertexBuffer(1, c.wolves.buf); r.drawIndexed(WOLF.ib.length, c.wolves.n, WOLF.i0, WOLF.v0, 0); }
      if (dayTime < 0.25 || dayTime > 0.73) {
        for (const c of vis) if (c.coconutCrabs.n) { r.setVertexBuffer(1, c.coconutCrabs.buf); r.drawIndexed(CRAWL[0].ib.length, c.coconutCrabs.n, CRAWL[0].i0, CRAWL[0].v0, 0); }
      }
      r.setPipeline(pLeopard); for (const c of vis) if (c.leopards.n) { r.setVertexBuffer(1, c.leopards.buf); r.drawIndexed(LEOPARD.ib.length, c.leopards.n, LEOPARD.i0, LEOPARD.v0, 0); }
    }
    r.setPipeline(pFish); for (const c of vis) if (c.fish.n) { r.setVertexBuffer(1, c.fish.buf); r.drawIndexed(FISH.ib.length, c.fish.n, FISH.i0, FISH.v0, 0); }
    r.setPipeline(pLeaf); for (const c of vis) if (c.big.n) { r.setVertexBuffer(0, c.big.buf); drawCells(r, c, c.big.start, c.big.lo, c.big.hi, 5, false, 18, 0, 24); }
    r.setPipeline(pLeaf5); for (const c of vis) if (c.big.n) { r.setVertexBuffer(0, c.big.buf); drawCells(r, c, c.big.start, c.big.lo, c.big.hi, 5, false, 10, 24, 58); }
    r.setPipeline(pLeafF); for (const c of vis) if (c.bigF.n) { r.setVertexBuffer(0, c.bigF.buf); drawCells(r, c, c.bigF.start, c.bigF.lo, c.bigF.hi, 5, false, 6, 58, 150); }
    r.setPipeline(pLeafS); for (const c of vis) if (c.small.n) { r.setVertexBuffer(0, c.small.buf); drawCells(r, c, c.small.start, c.small.lo, c.small.hi, 1.5, false, 6, 0, 70); }

    if (air) {
      r.setPipeline(pBack); r.draw(4);
      r.setPipeline(pJelly); r.setVertexBuffer(0, vbMesh); r.setIndexBuffer(ibMesh, 'uint32');
      for (const c of vis) if (c.jellies.n) { r.setVertexBuffer(1, c.jellies.buf); r.drawIndexed(JELLY.ib.length, c.jellies.n, JELLY.i0, JELLY.v0, 0); }
      if (buildPreview && ghostCount > 0) {
        const useLog = !ghostIsBeltSeg && isMaterialPiece(buildPreview.piece.id) && (BUILD_MATERIALS[buildMatIdx]?.id === 'wood');
        const bm = ghostIsBeltSeg ? BELT_SEG : (useLog ? LOG_MESH[buildPreview.piece.id] : BMESH[buildPreview.piece.idx]);
        r.setPipeline(pGhost); r.setVertexBuffer(0, vbMesh); r.setVertexBuffer(1, ghostBuf); r.setIndexBuffer(ibMesh, 'uint32');
        r.drawIndexed(bm.ib.length, ghostCount, bm.i0, bm.v0, 0);
      }
      if (buildPreview && cableGhostCount > 0) {
        r.setPipeline(pGhost); r.setVertexBuffer(0, vbMesh); r.setVertexBuffer(1, cableGhostBuf); r.setIndexBuffer(ibMesh, 'uint32');
        r.drawIndexed(CABLE_SEG.ib.length, cableGhostCount, CABLE_SEG.i0, CABLE_SEG.v0, 0);
      }
      r.setPipeline(pSurfA); r.draw(SURF_R * SURF_S * 6);
    } else {
      r.setPipeline(pSurf); r.draw(SURF_R * SURF_S * 6);
      r.setPipeline(pBack); r.draw(4);
      r.setPipeline(pJelly); r.setVertexBuffer(0, vbMesh); r.setIndexBuffer(ibMesh, 'uint32');
      for (const c of vis) if (c.jellies.n) { r.setVertexBuffer(1, c.jellies.buf); r.drawIndexed(JELLY.ib.length, c.jellies.n, JELLY.i0, JELLY.v0, 0); }
      if (buildPreview && ghostCount > 0) {
        const useLog = !ghostIsBeltSeg && isMaterialPiece(buildPreview.piece.id) && (BUILD_MATERIALS[buildMatIdx]?.id === 'wood');
        const bm = ghostIsBeltSeg ? BELT_SEG : (useLog ? LOG_MESH[buildPreview.piece.id] : BMESH[buildPreview.piece.idx]);
        r.setPipeline(pGhost); r.setVertexBuffer(0, vbMesh); r.setVertexBuffer(1, ghostBuf); r.setIndexBuffer(ibMesh, 'uint32');
        r.drawIndexed(bm.ib.length, ghostCount, bm.i0, bm.v0, 0);
      }
      if (buildPreview && cableGhostCount > 0) {
        r.setPipeline(pGhost); r.setVertexBuffer(0, vbMesh); r.setVertexBuffer(1, cableGhostBuf); r.setIndexBuffer(ibMesh, 'uint32');
        r.drawIndexed(CABLE_SEG.ib.length, cableGhostCount, CABLE_SEG.i0, CABLE_SEG.v0, 0);
      }
      r.setPipeline(pBub); for (const c of vis) if (c.bubbles.n) { r.setVertexBuffer(0, c.bubbles.buf); r.draw(4, c.bubbles.n); }
      r.setPipeline(pGl); for (const c of vis) if (c.glints.n) { r.setVertexBuffer(0, c.glints.buf); r.draw(4, c.glints.n); }
      r.setPipeline(pSnow); r.setVertexBuffer(0, ibSnowB); r.draw(4, nSnow);
    }
    r.end();

    r = e.beginRenderPass(passRays); if (!air) { r.setPipeline(pRays); r.setBindGroup(0, bgRays[act]); r.draw(3); } r.end();
    r = e.beginRenderPass(passBlur); r.setPipeline(pRB); r.setBindGroup(0, bgBlur); r.draw(3); r.end();
    for (let i = 0; i < bloomPass.length; i++) {
      r = e.beginRenderPass(bloomPass[i]); r.setPipeline(i === 0 ? pDown0 : i < NB ? pDown : pUp); r.setBindGroup(0, bloomBG[i]); r.draw(3); r.end();
    }
    passPost.colorAttachments[0].view = ctx.getCurrentTexture().createView();
    r = e.beginRenderPass(passPost); r.setPipeline(pPost); r.setBindGroup(0, bgPost); r.draw(3); r.end();

    if (tsSlot) { e.resolveQuerySet(qs, 0, 2, qResolve, 0); e.copyBufferToBuffer(qResolve, 0, tsSlot.b, 0, 16); }
    submitList[0] = e.finish();
    Q.submit(submitList);
    if (tsSlot) { tsSlot.busy = true; tsSlot.b.mapAsync(GPUMapMode.READ).then(tsSlot.done); }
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
  function faunaPos(f, t) {
    if (f.kind === 'rabbit' || f.kind === 'lizard') {
      const cyc = t * 0.22 + f.sd * 13;
      const fl = floor(cyc), fr = cyc - fl;
      const runT = fl * 0.70 + min(fr, 0.70);
      const ta = runT * f.spd * 4.5 + f.ph;
      const px = f.ax + f.R * cos(ta), pz = f.az + f.R * 0.75 * sin(ta);
      FPOS[0] = px; FPOS[1] = landH(px, pz) + 0.22 * f.sz; FPOS[2] = pz;
    } else if (f.kind === 'turkey') {
      const cyc = t * 0.16 + f.sd * 17;
      const fl = floor(cyc), fr = cyc - fl;
      const walkT = fl * 0.65 + min(fr, 0.65);
      const ta = walkT * f.spd * 3.8 + f.ph;
      const px = f.ax + f.R * cos(ta), pz = f.az + f.R * 0.78 * sin(ta);
      FPOS[0] = px; FPOS[1] = landH(px, pz) + 0.48 * f.sz; FPOS[2] = pz;
    } else if (f.kind === 'shoreCrab') {
      const ta = t * f.spd + f.ph;
      const px = f.ax + f.R * cos(ta), pz = f.az + f.R * 0.7 * sin(ta);
      FPOS[0] = px; FPOS[1] = landH(px, pz) + 0.14 * f.sz; FPOS[2] = pz;
    } else if (f.kind === 'wolf' || f.kind === 'leopard' || f.kind === 'coconutCrab') {
      if (f.ai) {
        if (f.ai.y === undefined) f.ai.y = landH(f.ai.x, f.ai.z);
        FPOS[0] = f.ai.x; FPOS[1] = f.ai.y + 0.62 * f.sz; FPOS[2] = f.ai.z;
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
          if (f.dead) continue;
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
    const fd = faunaD(px, py, pz);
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
    return best;
  }
  function raftHullClear(nx, nz, rfx, rfz, ry, selfRaft) {
    if (!chunkAt(nx, nz)) return false;
    const rrx = -rfz, rrz = rfx;
    if (landH(nx, nz) >= -0.15) return false;
    const pts = [
      [nx + rfx * 1.95, nz + rfz * 1.95],
      [nx + rfx * 1.45 + rrx * 1.15, nz + rfz * 1.45 + rrz * 1.15],
      [nx + rfx * 1.45 - rrx * 1.15, nz + rfz * 1.45 - rrz * 1.15],
      [nx - rfx * 1.65 + rrx * 1.15, nz - rfz * 1.65 + rrz * 1.15],
      [nx - rfx * 1.65 - rrx * 1.15, nz - rfz * 1.65 - rrz * 1.15],
    ];
    for (let i = 0; i < pts.length; i++) {
      const [px, pz] = pts[i];
      if (landH(px, pz) >= -0.22) return false;
      if (raftObstacleD(px, ry + 0.35, pz, selfRaft) > -0.32) return false;
      if (i < 3 && raftObstacleD(px, ry + 1.05, pz, selfRaft) > -0.25) return false;
    }
    return true;
  }
  function raftSurfaceY(rx, rz, rot, t) {
    const rfx = -sin(rot), rfz = -cos(rot), rrx = -rfz, rrz = rfx;
    const wC = swellY(rx, rz, t);
    const wB = swellY(rx + rfx * 1.35, rz + rfz * 1.35, t);
    const wS = swellY(rx - rfx * 1.35, rz - rfz * 1.35, t);
    const wP = swellY(rx + rrx * 0.85, rz + rrz * 0.85, t);
    const wR = swellY(rx - rrx * 0.85, rz - rrz * 0.85, t);
    const avg = (wC * 2 + wB + wS + wP + wR) / 6;
    const hi = max(wC, wB, wS, wP, wR);
    const curH = landH(rx, rz);
    return max(curH + 0.16, mix(avg, hi, 0.25) + 0.06);
  }
  let raftBumpCd = 0;

  function rockD(px, py, pz) {
    const x = px / VS, y = (py - OY) / VS, z = pz / VS;
    const ix = floor(x), iy = floor(y), iz = floor(z), u = x - ix, v = y - iy;
    const a = cv(ix, iy, iz), b = cv(ix, iy + 1, iz), c = cv(ix, iy, iz + 1), d = cv(ix, iy + 1, iz + 1);
    const p = a + (cv(ix + 1, iy, iz) - a) * u, q = b + (cv(ix + 1, iy + 1, iz) - b) * u;
    const r = c + (cv(ix + 1, iy, iz + 1) - c) * u, s = d + (cv(ix + 1, iy + 1, iz + 1) - d) * u;
    const e = p + (q - p) * v;
    const td = (e + (r + (s - r) * v - e) * (z - iz)) / 127;
    const pd = propD(px, py, pz);
    return pd > td ? pd : td;
  }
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

  const CR = 0.5, EYE = 1.7;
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

  // ---------------------------------------------------------------- biome minimap & world map
  const COMPASS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  const num = (v) => (v < 0 ? '−' : '') + abs(round(v));
  const fmtClock = (t) => {
    const mins = floor(((t % 1) + 1) % 1 * 24 * 60);
    return `${String(floor(mins / 60)).padStart(2, '0')}:${String(mins % 60).padStart(2, '0')}`;
  };

  function paintBiomeMap(canvasEl, cx, cz, radius, res) {
    if (canvasEl.width !== res) { canvasEl.width = res; canvasEl.height = res; }
    const g = canvasEl.getContext('2d');
    const img = g.createImageData(res, res);
    const d = img.data;
    const span = radius * 2;
    for (let py = 0; py < res; py++) {
      const wz = cz - radius + (py + 0.5) / res * span;
      for (let px = 0; px < res; px++) {
        const wx = cx - radius + (px + 0.5) / res * span;
        const vis = fogVis(wx, wz);
        const o = (px + py * res) * 4;
        const fogR = 7 + ((px * 13 ^ py * 7) & 3);
        const fogG = 18 + ((px * 11 ^ py * 5) & 3);
        const fogB = 27 + ((px * 7 ^ py * 13) & 3);
        if (vis <= 0.01) {
          d[o] = fogR; d[o + 1] = fogG; d[o + 2] = fogB; d[o + 3] = 255;
          continue;
        }
        const b = biomeAt(wx, wz);
        const h = b.h;
        let r, gr, bl;
        if (h < 0) {
          const t = clamp(-h / 36, 0, 1);
          const sh = sstep(-5, 0, h);
          r = mix(10, 44, sh) * (1 - 0.35 * t);
          gr = mix(54, 178, sh) * (1 - 0.35 * t);
          bl = mix(78, 188, sh) * (1 - 0.25 * t);
          if (b.mystic > 0.5) { r = mix(r, 72, 0.35); bl = mix(bl, 145, 0.35); }
        } else if (h < 2.8) {
          r = 228; gr = 208; bl = 158;
        } else if (b.mystic > 0.52) {
          r = 74; gr = 86; bl = 152;
        } else if (h > 24.5) {
          r = 222; gr = 232; bl = 240;
        } else if (h > 15.5) {
          const t = clamp((h - 15.5) / 9, 0, 1);
          r = mix(116, 152, t); gr = mix(120, 154, t); bl = mix(118, 156, t);
        } else {
          r = mix(98, 48, b.moist);
          gr = mix(148, 118, b.moist);
          bl = mix(64, 58, b.moist);
        }
        d[o] = mix(fogR, r, vis);
        d[o + 1] = mix(fogG, gr, vis);
        d[o + 2] = mix(fogB, bl, vis);
        d[o + 3] = 255;
      }
    }
    g.putImageData(img, 0, 0);
  }

  function arrow(g, c, a) {
    g.setTransform(1, 0, 0, 1, c, c); g.rotate(F[YAW]);
    g.beginPath(); g.moveTo(0, -9 * a); g.lineTo(6 * a, 7 * a); g.lineTo(0, 3.5 * a); g.lineTo(-6 * a, 7 * a); g.closePath();
    g.fillStyle = '#fff'; g.fill(); g.lineWidth = 1.5 * a; g.strokeStyle = '#03222d'; g.stroke();
    g.setTransform(1, 0, 0, 1, 0, 0);
  }

  const mmC = $('n'), mg = mmC.getContext('2d'), mmBox = $('nm'), mmTxt = $('nc'), MMR = 420;
  const wgC = $('wc'), wg = wgC.getContext('2d'), wgBox = $('wg'), wgTxt = $('wt');
  let wgPx = 0, wgT = 0;
  function windGauge(dtr) {
    if (wgBox.hidden || menu) return;
    const S = (wgC.clientWidth * devicePixelRatio) | 0; if (!S) return;
    if (S !== wgPx) { wgC.width = wgC.height = wgPx = S; }
    const c = S / 2, dp = S / 84, rOuter = c - 4 * dp, rInner = c - 11 * dp;
    wg.setTransform(1, 0, 0, 1, 0, 0);
    wg.clearRect(0, 0, S, S);

    // Dial background
    wg.beginPath(); wg.arc(c, c, rOuter, 0, TAU);
    wg.fillStyle = '#051824d8'; wg.fill();
    wg.lineWidth = 1.5 * dp; wg.strokeStyle = '#7ff3ff44'; wg.stroke();

    // Polar wind-efficiency gradient ring: shows exact relative boat speed at every heading angle
    // Pure black in the headwind dead-zone -> smooth shaded falloff peaking at tailwind (windAngle)
    const rRing = rOuter - 3.2 * dp;
    const NSEG = 48;
    const stepA = TAU / NSEG;
    wg.lineWidth = 6.2 * dp;
    for (let k = 0; k < NSEG; k++) {
      const midH = (k + 0.5) * stepA; // compass heading (0 = N)
      const wDot = cos(midH - windAngle); // +1 tailwind, 0 crosswind, -1 headwind
      let col;
      if (wDot < -0.52) {
        col = '#02060a'; // black no-go headwind zone (boat will not sail here)
      } else {
        const eff = clamp((wDot + 0.52) / 1.52, 0, 1); // 0 at edge of no-go -> 1 at pure tailwind
        const e2 = eff * eff * (0.45 + 0.55 * windStr);
        // Smooth gradient from near-black -> muted teal -> vivid saturated emerald/cyan at peak speed
        const r = round(mix(6, 18, eff) * (1 - 0.3 * e2));
        const g = round(mix(24, 225, e2));
        const b = round(mix(34, 195, eff * (0.5 + 0.5 * windStr)));
        col = `rgb(${r},${g},${b})`;
      }
      const a0 = k * stepA - PI * 0.5 - 0.015;
      const a1 = (k + 1) * stepA - PI * 0.5 + 0.015;
      wg.beginPath();
      wg.arc(c, c, rRing, a0, a1);
      wg.strokeStyle = col;
      wg.stroke();
    }
    // Thin inner bezel separator
    wg.beginPath(); wg.arc(c, c, rInner, 0, TAU);
    wg.lineWidth = 1 * dp; wg.strokeStyle = '#7ff3ff38'; wg.stroke();

    // Subtle cardinal ticks inside bezel
    wg.strokeStyle = '#7ff3ff55'; wg.lineWidth = 1.2 * dp;
    for (let k = 0; k < 8; k++) {
      const a = k * PI * 0.25;
      const len = k % 2 === 0 ? 5 * dp : 2.5 * dp;
      wg.beginPath();
      wg.moveTo(c + cos(a) * (rInner - len), c + sin(a) * (rInner - len));
      wg.lineTo(c + cos(a) * rInner, c + sin(a) * rInner);
      wg.stroke();
    }

    // Wind direction arrow (points in direction wind is blowing, scaled by windStr)
    wg.save();
    wg.translate(c, c);
    wg.rotate(windAngle);
    const aLen = rInner * (0.52 + 0.34 * windStr);
    wg.beginPath();
    wg.moveTo(0, -aLen);
    wg.lineTo(6.5 * dp, 2 * dp);
    wg.lineTo(2 * dp, 0);
    wg.lineTo(2 * dp, aLen * 0.62);
    wg.lineTo(-2 * dp, aLen * 0.62);
    wg.lineTo(-2 * dp, 0);
    wg.lineTo(-6.5 * dp, 2 * dp);
    wg.closePath();
    wg.fillStyle = '#38bdf8';
    wg.fill();
    wg.lineWidth = 1 * dp; wg.strokeStyle = '#e0f7ff'; wg.stroke();
    wg.restore();

    // Sail / Boat direction pointer on the rim (raft heading when sailing, player heading on foot)
    const heading = sailingRaft ? (-sailingRaft.rot) : F[YAW];
    wg.save();
    wg.translate(c, c);
    wg.rotate(heading);
    wg.beginPath();
    wg.moveTo(0, -(rOuter + 1.5 * dp));
    wg.lineTo(4.8 * dp, -(rInner - 2 * dp));
    wg.lineTo(-4.8 * dp, -(rInner - 2 * dp));
    wg.closePath();
    wg.fillStyle = sailingRaft ? '#fbbf24' : '#ffffffcc';
    wg.fill();
    wg.lineWidth = 1 * dp; wg.strokeStyle = '#031b26'; wg.stroke();
    wg.restore();

    // 3 Sail-level pips at bottom inside dial when sailing
    if (sailingRaft) {
      const sLvl = sailingRaft.sail || 0;
      for (let i = 0; i < 3; i++) {
        wg.beginPath();
        wg.arc(c + (i - 1) * 7 * dp, c + rInner - 5.5 * dp, 2.3 * dp, 0, TAU);
        wg.fillStyle = i < sLvl ? '#4ade80' : '#ffffff2e';
        wg.fill();
      }
    }

    if ((wgT += dtr) > 200) {
      wgT = 0;
      const mph = round(5 + windStr * 17);
      const kph = round(mph * 1.609);
      if (sailingRaft) {
        const sTag = ['REEFED', 'LOW', 'HALF', 'FULL'][sailingRaft.sail || 0];
        wgTxt.textContent = `${mph} mph · ${kph} kph\n${sTag} · ${round(sailPowerPct * 100)}%`;
      } else {
        wgTxt.textContent = `${mph} mph · ${kph} kph`;
      }
    }
  }
  const mmOff = document.createElement('canvas');
  const mmF = ['', ''];
  let mmPx = 0, mmCx = 1e9, mmCz = 1e9, mmT = 0, mmRepaintT = 999;
  function minimap(dtr) {
    if (mmBox.hidden || menu) return;
    const S = (mmC.clientWidth * devicePixelRatio) | 0; if (!S) return;
    const c = S / 2, dp = S / 160, s = (c - 14 * dp) / MMR;
    if (S !== mmPx) { mmC.width = mmC.height = mmPx = S; mmF[0] = `800 ${9 * dp}px system-ui, sans-serif`; mmF[1] = `900 ${12 * dp}px system-ui, sans-serif`; }
    const px = F[CX], pz = F[CZ];
    if (hypot(px - lastFogX, pz - lastFogZ) > 16) revealFogAt(px, pz);
    mmRepaintT += dtr;
    if ((mmDirty && mmRepaintT > 300) || abs(px - mmCx) > 28 || abs(pz - mmCz) > 28) {
      mmDirty = false;
      mmRepaintT = 0;
      mmCx = px; mmCz = pz;
      paintBiomeMap(mmOff, mmCx, mmCz, MMR + 60, 96);
    }
    mg.setTransform(1, 0, 0, 1, 0, 0); mg.clearRect(0, 0, S, S);
    mg.save(); mg.beginPath(); mg.arc(c, c, c - dp, 0, TAU); mg.clip();
    const ox = (mmCx - px) * s, oz = (mmCz - pz) * s, half = (MMR + 60) * s;
    mg.drawImage(mmOff, c + ox - half, c + oz - half, half * 2, half * 2);
    mg.lineWidth = dp; mg.strokeStyle = '#7ff3ff26';
    for (let k = 200; k < MMR + 200; k += 200) { mg.beginPath(); mg.arc(c, c, k * s, 0, TAU); mg.stroke(); }
    mg.restore();
    mg.beginPath(); mg.arc(c, c, c - dp, 0, TAU); mg.lineWidth = 1.5 * dp; mg.strokeStyle = '#7ff3ffb3'; mg.stroke();
    mg.font = mmF[1]; mg.textAlign = 'center'; mg.textBaseline = 'middle';
    const e = c - 8 * dp;
    mg.fillStyle = '#ff6b6b'; mg.fillText('N', c, c - e);
    mg.fillStyle = '#e8fbff'; mg.fillText('S', c, c + e); mg.fillText('E', c + e, c); mg.fillText('W', c - e, c);
    arrow(mg, c, dp);
    if ((mmT += dtr) > 250) {
      mmT = 0;
      let hd = (F[YAW] * 180 / PI) % 360; if (hd < 0) hd += 360;
      const y = F[CY];
      mmTxt.textContent = `${regionName(px, pz)} · ${fmtClock(dayTime)}\nx ${num(px)} z ${num(pz)} · ${y < 0 ? `${round(-y)}m deep` : `${y.toFixed(1)}m`} · ${COMPASS[round(hd / 45) % 8]}`;
    }
  }

  const bmC = $('bc'), bg = bmC.getContext('2d'), bmBox = $('bm'), BMR = 2000, BMG = 500;
  const bmOff = document.createElement('canvas');
  const bmF = ['', '', '', ''], gridL = [new Map(), new Map()];
  let bmPx = 0, bmCx = 1e9, bmCz = 1e9;
  const gridLabel = (axis, v) => { const m = gridL[axis]; let t = m.get(v); if (t === undefined) m.set(v, t = (axis ? 'z ' : 'x ') + num(v)); return t; };
  function compass(g, t, x, y, dp, col) {
    g.beginPath(); g.arc(x, y, 15 * dp, 0, TAU); g.fillStyle = '#062c3ae6'; g.fill();
    g.lineWidth = dp; g.strokeStyle = '#7ff3ff80'; g.stroke(); g.fillStyle = col; g.fillText(t, x, y + dp);
  }
  function bigMap() {
    if (bmBox.hidden || menu) return;
    const S = (bmC.clientWidth * devicePixelRatio) | 0; if (!S) return;
    const c = S / 2, dp = S / 600, s = S / (2 * BMR);
    if (S !== bmPx) {
      bmC.width = bmC.height = bmPx = S;
      bmF[0] = `800 ${12 * dp}px system-ui, sans-serif`; bmF[1] = `600 ${10 * dp}px ui-monospace, Consolas, monospace`;
      bmF[2] = `900 ${20 * dp}px system-ui, sans-serif`; bmF[3] = `800 ${11 * dp}px system-ui, sans-serif`;
    }
    const px = F[CX], pz = F[CZ];
    if (hypot(px - lastFogX, pz - lastFogZ) > 16) revealFogAt(px, pz);
    if (bmDirty || abs(px - bmCx) > 120 || abs(pz - bmCz) > 120) {
      bmDirty = false;
      bmCx = px; bmCz = pz;
      paintBiomeMap(bmOff, bmCx, bmCz, BMR + 200, 220);
    }
    bg.setTransform(1, 0, 0, 1, 0, 0);
    const ox = (bmCx - px) * s, oz = (bmCz - pz) * s, half = (BMR + 200) * s;
    bg.drawImage(bmOff, c + ox - half, c + oz - half, half * 2, half * 2);
    bg.lineWidth = dp; bg.strokeStyle = '#ffffff22'; bg.fillStyle = '#e8fbffcc'; bg.font = bmF[1];
    bg.textAlign = 'left'; bg.textBaseline = 'bottom';
    for (let v = ceil((px - BMR) / BMG) * BMG; v <= px + BMR; v += BMG) { const x = c + (v - px) * s; bg.beginPath(); bg.moveTo(x, 0); bg.lineTo(x, S); bg.stroke(); bg.fillText(gridLabel(0, v), x + 3 * dp, S - 3 * dp); }
    for (let v = ceil((pz - BMR) / BMG) * BMG; v <= pz + BMR; v += BMG) { const y = c + (v - pz) * s; bg.beginPath(); bg.moveTo(0, y); bg.lineTo(S, y); bg.stroke(); bg.fillText(gridLabel(1, v), 4 * dp, y - 2 * dp); }
    // Milestone 8: Radial Progression Rings (400m / 1400m / 3000m) & Cardinal Civilization Overlays
    const ox0 = c + (0 - px) * s, oz0 = c + (0 - pz) * s;
    bg.save();
    bg.setLineDash([6 * dp, 5 * dp]);
    bg.lineWidth = 1.4 * dp;
    bg.strokeStyle = '#7ff3ff55';
    for (const rad of [400, 1400, 3000]) {
      bg.beginPath(); bg.arc(ox0, oz0, rad * s, 0, TAU); bg.stroke();
    }
    bg.setLineDash([]);
    bg.font = bmF[0]; bg.textAlign = 'center'; bg.textBaseline = 'middle';
    const labels = [
      ['⚙ IRON DOMINION (N)', 0, -1100, '#fbbf24'],
      ['☀ SOLARIS LATTICE (S)', 0, 1100, '#38bdf8'],
      ['🔮 OBSIDIAN CONCLAVE (W)', -1100, 0, '#c084fc'],
      ['🌿 VERDANT COMMUNION (E)', 1100, 0, '#4ade80'],
      ['⚔ NE WAR ZONE', 950, -950, '#fca5a5cc'],
      ['⚔ NW WAR ZONE', -950, -950, '#fca5a5cc'],
      ['⚔ SE WAR ZONE', 950, 950, '#fca5a5cc'],
      ['⚔ SW WAR ZONE', -950, 950, '#fca5a5cc'],
    ];
    for (const [txt, lx, lz, col] of labels) {
      if (fogVis(lx, lz) < 0.25) continue;
      const sx = c + (lx - px) * s, sy = c + (lz - pz) * s;
      if (sx > 20 && sx < S - 20 && sy > 20 && sy < S - 20) {
        bg.fillStyle = '#031520b8'; bg.fillRect(sx - 74 * dp, sy - 9 * dp, 148 * dp, 18 * dp);
        bg.fillStyle = col; bg.fillText(txt, sx, sy);
      }
    }
    bg.restore();
    bg.font = bmF[2]; bg.textAlign = 'center'; bg.textBaseline = 'middle';
    compass(bg, 'N', c, 20 * dp, dp, '#ff6b6b'); compass(bg, 'S', c, S - 34 * dp, dp, '#e8fbff');
    compass(bg, 'E', S - 20 * dp, c, dp, '#e8fbff'); compass(bg, 'W', 56 * dp, c, dp, '#e8fbff');
    bg.font = bmF[3]; bg.textAlign = 'left'; bg.textBaseline = 'top'; bg.fillStyle = '#fff';
    bg.fillText(`WORLD MAP (SEED ${WORLD_SEED}) · ${fmtClock(dayTime)} · J CODEX · M CLOSE`, 12 * dp, 10 * dp);
    const bw = 500 * s, bx = S - 16 * dp - bw, by = S - 30 * dp;
    bg.fillStyle = '#e8fbff'; bg.fillRect(bx, by, bw, 2 * dp); bg.fillRect(bx, by - 4 * dp, dp, 6 * dp); bg.fillRect(bx + bw - dp, by - 4 * dp, dp, 6 * dp);
    bg.textAlign = 'center'; bg.textBaseline = 'bottom'; bg.fillText('500 m', bx + bw / 2, by - 4 * dp);
    arrow(bg, c, 1.6 * dp);
  }

  // ---------------------------------------------------------------- raycast targeting & harvesting
  const ZERO_INST = new Float32Array(12);
  const ZERO_ANIM = new Float32Array(8);
  let aimTarget = null; // { chunk, node, dist }

  function raycastNodes() {
    const ox = F[CX], oy = F[CY], oz = F[CZ];
    const dx = F[FX], dy = F[FY], dz = F[FZ];
    const maxDist = 6.8;
    const faunaDist = (player.getSelectedDef()?.range || maxDist) + (player.state.augBonuses.rangeAdd || 0);
    const ci = floor(ox / CHK), cj = floor(oz / CHK);
    const t = F[TIME];
    let best = null, bestT = faunaDist;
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
            if (proj < 0.2 || proj > limT) continue;
            const d2 = (bx * bx + by * by + bz * bz) - proj * proj;
            if (d2 <= nd.r * nd.r) {
              const tHit = proj - sqrt(nd.r * nd.r - d2);
              if (tHit >= 0.15 && tHit < limT) { bestT = tHit; best = { chunk: ch, node: nd, dist: tHit }; }
            }
          }
        }
        // Also raycast live land fauna (pre-cull by anchor distance BEFORE calling faunaPos/landH)
        const isNightRay = dayTime < 0.25 || dayTime > 0.73;
        if (ch.fauna) for (const f of ch.fauna) {
          if (f.dead) continue;
          if (f.kind === 'coconutCrab' && !isNightRay) continue;
          const rad = f.kind === 'deer' ? 0.95 * f.sz : (f.kind === 'wolf' || f.kind === 'leopard' || f.kind === 'coconutCrab') ? 0.78 * f.sz : 0.42 * f.sz;
          const ax = (f.ai ? f.ai.x : f.ax) - ox, az = (f.ai ? f.ai.z : f.az) - oz;
          const maxR = faunaDist + rad + (f.ai ? 1.5 : (f.R || 0) + 1.5);
          if (ax * ax + az * az > maxR * maxR) continue;
          const p = faunaPos(f, t);
          const bx = p[0] - ox, by = p[1] - oy, bz = p[2] - oz;
          if (bx * bx + bz * bz > (faunaDist + rad + 1) * (faunaDist + rad + 1)) continue;
          const proj = bx * dx + by * dy + bz * dz;
          if (proj < 0.2 || proj > bestT) continue;
          const d2 = (bx * bx + by * by + bz * bz) - proj * proj;
          if (d2 <= rad * rad) {
            const tHit = max(0.15, proj - sqrt(rad * rad - d2));
            if (tHit < bestT) { bestT = tHit; best = { chunk: ch, node: f, dist: tHit }; }
          }
        }
      }
    }
    for (let i = 0; i < dynMobs.length; i++) {
      const m = dynMobs[i];
      if (m.dead) continue;
      const bx = m.x - ox, by = (m.y + m.h * 0.5) - oy, bz = m.z - oz;
      const maxR = faunaDist + m.r + 1;
      if (bx * bx + bz * bz > maxR * maxR) continue;
      const proj = bx * dx + by * dy + bz * dz;
      if (proj < 0.2 || proj > bestT) continue;
      const d2 = (bx * bx + by * by + bz * bz) - proj * proj;
      if (d2 <= m.r * m.r) {
        const tHit = max(0.15, proj - sqrt(m.r * m.r - d2));
        if (tHit < bestT) { bestT = tHit; best = { chunk: null, node: m, dist: tHit }; }
      }
    }
    for (let i = 0; i < buildings.length; i++) {
      const b = buildings[i];
      if ((sailingRaft && b === sailingRaft) || (drivingTank && b === drivingTank)) continue;
      if (!isMachineType(b.type) && b.type !== 'workbench' && b.type !== 'campfire' && b.type !== 'hearth' && b.type !== 'culinary_forge' && b.type !== 'raft' && b.type !== 'tank' && b.type !== 'door' && b.type !== 'bed' && b.type !== 'crude_bed') continue;
      const bx = b.x - ox, bz = b.z - oz;
      const reach = maxDist + 3 + (b.length || 0) * 0.6;
      if (bx * bx + bz * bz > reach * reach) continue;
      const limT = min(bestT, maxDist);
      const testB = b.type === 'door' && b.open ? { ...b, rot: b.rot + PI * 0.5, open: false } : b;
      for (let s = 0.5; s < limT; s += 0.25) {
        if (buildingPieceD(testB, ox + dx * s, oy + dy * s, oz + dz * s) > -0.15) {
          bestT = s;
          const nt =
            b.type === 'workbench' ? 'workbench' :
            b.type === 'campfire' ? 'campfire' :
            b.type === 'hearth' ? 'hearth' :
            b.type === 'culinary_forge' ? 'culinary_forge' :
            b.type === 'hub' ? 'hub' :
            b.type === 'raft' ? 'raft' :
            b.type === 'tank' ? 'tank' :
            b.type === 'door' ? 'door' :
            (b.type === 'bed' || b.type === 'crude_bed') ? 'bed' :
            b.type === 'booster' ? 'booster' :
            b.type === 'stardrive' ? 'stardrive' :
            b.type === 'alembic' ? 'alembic' :
            b.type === 'plan_gate' ? 'plan_gate' :
            b.type === 'sanctuary' ? 'sanctuary' :
            b.type === 'planar_altar' ? 'planar_altar' :
            'machine';
          best = { chunk: null, node: { id: b.id + (b.open ? '_o' : ''), name: PIECE_MAP[b.type].name, type: nt, hp: 1, maxHp: 1, building: b }, dist: s };
          break;
        }
      }
    }
    aimTarget = best;
    hudUI.setTarget(best ? best.node : null);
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

  function removeNodeFromChunk(ch, nd) {
    nd.dead = true;
    if (nd.type === 'dynMob') return;
    markHarvested(nd.id);
    if (nd.type === 'fauna') {
      const gpuBuf =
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
    let gpuBuf = null;
    if (nd.bufKind === 'palms') gpuBuf = ch.palms.buf;
    else if (nd.bufKind === 'fanPalms') gpuBuf = ch.fanPalms.buf;
    else if (nd.bufKind === 'ferns') gpuBuf = ch.ferns.buf;
    else if (nd.bufKind === 'elephantEars') gpuBuf = ch.elephantEars.buf;
    else if (nd.bufKind === 'fronds') gpuBuf = ch.fronds.buf;
    else if (nd.bufKind === 'pines') gpuBuf = ch.pines[nd.variant]?.buf;
    else if (nd.bufKind === 'oaks') gpuBuf = ch.oaks[nd.variant]?.buf;
    else if (nd.bufKind === 'crystals') gpuBuf = ch.crystals.buf;
    else if (nd.bufKind === 'spawners') gpuBuf = ch.spawners?.[nd.variant]?.buf;
    else if (nd.bufKind === 'solid') gpuBuf = ch.ibS;
    if (gpuBuf) Q.writeBuffer(gpuBuf, (nd.finalIdx ?? nd.instIdx) * 48, ZERO_INST);
    if (ch.propCol) {
      for (const [cell, off] of nd.sphRefs) ch.propCol.sph[cell][off + 3] = 0;
      for (const [cell, off] of nd.capRefs) ch.propCol.cap[cell][off + 6] = 0;
    }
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
    const reqCost = isMat ? costForMaterial(piece, matObj.id) : piece.cost;
    const ok = player.hasIngredients(reqCost);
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
      const hx = ox + dx * hitT, hz = oz + dz * hitT;
      const hy = oy + dy * hitT;
      const pl = snapPlacement(piece.id, hx, hy, hz, buildRot, buildings, buildMode);
      if (piece.id === 'raft') {
        const wy = swellY(pl.x, pl.z, F[TIME]);
        const gy = ground(pl.x, hy + 4, pl.z, 18);
        pl.y = gy > wy + 0.15 && gy < 1e8 ? gy + 0.15 : wy + 0.05;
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
      const p0 = [buildPreview.x, buildPreview.y + POWER_MAST_Y[piece.id], buildPreview.z];
      let n = 0;
      for (let ti = 0; ti < targets.length && n < MAX_CABLE_GHOST; ti++) {
        const t = targets[ti];
        const segs = catenarySegments(p0, [t.x, t.y + POWER_MAST_Y[t.type], t.z]);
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
    if (!buildings.length) return;
    const ox = F[CX], oy = F[CY], oz = F[CZ];
    const dx = F[FX], dy = F[FY], dz = F[FZ];
    for (let t = 1.0; t <= 10.0; t += 0.2) {
      const px = ox + dx * t, py = oy + dy * t, pz = oz + dz * t;
      for (let i = buildings.length - 1; i >= 0; i--) {
        if (buildingPieceD(buildings[i], px, py, pz) > -0.15) {
          const removed = buildings.splice(i, 1)[0];
          if (machOpen && machOpen.id === removed.id) toggleMach(null);
          const def = PIECE_MAP[removed.type];
          if (def) {
            const refund = removed.cost || def.cost;
            const parts = [];
            for (const [id, qty] of Object.entries(refund)) {
              player.addItem(id, qty);
              parts.push(`+${qty} ${ITEMS[id].icon}`);
            }
            player.showLoot(`Dismantled ${def.name} (${parts.join(' ')})`);
          }
          rebuildBuildingBuffers();
          playSfx('break');
          scheduleSave();
          hudUI.sync();
          return;
        }
      }
    }
  }

  function primaryAction() {
    if (drivingTank) {
      if (player.state.actionCooldown > 0) return;
      player.state.actionCooldown = 0.55;
      player.state.hitPulse = 1.0;
      const tEff = (player.state.resonance.techEff || 1) * (player.state.augBonuses.toolMult || 1);
      bolts.push({
        x: F[CX] + F[FX] * 2.2, y: F[CY] + F[FY] * 2.2 - 0.1, z: F[CZ] + F[FZ] * 2.2,
        vx: F[FX] * 55, vy: F[FY] * 55, vz: F[FZ] * 55,
        life: 2.0, dmg: round(160 * tEff), mat: 18,
      });
      playSfx('cannon');
      hudUI.sync();
      return;
    }
    const def = player.getSelectedDef();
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
          playSfx('mine');
          player.setStatus(`Belt anchored at ${beltStart.label} — click destination`, 1.6);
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
          id: `b_${Date.now().toString(36)}_${buildings.length}`,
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
        playSfx('chop');
        scheduleSave();
        hudUI.sync();
        return;
      }
      if (!buildPreview.ok) {
        player.setStatus('Not enough materials', 1.2);
        hudUI.sync();
        return;
      }
      const reqCost = buildPreview.cost || buildPreview.piece.cost;
      if (!player.consumeIngredients(reqCost)) return;
      const matObj = buildPreview.matObj || null;
      const newB = {
        id: `b_${Date.now().toString(36)}_${buildings.length}`,
        type: buildPreview.piece.id,
        x: buildPreview.x,
        y: buildPreview.y,
        z: buildPreview.z,
        rot: buildPreview.rot,
        matTier: matObj ? matObj.id : null,
        hp: matObj ? matObj.hp : 100,
        maxHp: matObj ? matObj.hp : 100,
        cost: reqCost,
      };
      ensureMachineState(newB);
      buildings.push(newB);
      buildLocked = false;
      rebuildBuildingBuffers();
      triggerVmSwing(def, true);
      playSfx('chop');
      player.gainSkillXp('construction', 10);
      if (buildPreview.piece.machine) player.gainSkillXp('industry', 5);
      const pieceLabel = matObj ? `${matObj.icon} ${matObj.name} ${buildPreview.piece.name}` : `${buildPreview.piece.icon} ${buildPreview.piece.name}`;
      if (!player.state.creative && Math.random() < (player.state.skillBonuses.buildRefundChance || 0)) {
        const firstMat = Object.keys(reqCost)[0];
        if (firstMat) {
          player.addItem(firstMat, 1);
          player.showLoot(`Placed ${pieceLabel} (🔨 +1 ${ITEMS[firstMat].icon} saved!)`);
        }
      } else {
        player.showLoot(`Placed ${pieceLabel}`);
      }
      scheduleSave();
      hudUI.sync();
      return;
    }
    if (def.kind === 'food') {
      if (player.useSelected()) { playSfx('craft'); scheduleSave(); hudUI.sync(); }
      return;
    }
    if (def.kind === 'gun' || def.kind === 'laser') {
      if (player.state.actionCooldown > 0) return;
      const isLaser = def.kind === 'laser';
      const skb = player.state.skillBonuses;
      const tEff = (player.state.resonance.techEff || 1) * (player.state.augBonuses.toolMult || 1) * (skb.techDmgMult || 1) * (skb.combatMult || 1);
      player.gainSkillXp('industry', 3);
      player.gainSkillXp('combat', 3);
      player.state.actionCooldown = isLaser ? 0.18 : 0.24;
      player.state.hitPulse = 1.0;
      triggerVmSwing(def, true);
      const spd = isLaser ? 85 : 52;
      bolts.push({
        x: F[CX] + F[FX] * 1.0, y: F[CY] + F[FY] * 1.0 - 0.1, z: F[CZ] + F[FZ] * 1.0,
        vx: F[FX] * spd, vy: F[FY] * spd, vz: F[FZ] * spd,
        life: isLaser ? 0.9 : 1.6, dmg: round((def.huntDmg || 85) * tEff), mat: isLaser ? 17 : 18,
      });
      playSfx(isLaser ? 'laser' : 'cannon');
      if (player.state.resonance.interference > 0.2) player.setStatus(`⚠ Tech/Magic Interference (${round(player.state.resonance.techEff * 100)}% power)`, 1.4);
      hudUI.sync();
      return;
    }
    if (aimTarget && !aimTarget.node.dead && aimTarget.node.type !== 'machine' && aimTarget.node.type !== 'workbench' && aimTarget.node.type !== 'campfire' && aimTarget.node.type !== 'hearth' && aimTarget.node.type !== 'culinary_forge' && aimTarget.node.type !== 'hub' && aimTarget.node.type !== 'raft' && aimTarget.node.type !== 'tank' && aimTarget.node.type !== 'door' && aimTarget.node.type !== 'bed' && aimTarget.node.type !== 'booster' && aimTarget.node.type !== 'stardrive' && aimTarget.node.type !== 'alembic' && aimTarget.node.type !== 'plan_gate' && aimTarget.node.type !== 'sanctuary' && aimTarget.node.type !== 'planar_altar' && aimTarget.node.type !== 'ruin' && aimTarget.node.type !== 'skeleton') {
      const { chunk, node } = aimTarget;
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
      const isPickup = node.type === 'pebble' || node.type === 'frond';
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
      const resMult = node.type === 'fauna'
        ? (MOB_RESIST[node.kind]?.[dType] ?? 1.0)
        : (node.type === 'dynMob' || node.type === 'spawner')
          ? (node.weakTo === dType ? 1.5 : 1.0)
          : 1.0;
      let dmg = max(1, round(rawDmg * axMult * resMult));
      let specNote = '';
      if (node.type === 'spawner') {
        for (const dm of dynMobs) if (!dm.dead && dm.spawnerId === node.id) dm.aggro = true;
      } else if (node.type === 'dynMob') {
        node.aggro = true;
      }
      // Resource hardness / tool-tier gating (Ring 1 = T1, Ring 2 = T2, Ring 3 = T3)
      const minT = node.minTier || 0;
      const toolT = def.tier ?? 0;
      if (minT > 0 && !player.state.creative && node.type !== 'fauna' && node.type !== 'spawner' && toolT < minT) {
        dmg = max(1, round(dmg * 0.15));
        const reqLbl = minT === 1 ? 'Tier-1 Stone tool' : minT === 2 ? 'Tier-2 Copper/Antler tool' : 'Tier-3+ Capital tool';
        specNote = ` · ⚠ Hard (Needs ${reqLbl})`;
      }
      if (node.type === 'fauna') {
        if (def.special === 'silent_crit' && Math.random() < 0.35) {
          dmg *= 2;
          specNote = ' · 🌙 CRIT 2×!';
        } else if (def.special === 'solar_flare') {
          solarCombo = (solarCombo + 1) % 3;
          if (solarCombo === 0) {
            dmg += 55;
            player.state.stamina = min(player.state.maxStamina, player.state.stamina + 15);
            specNote = ' · ☀️ SOLAR FLARE +55!';
          }
        } else if (def.special === 'soul_leech') {
          const heal = max(1, round(dmg * 0.20));
          player.state.health = min(player.state.maxHealth, player.state.health + heal);
          specNote = ` · 🩸 +${heal} HP`;
        } else if (def.special === 'verdant_drain') {
          player.state.mana = min(player.state.maxMana, player.state.mana + 18);
          player.state.health = min(player.state.maxHealth, player.state.health + 8);
          specNote = ' · 🌿 +18 MP +8 HP';
        } else if (def.special === 'shockwave') {
          const tNow = F[TIME];
          const p0 = faunaPos(node, tNow);
          const splash = max(1, round(dmg * 0.45));
          let hits = 0;
          if (chunk.fauna) for (const f2 of chunk.fauna) {
            if (f2.dead || f2 === node) continue;
            const p2 = faunaPos(f2, tNow);
            if (hypot(p2[0] - p0[0], p2[2] - p0[2]) <= 6.0) {
              f2.hp = max(0, f2.hp - splash);
              hits++;
              if (f2.hp <= 0) removeNodeFromChunk(chunk, f2);
            }
          }
          if (hits > 0) specNote = ` · ⚡ SHOCKWAVE (${hits} hit)`;
        }
        if (def.healOnHit) {
          player.state.health = min(player.state.maxHealth, player.state.health + def.healOnHit);
          specNote += ` · +${def.healOnHit} HP`;
        }
        const dm = DMG_TYPE_META[dType] || DMG_TYPE_META.blunt;
        if (resMult >= 1.2) player.setStatus(`💥 WEAK! ${dmg} ${dm.label} (${resMult.toFixed(1)}×)${specNote}`, 1.2);
        else if (resMult <= 0.8) player.setStatus(`🛡 RESIST ${dmg} ${dm.label} (${resMult.toFixed(1)}×)${specNote}`, 1.2);
        else if (specNote) player.setStatus(`${dm.icon} ${dmg} ${dm.label}${specNote}`, 1.2);
      }
      node.hp = max(0, node.hp - dmg);
      player.gainSkillXp(node.type === 'tree' ? 'woodcutting' : node.type === 'fauna' ? 'combat' : 'mining', 4);
      playSfx(node.type === 'tree' || node.type === 'fauna' ? 'chop' : node.type === 'crystal' ? 'crystal' : 'mine');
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
          if (got > 0) parts.push(`+${got} ${ITEMS[itemId].icon} ${ITEMS[itemId].name}`);
        }
        playSfx('break');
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
    if (def.kind === 'mana') {
      const sp = player.getActiveSpell();
      const res = player.state.resonance;
      const skb = player.state.skillBonuses;
      const mEff = (res.magicEff || 1) * (player.state.augBonuses.spellMult || 1) * (skb.spellMult || 1);
      const cost = max(1, round(sp.cost * (player.state.research.t3 ? 0.75 : 1) * (skb.spellCostMult || 1) / (res.magicEff || 1)));
      if (player.state.actionCooldown > 0) return;
      if (player.state.mana < cost) { player.setStatus(`Need ${cost} Mana`, 1.1); hudUI.sync(); return; }
      player.state.mana = max(0, player.state.mana - cost);
      player.state.manaDelay = 0.85;
      player.state.actionCooldown = 0.35;
      player.state.hitPulse = 1.0;
      triggerVmSwing(def, true);
      player.gainSkillXp('arcane', 8);
      if (res.interference > 0.2) player.setStatus(`⚠ Tech/Magic Interference (${round(mEff * 100)}% power)`, 1.5);
      const isT2 = def.id === 'arcane_conduit';
      if (sp.id === 'bolt') {
        bolts.push({
          x: F[CX] + F[FX] * 0.9, y: F[CY] + F[FY] * 0.9 - 0.1, z: F[CZ] + F[FZ] * 0.9,
          vx: F[FX] * 32, vy: F[FY] * 32, vz: F[FZ] * 32,
          life: 2.2, dmg: round((isT2 ? 82 : 55) * mEff),
        });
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
        const rad = 8.5, pDmg = round((isT2 ? 68 : 42) * mEff);
        const ci = floor(F[CX] / CHK), cj = floor(F[CZ] / CHK);
        let hits = 0;
        for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
          const ch = chunks.get(ckey(ci + di, cj + dj));
          if (!ch || !ch.nodes) continue;
          for (const nd of ch.nodes) {
            if (nd.dead) continue;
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
  let kf = 0, kb = 0, kl = 0, kr = 0, ku = 0, kj = 0, kd = 0, ks = 0;
  let mdx = 0, mdy = 0, lkx = 0, lky = 0, l2x = 0, l2y = 0;
  let hN = 0, hMax = 0, hMin = 1e9, hPer = 1e9, hLate = 0, hTot = 0;
  let tId = -1, tN = 0, tx0 = 0, ty0 = 0, tx = 0, ty = 0;

  const bPlay = $('d');
  const release = () => { kf = kb = kl = kr = ku = kj = kd = ks = 0; tId = -1; tN = 0; };
  const ui = (m) => {
    if (dead) return;
    menu = m;
    body.className = m ? 'm' : document.pointerLockElement ? 'g p' : 'g';
    if (m) { release(); setTimeout(() => menu && bPlay.focus(), 100); }
    else document.activeElement?.blur?.();
  };
  const capture = () => {
    sound();
    const p = canvas.requestPointerLock?.({ unadjustedMovement: true });
    if (p && p.catch) p.catch(() => canvas.requestPointerLock()).catch(() => 0);
  };
  const go = () => {
    sound(); ui(false); bPlay.textContent = 'Resume';
    if (mob) document.documentElement.requestFullscreen?.()?.then(() => screen.orientation.lock('landscape')).catch(() => 0);
    if (!mob) capture();
  };
  bPlay.onclick = go;
  $('o').onclick = () => ui(true);
  $('q').querySelectorAll('button').forEach((b, i) => {
    if (i === 2 - LV) b.className = 'on';
    else b.onclick = () => { keep('vorx', 2 - i); location.reload(); };
  });
  document.addEventListener('pointerlockchange', () => {
    if (!document.pointerLockElement && !invOpen && !machOpen && !devOpen && performance.now() > suppressMenuUntil) ui(true);
    else if (document.pointerLockElement) ui(false);
  });

  // Save / Export / Import / New World buttons in Pause Menu
  $('btn-save').onclick = () => doSave(true);
  $('btn-export').onclick = async () => {
    const rec = await writeSave({
      seed: WORLD_SEED, dayTime, pos: [F[CX], F[CY], F[CZ]], yaw: F[YAW], pitch: F[PIT], walk: F[WALK], gnd: F[GND],
      player: player.exportState(), buildings, explored: Array.from(explored),
    });
    if (!rec) return;
    const blob = new Blob([JSON.stringify(rec, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `vorx-save-${WORLD_SEED}.json`;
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
      dead = true;
      if (data.seed) keep('vorxSeed', data.seed >>> 0);
      await writeSave(data);
      location.reload();
    } catch (err) {
      console.error('Import failed:', err);
    }
  };
  $('btn-reset').onclick = async () => {
    dead = true;
    await clearSave();
    keep('vorxSeed', (Math.random() * 0x7fffffff) | 1);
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
          if (drivingTank) {
          hudUI.syncActionHint(`🚜 ARMORED TANK · ${abs(tankSpeed).toFixed(1)} m/s · [W/S] Drive · [A/D] Steer · [LMB] Cannon (160 dmg) · [E] Exit`);
        } else if (sailingRaft) {
            sailingRaft.sail = 0;
            sailingRaft.sailVis = 0;
            sailingRaft = null; raftSpeed = 0;
            rebuildBuildingBuffers();
            playSfx('splash');
            player.setStatus('Disembarked Raft (Sail Down)', 1.4);
            break;
          }
          if (drivingTank) {
            drivingTank = null; tankSpeed = 0;
            playSfx('mine');
            player.setStatus('Exited Armored Tank', 1.3);
            break;
          }
          if (machOpen) { toggleMach(null); break; }
          if (!invOpen && aimTarget?.node?.type === 'tank') {
            drivingTank = aimTarget.node.building;
            tankSpeed = 0;
            playSfx('cannon');
            player.setStatus('Driving Armored Tank · W/S Drive · A/D Steer · LMB Cannon · E Exit', 2.2);
            break;
          }
          if (!invOpen && aimTarget?.node?.type === 'door') {
            const db = aimTarget.node.building;
            db.open = !db.open;
            rebuildBuildingBuffers();
            playSfx('chop');
            player.setStatus(db.open ? '🚪 Door Opened' : '🚪 Door Closed', 1.1);
            scheduleSave();
            hudUI.sync();
            break;
          }
          if (!invOpen && aimTarget?.node?.type === 'bed') {
            const bb = aimTarget.node.building;
            player.state.spawnPos = [bb.x, bb.y + 0.6, bb.z];
            const isNight = dayTime < 0.25 || dayTime > 0.72;
            if (isNight) {
              dayTime = 0.27; // 06:30 dawn
              player.state.health = player.state.maxHealth;
              player.state.stamina = player.state.maxStamina;
              player.state.mana = player.state.maxMana;
              playSfx('mana');
              player.showLoot('🛏️ Slept until dawn · Spawn point set & Vitals restored!', 2.8);
            } else {
              playSfx('craft');
              player.showLoot('🛏️ Respawn point set! (Rest here after dusk to sleep until dawn)', 2.4);
            }
            scheduleSave();
            hudUI.sync();
            break;
          }
          if (!invOpen && aimTarget?.node?.type === 'raft') {
            sailingRaft = aimTarget.node.building;
            raftSpeed = 0;
            playSfx('splash');
            player.setStatus('Boarded Sailing Raft · W/S Sail · A/D Steer · E Disembark', 2.2);
            break;
          }
          if (!invOpen && (aimTarget?.node?.type === 'ruin' || aimTarget?.node?.type === 'skeleton')) {
            const nd = aimTarget.node;
            const { isNew, entry } = player.discoverLore(nd.loreId);
            if (!nd.scanned) {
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
                  const civKey = cAt.warZone > 0.35 ? 'war' : (cAt.dom || 'north');
                  const uid = UNIQUE_WEAPONS_BY_CIV[civKey];
                  if (uid && ITEMS[uid] && player.countItem(uid) === 0) {
                    player.addItem(uid, 1);
                    relicMsg = ` · ✨ UNIQUE RELIC: ${ITEMS[uid].name}!`;
                  }
                }
              }
              player.showLoot(`📜 ${isNew ? 'Journal Found: ' : ''}${entry?.title || nd.name}${parts.length ? ` (${parts.join(' ')})` : ''}${relicMsg}`, 3.2);
              scheduleSave();
            }
            toggleMach({ id: 'codex', type: 'codex' });
            break;
          }
          if (!invOpen && (aimTarget?.node?.type === 'machine' || aimTarget?.node?.type === 'workbench' || aimTarget?.node?.type === 'campfire' || aimTarget?.node?.type === 'hearth' || aimTarget?.node?.type === 'culinary_forge' || aimTarget?.node?.type === 'hub' || aimTarget?.node?.type === 'booster' || aimTarget?.node?.type === 'stardrive' || aimTarget?.node?.type === 'alembic' || aimTarget?.node?.type === 'plan_gate' || aimTarget?.node?.type === 'sanctuary' || aimTarget?.node?.type === 'planar_altar')) { toggleMach(aimTarget.node.building); break; }
        }
        ku = v;
        break;
      case 'Space':
        if (v && !e.repeat && sailingRaft) {
          sailingRaft.sail = ((sailingRaft.sail || 0) + 1) % 4;
          const lbl = ['Reefed (Rowing)', 'Low Sail (1/3)', 'Half Sail (2/3)', 'Full Sail (3/3)'][sailingRaft.sail];
          playSfx('splash');
          player.setStatus(`⛵ ${lbl}`, 1.4);
          break;
        }
        kj = v;
        break;
      case 'KeyQ': kd = v; break;
      case 'ShiftLeft': case 'ShiftRight': ks = v; break;
      default:
        if (v && !e.repeat) {
          if (e.code === 'F3' || e.code === 'KeyH') { e.preventDefault(); hudStats = !hudStats; hTot = 0; hPer = 1e9; F[HUDT] = 1; if (!hudStats) info.textContent = ''; }
          else if (e.code === 'KeyP') mute();
          else if (e.code === 'KeyM') bmBox.hidden = !bmBox.hidden;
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
            if (machOpen) toggleMach(null, false);
            else if (invOpen) toggleInv(false, false);
            else if (beltStart) { beltStart = null; player.setStatus('Belt cancelled', 1.1); }
            else { doSave(false); ui(true); }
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
          else if (e.code === 'KeyZ' && player.getSelectedDef()?.kind === 'build') { beltStart = null; buildPieceIdx = (buildPieceIdx + BUILD_PIECES.length - 1) % BUILD_PIECES.length; }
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
            player.setStatus(`Material: ${m.icon} ${m.name} (${m.hp} HP · ${round(m.resist * 100)}% resist)`, 1.5);
            hudUI.sync();
          }
          else if (e.code === 'KeyR' && sailingRaft) {
            sailingRaft.sail = ((sailingRaft.sail || 0) + 1) % 4;
            const lbl = ['Reefed (Rowing)', 'Low Sail (1/3)', 'Half Sail (2/3)', 'Full Sail (3/3)'][sailingRaft.sail];
            playSfx('splash');
            player.setStatus(`⛵ ${lbl}`, 1.4);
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
          else if (e.code === 'KeyV' && player.getSelectedDef()?.kind === 'build') {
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
          else if (e.code === 'KeyX' && player.getSelectedDef()?.kind === 'build') { dismantleAimedBuilding(); }
          else if (e.code === 'BracketLeft') { dayTime = (dayTime - 0.04 + 1) % 1; }
          else if (e.code === 'BracketRight') { dayTime = (dayTime + 0.04) % 1; }
        }
    }
  };
  addEventListener('keydown', (e) => {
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
    if (devOpen) { toggleDev(false, true); return; }
    if (menu || invOpen || machOpen) return;
    if (document.pointerLockElement !== canvas) { capture(); return; }
    if (e.button === 0) primaryAction();
    else if (e.button === 2 && beltStart) { beltStart = null; player.setStatus('Belt cancelled', 1.1); hudUI.sync(); }
    else if (e.button === 2 && player.getSelectedDef()?.kind === 'build') dismantleAimedBuilding();
  });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  addEventListener('mousemove', (e) => { if (document.pointerLockElement === canvas) { mdx += e.movementX; mdy += e.movementY; } });
  addEventListener('blur', release);

  const touch = (e) => {
    e.preventDefault(); sound(); tN = e.touches.length;
    let f = null, first = false;
    for (let i = 0; i < tN; i++) if (e.touches[i].identifier === tId) f = e.touches[i];
    if (!f) { tId = -1; if (tN) { f = e.touches[0]; tId = f.identifier; first = true; } }
    if (f) {
      const x = rot.matches ? f.clientY : f.clientX, y = rot.matches ? -f.clientX : f.clientY, s = 1100 / min(innerWidth, innerHeight);
      if (first) { tx0 = x; ty0 = y; } else { mdx += (x - tx) * s; mdy += (y - ty) * s; }
      tx = x; ty = y;
    }
  };
  for (const n of ['touchstart', 'touchmove', 'touchend', 'touchcancel']) canvas.addEventListener(n, touch, { passive: false });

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
    if (!menu) dayTime = (dayTime + dt / DAY_LEN) % 1;
    deadline = performance.now() + (menu ? 12 : 5);
    for (const w of waiters.splice(0)) w();
    stream();

    {
      if (tId >= 0) {
        const tr = 4 / (innerWidth < innerHeight ? innerWidth : innerHeight);
        let jx = (tx - tx0) * tr, jy = (ty - ty0) * tr;
        jx = jx > 1 ? 1 : jx < -1 ? -1 : jx; jy = jy > 1 ? 1 : jy < -1 ? -1 : jy;
        lkx += jx * 1.5 * dt; lky += jy * dt;
      }
      const kq = 1 - exp(-dt * 30);
      lkx += mdx * 0.0022; lky += mdy * 0.0022; mdx = 0; mdy = 0;
      const ax = lkx * kq, ay = lky * kq; lkx -= ax; lky -= ay; l2x += ax; l2y += ay;
      const dyw = l2x * kq, dpt = l2y * kq; l2x -= dyw; l2y -= dpt;
      let yaw = F[YAW] + dyw;
      let pitch = F[PIT] - dpt;
      pitch = pitch < -1.55 ? -1.55 : pitch > 1.55 ? 1.55 : pitch;

      const wantFast = !!(ks || tN > 1);
      const fast = wantFast && player.canSprint();
      const mf = tId >= 0 ? 0.7 : kf - kb;
      const mr = kr - kl;
      const moving = abs(mf) > 0.01 || abs(mr) > 0.01;
      const cp = cos(pitch), sy = sin(yaw), cw = cos(yaw);

      let vx, vy, vz, x, y, z;
      let gliding = false;
      const skb = player.state.skillBonuses;
      const moveMult = (player.state.research.t4 ? 1.2 : 1.0) * (player.state.augBonuses.moveMult || 1) * (skb.moveMult || 1) * dev.speed;
      // Slowly shifting world wind direction & strength (unless locked via dev console)
      if (!menu && !windLocked) {
        windAngle = (windAngle + (sin(F[TIME] * 0.027) * 0.045 + cos(F[TIME] * 0.013) * 0.025) * dt + TAU) % TAU;
        windStr = 0.65 + 0.35 * sin(F[TIME] * 0.038 + 0.9);
      }
      const windX = sin(windAngle), windZ = -cos(windAngle);
      let sailWindLbl = '';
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
        const dRot = (kl - kr) * 1.45 * (skb.sailTurnMult || 1) * dt;
        sailingRaft.rot = (sailingRaft.rot + dRot) % TAU;
        yaw -= dRot; // rotate player view with the raft so mouse look is relative to the boat
        const sailLvl = sailingRaft.sail || 0; // 0 = reefed, 1 = low, 2 = half, 3 = full
        const targetVis = sailLvl / 3;
        sailingRaft.sailVis = (sailingRaft.sailVis ?? targetVis) + (targetVis - (sailingRaft.sailVis ?? targetVis)) * (1 - exp(-dt * 6));
        const rfx = -sin(sailingRaft.rot), rfz = -cos(sailingRaft.rot);
        const wDot = rfx * windX + rfz * windZ; // +1 tailwind, 0 crosswind, -1 headwind
        let tgtSp = 0;
        if (sailLvl === 0) {
          // Reefed: W rows forward, S rows backward in any direction with a rhythmic oar stroke
          const stroke = 0.86 + 0.14 * sin(F[TIME] * 5.2);
          tgtSp = (kf > 0 ? 5.8 * stroke : kb > 0 ? -3.8 * stroke : 0) * moveMult;
          sailPowerPct = 0;
          sailWindLbl = kf > 0 ? 'Rowing Fwd' : kb > 0 ? 'Rowing Back' : 'Rowing';
        } else {
          const sailFrac = [0, 0.38, 0.70, 1.0][sailLvl];
          if (wDot < -0.52) {
            tgtSp = (0.7 + (kf > 0 ? 1.4 : 0)) * moveMult;
            sailPowerPct = 0.08;
            sailWindLbl = 'Headwind!';
          } else {
            const windFactor = clamp(0.45 + 0.55 * (wDot + 0.52) / 1.52, 0.35, 1.0);
            sailPowerPct = clamp(sailFrac * windStr * windFactor, 0, 1);
            tgtSp = 17.5 * sailPowerPct * moveMult;
            if (kb > 0) tgtSp *= 0.35; // gentle brake
            sailWindLbl = wDot > 0.45 ? 'Tailwind' : 'Crosswind';
          }
        }
        raftSpeed += (tgtSp * (skb.sailSpeedMult || 1) - raftSpeed) * (1 - exp(-dt * 2.8));
        if (abs(raftSpeed) > 1.2) player.gainSkillXp('sailing', dt * 2.2);
        raftBumpCd = max(0, raftBumpCd - dt);
        const nx = sailingRaft.x + rfx * raftSpeed * dt;
        const nz = sailingRaft.z + rfz * raftSpeed * dt;
        const ry = sailingRaft.y;
        if (raftHullClear(nx, nz, rfx, rfz, ry, sailingRaft)) {
          sailingRaft.x = nx; sailingRaft.z = nz;
        } else if (abs(nx - sailingRaft.x) > 1e-4 && raftHullClear(nx, sailingRaft.z, rfx, rfz, ry, sailingRaft)) {
          sailingRaft.x = nx; raftSpeed *= 0.65;
        } else if (abs(nz - sailingRaft.z) > 1e-4 && raftHullClear(sailingRaft.x, nz, rfx, rfz, ry, sailingRaft)) {
          sailingRaft.z = nz; raftSpeed *= 0.65;
        } else {
          if (abs(raftSpeed) > 1.8 && raftBumpCd <= 0) { playSfx('stone'); raftBumpCd = 0.55; }
          raftSpeed = 0;
        }
        // Smooth 5-point hull buoyancy riding directly on the actual wave surface (resting cleanly on sand in shallows)
        const tgtY = raftSurfaceY(sailingRaft.x, sailingRaft.z, sailingRaft.rot, F[TIME]);
        sailingRaft.y += (tgtY - sailingRaft.y) * (1 - exp(-dt * 12));
        updateBuildingGroupInPlace('raft');
        // Helm position at stern (+0.95 m local z), eye height 1.65 m looking cleanly under the high-cut sail
        x = sailingRaft.x - rfx * 0.95; y = sailingRaft.y + 1.65; z = sailingRaft.z - rfz * 0.95;
        vx = rfx * raftSpeed; vy = 0; vz = rfz * raftSpeed;
        F[WALK] = 1; F[GND] = sailingRaft.y + 0.25;
      } else if (F[WALK] && !chunkAt(F[CX], F[CZ])) {
        vx = vy = vz = 0; x = F[CX]; y = F[CY]; z = F[CZ];
      } else if (F[WALK]) {
        const sp = (fast ? 9.2 : 4.4) * moveMult, k = 1 - exp(-dt * 8);
        if (fast && moving) player.gainSkillXp('athletics', dt * 2.0);
        vx = F[VX] + ((sy * mf + cw * mr) * sp - F[VX]) * k;
        vz = F[VZ] + ((-cw * mf + sy * mr) * sp - F[VZ]) * k;
        vy = F[VY];
        x = F[CX] + vx * dt; y = F[CY]; z = F[CZ] + vz * dt;
        if (chunkAt(F[CX], F[CZ]) && !chunkAt(x, z)) { x = F[CX]; z = F[CZ]; }
        // Allow stepping up ~0.65 m ledges (foundations, stairs, low rocks) and jumping onto taller ledges
        let g = ground(x, y + 0.2, z, 14);
        const footY = max(F[GND], y - EYE);
        if (g > footY + 0.65 + 1.2 * hypot(x - F[CX], z - F[CZ])) {
          x = F[CX]; z = F[CZ]; vx = vz = 0; g = ground(x, y + 0.2, z, 14);
        }
        F[GND] = g;
        const lhWalk = landH(x, z);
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
        const sp = (fast ? 14 : 6.5) * (skb.swimSpeedMult || 1), k = 1 - exp(-dt * 4.5), mu = (ku || kj) - kd;
        if (moving) player.gainSkillXp('swimming', dt * 2.4);
        const w0 = swellY(F[CX], F[CZ], F[TIME]);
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

      if (!menu) {
        let parkedRaftMoved = false;
        for (let i = 0; i < buildings.length; i++) {
          const rb = buildings[i];
          if (rb.type !== 'raft' || rb === sailingRaft) continue;
          if (hypot(rb.x - F[CX], rb.z - F[CZ]) > 140) continue;
          const ty = raftSurfaceY(rb.x, rb.z, rb.rot, F[TIME]);
          const ny = rb.y + (ty - rb.y) * (1 - exp(-dt * 10));
          if (abs(ny - rb.y) > 0.002) { rb.y = ny; parkedRaftMoved = true; }
        }
        if (parkedRaftMoved && !sailingRaft) updateBuildingGroupInPlace('raft');

        const sunFactor = clamp(sin((dayTime - 0.25) * TAU) * 1.4, 0, 1);
        lastGrid = tickFactory(buildings, dt, {
          beltMult: player.state.research.t1 ? 1.45 : 1.0,
          genBonus: player.state.research.t2 ? 20 : 0,
          sunFactor,
        });
        lastGrid.sunFactor = sunFactor;
        uploadBeltItems(lastGrid.beltItems);
        hudUI.syncPower(lastGrid);
        if (machOpen) hudUI.syncMachine(lastGrid);

        // Update flying Arcane Bolts & hovering Light Orbs
        const tNow = F[TIME];
        for (let i = bolts.length - 1; i >= 0; i--) {
          const b = bolts[i];
          b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
          b.life -= dt;
          let hit = b.life <= 0 || rockD(b.x, b.y, b.z) > 0;
          if (!hit) {
            const ci = floor(b.x / CHK), cj = floor(b.z / CHK);
            for (let dj = -1; dj <= 1 && !hit; dj++) for (let di = -1; di <= 1 && !hit; di++) {
              const ch = chunks.get(ckey(ci + di, cj + dj));
              if (!ch || !ch.fauna) continue;
              for (const f of ch.fauna) {
                if (f.dead) continue;
                const p = faunaPos(f, tNow);
                if (hypot(b.x - p[0], b.y - p[1], b.z - p[2]) < 1.35 * f.sz) {
                  hit = true;
                  f.hp = max(0, f.hp - b.dmg);
                  playSfx('crystal');
                  if (f.hp <= 0) {
                    removeNodeFromChunk(ch, f);
                    const parts = [];
                    for (const [id, qty] of Object.entries(f.drops)) {
                      const got = qty - player.addItem(id, qty);
                      if (got > 0) parts.push(`+${got} ${ITEMS[id].icon} ${ITEMS[id].name}`);
                    }
                    playSfx('break');
                    player.showLoot(parts.length ? parts.join(' · ') : 'Inventory full!');
                    scheduleSave();
                  }
                  break;
                }
              }
            }
          }
          if (hit) bolts.splice(i, 1);
        }
        for (let i = lightOrbs.length - 1; i >= 0; i--) {
          lightOrbs[i].life -= dt;
          if (lightOrbs[i].life <= 0) lightOrbs.splice(i, 1);
        }
        orbCount = min(MAX_ORBS, bolts.length + lightOrbs.length + enemyBolts.length);
        if (orbCount > 0) {
          let k = 0;
          for (let i = 0; i < bolts.length && k < MAX_ORBS; i++, k++) {
            const b = bolts[i], o = k * 12;
            orbData[o] = b.x; orbData[o + 1] = b.y; orbData[o + 2] = b.z; orbData[o + 3] = b.mat === 18 ? 0.65 : 0.85;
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
          Q.writeBuffer(orbBuf, 0, orbData.subarray(0, orbCount * 12));
        }

        // Orbiting Autonomous Solaris Drones (for each powered drone_hub: patrol, zap predators, gather silicon/ore)
        droneCount = 0;
        droneGatherT += dt;
        const doGather = droneGatherT >= 7.5;
        if (doGather) droneGatherT = 0;
        for (let bi = 0; bi < buildings.length && droneCount < MAX_DRONES; bi++) {
          const dh = buildings[bi];
          if (dh.type !== 'drone_hub') continue;
          const powered = (lastGrid.nodeGrid?.get(dh.id)?.eff || 0) > 0.2;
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
          if (powered && doGather) {
            const st = ensureMachineState(dh);
            const gotId = (bi & 1) ? 'ore_copper' : 'silicon';
            st.outBuf[gotId] = min(99, (st.outBuf[gotId] || 0) + 1);
          }
          if (powered && turretCd <= 0) {
            const ci = floor(dx / CHK), cj = floor(dz / CHK);
            for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
              const ch = chunks.get(ckey(ci + di, cj + dj));
              if (!ch || !ch.fauna) continue;
              for (const f of ch.fauna) {
                if (f.dead || (f.kind !== 'wolf' && f.kind !== 'leopard')) continue;
                const p = faunaPos(f, tNow);
                const dist = hypot(p[0] - dx, p[1] - dy, p[2] - dz);
                if (dist < 34) {
                  const inv = 1 / (dist || 1);
                  bolts.push({
                    x: dx, y: dy, z: dz,
                    vx: (p[0] - dx) * inv * 80, vy: (p[1] - dy) * inv * 80, vz: (p[2] - dz) * inv * 80,
                    life: 0.7, dmg: 55, mat: 17,
                  });
                  playSfx('laser');
                  turretCd = 0.9;
                  break;
                }
              }
            }
          }
        }
        if (droneCount > 0) Q.writeBuffer(droneBuf, 0, droneData.subarray(0, droneCount * 12));

        // Automated Gun Emplacements (turret): powered bunkers track & shoot predators within 28 m
        if (turretCd > 0) turretCd = max(0, turretCd - dt);
        if (turretCd <= 0) {
          for (let bi = 0; bi < buildings.length; bi++) {
            const tb = buildings[bi];
            if (tb.type !== 'turret') continue;
            if ((lastGrid.nodeGrid?.get(tb.id)?.eff || 0) < 0.2) continue;
            const ci = floor(tb.x / CHK), cj = floor(tb.z / CHK);
            let fired = false;
            for (let dj = -1; dj <= 1 && !fired; dj++) for (let di = -1; di <= 1 && !fired; di++) {
              const ch = chunks.get(ckey(ci + di, cj + dj));
              if (!ch || !ch.fauna) continue;
              for (const f of ch.fauna) {
                if (f.dead || (f.kind !== 'wolf' && f.kind !== 'leopard')) continue;
                const p = faunaPos(f, tNow);
                const d = hypot(p[0] - tb.x, p[1] - (tb.y + 1.6), p[2] - tb.z);
                if (d < 28) {
                  const inv = 1 / (d || 1);
                  bolts.push({
                    x: tb.x, y: tb.y + 1.65, z: tb.z,
                    vx: (p[0] - tb.x) * inv * 48, vy: (p[1] - (tb.y + 1.6)) * inv * 48, vz: (p[2] - tb.z) * inv * 48,
                    life: 1.0, dmg: 45, mat: 18,
                  });
                  playSfx('cannon');
                  turretCd = 1.1;
                  fired = true;
                  break;
                }
              }
            }
          }
        }

        // Bound Western Ash-Imps orbiting the player & hurling firebolts at predators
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
          if (im.cd <= 0) {
            const ci = floor(ix / CHK), cj = floor(iz / CHK);
            for (let dj = -1; dj <= 1 && im.cd <= 0; dj++) for (let di = -1; di <= 1 && im.cd <= 0; di++) {
              const ch = chunks.get(ckey(ci + di, cj + dj));
              if (!ch || !ch.fauna) continue;
              for (const f of ch.fauna) {
                if (f.dead || (f.kind !== 'wolf' && f.kind !== 'leopard')) continue;
                const p = faunaPos(f, tNow);
                const d = hypot(p[0] - ix, p[1] - iy, p[2] - iz);
                if (d < 26) {
                  const inv = 1 / (d || 1);
                  bolts.push({
                    x: ix, y: iy, z: iz,
                    vx: (p[0] - ix) * inv * 38, vy: (p[1] - iy) * inv * 38, vz: (p[2] - iz) * inv * 38,
                    life: 1.0, dmg: 38, mat: 18,
                  });
                  playSfx('bolt');
                  im.cd = 1.1;
                  break;
                }
              }
            }
          }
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
        const canAggro = !sailingRaft && !drivingTank && !invOpen && !machOpen && calmTimer <= 0 && !inSanctuary && !dev.fly && !dev.god && landH(F[CX], F[CZ]) > -0.35;
        const ciP = floor(F[CX] / CHK), cjP = floor(F[CZ] / CHK);
        const isNightPred = dayTime < 0.25 || dayTime > 0.73;
        // Dynamic Spawners, Solitary Roamers & Mob Subtype AI (melee, ranged, healer, brute/solitary + starred elites)
        for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
          const ch = chunks.get(ckey(ciP + di, cjP + dj));
          if (!ch) continue;
          if (ch.solitarySpawns) {
            for (const ss of ch.solitarySpawns) {
              if (ss.spawned) continue;
              if (hypot(ss.x - F[CX], ss.z - F[CZ]) < 68 && dynMobs.length < 28) {
                ss.spawned = true;
                spawnDynMob(ss.mobId, ss.x, ss.z, ss.ring || 1, ss.id);
              }
            }
          }
          if (!ch.nodes) continue;
          for (const nd of ch.nodes) {
            if (nd.dead || nd.type !== 'spawner') continue;
            const dSp = hypot(nd.x - F[CX], nd.z - F[CZ]);
            if (dSp > 48) continue;
            nd.spawnTimer = (nd.spawnTimer ?? 4) - dt;
            if (nd.spawnTimer <= 0) {
              const sdef = SPAWNER_DEFS[nd.spawnerKind] || SPAWNER_DEFS[0];
              let aliveCnt = 0;
              for (const m of dynMobs) if (!m.dead && m.spawnerId === nd.id) aliveCnt++;
              if (aliveCnt < sdef.maxActive && dynMobs.length < 28) {
                const subId = sdef.subtypes[floor(Math.random() * sdef.subtypes.length)];
                const ang = Math.random() * TAU, rad = 3.2 + Math.random() * 3.0;
                const sx = nd.x + cos(ang) * rad, sz = nd.z + sin(ang) * rad;
                if (landH(sx, sz) > 0.4) {
                  const spawned = spawnDynMob(subId, sx, sz, nd.ring || 1, nd.id);
                  if (spawned && dSp < 28) spawned.aggro = true;
                }
              }
              nd.spawnTimer = sdef.interval * (0.85 + Math.random() * 0.3);
            }
          }
        }
        for (const k of DYN_MOB_KEYS) dynMobBufs[k].n = 0;
        for (let i = dynMobs.length - 1; i >= 0; i--) {
          const m = dynMobs[i];
          if (m.dead) { dynMobs.splice(i, 1); continue; }
          const dxP = F[CX] - m.x, dzP = F[CZ] - m.z;
          const dP = hypot(dxP, dzP);
          if (dP > 125) { dynMobs.splice(i, 1); continue; }
          if (canAggro && dP < m.aggroR) m.aggro = true;
          if (!canAggro) m.aggro = false;
          if (m.atkT > 0) m.atkT = max(0, m.atkT - dt);
          if (m.swingT > 0) m.swingT = max(0, m.swingT - dt);
          if (m.sprintT > 0) m.sprintT = max(0, m.sprintT - dt);
          if (m.sprintCd > 0) m.sprintCd = max(0, m.sprintCd - dt);
          if (m.jumpCd > 0) m.jumpCd = max(0, m.jumpCd - dt);
          if (m.rangedCd > 0) m.rangedCd = max(0, m.rangedCd - dt);
          m.strafeT = (m.strafeT ?? 2) - dt;
          if (m.strafeT <= 0) {
            m.strafeDir = (m.strafeDir || 1) * -1;
            m.strafeT = 2.0 + Math.random() * 2.6;
          }
          // Update vertical jump arc if leaping
          if (m.jumpY > 0 || m.jumpVy > 0) {
            m.jumpY += m.jumpVy * dt;
            m.jumpVy -= 17.5 * dt;
            if (m.jumpY <= 0) { m.jumpY = 0; m.jumpVy = 0; }
          }
          const oxM = m.x, ozM = m.z;
          if (m.aggro && dP > 0.1) {
            const nx = dxP / dP, nz = dzP / dP;
            const tx = -nz * (m.strafeDir || 1), tz = nx * (m.strafeDir || 1);
            m.yaw = atan2(nx, nz);
            const fireBolt = (spd, dmgMul = 1.0, spread = 0) => {
              const bx = m.x, by = m.y + 1.25 * m.scale, bz = m.z;
              // Slight lead on player velocity so kiting in a straight line gets punished!
              const tFlight = clamp(dP / spd, 0.18, 1.35);
              let aimX = F[CX] + F[VX] * tFlight * 0.45 - bx;
              const aimY = (F[CY] - 0.15) - by;
              let aimZ = F[CZ] + F[VZ] * tFlight * 0.45 - bz;
              if (spread !== 0) {
                const cs = cos(spread), sn = sin(spread);
                const rx = aimX * cs - aimZ * sn, rz = aimX * sn + aimZ * cs;
                aimX = rx; aimZ = rz;
              }
              const len = max(0.1, hypot(aimX, aimY, aimZ));
              enemyBolts.push({
                x: bx, y: by, z: bz,
                vx: (aimX / len) * spd, vy: (aimY / len) * spd, vz: (aimZ / len) * spd,
                dmg: max(4, round(m.dmg * dmgMul)), life: 2.4, src: m.name,
                mat: m.mat === 17 ? 17 : 20,
              });
              m.swingT = 0.32;
            };
            // Living Heartwood Giant / Planar Elder self-regeneration
            if ((m.special === 'regen' || m.special === 'regen5') && m.hp < m.maxHp) m.hp = min(m.maxHp, m.hp + (m.special === 'regen5' ? 18 : 10) * dt);
            if (m.role === 'healer') {
              let hurt = null, lowPct = 0.85;
              for (const ally of dynMobs) {
                if (ally.dead || ally === m) continue;
                if (ally.hp / ally.maxHp < lowPct && hypot(ally.x - m.x, ally.z - m.z) < 18) {
                  lowPct = ally.hp / ally.maxHp; hurt = ally;
                }
              }
              // Healers orbit/circle at mid-range while supporting allies
              const radMove = dP > 15 ? 0.85 : dP < 8 ? -0.65 : 0.0;
              m.x += (nx * radMove + tx * 0.65) * m.speed * dt;
              m.z += (nz * radMove + tz * 0.65) * m.speed * dt;
              if (hurt && m.atkT <= 0) {
                hurt.hp = min(hurt.maxHp, hurt.hp + round(hurt.maxHp * 0.22));
                m.atkT = m.cd;
              } else if (m.atkT <= 0 && dP <= m.atkRange) {
                fireBolt(21, 0.9);
                m.atkT = m.cd;
              }
            } else if (m.role === 'ranged') {
              // Ranged mobs actively circle-strafe around the player while keeping optimal distance
              const radMove = dP > m.atkRange * 0.85 ? 0.9 : dP < 7.5 ? -0.75 : 0.0;
              const nxP = m.x + (nx * radMove + tx * 0.72) * m.speed * dt;
              const nzP = m.z + (nz * radMove + tz * 0.72) * m.speed * dt;
              if (m.hoverY > 0 || landH(nxP, nzP) > 0.2) { m.x = nxP; m.z = nzP; }
              if (dP <= m.atkRange && m.atkT <= 0) {
                if (m.special === 'tribeam5') {
                  for (const ang of [-0.22, -0.11, 0, 0.11, 0.22]) fireBolt(28, 0.72, ang);
                } else if (m.special === 'tribeam') {
                  fireBolt(26, 0.72, -0.11); fireBolt(26, 0.85, 0); fireBolt(26, 0.72, 0.11);
                } else {
                  fireBolt(23, 1.0);
                }
                m.atkT = m.cd;
              }
            } else {
              // Melee / Brute / Solitary: circle-flank, burst sprint, gap-closing leaps, AND anti-kite ranged bolts!
              if (dP > 7.5 && dP < 24 && m.sprintCd <= 0) {
                m.sprintT = 1.45;
                m.sprintCd = 5.0 + Math.random() * 3.0;
              }
              if (m.hoverY === 0 && m.jumpY <= 0 && dP > 5.0 && dP < 13.5 && m.jumpCd <= 0) {
                m.jumpVy = m.role === 'melee' ? 7.0 : 5.8;
                m.jumpCd = 5.5 + Math.random() * 3.5;
              }
              // Secondary ranged anti-kite attack (or Giant / Capital Guardian signature barrage!)
              if (dP >= 9.0 && dP <= 32.0 && m.rangedCd <= 0) {
                if (m.special === 'barrage5' || m.special === 'regen5') {
                  for (const ang of [-0.24, -0.12, 0, 0.12, 0.24]) fireBolt(24, 0.65, ang);
                  m.rangedCd = 3.8;
                } else if (m.special === 'barrage' || m.special === 'regen') {
                  fireBolt(22, 0.65, -0.14); fireBolt(23, 0.75, 0); fireBolt(22, 0.65, 0.14);
                  m.rangedCd = 4.2;
                } else {
                  fireBolt(21, 0.75);
                  m.rangedCd = 4.6 + Math.random() * 2.4;
                }
              }
              if (dP > m.atkRange * 0.82) {
                const spdMul = (m.jumpY > 0 ? 1.75 : 1.0) * (m.sprintT > 0 ? 1.62 : 1.0);
                const flankW = (dP > 3.2 && dP < 15.0 && m.jumpY <= 0) ? 0.48 : 0.10;
                const mx = nx + tx * flankW, mz = nz + tz * flankW;
                const mLen = max(0.01, hypot(mx, mz));
                const nxP = m.x + (mx / mLen) * m.speed * spdMul * dt;
                const nzP = m.z + (mz / mLen) * m.speed * spdMul * dt;
                if (m.hoverY > 0 || landH(nxP, nzP) > 0.2) { m.x = nxP; m.z = nzP; }
              } else if (m.atkT <= 0) {
                const arm = player.state.augBonuses?.armor || 0;
                const hitMul = m.special === 'slam' ? 1.25 : 1.0;
                const taken = max(2, round(m.dmg * hitMul * (1 - min(0.65, arm * 0.025))));
                player.takeDamage(taken, m.special === 'slam' ? `💥 ${m.name} ground-slam! (-${taken} HP)` : `${m.name} struck you! (-${taken} HP)`);
                dmgFlash = 1.0;
                playSfx('hit');
                m.atkT = m.cd;
                m.swingT = 0.42;
              }
            }
          }
          const moved = hypot(m.x - oxM, m.z - ozM) > 0.005;
          m.y = landH(m.x, m.z) + m.hoverY + (m.jumpY || 0) + (m.hoverY > 0 ? sin(tNow * 2.6 + i) * 0.18 : 0);
          const bSlot = dynMobBufs[m.mesh];
          if (bSlot && bSlot.n < MAX_DYN_MOBS) {
            const o = bSlot.n * 12;
            const q = qAxis(0, 1, 0, m.yaw);
            const animCode = (m.swingT || 0) > 0 ? -4.0 : (moved ? -3.0 : -2.0);
            bSlot.data[o] = m.x; bSlot.data[o + 1] = m.y; bSlot.data[o + 2] = m.z; bSlot.data[o + 3] = m.scale;
            bSlot.data[o + 4] = q[0]; bSlot.data[o + 5] = q[1]; bSlot.data[o + 6] = q[2]; bSlot.data[o + 7] = q[3];
            bSlot.data[o + 8] = m.mat; bSlot.data[o + 9] = m.seed; bSlot.data[o + 10] = 1; bSlot.data[o + 11] = animCode;
            bSlot.n++;
          }
        }
        for (const k of DYN_MOB_KEYS) if (dynMobBufs[k].n > 0) Q.writeBuffer(dynMobBufs[k].buf, 0, dynMobBufs[k].data.subarray(0, dynMobBufs[k].n * 12));
        for (let i = enemyBolts.length - 1; i >= 0; i--) {
          const eb = enemyBolts[i];
          eb.x += eb.vx * dt; eb.y += eb.vy * dt; eb.z += eb.vz * dt; eb.life -= dt;
          if (hypot(eb.x - F[CX], eb.z - F[CZ]) < 1.15 && abs(eb.y - F[CY]) < 1.35) {
            if (canAggro) {
              const arm = player.state.augBonuses?.armor || 0;
              const taken = max(2, round(eb.dmg * (1 - min(0.65, arm * 0.025))));
              player.takeDamage(taken, `Hit by ${eb.src || 'enemy bolt'}! (-${taken} HP)`);
              dmgFlash = 0.85;
              playSfx('hit');
            }
            enemyBolts.splice(i, 1);
          } else if (eb.life <= 0 || eb.y < landH(eb.x, eb.z)) {
            enemyBolts.splice(i, 1);
          }
        }
        nearPreds.length = 0;
        for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
          const ch = chunks.get(ckey(ciP + di, cjP + dj));
          if (!ch || !ch.fauna) continue;
          for (const f of ch.fauna) {
            if (f.dead) continue;
            if (f.kind === 'wolf' || f.kind === 'leopard' || (f.kind === 'coconutCrab' && isNightPred)) nearPreds.push([ch, f]);
          }
        }
        const startAggro = (f) => {
          if (f.ai) { f.ai.state = 'chase'; return; }
          const p = faunaPos(f, tNow);
          const ang = atan2(F[CZ] - p[2], F[CX] - p[0]);
          f.ai = { state: 'chase', x: p[0], y: p[1] - 0.62 * f.sz, z: p[2], yaw: ang, timer: 0, lungeT: 0, didHit: false, gait: 2.2 };
          if (predAtkCd <= 0) { playSfx('growl'); predAtkCd = 0.65; }
        };
        for (const [ch, f] of nearPreds) {
          let px, pz;
          if (f.ai) {
            px = f.ai.x; pz = f.ai.z;
          } else {
            const ax = f.ax - F[CX], az = f.az - F[CZ];
            const maxA = (f.hp < f.maxHp ? 42 : 22) + (f.R || 0) + 2;
            if (ax * ax + az * az > maxA * maxA) continue;
            const p = faunaPos(f, tNow);
            px = p[0]; pz = p[2];
          }
          const dPlayer = hypot(F[CX] - px, F[CZ] - pz);
          const aggroR = f.hp < f.maxHp ? 42 : 22;
          if (!f.ai) {
            if (canAggro && dPlayer < aggroR) {
              startAggro(f);
              // Pack alert: nearby packmates within 18 m join the hunt
              for (const [, ally] of nearPreds) {
                if (ally !== f && !ally.ai && ally.kind === f.kind) {
                  const ap = faunaPos(ally, tNow);
                  if (hypot(ap[0] - px, ap[2] - pz) < 18) startAggro(ally);
                }
              }
            }
            continue;
          }
          const ai = f.ai;
          const dHome = hypot(ai.x - f.ax, ai.z - f.az);
          const runSpd = f.kind === 'leopard' ? 8.2 : f.kind === 'coconutCrab' ? 5.4 : 6.8;
          const steerToward = (tx, tz, sp, turnRate = 6.5) => {
            const want = atan2(tz - ai.z, tx - ai.x);
            let diff = ((want - ai.yaw + PI * 3) % TAU) - PI;
            ai.yaw += clamp(diff, -turnRate * dt, turnRate * dt);
            const nx = ai.x + cos(ai.yaw) * sp * dt;
            const nz = ai.z + sin(ai.yaw) * sp * dt;
            const nh = landH(nx, nz);
            if (nh > -0.35) { ai.x = nx; ai.y = nh; ai.z = nz; }
          };

          if (ai.state === 'chase') {
            ai.lungeT = 0; ai.gait = 2.2;
            if (!canAggro || dPlayer > 48 || dHome > 68) {
              ai.state = 'return';
            } else if (dPlayer <= 3.8) {
              ai.state = 'telegraph';
              ai.timer = 0.35;
              ai.gait = 0;
              ai.yaw = atan2(F[CZ] - ai.z, F[CX] - ai.x);
            } else {
              steerToward(F[CX], F[CZ], runSpd, 7.0);
            }
          } else if (ai.state === 'telegraph') {
            ai.gait = 0; ai.lungeT = 0;
            ai.yaw = atan2(F[CZ] - ai.z, F[CX] - ai.x);
            ai.timer -= dt;
            if (!canAggro) ai.state = 'return';
            else if (ai.timer <= 0) {
              ai.state = 'lunge';
              ai.timer = 0.42;
              ai.didHit = false;
              playSfx('bite');
            }
          } else if (ai.state === 'lunge') {
            ai.timer -= dt;
            ai.lungeT = clamp(1 - ai.timer / 0.42, 0, 1);
            ai.gait = 2.4;
            const nx = ai.x + cos(ai.yaw) * 8.6 * dt;
            const nz = ai.z + sin(ai.yaw) * 8.6 * dt;
            if (landH(nx, nz) > -0.35) { ai.x = nx; ai.z = nz; }
            if (!ai.didHit && ai.lungeT >= 0.35 && canAggro && hypot(F[CX] - ai.x, F[CZ] - ai.z) < 2.8) {
              ai.didHit = true;
              const dmg = f.kind === 'leopard' ? 18 : 12;
              player.takeDamage(dmg, `${f.name} lunged! (-${round(dmg * (1 - (player.state.augBonuses.dmgReduce || 0)))} HP)`);
              playSfx('hurt');
            }
            if (ai.timer <= 0) {
              ai.state = 'recover';
              ai.timer = 0.95;
              ai.lungeT = 0;
            }
          } else if (ai.state === 'recover') {
            ai.lungeT = 0; ai.gait = 1.0;
            ai.timer -= dt;
            // Brief circling recovery before next chase/lunge
            const sideA = atan2(F[CZ] - ai.z, F[CX] - ai.x) + (f.sd > 0.5 ? 1.15 : -1.15);
            steerToward(ai.x + cos(sideA) * 4, ai.z + sin(sideA) * 4, 3.0, 5.0);
            if (!canAggro) ai.state = 'return';
            else if (ai.timer <= 0) ai.state = 'chase';
          } else if (ai.state === 'return') {
            ai.lungeT = 0; ai.gait = 1.1;
            if (canAggro && dPlayer < 16 && dHome < 42) {
              ai.state = 'chase';
            } else if (dHome < 4.5) {
              // Seamlessly restore GPU patrol loop
              f.ai = null;
              const gpuBuf = f.kind === 'wolf' ? ch.wolves?.buf : f.kind === 'coconutCrab' ? ch.coconutCrabs?.buf : ch.leopards?.buf;
              if (gpuBuf) {
                PRED_INST[0] = f.ax; PRED_INST[1] = 0; PRED_INST[2] = f.az; PRED_INST[3] = f.R;
                PRED_INST[4] = f.ph; PRED_INST[5] = f.spd; PRED_INST[6] = f.sz; PRED_INST[7] = f.sd;
                Q.writeBuffer(gpuBuf, f.instIdx * 32, PRED_INST);
              }
              continue;
            } else {
              steerToward(f.ax, f.az, 4.5, 4.5);
            }
          }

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
          if (b.type === 'generator' || b.type === 'miner' || b.type === 'smelter' || b.type === 'assembler') nearT = min(nearT + 1.2, 4.0);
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
          sailingRaft = null; drivingTank = null; raftSpeed = 0; tankSpeed = 0;
          calmTimer = 3.5; // brief respawn grace while chunks settle
          player.state.health = player.state.maxHealth;
          player.state.stamina = player.state.maxStamina;
          player.state.mana = player.state.maxMana;
          player.state.oxygen = player.state.maxOxygen;
          const sp = player.state.spawnPos;
          if (sp) {
            const gy = landH(sp[0], sp[2]);
            const baseY = max(sp[1], gy, 1.5);
            F[CX] = sp[0]; F[CY] = baseY + EYE + 0.35; F[CZ] = sp[2];
            F[WALK] = 1; F[GND] = baseY;
            F[VX] = F[VY] = F[VZ] = 0;
            player.showLoot('🛏️ Respawned at Your Bed', 2.6);
          } else {
            F[CX] = SPAWN_XZ[0]; F[CZ] = SPAWN_XZ[1];
            const gy = landH(SPAWN_XZ[0], SPAWN_XZ[1]);
            const baseY = max(gy, 1.5);
            F[CY] = baseY + EYE + 0.35; F[WALK] = 1; F[GND] = baseY;
            F[VX] = F[VY] = F[VZ] = 0;
            player.showLoot('💫 Respawned at Safe Shore', 2.6);
          }
        }
      }

      if (!menu && !invOpen && !machOpen && !devOpen) {
        if (!dev.fly && !dev.noclip && !sailingRaft && !drivingTank) {
          const lhSafe = landH(F[CX], F[CZ]);
          if (lhSafe > 0.8 && F[CY] < lhSafe + 0.35) {
            F[CY] = lhSafe + EYE;
            F[VY] = 0;
            F[WALK] = 1;
            F[GND] = lhSafe;
          }
        }
        const submerged = !F[WALK] && !sailingRaft && !dev.fly && F[CY] <= swellY(F[CX], F[CZ], F[TIME]) + 0.05;
        player.tick(dt, {
          sprinting: Boolean(F[WALK] && wantFast && !sailingRaft && !dev.fly),
          swimmingFast: Boolean(!F[WALK] && wantFast),
          moving,
          inWater: submerged,
        });
        raycastNodes();
        updateBuildPreview();
        const selDef = player.getSelectedDef();
        if (drivingTank) {
          hudUI.syncActionHint(`🚜 ARMORED TANK · ${abs(tankSpeed).toFixed(1)} m/s · [W/S] Drive · [A/D] Steer · [LMB] Cannon (160 dmg) · [E] Exit`);
        } else if (sailingRaft) {
          const sName = ['REEFED', 'LOW SAIL', 'HALF SAIL', 'FULL SAIL'][sailingRaft.sail || 0];
          let wDeg = (windAngle * 180 / PI) % 360; if (wDeg < 0) wDeg += 360;
          const wDir = COMPASS[round(wDeg / 45) % 8];
          const ctrl = (sailingRaft.sail || 0) === 0 ? '[W/S] Row Fwd/Back · [SPACE] Raise Sail' : '[SPACE] Sail · [A/D] Steer';
          hudUI.syncActionHint(`⛵ ${sName} · ${abs(raftSpeed).toFixed(1)} m/s · 🌬 Wind ${wDir} (${sailWindLbl}) · ${ctrl} · [E] Disembark`);
        } else if (gliding) {
          hudUI.syncActionHint('🪂 Mana Gliding · Release [SPACE] to drop');
        } else if (selDef?.kind === 'mana') {
          const sp = player.getActiveSpell();
          const c = Math.round(sp.cost * (player.state.research.t3 ? 0.75 : 1));
          hudUI.syncActionHint(`${sp.icon} ${sp.name} (${c} MP) · [LMB] Cast · [R] Switch`);
        } else {
          hudUI.syncActionHint('');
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
      if (!sailingRaft && !drivingTank && !dev.noclip) collide();
      else { F[CX] = x; F[CY] = y; F[CZ] = z; }

      // Update first-person held tool / weapon viewmodel AFTER camera & collision (zero 1-frame lag)
      vmDraw.length = 0;
      if (!menu && !drivingTank && !sailingRaft) {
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
        for (let k = 0; k < cfg.parts.length && k < 2; k++) {
          const pt = cfg.parts[k];
          const msh = VM_MESH[pt.part];
          if (!msh) continue;
          const o = vmDraw.length * 12;
          vmData[o] = wx; vmData[o + 1] = wy; vmData[o + 2] = wz; vmData[o + 3] = cfg.scale;
          vmData[o + 4] = qW[0]; vmData[o + 5] = qW[1]; vmData[o + 6] = qW[2]; vmData[o + 7] = qW[3];
          vmData[o + 8] = pt.mat; vmData[o + 9] = pt.seed; vmData[o + 10] = 1; vmData[o + 11] = -1;
          vmDraw.push(msh);
        }
        if (vmDraw.length > 0) Q.writeBuffer(vmBuf, 0, vmData.subarray(0, vmDraw.length * 12));
      }
    }

    render();
    minimap(dtr);
    windGauge(dtr);
    bigMap();

    if (hudStats) {
      hN++; if (dtr > hMax) hMax = dtr; if (dtr < hMin) hMin = dtr; if (dtr > hPer * 1.5) { hLate++; hTot++; }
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
          `Vorx [F3]  ·  ${fps} fps  ·  worst ${hMax.toFixed(1)} ms  ·  GPU ${F[GPU].toFixed(2)} ms  ·  ${W}x${H} (${(W * 100 / DW) | 0}%)\n` +
          `GPU: ${gpuName}  ·  Detail: ${['High', 'Medium', 'Low'][LV]}  ·  MSAA ${AA}x  ·  Shadow ${SHADOW}px\n` +
          `XYZ: ${F[CX].toFixed(1)}, ${F[CY].toFixed(1)}, ${F[CZ].toFixed(1)}  ·  Chunk (${ci}, ${cj})  ·  Facing ${dir} (${hd.toFixed(0)}° / ${(F[PIT] * 180 / PI).toFixed(0)}°)\n` +
          `Region: ${regionName(F[CX], F[CZ])}  ·  Ring ${card.ring} (${round(card.dist)}m)  ·  N:${round(card.wN * 100)} S:${round(card.wS * 100)} E:${round(card.wE * 100)} W:${round(card.wW * 100)} WZ:${round(card.warZone * 100)}\n` +
          `World: ${fmtClock(dayTime)}  ·  Wind ${mph} mph  ·  Chunks ${chunks.size}  ·  Buildings ${buildings.length}  ·  ${fl}`;
        F[HUDT] = 0; hPer = hMin; hN = 0; hMax = 0; hMin = 1e9; hLate = 0;
      }
    }
  }

  // ---------------------------------------------------------------- load IndexedDB save & initial world build
  await say('Loading saved world…', 0.16, 400);
  const saved = await loadSave();
  await say('Sculpting starting coast…', 0.20, 800);
  if (saved && saved.seed === WORLD_SEED && Array.isArray(saved.pos)) {
    F[CX] = saved.pos[0]; F[CY] = saved.pos[1]; F[CZ] = saved.pos[2];
    F[YAW] = saved.yaw || 0; F[PIT] = saved.pitch || 0;
    F[WALK] = saved.walk ? 1 : 0; F[GND] = saved.gnd ?? (saved.pos[1] - EYE);
    if (typeof saved.dayTime === 'number') dayTime = saved.dayTime;
    player.loadState(saved.player);
    if (Array.isArray(saved.buildings)) {
      buildings = saved.buildings;
      rebuildBuildingBuffers();
    }
    if (Array.isArray(saved.explored)) {
      for (const k of saved.explored) explored.add(k);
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

  await say('Starting renderer…', 1, 400);
  render();
  await Q.onSubmittedWorkDone();
  blocking = false;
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
