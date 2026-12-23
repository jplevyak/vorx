// ============================================================================
// cloud renderer: draws the low clouds into a map of the sky, one slice a frame
// ============================================================================
// Three maps take turns: two finished ones are cross-faded on screen while the third is drawn. Each remembers where the
// player and the wind were when it was begun, so the shader can slide it along and the clouds never move in steps.
import { CLOUD, W_CLOUD, W_CNOISE } from '../shaders/clouds.js';
import { ceil, floor, hypot, max } from './math.js';

const wrap = (v, m) => ((v % m) + m) % m;

export function createClouds({ device, mod, pipes, format, sRep, sClamp }) {
  const { TEXTURE_BINDING, RENDER_ATTACHMENT, STORAGE_BINDING, COPY_DST } = GPUTextureUsage, Q = device.queue;
  const S = CLOUD.size, N = CLOUD.slices, M = CLOUD.cells, CELL = CLOUD.reach / M;
  const tNoise = device.createTexture({ size: [CLOUD.noise, CLOUD.noise, CLOUD.noise], dimension: '3d', format: 'rgba8unorm', usage: TEXTURE_BINDING | STORAGE_BINDING });
  const tSky = device.createTexture({ size: [S, S, 3], format, usage: TEXTURE_BINDING | RENDER_ATTACHMENT });
  const tShadow = device.createTexture({ size: [CLOUD.shadow, CLOUD.shadow], format: 'r8unorm', usage: TEXTURE_BINDING | RENDER_ATTACHMENT });
  const tWx = device.createTexture({ size: [M, M], format: 'rgba8unorm', usage: TEXTURE_BINDING | COPY_DST });
  const U = new Float32Array(28), ubo = device.createBuffer({ size: U.byteLength, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });

  const pNoise = pipes.need({ layout: 'auto', compute: { module: mod(W_CNOISE), entryPoint: 'main' } }, 'createComputePipelineAsync');
  const baked = pNoise.ready.then((p) => {
    const e = device.createCommandEncoder(), c = e.beginComputePass();
    c.setPipeline(p); c.setBindGroup(0, device.createBindGroup({ layout: p.getBindGroupLayout(0), entries: [{ binding: 0, resource: tNoise.createView() }] }));
    c.dispatchWorkgroups(CLOUD.noise / 4, CLOUD.noise / 4, CLOUD.noise / 4); c.end(); Q.submit([e.finish()]);
  });
  baked.catch(() => {}); // main.js waits for it, and hears of it there

  const m = mod(W_CLOUD);
  const { VERTEX, FRAGMENT } = GPUShaderStage;
  const bgl = device.createBindGroupLayout({ entries: [
    { binding: 0, visibility: VERTEX | FRAGMENT, buffer: {} }, { binding: 1, visibility: FRAGMENT, texture: { viewDimension: '3d' } },
    { binding: 2, visibility: FRAGMENT, sampler: {} }, { binding: 3, visibility: FRAGMENT, texture: {} }, { binding: 4, visibility: FRAGMENT, sampler: {} },
  ] });
  const layout = device.createPipelineLayout({ bindGroupLayouts: [bgl] });
  const pipe = (entryPoint, f) => pipes.need({ layout, vertex: { module: m, entryPoint: 'vs' }, fragment: { module: m, entryPoint, targets: [{ format: f }] } });
  const pSky = pipe('fs', format), pShadow = pipe('fsShadow', 'r8unorm');
  const bg = device.createBindGroup({ layout: bgl, entries: [
    { binding: 0, resource: { buffer: ubo } }, { binding: 1, resource: tNoise.createView() }, { binding: 2, resource: sRep },
    { binding: 3, resource: tWx.createView() }, { binding: 4, resource: sClamp },
  ] });
  const views = [0, 1, 2].map((i) => tSky.createView({ dimension: '2d', baseArrayLayer: i, arrayLayerCount: 1 })), vShadow = tShadow.createView();

  // the weather map: filled a few rows a frame, for use by the next sky map
  const wx = new Uint8Array(M * M * 4), cell = {};
  let wRow = 0, wTop = 0, topMax = 1200, wc = [0, 0], mapC = [0, 0];
  const depthOf = (ty) => 230 + 1000 * ty + 1500 * ty ** 6;
  function fillRows(weather, to) {
    for (; wRow < to; wRow++) {
      for (let i = 0; i < M; i++) {
        weather.at(wc[0] + (i + 0.5 - M / 2) * CELL, wc[1] + (wRow + 0.5 - M / 2) * CELL, cell);
        const o = (wRow * M + i) * 4;
        wx[o] = cell.cover * 255; wx[o + 1] = cell.type * 255; wx[o + 2] = cell.dark * 255; wx[o + 3] = cell.rain * 255;
        if (cell.cover > 0.02) wTop = max(wTop, depthOf(cell.type));
      }
    }
  }
  const startRows = (x, z) => { wRow = 0; wTop = 230; wc = [floor(x / CELL) * CELL, floor(z / CELL) * CELL]; };

  let A = 0, B = 1, C = 2, k = 0, turn = 0;
  const caps = [0, 1, 2].map(() => ({ x: 0, z: 0, lx: 0, lz: 0 })), sh = { x: 0, z: 0, lx: 0, lz: 0 };
  let ready = false;

  function begin(e, f, weather) {
    fillRows(weather, M);
    Q.writeTexture({ texture: tWx }, wx, { bytesPerRow: M * 4 }, [M, M]);
    topMax = wTop + 20; mapC = wc;
    const L = weather.state.low, T = CLOUD.tile;
    Object.assign(caps[C], { x: f.x, z: f.z, lx: L[0], lz: L[1] });
    const ry = CLOUD.ref / max(f.sun[1], 0.1), step = 50;
    sh.x = floor((f.x + f.sun[0] * ry) / step) * step; sh.z = floor((f.z + f.sun[2] * ry) / step) * step; sh.lx = L[0]; sh.lz = L[1];
    U.set([
      f.x, f.z, wrap(f.x - L[0], T), wrap(f.z - L[1], T), f.sun[0], f.sun[1], f.sun[2], (turn++ * 0.618034) % 1,
      ...f.sunC, wrap(weather.state.t * 1.6, T), ...f.top, topMax, ...f.hor, f.haze,
      mapC[0], mapC[1], 1 / CLOUD.reach, 0, sh.x, sh.z, CLOUD.shadowReach, 0,
    ]);
    Q.writeBuffer(ubo, 0, U);
    const r = e.beginRenderPass({ colorAttachments: [{ view: vShadow, loadOp: 'clear', storeOp: 'store', clearValue: [1, 1, 1, 1] }] });
    r.setPipeline(pShadow.gpu); r.setBindGroup(0, bg); r.draw(3); r.end();
    startRows(f.x, f.z);
  }
  function slice(e, from, to) {
    const y0 = floor(from * S / N), y1 = floor(to * S / N);
    const r = e.beginRenderPass({ colorAttachments: [{ view: views[C], loadOp: from ? 'load' : 'clear', storeOp: 'store', clearValue: [0, 0, 0, 1] }] });
    r.setPipeline(pSky.gpu); r.setBindGroup(0, bg); r.setScissorRect(0, y0, S, y1 - y0); r.draw(3); r.end();
  }

  // f: { x, z, sun, sunC, top, hor, haze, left }. Writes the clouds' share of the frame uniforms into UB.
  function update(e, f, weather, UB, o) {
    const c = caps[B];
    if (!ready || hypot(f.x - c.x, f.z - c.z) > 900 || hypot(weather.state.low[0] - c.lx, weather.state.low[1] - c.lz) > 400) {
      ready = true;
      startRows(f.x, f.z); begin(e, f, weather); slice(e, 0, N);
      A = B = C; C = (C + 1) % 3; k = 0; // only one finished map yet: show it alone
    } else {
      if (k === 0) begin(e, f, weather);
      slice(e, k, k + 1); k++;
      fillRows(weather, ceil(M * k / N));
      if (k === N) { A = B; B = C; C = 3 - A - B; k = 0; }
    }
    const L = weather.state.low, put = (i, q) => { UB[i] = f.x - q.x - (L[0] - q.lx); UB[i + 1] = f.z - q.z - (L[1] - q.lz); };
    put(o, caps[A]); put(o + 2, caps[B]); // cA
    UB[o + 4] = A; UB[o + 5] = B; UB[o + 6] = k / N; // cM
    UB[o + 8] = sh.x + L[0] - sh.lx; UB[o + 9] = sh.z + L[1] - sh.lz; UB[o + 10] = 1 / CLOUD.shadowReach; UB[o + 11] = f.left; // cS
  }
  return { update, baked, vSky: tSky.createView({ dimension: '2d-array' }), vShadow, vNoise: tNoise.createView(), redraw: () => { ready = false; } };
}
