import { LV } from "../engine/quality.js";

// ============================================================================
// clouds: tiling 3D noise, the ray-marched low clouds (drawn into a map of the sky), and their shadow
// ============================================================================
export const CLOUD = {
  size: [1024, 768, 512][LV], // sky map, texels a side
  slices: [32, 24, 24][LV], // frames that share the drawing of one map
  steps: [44, 32, 22][LV], light: [5, 4, 3][LV],
  noise: LV > 1 ? 64 : 128,
  base: 620, ref: 950, // metres: the flat bottom of the low clouds; the height at which the map is moved along with the wind
  mid: 2700, high: 6200,
  tile: 6000, // metres across one tile of the noise
  reach: 32000, cells: 64, // the weather map handed to the shaders
  shadow: 256, shadowReach: 3600,
};

// The sky is a shallow dome, so clouds sink behind the horizon instead of piling up on it.
// The map is a hemisphere unfolded onto a square (octahedral): no seam, no pole, the same detail everywhere.
export const W_DOME = /*wgsl*/`
const DOME = 300000.;
const CBASE = ${CLOUD.base}.; const CTILE = ${CLOUD.tile}.;
fn shell(y: f32, h: f32) -> f32 { return 2. * h / (y + sqrt(y * y + 2. * h * (1. - y * y) / DOME)); }
fn skyUV(d: vec3f) -> vec2f { let p = d.xz / (abs(d.x) + abs(d.y) + abs(d.z)); return vec2f(p.x + p.y, p.x - p.y) * .5 + .5; }
fn skyDir(uv: vec2f) -> vec3f {
  let e = uv * 2. - 1.; let p = vec2f(e.x + e.y, e.x - e.y) * .5;
  return normalize(vec3f(p.x, max(1. - abs(p.x) - abs(p.y), 0.), p.y));
}
`;

// r: billows with cloud-like gaps, g: fine cells, b: finer cells, a: broad soft noise
export const W_CNOISE = /*wgsl*/`
@group(0) @binding(0) var o: texture_storage_3d<rgba8unorm, write>;
const N = ${CLOUD.noise}.;
fn pcg(v_: vec3u) -> vec3u {
  var v = v_ * 1664525u + 1013904223u;
  v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y; v ^= v >> vec3u(16u);
  v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y; return v;
}
fn h3(c: vec3f, per: f32) -> vec3f { let w = c - per * floor(c / per); return vec3f(pcg(vec3u(w) + vec3u(u32(per) * 7u, 3u, 11u)) >> vec3u(8u)) / 16777216.; }
fn gr(i: vec3f, o_: vec3f, f: vec3f, per: f32) -> f32 { return dot(normalize(h3(i + o_, per) * 2. - 1.0001), f - o_); }
fn perlin(p: vec3f, per: f32) -> f32 {
  let i = floor(p); let f = fract(p); let u = f * f * f * (f * (f * 6. - 15.) + 10.);
  return mix(mix(mix(gr(i, vec3f(0.), f, per), gr(i, vec3f(1., 0., 0.), f, per), u.x), mix(gr(i, vec3f(0., 1., 0.), f, per), gr(i, vec3f(1., 1., 0.), f, per), u.x), u.y),
             mix(mix(gr(i, vec3f(0., 0., 1.), f, per), gr(i, vec3f(1., 0., 1.), f, per), u.x), mix(gr(i, vec3f(0., 1., 1.), f, per), gr(i, vec3f(1.), f, per), u.x), u.y), u.z);
}
fn cells(p: vec3f, per: f32) -> f32 { // 1 at a cell's heart, 0 at its edge
  let i = floor(p); let f = fract(p); var d = 1.;
  for (var x = -1; x <= 1; x++) { for (var y = -1; y <= 1; y++) { for (var z = -1; z <= 1; z++) {
    let c = vec3f(f32(x), f32(y), f32(z)); let r = c + h3(i + c, per) - f; d = min(d, dot(r, r));
  } } }
  return 1. - sqrt(d);
}
fn pf(q: vec3f, per: f32, n: i32) -> f32 { var a = 1.; var s = 0.; var w = 0.; var f = per; for (var i = 0; i < n; i++) { s += a * perlin(q * f, f); w += a; a *= .5; f *= 2.; } return s / w; }
fn cf(q: vec3f, per: f32) -> f32 { return cells(q * per, per) * .625 + cells(q * per * 2., per * 2.) * .25 + cells(q * per * 4., per * 4.) * .125; }
@compute @workgroup_size(4, 4, 4) fn main(@builtin(global_invocation_id) id: vec3u) {
  let q = (vec3f(id) + .5) / N;
  let soft = clamp(pf(q, 4., 4) * 1.15 + .5, 0., 1.);
  let cell = cf(q, 6.);
  textureStore(o, id, vec4f(clamp(soft * .55 + cell * .62, 0., 1.), cf(q, 9.), cells(q * 28., 28.) * .65 + cells(q * 14., 14.) * .35, clamp(pf(q + .37, 3., 4) * 1.3 + .5, 0., 1.)));
}
`;

export const W_CLOUD = W_DOME + /*wgsl*/`
struct C { pos: vec4f, sun: vec4f, sunC: vec4f, top: vec4f, hor: vec4f, map: vec4f, sh: vec4f };
// pos: camera xz, then the clouds' own origin under the camera; sun.w: dither; sunC.w: evolution; top.w: highest cloud top; hor.w: haze
// map: centre of the weather map xz, 1 / its width; sh: centre of the shadow map xz, its width
@group(0) @binding(0) var<uniform> c: C;
@group(0) @binding(1) var tN: texture_3d<f32>;
@group(0) @binding(2) var sR: sampler;
@group(0) @binding(3) var tWx: texture_2d<f32>;
@group(0) @binding(4) var sC: sampler;
@vertex fn vs(@builtin(vertex_index) i: u32) -> @builtin(position) vec4f { return vec4f(f32(i32(i & 1u) * 4 - 1), f32(i32(i >> 1u) * 4 - 1), 0., 1.); }
fn ss(a: f32, b: f32, x: f32) -> f32 { let t = clamp((x - a) / (b - a), 0., 1.); return t * t * (3. - 2. * t); }
fn hash(p: vec2f) -> f32 { var q = fract(p.xyx * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
fn depth_(ty: f32) -> f32 { let t2 = ty * ty; return 230. + 1000. * ty + 1500. * t2 * t2 * t2; }
// how thick the cloud is at p (xz from the camera, y = height), 0..~1.6
fn dens(p: vec3f, fine: f32) -> f32 {
  if (p.y < CBASE) { return 0.; }
  let q = vec3f(p.xz + c.pos.zw, p.y * 1.25 + c.sunC.w).xzy / CTILE;
  let n = textureSampleLevel(tN, sR, q, 0.);
  // the weather map is coarse: the noise bends its outlines
  let w = textureSampleLevel(tWx, sC, (p.xz + c.pos.xy - c.map.xy + (n.ag - .45) * 1500.) * c.map.z + .5, 0.);
  let ty = w.g; let rag = 1. - ss(.3, .5, ty) + w.b * .7; // sheets and rain clouds hang in uneven folds
  let h = (p.y - CBASE - rag * max(n.a - .42, 0.) * 420.) / depth_(ty);
  if (h <= 0. || h >= 1. || w.r < .02) { return 0.; }
  // each kind of cloud in profile: a level sheet, a heap that narrows upward, a tower that spreads out at the top
  let sheet = ss(0., .12, h) * ss(1., .55, h);
  let heap = ss(0., .07, h) * (1. - .85 * pow(h, 1.5));
  let tower = ss(0., .03, h) * (1. - .55 * ss(.1, .55, h) + .75 * ss(.62, .86, h)) * ss(1., .93, h);
  let prof = mix(mix(sheet, heap, ss(.15, .45, ty)), tower, ss(.72, .95, ty));
  let cov = clamp(w.r * prof * mix(.8, 1.25, n.a), 0., 1.);
  let thr = mix(.86, mix(.28, .10, w.b), cov); // how high the noise must stand to be cloud
  let firm = ss(.3, .5, ty); // sheets fray softly, heaps have hard edges
  var d = clamp((n.r - thr) / mix(.22, .15, firm), 0., 1.);
  if (d <= 0.) { return 0.; }
  if (fine > 0.) {
    let m = textureSampleLevel(tN, sR, q * 5. + vec3f(0., c.sunC.w / CTILE * 2., 0.), 0.);
    let f = m.g * .55 + m.b * .45;
    let eat = (1. - mix(1. - f, f, ss(.0, .25, h))) * mix(.55, .85, firm) * fine; // ragged below, billowing above
    d = clamp((d - eat) / (1. - eat) * mix(1., 2.6, firm), 0., 1.);
  }
  return d * (.55 + .5 * h) * (1. + w.b * .9);
}
const SIGMA = .028;
fn hg(mu: f32, k: f32) -> f32 { return (1. - k * k) / (12.566 * pow(1. + k * k - 2. * k * mu, 1.5)); }
@fragment fn fs(@builtin(position) fc: vec4f) -> @location(0) vec4f {
  let d = skyDir(fc.xy / ${CLOUD.size}.);
  let t0 = shell(d.y, CBASE); let t1 = min(shell(d.y, CBASE + c.top.w), t0 + 13000.);
  let hor2 = (1. - d.y * d.y) / (2. * DOME);
  let sun = c.sun.xyz; let mu = dot(d, sun);
  let ph = mix(hg(mu, .72), hg(mu, -.2), .42) * 12.566; let soft = 1. + .35 * mu;
  var T = 1.; var L = vec3f(0.); var tA = 0.; var wA = 0.;
  let n = i32(min(${CLOUD.steps}. + (t1 - t0) / ${LV > 1 ? 120 : 60}., ${CLOUD.steps * 2}.)); let dt = (t1 - t0) / f32(n); let j = fract(hash(floor(fc.xy)) + c.sun.w);
  // long strides through clear air; on meeting a cloud, back up and walk through it in short ones
  var t = t0 + j * dt; var near_ = 0; let st = dt * .4;
  for (var i = 0; i < n * 2 && t < t1; i++) {
    let p = vec3f(d.x * t, d.y * t + t * t * hor2, d.z * t);
    if (near_ == 0) {
      if (dens(p, 0.) <= 0.) { t += dt; continue; }
      near_ = 4; t = max(t - dt * .8, t0 + j * st); continue;
    }
    let e = dens(p, 1. - .55 * ss(3000., 10000., t)); t += st;
    if (e <= .001) { near_--; continue; }
    near_ = 4;
    // light that reaches p through the cloud toward the sun
    var od = 0.; var s0 = 0.; var sz = 34.;
    for (var k = 0; k < ${CLOUD.light}; k++) { let sp = p + sun * (s0 + sz * .5); od += dens(sp, 0.) * sz; s0 += sz; sz *= ${LV > 1 ? '3.' : '2.1'}; }
    od *= SIGMA;
    let hh = clamp((p.y - CBASE) / 900., 0., 1.);
    // single scattering, then light that has bounced about: less of it, dimmed far less, with no direction left
    let direct = exp(-od) * ph * .42 + exp(-od * .28) * .36 * soft + exp(-od * .07) * .13;
    let powder = mix(1. - exp(-e * 3.2 - od * 1.4), 1., .35 + .4 * clamp(mu, 0., 1.));
    let amb = mix(c.hor.rgb * .40, c.top.rgb, .25 + .75 * hh) * (.45 + .55 * exp(-e * 1.1));
    let S = c.sunC.rgb * direct * powder * 2.1 + amb;
    let a = 1. - exp(-e * SIGMA * st);
    L += T * a * S; tA += T * a * t; wA += T * a;
    T *= 1. - a;
    if (T < .015) { T = 0.; break; }
  }
  if (wA > 0.) { L = mix(c.hor.rgb * (1. - T), L, exp(-tA / wA * c.hor.w)); } // distant clouds pale into the horizon
  // curtains of rain hanging under the clouds, seen from outside them
  var rn = 0.; let r1 = min(t0, 14000.); let rt = (r1 - 500.) / 10.;
  for (var i = 0; i < 10 && r1 > 500.; i++) {
    let t = 500. + (f32(i) + j) * rt; let q = d.xz * t;
    let w = textureSampleLevel(tWx, sC, (q + c.pos.xy - c.map.xy) * c.map.z + .5, 0.).a; if (w < .05) { continue; }
    let s = textureSampleLevel(tN, sR, vec3f(q.x + c.pos.z, d.y * t * .12, q.y + c.pos.w) / CTILE * 1.7, 0.).a;
    rn += w * ss(.3, .65, s) * rt * exp(-t * c.hor.w);
  }
  let R = exp(-rn * .0009);
  L = L * R + c.hor.rgb * .62 * (1. - R); T *= R;
  return vec4f(min(L, vec3f(40.)), T);
}
// sunlight left under the clouds. The map lies in the plane at the reference height, so the sun can move without it smearing.
@fragment fn fsShadow(@builtin(position) fc: vec4f) -> @location(0) vec4f {
  let q = (fc.xy / ${CLOUD.shadow}. - .5) * c.sh.z + c.sh.xy - c.pos.xy;
  let top = min(c.top.w, 1900.); let k = c.sun.xz / max(c.sun.y, .1); var od = 0.;
  for (var i = 0; i < 7; i++) { let y = CBASE + (f32(i) + .5) / 7. * top; od += dens(vec3f(q + k * (y - ${CLOUD.ref}.), y).xzy, 0.); }
  return vec4f(exp(-od * top / 7. * SIGMA * .55));
}
`;

// what the sky function in wgsl.js needs: the two flat layers high up, and the low clouds looked up from their map
export const W_SKYCLOUDS = W_DOME + /*wgsl*/`
@group(0) @binding(12) var tCl: texture_2d_array<f32>;
@group(0) @binding(13) var tCs: texture_2d<f32>;
@group(0) @binding(14) var tCn: texture_3d<f32>;
// the part of the sky map that shows d now, after the wind and the player have moved on by s since it was drawn
fn lowAt(d: vec3f, s: vec2f, layer: f32) -> vec4f {
  let q = d.xz * shell(d.y, ${CLOUD.ref}.) + s; let r2 = dot(q, q);
  let u = skyUV(normalize(vec3f(q.x, max(${CLOUD.ref}. - r2 / (2. * DOME), 0.), q.y)));
  return textureSampleLevel(tCl, sC, u, i32(layer), 0.);
}
fn lowClouds(d: vec3f) -> vec4f { return mix(lowAt(d, g.cA.xy, g.cM.x), lowAt(d, g.cA.zw, g.cM.y), g.cM.z); }
// share of the sunlight that gets through the clouds to p
fn cloudSh(p: vec3f) -> f32 {
  let q = (p.xz + g.sun.xz / max(g.sun.y, .1) * (${CLOUD.ref}. - p.y) - g.cS.xy) * g.cS.z;
  let e = max(abs(q.x), abs(q.y));
  let least = mix(.6, .2, g.skyH.w); // keep nights under cloud dark, not black
  return mix(least + (1. - least) * textureSampleLevel(tCs, sC, q + .5, 0.).r, g.cS.w, ss(.42, .5, e));
}
// cirrus and altocumulus: colour (premultiplied) and what they let through
fn highClouds(d: vec3f, sunC: vec3f, mu: f32) -> vec4f {
  let y = d.y; var C = vec3f(0.); var T = 1.;
  let fade = ss(.015, .16, y); if (fade <= 0.) { return vec4f(0., 0., 0., 1.); }
  let day = g.skyH.w; let amb = mix(vec3f(.02, .03, .05), vec3f(.46, .54, .68), day) * g.cV.w;
  if (g.cV.x > .01) {
    let p = d.xz * shell(y, ${CLOUD.high}.) / 15000. + g.cO.xy;
    let q = vec2f(p.x * .83 + p.y * .56, p.y * .83 - p.x * .56); // combed by the jet stream, which keeps its direction
    let w = textureSampleLevel(tCn, sR, vec3f(q.x * .6, .21, q.y * .6), 0.).a - .5;
    let a = textureSampleLevel(tCn, sR, vec3f(q.x * .55 + w * .16, .63, q.y * 2.1 + w * .9), 0.);
    let b = textureSampleLevel(tCn, sR, vec3f(q.x * 1.5 + w * .5, .37, q.y * 9.1 + w * 3.4), 0.);
    let veil = ss(.62, 1., g.cV.x);
    let k = sat(ss(.62 - .34 * g.cV.x, 1.02 - .26 * g.cV.x, a.a * .66 + b.a * .42) * .62 + veil * .26) * ss(.05, .3, y);
    var l = sunC * (.50 + 1.1 * pow(mu, 8.)) + amb * .7;
    let ring = (acos(clamp(dot(d, g.sun.xyz), -1., 1.)) - .384) / .018; l += sunC * veil * exp(-ring * ring) * .5; // the 22 degree halo
    C = l * k; T = 1. - k;
  }
  if (g.cV.y > .01) {
    let p = d.xz * shell(y, ${CLOUD.mid}.) / 5200. + g.cO.zw;
    let a = textureSampleLevel(tCn, sR, vec3f(p.x * .42, .12, p.y * .42), 0.).a;
    let m = textureSampleLevel(tCn, sR, vec3f(p.x, .52, p.y), 0.); let n = textureSampleLevel(tCn, sR, vec3f(p.x * 2.1 + .3, .77, p.y * 2.1), 0.);
    let sheet = ss(.55, .95, g.cV.y);
    let where_ = ss(.74 - .62 * g.cV.y, .96 - .62 * g.cV.y, a); // where in the sky the flock lies
    let puff = ss(.30, .62, m.g * .62 + n.g * .48 - .06);
    let k = where_ * mix(puff * .88, .55 + .4 * m.r, sheet) * fade;
    let l = sunC * mix(.62 + .22 * m.g + .9 * pow(mu, 10.) * (1. - .6 * puff), .30 + .8 * pow(mu, 24.), sheet) + amb * .75;
    C = C * (1. - k) + l * k; T *= 1. - k;
  }
  return vec4f(C, T);
}
`;
