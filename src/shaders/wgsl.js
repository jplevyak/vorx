import { SQUASH } from '../world/caves.js';
import { GRASS } from "../world/grass.js";
import { FLOWERS } from "../world/flowers.js";
import { FRUITS } from "../world/fruits.js";
import { LV, SHADOW, AA, WATER, RAYN } from "../engine/quality.js";
import { YTOP, SWELL_Q, SWELL, KS, CHK, NY, VS, OY, SURF_R, SURF_S } from "../engine/math.js";
import { ARCHIPELAGO_R, RING_R } from "../world/rings.js";
import { clawFrame } from "../world/crawlers.js";
import { ARM } from "../world/reefmesh.js";
import { COATS } from '../game/horse.js';
import { KINDS, MACHINES, GAIT, creatureBones } from '../world/creatures.js';
import { BIRDS, hipOf } from "../world/birds.js";
import { W_SKYCLOUDS } from "./clouds.js";

// '#rrggbb' as the linear colour the shaders work in
const rgb = (h) => `vec3f(${[1, 3, 5].map((i) => ((parseInt(h.slice(i, i + 2), 16) / 255) ** 2.2).toFixed(4)).join(', ')})`;

export const RAIN = { size: LV > 1 ? 256 : 512, width: 64, top: 76, span: 82 }; // the rain map: texels, metres across, highest point, depth

// ============================================================================
// WGSL sources
// ============================================================================

export const W_NOISE = /*wgsl*/`
fn ss(a: f32, b: f32, x: f32) -> f32 { let t = clamp((x - a) / (b - a), 0., 1.); return t * t * (3. - 2. * t); }
fn h31(p: vec3f) -> f32 { var q = fract(p * vec3f(.1031, .1030, .0973)); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
fn h33(p: vec3f) -> vec3f { var q = fract(p * vec3f(.1031, .1030, .0973)); q += dot(q, q.yxz + 33.33); return fract((q.xxy + q.yxx) * q.zyx); }
fn vn(p: vec3f) -> f32 {
  let i = floor(p); let f = fract(p); let u = f * f * (3. - 2. * f);
  return mix(mix(mix(h31(i), h31(i + vec3f(1., 0., 0.)), u.x), mix(h31(i + vec3f(0., 1., 0.)), h31(i + vec3f(1., 1., 0.)), u.x), u.y),
             mix(mix(h31(i + vec3f(0., 0., 1.)), h31(i + vec3f(1., 0., 1.)), u.x), mix(h31(i + vec3f(0., 1., 1.)), h31(i + vec3f(1., 1., 1.)), u.x), u.y), u.z);
}
fn fbm(p: vec3f, n: i32) -> f32 {
  var a = .5; var s = 0.; var q = p;
  for (var i = 0; i < n; i++) { s += a * vn(q); q = q * 2.03 + vec3f(17.1, 31.7, 5.3); a *= .5; }
  return s / (1. - 2. * a);
}
fn wor(p: vec3f) -> f32 {
  let i = floor(p); let f = fract(p); var d = 9.;
  for (var x = -1; x <= 1; x++) { for (var y = -1; y <= 1; y++) { for (var z = -1; z <= 1; z++) {
    let o = vec3f(f32(x), f32(y), f32(z)); let r = o + h33(i + o) - f; d = min(d, dot(r, r));
  } } }
  return sqrt(d);
}
`;

// ---------------------------------------------------------------- terrain density (compute)
export const W_DENS = W_NOISE + /*wgsl*/`
struct U { n: vec4u, o: vec4f, c: vec4u }; // n.w: first z layer of this dispatch
@group(0) @binding(0) var<uniform> u: U;
@group(0) @binding(1) var<storage, read_write> D: array<f32>;
@group(0) @binding(2) var<storage, read> P: array<vec4f>;
@group(0) @binding(3) var<storage, read> H: array<vec2f>; // for each column, from groundMap() in water.js: the height of the land, and the metres to fresh water
fn smax(a: f32, b: f32, k: f32) -> f32 { let h = max(k - abs(a - b), 0.) / k; return max(a, b) + h * h * k * .25; }
fn smin(a: f32, b: f32, k: f32) -> f32 { return -smax(-a, -b, k); }
fn seg2(p: vec2f, a: vec2f, b: vec2f) -> f32 { let pa = p - a; let ba = b - a; let h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-4), 0., 1.); return length(pa - ba * h); }
fn dens(p: vec3f, cut: vec2f) -> f32 {
  let lh = cut.x;
  let deepSea = ss(-6., -22., lh);
  // Underwater rocky seabed features (mesas, arches, plateaus, strata) fade out near coastlines & on land
  var d = lh - p.y;
  if (deepSea > .01) {
    let w = vec3f(fbm(p * .04 + 11., 3), fbm(p * .04 + 47., 3), fbm(p * .04 + 83., 3)) - .5;
    let q = p + w * vec3f(15., 6., 15.);
    let g0 = lh;
    let tn = 3. * (fbm(vec3f(q.xz * .09, 2.), 3) - .5);
    var dm = -1e3; var de = 1e3;
    var k = 0u;
    for (var i = 0u; i < u.c.x; i++) {
      let a = P[k]; let b = P[k + 1u]; k += 2u;
      let yr = clamp((p.y - g0) / max(b.y - g0, 1.), 0., 1.3);
      var e = seg2(q.xz, a.xy, a.zw) - b.x;
      e -= b.z * ss(.3, .92, yr) + 3. * (1. - yr) * (1. - yr) - b.w * ss(.0, .5, yr) * (1. - ss(.5, 1., yr));
      dm = smax(dm, smin(-e, b.y + tn - p.y, 3.), 2.5);
      de = min(de, e);
    }
    let n = fbm(vec3f(q.xz * .0125, 1.7), 4);
    let plat = ss(.52, .58, n);
    let th = g0 + plat * (22. + 14. * fbm(vec3f(q.xz * .03, 5.), 2));
    var ds = smax(g0 + 4. * ss(10., 0., de) - p.y, dm, 3.);
    ds = smax(ds, (th - p.y) * .7, 3.);
    k = u.c.x * 2u;
    for (var i = 0u; i < u.c.y; i++) {
      let a = P[k]; let b = P[k + 1u]; k += 2u;
      var r = p + w * 3. - a.xyz;
      let cs = cos(a.w); let sn = sin(a.w);
      r = vec3f(cs * r.x + sn * r.z, r.y / b.z, -sn * r.x + cs * r.z);
      ds = smax(ds, b.y - length(vec2f(length(r.xy) - b.x, r.z)), 1.5);
    }
    let hg = p.y - g0;
    let rk = mix(.25, 1., ss(.5, 5., hg));
    ds += rk * ((.5 - wor(p * .17 + w * 2.)) * 3.0 + (.5 - wor(p * .41 + 7.)) * 1.1 + (fbm(p * .3, 3) - .5) * 2.0);
    ds += rk * 1.8 * (abs(fract(p.y * .21 + w.y * 2.2) - .5) - .25);
    ds = min(ds, -2.5 - p.y);
    d = mix(d, ds, deepSea);
  }
  // Subtle 3D cliff crags & rock strata on tall highlands (keeps beaches & meadows smooth)
  let crag = ss(12., 24., lh) * ss(6., 14., p.y) * ss(1., 7., cut.y);
  if (crag > .01) {
    let cn = (fbm(p * .12, 3) - .5) * 2.4 + (.5 - wor(p * .18)) * 1.6;
    d += crag * cn;
  }
  if (u.c.w > 0u && p.y > cut.x - 3.) { // outcrops (see outcrops.js)
    var oc = -1e3; var k = (u.c.x + u.c.y + u.c.z) * 2u; let wob = vec3f(fbm(p * .16 + 3., 2), fbm(p * .16 + 29., 2), fbm(p * .16 + 61., 2)) - .5; var bed = 0.;
    for (var i = 0u; i < u.c.w; i++) {
      let a = P[k]; let b = P[k + 1u]; k += 2u; // a: middle and height; b: thickness, length, yaw, kind
      let t = (p.y - a.y) / a.w; let kind = u32(b.w + .5); if (t > 1.35 || length(p.xz - a.xz) > a.w + b.x * 2. + b.y + 4.) { continue; }
      let cs = cos(b.z); let sn = sin(b.z); let r = p - a.xyz + wob * vec3f(2.2, 0., 2.2); var q = vec2f(cs * r.x + sn * r.z, -sn * r.x + cs * r.z); let y = clamp(t, 0., 1.); var e: f32; var s = .35;
      if (kind == 4u) { // an arch: half a ring, its legs thicker than its crown
        let R = a.w * .72; e = b.x * mix(1.25, .8, y) - length(vec2f(length(vec2f(q.x, max(r.y, 0.) * .86)) - R, q.y));
      } else {
        if (kind == 2u) { q.y -= .32 * r.y; q.x -= .12 * r.y; }
        var w = b.x; var len = b.y;
        if (kind == 0u) { w *= 1.12 - .3 * y * y; s = .75; }
        if (kind == 1u) { w *= 1.15 - .62 * ss(0., .5, y) + .62 * ss(.6, .82, y); s = .5; }
        if (kind == 2u) { w *= 1.1 - .55 * y; len *= 1. - .4 * y; }
        if (kind == 3u) { let o = abs(q) - vec2f(len + w * .82, w * .82); e = .25 * w - (length(max(o, vec2f(0.))) + min(max(o.x, o.y), 0.)); } else { e = w - length(vec2f(max(abs(q.x) - len, 0.), q.y)); }
        e = smin(e, a.y + a.w + wob.y * 2. - p.y, select(.9, .3, kind == 3u));
      }
      if (e > oc) { oc = e; bed = s; }
    }
    if (oc > -3.) { // beds worn back between harder ones, and a broken face
      oc += (.5 - wor(p * .42)) * .8 + (fbm(p * .6, 2) - .5) * .7 - bed * ss(.32, .06, abs(fract(p.y * .62 + wob.y * .8) - .5));
      d = smax(d, oc, .7);
    }
  }
  if (u.c.z > 0u && (p.y < 12. || P[(u.c.x + u.c.y) * 2u + 1u].w < 0.)) { // sea caves (see caves.js): spheres strung together, with flat floors and rough walls; or the halls under a city (cities.js): boxes
    var cav = -1e3; var k = (u.c.x + u.c.y) * 2u; var low = 0.;
    for (var i = 0u; i < u.c.z; i++) {
      let a = P[k]; let b = P[k + 1u]; k += 2u;
      if (b.w < 0.) {
        let o = vec3f(a.w, b.x, b.y) - abs(p - a.xyz); let fl = select(1., ss(3.4, 1.4, p.y - a.y + b.x), b.w < -1.5); let e = min(o.x, min(o.y, o.z)) - 1.6 * (1. - fl); // rough rock only ever stands out into the hall
        if (e > cav) { cav = e; low = fl; } continue;
      }
      let ba = b.xyz - a.xyz; let h = clamp(dot(p - a.xyz, ba) / dot(ba, ba), 0., 1.); var q = p - a.xyz - ba * h; let r = mix(a.w, b.w, h);
      let fl = ss(-.1, -.45, q.y / r); if (q.y < 0.) { q.y *= ${SQUASH}; }
      let e = r - length(q); if (e > cav) { cav = e; low = fl; }
    }
    if (cav > -3.) { cav += (1. - low) * ((wor(p * .33) - .5) * 1.5 + (fbm(p * .55, 3) - .5) * 1.6); d = smin(d, -cav, .8); }
  }
  return min(d, ${YTOP - 1.5} - p.y);
}
@compute @workgroup_size(4, 4, 4) fn main(@builtin(global_invocation_id) id: vec3u) {
  let c = vec3u(id.x, id.y, id.z + u.n.w);
  if (any(c >= u.n.xyz)) { return; }
  var d = dens(u.o.xyz + vec3f(c) * u.o.w, H[c.x + u.n.x * c.z]);
  if (c.y == u.n.y - 1u) { d = -1.; }
  D[c.x + u.n.x * (c.y + u.n.y * c.z)] = d;
}
`;

// ---------------------------------------------------------------- fullscreen helpers
export const W_FS = /*wgsl*/`
@vertex fn vs(@builtin(vertex_index) i: u32) -> @builtin(position) vec4f { return vec4f(f32(i32(i & 1u) * 4 - 1), f32(i32(i >> 1u) * 4 - 1), 0., 1.); }
`;

// rock detail texture (tileable): rg = slope, b = height, a = mottling
export const W_DETAIL = W_NOISE + W_FS + /*wgsl*/`
fn hp(p: vec2f, per: f32) -> f32 { return h31(vec3f(p - per * floor(p / per), per)); }
fn tn(p: vec2f, per: f32) -> f32 {
  let i = floor(p); let f = fract(p); let u = f * f * (3. - 2. * f);
  return mix(mix(hp(i, per), hp(i + vec2f(1., 0.), per), u.x), mix(hp(i + vec2f(0., 1.), per), hp(i + vec2f(1., 1.), per), u.x), u.y);
}
fn tf(uv: vec2f, per: f32, n: i32) -> f32 { var a = .5; var s = 0.; var pr = per; for (var i = 0; i < n; i++) { s += a * tn(uv * pr + f32(i) * 7.3, pr); pr *= 2.; a *= .5; } return s / (1. - 2. * a); }
fn tw(p: vec2f, per: f32) -> vec3f {
  let i = floor(p); let f = fract(p); var d = vec2f(9.); var id = 0.;
  for (var x = -1; x <= 1; x++) { for (var y = -1; y <= 1; y++) {
    let o = vec2f(f32(x), f32(y)); let c = i + o; let cw = c - per * floor(c / per);
    let hh = h33(vec3f(cw, per)); let r = o + hh.xy - f; let l = dot(r, r);
    if (l < d.x) { d.y = d.x; d.x = l; id = hh.z; } else if (l < d.y) { d.y = l; }
  } }
  return vec3f(sqrt(d), id);
}
fn H(uv: vec2f) -> f32 {
  let wq = uv + .11 * (vec2f(tf(uv, 3., 4), tf(uv + .5, 3., 4)) - .5);
  let f = tf(wq, 3., 8);
  let r1 = 1. - abs(tf(wq + 1.7, 5., 6) * 2. - 1.);
  let cr = min(abs(tf(wq + 4.1, 4., 5) * 2. - 1.) * 7., 1.);
  let cr2 = min(abs(tf(wq.yx + 2.3, 9., 4) * 2. - 1.) * 9., 1.);
  let pt = tw(wq * 29., 29.);
  let pit = (1. - ss(.0, .34, pt.x)) * step(.62, pt.z);
  return f * .50 + r1 * r1 * .24 + cr * cr2 * .26 - pit * .07;
}
@fragment fn fs(@builtin(position) fc: vec4f) -> @location(0) vec4f {
  let uv = fc.xy / 1024.; let e = 1. / 1024.;
  let h = H(uv);
  let gx = H(uv + vec2f(e, 0.)) - H(uv - vec2f(e, 0.)); let gy = H(uv + vec2f(0., e)) - H(uv - vec2f(0., e));
  let s = clamp(vec2f(gx, gy) * 1024. * .5 * .075, vec2f(-1.), vec2f(1.));
  return vec4f(-s * .5 + .5, h, tf(uv + 3.7, 3., 5));
}
`;

// blit / mip / bloom chain
export const W_BLIT = W_FS + /*wgsl*/`
@group(0) @binding(0) var t: texture_2d<f32>;
@group(0) @binding(1) var s: sampler;
fn uvOf(fc: vec4f, k: f32) -> vec2f { return fc.xy * k / vec2f(textureDimensions(t)); }
@fragment fn fsMip(@builtin(position) fc: vec4f) -> @location(0) vec4f { return textureSampleLevel(t, s, uvOf(fc, 2.), 0.); }
fn kar(c: vec3f) -> vec4f { let w = 1. / (1. + max(c.r, max(c.g, c.b))); return vec4f(c * w, w); }
@fragment fn fsDown0(@builtin(position) fc: vec4f) -> @location(0) vec4f {
  let uv = uvOf(fc, 2.); let e = 1. / vec2f(textureDimensions(t));
  let a = kar(min(textureSampleLevel(t, s, uv + e * vec2f(-1., -1.), 0.).rgb, vec3f(24.)));
  let b = kar(min(textureSampleLevel(t, s, uv + e * vec2f(1., -1.), 0.).rgb, vec3f(24.)));
  let c = kar(min(textureSampleLevel(t, s, uv + e * vec2f(-1., 1.), 0.).rgb, vec3f(24.)));
  let d = kar(min(textureSampleLevel(t, s, uv + e * vec2f(1., 1.), 0.).rgb, vec3f(24.)));
  let m = a + b + c + d;
  return vec4f(m.rgb / m.a, 1.);
}
@fragment fn fsDown(@builtin(position) fc: vec4f) -> @location(0) vec4f {
  let uv = uvOf(fc, 2.); let e = 1. / vec2f(textureDimensions(t));
  return (textureSampleLevel(t, s, uv + e * vec2f(-1., -1.), 0.) + textureSampleLevel(t, s, uv + e * vec2f(1., -1.), 0.)
        + textureSampleLevel(t, s, uv + e * vec2f(-1., 1.), 0.) + textureSampleLevel(t, s, uv + e * vec2f(1., 1.), 0.)) * .25;
}
@fragment fn fsUp(@builtin(position) fc: vec4f) -> @location(0) vec4f {
  let uv = uvOf(fc, .5); let e = .75 / vec2f(textureDimensions(t));
  return (textureSampleLevel(t, s, uv + e * vec2f(-1., -1.), 0.) + textureSampleLevel(t, s, uv + e * vec2f(1., -1.), 0.)
        + textureSampleLevel(t, s, uv + e * vec2f(-1., 1.), 0.) + textureSampleLevel(t, s, uv + e * vec2f(1., 1.), 0.)) * .25;
}
`;

// animated water texture: r = caustic, ba = surface slope
export const W_WATER = W_FS + /*wgsl*/`
@group(0) @binding(0) var<uniform> tm: vec4f;
fn caus(uv: vec2f, t: f32) -> f32 {
  let p = uv * 6.2831853;
  var i = p; var c = 0.;
  for (var n = 1; n <= 5; n++) {
    let tt = t * (1. - 3.5 / f32(n));
    i = p + vec2f(cos(tt - i.x) + sin(tt + i.y), sin(tt - i.y) + cos(tt + i.x));
    let s = sin(i.x + tt); let k = cos(i.y + tt);
    c += abs(s * k) / (1.25 * sqrt(s * s + k * k) + 1e-4);
  }
  c = 1.17 - pow(c / 5., 1.4);
  return pow(abs(c), 8.);
}
const WK = array<vec3f, 10>(vec3f(1., 2., 1.), vec3f(-2., 1., .9), vec3f(3., 1., .6), vec3f(1., -4., .5), vec3f(4., 3., .4),
  vec3f(-3., 5., .32), vec3f(6., -2., .28), vec3f(5., 7., .2), vec3f(-8., 3., .18), vec3f(2., 11., .14));
@fragment fn fs(@builtin(position) fc: vec4f) -> @location(0) vec4f {
  let uv = fc.xy / ${WATER}.; let t = tm.x;
  let c = caus(uv, t * .45 + 23.);
  let wu = uv + .02 * vec2f(sin(6.2831853 * (uv.y * 2. + .1 * t)), cos(6.2831853 * (uv.x * 3. - .07 * t)));
  var s = vec2f(0.);
  for (var i = 0; i < 10; i++) {
    let k = WK[i];
    s += k.xy * k.z * cos(dot(k.xy, wu) * 6.2831853 + t * (.5 + .35 * sqrt(length(k.xy))) * select(-1., 1., (i & 1) == 0) + f32(i) * 1.7);
  }
  return vec4f(c, c, s * .06);
}
`;

// ---------------------------------------------------------------- shared scene code
export const S_G = /*wgsl*/`
struct G { vp: mat4x4f, sm: mat4x4f, cam: vec4f, right: vec4f, up: vec4f, fwd: vec4f, sun: vec4f, res: vec4f, mis: vec4f, skyH: vec4f, sunC: vec4f, lamp: vec4f, baseL: vec4f,
  // weather (see frameWeather in main.js): wnd = wind xz x strength, distance the gusts have travelled xz; cA, cM = the two sky maps' offsets, layers,
  // blend, haze; cS = cloud shadow map; cO = offsets of cirrus and altocumulus; cV = their amounts, overcast, skylight left; sun0 = sunlight above the clouds
  wnd: vec4f, cA: vec4f, cM: vec4f, cS: vec4f, cO: vec4f, cV: vec4f, sun0: vec4f,
  // rn = slant of the rain xz (metres sideways per metre fallen), snow line, how hard it falls; rc = centre of the rain map xz, 1 / its width, wetness;
  // ro = distance the rain has fallen, snow on the ground; so = distance the snow has fallen, sea state (sea.k in math.js)
  // fl = lightning: place xz, seed, glow in the cloud; fc = brightness of the bolt, where it meets the ground xz, light on the land
  rn: vec4f, rc: vec4f, ro: vec4f, so: vec4f, fl: vec4f, fc: vec4f, gp: vec4f, li: array<vec4f, 16>, sw: array<vec4f, 8> }; // gp.x = how far the wind has turned the turbines, gp.y = how many lights; gp.z = the power that sets the brightness (ui/screen.js)
  // li: fires and lanterns, two each: place and reach, colour; sw: the waves, direction xz, height, phase (sea.waves in math.js)
const SIG = vec3f(.058, .0235, .0195);
const KD = vec3f(.056, .0245, .0170);
const WCOL = vec3f(.16, .58, .90);
const KDZ = vec3f(.034, .023, .018);
const PCOL = vec3f(.58, .66, .98);
const SUNC = vec3f(1.7, 1.6, 1.45);
const TAU = 6.2831853;
const LOW = ${LV > 1};
fn sat(x: f32) -> f32 { return clamp(x, 0., 1.); }
fn ss(a: f32, b: f32, x: f32) -> f32 { let t = clamp((x - a) / (b - a), 0., 1.); return t * t * (3. - 2. * t); }
fn ign(p: vec2f) -> f32 { return fract(52.9829189 * fract(dot(p, vec2f(.06711056, .00583715)))); }
fn hs(x: f32) -> f32 { return fract(sin(x * 127.1) * 43758.5453); }
fn kd(z: f32) -> vec3f { return mix(KD, KDZ, z); }
fn sg(z: f32) -> vec3f { return mix(SIG, vec3f(.034, .026, .022), z); }
fn fin(c: vec3f) -> vec4f { return vec4f(min(max(c, vec3f(0.)), vec3f(40.)), 1.); }
const KDF = vec3f(.043, .045, .042);
fn fogIn(ro: vec3f, rd: vec3f, d: f32, z: f32, sun: vec3f) -> vec3f {
  let k = mix(KD, KDF, z);
  let a = sg(z) - k * rd.y;
  let I = (1. - exp(-a * d)) / a;
  let mu = max(dot(rd, sun), 0.);
  let m2 = mu * mu;
  return mix(WCOL, PCOL, z) * sg(z) * exp(k * ro.y) * I * (1.22 + .3 * m2 * m2);
}
// ocean swell (see SWELL in math.js): angular speed, wavenumber, wavelength
const SWQ = ${SWELL_Q}.;
const SWB = array<vec3f, ${SWELL.length}>(${SWELL.map((w) => `vec3f(${[w.w, w.k, w.L].map((v) => v.toFixed(6)).join(', ')})`).join(', ')});
struct Sw { o: vec3f, n: vec3f }
// the water at rest point p (xz) at time t: o = where it has moved to (relative to p), n = the up-facing normal (not unit).
// Waves too short for the mesh at distance d are faded out.
fn swell(p: vec2f, t: f32, d: f32) -> Sw {
  var o = vec3f(0.); var tx = vec3f(1., 0., 0.); var tz = vec3f(0., 0., 1.);
  for (var i = 0; i < ${SWELL.length}; i++) {
    let a = g.sw[i]; let b = SWB[i];
    let A = a.z * ss(8. * b.z, 4. * b.z, d); let kA = b.y * A;
    let th = b.y * dot(a.xy, p) - b.x * t + a.w; let c = cos(th); let s = sin(th);
    o += vec3f(SWQ * A * a.x * c, A * s, SWQ * A * a.y * c);
    tx += vec3f(-SWQ * kA * a.x * a.x * s, kA * a.x * c, -SWQ * kA * a.x * a.y * s);
    tz += vec3f(-SWQ * kA * a.x * a.y * s, kA * a.y * c, -SWQ * kA * a.y * a.y * s);
  }
  return Sw(o, cross(tz, tx));
}
`;

export const S_B = S_G + /*wgsl*/`
@group(0) @binding(0) var<uniform> g: G;
@group(0) @binding(1) var sR: sampler;
@group(0) @binding(2) var sC: sampler;
@group(0) @binding(3) var sS: sampler_comparison;
@group(0) @binding(4) var tSh: texture_depth_2d;
@group(0) @binding(5) var tW: texture_2d<f32>;
@group(0) @binding(6) var tD: texture_2d<f32>;
@group(0) @binding(7) var tV: texture_3d<f32>;
@group(0) @binding(8) var tM: texture_2d<f32>;
@group(0) @binding(9) var sV: sampler;
@group(0) @binding(10) var sM: sampler;
@group(0) @binding(11) var tH: texture_2d<f32>; // land height, metres
`+ W_SKYCLOUDS + /*wgsl*/`
// the rain map: what the rain sees as it falls, as depth. Slanted with the wind, so a point and the drop that hits it share a texel.
@group(0) @binding(15) var tRn: texture_depth_2d;
const RTOP = ${RAIN.top}.; const RSPAN = ${RAIN.span}.;
fn rainUV(p: vec3f) -> vec2f { return (p.xz + g.rn.xy * p.y - g.rc.xy) * g.rc.z; }
// 1 where rain reaches p, 0 under a roof; open country beyond the map
fn rainAt(p: vec3f) -> f32 {
  let u = rainUV(p); let e = max(abs(u.x), abs(u.y));
  if (e > .5) { return 1.; }
  return mix(textureSampleCompareLevel(tRn, sS, u + .5, (RTOP - p.y - .16) / RSPAN), 1., ss(.44, .5, e));
}
// light of fires and lanterns on a matt surface
fn fires(wp: vec3f, N: vec3f) -> vec3f {
  var c = vec3f(0.);
  for (var k = 0; k < i32(g.gp.y); k++) {
    let l = g.li[k * 2]; let lv = l.xyz - wp; let d2 = dot(lv, lv); if (d2 > l.w * l.w) { continue; }
    let ld = sqrt(d2);
    let h = g.li[k * 2 + 1];
    c += h.rgb / (1. + d2 * h.w) * ss(l.w, l.w * .12, ld) * (.28 + .72 * sat(dot(N, lv / max(ld, .01))));
  }
  return c;
}
fn h22(p: vec2f) -> vec2f { var q = fract(p.xyx * vec3f(.1031, .1030, .0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }
// slopes of the rings drops make on water
fn rings(p: vec2f, rain: f32) -> vec2f {
  var s = vec2f(0.);
  for (var k = 0; k < 3; k++) {
    let q = p * 2.6 + vec2f(f32(k) * 17.3, f32(k) * 5.1); let id = floor(q); let h = h22(id + f32(k) * 31.);
    let tt = g.cam.w * 1.6 + h.x; let h2 = h22(id * 1.7 + floor(tt) * 13.1 + f32(k));
    if (h2.x > rain * 1.1) { continue; }
    let life = fract(tt); let d = q - id - .3 - .4 * vec2f(h.y, h2.y); let r = length(d) + 1e-4; let x = r - life * .5;
    s += d / r * sin(x * 44.) * exp(-x * x * 160.) * (1. - life) * ss(.55, .4, r);
  }
  return s;
}
// snow lying at height y on ground facing n (n.y); lumpy at its lower edge
fn snowAt(y: f32, ny: f32, lump: f32) -> f32 { return g.ro.w * ss(g.rn.z - 2., g.rn.z + 2., y + (lump - .5) * 6.) * ss(.35, .7, ny); }
fn shUV(p: vec3f) -> vec3f { let s = g.sm * vec4f(p, 1.); return vec3f(s.x * .5 + .5, .5 - s.y * .5, s.z - .0007); }
fn shadow1(p: vec3f) -> f32 { let s = shUV(p); return textureSampleCompareLevel(tSh, sS, s.xy, s.z) * cloudSh(p); }
fn shadow4(p: vec3f) -> f32 {
  let s = shUV(p); let e = 1.8 / ${SHADOW}.;
  return (textureSampleCompareLevel(tSh, sS, s.xy + vec2f(-e, -e), s.z) + textureSampleCompareLevel(tSh, sS, s.xy + vec2f(e, -e), s.z)
        + textureSampleCompareLevel(tSh, sS, s.xy + vec2f(-e, e), s.z) + textureSampleCompareLevel(tSh, sS, s.xy + vec2f(e, e), s.z)) * .25 * cloudSh(p);
}
fn shadow9(p: vec3f) -> f32 {
  if (LOW) { return shadow1(p); }
  let s = shUV(p); let e = 2.1 / ${SHADOW}.; var a = 0.;
  for (var x = -1; x <= 1; x++) { for (var y = -1; y <= 1; y++) { a += textureSampleCompareLevel(tSh, sS, s.xy + vec2f(f32(x), f32(y)) * e, s.z); } }
  return a / 9. * cloudSh(p);
}
const HAZE = vec3f(.64, .79, 1.) * 1.25;
fn waterLit() -> f32 { return (.2 + .8 * g.skyH.w) * g.cV.w * (1. - .4 * g.cV.z); } // daylight that enters the sea
const WUP = .55; // the light the water scatters back up, against the light it scatters sideways under water
fn air() -> bool { return g.mis.w > .5; } // the camera is above the water
// height of the water over this point: 0, or lower in the trough of a wave. What rides there (a raft's deck, the edge of
// a beach) is out of the water although it lies below the mean sea level. Set by meshes that need it (trough).
var<private> lev: f32 = 0.;
fn trough(p: vec3f) {
  let d = distance(p, g.cam.xyz);
  if (!air() || p.y > 0.3 || p.y < -6. || d > 90.) { return; }
  let q = p.xz - swell(p.xz, g.cam.w, d).o.xz;
  lev = min(swell(q, g.cam.w, d).o.y, 0.) * ss(90., 45., d) * ss(-6., -3., p.y) * ss(.3, 0., p.y);
}
fn wa(y: f32) -> f32 { return ss(-.3, .3, y - lev); } // 0 under the water, 1 in the air
fn cuv(p: vec3f) -> vec2f { return p.xz - g.sun.xz * (p.y / g.sun.y); }
fn caus(p: vec3f, d: f32) -> vec3f {
  let q = cuv(p);
  let o = vec2f(.004, .0025);
  let a = vec3f(textureSample(tW, sR, q / 3.3 + o).r, textureSample(tW, sR, q / 3.3).r, textureSample(tW, sR, q / 3.3 - o).r);
  let b = textureSample(tW, sR, q.yx / 6.9 + .37).r;
  let c = min(pow(a, vec3f(2.3)) * 5. * (.45 + b * 1.3), vec3f(4.));
  return mix(c, vec3f(.33), max(ss(35., 100., d), ss(-2.5, .2, p.y))); // caustics need a few metres of water to focus
}
fn caus2(p: vec3f, d: f32) -> f32 {
  let q = cuv(p);
  let c = min(pow(textureSample(tW, sR, q / 4.1).r, 1.4) * 2.6 * (.45 + textureSample(tW, sR, q.yx / 6.9 + .37).r * 1.3), 2.6);
  return mix(c, .33, max(ss(35., 100., d), ss(-2.5, .2, p.y)));
}
fn sunE(y: f32, z: f32) -> vec3f { return mix(g.sunC.rgb * exp(kd(z) * (min(y - lev, 0.) / max(g.sun.y, .12))) * (.5 + .5 * sat(-y / 30.)), g.sunC.rgb, wa(y)); }
// the volume and the ground map are windows of ${KS} x ${KS} chunks that wrap around: a chunk's slot is its index modulo ${KS}
fn vol(p: vec3f) -> vec4f { return textureSampleLevel(tV, sV, vec3f(p.x, p.y + ${-OY}., p.z) / vec3f(${KS * CHK}., ${NY * VS}., ${KS * CHK}.), 0.); }
fn amb(p: vec3f, n: vec3f, sky: f32, z: f32) -> vec3f {
  let up = n.y * .5 + .5;
  let df = g.skyH.w;
  let w = mix(vec3f(.22, .60, .80), vec3f(.34, .56, .82), z) * exp(kd(z) * min(p.y - lev, 0.) * 1.2) * (.3 + .7 * sky) * (.24 + .76 * up * up) * 1.3 * (.55 + .45 * sat(-p.y / 30.)) * (.22 + .78 * df) + vec3f(.004, .012, .020);
  // in the air: sky above, warm/cool bounce below, scaled by day-night factor
  // (under cloud it comes evenly from a grey lid, a little more of it than from a blue sky)
  let blue = mix(vec3f(.07, .12, .24), vec3f(.42, .58, .92) * .75, df);
  let skyA0 = mix(blue, dot(blue, vec3f(.25, .6, .15)) * vec3f(2.3, 2.42, 2.58) * mix(1.25, 1., df), g.cV.z) * g.cV.w;
  let gndA0 = mix(vec3f(.04, .05, .08), vec3f(.30, .26, .20) * .45, df) * g.cV.w * (1. + .5 * g.cV.z);
  let a = (mix(gndA0, skyA0, up) + vec3f(.62, .74, 1.) * g.fc.w * (.25 + .75 * up)) * (.35 + .65 * sky);
  return mix(w, a, wa(p.y));
}
fn zone(p: vec3f) -> f32 { return mix(g.sun.w, textureSampleLevel(tM, sM, p.xz / ${KS * CHK}., 0.).b, .2); }
fn side(p: vec3f, n: vec3f, open: f32, z: f32) -> vec3f { return mix(WCOL, PCOL, z) * exp(kd(z) * min(p.y, 0.)) * open * (1. - abs(n.y)) * .7 * (1. - wa(p.y)); }
// skylight at most 150 m along the ray: past that, terrain and the background behind it (vsB) get the same haze
fn fog(c: vec3f, wp: vec3f, z: f32) -> vec3f {
  let v = wp - g.cam.xyz; let d = length(v); let rd = v / d;
  if (air()) { return fogA(c, wp, z); }
  return c * exp(-sg(z) * d) * ss(200., 160., d) + fogIn(g.cam.xyz, rd, d, z, g.sun.xyz) * (.58 + .42 * vol(g.cam.xyz + rd * min(d, 150.)).g);
}
// ---- above the water (g.mis.w = 1: the camera is in the air)
// dynamic day-night sky: horizon haze, zenith gradient, cirrus and altocumulus, low clouds, sun/moon disc, and starry night sky
fn skyA(rd: vec3f) -> vec3f {
  let y = max(rd.y, 0.);
  let df = g.skyH.w;
  let zen = mix(vec3f(.012, .024, .062), vec3f(.10, .33, .95) * 1.2, df);
  var c = mix(g.skyH.rgb, zen, pow(y, .52));
  let mu = max(dot(rd, g.sun.xyz), 0.); let sunC = g.sun0.rgb;
  // crisp twinkling stars at dusk & night
  if (g.sunC.w > .01 && rd.y > .02) {
    let sp = floor(rd * 260.);
    let h1 = hs(dot(sp, vec3f(12.9898, 78.233, 37.719)));
    if (h1 > .9945) {
      let tw = .55 + .45 * sin(g.cam.w * (1.8 + fract(h1 * 91.) * 3.) + h1 * 100.);
      let stCol = mix(vec3f(.75, .88, 1.), vec3f(1., .92, .78), fract(h1 * 37.));
      c += stCol * (h1 - .9945) * 420. * tw * g.sunC.w * ss(.02, .22, rd.y);
    }
  }
  c += sunC * (pow(mu, 12.) * .35 + pow(mu, 180.) * 1.4) + sunC * mix(16., 45., df) * ss(.9995, .99985, mu);
  let d = vec3f(rd.x, y, rd.z); let hi = highClouds(d, sunC, mu); let lo = lowClouds(d);
  c = (c * hi.a + hi.rgb) * lo.a + lo.rgb;
  if (g.fl.w > .002) { // lightning lights its cloud from inside
    let r = length(d.xz * shell(y, 950.) - g.fl.xy + g.cam.xz);
    c += vec3f(.66, .74, 1.) * (exp(-r / 650.) + .14 * exp(-r / 3200.)) * (1. - lo.a) * g.fl.w * (.4 + 2.2 * dot(lo.rgb, vec3f(.3)));
  }
  // mist lies on the ground: a level look passes through much of it, a look overhead through little
  return mix(g.skyH.rgb, c, exp(-max(g.cM.w - .0018, 0.) * 130. / max(y, .004)));
}
// deep water seen from the air, along rd (pointing down)
fn deepA(rd: vec3f, z: f32) -> vec3f { return fogIn(vec3f(0.), rd, 1e3, z, g.sun.xyz) * WUP * waterLit(); }
// far down in the halls under a city, where frameWeather() has taken nearly all the haze out of the air, what is far off fades into the dark and not into the sky
fn above() -> f32 { return ss(.0003, .0012, g.cM.w); }
// From the air: a point under the water is seen through the water below the surface; past draw distance fades to sky/deep water; then haze.
fn fogA(c: vec3f, wp: vec3f, z: f32) -> vec3f {
  let v = wp - g.cam.xyz; let d = length(v); let rd = v / d;
  let dh = length(v.xz);
  var col = c;
  var dHaze = d;
  if (wp.y < lev) {
    // Use exact ray-to-water-surface distance so drawn seabed cells match fsB & fsA with zero seam or flicker
    let dSurf = select(d, min(max(g.cam.y - lev, 0.) / max(-rd.y, 1e-4), d), rd.y < -1e-4);
    let dw = max(d - dSurf, 0.);
    col = c * exp(-sg(z) * dw) + fogIn(wp - rd * dw, rd, dw, z, g.sun.xyz) * WUP * waterLit();
    col = mix(deepA(rd, z), col, ss(172., 108., dh));
    dHaze = dSurf;
  } else if (dh > 112.) {
    // Smoothly dissolve distant islands & trees into exact sky (above horizon) or Fresnel-reflected ocean (below horizon)
    // using horizontal distance dh so they emerge gradually out of the sea mist well before the 200 m cell-cull boundary
    var bg: vec3f;
    if (rd.y < 0.) {
      let fr0 = .02 + .98 * pow(1. - sat(-rd.y), 5.);
      bg = mix(deepA(rd, z), skyA(vec3f(rd.x, abs(rd.y), rd.z)), fr0) * above();
    } else {
      bg = skyA(rd) * above();
    }
    col = mix(bg, col, ss(188., 112., dh));
  }
  return mix(g.skyH.rgb * above(), col, exp(-dHaze * g.cM.w));
}
// landmarks and lighthouses (places.js) are made out for kilometres. up: height over their foot, which is lost in the mist
fn fogFar(c: vec3f, wp: vec3f, up: f32, city: bool) -> vec3f { // a city stands on ground of its own, so its foot is seen further
  let v = wp - g.cam.xyz; let d = length(v); let rd = v / d; let dh = length(v.xz);
  let bg = skyA(vec3f(rd.x, max(rd.y, .004), rd.z)) * above();
  let hazed = mix(g.skyH.rgb * above(), c, exp(-d * g.cM.w * mix(1., .25, ss(120., 400., dh))));
  return mix(bg, hazed, mix(1., ss(2., 15., up), select(ss(112., 188., dh), ss(380., 760., dh), city)) * ss(3150., 2300., dh));
}
fn qrot(q: vec4f, v: vec3f) -> vec3f { return v + 2. * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
`;

// ---------------------------------------------------------------- solid meshes (terrain, rocks, set pieces, sponges, coral)
const CB = creatureBones();
export const CREATURE_BONES = CB;
export const W_SOLID = S_B + /*wgsl*/`
// creatures (world/creatures.js): four vec4 a bone, joint and parent; axis and surface; phase, swing, lift, rest angle; attack, stir, its rate, how it attacks
@group(0) @binding(16) var<storage, read> CR: array<vec4f>;
const CRBASE = array<i32, ${KINDS.length}>(${CB.base.join(', ')});
const CRGAIT = array<vec2f, ${KINDS.length}>(${KINDS.map((k) => `vec2f(${GAIT[k][0].toFixed(3)}, ${GAIT[k][1].toFixed(3)})`).join(', ')});
// skin, second tone, glow, cloth: goblin, slinger, stalker, rootling, spitter, rivet-hound, brute, golem, briar, imp, shaman (and nine unused for the first ones)
const CRCOL = array<mat3x3f, ${KINDS.length}>(${KINDS.map((k) => { const c = { raccoon: [[.37, .345, .31], [.60, .56, .49], [.4, .3, .1]], roach: [[.16, .065, .025], [.30, .14, .05], [.1, .1, .1]], bat: [[.10, .075, .06], [.17, .12, .09], [.1, .05, .02]], fox: [[.52, .20, .055], [.74, .68, .58], [.4, .3, .1]], fennec: [[.68, .50, .29], [.84, .77, .64], [.4, .3, .1]], rat: [[.17, .135, .105], [.32, .27, .22], [.1, .1, .1]], frog: [[.17, .29, .07], [.52, .54, .30], [.55, .36, .05]], owl: [[.27, .19, .115], [.50, .41, .29], [.95, .52, .05]], owlwing: [[.27, .19, .115], [.50, .41, .29], [.95, .52, .05]], welder: [[.42, .42, .40], [.36, .17, .07], [.6, 1.8, 2.8]], trooper: [[.20, .22, .25], [.30, .15, .07], [2.6, .8, .15]], mender: [[.44, .43, .38], [.36, .17, .07], [.7, 1.9, 2.8]], marshal: [[.10, .105, .12], [.26, .13, .06], [2.8, 1.0, .15]], sentry: [[.82, .84, .88], [.5, .4, .24], [2.6, 1.8, .6]], veil: [[.3, .36, .42], [.5, .4, .24], [.5, 1.9, 2.6]], heliarch: [[.9, .88, .82], [.6, .45, .2], [3.0, 2.2, .8]], mortar: [[.24, .27, .20], [.34, .17, .07], [2.4, .5, .1]], ram: [[.21, .23, .25], [.34, .15, .06], [2.9, .9, .15]], lancer: [[.80, .79, .74], [.5, .42, .28], [2.9, 1.3, .35]], caller: [[.3, .27, .22], [.2, .15, .24], [.5, 2.4, 1.3]], pod: [[.27, .33, .12], [.62, .42, .2], [1.5, 2.3, .4]], husk: [[.26, .25, .24], [.40, .18, .06], [.7, 2.6, .4]], mantis: [[.66, .7, .74], [.4, .42, .46], [2.6, .5, .3]], corona: [[.82, .74, .5], [.6, .52, .36], [2.8, 2., .8]], lantern: [[.08, .07, .1], [.2, .16, .22], [1.5, .5, 2.8]], reaver: [[.06, .05, .08], [.14, .12, .18], [.6, 1.2, 2.8]], tombguard: [[.14, .12, .13], [.2, .12, .22], [.9, .5, 2.8]], wraith: [[.1, .12, .15], [.2, .22, .26], [.5, 1.7, 2.6]], gatelord: [[.055, .05, .07], [.2, .14, .26], [1.5, .5, 2.9]], singer: [[.62, .58, .48], [.36, .24, .30], [2.4, .35, 1.9]], strangler: [[.2, .15, .1], [.3, .22, .15], [2.3, .3, 1.7]], hollow: [[.2, .15, .1], [.3, .22, .15], [2.6, .35, 1.9]], lynx: [[.2, .16, .09], [.3, .26, .14], [2., 1.5, .2]], choir: [[.62, .16, .42], [.9, .55, .7], [1.8, 1.6, .6]], goblin: [[.30, .38, .16], [.45, .48, .24], [1., .75, .15], [.30, .22, .14]], slinger: [[.34, .40, .18], [.48, .46, .26], [1., .75, .15], [.36, .30, .18]], stalker: [[.10, .095, .10], [.28, .26, .26], [2.4, .7, .1], [.1, .1, .1]], rootling: [[.2, .15, .1], [.3, .24, .15], [.4, 1.4, .5], [.2, .2, .1]], spitter: [[.62, .56, .42], [.78, .72, .56], [.7, 1.5, .3], [.2, .2, .1]], rivet: [[.25, .26, .28], [.35, .2, .1], [2.4, .9, .2], [.1, .1, .1]], brute: [[.36, .38, .24], [.5, .44, .32], [1.6, .4, .1], [.28, .2, .12]], golem: [[.04, .03, .05], [.1, .08, .12], [.9, .3, 2.], [.1, .1, .1]], briar: [[.2, .15, .1], [.3, .24, .15], [.3, 1.6, .5], [.2, .2, .1]], cinder: [[.32, .07, .04], [.12, .05, .04], [2.6, .9, .15], [.2, .1, .1]], shaman: [[.30, .08, .05], [.14, .06, .05], [2.4, .7, .1], [.30, .05, .04]], jack: [[.36, .34, .30], [.38, .17, .07], [2.2, .5, .1]], loader: [[.34, .35, .36], [.36, .17, .07], [2.2, 1.4, .2]], siege: [[.22, .25, .22], [.32, .16, .07], [2.4, .3, .1]], strider: [[.6, .62, .66], [.4, .42, .46], [.4, 1.4, 2.4]], skimmer: [[.5, .52, .56], [.3, .3, .32], [.3, 1.6, 2.2]], aegis: [[.55, .57, .6], [.3, .3, .32], [.4, 2.2, 1.]], node: [[.2, .2, .23], [.3, .15, .07], [2.4, .2, .3]], sentinel: [[.6, .62, .66], [.4, .42, .46], [1.4, .6, 2.4]], viper: [[.62, .5, .32], [.82, .74, .56], [2., 1.2, .2]], adder: [[.2, .3, .12], [.55, .55, .3], [.6, 1.6, .3]], cobra: [[.12, .07, .05], [.85, .45, .14], [2.6, .9, .15]], basilisk: [[.2, .28, .18], [.62, .6, .4], [1.6, 1.9, .3]], wyvern: [[.24, .23, .23], [.55, .3, .15], [2.4, .8, .1]], dragon: [[.3, .06, .05], [.55, .34, .16], [2.8, 1., .2]], griffin: [[.5, .36, .2], [.88, .84, .76], [1.8, 1.2, .3]], chimera: [[.62, .45, .22], [.78, .66, .46], [2.4, .6, .1]], colossus: [[.3, .32, .26], [.36, .18, .08], [.6, 2.6, .5]], archon: [[.8, .76, .6], [.6, .56, .44], [2.6, 1.9, .7]], gatekeeper: [[.05, .04, .06], [.12, .1, .14], [.5, .4, 2.6]], elder: [[.25, .2, .14], [.4, .35, .25], [.4, 1.6, 2.2]], totem: [[.4, .3, .2], [.3, .2, .1], [2.6, 1.2, .2]], brazier: [[.06, .05, .07], [.2, .1, .08], [2.8, .9, .15]], mound: [[.2, .15, .1], [.3, .24, .15], [.6, 1.8, .5]], hatch: [[.33, .34, .36], [.38, .18, .07], [2.4, 1.4, .2]], relay: [[.7, .72, .76], [.5, .52, .56], [.6, 1.8, 2.6]], hive: [[.1, .07, .04], [.34, .24, .1], [1.6, 1.4, .2]] }[k] || [[0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]]; return `mat3x3f(${c.slice(0, 3).flat().map((v) => v.toFixed(3)).join(', ')})`; }).join(', ')});
const HCOAT = array<vec3f, ${COATS.length * 2}>(${[[.36, .155, .06], [.03, .024, .02], [.50, .22, .075], [.58, .30, .12], [.045, .038, .036], [.02, .018, .018], [.66, .65, .62], [.32, .31, .30], [.72, .49, .22], [.88, .80, .62], [.33, .15, .065], [.70, .67, .61], [.55, .42, .26], [.06, .045, .035]].map((c) => `vec3f(${c.map((v) => v.toFixed(3)).join(', ')})`).join(', ')}); // each horse's coat, and its mane (COATS)
const CRCLOTH = array<vec3f, ${KINDS.length}>(${KINDS.map((k) => { const c = { rat: [.46, .27, .24], frog: [.60, .60, .38], goblin: [.30, .22, .14], slinger: [.36, .30, .18], brute: [.28, .2, .12], shaman: [.30, .05, .04], cinder: [.2, .1, .1], gatekeeper: [.1, .07, .09], reaver: [.07, .05, .11], caller: [.10, .06, .10], pod: [.4, .3, .16], tombguard: [.16, .05, .12], wraith: [.15, .18, .21], gatelord: [.075, .035, .12], singer: [.20, .23, .15], strangler: [.12, .14, .08], hollow: [.17, .15, .09], totem: [.42, .1, .07] }[k] || [.2, .2, .2]; return `vec3f(${c.map((v) => v.toFixed(3)).join(', ')})`; }).join(', ')});
fn crBone(aux: f32, sp: u32) -> i32 { return CRBASE[sp] + i32(round(aux * 127.)) + 127; }
fn crTurn(q: vec3f, ax: vec3f, a: f32) -> vec3f { let c = cos(a); let s = sin(a); return q * c + cross(ax, q) * s + ax * dot(ax, q) * (1. - c); }
struct CP { p: vec3f, n: vec3f };
// w: -2 standing, -3 going, -4 - p attacking, -6 - p dying (p from 0 to 1): it stops, and its limbs give way. Each bone turns about its joint, then its parent's, and so on up
fn creaturePose(p0: vec3f, n0: vec3f, aux: f32, sd: f32, w: f32) -> CP {
  let sp = min(u32(sd * 128.), ${KINDS.length - 1}u); let vr = fract(sd * 128.) * 6.283; let t = g.cam.w;
  let gone = w < -5.95; let limp = select(0., ss(0., .8, -w - 6.), gone); let live = 1. - limp;
  var moveA = select(clamp(-w - 2., 0., 1.), 0., gone); let atk = select(0., 1., w < -3.95 && !gone); let ap = clamp(-w - 4., 0., 1.);
  let ga = CRGAIT[sp]; var gp = t * ga.x + vr;
  let horse = sp >= ${KINDS.indexOf('horse')}u && sp <= ${KINDS.indexOf('camel')}u; var run = 0.; // it is told how far it has gone (gaitCode in game/horse.js): how far its legs swing, in 64 steps, and between them where in its stride it is
  if (horse) { let k = (-w - 2.) * 64.; moveA = select(0., floor(k) / 63., w > -3. && k > .5); gp = fract(k) * 6.283; run = ss(.72, .95, moveA); }
  let wind = ss(0., .3, ap) * (1. - ss(.3, .45, ap)); let strike = ss(.3, .45, ap) * (1. - ss(.7, 1., ap));
  let k0 = (strike - .5 * wind) * atk; let k1 = ss(0., .3, ap) * (1. - ss(.38, .48, ap)) * atk; let k2 = sin(ap * 3.14159) * atk;
  let k3 = (ss(0., .3, ap) * (1. - ss(.3, .45, ap)) + .35 * ss(.3, .45, ap) * (1. - ss(.7, 1., ap))) * atk; // a chop: raised high, brought down
  var p = p0; var n = n0; var b = crBone(aux, sp);
  for (var d = 0; d < 12; d++) {
    let r0 = CR[b * 4]; let r1 = CR[b * 4 + 1]; let r2 = CR[b * 4 + 2]; let r3 = CR[b * 4 + 3];
    var ph = gp + r2.x; let q4 = round(r2.x / 1.5708); if (horse && abs(r2.x - q4 * 1.5708) < .002) { ph += run * array<f32, 4>(0., 1.7, -2.5, -.9)[i32(q4)]; } // from a walk, foot by foot, to a gallop, hinds then fores
    let ka = select(select(select(k3, k2, r3.w < 2.5), k1, r3.w < 1.5), k0, r3.w < .5);
    let spin = select(0., select(t * r3.z, 2. * limp, gone) + vr * 3., r3.w > 3.5); // rotors, saws and rings turn on and on
    let a = r2.w + moveA * (r2.y * sin(ph) + r2.z * max(0., -cos(ph))) + limp * (r2.z * 1.1 + r2.y * .9 * sin(r2.x * 1.7 + vr)) + r3.y * live * sin(t * r3.z + r2.x + vr) + r3.x * ka * f32(r3.w < 3.5) + spin;
    if (abs(a) > 1e-4) { p = r0.xyz + crTurn(p - r0.xyz, r1.xyz, a); n = crTurn(n, r1.xyz, a); }
    if (r0.w < -.5) { break; }
    b = CRBASE[sp] + i32(r0.w);
  }
  p.y += moveA * ga.y * (.5 - .5 * cos(2. * gp));
  return CP(p, n);
}
// flowers (flowers.js): three colours of each kind, the foot of its petals, its eye and how it glows
const BLOOMS = ${FLOWERS.length}.;
const FRUITN = ${FRUITS.length}.;
const FSKIN = array<vec3f, ${FRUITS.length * 2}>(${FRUITS.flatMap((f) => [f.skin, f.blush].map(rgb)).join(', ')});
const FLEAF = array<vec3f, ${FRUITS.length * 2}>(${FRUITS.flatMap((f) => f.leaf.map(rgb)).join(', ')});
const FBARK = array<vec3f, ${FRUITS.length}>(${FRUITS.map((f) => rgb(f.bark)).join(', ')});
fn fruitOf(sd: f32) -> u32 { return min(u32(sd * FRUITN), u32(FRUITN) - 1u); }
const BTINT = array<vec3f, ${FLOWERS.length * 3}>(${FLOWERS.flatMap((f) => f.tints.map(rgb)).join(', ')});
const BTHROAT = array<vec3f, ${FLOWERS.length}>(${FLOWERS.map((f) => rgb(f.throat)).join(', ')});
const BEYE = array<vec4f, ${FLOWERS.length}>(${FLOWERS.map((f) => `vec4f(${rgb(f.eye)}, ${(f.glow || 0).toFixed(3)})`).join(', ')});
const GBLADES = ${GRASS.blades}.; const GRANGE = ${GRASS.range}.; const GHALF = ${GRASS.half}.; const GWIDTH = f32(${GRASS.width});
// wind offset shared by trunks and leaf cards, so leaves stay on their twigs
// burnt trees: c.w = how charred (0 to .98) + 2 x how brightly it glows in tenths (see packBurn); returns both
fn burnOf(w: f32) -> vec2f { let e = floor(max(w, 0.) * .5); return vec2f(max(w, 0.) - 2. * e, e * .1); }
fn treeSway(p: vec3f, aux: f32, sc: f32, mat: f32, sd: f32) -> vec3f {
  let t = g.cam.w; let ph = sd * 40.; let h = max(p.y, 0.) * sc;
  let sw = select(.0018, .00075, mat > 10.) * h * h;
  // swaying about its own stem, and leaning before the wind, further in each gust; leaves flutter harder as it rises
  let str = length(g.wnd.xy); let push = g.wnd.xy * str * (1.1 + .5 * sin(t * .9 + ph) + .25 * sin(t * 2.3 + ph * 1.7)) * 5.; let a = .45 + .9 * str;
  return vec3f((sin(t * .7 + ph) * .6 + sin(t * 1.9 + ph * 1.3) * .25) * a * sw + push.x * sw,
    max(aux, 0.) * sin(t * 2.6 + ph + p.x * 1.3 + p.z * 1.1) * select(.14, .055, mat > 10.) * sc * (.35 + 1.1 * str),
    (cos(t * .55 + ph * .7) * .5 + sin(t * 1.7 + ph) * .2) * a * sw + push.y * sw);
}
// the shape of one fallen frond or branch: bowed to one side, narrower or wider, the tip more or less raised
fn lieBend(p: vec3f, sd: f32) -> vec3f {
  return vec3f(p.x, p.y + .10 * fract(sd * 17.9) * max(p.x, 0.) * max(p.x, 0.), p.z * (.78 + .27 * fract(sd * 29.7)) + (fract(sd * 41.3) - .5) * .36 * p.x * p.x);
}
// the sails of a boat, furled or filled (w: packSail in game/boats.js; their measures: meshes.js)
struct Sail { p: vec3f, n: vec3f };
fn sailShape(p0: vec3f, n0: vec3f, code: f32, w: f32) -> Sail {
  var p = p0; let k = floor(max(w, 0.) * .5); let sail = clamp(k / 40., .08, 1.); let swing = (max(w, 0.) - 2. * k) / .95 - 1.;
  if (code < -.335) { // square, across the hull: it fills forward
    let tall = code < -.4; let topY = select(3.90, 6.5, tall); let hgt = select(1.75, 3.4, tall);
    let drop = topY - p.y;
    p.y = topY - drop * sail;
    p.z -= sin(clamp(drop / hgt, 0., 1.) * 3.14159) * sail * select(1., 1.8, tall) * (.18 + .07 * sin(g.cam.w * 4.2 + p.x * 2.5));
    return Sail(p, n0);
  }
  let lee = clamp(swing * 8., -1., 1.) * sail * (1. + .12 * sin(g.cam.w * 3.7 + p.y * 1.7 - p.z * 2.1));
  if (code < -.305) { // the jib slides down its stay
    let y = 2.95 + (p.y - 2.95) * sail; let h = (p.y - 2.95) / 3.25; let c = (p.z + 8.18 - (p.y - 2.7) * 1.386) / max(4.05 * (1. - h), .01);
    p = vec3f(p.x + lee * .55 * sin(3.14159 * sat(c)) * (1. - h), y, p.z + (y - p.y) * 1.386);
    return Sail(p, n0);
  }
  var mast = vec2f(0., -.7);
  if (code < -.275 || (code < -.22 && code > -.245)) { // wing sails come down on their booms
    mast = vec2f(select(-2.4, 2.4, p.x > 0.), -1.2);
    if (code < -.275) {
      let h = sat((p.y - 2.9) / 3.8); let c = sat((p.z + 1.08) / (.7 + 2.3 * pow(max(1. - h, 0.), .8)));
      p.x += lee * .42 * sin(3.14159 * c) * sin(3.14159 * (.12 + .8 * h)); p.y = 2.9 + (p.y - 2.9) * sail;
    }
  } else { // the crab claw closes, its lower spar up against the upper
    let d = vec2f(p.z + 2., p.y - 2.2); let r = length(d);
    if (r > .2) {
      let a = atan2(d.y, d.x); let to = .9 - (.9 - a) * sail; let u = sat((.9 - a) / .73);
      p = vec3f(p.x + select(0., lee * .13 * r * sin(3.14159 * u), code < -.245), 2.2 + sin(to) * r, -2. + cos(to) * r);
    }
  }
  let a = swing * 1.3; let c = cos(a); let s = sin(a); let q = vec2f(p.x - mast.x, p.z - mast.y);
  return Sail(vec3f(mast.x + q.x * c + q.y * s, p.y, mast.y - q.x * s + q.y * c), vec3f(n0.x * c + n0.z * s, n0.y, -n0.x * s + n0.z * c));
}
struct VI { @location(0) p: vec3f, @location(1) n: vec4f, @location(2) a: vec4f, @location(3) b: vec4f, @location(4) c: vec4f };
struct VO { @builtin(position) cp: vec4f, @location(0) wp: vec3f, @location(1) n: vec3f, @location(2) op: vec3f, @location(3) on: vec3f,
  @location(4) @interpolate(flat) m: vec4f, @location(5) @interpolate(flat) q: vec4f, @location(6) ao: f32, @location(7) @interpolate(flat) bo: f32 };
@vertex fn vs(i: VI) -> VO {
  var o: VO;
  var sc = i.a.w;
  if ((i.c.x < 1.5 || abs(i.c.x - 26.) < .5) && i.c.z > 1.5 && g.res.x > 0.) { sc *= 1. - ss(i.c.z * .7, i.c.z, distance(i.a.xyz, g.cam.xyz) / g.mis.z); }
  if (abs(i.c.x - 27.) < .5 && i.n.w > .004 && (i.c.z < .5 || burnOf(i.c.w).x > .02)) { sc = 0.; } // fruit: picked, or burnt
  var lp_ = i.p;
  if (abs(i.c.x - 18.) < .5 && i.n.w < -.45 && i.n.w > -.72) { // spin wind generator turbine blades around hub (0, 4.15, 0.74)
    let a = g.gp.x + i.c.y * 20.;
    let ca = cos(a); let sa = sin(a);
    let dx = lp_.x; let dy = lp_.y - 4.15;
    lp_ = vec3f(dx * ca - dy * sa, dx * sa + dy * ca + 4.15, lp_.z);
  }
  if ((abs(i.c.x - 6.) < .5 || abs(i.c.x - 12.) < .5 || abs(i.c.x - 14.) < .5) && abs(i.c.w + 1.) < .1) { lp_ = lieBend(lp_, i.c.y); }
  var nn = i.n.xyz;
  if (abs(i.c.x - 15.) < .5 && i.c.z > 1.9) { // a flying carpet (game/carpet.js): waves run back along it, more at its ends; c.z - 2 is how strongly
    let t = g.cam.w; let k = i.c.z - 2.; let e = .35 + .65 * lp_.z * lp_.z / 1.4; let a = lp_.z * 4.2 - t * 5.6; let c = lp_.x * 3.4 + t * 2.3;
    lp_.y += k * (.075 * e * sin(a) + .03 * sin(c) + .05 * lp_.x * lp_.x); nn = normalize(vec3f(-k * .10 * cos(c) * nn.y, nn.y, -k * .315 * e * cos(a) * nn.y) + vec3f(nn.x, 0., nn.z));
  }
  if (abs(i.c.x - 15.) < .5 && i.n.w < -.2 && i.n.w > -.5) { let s = sailShape(lp_, nn, i.n.w, i.c.w); lp_ = s.p; nn = s.n; }
  if (abs(i.c.x - 28.) < .5) { let cp = creaturePose(lp_, nn, i.n.w, i.c.y, i.c.w); lp_ = cp.p; nn = cp.n; }
  else if (abs(i.c.x - 21.) < .5) { // gloom moth: c.w = -2 in flight, -3 reared up with wings spread before a dive, -4 diving (game/moth.js)
    let x = -i.c.w - 2.; let raised = sat(1. - abs(x - 1.)); let dive = sat(x - 1.); let t = g.cam.w; let sd = select(-1., 1., lp_.x >= 0.); let ax = abs(lp_.x);
    if (i.n.w > .25 && i.n.w < .5) {
      let r = max(ax - .12, 0.);
      let beat = .18 + .72 * sin(t * 9.2 + i.c.y * 40. - r * .55 + select(0., -.25, i.n.w > .35));
      let th = mix(mix(beat, .26 + .05 * sin(t * 41. - r * 2.), raised), .42 + .04 * sin(t * 47. + r * 3.), dive);
      let sweep = .55 * dive - .22 * raised; let cs = cos(sweep); let ss_ = sin(sweep);
      let rx = r * cs + lp_.z * ss_ * .6; let z = lp_.z * mix(1., cs, .5) - r * ss_; let y = lp_.y - 1.; let c = cos(th); let s = sin(th);
      lp_ = vec3f(sd * (.12 + rx * c - y * s), 1. + rx * s + y * c, z);
      nn = vec3f(nn.x * c - sd * nn.y * s, sd * nn.x * s + nn.y * c, nn.z);
    } else if (i.n.w < .25) {
      let legs = ss(.85, .3, lp_.y); // they trail in flight, and reach for you in the dive
      lp_.z += legs * (-.28 + .62 * dive + .05 * sin(t * 5. + lp_.x * 9.)); lp_.y += legs * .10 * (1. - dive) + .02 * sin(t * 7. + lp_.x * 4.) * ss(1.1, 1.3, lp_.y);
    }
    lp_.y -= .07 * sin(t * 9.2 + i.c.y * 40.) * sat(1. - x);
  } else if (i.c.w < -1.5) { // dynamic mob limb, arm, weapon, wingbeat, slither & head animation (-2 idle, -3 moving, -4 attacking)
    let moveA = clamp(-i.c.w - 2., 0., 1.);
    let atkA = clamp(-i.c.w - 3., 0., 1.);
    let ph = g.cam.w * 9.5 + i.c.y * 63. + i.a.x * .37;
    let side = select(-1., 1., lp_.x >= 0.);
    // Wide wings (dragons, wyverns, griffins: |x| > 0.65 & y > 0.80) flap dramatically!
    let wingW = ss(.58, .92, abs(lp_.x)) * ss(.72, 1.05, lp_.y);
    lp_.y += sin(g.cam.w * 5.8 + i.c.y * 41.) * (abs(lp_.x) - .45) * .62 * wingW;
    // Striding / scuttling legs (lower body left/right of centerline)
    let legW = ss(1.05, .35, lp_.y) * ss(.08, .18, abs(lp_.x)) * (1. - wingW);
    let legS = sin(ph + lp_.z * 3.5) * side * (.24 * moveA + .04);
    lp_.z += legS * legW;
    lp_.y += max(0., cos(ph + lp_.z * 3.5) * side) * .09 * moveA * legW;
    // Serpent S-wave slither along long low bodies (|z| > 0.45 & y < 0.55)
    let slithW = ss(.58, .22, lp_.y) * ss(.40, .85, abs(lp_.z)) * ss(.38, .15, abs(lp_.x));
    lp_.x += sin(ph * .95 - lp_.z * 3.2) * (.18 * moveA + .06) * slithW;
    // Swinging arms / weapons / cannons (counter-phase to legs + forward cleave on attack)
    let armW = ss(.45, .85, lp_.y) * ss(.20, .34, abs(lp_.x)) * (1. - wingW);
    lp_.z += (-sin(ph) * side * .20 * moveA + sin(g.cam.w * 20.) * .26 * atkA) * armW;
    lp_.y += (sin(ph) * side * .06 * moveA - .12 * atkA) * armW;
    // Head & upper torso breathing, stride bob & alert head turn
    let headW = ss(.95, 1.35, lp_.y) * (1. - wingW);
    lp_.y += (sin(g.cam.w * 2.8 + i.c.y * 40.) * .03 + abs(sin(ph)) * .06 * moveA) * headW;
    lp_.x += sin(g.cam.w * 2.1 + i.c.y * 27.) * .055 * headW;
    lp_.z += .16 * atkA * headW;
  }
  var w = i.a.xyz + qrot(i.b, lp_ * sc);
  if (abs(i.c.x - 15.) > .5 && i.c.w > -.5 && abs(i.c.x - 6.) > .5 && abs(i.c.x - 12.) > .5 && abs(i.c.x - 14.) > .5 && abs(i.c.x - 27.) > .5) { w.y += sin(g.cam.w * .3 + i.c.y * 40.) * i.c.w; }
  if (i.c.w > -.5 && (abs(i.c.x - 6.) < .5 || abs(i.c.x - 12.) < .5 || abs(i.c.x - 14.) < .5 || abs(i.c.x - 27.) < .5)) { // palm, pine & oak wind sway
    w += treeSway(i.p, i.n.w, sc, i.c.x, i.c.y);
  }
  if (abs(i.c.x - 26.) < .5 && i.c.w > -.5) { // flowers nod, and lean before the wind
    let h = max(i.p.y, 0.) * sc; let t = g.cam.w; let str = length(g.wnd.xy); let ph = i.a.x * .9 + i.a.z * .7;
    let b = h * h * (g.wnd.xy * (.22 + .16 * sin(t * 1.7 - ph) + .08 * str * sin(t * 5.3 + ph * 3.)) + .05 * vec2f(sin(t * 1.1 + ph * 5.), cos(t * .9 + ph * 4.)));
    w += vec3f(b.x, -dot(b, b) * .4, b.y);
  }
  o.cp = g.vp * vec4f(w, 1.); o.wp = w; o.n = qrot(i.b, nn); o.op = i.p * i.a.w + i.c.y * 37.; o.on = nn;
  o.m = i.c; o.q = i.b; o.ao = i.n.w; o.bo = i.n.w; // bo: a creature's bone, the same over the whole face (skin can span bones)
  return o;
}
// headlamp, fires and lanterns, shared by solids and leaf cards
fn lamps(wp: vec3f, N: vec3f, V: vec3f, alb: vec3f, gloss: f32) -> vec3f {
  var c = vec3f(0.);
  if (g.lamp.w > .01) {
    let lpos = g.cam.xyz + g.right.xyz * .35 - g.up.xyz * .22 + g.fwd.xyz * .45;
    let lv = lpos - wp; let ld = length(lv);
    let att = (1. / (1. + ld * ld * .07)) * ss(g.lamp.w, g.lamp.w * .15, ld);
    let ldir = lv / max(ld, .01);
    let lndl = .25 + .75 * sat(dot(N, ldir));
    c += alb * g.lamp.rgb * att * lndl + g.lamp.rgb * pow(sat(dot(N, normalize(V + ldir))), mix(12., 50., gloss)) * gloss * att * .45;
  }
  for (var k = 0; k < i32(g.gp.y); k++) {
    let l = g.li[k * 2]; let lv = l.xyz - wp; let d2 = dot(lv, lv); if (d2 > l.w * l.w) { continue; }
    let ld = sqrt(d2); let ldir = lv / max(ld, .01); let h = g.li[k * 2 + 1]; let e = h.rgb / (1. + d2 * h.w) * ss(l.w, l.w * .12, ld);
    c += e * (alb * (.28 + .72 * sat(dot(N, ldir))) + pow(sat(dot(N, normalize(V + ldir))), 32.) * gloss * .35);
  }
  return c;
}
// cardinal regions by distance and direction from the world centre
struct Rg { wN: f32, wS: f32, wE: f32, wW: f32, diag: f32, deep: f32, dist: f32 };
fn region(xz: vec2f) -> Rg {
  var r: Rg;
  r.dist = length(xz);
  let ring = ss(${ARCHIPELAGO_R - 60}., ${ARCHIPELAGO_R + 240}., r.dist); let d = xz / max(r.dist, 1.);
  r.deep = ss(${RING_R[1] - 50}., ${Math.round(RING_R[1] + (RING_R[2] - RING_R[1]) * 0.85)}., r.dist);
  r.wN = pow(max(0., -d.y), 2.2) * ring; r.wS = pow(max(0., d.y), 2.2) * ring;
  r.wE = pow(max(0., d.x), 2.2) * ring; r.wW = pow(max(0., -d.x), 2.2) * ring;
  r.diag = ss(.58, .88, clamp(min(abs(d.x), abs(d.y)) * 1.4142, 0., 1.)) * ring;
  return r;
}
// meadow colour, shared by the ground and the grass blades on it. Ac, Bh, Cc: detail noise at scales .1, .43, 1.9
fn meadowCol(r: Rg, ny: f32, lush: f32, myst: f32, Ac: f32, Bh: f32, Cc: f32) -> vec3f {
  let dry = ss(.52, .30, lush);
  var c = mix(vec3f(.24, .34, .11), vec3f(.10, .27, .08), lush) * (.75 + .45 * Bh) * (.85 + .3 * Cc);
  c = mix(c, vec3f(.30, .24, .12) * (.75 + .4 * Bh), ss(.74, .56, ny) * .65);
  // North (Iron Dominion): soot-grey slag steppes (dry) & dark ironpine moss (lush), rust tint deeper in Ring 2+
  c = mix(c, mix(vec3f(.14, .20, .14), mix(vec3f(.24, .22, .20), vec3f(.32, .20, .14), r.deep), dry) * (.72 + .46 * Bh), r.wN * .82);
  // South (Solaris Lattice): golden-ochre sunbleached desert dunes (dry) & pale ceramic-sage oases (lush)
  c = mix(c, mix(vec3f(.38, .42, .22), mix(vec3f(.72, .58, .34), vec3f(.78, .72, .56), r.deep), dry) * (.82 + .32 * Bh), r.wS * .88);
  // West (Obsidian Conclave): charred volcanic ash flats (dry) & deep obsidian-violet moss (lush)
  c = mix(c, mix(vec3f(.14, .10, .18), vec3f(.16, .14, .15), dry) * (.70 + .48 * Bh), r.wW * .88);
  // East (Verdant Communion): deep emerald heartwood canopy (lush) & warm golden-green savanna (dry)
  c = mix(c, mix(vec3f(.06, .28, .12), vec3f(.32, .38, .14), dry) * (.76 + .44 * Bh), r.wE * .72);
  // Diagonal War-Zone Margins: scorched cratered ochre-ash wasteland
  c = mix(c, vec3f(.24, .20, .15) * (.68 + .52 * Bh), r.diag * .65);
  // Mystic Crystal Grove ground tint (indigo-teal moss)
  return mix(c, mix(vec3f(.06, .19, .24), vec3f(.16, .09, .28), Ac) * (.7 + .5 * Bh), myst * .88);
}
// how thickly blades grow, 0..1: sparse in deserts, ash flats and war zones, none on beaches, cliffs and peaks
fn grassCover(r: Rg, y: f32, ny: f32, lush: f32) -> f32 {
  let dry = ss(.52, .30, lush);
  let m = ss(2.5, 4.2, y) * ss(21.5, 16., y) * ss(.60, .80, ny);
  return m * mix(1., .72, dry) * (1. - r.wS * dry * .85) * (1. - r.wW * mix(.35, .8, dry)) * (1. - r.wN * dry * .55) * (1. - r.diag * .7);
}
struct TP { h: f32, c: f32, n: vec3f };
// the detail texture drawn out along T, for wood and straw, on a surface facing n; P and Q are the ways across. al, cr: repeats a metre, along and
// across; dx, dy: how p changes from pixel to pixel. Returns height, mottling, and the slope towards P and Q
fn grain(p: vec3f, n: vec3f, T: vec3f, P: vec3f, Q: vec3f, al: f32, cr: f32, dx: vec3f, dy: vec3f) -> vec4f {
  var w = vec2f(dot(n, Q), dot(n, P)); w *= w; w /= w.x + w.y + .001; let t = dot(p, T) * al; let tx = dot(dx, T) * al; let ty = dot(dy, T) * al;
  let a = textureSampleGrad(tD, sR, vec2f(t, dot(p, P) * cr), vec2f(tx, dot(dx, P) * cr), vec2f(ty, dot(dy, P) * cr));
  let b = textureSampleGrad(tD, sR, vec2f(t + .37, dot(p, Q) * cr), vec2f(tx, dot(dx, Q) * cr), vec2f(ty, dot(dy, Q) * cr));
  return vec4f(a.b * w.x + b.b * w.y, a.a * w.x + b.a * w.y, (a.g * 2. - 1.) * w.x, (b.g * 2. - 1.) * w.y);
}
fn tri(p: vec3f, n: vec3f, s: f32) -> TP {
  var w = pow(abs(n), vec3f(4.)); w /= (w.x + w.y + w.z);
  let x = textureSample(tD, sR, p.zy * s); let y = textureSample(tD, sR, p.xz * s); let z = textureSample(tD, sR, p.xy * s);
  var o: TP;
  o.h = x.b * w.x + y.b * w.y + z.b * w.z;
  o.c = x.a * w.x + y.a * w.y + z.a * w.z;
  let a = x.rg * 2. - 1.; let b = y.rg * 2. - 1.; let c = z.rg * 2. - 1.;
  o.n = vec3f(0., a.y, a.x) * w.x + vec3f(b.x, 0., b.y) * w.y + vec3f(c.x, c.y, 0.) * w.z;
  return o;
}
@fragment fn fs(i: VO, @builtin(front_facing) ff: bool) -> @location(0) vec4f {
  trough(i.wp);
  let mat = i32(i.m.x + .5); let sd = i.m.y; let fl_ = select(-1., 1., ff);
  let on = normalize(i.on) * fl_; let n0 = normalize(i.n) * fl_;
  let dist = length(i.wp - g.cam.xyz);
  let ts = select(1., i.m.z, mat >= 2 && mat != 26 && mat != 27);
  let A = tri(i.op, on, .1 * ts); let B = tri(i.op, on, .43 * ts); let C = tri(i.op, on, 1.9 * ts); let F = tri(i.op, on, 6.7 * ts); let fk = ss(10., 1.5, dist) * f32(mat <= 1);
  let Wd = textureSample(tD, sR, vec2f(i.op.x * .06, (i.op.y + i.op.z) * .7));
  let big = textureSample(tD, sR, i.op.xz * .013 + i.op.y * .021).a;
  let big2 = textureSample(tD, sR, i.op.zx * .031 + i.op.y * .043 + .37).a;
  var sgro = 0.;
  let sk = textureSample(tD, sR, vec2f((i.op.x + i.op.z) * .33, i.op.y * .035));
  let sk2 = textureSample(tD, sR, vec2f((i.op.x - i.op.z) * 1.1, i.op.y * .11));
  let gm = textureSample(tM, sM, i.wp.xz / ${KS * CHK}.);
  let ca = caus(i.wp, dist);
  let hgt = A.h * .5 + B.h * .35 + C.h * .15; let ddx = dpdx(i.op); let ddy = dpdy(i.op);
  var gn = vec3f(0.); var bump = 1.7; var gloss = .1; var alb = vec3f(0.); var emi = vec3f(0.); var vao = 1.; var flu = 0.; var sand = 0.;
  let flt = ss(.72, .93, n0.y);
  if (mat <= 1) {
    // layered rock: grey / olive / brown beds, warm encrustation patches, algae on up-facing parts
    let st = i.op.y * .55 + A.h * 1.6 + big * 5. + big2 * 3.;
    let bed = hs(floor(st)); let sf = fract(st);
    alb = mix(vec3f(.11, .12, .13), vec3f(.33, .30, .25), sat(A.c * 1.5 - .25));
    alb = mix(alb, mix(vec3f(.26, .19, .10), vec3f(.20, .22, .14), bed), ss(.42, .66, big) * .7);
    alb *= mix(.72, 1.15, bed) * (1. - .45 * ss(.12, .0, sf) * (1. - abs(on.y)));
    let enc = ss(.46, .6, big2 * .6 + B.c * .5) * ss(.3, .6, hgt);
    alb = mix(alb, mix(vec3f(.34, .07, .10), vec3f(.40, .25, .07), ss(.45, .6, A.c)) * (.5 + .8 * B.h), enc * .75);
    alb = mix(alb, vec3f(.50, .50, .46) * (.5 + .7 * C.h), ss(.60, .70, B.c * .6 + C.c * .5) * .5);
    let alg = ss(-.1, .6, n0.y) * ss(.3, .52, B.c * .55 + big * .5);
    alb = mix(alb, vec3f(.035, .14, .07), alg * .8);
    alb *= (.22 + 1.3 * hgt) * mix(1., .62 + .76 * F.h, fk);
    sgro = -ss(.14, .0, sf) * (1. - abs(on.y)) * 1.2;
    if (mat == 0) {
      alb = mix(alb, vec3f(.13, .15, .14) * (.55 + .6 * B.h), flt * gm.a * .7);
      let mg = flt * sat(gm.r * 1.5 - .45 + (B.c - .5) * 1.6) * ss(.35, .6, A.h) * ss(-34., -40., i.wp.y);
      alb = mix(alb, vec3f(.20, .02, .12) * (.4 + .9 * B.h), mg * .8);
      flu = mg * .35;
      alb = mix(alb, alb * vec3f(.85, .8, 1.4) + vec3f(.015, .0, .05), gm.b * .8);
      // Macro-terrain biome shading: ocean seabed -> coastal beach -> meadows/forests -> highlands/alpine -> mystic grove
      let ih = gm.g * 96. - 52.;
      let y = i.wp.y;
      let wet = ss(1.6, .4, y);
      let isLand = ss(-5., .2, ih);
      // Coastal beach sand (waterline up to ~3.4 m, plus shallow seabed)
      let beachMask = isLand * ss(4.2, 2.0, y) * ss(.42, .68, n0.y);
      sand = beachMask * ss(2.2, .4, abs(y - ih));
      var sc = mix(vec3f(.84, .71, .50), vec3f(.47, .38, .26), wet) * (.82 + .3 * B.h) * (.9 + .2 * C.c);
      sc = mix(sc, vec3f(.105, .095, .075) * (.75 + .45 * B.h), ss(-.3, -4., y));
      alb = mix(alb, sc, sand);
      bump = mix(bump, .22, sand); gloss = mix(gloss, .55 * wet * ss(-1., .2, y), sand);

      // Radial Cardinal & Sub-Biome Palette Modulation (North=Iron/Soot, South=Solaris/Desert, West=Obsidian/Ash, East=Verdant/Spirit)
      let rg = region(i.wp.xz); let wN = rg.wN; let wS = rg.wS; let wE = rg.wE; let wW = rg.wW; let cDeep = rg.deep; let cDist = rg.dist;

      // Temperate meadows, forests & cardinal sub-biomes (plains/desert vs forest/grove modulated by moisture gm.a)
      let grassSlope = ss(.56, .76, n0.y);
      let grassMask = ss(2.1, 3.8, y) * ss(23., 16., y) * grassSlope;
      let lush = gm.a;
      let mystLand = gm.b * ss(1.2, 3.2, y);
      // between the blades lies darker, browner thatch; further out, where the blades thin, the ground takes over their colour
      var grass = meadowCol(rg, n0.y, lush, mystLand, A.c, B.h, C.c);
      let under_ = grassCover(rg, y, n0.y, lush) / (1. + pow(dist / (GHALF * 2.2 * sqrt(g.mis.z)), 2.));
      grass = mix(grass * (.80 + .40 * C.h), grass * vec3f(.60, .55, .46), under_);
      alb = mix(alb, grass, grassMask);
      bump = mix(bump, .3, grassMask);
      gloss = mix(gloss, .08, grassMask);
      // Subtle bioluminescent / brimstone / spirit ground veins
      let mVein = mystLand * grassSlope * ss(.64, .78, C.c * .6 + B.h * .5);
      emi += mix(vec3f(.08, .65, .85), vec3f(.55, .18, .92), A.c) * mVein * .38;
      let wEmber = wW * cDeep * grassMask * ss(.72, .86, C.c * .6 + B.h * .5);
      emi += vec3f(.85, .28, .08) * wEmber * .42;
      let eGlow = wE * cDeep * grassMask * ss(.74, .88, C.c * .5 + B.h * .6);
      emi += vec3f(.08, .62, .45) * eGlow * .28;
      // Ring 3 Capital atmospheric ground veins (green fission N, white-gold photonic S)
      let cCap = ss(${RING_R[2] - 100}., ${RING_R[2] + 1500}., cDist);
      let capV = grassMask * ss(.74, .88, C.c * .6 + B.h * .5) * cCap;
      emi += vec3f(.16, .82, .22) * wN * capV * .36 + vec3f(.95, .86, .52) * wS * capV * .32;

      // Rocky highlands & alpine snow-dusted peaks (tinted by cardinal biome: basalt West, sandstone South, iron crags North)
      let cliffMask = ss(1.5, 5., y) * ss(.64, .42, n0.y);
      var highRock = mix(vec3f(.26, .27, .29), vec3f(.44, .42, .38), A.c) * (.65 + .6 * B.h) * (.85 + .3 * C.h);
      highRock = mix(highRock, vec3f(.16, .15, .16) * (.65 + .6 * B.h), wN * .65);
      highRock = mix(highRock, vec3f(.62, .50, .34) * (.75 + .4 * B.h), wS * .72);
      highRock = mix(highRock, vec3f(.10, .09, .12) * (.65 + .6 * B.h), wW * .80);
      alb = mix(alb, mix(highRock, vec3f(.12, .13, .18), mystLand * .7), max(cliffMask, ss(16., 23., y) * .75));
      let snowStart = mix(23.5, 19.5, wN) + wS * 5.5;
      let snowMask = ss(snowStart, snowStart + 6., y) * ss(.52, .76, n0.y) * (1. - wW * .7);
      alb = mix(alb, vec3f(.86, .91, .96) * (.88 + .18 * B.h), snowMask);
      bump = mix(bump, .28, snowMask);
      gloss = mix(gloss, .32, snowMask);
      // beds of lakes and streams: gravel and pebbles, silt where it is deep, and a damp margin (gm.r on land: how near fresh water is)
      let near = gm.r * ss(0., .3, y) * ss(.0, .3, ih);
      let peb = mix(vec3f(.17, .155, .13), vec3f(.52, .48, .41), ss(.35, .68, C.c * .5 + F.h * .55)) * (.55 + .75 * C.h);
      alb = mix(alb, alb * vec3f(.50, .46, .42), ss(.04, .42, near) * (1. - snowMask));
      let bed = ss(.36, .54, near + (B.h - .5) * .16);
      alb = mix(alb, mix(peb, vec3f(.10, .10, .07), ss(.75, 1., near) * .45), bed);
      bump = mix(bump, .9, bed); gloss = mix(gloss, .35, ss(.1, .42, near) * .8);
    }
  } else if (mat == 2) {
    // whale fluke: smooth pale stone with dark streaks running along its length
    alb = mix(vec3f(.42, .47, .48), vec3f(.10, .13, .15), ss(.40, .62, sk.a * .6 + sk2.b * .5)) * (.75 + .3 * B.h);
    alb = mix(alb, vec3f(.60, .64, .62), ss(.62, .75, sk2.a) * .5);
    gloss = .9; bump = .3;
  } else if (mat == 3) {
    alb = mix(vec3f(.13, .085, .05), vec3f(.36, .25, .14), Wd.b) * (.6 + .5 * B.h);
    let up_ = i.ao < .5; // ribs and masts; the rest is planking
    let pk = fract(atan2(i.op.z, 2. - i.op.y) * 7.);
    alb *= select(.35 + .65 * ss(0., .12, min(pk, 1. - pk)), 1., up_ || abs(on.y) > .9);
    alb = mix(alb, vec3f(.08, .22, .16), ss(.5, .7, A.c) * .6);
    let wT = select(vec3f(1., 0., 0.), vec3f(0., 1., 0.), up_); let wg = grain(i.op, on, wT, wT.yxz, vec3f(0., 0., 1.), .10, .7, ddx, ddy); alb *= .6 + .8 * ss(.3, .65, wg.x);
    gn = (wT.yxz * wg.z + vec3f(0., 0., wg.w)) * .7; gloss = .2; bump = .15;
    let dry = ss(.6, 2.4, i.wp.y); alb = mix(alb, (vec3f(dot(alb, vec3f(.33))) * 1.9 + .03) * vec3f(1.08, 1.02, .94), dry * .75); // silvered by the sun above the tide, weedy below
    alb = mix(alb, vec3f(.06, .13, .05) * (.5 + .9 * C.h), ss(.8, -.6, i.wp.y) * ss(.35, .6, B.c * .6 + C.c * .4) * .8);
  } else if (mat == 7) {
    // island rock, four kinds (floor(seed * 4)): speckled grey granite, black basalt, pale pitted limestone, banded red
    // sandstone; dark and glossy where the swell wets it, green with weed under the water
    let kind = i32(sd * 4.); let y = i.wp.y;
    if (kind == 0) { alb = mix(vec3f(.36, .35, .33), vec3f(.62, .60, .56), B.c) * (.75 + .4 * C.h) * (1. - .65 * ss(.6, .7, F.c)); }
    else if (kind == 1) { alb = vec3f(.075, .075, .085) * (.7 + .8 * B.h) * (.85 + .3 * C.c); }
    else if (kind == 2) { alb = vec3f(.74, .70, .60) * (.7 + .4 * B.h) * (1. - .55 * ss(.3, .12, C.h)); }
    else { alb = mix(vec3f(.52, .28, .17), vec3f(.72, .50, .34), ss(.3, .7, fract(i.op.y * 2.3 + B.h * .7 + A.c))) * (.8 + .3 * A.h); }
    let wet = ss(1.3, .2, y);
    alb *= mix(1., .5, wet); gloss = mix(.08, .55, wet * ss(-1., .3, y)); bump = 1.3;
    alb = mix(alb, vec3f(.05, .15, .07) * (.6 + .6 * B.h), ss(.0, -1.2, y) * .7);
  } else if (mat == 12) {
    // pine / conifer bark (needles are fsFol) with ecological ring variants (sd band 0..1/3 = R1, 1/3..2/3 = R2, 2/3..1 = R3) x cardinal direction
    let tRing = i32(clamp(sd * 3., 0., 2.99));
    let cDirT = i.wp.xz / max(length(i.wp.xz), 1.);
    let wNT = max(0., -cDirT.y); let wST = max(0., cDirT.y); let wET = max(0., cDirT.x); let wWT = max(0., -cDirT.x);
    if (i.ao < -.78) {
      var dw = mix(vec3f(.34, .32, .29), vec3f(.17, .16, .15), B.c);
      if (tRing >= 1) { dw = mix(dw, vec3f(.10, .09, .11), wWT * .65 + wNT * .4); }
      alb = dw * (.68 + .52 * B.h);
      bump = 1.25; gloss = .04;
    } else if (i.ao < 0.) {
      var bk = mix(vec3f(.20, .13, .08), vec3f(.10, .07, .05), B.c);
      if (tRing == 1) { bk = mix(bk, mix(vec3f(.14, .15, .17), vec3f(.34, .28, .20), wST), .65); }
      else if (tRing >= 2) { bk = mix(bk, mix(vec3f(.08, .08, .10), vec3f(.48, .44, .36), wST + wET * .7), .75); }
      alb = bk * (.65 + .55 * B.h);
      bump = 1.1; gloss = .04;
    }
  } else if (mat == 13) {
    // mana crystal cluster: faceted glowing cyan/violet prism
    let hue = fract(sd * 3.7);
    let colA = mix(vec3f(.12, .78, 1.0), vec3f(.62, .25, 1.0), hue);
    let colB = mix(vec3f(.55, .96, 1.0), vec3f(.95, .45, 1.0), hue);
    let tipG = ss(.15, .95, i.ao);
    let pulse = .82 + .18 * sin(g.cam.w * 2.1 + sd * 25.);
    alb = mix(colA * .45, colB, tipG);
    emi = mix(colA, colB, tipG) * (.35 + 1.45 * tipG) * pulse;
    gloss = .95; bump = .06;
  } else if (mat == 14) {
    // oak bark with ecological ring variants (sd band 0..1/3 = R1, 1/3..2/3 = R2, 2/3..1 = R3) x cardinal; leaves are fsFol
    let tRing = i32(clamp(sd * 3., 0., 2.99));
    let cDirT = i.wp.xz / max(length(i.wp.xz), 1.);
    let wST = max(0., cDirT.y); let wET = max(0., cDirT.x);
    var bk = mix(vec3f(.16, .13, .10), vec3f(.28, .22, .16), B.c);
    if (tRing == 1) { bk = mix(bk, mix(vec3f(.14, .12, .16), vec3f(.46, .44, .40), wET + wST * .6), .65); }
    else if (tRing >= 2) { bk = mix(bk, mix(vec3f(.10, .08, .14), vec3f(.62, .60, .54), wET + wST), .78); }
    alb = bk * (.6 + .55 * B.h);
    bump = 1.25; gloss = .04;
  } else if (mat >= 15 && mat <= 17 && i.ao < -.508 && i.ao > -.775 && !(mat == 16 && i.ao > -.602 && i.ao < -.594)) { // carpentry: the part and the way its grain runs (partCode in carpentry.js). In heartwood (17) it is alive
    let k = i32(-i.ao * 127. + .5) - 65; let part = k / 4; let way = k % 4;
    var T = vec3f(1., 0., 0.); var P = vec3f(0., 1., 0.); var Q = vec3f(0., 0., 1.);
    if (way == 1) { T = P; P = vec3f(1., 0., 0.); } else if (way == 2) { T = Q; Q = vec3f(1., 0., 0.); }
    else if (way == 3) { T = select(vec3f(0., -.438, .899), vec3f(0., -.707, .707), part == 0); P = vec3f(1., 0., 0.); Q = cross(T, P); }
    let near = ss(16., 5., dist); gloss = .07; bump = .1;
    if (part == 0) { // bark
      let t = grain(i.op, on, T, P, Q, .22, 1.1, ddx, ddy); let rid = ss(.34, .62, t.x);
      alb = mix(vec3f(.085, .06, .042), vec3f(.33, .25, .175), rid) * (.75 + .5 * B.h);
      alb = mix(alb, vec3f(.27, .30, .20) * (.6 + .6 * C.h), ss(.56, .68, A.c * .6 + t.y * .4) * .45); // lichen
      gn = (P * t.z + Q * t.w) * 1.15; gloss = .04; bump = .25;
    } else if (part == 3) { // end grain, checked as it dries
      alb = mix(vec3f(.40, .28, .16), vec3f(.66, .50, .32), ss(.3, .6, C.h)) * (.8 + .3 * B.h) * (1. - .5 * ss(.62, .72, C.c) * near);
    } else if (part == 4) { // rope: turns side by side, each twisted
      let u = dot(i.op, T) / .034; let f = fract(u) - .5; let tw = .5 + .5 * sin((dot(i.op, P) + dot(i.op, Q)) * 150. + u * 2.);
      alb = vec3f(.56, .45, .28) * (.72 + .5 * B.h) * mix(.8, (1.15 - 2.6 * f * f) * (.78 + .3 * tw), near); gn = T * f * 1.8 * near; gloss = .03; bump = .05;
    } else if (part == 5) { // thatch: straw by the thousand
      let t = grain(i.op, on, T, P, Q, .30, 3.6, ddx, ddy); let s2 = grain(i.op, on, T, P, Q, .9, 11., ddx, ddy); let st = ss(.3, .65, t.x * .6 + s2.x * .4);
      alb = mix(vec3f(.085, .06, .028), vec3f(.44, .335, .155), st) * (.7 + .5 * A.h); alb = mix(alb, vec3f(.24, .215, .17) * (.35 + .9 * st), ss(.45, .65, big2) * .5); // greys with age
      gn = (P * (t.z + .6 * s2.z) + Q * (t.w + .6 * s2.w)) * 1.3; gloss = .03; flu = .08;
    } else if (part == 6) { // clay and straw
      alb = mix(vec3f(.24, .19, .13), vec3f(.36, .30, .21), B.h) * (.75 + .4 * C.h); gloss = .02; bump = .4;
    } else if (part == 8) { // the weave of a flying carpet: a gold star in a field of deep red, within borders of blue and cream
      let lp = i.op - sd * 37.; let p = abs(lp.xz); let e = min(.72 - p.x, 1.18 - p.y); let red = vec3f(.36, .035, .045); let blue = vec3f(.03, .07, .20); let gold = vec3f(.70, .43, .10); let cream = vec3f(.66, .56, .38);
      let r = length(lp.xz * vec2f(1., .72)); let an = atan2(lp.z * .72, lp.x); let star = r * (1. + .22 * abs(sin(an * 4.))); let v = abs(fract(lp.xz * vec2f(6.2, 6.2) + vec2f(.5)) - .5); let dia = v.x + v.y;
      alb = mix(red, blue, ss(.13, .12, abs(dia - .5) * .5 + .06) * ss(.40, .46, star) * .7); alb = mix(alb, gold, ss(.10, .07, dia) * ss(.42, .46, star));
      alb = mix(alb, gold, ss(.40, .385, star)); alb = mix(alb, blue, ss(.36, .345, star)); alb = mix(alb, cream, ss(.23, .215, star)); alb = mix(alb, red, ss(.17, .155, star)); alb = mix(alb, gold, ss(.07, .055, star));
      let run = select(lp.x, lp.z, .72 - p.x < 1.18 - p.y); let tooth = abs(fract(run * 7.) - .5) * .09;
      if (e < .20) { alb = select(blue, gold, abs(e - .105) < tooth + .004); if (e > .18 || e < .035) { alb = cream; } if (e < .016) { alb = red; } }
      let q = lp.xz * 300.; alb *= (.80 + .3 * B.h) * (1. + .13 * sin(q.x) * sin(q.y) * ss(5., 2., dist)); emi = gold * ss(.35, .5, alb.r) * ss(.2, .1, alb.b) * .16 * (.7 + .3 * sin(g.cam.w * 1.7 + r * 9.)); gloss = .06; bump = .1; flu = .1;
    } else if (part == 7) { // cloth, in four dyes
      let dye = array<vec3f, 4>(vec3f(.74, .68, .55), vec3f(.46, .13, .09), vec3f(.14, .20, .34), vec3f(.62, .42, .14)); let q = i.op.xz * 260.;
      alb = dye[way] * (.82 + .25 * B.h) * (1. + .10 * sin(q.x) * sin(q.y) * ss(5., 2., dist)); if (way == 1) { alb = mix(alb, dye[3] * .9, ss(.86, .90, abs(sin(i.op.z * 9.)))); }
      gloss = .02; bump = .12;
    } else { // sawn boards, and peeled poles, which are darker and smoother
      let t = grain(i.op, on, T, P, Q, .11, .62, ddx, ddy); let fine = grain(i.op, on, T, P, Q, .5, 5., ddx, ddy); let w = ss(.3, .66, t.x * .7 + fine.x * .3);
      alb = mix(vec3f(.33, .215, .12), vec3f(.60, .435, .26), w) * (.8 + .35 * A.h) * select(1., .82, part == 1);
      alb = mix(alb, vec3f(dot(alb, vec3f(.3, .6, .1))) * vec3f(1.12, 1.06, .96), .35 * ss(.4, .6, B.c)); // where the weather has greyed it
      gn = (P * (t.z + .5 * fine.z) + Q * (t.w + .5 * fine.w)) * .38; gloss = .10; bump = .05;
    }
    if (mat == 17 && sd > .78) { // living wood: green under the bark, sap moving in it
      let deep = ss(.14, .05, alb.g); alb = mix(alb, vec3f(.13, .25, .13) * (.45 + 1.5 * alb.g), .55); emi = vec3f(.06, .48, .22) * deep * ss(.50, .66, B.c) * (.5 + .25 * sin(g.cam.w * 2.2 + i.op.y * 2.));
    }
  } else if (mat == 15) {
    // crafted timber planks (ao < -.78 = green IN port, -.5..-.2 = cream sail cloth, ao > .78 = amber OUT port, ao > .45 = iron)
    if (i.ao < -.78) {
      alb = vec3f(.25, .98, .55); emi = vec3f(.16, 1.35, .52); gloss = .8; bump = .1;
    } else if (i.ao < -.2 && i.ao > -.245) {
      alb = vec3f(.44, .31, .19) * (.75 + .4 * B.h); gloss = .12; bump = .2; // the spars of a sail that swings
    } else if (i.ao < -.2 && i.ao > -.5) {
      alb = vec3f(.92, .88, .76) * (.88 + .18 * B.h); gloss = .08; bump = .12; // cream canvas sail
    } else if (i.ao > .78) {
      alb = vec3f(1.0, .62, .18); emi = vec3f(1.6, .75, .15); gloss = .8; bump = .1;
    } else if (i.ao > .45) {
      alb = vec3f(.16, .18, .20) * (.75 + .4 * B.h);
      gloss = .75; bump = .10;
    } else if (i.ao > .28) {
      // Woven golden-tan dried palm-frond thatch
      let reed = fract((i.op.x * 5.2 + i.op.z * 1.4 + B.c * .35));
      let strand = ss(.0, .18, min(reed, 1. - reed));
      alb = mix(vec3f(.58, .48, .25), vec3f(.36, .28, .13), B.c) * (.76 + .38 * C.h) * (.84 + .16 * strand);
      gloss = .04; bump = .35;
    } else {
      let plank = fract((i.op.y + i.op.z * .5) * 3.2);
      let groove = ss(.0, .06, min(plank, 1. - plank));
      var wcol = mix(vec3f(.34, .21, .11), vec3f(.52, .35, .18), Wd.b) * (.72 + .42 * B.h);
      wcol *= mix(.85, 1.0, groove);
      if (i.ao > .15) { wcol *= .74; } // darker trim beams
      if (i.ao < -.05) { wcol = mix(vec3f(dot(wcol, vec3f(.3, .6, .1))) * vec3f(1.5, 1.42, 1.28), wcol, .22 + .3 * C.h); } // bleached by the sea
      alb = wcol;
      gloss = .16; bump = select(.18, .12, i.ao < -.05);
    }
  } else if (mat == 16) {
    // dressed cut stone foundation masonry
    let row = floor(i.op.y * 2.2);
    let u0 = (i.op.x + i.op.z) * 1.1 + (row % 2.) * .5; let u = fract(u0);
    let v = fract(i.op.y * 2.2);
    let mort = ss(.0, .055, min(u, 1. - u)) * ss(.0, .07, min(v, 1. - v));
    alb = mix(vec3f(.24, .25, .26), vec3f(.46, .45, .42), B.c) * (.72 + .45 * C.h) * (.65 + .35 * mort);
    if (i.ao > .2) { alb *= 1.12; }
    gloss = .12; bump = .14; alb *= .80 + .42 * hs(row * 17.3 + floor(u0) * 5.7);
    if (i.ao < -.04 && i.ao > -.45) { // a block cut to shape (masonry.js), each its own shade
      let t = hs(round(i.ao * 127.) * 3.7);
      alb = mix(vec3f(.255, .25, .24), vec3f(.46, .435, .385), B.c * .55 + t * .45) * (.74 + .42 * C.h) * (.84 + .32 * t); alb *= 1. - .35 * ss(.60, .72, F.c * .5 + C.c * .5); // pits
      alb = mix(alb, vec3f(.20, .24, .12) * (.6 + .7 * C.h), ss(.56, .70, A.c * .55 + B.h * .45) * (.35 + .4 * sat(on.y))); gloss = .08; bump = .22;
    } else if (i.ao < -.45 && i.ao > -.48) { alb = vec3f(.30, .285, .25) * (.6 + .6 * C.h); gloss = .02; bump = .3; } // mortar
    else if (i.ao < -.48 && i.ao > -.5) { alb = mix(vec3f(.105, .115, .13), vec3f(.20, .205, .215), hs(floor((i.op.x - sd * 37.) * 2.94) + floor(i.op.y * 3.9) * 7.)) * (.72 + .5 * C.h); gloss = .22; bump = .12; } // slate
    if (abs(i.ao - .95) < .02) { alb = vec3f(.055, .055, .06) * (.7 + .6 * B.h); gloss = .5; bump = .25; } // a cauldron's iron
    if (i.ao < -.5) { // logs (-.6) and coals (-.8); m.w = -1 once the fire is out: black and grey ash
      let lit = select(0., 1., i.m.w > -.5); let coal = select(0., 1., i.ao < -.7);
      let crack = ss(.50, .72, F.c * .55 + F.h * .3 + C.c * .25); // char splits into blocks, red in the cracks
      alb = mix(mix(vec3f(.20, .12, .07), vec3f(.36, .23, .13), B.h), mix(vec3f(.025), vec3f(.16, .155, .15), ss(.45, .8, C.h)), max(coal, .82 + .18 * (1. - lit)));
      let br = .72 + .28 * sin(g.cam.w * 1.7 + i.wp.x * 9. + i.wp.z * 7.) + .12 * sin(g.cam.w * 5.3 + i.wp.z * 11.);
      emi = vec3f(2.6, .50, .05) * lit * br * mix(crack * .5, .07 + 1.5 * crack, coal);
      gloss = .05; bump = 1.1;
    }
  } else if (mat == 17) {
    // obsidian runestone / mana structures (sd <= .78) & living heartwood spirit timber (sd > .78)
    if (i.ao < -.79 && i.ao > -.9) { // blight in the living city: a leaf gone grey, and the sap that did it
      if (i.ao < -.845) { alb = mix(vec3f(.15, .12, .11), vec3f(.30, .23, .20), B.h * .6 + C.c * .4) * (.7 + .45 * C.h); flu = .15; gloss = .1; bump = .2; }
      else { let p2 = .55 + .45 * sin(g.cam.w * 1.9 + i.wp.x * 1.7 + i.wp.y * 1.3 - i.wp.z); alb = vec3f(.34, .08, .30); emi = vec3f(1.15, .10, .85) * p2; gloss = .75; bump = .06; }
    } else if (i.ao < -.975) { // a mass of leaves, too many to draw: light on some and dark between
      let q = abs(fract(vec2f(i.wp.x + i.wp.z * .6, i.wp.y + i.wp.z * .8) * 2.6 + vec2f(A.c, B.c) * 1.6) - .5); let lf = ss(.52, .16, q.x + q.y * .8) * (.55 + .6 * C.h);
      alb = mix(vec3f(.018, .045, .016), mix(vec3f(.07, .19, .05), vec3f(.20, .34, .09), B.h), lf) * (.8 + .5 * A.c); flu = .3 * lf; gloss = .12; bump = .9;
    } else if (i.ao < -.9) { // a leaf
      alb = mix(vec3f(.05, .17, .05), vec3f(.20, .36, .09), B.h * .6 + C.c * .4) * (.75 + .4 * C.h); flu = .4; gloss = .18; bump = .12;
    } else if (i.ao < -.25) { // letters and inlay that shine from within
      let p2 = .62 + .38 * sin(g.cam.w * 1.6 + i.wp.x * 1.3 + i.wp.y * 2.1 + i.wp.z); let gr = sd > .78;
      alb = select(vec3f(.42, .24, .62), vec3f(.25, .62, .36), gr); emi = select(vec3f(.85, .30, 1.7), vec3f(.22, 1.25, .55), gr) * p2; gloss = .6; bump = .03;
    } else if (i.ao < -.17) { // dry stone, that has never seen the sun
      alb = mix(vec3f(.175, .165, .19), vec3f(.36, .335, .35), B.h * .6 + C.c * .4) * (.68 + .45 * C.h) * (.8 + .35 * A.c); gloss = .08; bump = .5;
    } else if (i.ao < -.04) { // old rough stone, mossed over
      alb = mix(vec3f(.20, .205, .20), vec3f(.40, .395, .37), B.h * .6 + C.c * .4) * (.7 + .45 * C.h); alb = mix(alb, vec3f(.11, .20, .06) * (.6 + .8 * C.h), ss(.46, .66, A.c * .5 + B.c * .5 + select(.22, .06, sd > .78) * on.y)); gloss = .05; bump = .55;
    } else if (i.ao > .35 && i.ao < .5 && i.m.w > -1.5) { // bronze, green in its hollows
      alb = mix(vec3f(.46, .29, .12), vec3f(.16, .33, .27), ss(.55, .72, B.c * .6 + C.c * .4) * .7) * (.75 + .4 * C.h); gloss = .6; bump = .06;
    } else if (i.ao > .5 && i.ao < .65) { // the veil of a gate: it turns, and draws the eye in
      let lp = (i.op - sd * 37.) - vec3f(0., 2.5, 0.); let r = length(lp.xy); let an = atan2(lp.y, lp.x); let t = g.cam.w;
      let w = .5 + .5 * sin(an * 3. + r * 7. - t * 1.6 + 3. * A.c); let q = .5 + .5 * sin(an * -5. + r * 11. - t * 2.3 + 4. * B.c);
      alb = vec3f(.05, .03, .10); emi = mix(vec3f(.10, .03, .30), vec3f(.45, .75, 1.7), w * w * q) * (.5 + 1.1 * ss(.2, 1.5, r)) + vec3f(1.1, 1.5, 2.2) * pow(w * q, 8.) * .6; gloss = .9; bump = .02;
    } else if (i.ao > .65 && i.ao < .78) { // a brew in glass, clear at the neck
      alb = vec3f(.30, .12, .38); emi = mix(vec3f(.55, .10, .75), vec3f(.15, .85, .55), ss(.3, .7, B.c + .15 * sin(g.cam.w * 1.1 + i.op.y * 9.))) * .55; gloss = .95; bump = .02;
    } else if (i.ao < .5) {
      if (sd > .78) {
        let vein = ss(.58, .78, B.c) * (.75 + .25 * sin(g.cam.w * 2.2 + i.op.y * 2.));
        alb = mix(vec3f(.12, .26, .16), vec3f(.24, .46, .28), B.h);
        if (i.ao > .15) { alb *= .78; }
        emi = vec3f(.05, .36, .18) * vein;
        gloss = .32; bump = .35;
      } else {
        let mob = i.m.w < -1.5; let rune = select(ss(.022, .0, abs(B.c - .5 + (C.h - .5) * .12)) * ss(.48, .62, A.h), ss(.66, .84, B.c), mob) * (.7 + .3 * sin(g.cam.w * 2.5 + i.op.x * 1.8)); // a few fine cracks let the light out
        alb = vec3f(.13, .10, .16) * (.72 + .42 * B.h);
        emi = vec3f(.24, .08, .42) * rune;
        gloss = .75; bump = select(.12, .25, mob);
      }
    } else {
      let pulse = .88 + .12 * sin(g.cam.w * 4.5 + sd * 12.);
      alb = vec3f(.75, .96, 1.0);
      emi = vec3f(1.4, 2.2, 2.6) * pulse;
      gloss = .95; bump = .05;
    }
  } else if (mat == 18) {
    // industrial steel (sd <= .78) & Solaris photonic alloy (sd > .78)
    if (i.ao > .945 && i.ao < .965) { // a screen: lines of writing that scroll
      let q = i.op - sd * 37.; let y = q.y * 26. + floor(g.cam.w * .6); let ln = floor(y); let u = q.x + q.z; let on_ = step(.22, fract(y)) * step(fract(y), .68) * step(hs(ln * 1.7), .86) * step(.25, hs(floor(u * 42.) + ln * 13.)) * step(abs(u), .9);
      alb = vec3f(.02, .05, .06); emi = vec3f(.03, .13, .17) + vec3f(.30, 1.25, 1.5) * on_ * ss(14., 5., dist) + vec3f(.12, .45, .55) * ss(5., 14., dist); gloss = .9; bump = .01;
    } else if (i.ao > .92) {
      let pls = .85 + .15 * sin(g.cam.w * 4. + sd * 12.);
      alb = vec3f(.55, .95, 1.0); emi = vec3f(.65, 1.85, 2.4) * pls; gloss = .95; bump = .05;
    } else if (i.ao > .75) {
      let flk = .85 + .15 * sin(g.cam.w * 11. + sd * 15.);
      alb = vec3f(1.0, .55, .15); emi = vec3f(2.6, 1.05, .20) * flk; gloss = .4; bump = .15;
    } else if (i.ao > .35) {
      alb = vec3f(.72, .38, .12) * (.78 + .35 * B.h); gloss = .55; bump = .07;
    } else if (i.ao < -.78) {
      alb = vec3f(.25, .98, .55); emi = vec3f(.16, 1.35, .52); gloss = .8; bump = .1; // glowing emerald IN port
    } else if (i.ao < -.36 && i.ao > -.40) { // solar cells, blue-black under glass, with silver lines
      let q = (i.op - sd * 37.); let f = abs(fract(vec2f(q.x, q.z) * 9.) - .5); let ln = max(ss(.47, .495, f.x), ss(.47, .495, f.y)) * ss(20., 6., dist);
      alb = mix(mix(vec3f(.012, .025, .085), vec3f(.03, .055, .16), hs(floor(q.x * 9.) + floor(q.z * 9.) * 5.)), vec3f(.45, .5, .55), ln * .7); gloss = .98; bump = .01;
    } else if (i.ao < -.2 && i.ao > -.36) { // rubber, soot and cable
      alb = vec3f(.045, .046, .05) * (.7 + .6 * B.h); gloss = .22; bump = .12;
    } else if (i.ao < -.04 && i.ao > -.2) { // poured concrete, streaked by rain
      alb = mix(vec3f(.33, .325, .31), vec3f(.48, .47, .44), B.c) * (.75 + .35 * C.h); alb *= 1. - .3 * ss(.5, .7, A.c * .5 + fract(hs(floor((i.op.x + i.op.z) * 6.))) * .4) * (1. - abs(on.y)); gloss = .05; bump = .22;
    } else if (i.ao < -.4) {
      alb = vec3f(.86, .89, .92) * (.85 + .2 * B.h); gloss = .5; bump = .15; // white turbine blades
    } else if (sd > .78) { // Solaris alloy: pale, smooth, a faint pearl to it
      alb = mix(vec3f(.74, .80, .84), vec3f(.44, .52, .58), sat(i.ao * 2.6)) * (.88 + .16 * B.h); alb *= 1. + .06 * sin(vec3f(0., 2., 4.) + dot(normalize(g.cam.xyz - i.wp), n0) * 5.);
      gloss = .8; bump = .025;
    } else if (i.ao > .28) { // machined steel, brushed
      alb = vec3f(.30, .32, .345) * (.78 + .3 * C.h); alb = mix(alb, vec3f(.26, .14, .075) * (.6 + .7 * C.h), ss(.60, .74, B.c * .6 + C.c * .4) * .5); gloss = .6; bump = .05;
    } else {
      alb = vec3f(.25, .28, .31) * (.82 + .25 * B.h); gloss = .65; bump = .035;
      if (i.m.w > -1.5) { // plates, riveted along their seams, with rust creeping from them (not on creatures)
        let lp = (i.op - sd * 37.) + vec3f(.375); let uv = select(select(lp.xy, lp.zy, abs(on.x) > .7), lp.xz, abs(on.y) > .7); let near = ss(22., 7., dist);
        let f = fract(uv / .75) * .75; let e = min(f, .75 - f); let d = min(e.x, e.y); let al = select(f.x, f.y, e.x < e.y);
        let rv = length(vec2f(d - .045, abs(fract(al / .125) - .5) * .125)); let nut = ss(.016, .012, rv);
        alb *= (1. - .6 * ss(.007, .003, d) * near) * (1. + .45 * nut * near) * (1. - .4 * ss(.024, .017, rv) * (1. - nut) * near);
        alb = mix(alb, vec3f(.30, .145, .07) * (.6 + .7 * C.h), ss(.50, .66, B.c * .55 + C.c * .25 + .22 * ss(.12, .0, d)) * .5); gloss *= 1. - .5 * ss(.5, .66, B.c);
      }
    }
  } else if (mat == 19) {
    // conveyor belt: steel rails (ao < .5) + animated scrolling chevron belt (ao >= .5)
    if (i.ao < .5) {
      alb = vec3f(.24, .28, .32) * (.8 + .3 * B.h); gloss = .6; bump = .35;
    } else {
      let lp = i.op - sd * 37.;
      let scroll = fract(-lp.z * 1.4 - g.cam.w * 1.3 + abs(lp.x) * 1.6);
      let chev = ss(.08, .16, scroll) * ss(.30, .22, scroll) * ss(.42, .30, abs(lp.x));
      alb = mix(vec3f(.07, .08, .09), vec3f(.15, .72, .88), chev);
      emi = vec3f(.12, .75, .95) * chev * .85;
      gloss = .25; bump = .25;
    }
  } else if (mat == 20) {
    // electrical power cable: warm copper-gold energy pulse when live (i.m.z > .5), matte charcoal when unpowered
    if (i.m.z > .5) {
      let pulse = .45 + .55 * pow(.5 + .5 * sin((i.wp.x + i.wp.z + i.wp.y) * 1.4 - g.cam.w * 5.2), 3.);
      alb = vec3f(.38, .24, .10);
      emi = vec3f(1.35, .82, .16) * (.35 + .85 * pulse);
      gloss = .75; bump = .1;
    } else {
      alb = vec3f(.14, .15, .17);
      gloss = .2; bump = .2;
    }
  } else if (mat == 27) { // fruit trees: above 0 the fruit (see fruitMeshes.js), below it wood
    let k = fruitOf(sd);
    if (i.ao > .85) { alb = vec3f(.16, .15, .05); gloss = .06; bump = .3; }
    else if (i.ao > .66) { alb = mix(FSKIN[k * 2u] * .6, vec3f(.22, .26, .07), .6) * (.7 + .5 * C.h); gloss = .08; bump = .4; }
    else if (i.ao > 0.) {
      let blush = ss(.35, .75, .5 + .5 * sin(i.op.x * 5. + i.op.z * 7.) * .6 + .5 * (i.ao - .3) + .25 * (B.h - .5));
      alb = mix(FSKIN[k * 2u], FSKIN[k * 2u + 1u], blush) * (.85 + .25 * C.h); gloss = .42; bump = .1; flu = .25;
    } else if (i.ao < -.93) { alb = vec3f(.16, .27, .06); gloss = .15; bump = .2; }
    else { alb = FBARK[k] * (.55 + .6 * B.h) * (.8 + .4 * C.h); gloss = .05; bump = 1.1; }
  } else if (mat == 26) { // flowers: ao says the part (see flowers.js)
    let k = min(u32(sd * BLOOMS), u32(BLOOMS) - 1u); let f = fract(sd * BLOOMS); let night = 1. - ss(.05, .5, g.skyH.w); gloss = .12; bump = .12;
    if (i.ao < -.85) { alb = mix(vec3f(.13, .095, .065), vec3f(.26, .20, .14), B.h) * (.7 + .5 * C.h); gloss = .05; bump = .9; }
    else if (i.ao < -.1) { alb = mix(vec3f(.10, .27, .05), vec3f(.20, .33, .16), ss(.3, .7, -i.ao)) * (.65 + .5 * -i.ao + .25 * C.h); flu = .35; }
    else {
      let tint = BTINT[k * 3u + min(u32(f * 3.), 2u)] * (.86 + .28 * fract(f * 23.)); let u = sat(i.ao / .8); let e = BEYE[k];
      alb = mix(mix(BTHROAT[k], tint, ss(.10, .48, u)), tint * 1.08, ss(.7, 1., u)) * (.86 + .20 * C.h); flu = .55;
      if (i.ao > .85) { alb = e.rgb; flu = .3; }
      emi = alb * e.w * (.10 + 1.25 * night) * (.85 + .15 * sin(g.cam.w * 1.3 + i.wp.x * 2. + i.wp.z));
    }
  } else if (mat == 21) { // gloom moth: soot and dried blood, a skull on its back, false eyes on its wings (parts: see meshMob); m.z = its scale
    let lp = (i.op - sd * 37.) / i.m.z; let ax = abs(lp.x); let night = 1. - ss(.05, .5, g.skyH.w); let pul = .75 + .25 * sin(g.cam.w * 2.3);
    gloss = .05; bump = .5;
    if (i.ao > .7) { alb = vec3f(.25, .01, .01); emi = vec3f(3.4, .28, .05) * (.35 + .65 * night); gloss = .9; bump = .05; }
    else if (i.ao > .25) {
      let hind = i.ao > .35; let root = vec2f(ax - .05, lp.z - select(.30, -.10, hind));
      let wave = sin(ax * 11. - lp.z * select(4., -6., hind) + B.c * 5.); let vein = ss(.90, .99, abs(sin(atan2(root.y, root.x) * 8.))) * ss(.15, .5, length(root));
      alb = mix(vec3f(.018, .014, .018), vec3f(.115, .080, .070), ss(-.5, .9, wave) * (.4 + .7 * B.h));
      alb = mix(alb, vec3f(.23, .19, .16) * (.6 + .6 * C.h), ss(.86, .99, wave) * .55); alb *= 1. - .75 * vein;
      let ct = select(vec2f(1.42, .44), vec2f(.80, -.55), hind); let R = select(.15, .30, hind);
      let e = length((vec2f(ax, lp.z) - ct) * vec2f(1., 1.2)) / R;
      alb = mix(alb, vec3f(.008), ss(1.25, 1.05, e)); let ring = ss(1.0, .86, e) * ss(.52, .66, e); let spark = ss(.22, .10, length((vec2f(ax, lp.z) - ct) / R - vec2f(.16, .2)));
      alb = mix(alb, vec3f(.50, .10, .03) * (.6 + .8 * C.h), ring); alb = mix(alb, vec3f(.7, .6, .5), spark);
      emi = vec3f(.62, .055, .012) * ring * night * pul * select(.5, 1., hind);
    } else if (i.ao > .15) { alb = vec3f(.035, .026, .026); }
    else {
      // fur, banded down the abdomen, and the pale skull
      alb = mix(vec3f(.030, .022, .024), vec3f(.13, .095, .080), F.h * .6 + C.c * .4); alb *= mix(1., .35 + .65 * ss(-.2, .5, sin(lp.z * 24.)), ss(-.02, -.1, lp.z)); bump = 1.5;
      let q = vec2f(ax, lp.z - .24); let top = ss(1.12, 1.18, lp.y);
      let bone = max(ss(1.06, .94, length(q / vec2f(.135, .14))), ss(.085, .07, ax) * ss(-.21, -.19, q.y) * ss(.02, 0., q.y));
      let hole = max(ss(1.1, .9, length((q - vec2f(.058, -.015)) / vec2f(.040, .046))), max(ss(.020, .012, ax) * ss(-.115, -.105, q.y) * ss(-.065, -.075, q.y), ss(.6, .9, abs(sin(ax * 110.))) * ss(-.14, -.15, q.y)));
      alb = mix(alb, vec3f(.62, .55, .42) * (.7 + .4 * C.h), bone * (1. - hole) * top); alb = mix(alb, vec3f(.006), hole * bone * top); bump = mix(bump, .3, bone * top);
    }
  } else if (mat == 28) { // creatures (world/creatures.js): the bone says what the surface is
    let sp = min(u32(sd * 128.), ${KINDS.length - 1}u); let vr = fract(sd * 128.); let lp = (i.op - sd * 37.) / i.m.z; let up = on.y;
    let surf = i32(CR[crBone(i.bo, sp) * 4 + 1].w + .5); let night = 1. - ss(.05, .5, g.skyH.w); let pul = .8 + .2 * sin(g.cam.w * 2.7 + vr * 9.);
    gloss = .1; bump = .9;
    // goblins and the rest (9 on): skin, its second tone, and what glows in them
    let K = CRCOL[min(sp, ${KINDS.length - 1}u)]; let cloth = CRCLOTH[min(sp, ${KINDS.length - 1}u)];
    // machines (20 on): their plate (K[0]), its wear (K[1]) and their light (K[2])
    let mach = ${MACHINES.map((k) => `sp == ${KINDS.indexOf(k)}u`).join(' || ')};
    let hs = i32(clamp((vr - .05) / .9, 0., .999) * ${(COATS.length * 2).toFixed(1)}); // a horse: its coat, and whether it wears your cloth (COATS, coatSeed in game/horse.js)
    if (sp == ${KINDS.indexOf('horse')}u && (surf == 0 || surf == 12)) {
      let ct = hs / 2; alb = HCOAT[ct * 2]; let hair = HCOAT[ct * 2 + 1]; let leg = ss(.62, .4, lp.y); let wh = vec3f(.74, .71, .66); gloss = .3; bump = .12;
      if (surf == 12) { alb = hair * (.72 + .3 * F.h) * (.85 + .15 * sin(lp.z * 210. + lp.x * 90. + B.c * 6.)); gloss = .25; bump = .2; }
      else {
        alb *= .88 + .2 * B.h; if (ct == 0 || ct == 6) { alb = mix(alb, hair, leg); } // black points
        if (ct == 3) { alb = mix(alb, alb * .62, ss(.42, .62, C.h) * .6 + leg * .5); } // dappled
        if (ct == 5) { let pt = ss(-.05, .05, sin(lp.z * 5.3 + 1.2 + 1.6 * sin(lp.y * 5. + lp.x * 3.)) * .6 + sin(lp.y * 6.1 + 2.2 * sin(lp.z * 2.7 + lp.x * 4.)) * .5 + .3 * (B.h - .5)); alb = mix(alb, wh, max(pt, leg)); }
        if (ct == 6) { alb = mix(alb, hair, ss(.03, .012, abs(lp.x)) * ss(.5, .9, up)); }
        if (ct == 1 || ct == 2) { alb = mix(alb, wh, ss(.32, .29, lp.y) * step(.0, lp.x * lp.z)); } // white stockings on two
        if (ct != 3 && lp.z > 1.) { alb = mix(alb, wh, ss(.026, .016, abs(lp.x)) * ss(.2, .6, up) * step(lp.z, 1.36)); } // a blaze
        if (lp.z > 1.3) { alb = mix(alb, vec3f(.09, .07, .065), ss(1.36, 1.46, lp.z) * .75); } // the muzzle
        alb *= .92 + .14 * F.h;
      }
      if (surf == 0 && hs % 2 == 1 && abs(lp.z - .02) < .27 && lp.y > 1.12 && abs(lp.x) < .3) { // the cloth it is ridden on
        let e2 = max(abs(lp.z - .02) / .27, (1.5 - lp.y) / .38); alb = mix(vec3f(.36, .05, .035), vec3f(.62, .46, .2), ss(.8, .84, e2) * ss(.96, .92, e2)); alb = mix(alb, vec3f(.07, .10, .20), ss(.42, .46, abs(fract(lp.z * 7.) - .5)) * step(e2, .8)); alb *= .8 + .2 * sin(lp.x * 260.) * sin(lp.z * 260.) + .2 * F.h; gloss = .04; bump = .5;
      }
    }
    else if (sp > ${KINDS.indexOf('horse')}u && sp <= ${KINDS.indexOf('camel')}u && (surf == 0 || surf == 12 || surf == 1)) { // an elk, or a camel: coat, points, and your cloth (SORTS)
      let ct = min(hs / 2, 2); let elk = sp == ${KINDS.indexOf('elk')}u; gloss = .12; bump = .3;
      let coat = array<vec3f, 6>(vec3f(.44, .29, .16), vec3f(.25, .15, .085), vec3f(.47, .43, .38), vec3f(.62, .43, .24), vec3f(.33, .20, .105), vec3f(.76, .69, .57)); let base = coat[ct + select(3, 0, elk)];
      let hair = select(base * .52, mix(base * .3, vec3f(.075, .045, .03), .6), elk);
      alb = base * (.84 + .28 * B.h) * (.9 + .16 * F.h);
      if (elk) {
        alb = mix(alb, hair, max(ss(.52, .74, lp.z + .35 * (lp.y - 1.4)), ss(1.0, .62, lp.y) * .8)); alb = mix(alb, vec3f(.70, .60, .43) * (.85 + .2 * F.h), ss(-.60, -.70, lp.z) * ss(.95, 1.1, lp.y)); alb = mix(alb, base * 1.1, ss(1.12, 1.25, lp.z) * .5);
      } else { alb = mix(alb, base * .66, ss(.75, .5, abs(lp.y - .72) * 3.) * .35 + ss(1.95, 2.15, lp.y) * step(abs(lp.z), .3) * .4); alb = mix(alb, vec3f(.80, .70, .52) * (base.r / .62), ss(1.42, 1.62, lp.z) * .5); }
      if (surf == 12) { alb = hair * (.75 + .4 * F.h) * (.85 + .15 * sin(lp.y * 160. + B.c * 7.)); bump = .5; }
      if (surf == 1) { alb = mix(base, vec3f(.72, .62, .46), .65) * (.8 + .25 * C.h); }
      let c2 = select(vec4f(-.04, .34, 1.62, .55), vec4f(-.02, .27, 1.58, .38), elk); let e2 = max(abs(lp.z - c2.x) / c2.y, (c2.z - lp.y) / c2.w);
      if (surf == 0 && hs % 2 == 1 && e2 < 1. && abs(lp.x) < .34) { // the cloth it is ridden on: green in the woods, blue and saffron in the desert
        let f0 = select(vec3f(.05, .13, .30), vec3f(.07, .19, .09), elk); let f1 = select(vec3f(.78, .45, .09), vec3f(.66, .55, .32), elk); alb = mix(f0, f1, ss(.8, .84, e2) * ss(.96, .92, e2)); alb = mix(alb, f1, ss(.40, .44, abs(fract(lp.z * 7.) - .5)) * step(e2, .78)); alb *= .8 + .2 * sin(lp.x * 260.) * sin(lp.z * 260.) + .2 * F.h; gloss = .04; bump = .5;
      }
    }
    else if (mach && (surf == 11 || surf == 18 || surf == 20 || surf == 3)) {
      let wear = ss(.5, .8, B.c * .7 + C.h * .3); let seam = ss(.9, .96, fract(lp.y * 5. + floor(lp.x * 3.) * .5)) * .5;
      alb = mix(K[0], K[1], wear) * (.8 + .3 * C.h) * (1. - seam * .5); gloss = mix(.7, .2, wear); bump = .3;
      if (surf == 3) { alb = vec3f(.05, .05, .055) * (.8 + .4 * C.h); gloss = .6; }
      if (surf == 18) { alb = mix(vec3f(.62, .64, .68), vec3f(.85, .86, .9), B.h) * (1. - seam * .4); gloss = .85; bump = .1; if (sp == 37u) { alb *= vec3f(1., .84, .55); } if (sp == ${KINDS.indexOf('heliarch')}u) { alb = min(alb * vec3f(1.18, 1.1, .96), vec3f(.95)); } } // alloy (the archon's gold)
      if (surf == 20) { let st = step(.5, fract((lp.x + lp.y + lp.z) * 4.)); alb = mix(mix(vec3f(.75, .55, .05), vec3f(.04), st), K[1], wear * .7); gloss = .4; if (sp >= ${KINDS.indexOf('sentry')}u && sp <= ${KINDS.indexOf('heliarch')}u) { alb = vec3f(.92, .62, .2) * (.8 + .3 * B.h); gloss = .85; bump = .08; } } // striped for danger
    } else if (surf == 19) { let f = pow(1. - abs(dot(on, normalize(i.op - g.cam.xyz))), 2.); alb = mix(vec3f(.55, .65, .75), vec3f(.9, .95, 1.), f); emi = K[2] * f * .4; gloss = 1.; bump = 0.; } // mirror
    else if (surf == 21) { alb = vec3f(.05, .08, .1); emi = K[2] * .25 * pul; gloss = 1.; bump = 0.; } // glass, lit from within
    else if (sp >= 40u && (surf == 7 || surf == 8)) { alb = mix(K[0], K[1], ss(.3, .8, B.c) * .7 + f32(surf == 8) * .4) * (.75 + .35 * C.h); gloss = .7; bump = .35; } // the hive's chitin and ribs
    else if (surf == 20) { alb = mix(vec3f(.42, .27, .11), vec3f(.13, .27, .23), ss(.5, .75, B.c) * .75) * (.7 + .45 * C.h); gloss = .6; bump = .15; } // bronze gone green, on the dead of the west
    else if (surf == 22) { // scales: the back's pattern, plates under the belly
      let q = lp * 34.; let cl = abs(fract(vec2f(q.z + floor(q.y + q.x) * .5, q.y + q.x)) - .5); let sc = ss(.5, .32, max(cl.x, cl.y));
      var back = K[0];
      if (sp == 28u) { back = mix(K[0], K[0] * .35, ss(.1, .04, abs(fract(lp.z * 3. + abs(lp.x) * 5.) - .5) - .3)); } // a viper's diamonds
      else if (sp == 29u) { back = mix(K[0], vec3f(.08, .14, .04), ss(.4, .7, B.c)); }
      else if (sp == 30u) { back = mix(K[0], K[1] * .7, ss(.44, .48, abs(fract(lp.z * 4.) - .5))); } // a cobra's bands
      else if (sp == 35u) { back = mix(vec3f(.12, .17, .08), vec3f(.05, .07, .04), ss(.3, .7, B.c)); }
      alb = mix(back * (.78 + .32 * sc), K[1] * (.85 + .2 * step(.5, fract(lp.z * 16.))), ss(-.15, -.6, up)) * (.85 + .25 * C.h); gloss = .5; bump = .3;
    } else if (surf == 23) { alb = vec3f(.55, .06, .1); gloss = .8; bump = .05; } // tongue
    else if (surf == 24 && sp >= ${KINDS.indexOf('owl')}u) { // an owl's: barred across, streaked down the breast
      let bar = ss(.35, .65, .5 + .5 * sin(lp.y * 150. + lp.z * 95. + B.c * 9.)); alb = mix(K[0], K[1], clamp(bar * .55 + ss(.35, .7, C.h) * .35 + ss(.1, -.7, up) * .3, 0., 1.)) * (.75 + .35 * F.h); gloss = .08; bump = .5;
    }
    else if (surf == 24) { // feathers: white at the head, the colour of the earth on the wings, their ends dark
      let tip = ss(.7, 1.6, abs(lp.x)); alb = mix(K[0], K[1], ss(.5, .62, lp.z) * (1. - tip)) * (1. - .55 * tip) * (.85 + .2 * sin(lp.x * 90. + lp.z * 50.)) * (.85 + .25 * F.h); gloss = .15; bump = .4;
    } else if (surf == 25) { alb = mix(vec3f(.85, .62, .14), vec3f(.4, .3, .1), ss(.4, .8, B.c)) * (.85 + .2 * C.h); gloss = .6; bump = .15; } // beak and scaled legs
    else if (surf == 9 && sp >= 28u) { // a dragon's wing: thin skin, veined, the light through it
      let vn = ss(.02, 0., abs(B.c - .5)) * .5; alb = mix(K[0] * .55, K[1] * .55, .3 + .5 * B.h) * (.8 + .25 * C.h) * (1. - vn); emi = K[2] * .03 * (1. - vn); gloss = .35; bump = .15;
    } else if (surf == 12 && sp >= 28u) { alb = vec3f(.26, .15, .07) * (.6 + .6 * F.h) * (.8 + .3 * B.c); bump = .9; gloss = .05; } // mane and tuft
    else if (sp >= 9u && (surf == 0 || surf == 1)) { // skin
      alb = mix(K[0], K[1], ss(.3, .7, B.h) * .6 + ss(-.1, -.6, up) * .5) * (.75 + .35 * F.h); bump = .45; gloss = .2;
      if (sp == 11u || sp == 19u || sp == 18u) { let ck = ss(.035, 0., abs(C.c - .5)) * ss(.4, .6, B.h); emi = K[2] * ck * pul; alb = mix(alb, K[2] * .2, ck); }
      if (sp == 14u) { alb = mix(alb, K[1], ss(.6, .8, A.c)); gloss = .5; }
      if (sp >= 34u) { alb = mix(K[0], K[1], ss(-.1, -.6, up) * .85) * (.82 + .22 * F.h) * (.9 + .15 * B.h); bump = .3; gloss = .12; } // a lion's coat, pale beneath
    } else if (surf == 14) { alb = mix(cloth, cloth * .55, ss(.35, .7, B.c)) * (.7 + .45 * F.h) * (.8 + .2 * sin(lp.y * 60.)); bump = .5; gloss = .04; } // cloth, hide and rags
    else if (surf == 15) { // wood, along the grain
      let gr = .5 + .5 * sin((lp.x * 3. + lp.z * 3.) + B.c * 14.); alb = mix(vec3f(.17, .11, .06), vec3f(.36, .25, .14), gr * .6 + C.h * .4); bump = .8; gloss = .08;
      if (sp == 18u || sp == 12u || sp == 13u) { alb = mix(vec3f(.13, .10, .06), vec3f(.30, .24, .15), gr * .5 + C.h * .5); }
    } else if (surf == 16) { // obsidian, cut with runes that glow
      alb = vec3f(.035, .03, .05) * (.8 + .5 * B.h); gloss = .9; bump = .25;
      let rune = ss(.465, .49, abs(fract(lp.y * 3.1 + floor(lp.x * 4. + lp.z * 3.) * .37) - .5)) * ss(.45, .6, A.h); emi = K[2] * .55 * rune * pul; alb = mix(alb, K[2] * .2, rune);
    } else if (surf == 17) { alb = mix(vec3f(.12, .30, .08), vec3f(.28, .50, .12), B.h) * (.8 + .3 * C.h); gloss = .3; bump = .2; } // leaves
    else if (surf == 10 && sp >= ${KINDS.indexOf('frog')}u) { alb = K[2]; emi = K[2] * .10 * night; gloss = .95; bump = .02; } // a frog's and an owl's eyes catch what light there is
    else if (surf == 10 && sp >= 9u) { alb = K[2] * .5 + .3; emi = K[2] * pul; gloss = .9; bump = .05; } // their eyes, cores and fires
    else if (surf == 2) { // eyes
      alb = vec3f(.02); gloss = .95; bump = .02;
      if (sp == 0u) { alb = vec3f(.72, .48, .08); emi = vec3f(.45, .28, .03) * night; }
      else if (sp == 1u) { alb = vec3f(1., .45, .05); emi = vec3f(2.2, .7, .08) * pul; }
      else if (sp == 4u) { alb = vec3f(.3, .9, .2); emi = vec3f(.45, 1.5, .2) * pul; }
      else if (sp == 6u) { alb = vec3f(.16, .06, .02) * (.7 + .6 * F.c); }
      else if (sp == 8u) { alb = vec3f(.6, .03, .1); emi = vec3f(1.8, .08, .35) * pul; }
    } else if (surf == 3) { alb = vec3f(.035, .03, .028) * (.8 + .4 * C.h); gloss = .55; bump = .3; } // nose, hooves, claws, sting
    else if (surf == 4) { alb = mix(vec3f(.80, .74, .60), vec3f(.52, .43, .30), ss(.3, .8, B.c) * .6); gloss = .5; bump = .2; } // teeth, tusks, fangs
    else if (surf == 5) { alb = mix(vec3f(.40, .32, .22), vec3f(.62, .55, .42), B.h) * (.8 + .3 * C.h); bump = .5; gloss = .15; } // antler
    else if (surf == 6) { // moss, with lichen that glows
      alb = mix(vec3f(.10, .24, .07), vec3f(.30, .42, .14), B.h * .6 + C.c * .4); bump = .7; gloss = .05;
      let lich = ss(.8, .9, F.c) * ss(.4, .6, C.h); emi = vec3f(.12, .85, .5) * lich * (.25 + 1.2 * night) * pul; alb = mix(alb, vec3f(.5, .85, .65), lich * .5);
    } else if (surf == 9) { // wings: amber, veined
      let vein = ss(.9, .98, abs(sin(lp.x * 38. + lp.z * 9.))) + ss(.93, .99, abs(sin(lp.z * 30. - lp.x * 6.)));
      alb = mix(vec3f(.42, .34, .16), vec3f(.06, .04, .02), sat(vein)); gloss = .95; bump = .02; emi = vec3f(.05, .04, .015) * g.skyH.w;
    } else if (surf == 10) { // what glows: the hulk's eyes, the scorpion's sting
      alb = vec3f(1., .55, .1); emi = vec3f(2.4, 1., .15) * pul; gloss = .9; bump = .05;
    } else if (surf == 11) { // riveted iron, rusting
      let rust = ss(.45, .75, B.c * .7 + C.h * .3); let rv = ss(.86, .93, A.c) * ss(.6, .8, F.h);
      alb = mix(vec3f(.30, .31, .33), vec3f(.36, .17, .07), rust) * (.75 + .4 * C.h) + vec3f(.12) * rv; gloss = mix(.6, .15, rust); bump = .5;
    } else if (surf == 12) { alb = vec3f(.07, .05, .04) * (.7 + .6 * F.h); bump = .8; gloss = .05; } // bristles
    else if (surf == 13) { alb = vec3f(.05, .04, .06) * (.8 + .4 * B.h); emi = vec3f(2., .6, .08) * ss(.88, 1.02, lp.y) * pul; gloss = .8; bump = .2; } // the hound's spines, hot at the tips
    else if (surf == 7 || surf == 8) { // shell and the rest of the hard parts
      let hue = .5 + .5 * sin(on.x * 3. + on.z * 2. + lp.y * 6.); let shell = f32(surf == 8); gloss = mix(.6, .9, shell); bump = mix(.4, .15, shell);
      if (sp == 4u) { alb = mix(vec3f(.03, .07, .04), mix(vec3f(.03, .28, .10), vec3f(.02, .20, .30), hue) * (.7 + .3 * B.h), shell); alb *= 1. - .8 * ss(.012, 0., abs(lp.x)) * shell * f32(lp.z < .2); }
      else if (sp == 5u) { alb = mix(vec3f(.08, .06, .03), mix(vec3f(.36, .21, .07), vec3f(.20, .22, .10), hue) * (.75 + .3 * B.h), shell); alb *= 1. - .8 * ss(.012, 0., abs(lp.x)) * shell * f32(lp.z < .2); }
      else if (sp == 6u) { alb = mix(vec3f(.04, .03, .02), vec3f(.80, .58, .06), ss(.7, .8, B.c) * f32(lp.z > .1)); gloss = .5; }
      else if (sp == 7u) { alb = mix(vec3f(.07, .05, .035), vec3f(.30, .20, .09), ss(.55, .9, B.c) * .5 + (1. - shell) * .4) * (.8 + .3 * C.h); }
      else { alb = mix(vec3f(.03, .025, .04), vec3f(.24, .10, .32), ss(.9, .97, fract(lp.y * 4.)) * .6) * (.8 + .3 * C.h); gloss = .7; bump = .5; }
    } else { // hide, fur and hair; the belly paler
      bump = .4; gloss = .08;
      if (sp == 0u) {
        var c0 = select(mix(vec3f(.34, .31, .27), vec3f(.52, .47, .40), B.h), vec3f(.15, .14, .15) * (1. + .3 * B.h), vr > .7);
        c0 = mix(c0, c0 * .45, ss(.4, .85, up) * ss(.25, .05, abs(lp.x))); alb = mix(c0, vec3f(.78, .74, .66), ss(-.1, -.6, up) * .8) * (.75 + .35 * F.h);
      } else if (sp == 1u) {
        alb = vec3f(.09, .085, .09) * (.7 + .5 * B.h); let ck = ss(.03, 0., abs(C.c - .5)) * ss(.4, .6, B.h);
        emi = vec3f(2.2, .6, .08) * ck * pul; alb = mix(alb, vec3f(.4, .12, .03), ck); alb = mix(alb, vec3f(.32, .30, .29), ss(.5, .9, up) * ss(.5, .8, A.h) * .5);
      } else if (sp == 2u) { alb = mix(vec3f(.36, .22, .12), vec3f(.46, .31, .17), B.h) * (.75 + .3 * F.h); alb = mix(alb, vec3f(.75, .68, .55), max(ss(-.2, -.7, up), f32(surf == 1)) * .85); }
      else if (sp == 3u) { alb = vec3f(.14, .10, .07) * (.6 + .8 * F.h); bump = .7; }
      else if (sp == 6u) { let band = ss(.4, .6, fract(-lp.z * 5.2 + .3)); alb = mix(vec3f(.04, .03, .02), vec3f(.88, .62, .05), band * step(lp.z, -.05)); gloss = .5; bump = .3; }
      else {
        alb = vec3f(.05, .04, .06) * (.6 + .8 * F.h); bump = .7;
        let mk = ss(.1, .03, abs(fract(lp.z * 2.4 + abs(lp.x) * 2.2) - .5)) * ss(.3, .65, up) * ss(.3, .1, abs(lp.x));
        emi = vec3f(.7, .15, 1.5) * mk * pul * (.4 + .8 * night); alb = mix(alb, vec3f(.5, .2, .8), mk);
      }
    }
    emi *= 1. - ss(5.95, 6.6, -i.m.w); // the light goes out of the dead
  } else if (mat == 25) { // food plants (world/herbs.js): ao says which part
    let part = i32(i.ao * 10. + .5); let night = 1. - ss(.05, .5, g.skyH.w); gloss = .25; bump = .35;
    if (part == 0) { alb = mix(vec3f(.26, .44, .22), vec3f(.44, .58, .32), B.h) * (.85 + .3 * C.h); gloss = .16; } // cactus pad
    else if (part == 1) { alb = mix(vec3f(.62, .05, .16), vec3f(.80, .20, .10), fract(sd * 31.)) * (.8 + .35 * C.h); gloss = .4; }
    else if (part == 2) { alb = vec3f(.82, .74, .52); gloss = .1; }
    else if (part == 3) { alb = mix(vec3f(.72, .70, .76), vec3f(.46, .34, .56), ss(.35, .7, B.h)) * (.75 + .4 * C.h); gloss = .12; bump = .9; } // root
    else if (part == 4) { alb = vec3f(.55, .62, .48); }
    else if (part == 5) { alb = mix(vec3f(.78, .07, .02), vec3f(.95, .34, .03), fract(sd * 23.)); gloss = .75; bump = .05; emi = alb * (.10 + .35 * night); }
    else if (part == 6) { alb = vec3f(.20, .13, .08) * (.7 + .6 * C.h); gloss = .08; bump = 1.; }
    else if (part == 7) { alb = vec3f(.72, .74, .66) * (.8 + .3 * C.h); gloss = .15; }
    else if (part == 8) { alb = mix(vec3f(.05, .34, .40), vec3f(.10, .52, .44), B.h); gloss = .5; bump = .15; emi = alb * vec3f(.35, 1., .9) * (.06 + 1.1 * night); }
    else { alb = vec3f(.62, .88, .78); gloss = .3; emi = alb * vec3f(.3, 1., .8) * (.08 + 1.4 * night); }
  } else if (mat == 24) { // coconut: grey-brown fibres running from end to end
    let lp = i.op - sd * 37.; let fib = .5 + .5 * sin(atan2(lp.z, lp.x) * 46. + B.h * 9.);
    alb = mix(vec3f(.20, .13, .075), vec3f(.46, .34, .20), fib * .6 + B.c * .4) * (.75 + .35 * B.h); gloss = .06; bump = 1.1;
  } else if (mat == 23) { // water in a bucket, or flung from one
    alb = vec3f(.30, .42, .48); gloss = 1.; bump = .15; emi = g.skyH.rgb * .25;
  } else if (mat == 22) {
    // the player's hand (world/hand.js): torn sleeve (ao < .3), sun-tanned skin (darker in folds), nails (1)
    let lp = (i.op - sd * 37.) / .68; // place on the mesh, whose scale is .68
    if (i.ao < .3) {
      let weave = .5 + .25 * sin(lp.z * 2600. + lp.y * 900.) + .25 * sin(atan2(lp.y, lp.x) * 240.);
      alb = mix(vec3f(.40, .35, .26), vec3f(.24, .20, .15), B.c) * (.70 + .35 * weave);
      gloss = .03; bump = .30;
    } else if (i.ao > .95) {
      alb = vec3f(.72, .50, .41) * (.92 + .12 * C.h); gloss = .55; bump = .02;
    } else {
      let open = ss(.36, .88, i.ao);
      alb = mix(vec3f(.60, .355, .225), vec3f(.68, .42, .275), C.c);
      alb = mix(alb, vec3f(.66, .33, .235), ss(-.045, -.12, lp.z) * .45); // redder fingers
      alb = mix(alb, vec3f(.74, .50, .38), ss(.1, -.8, on.y) * .5); // paler palm
      alb = mix(alb, vec3f(.30, .20, .13), ss(.62, .82, B.c * .6 + C.h * .4) * .30); // traces of dirt
      alb *= mix(vec3f(.42, .25, .20), vec3f(1.), open); // light in the folds has been through skin
      vao = .55 + .45 * open; gloss = .20; bump = .07; flu = .10;
    }
  } else if (mat >= 8 && mat <= 11) {
    // shells (8 scallop, 9 whelk, 10 cowrie, 11 moon snail); lp is the place on the mesh (m.z is 1 / scale)
    let hue = fract(sd * 3.7); let lp = (i.op - sd * 37.) * i.m.z;
    gloss = .5; bump = .15;
    if (mat <= 9) {
      // cream, pink or orange; the scallop with growth rings and radial ribs, the whelk with a dark band wound along its
      // whorls (aux runs out from the hinge / along the spire)
      var sc = mix(vec3f(.86, .79, .67), vec3f(.88, .56, .52), ss(.4, .6, hue));
      sc = mix(sc, vec3f(.86, .52, .26), ss(.75, .9, hue));
      var pat = .72 + .28 * ss(-.3, .3, sin(i.ao * 38. + sd * 9.));
      if (mat == 8) { pat *= .7 + .3 * ss(-.2, .4, cos(atan2(lp.x, lp.z) * 18.)); }
      else { pat = (.8 + .2 * B.h) * (1. - .6 * ss(.5, .62, i.ao) * ss(.86, .74, i.ao)); }
      alb = sc * pat * (.85 + .25 * B.h);
    } else if (mat == 10) {
      // cowrie: porcelain gloss; the crown tan, cream or grey-blue with dark brown spots (fewer and bigger on some), the
      // base white with a toothed slit along it
      let crown = ss(.5, .75, i.ao);
      var bc = mix(vec3f(.62, .45, .26), vec3f(.85, .76, .58), ss(.3, .5, hue));
      bc = mix(bc, vec3f(.48, .52, .55), ss(.7, .85, hue));
      let fq = mix(7., 13., fract(sd * 7.3)); let cp = floor(lp * fq); let fp = fract(lp * fq) - .5;
      let h1 = hs(dot(cp, vec3f(1., 57., 113.)) + sd * 17.);
      let spot = ss(.36, .26, length(fp - (vec3f(h1, fract(h1 * 9.1), fract(h1 * 31.7)) - .5) * .3)) * step(.3, h1);
      bc = mix(bc, vec3f(.16, .08, .04), spot * .85 * crown);
      let slit = ss(.05, .02, abs(lp.x)) * ss(.2, .05, i.ao);
      alb = mix(vec3f(.9, .87, .8), bc, ss(.3, .55, i.ao)) * (1. - .8 * slit * (.6 + .4 * ss(-.4, .4, sin(lp.z * 70.))));
      gloss = 1.; bump = .03;
    } else {
      // moon snail: smooth and glossy, tan or grey shading to cream at the mouth, fine growth lines across the whorl and
      // a darker band round its side
      var mc = mix(vec3f(.62, .5, .38), vec3f(.55, .55, .58), ss(.4, .6, hue));
      mc = mix(mc, vec3f(.88, .82, .72), ss(.5, 1., i.ao) * .7);
      let lines = .9 + .1 * sin(atan2(lp.z, lp.x) * 40. + sd * 5.);
      alb = mc * lines * (1. - .35 * ss(.15, .0, abs(on.y + .1))) * (.85 + .2 * B.h);
      gloss = .85; bump = .05;
    }
  } else if (mat == 6) {
    // palm: a ringed grey-brown trunk; fronds green, yellowing towards the tips, letting light through
    if (i.ao < 0.) {
      let rg = fract(i.op.y * 2.1 + B.h * .4);
      alb = mix(vec3f(.33, .27, .20), vec3f(.15, .12, .09), ss(.7, .95, rg)) * (.7 + .45 * B.h);
      if (i.ao < -.9) { alb = mix(vec3f(.30, .34, .10), vec3f(.36, .25, .12), fract(sd * 9.7)) * (.7 + .4 * B.h); } // nuts
      bump = .9; gloss = .05;
    } else {
      alb = mix(vec3f(.07, .22, .04), vec3f(.34, .36, .09), ss(.5, 1., i.ao)) * (.8 + .35 * fract(sd * 13.1)) * (.85 + .3 * C.h);
      gloss = .4; bump = .15; flu = .7;
    }
  } else if (mat == 4) {
    let hue = fract(sd * 7.31);
    alb = mix(vec3f(.60, .17, .08), vec3f(.64, .35, .10), fract(hue * 3.));
    if (hue > .75) { alb = vec3f(.44, .18, .42); }
    alb *= (.45 + .75 * B.h) * (.7 + .3 * C.h);
    vao = i.ao * i.ao; gloss = .2; bump = 1.4; flu = .55;
  } else {
    let hue = fract(sd * 5.73);
    alb = mix(vec3f(.80, .08, .10), vec3f(.90, .22, .40), fract(hue * 4.));
    if (hue > .7) { alb = vec3f(.88, .42, .10); }
    if (hue > .9) { alb = vec3f(.55, .22, .75); }
    alb *= (.4 + .8 * B.h) * (.5 + .9 * i.ao * i.ao);
    alb = mix(alb, vec3f(1., .75, .6), ss(.8, 1., i.ao) * .35);
    emi = alb * .01; flu = .75; gloss = .25; bump = 1.5;
  }
  if (mat == 15 && i.m.w < -2.5) { // a chest of loot (loot.js): gold light in the wood and along its edges
    let k = -i.m.w - 3.; let rim = pow(1. - abs(dot(normalize(i.n), normalize(i.wp - g.cam.xyz))), 2.);
    alb = mix(alb, vec3f(1., .72, .28), .45); emi = vec3f(1.5, .85, .22) * k * (.35 + 1.1 * rim + .5 * ss(.45, .8, B.h));
  }
  let bw = select(i.m.w * f32(mat == 6 || mat == 12 || mat == 14 || mat == 27), i.m.w - 100., mat == 15 && i.m.w > 50.);
  if (bw > .004) { // a burnt tree, or timber (100 and up, see burnAux): charcoal, spreading in patches, red in the cracks while it is hot
    let br = burnOf(bw); let cv = ss(.0, .3, br.x * 1.4 - B.h * .5 - .1);
    let crack = max(ss(.05, .0, abs(sk2.a - .5 + (B.h - .5) * .12)), .7 * ss(.035, .0, abs(sk.a - .48 + (C.h - .5) * .16))); // long wavering splits up the trunk
    alb = mix(alb, mix(vec3f(.022, .020, .019), vec3f(.20, .19, .18), ss(.42, .8, C.h) * .5 + .3 * crack + .3 * ss(.5, .8, A.h)), cv);
    emi = emi * (1. - cv) + vec3f(2.6, .50, .05) * br.y * br.y * select(1., .55, mat == 15) * cv * (.02 + crack * .9) * ss(.36, .62, A.c * .6 + big2 * .55) * (.75 + .3 * sin(g.cam.w * 1.7 + i.wp.x * 3. + i.wp.y * 2.3) + .15 * sin(g.cam.w * 4.9 + i.wp.z * 5.));
    flu *= 1. - cv; gloss = mix(gloss, .06, cv);
  }
  // rain darkens and polishes what it can reach, stands in hollows of level ground, and lies as snow higher up
  var pud = 0.; var lay = sand; // lay: smooth cover that hides the cracks
  if (g.rc.w + g.ro.w > .002 && i.wp.y > lev - .2 && mat != 22) {
    let ex = rainAt(i.wp + n0 * .12) * ss(.9, 1.5, dist);
    let w = g.rc.w * ex * mix(.35, 1., ss(-.3, .5, n0.y)) * ss(-.2, .3, i.wp.y - lev);
    alb *= 1. - .32 * w * ss(.9, .4, gloss); gloss = mix(gloss, max(gloss, .62), w * .9);
    if (mat == 0 || mat == 16) { pud = ss(.955, .985, n0.y) * ss(.55, .42, big2 * .65 + B.h * .35 + (1. - w) * .3) * w * (1. - sand); }
    let sn = snowAt(i.wp.y, n0.y, big2) * ex;
    alb = mix(alb, vec3f(.84, .89, .95) * (.88 + .18 * B.h), sn); emi *= 1. - sn; flu *= 1. - sn; bump = mix(bump, .28, sn); gloss = mix(gloss, .3, sn); pud *= 1. - sn;
    alb *= 1. - .35 * pud; bump *= 1. - .9 * pud; lay = max(sn, pud);
  }
  sgro *= 1. - sand;
  let rip = select(0., flt * sand * ss(2.8, 1.2, i.wp.y) * cos((i.wp.x * .8 + i.wp.z * .35) * 5. + A.c * 9.) * .65, mat == 0);
  var N = normalize(qrot(i.q, normalize(on + (A.n * .85 + B.n * .65 + C.n * .45 * ss(60., 12., dist) + F.n * .5 * fk) * bump + gn + vec3f(.8, sgro, .35) * vec3f(rip, 1., rip))));
  if (mat == 26 && i.ao > -.85) { N = normalize(N * .6 + vec3f(0., .55, 0.) + g.sun.xyz * .35); } // petals and leaves let the light through
  let L = g.sun.xyz; let V = normalize(g.cam.xyz - i.wp);
  let city = abs(i.m.z - 1.5) < .01; let afar = city || abs(i.m.z - 1.25) < .01; let out_ = afar && dist > 130.; // beyond the window that the volume holds
  let v1 = select(vol(i.wp + n0 * 1.5), vec4f(1.), out_); let v2 = select(vol(i.wp + n0 * 4.5), vec4f(1.), out_);
  let ao = (sat((v1.r - .5) * 8.) * .55 + sat((v2.r - .5) * 2.7) * .45) * vao * mix(ss(.12, .6, hgt), 1., max(max(sand, lay), f32(mat == 6 || mat >= 8)));
  let z = zone(i.wp);
  let E = sunE(i.wp.y, z) * shadow9(i.wp + n0 * .35);
  let ndl = sat(dot(N, L));
  let am = (amb(i.wp, N, v1.g, z) + side(i.wp, N, sat((v2.r - .5) * 2.7), z)) * ao;
  let dl = E * ndl * (.10 + mix(vec3f(.33), ca, ss(.1, .45, dot(n0, L))) * 2.5);
  var c = alb * (dl + am) + emi + alb * flu * dot(dl + am, vec3f(.1, .5, .5));
  let H = normalize(V + L);
  c += E * (.25 + ca) * pow(sat(dot(N, H)), mix(10., 70., gloss)) * gloss * ndl * 1.8;
  c += (amb(i.wp, reflect(-V, N), v1.g, z) + side(i.wp, reflect(-V, N), sat((v2.r - .5) * 2.7), z)) * ao * (.08 + gloss) * .6 * pow(1. - sat(dot(N, V)), 2.5);
  c += lamps(i.wp, N, V, alb, gloss);
  if (pud > .02) {
    let r = rings(i.wp.xz, g.rn.w) * ss(16., 6., dist) * .5; let pn = normalize(vec3f(r.x, 1., r.y));
    var R = reflect(-V, pn); R.y = abs(R.y);
    c = mix(c, skyA(R), pud * (.03 + .97 * pow(1. - sat(dot(pn, V)), 5.)) * (.3 + .7 * v1.g)) + E * pow(sat(dot(R, L)), 400.) * 8. * pud;
  }
  if (afar && air()) {
    if (mat == 18 && i.ao > .75 && i.ao < .92) { c += vec3f(5., 2.7, .9) * g.sunC.w * (.35 + 1.3 * pow(.5 + .5 * sin(g.cam.w * 1.1 + i.wp.x * .01), 6.)); } // lamps turn at night
    return fin(fogFar(c, i.wp, i.op.y - sd * 37., city));
  }
  return fin(fog(c, i.wp, z));
}

// ---- leaf cards (mat 14 oak, 12 pine, 6 palms, ferns and other tropical plants), cut out of the leaf atlas. r coverage, g leaf tone, b vein (above .5) or blemish (below), a stem
@group(1) @binding(0) var tLf: texture_2d<f32>;
struct FI { @location(0) p: vec3f, @location(1) n: vec4f, @location(2) a: vec4f, @location(3) b: vec4f, @location(4) c: vec4f, @location(5) uv: vec2f };
struct FO { @builtin(position) cp: vec4f, @location(0) wp: vec3f, @location(1) n: vec3f, @location(2) uv: vec2f, @location(3) ao: f32, @location(4) @interpolate(flat) m: vec3f, @location(5) bn: f32 };
@vertex fn vsFol(i: FI) -> FO {
  var o: FO;
  let lies = i.c.x < 14.5 && abs(i.c.w + 1.) < .1;
  let w = i.a.xyz + qrot(i.b, select(i.p, lieBend(i.p, i.c.y), lies) * i.a.w) + treeSway(i.p, i.n.w, i.a.w, i.c.x, i.c.y) * step(-.5, i.c.w); // w = -1: lying on the ground, no wind
  o.cp = g.vp * vec4f(w, 1.); o.wp = w; o.n = qrot(i.b, i.n.xyz); o.uv = i.uv; o.ao = i.n.w; o.m = i.c.xyw;
  o.bn = .5 + .25 * sin(i.p.x * 2.1 + i.c.y * 50.) + .25 * sin(i.p.z * 1.9 + i.p.y * 1.4); // which leaves burn first
  return o;
}
// how far a spot on a burning leaf is from being gone: below 0 it is. t: leaf texture; stems last longest, and a palm's never go
fn leafLeft(i: FO, t: vec4f) -> f32 {
  let c = burnOf(i.m.z).x; if (c < .004) { return 1.; }
  return i.bn * .6 + .22 + t.g * .2 + ss(.3, .7, t.a) * select(.22, 1., i.m.x < 7.) - c * 1.32;
}
@fragment fn fsFolSh(i: FO) { let t = textureSample(tLf, sR, i.uv); if (t.r < .5 || leafLeft(i, t) < 0.) { discard; } }
@fragment fn fsFol(i: FO) -> @location(0) vec4f {
  let t = textureSample(tLf, sR, i.uv);
  // one-pixel-wide edge around the 0.5 contour, resolved by alpha-to-coverage (plain cutout without MSAA)
  let cut = ${AA > 1 ? 'sat((t.r - .5) / max(fwidth(t.r), .001) + .5)' : 'step(.5, t.r)'};
  // cards seen edge-on would draw as thin streaks: fade them out
  let face = abs(dot(normalize(cross(dpdx(i.wp), dpdy(i.wp))), normalize(g.cam.xyz - i.wp)));
  let mat = i32(i.m.x + .5); let sd = i.m.y;
  let cov = cut * select(1., ${AA > 1 ? 'select(ss(.02, .10, face), ss(.06, .24, face), mat == 14 || mat == 27)' : 'step(select(.04, .12, mat == 14 || mat == 27), face)'}, mat != 6);
  let left = leafLeft(i, t);
  if (cov < .02 || left < 0.) { discard; }
  let hue = fract(sd * 7.13);
  let tRing = i32(clamp(sd * 3., 0., 2.99));
  let cDirT = i.wp.xz / max(length(i.wp.xz), 1.);
  let wNT = max(0., -cDirT.y); let wST = max(0., cDirT.y); let wET = max(0., cDirT.x); let wWT = max(0., -cDirT.x);
  var lit = i.ao;
  var emi = vec3f(0.);
  var darkL = vec3f(.045, .15, .035);
  var litL = mix(vec3f(.18, .38, .08), vec3f(.36, .40, .09), ss(.55, .95, hue));
  if (mat == 6) {
    // palms, ferns, elephant ears: green, yellowing towards the tips (aux is base -> tip, not crown depth)
    darkL = vec3f(.045, .16, .03);
    litL = mix(vec3f(.15, .36, .07), vec3f(.36, .38, .10), ss(.7, 1., i.ao) * .7) * (.8 + .35 * fract(sd * 13.1));
    lit = .42 + .5 * i.ao;
  } else if (mat == 27) { // fruit trees
    let k = fruitOf(sd); let vary = .85 + .3 * fract(sd * 91.7); darkL = FLEAF[k * 2u] * 1.25 * vary; litL = FLEAF[k * 2u + 1u] * 1.15 * vary;
  } else if (mat == 25) { // food plants: frostroot, pepper bush
    if (sd < .5) { darkL = vec3f(.10, .19, .19); litL = vec3f(.42, .56, .52); } else { darkL = vec3f(.035, .10, .03); litL = mix(vec3f(.12, .26, .06), vec3f(.30, .13, .05), hue * .6); }
  } else if (mat == 12) {
    darkL = vec3f(.03, .105, .04); litL = vec3f(.11, .25, .085);
    if (tRing == 1) {
      // Ring 2 Heartland conifers: frosty blue-silver N, golden desert cedar S, ember-crimson W, deep teal-jade E
      darkL = darkL * .3 + (vec3f(.07, .14, .19) * wNT + vec3f(.22, .20, .09) * wST + vec3f(.18, .07, .07) * wWT + vec3f(.03, .17, .14) * wET) * .85;
      litL = litL * .3 + (vec3f(.18, .32, .40) * wNT + vec3f(.46, .38, .17) * wST + vec3f(.42, .15, .10) * wWT + vec3f(.09, .36, .28) * wET) * .85;
    } else if (tRing >= 2) {
      // Ring 3 Capital conifers: pale frosted-lime N, white-gold photonic S, violet-obsidian W, astral-cyan E
      darkL = vec3f(.10, .20, .14) * wNT + vec3f(.42, .38, .22) * wST + vec3f(.16, .06, .22) * wWT + vec3f(.04, .22, .22) * wET;
      litL = vec3f(.28, .46, .26) * wNT + vec3f(.76, .68, .42) * wST + vec3f(.44, .14, .54) * wWT + vec3f(.14, .54, .46) * wET;
      emi = litL * ss(.65, .98, i.ao) * .22;
    }
    let vary = .8 + .35 * fract(sd * 11.7); darkL *= vary; litL *= vary;
  } else {
    if (tRing == 0 && hue > .86) { darkL = vec3f(.24, .11, .03); litL = vec3f(.62, .34, .08); }
    if (tRing == 1) {
      // Ring 2 Heartland oaks: rusty bronze N, golden sun-acacia S, crimson-plum ash-oak W, teal-jade Heartwood E
      darkL = vec3f(.18, .14, .07) * wNT + vec3f(.28, .22, .07) * wST + vec3f(.24, .06, .10) * wWT + vec3f(.04, .20, .16) * wET;
      litL  = vec3f(.42, .30, .14) * wNT + vec3f(.64, .50, .18) * wST + vec3f(.56, .16, .20) * wWT + vec3f(.12, .48, .36) * wET;
    } else if (tRing >= 2) {
      // Ring 3 Capital elders: silver-iron N, radiant white-gold S, abyssal violet W, glowing cyan-emerald World-Root E
      darkL = vec3f(.14, .18, .16) * wNT + vec3f(.44, .38, .20) * wST + vec3f(.16, .05, .24) * wWT + vec3f(.04, .24, .24) * wET;
      litL  = vec3f(.38, .48, .42) * wNT + vec3f(.82, .74, .44) * wST + vec3f(.46, .14, .58) * wWT + vec3f(.16, .64, .54) * wET;
      emi = litL * ss(.62, .98, i.ao) * .25;
    }
  }
  if (i.m.z < -.5 && mat != 6) { // on a fallen branch the leaves are dying, some further gone than others
    let dead = .2 + .75 * fract(sd * 53.7); darkL = mix(darkL, vec3f(.10, .065, .025), dead); litL = mix(litL, vec3f(.34, .22, .09), dead); emi *= 1. - dead;
  }
  let tone = .42 + .95 * t.g + .2 * sat(2. * t.b - 1.);
  // blemishes: how many of the painted ones show differs from leaf to leaf and plant to plant; most on fallen fronds
  let mth = mix(.12, 1.05, i.bn) * select(1., .5, i.m.z < -.5); let mark = ss(mth, mth + .18, 1. - 2. * t.b);
  emi *= 1. - mark;
  let stem = t.a;
  let snow = snowAt(i.wp.y, i.n.y * .6 + .35 * lit + .1, select(hue, .3, mat == 25 || mat == 27)) * .8;
  let leafC = mix(mix(darkL, litL, ss(.1, .9, lit)) * tone, mix(vec3f(.30, .25, .06), vec3f(.13, .075, .03), ss(.3, .9, mark)), mark);
  var alb = mix(mix(leafC, vec3f(.17, .13, .09), stem) * (1. - .2 * g.rc.w), vec3f(.80, .86, .93), snow);
  let brn = burnOf(i.m.z); let dry = select(0., ss(.42, .12, left - .5 * stem * f32(mat == 6)), brn.x > .004);
  alb = mix(alb, mix(vec3f(.10, .055, .02), vec3f(.022, .02, .019), max(ss(.5, .95, dry), stem)), dry); // it browns, blackens and goes
  let gloss = (select(.22, .36, mat == 6) + .5 * g.rc.w) * (1. - .7 * dry);
  let N = normalize(i.n); // crown-volume normal, deliberately the same on both faces
  let L = g.sun.xyz; let V = normalize(g.cam.xyz - i.wp);
  let v1 = vol(i.wp + N * 1.5); let v2 = vol(i.wp + N * 4.5);
  let ao = (sat((v1.r - .5) * 8.) * .55 + sat((v2.r - .5) * 2.7) * .45) * (.42 + .58 * lit);
  let z = zone(i.wp);
  let E = sunE(i.wp.y, z) * shadow9(i.wp + N * .35);
  let am = (amb(i.wp, N, v1.g, z) + side(i.wp, N, sat((v2.r - .5) * 2.7), z)) * ao;
  // single large leaves show a darker underside; crowns of small cards do not need it
  let gn = cross(dpdx(i.wp), dpdy(i.wp));
  let under = mat == 6 && dot(gn, N) * dot(gn, V) < 0.;
  let dl = E * sat(dot(N, L) * .82 + .18) * select(.93, .34, under);
  var c = alb * (dl + am) + emi * (1. - stem) + alb * .45 * dot(dl + am, vec3f(.1, .5, .5));
  // light through the leaf: part of the shadowed sun term, so shaded crowns do not glow
  let thru = select(.22 * sat(-dot(N, L)), .3 * sat(dot(N, L)), under) + .55 * pow(sat(-dot(V, L)), 4.);
  c += E * litL * tone * (1. - .75 * mark) * thru * (.35 + .65 * lit) * (1. - stem) * (1. - snow);
  c += E * pow(sat(dot(N, normalize(V + L))), 24.) * gloss * .35;
  c += lamps(i.wp, N, V, alb, gloss) + vec3f(2.8, .62, .07) * brn.y * ss(.09, .0, left - .4 * stem * f32(mat == 6)) * dry;
  return vec4f(fin(fog(c, i.wp, z)).rgb, cov);
}

// ---- grass blades: instance = clump (ground point, normal, presence), vertex index = blade * 8 + corner (see grass.js).
// Lit per vertex: a blade is only a few pixels wide.
// Centroid: at the edge of a sliver, plain interpolation would extrapolate to wild colours.
struct RO { @builtin(position) cp: vec4f, @location(0) @interpolate(perspective, centroid) c: vec3f, @location(1) @interpolate(perspective, centroid) x: f32 };
fn pcg3(v_: vec3u) -> vec3u {
  var v = v_ * 1664525u + 1013904223u;
  v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y; v ^= v >> vec3u(16u);
  v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y; return v;
}
fn r01(v: vec3u) -> vec3f { return vec3f(v >> vec3u(8u)) / 16777216.; }
@vertex fn vsGrass(@builtin(vertex_index) vi: u32, @location(0) p: vec3f, @location(1) n_: vec4f) -> RO {
  var o: RO; o.cp = vec4f(0., 0., -1., 1.); o.c = vec3f(0.); o.x = 0.;
  let k = vi >> 3u; let corner = vi & 7u;
  let det = sqrt(g.mis.z); let dc = distance(p, g.cam.xyz); // grass is cheap: react mildly to the detail scale
  let keep = 1. / (1. + pow(dc / (GHALF * det), 2.)) * ss(GRANGE * det, GRANGE * det * .75, dc);
  if (n_.w < .5 || f32(k) >= GBLADES * keep) { return o; }
  let n = normalize(n_.xyz);
  let gm = textureSampleLevel(tM, sM, p.xz / ${KS * CHK}., 0.);
  let rg = region(p.xz);
  let patch_ = textureSampleLevel(tD, sR, p.xz * .023, 3.).a; // thick and thin, tall and short patches
  let cover = grassCover(rg, p.y, n.y, gm.a);
  let stand = sat(GBLADES * keep * cover * mix(.55, 1., ss(.35, .6, patch_)) - f32(k)); // the last blade grows in, so none pop
  if (stand <= 0.) { return o; }
  let seed = vec3u(bitcast<u32>(p.x), bitcast<u32>(p.z), k);
  let a = r01(pcg3(seed)); let b = r01(pcg3(seed + vec3u(7u, 13u, 977u)));
  let off = (a.xy - .5) * 1.0;
  let root = p + vec3f(off.x, -(n.x * off.x + n.z * off.y) / n.y - .03, off.y);
  let t = array<f32, 4>(0., .35, .68, 1.)[corner >> 1u];
  let sd = select(f32(corner & 1u) * 2. - 1., 0., corner == 6u);
  var hgt = mix(.15, .42, b.x * b.x * .6 + a.z * .4) * mix(.65, 1.35, ss(.3, .65, patch_)) * (.45 + .55 * cover) * stand;
  hgt *= mix(.36, 1., sat((n_.w - .55) / .45)); // cropped by birds
  let thin = sqrt(keep);
  var wet = 0.; var snow = 0.;
  if (g.rc.w + g.ro.w > .002) { let ex = rainAt(root + vec3f(0., .3, 0.)); wet = g.rc.w * ex; snow = snowAt(p.y, n.y, textureSampleLevel(tD, sR, p.zx * .031, 2.).a) * ex; hgt *= 1. - .5 * snow; }
  let wid = .0078 * GWIDTH * (.75 + .5 * b.y) / max(thin, .16) * stand;
  // leaning its own way, pushed by travelling gusts, and parted around the player's feet
  let ya = b.z * 6.2832;
  let tm = g.cam.w;
  let gust = textureSampleLevel(tD, sR, (root.xz - g.wnd.zw) * .011, 2.).a; let str = length(g.wnd.xy);
  var lean = vec2f(cos(ya), sin(ya)) * mix(.12, .62, a.z)
    + g.wnd.xy * (.12 + ss(.35, .7, gust) * .85 + .10 * sin(tm * (2.2 + 1.8 * str) + root.x * 2.3 + root.z * 1.7 + b.y * 4.));
  let dv = root.xz - g.cam.xz; let dl = max(length(dv), .01);
  let foot = ss(.95, .25, dl) * ss(2.6, 2., g.cam.y - root.y) * step(root.y, g.cam.y);
  lean += dv / dl * foot * 1.1; hgt *= 1. - .45 * foot;
  let bl = min(length(lean), 1.15); let ld = lean / max(length(lean), .001);
  let w0 = root + vec3f(ld.x * bl * t * t, t * (1. - .42 * bl * bl * t), ld.y * bl * t * t) * hgt;
  // thinned-out distant blades turn their flat side to the camera
  let V = normalize(g.cam.xyz - root);
  let fa = ya + 1.1 * (a.x - .5) + 1.57;
  let sdir = normalize(mix(vec2f(cos(fa), sin(fa)), normalize(vec2f(-V.z, V.x) + vec2f(1e-4, 0.)) * sign(a.y - .5), ss(6., 24., dc) * .8) + vec2f(1e-4, 0.));
  let w = w0 + vec3f(sdir.x, 0., sdir.y) * sd * wid * (1. - .55 * t * t);

  let Bh = textureSampleLevel(tD, sR, root.xz * .43, 3.).b; let Cc = textureSampleLevel(tD, sR, root.xz * 1.9, 4.).a;
  let Ac = textureSampleLevel(tD, sR, root.xz * .1, 1.).a;
  let base = meadowCol(rg, n.y, gm.a, gm.b * ss(1.2, 3.2, p.y), Ac, Bh, Cc);
  let straw = ss(.90, 1.05, b.y + (1. - gm.a) * .16) * .6; // dead blades, more of them on dry ground
  let hue = mix(vec3f(1.), mix(vec3f(1.22, 1.06, .85), vec3f(.82, .98, 1.02), a.x), .8) * (.82 + .36 * b.z);
  let up = t * ss(0., .2, hgt);
  let alb = mix(mix(base * hue, vec3f(dot(base, vec3f(.5))) * vec3f(1.75, 1.45, .80), straw) * mix(.42, 1.38, up) * (1. - .12 * wet), vec3f(.80, .86, .93), snow * (.35 + .6 * t));
  let gn = normalize(vec3f(sdir.y, 0., -sdir.x)); // blade face
  let N = normalize(n + gn * sign(dot(gn, V)) * .35 + vec3f(ld.x, 0., ld.y) * bl * .25);
  let L = g.sun.xyz;
  let v1 = vol(w + n * 1.5); let v2 = vol(w + n * 4.5);
  let ao = (sat((v1.r - .5) * 8.) * .55 + sat((v2.r - .5) * 2.7) * .45) * mix(.45, 1., t);
  let z = zone(w);
  let E = sunE(w.y, z) * shadow4(w + n * .35) * mix(.5, 1., t); // self-shadowing towards the roots
  let dl_ = E * sat(dot(N, L) * .82 + .18) * .93 + amb(w, N, v1.g, z) * ao;
  var c = alb * dl_ + alb * .45 * dot(dl_, vec3f(.1, .5, .5));
  c += E * alb * (.22 * sat(-dot(gn * sign(dot(gn, V)), L)) + .8 * pow(sat(-dot(V, L)), 4.)) * t; // light through the blade
  c += E * pow(sat(dot(N, normalize(V + L))), 18.) * (.05 + .22 * wet) * t;
  c += lamps(w, N, V, alb, .1);
  o.cp = g.vp * vec4f(w, 1.); o.c = fin(fog(c, w, z)).rgb; o.x = sd;
  return o;
}
@fragment fn fsGrass(i: RO) -> @location(0) vec4f { return fin(i.c * (.86 + .14 * min(abs(i.x), 1.))); }
`;

// ---------------------------------------------------------------- leaves (kelp, grasses, ground cover)
export const W_LEAF = S_B + /*wgsl*/`
override ROWS: f32 = 7.;
override FAR: f32 = 150.;
struct LI { @location(0) a: vec4f, @location(1) b: vec4f, @location(2) c: vec4f };
struct LO { @builtin(position) cp: vec4f, @location(0) wp: vec3f, @location(1) n: vec3f, @location(2) uv: vec2f,
  @location(3) @interpolate(flat) col: vec3f, @location(4) @interpolate(flat) pr: vec4f,
  @location(5) @interpolate(flat) sd: vec2f, @location(6) @interpolate(flat) spc: vec3f };
fn sway(p: vec2f, h: f32, t: f32) -> vec2f {
  let ph = dot(p, vec2f(.031, .017));
  let a = .024 * pow(max(h, 0.), 1.25);
  return a * (vec2f(sin(t * .5 + ph + h * .09), cos(t * .37 + ph * 1.3 + h * .07)) + .35 * vec2f(sin(t * 1.3 + ph * 3. + h * .3), cos(t * 1.1 + ph * 2. + h * .23)));
}
fn shape2(v: f32) -> f32 { return sin(3.14159 * sat(v)); }
fn pal(h: f32) -> vec3f {
  if (h < .3) { return vec3f(1., .62, .08); }
  if (h < .6) { return vec3f(.12, 1., .22); }
  if (h < .8) { return vec3f(.2, .85, 1.); }
  return vec3f(1., .3, .8);
}
@vertex fn vs(@builtin(vertex_index) vi: u32, i: LI) -> LO {
  var o: LO;
  let u = f32(vi & 1u) * 2. - 1.; let v = sin(f32(vi >> 1u) / (ROWS - 1.) * 1.5708);
  let ty = i32(i.c.x * 255. + .5); let s1 = i.c.y; let s2 = i.c.z;
  let t = g.cam.w;
  let len = i.a.w; let hA = i.b.w;
  let cy = cos(i.b.x); let sy = sin(i.b.x); let ct = cos(i.b.y); let st = sin(i.b.y);
  let d = vec3f(st * cy, ct, st * sy); let pe = vec3f(ct * cy, -st, ct * sy); let sd = vec3f(-sy, 0., cy);
  // per type: x sparkle prob, y translucency, z iridescence, w emissive
  var col = vec3f(0.); var pr = vec4f(0.); var spc = vec3f(0.); var shp = vec2f(.75, .7); var wav = 1.; var fls = 1.;
  let hsel = hs(s1 * 13.7 + s2 * 71.3);
  switch ty {
    case 0 { col = mix(vec3f(.11, .125, .022), vec3f(.04, .10, .04), s1); col = mix(col, vec3f(.25, .17, .025), step(.72, s2)); pr = vec4f(.24, .9, 0., 0.); spc = pal(hsel * .72); shp = vec2f(.5, .32); wav = 1.9; }
    case 1 { col = vec3f(.10, .11, .035); pr = vec4f(0., .2, 0., 0.); shp = vec2f(.05, .1); wav = .3; fls = .3; }
    case 2 { col = mix(vec3f(.05, .20, .16), vec3f(.12, .26, .22), s1); col = mix(col, vec3f(.30, .14, .24), step(.85, s2)); pr = vec4f(.05, 1.0, .25, 0.); spc = vec3f(.6, 1., .9); shp = vec2f(.45, .35); wav = 2.2; }
    case 3 { col = mix(vec3f(.02, .05, .065), vec3f(.05, .03, .08), s1); col = mix(col, vec3f(.09, .03, .09), step(.8, s2)); pr = vec4f(.2, .85, .55, .02); spc = mix(vec3f(.5, .35, 1.), vec3f(.2, 1., .7), step(.6, hsel)); shp = vec2f(.7, .6); wav = 2.4; }
    case 4 { col = mix(vec3f(.30, .15, .02), vec3f(.42, .25, .04), s1); pr = vec4f(.2, 1., .1, 0.); spc = vec3f(1., .85, .5); shp = vec2f(.5, .4); wav = 1.8; }
    case 5 { col = mix(vec3f(.85, .05, .40), vec3f(.60, .10, .80), step(.7, s1)); col = mix(col, vec3f(.95, .25, .55), step(.75, s2)); pr = vec4f(.22, .8, 0., .30); spc = vec3f(1., .35, .8); shp = vec2f(.6, .6); fls = 2.; }
    case 6 { col = mix(vec3f(.80, .16, .16), vec3f(.92, .36, .42), s1); pr = vec4f(.06, 1., 0., .10); spc = vec3f(1., .5, .5); shp = vec2f(.4, .3); wav = 2.; }
    default { col = mix(vec3f(.05, .40, .36), vec3f(.10, .52, .58), s1); pr = vec4f(.1, .9, .2, .04); spc = vec3f(.3, 1., .9); shp = vec2f(.6, .5); }
  }
  pr.x = step(hs(s1 * 91.7 + s2 * 37.1 + i.b.x), pr.x);
  let k = (i.c.w - .3) * 2.0 + sin(t * (.8 + s1) * fls + s2 * 40. + hA * .25) * .10 * fls;
  let wph = v * (3. + 5. * s2) + s1 * 30. + t * 1.1;
  let wv = sin(wph) * .12 * wav;
  let kq = k * 1.7; let ka = select(kq, .06, abs(kq) < .06);
  let sK = sin(ka * v); let cK = cos(ka * v);
  let c = i.a.xyz + len * (d * (sK / ka) + pe * ((1. - cK) / ka + wv * v));
  let sl = sK + wv + cos(wph) * .10 * wav * v * (3. + 5. * s2);
  let N = normalize(pe * cK - d * sl); let T0 = normalize(d * cK + pe * sl);
  let tw = (s1 - .5) * 2.4 * v + sin(t * .9 + s2 * 20.) * .25 * v;
  let S = sd * cos(tw) + N * sin(tw); let N2 = N * cos(tw) - sd * sin(tw);
  let shape = pow(max(sin(3.14159 * pow(v, shp.x)), 0.), shp.y);
  let shp_ = g.res.x == 0.;
  let cd = distance(i.a.xyz, g.cam.xyz); let far = FAR * g.mis.z;
  let nearK = select(1. - ss(26., 40., cd), 0., shp_);
  let farK = select((1. - ss(far * .8, far, cd)) * ss(.6, 2.2, distance(c, g.cam.xyz)) * ss(len * 1.1 + .5, len * 2.2 + 1.2, distance(i.a.xyz + d * (len * .5), g.cam.xyz)), 1., shp_);
  let ruf = sin(v * 10. + s2 * 30. + t * .6) * i.b.z * .36 * u * shape2(v) * nearK;
  var p = c + S * (u * farK * select(i.b.z * .5 * shape, select(max(i.b.z * .5, .09) * shape, 0., ty == 1), shp_));
  p += N2 * ruf;
  let sw = sway(i.a.xz, hA + (p.y - i.a.y), t);
  p.x += sw.x; p.z += sw.y;
  o.cp = g.vp * vec4f(p, 1.); o.wp = p; o.n = normalize(N2 + S * u * .55 - T0 * cos(v * 10. + s2 * 30. + t * .6) * u * .7 * nearK); o.uv = vec2f(u, v);
  o.col = col; o.pr = pr; o.sd = vec2f(s1, s2); o.spc = spc;
  return o;
}
struct GO { @builtin(position) cp: vec4f, @location(0) uv: vec2f, @location(1) @interpolate(flat) col: vec3f };
@vertex fn vsGl(@builtin(vertex_index) vi: u32, @location(0) a: vec4f, @location(1) b: vec4f) -> GO {
  var o: GO; let q = vec2f(f32(vi & 1u), f32(vi >> 1u)) * 2. - 1.; let t = g.cam.w;
  var p = a.xyz; let sw = sway(a.xz, a.w, t); p.x += sw.x; p.z += sw.y;
  p += .1 * vec3f(sin(t * .7 + b.x * 50.), sin(t * .9 + b.x * 70.), cos(t * .8 + b.x * 90.));
  let d = length(p - g.cam.xyz);
  let far = 80. * g.mis.z; // drawn as far as this (main.js); they fade out before it
  if (d > far || dot(p - g.cam.xyz, g.fwd.xyz) < -1.) { o.cp = vec4f(0., 0., 2., 1.); return o; }
  let tw = pow(.5 + .5 * sin(t * (.35 + .9 * hs(b.x)) + b.x * 100.), 4.);
  let sz = min(max(b.z, d * .0026), d * .0045);
  let w = p + (g.right.xyz * q.x + g.up.xyz * q.y) * sz;
  o.cp = g.vp * vec4f(w, 1.); o.uv = q;
  let z = zone(p);
  let lit = .3 + 1.8 * shadow1(p) * sunE(p.y, z).g;
  let e = b.z / sz;
  o.col = pal(b.y) * (.12 + tw * 1.7) * lit * e * e * exp(-SIG.g * d) * ss(.4, 1.5, d) * (1. - ss(far * .7, far, d)) * 17.;
  return o;
}
@fragment fn fsGl(i: GO) -> @location(0) vec4f {
  let r = dot(i.uv, i.uv);
  return vec4f(min(i.col * exp(-r * 7.) * (1. - ss(.7, 1., r)), vec3f(10.)), 0.);
}
@fragment fn fs(i: LO, @builtin(front_facing) ff: bool) -> @location(0) vec4f {
  let dist = length(i.wp - g.cam.xyz);
  let ca = caus2(i.wp, dist);
  var n = normalize(i.n); if (!ff) { n = -n; }
  let V = normalize(g.cam.xyz - i.wp); let L = g.sun.xyz;
  let z = zone(i.wp);
  let lt = textureSample(tD, sR, vec2f(i.uv.x * .13 + i.sd.x * 3.7, i.uv.y * .8 + i.sd.y * 5.3));
  let vv = vol(i.wp + vec3f(0., .8, 0.));
  let E = sunE(i.wp.y, z) * shadow1(i.wp + L * .3);
  let ndl = dot(n, L);
  var alb = i.col * (.72 + .28 * ss(0., .25, abs(i.uv.x))) * mix(.5, 1.12, i.uv.y) * (1. - .45 * ss(30., 8., dist) * ss(.6, 1., sin(i.uv.y * 40. - abs(i.uv.x) * 7. + i.sd.x * 40.))) * (.58 + .42 * ss(0., .13, abs(i.uv.x))) * (.5 + 1.0 * lt.b) * (.65 + .7 * lt.a);
  let ndv = sat(dot(n, V));
  let ir = .5 + .5 * cos(TAU * (vec3f(0., .33, .67) + ndv * 1.1 + i.sd.x * .22 + i.uv.y * .5 + .55));
  alb = mix(alb, alb * .5 + ir * vec3f(.15, .13, .30), i.pr.z * (1. - ndv) * .8);
  let tr = (max(-ndl, 0.) * .85 + .15) * i.pr.y;
  let trc = alb * mix(vec3f(1.), vec3f(1.5, 1.4, .75), sat(i.pr.y) * (1. - i.pr.z));
  let aov = sat((vv.r - .5) * 6.) * mix(.4, 1., i.uv.y);
  let am = (amb(i.wp, n, vv.g, z) + amb(i.wp, -n, vv.g, z) * i.pr.y * .55 * vec3f(1.1, 1.15, .7) + side(i.wp, n, sat((vv.r - .5) * 4.), z) * .6) * (.3 + .7 * aov);
  var c = E * (.06 + ca * 1.5) * (alb * max(ndl, 0.) + trc * tr) + alb * am;
  let H = normalize(V + L);
  c += E * (pow(sat(dot(n, H)), 40.) * (.45 + ir * i.pr.z * 2.) + pow(sat(dot(n, H)), 9.) * .07) + am * ir * i.pr.z * pow(1. - ndv, 3.) * 1.5;
  c += E * trc * i.pr.y * pow(sat(dot(-V, L)), 3.) * 1.2;
  c += alb * i.pr.w * (.5 + 3. * dot(am + E * .3, vec3f(.1, .5, .5)));
  // sparkle: whole-leaf glints that twinkle slowly
  let tw = pow(.5 + .5 * sin(g.cam.w * (.5 + i.sd.y * 1.4) + i.sd.x * 90.), 5.);
  let m = ss(.2, .0, abs(i.uv.y - (.35 + .45 * i.sd.y))) * (1. - i.uv.x * i.uv.x);
  let lit = .35 + E.g * 1.2;
  c += i.spc * i.pr.x * (.1 + tw) * m * lit * .6;
  return fin(fog(c, i.wp, z));
}
`;

// ---------------------------------------------------------------- fish + mantas
export const W_ANIM = S_B + /*wgsl*/`
struct VI { @location(0) p: vec3f, @location(1) n: vec4f, @location(2) a: vec4f, @location(3) b: vec4f };
struct VO { @builtin(position) cp: vec4f, @location(0) wp: vec3f, @location(1) n: vec3f, @location(2) op: vec3f, @location(3) @interpolate(flat) sd: f32, @location(4) lt: f32 };
struct VS { @builtin(position) cp: vec4f, @location(0) wp: vec3f, @location(1) n: vec3f, @location(2) op: vec3f, @location(3) @interpolate(flat) sd: f32, @location(4) tip: f32 };
// Fish, sharks and dolphins (src/world/fish.js) follow ovals: position and axes on one. ta angle, kz how narrow the oval
// is, the path rises and falls by bob, nb times a round
struct Frame { P: vec3f, T: vec3f, S: vec3f, U: vec3f };
fn oval(a: vec4f, ta: f32, dir: f32, kz: f32, bob: f32, nb: f32, ph: f32, bank: f32) -> Frame {
  let R = a.w; var f: Frame;
  f.P = a.xyz + vec3f(R * cos(ta), bob * sin(nb * ta + ph), R * kz * sin(ta));
  f.T = normalize(vec3f(-R * sin(ta), nb * bob * cos(nb * ta + ph), R * kz * cos(ta))) * dir;
  let S = normalize(cross(vec3f(0., 1., 0.), f.T)); let U = cross(f.T, S); let b = -bank * dir;
  f.S = S * cos(b) + U * sin(b); f.U = U * cos(b) - S * sin(b);
  return f;
}
// the body bends in a wave that runs from head to tail. w: phase, waves per unit, reach of the tail, where the bend starts
// L length behind that; up: the wave is up and down; pec: the paired fins' root, stroke and phase
fn wob(x: f32, w: vec4f, L: f32) -> f32 { let e = sat((w.w - x) / L); return w.z * (.06 + .94 * e * e) * sin(w.x + w.y * x); }
fn swim(i: VI, f: Frame, sz: f32, sd: f32, w: vec4f, L: f32, up: bool, pec: vec3f) -> VS {
  var o: VS; var l = i.p; var n = i.n.xyz;
  if (pec.y > 0. && i.n.w > .51) { // rowing paired fins
    let r = max(abs(l.z) - pec.x, 0.); l.x -= r * pec.y * (.5 + .5 * cos(pec.z)); l.y += r * pec.y * sin(pec.z) * .8;
  }
  let d = wob(l.x, w, L); let sl = (wob(l.x + .01, w, L) - d) / .01;
  if (up) { l.y += d; n = normalize(vec3f(n.x - sl * n.y, n.y, n.z)); } else { l.z += d; n = normalize(vec3f(n.x - sl * n.z, n.y, n.z)); }
  let p = f.P + (f.T * l.x + f.U * l.y + f.S * l.z) * sz;
  o.cp = g.vp * vec4f(p, 1.); o.wp = p; o.n = f.T * n.x + f.U * n.y + f.S * n.z; o.op = i.p; o.sd = sd; o.tip = i.n.w;
  return o;
}
fn school(i: VI, w: vec4f, L: f32, pec: vec3f) -> VS {
  let s = i.b.x; let h = vec3f(hs(s), hs(s + .37), hs(s + .71)); let R = i.a.w; let t = g.cam.w;
  let ta = t * i.b.y + i.b.w * 6.3 + (h.x - .5) * (26. / R);
  var f = oval(i.a, ta, sign(i.b.y), .6, 2.2, 3., i.b.w * 17., 0.);
  let off = f.S * ((h.y - .5) * 5. + sin(t * .6 + s * 40.) * .5) + f.U * ((h.z - .5) * 3.2 + cos(t * .5 + s * 31.) * .4);
  f.P += off;
  return swim(i, f, i.b.z * (.75 + .5 * h.z), s, w + vec4f(s * 50., 0., 0., 0.), L, false, pec + vec3f(0., 0., s * 70.));
}
fn solo(i: VI, w: vec4f, L: f32, bob: f32, nb: f32, up: bool, bank: f32, pec: vec3f) -> VS {
  var f = oval(i.a, g.cam.w * i.b.y + i.b.x, sign(i.b.y), .7, bob, nb, i.b.w * 6., bank); var k = w + vec4f(i.b.w * 20., 0., 0., 0.);
  if (i.a.w < 0.) { // after somebody (game/sharks.js): b holds yaw and pitch, and the radius how far into a lunge it is
    f.P = i.a.xyz; f.T = vec3f(cos(i.b.x) * cos(i.b.y), sin(i.b.y), sin(i.b.x) * cos(i.b.y));
    f.S = normalize(cross(vec3f(0., 1., 0.), f.T)); f.U = cross(f.T, f.S); k.z *= 1.25 + .5 * (-1. - i.a.w);
  }
  return swim(i, f, i.b.z, i.b.w, k, L, up, pec);
}
@vertex fn vsFish(i: VI) -> VS { let t = g.cam.w; return school(i, vec4f(t * 11., 6., .075, .30), .85, vec3f(.055, .55, t * 5.)); }
@vertex fn vsReef(i: VI) -> VS { let t = g.cam.w; return school(i, vec4f(t * 6.5, 4., .050, .10), .60, vec3f(.055, .9, t * 8.)); }
@vertex fn vsBox(i: VI) -> VS { let t = g.cam.w; return school(i, vec4f(t * 9., 3., .085, -.24), .40, vec3f(.185, 1.1, t * 15.)); } // a stiff box: only the tail bends
@vertex fn vsTuna(i: VI) -> VS { let t = g.cam.w; return solo(i, vec4f(t * 9. * (.9 + .2 * fract(i.b.w * 7.)), 4., .115, .0), .80, 2., 3., false, .12, vec3f(0.)); }
@vertex fn vsBarra(i: VI) -> VS { let t = g.cam.w; return solo(i, vec4f(t * 5.5 * (.9 + .2 * fract(i.b.w * 7.)), 4., .100, .20), 1.10, 1.6, 2., false, .06, vec3f(0.)); }
@vertex fn vsShark(i: VI) -> VS { return solo(i, vec4f(g.cam.w * 3.4 * (.8 + .4 * i.b.w), 3.4, .135, .45), 1.45, 1.8, 2., false, .14, vec3f(0.)); }
@vertex fn vsDolphin(i: VI) -> VS { return solo(i, vec4f(g.cam.w * 4.2 * (.9 + .2 * fract(i.b.w * 7.)), 2.2, .150, .35), 1.45, 2.5, 2., true, .16, vec3f(0.)); }

fn scaly(p: vec2f) -> f32 { // rows of overlapping scales (or small feathers): 1 in the middle -> 0 along their edges
  let r = floor(p.y); let f = vec2f(fract(p.x + .5 * (r - 2. * floor(r * .5))) - .5, fract(p.y));
  return 1. - ss(.62, .98, length(vec2f(f.x * 1.75, f.y)));
}
fn lineAt(d: f32, w: f32) -> f32 { return ss(w, w * .35, abs(d)); }
fn eyeTint(alb: vec3f, c: f32, iris: vec3f, pupil: f32) -> vec3f { // c: part code, -64 rim -> -127 pupil
  let r = (-c - 64.) / 63.; let e = mix(iris * (.55 + .6 * r), vec3f(.008), max(ss(pupil, pupil + .10, r), ss(.14, .02, r) * .8));
  return mix(alb, e, step(c, -63.));
}
fn seaShade(i: VS, alb: vec3f, gloss: f32, sheen: f32, thin: f32) -> vec4f {
  let L = g.sun.xyz; let V = normalize(g.cam.xyz - i.wp); var n = normalize(i.n); if (dot(n, V) < 0.) { n = -n; }
  let z = zone(i.wp); let vv = vol(i.wp); let dist = length(i.wp - g.cam.xyz); let ca = caus(i.wp, dist);
  let E = sunE(i.wp.y, z) * shadow4(i.wp + n * .2); let wet = step(-63., i.tip * 127.);
  var c = alb * (E * (sat(dot(n, L)) + thin * .4 * sat(dot(-n, L))) * (.3 + ca) + amb(i.wp, n, vv.g, z) * 1.2 + side(i.wp, n, 1., z) * .5);
  let R = reflect(-V, n); let fr = .25 + .75 * pow(1. - sat(dot(n, V)), 3.);
  c += alb * sheen * fr * (amb(i.wp, R, vv.g, z) * 1.6 + E * pow(sat(dot(R, L)), 8.) * 1.4);          // silvery flanks mirror the water
  c += E * pow(sat(dot(n, normalize(V + L))), mix(160., 34., wet)) * mix(2.5, gloss, wet) * (.3 + ca);
  return fin(fog(c, i.wp, z));
}
// c part code, body 1 on the body, u place across the fin rays, fade 1 close by -> 0 where fine detail would shimmer
struct Fish { c: f32, body: f32, u: f32, fade: f32, mot: f32 };
fn fishAt(i: VS) -> Fish {
  let c = i.tip * 127.; let w = fwidth(i.op.x) + fwidth(i.op.y);
  return Fish(c, step(abs(c), 1.2), select((c - 2.) / 60., (c - 66.) / 60., c > 64.), ss(.030, .006, w), textureSample(tD, sR, i.op.xz * 2.5 + i.sd).a);
}
fn finRays(alb: vec3f, k: Fish, n: f32, dark: f32) -> vec3f { return alb * mix(1., mix(1., dark, ss(.35, -.75, cos(TAU * k.u * n))), step(1.6, k.c) * k.fade); }
// gill cover: its edge bulges back by b at height y0
fn gill(p: vec3f, x: f32, b: f32, y0: f32, h: f32) -> f32 { let q = (p.y - y0) / h; return lineAt(p.x - x + b * (1. - q * q), .008) * ss(1.05, .8, abs(q)); }

@fragment fn fsFish(i: VS) -> @location(0) vec4f {
  // blue-backed fusilier with a yellow stripe
  let k = fishAt(i); let p = i.op; let s = scaly(p.xy * vec2f(-30., 34.) + vec2f(0., 40.));
  let hue = fract(i.sd * 7.7);
  var alb = mix(vec3f(.86, .90, .92), vec3f(.36, .60, .78), ss(-.07, .02, p.y)); alb = mix(alb, vec3f(.04, .16, .38), ss(.045, .10, p.y));
  alb = mix(alb, vec3f(1., .78, .10), lineAt(p.y - .045 + .02 * p.x, .026) * ss(.46, .36, p.x) * mix(.45, 1., step(.4, hue)));
  alb *= mix(1., .78 + .30 * s, k.fade * k.body * ss(.33, .27, p.x));
  alb = mix(alb, alb * .30, (gill(p, .300, .045, -.005, .085) + lineAt(p.y + .014 + (.5 - p.x) * .10, .006) * ss(.438, .448, p.x)) * k.body * k.fade);
  alb = mix(alb, mix(vec3f(.50, .62, .68), vec3f(.90, .74, .16), .7 * ss(-.40, -.46, p.x)), step(1.6, k.c)); alb = finRays(alb, k, 9., .62);
  alb = mix(alb, vec3f(.03, .05, .10), ss(.135, .165, abs(p.y)) * ss(-.47, -.50, p.x));
  return seaShade(i, eyeTint(alb, k.c, vec3f(.85, .82, .60), .42), .9, .9 * k.body, 1. - k.body);
}
@fragment fn fsIdol(i: VS) -> @location(0) vec4f {
  let k = fishAt(i); let p = i.op; let x = p.x; let y = p.y; let s = scaly(p.xy * vec2f(-38., 42.) + vec2f(0., 40.));
  let white = vec3f(.96, .95, .88); let black = vec3f(.016, .016, .022);
  var alb = mix(white, vec3f(1., .78, .10), ss(.06, -.06, x) * ss(.26, .05, y) + ss(-.13, -.16, x));
  alb = mix(alb, vec3f(1., .48, .06), ss(.385, .41, x) * ss(-.030, .0, y));                                            // saddle on the snout
  alb = mix(alb, black, ss(.135, .150, x + .05 * y) * ss(.335, .318, x - .06 * y));                                    // band through the eye
  alb = mix(alb, black, ss(-.135, -.150, x - .05 * y) * ss(-.325, -.310, x) * ss(.42, .38, y)); alb = mix(alb, black, ss(-.375, -.39, x) * ss(.30, .24, abs(y)));
  alb = mix(alb, white, ss(.34, .40, y) * step(1.6, k.c)); alb = mix(alb, white, ss(-.500, -.520, x) * ss(.30, .24, abs(y)));
  alb = mix(alb, black, ss(.47, .50, x) * .85); alb = mix(alb, black, lineAt(y + .018 + (.54 - x) * .08, .005) * ss(.505, .515, x) * k.body);
  alb *= mix(1., .84 + .22 * s, k.fade * k.body * ss(.30, .24, x));
  alb = mix(alb, alb * .4 + vec3f(.05, .05, .06), gill(p, .200, .040, -.05, .13) * k.body * k.fade); alb = finRays(alb, k, 16., .72);
  return seaShade(i, eyeTint(alb, k.c, vec3f(.10, .08, .07), .35), .6, .25 * k.body, 1. - k.body);
}
@fragment fn fsButterfly(i: VS) -> @location(0) vec4f {
  let k = fishAt(i); let p = i.op; let x = p.x; let y = p.y; let s = scaly(p.xy * vec2f(-34., 38.) + vec2f(0., 40.));
  let black = vec3f(.016, .016, .022);
  var alb = mix(vec3f(1., .80, .08), vec3f(.97, .95, .86), ss(.13, .25, x + .12 * y));
  alb *= 1. - .30 * lineAt(fract((x - abs(y) * .55) * 15.) - .5, .16) * ss(.22, .15, x) * k.body;                      // thin chevrons
  alb = mix(alb, black, ss(.030, .022, abs(x - .283 + .10 * abs(y))));                                                 // bar through the eye
  let d = length(vec2f(x + .165, (y - .115) * 1.1));
  alb = mix(alb, vec3f(.96, .96, .92), ss(.070, .062, d)); alb = mix(alb, black, ss(.050, .042, d));
  let m = step(1.6, k.c) * step(k.c, 64.);
  alb = mix(alb, vec3f(1., .62, .06), m * ss(.24, .30, abs(y))); alb = mix(alb, black, m * lineAt(abs(y) - .315, .010) * ss(-.05, -.10, x));
  alb = mix(alb, black, lineAt(x + .440, .012) * m); alb = mix(alb, vec3f(.92, .94, .92), ss(-.455, -.47, x) * m);
  alb *= mix(1., .82 + .25 * s, k.fade * k.body * ss(.27, .22, x));
  alb = mix(alb, alb * .4, (gill(p, .205, .040, -.04, .12) + lineAt(y + .020 + (.42 - x) * .10, .005) * ss(.388, .396, x)) * k.body * k.fade); alb = finRays(alb, k, 15., .74);
  alb = mix(alb, mix(alb, vec3f(.92, .92, .86), .6), step(65., k.c));
  return seaShade(i, eyeTint(alb, k.c, vec3f(.12, .09, .05), .35), .6, .25 * k.body, 1. - k.body);
}
// boxfish: a yellow-brown one with dark-ringed pale spots and a dark blue one with bright spots
fn boxSkin(i: VS, k: Fish, base: vec3f, spot: vec3f, ring: vec3f, lips: vec3f, sc: f32) -> vec3f {
  let p = i.op; let q = select(p.xy, p.xz + vec2f(0., 7.), abs(normalize(i.n).y) > .75 && k.body > .5);
  let v = vor(q * sc + vec2f(i.sd * 9., select(0., 31., p.z < 0.))); let e = fwidth(p.x) * sc + .02;
  let hex = vor(p.xy * 9. + vec2f(3., select(0., 17., p.z < 0.)));
  var a = base * (1. - .28 * ss(.10, .0, hex.y - hex.x) * k.body);                                                     // plates of the armour
  let on = ss(.33, .28, p.x) * ss(-.32, -.28, p.x) * k.body;
  a = mix(a, ring, ss(.30 + e, .26, v.x) * on); a = mix(a, spot, ss(.21 + e, .18, v.x) * on);
  a = mix(a, lips, ss(.355, .385, p.x) * .85); a = mix(a, vec3f(.02), lineAt(p.y + .020, .006) * ss(.398, .404, p.x));
  a = mix(a, mix(base, lips, .45), step(1.6, k.c)); return finRays(a, k, 8., .60);
}
@fragment fn fsBoxBrown(i: VS) -> @location(0) vec4f {
  let k = fishAt(i);
  let a = boxSkin(i, k, mix(vec3f(.95, .62, .10), vec3f(.60, .34, .07), ss(-.1, .22, i.op.y)), vec3f(.97, .93, .80), vec3f(.15, .08, .03), vec3f(.85, .55, .30), 13.);
  return seaShade(i, eyeTint(a, k.c, vec3f(.95, .80, .35), .40), .7, 0., 1. - k.body);
}
@fragment fn fsBoxBlue(i: VS) -> @location(0) vec4f {
  let k = fishAt(i);
  let a = boxSkin(i, k, mix(vec3f(.05, .13, .42), vec3f(.02, .05, .20), ss(-.1, .22, i.op.y)), vec3f(.62, .88, 1.), vec3f(.01, .02, .07), vec3f(.95, .62, .12), 11.);
  return seaShade(i, eyeTint(a, k.c, vec3f(.95, .78, .30), .40), .7, 0., 1. - k.body);
}
@fragment fn fsTuna(i: VS) -> @location(0) vec4f {
  let k = fishAt(i); let p = i.op; let y = p.y / (.02 + .13 * ss(-.62, -.05, p.x) * ss(.74, .40, p.x));
  var alb = mix(vec3f(.88, .90, .92), vec3f(.60, .68, .74), ss(-.5, .15, y));
  alb *= 1. - .16 * ss(.2, .8, sin(p.x * 70. + p.y * 30.)) * ss(.1, -.2, y) * k.fade;
  alb = mix(alb, vec3f(1., .76, .16), lineAt(y - .30, .20) * .75 * ss(.60, .45, p.x)); alb = mix(alb, vec3f(.015, .05, .16), ss(.34, .58, y));
  alb = mix(alb, vec3f(.10, .16, .28), ss(.48, .62, p.x) * ss(-.2, .3, y) * .8);
  alb = mix(alb, alb * .30, (gill(p, .420, .060, .0, .10) + lineAt(p.y + .018 + (.70 - p.x) * .30, .007) * ss(.600, .612, p.x)) * k.body);
  let fi = step(1.6, k.c); alb = mix(alb, vec3f(.10, .13, .18), fi); alb = mix(alb, vec3f(1., .78, .10), fi * step(k.c, 64.) * ss(-.03, -.06, p.x) * ss(-.56, -.54, p.x)); alb = finRays(alb, k, 12., .75);
  return seaShade(i, eyeTint(alb, k.c, vec3f(.82, .82, .70), .40), 1.1, .9 * k.body * (1. - .6 * ss(.3, .6, y)), 1. - k.body);
}
fn barraFace(a: vec3f, p: vec3f, k: Fish) -> vec3f {
  // long jaws to below the eye, with teeth, and the gill cover
  let m = p.y + .026 - (.80 - p.x) * .055; let on = ss(.600, .615, p.x) * k.body;
  var c = mix(a, vec3f(.95, .95, .90), step(.55, fract(p.x * 55.)) * ss(.010, .006, abs(m)) * on * k.fade); c = mix(c, vec3f(.03), lineAt(m, .0045) * on);
  return mix(c, c * .35, gill(p, .400, .050, .0, .055) * k.body);
}
@fragment fn fsGreatBarra(i: VS) -> @location(0) vec4f {
  let k = fishAt(i); let p = i.op; let s = scaly(p.xy * vec2f(-60., 70.) + vec2f(0., 40.));
  var alb = mix(vec3f(.90, .92, .92), vec3f(.46, .56, .58), ss(-.02, .03, p.y)); alb = mix(alb, vec3f(.13, .20, .22), ss(.025, .055, p.y));
  alb *= 1. - .35 * ss(.2, .9, sin(p.x * 46.)) * ss(.0, .04, p.y) * step(p.x, .42);                                    // faint bars on the back
  alb *= mix(1., .82 + .25 * s, k.fade * k.body * step(p.x, .42));
  alb = mix(alb, vec3f(.04, .05, .05), ss(.50, .72, k.mot) * ss(.015, -.01, p.y) * step(p.x, .36) * k.body * .9);      // blotches
  let fi = step(1.6, k.c); alb = mix(alb, vec3f(.14, .16, .16), fi); alb = finRays(alb, k, 9., .7); alb = mix(alb, vec3f(.80, .82, .80), fi * ss(-.865, -.885, p.x));
  return seaShade(i, eyeTint(barraFace(alb, p, k), k.c, vec3f(.90, .84, .50), .40), 1., .9 * k.body, 1. - k.body);
}
@fragment fn fsChevronBarra(i: VS) -> @location(0) vec4f {
  let k = fishAt(i); let p = i.op; let s = scaly(p.xy * vec2f(-60., 70.) + vec2f(0., 40.));
  var alb = mix(vec3f(.92, .93, .90), vec3f(.50, .62, .60), ss(-.02, .04, p.y)); alb = mix(alb, vec3f(.15, .24, .23), ss(.03, .06, p.y));
  alb *= mix(1., .84 + .22 * s, k.fade * k.body * step(p.x, .42));
  let ch = abs(fract((p.x + abs(p.y + .004) * 1.1) * 13.) - .5);
  alb = mix(alb, vec3f(.05, .07, .07), ss(.19, .13, ch) * step(p.x, .40) * step(-.62, p.x) * ss(-.066, -.045, p.y) * k.body * .9);
  let fi = step(1.6, k.c); alb = mix(alb, vec3f(.16, .18, .16), fi); alb = mix(alb, vec3f(.98, .80, .16), fi * ss(-.70, -.76, p.x)); alb = finRays(alb, k, 9., .7);
  return seaShade(i, eyeTint(barraFace(alb, p, k), k.c, vec3f(.95, .88, .50), .40), 1., .9 * k.body, 1. - k.body);
}
@fragment fn fsShark(i: VS) -> @location(0) vec4f { return sharkSkin(i, 0.); }
@fragment fn fsWhite(i: VS) -> @location(0) vec4f { return sharkSkin(i, 1.); }
fn sharkSkin(i: VS, W: f32) -> vec4f {
  // blacktip reef shark: grey-brown above, white below and in a streak along the flank, black tips to the fins
  // W 1, great white: slate grey above, meeting the white in a hard ragged line, and only smudges at the fin tips
  let k = fishAt(i); var p = i.op; if (W > .5) { p = vec3f(select(p.x, .6 + (p.x - .6) / 1.35, p.x > .6), p.yz / 1.25); }
  let back = mix(vec3f(.36, .34, .30), vec3f(.15, .17, .19), W); let az = abs(p.z); let up = normalize(i.n).y; let fi = step(1.6, k.c);
  let h = .115 * ss(-.75, .0, p.x) * ss(.86, .55, p.x) + .02; let y = p.y / h + (k.mot - .5) * .22 + up * .25 * (1. - k.body);
  var alb = mix(vec3f(.88, .89, .86), back * (.82 + .36 * k.mot), ss(mix(-.16, -.05, W), mix(.06, .03, W), y + .12 * W - .28 * (1. - W) * ss(.15, -.35, p.x) * ss(-.62, -.45, p.x)));
  alb = mix(alb, mix(vec3f(.86, .87, .85), back, ss(-.2, .3, up)), fi * step(.12, az));
  let v = (k.c - 1.) / 126.; let tip = ss(.60, .74, v + .10 * (k.mot - .5));
  alb = mix(alb, vec3f(.88, .88, .84), fi * ss(.40, .56, v) * step(.2, p.y) * (1. - W)); alb = mix(alb, vec3f(.016, .016, .020), fi * tip * mix(1., .45, W));
  // five gill slits, the mouth's curve under the snout, the nostrils
  let gx = (.375 - p.x + .18 * (p.y + .02) * (p.y + .02) / .01 * .05) / .030; let gs = lineAt(fract(gx) - .5, .20) * step(0., gx) * step(gx, 5.) * ss(.062, .052, abs(p.y + .012)) * step(.05, az);
  let mo = lineAt(p.x - .690 + 9. * az * az, .0075) * ss(.085, .075, az) * step(p.y, .0);
  let no = ss(.011, .006, length(vec2f(p.x - .755, az - .040))) * step(p.y, .012);
  alb = mix(alb, vec3f(.05, .045, .045), max(gs * .75, max(mo, no)) * k.body);
  return seaShade(i, eyeTint(alb, k.c, mix(vec3f(.62, .60, .46), vec3f(.02), W), .62), .55, 0., 0.);
}
@fragment fn fsDolphin(i: VS) -> @location(0) vec4f {
  let k = fishAt(i); let p = i.op; let az = abs(p.z); let up = normalize(i.n).y; let fi = step(1.6, k.c);
  let h = .15 * ss(-.95, -.1, p.x) * ss(1.05, .55, p.x) + .025; let y = p.y / h + (k.mot - .5) * .12;
  var alb = mix(vec3f(.86, .84, .82), vec3f(.34, .38, .43), ss(-.62, -.25, y)); alb = mix(alb, vec3f(.12, .145, .185), ss(.15, .60, y + .25 * ss(.1, .5, p.x) - .2 * ss(-.2, -.7, p.x)));
  alb = mix(alb, vec3f(.12, .145, .185) * (.9 + .2 * k.mot), fi);
  let line = p.y + .034 - ss(.88, .78, p.x) * .012 + (.96 - p.x) * .05;                                                  // the long mouth, curling up at its corner
  alb = mix(alb, vec3f(.05, .05, .06), lineAt(line, .0048) * ss(.770, .782, p.x) * step(.004, az) * k.body);
  alb = mix(alb, vec3f(.14, .16, .20), ss(.030, .012, abs(p.y - .012 - (p.x - .72) * .25)) * ss(.69, .72, p.x) * ss(.84, .80, p.x) * k.body * .8);  // dark streak from eye to beak
  alb = mix(alb, vec3f(.03), ss(.018, .012, length(vec2f((p.x - .655) * 1.5, p.z))) * step(.05, p.y) * k.body);         // blowhole
  return seaShade(i, eyeTint(alb, k.c, vec3f(.10, .07, .05), .3), .95, .12, 0.);
}
// sea turtles: glide on slow ovals, the flippers beat (aux of the vertex: 0.5 + half the weight of the beat)
override SP: f32 = 0.;
fn h2(p: vec2f) -> vec2f { return vec2f(hs(dot(p, vec2f(127.1, 311.7))), hs(dot(p, vec2f(269.5, 183.3)))); }
fn vor(p: vec2f) -> vec3f {
  let i = floor(p); let f = fract(p); var a = 9.; var b = 9.; var id = 0.;
  for (var y = -1; y <= 1; y++) { for (var x = -1; x <= 1; x++) {
    let o = vec2f(f32(x), f32(y)); let r = o + h2(i + o) - f; let d = dot(r, r);
    if (d < a) { b = a; a = d; id = hs(dot(i + o, vec2f(7.3, 17.9))); } else if (d < b) { b = d; }
  } }
  return vec3f(sqrt(vec2f(a, b)), id);
}
@vertex fn vsTurtle(i: VI) -> VS {
  var o: VS;
  let t = g.cam.w; let R = i.a.w; let sz = i.b.z;
  let ta = t * i.b.y + i.b.x;
  let P = i.a.xyz + vec3f(R * cos(ta), 1.5 * sin(2. * ta + i.b.w * 6.), R * .75 * sin(ta));
  let T = normalize(vec3f(-R * sin(ta), 3. * cos(2. * ta + i.b.w * 6.), R * .75 * cos(ta))) * sign(i.b.y);
  var S = normalize(cross(vec3f(0., 1., 0.), T)); var Up = cross(T, S);
  let bank = -.14 * sign(i.b.y);
  let S2 = S * cos(bank) + Up * sin(bank); Up = Up * cos(bank) - S * sin(bank); S = S2;
  let ph = t * (2.6 - .6 * SP * (2. - SP)) + i.b.w * 20.;
  let w = clamp((i.n.w - .5) * 2., 0., 1.) * step(.25, i.n.w);
  var l = i.p;
  // graceful hydrofoil wing stroke with subtle tip flex (no rubber-noodle wrap)
  let stroke = ph - w * .95;
  l.y += sin(stroke) * .36 * w - .025 * sin(ph);
  l.x -= cos(stroke) * .10 * w;
  let wp = P + (T * l.x + Up * l.y + S * l.z) * sz;
  o.cp = g.vp * vec4f(wp, 1.); o.wp = wp; o.n = T * i.n.x + Up * i.n.y + S * i.n.z; o.op = i.p; o.sd = i.b.w; o.tip = i.n.w;
  return o;
}
@fragment fn fsTurtle(i: VS) -> @location(0) vec4f {
  let L = g.sun.xyz; let V = normalize(g.cam.xyz - i.wp);
  var n = normalize(i.n); if (dot(n, V) < 0.) { n = -n; } // the surface normal that faces the viewer, whichever way the mesh winds
  let z = zone(i.wp); let vv = vol(i.wp);
  let dist = length(i.wp - g.cam.xyz); let ca = caus(i.wp, dist);
  let tx = textureSample(tD, sR, i.op.xz * 1.7 + i.sd);
  let tx2 = textureSample(tD, sR, i.op.zy * 3.1 + i.sd * 3.);
  let sk = step(.25, i.tip);
  let eye = ss(.6, .95, -i.tip); let mouth = ss(.2, .5, -i.tip) * (1. - eye);
  let up = ss(-.25, .3, n.y);
  let sc = vor(vec2f(i.op.z, i.op.y + i.op.x) * 30.); let scE = ss(0., .2, sc.y - sc.x);
  var alb = vec3f(0.); var gloss = 30.;
  // anatomical scute coordinates matching meshTurtle: t front->back, u spine->rim
  let Lsh = select(select(1.05, 1.72, SP > .5), .90, SP > 1.5);
  let Wsh = select(select(.58, .56, SP > .5), .48, SP > 1.5);
  let tSh = clamp((Lsh * .5 - i.op.x) / Lsh, 0., 1.);
  let planW = max(Wsh * pow(max(sin(3.14159265 * pow(tSh, .72)), 0.), .6), .05);
  let uSh = clamp(abs(i.op.z) / planW, 0., 1.);
  let vEdge = .31 + .045 * cos((tSh - .05) * 5. * TAU);
  let mEdge = .81;
  var dSeam = 1.; var scId = 0.;
  if (uSh < vEdge) {
    let ft = (tSh - .05) * 5.5; let f = fract(ft);
    dSeam = min(vEdge - uSh, min(f, 1. - f) / 5.5);
    scId = hs(floor(ft) + 11. + i.sd * 17.);
  } else if (uSh < mEdge) {
    let ft = (tSh - .14) * 5.5; let f = fract(ft);
    dSeam = min(min(uSh - vEdge, mEdge - uSh), min(f, 1. - f) / 5.5);
    scId = hs(floor(ft) * 3. + select(23., 41., i.op.z > 0.) + i.sd * 17.);
  } else {
    let ft = tSh * 11.5; let f = fract(ft);
    dSeam = min(uSh - mEdge, min(f, 1. - f) / 11.5);
    scId = hs(floor(ft) * 7. + 59. + i.sd * 17.);
  }
  let scuteSeam = ss(.008, .038, dSeam);
  if (SP < .5) {
    // green: olive-brown shell with crisp anatomical scute seams, radial streaks & subtle dorsal keel
    var shell = mix(vec3f(.62, .50, .20), vec3f(.18, .13, .05), ss(.34, .72, tx.a + .22 * sin(i.op.x * 16. + tx.b * 5.)));
    shell *= .72 + .46 * scId;
    shell = mix(vec3f(.08, .06, .03), shell, .28 + .72 * scuteSeam);
    let belly = vec3f(.80, .70, .40) * (.75 + .3 * tx.a);
    var skin = mix(vec3f(.50, .50, .34), vec3f(.24, .27, .16), ss(.3, .7, tx2.a));
    skin = mix(skin * .58, skin, scE); skin = mix(skin, vec3f(.78, .72, .42), (1. - up) * .55);
    alb = mix(mix(belly, shell, up), skin, sk);
  } else if (SP < 1.5) {
    // leatherback: slate-black rubbery shell with 7 pale-flecked ridges and pink-white belly
    let spots = ss(.72, .80, tx.a * .6 + tx2.a * .5);
    var ridgeHi = 0.;
    let rPos = array<f32, 7>(0., .27, -.27, .54, -.54, .80, -.80);
    for (var rk = 0; rk < 7; rk++) { let dr = abs(i.op.z / planW - rPos[rk]) / .055; ridgeHi = max(ridgeHi, exp(-(dr * dr))); }
    var back = mix(vec3f(.06, .07, .09), vec3f(.78, .78, .82), spots * (.35 + .65 * up));
    back = mix(back, vec3f(.24, .26, .30), ridgeHi * up * .45);
    let belly = mix(vec3f(.52, .42, .42), vec3f(.12, .10, .12), ss(.4, .7, tx.a));
    alb = mix(belly, back, up); gloss = 22.;
  } else {
    // hawksbill: glowing amber-tortoiseshell overlapping scutes with central & lateral ridges, dark-rimmed plates
    let streak = ss(.40, .62, tx.a + sin(i.op.x * 22. + tx.b * 6.) * .18 + dSeam * 1.4);
    var shell = mix(vec3f(.96, .56, .12), vec3f(.13, .06, .02), streak);
    shell *= .76 + .44 * scId;
    shell = mix(vec3f(.88, .60, .16), shell, .32 + .68 * scuteSeam);
    let belly = vec3f(.74, .58, .22) * (.8 + .3 * tx.a);
    var skin = mix(vec3f(.82, .62, .22), vec3f(.18, .13, .08), scE);
    alb = mix(mix(belly, shell, up), skin, sk); gloss = 90.;
  }
  alb = mix(alb, vec3f(.012), max(eye, mouth * .8));
  let E = sunE(i.wp.y, z) * shadow4(i.wp + n * .3);
  var c = alb * (E * sat(dot(n, L)) * (.3 + ca) + amb(i.wp, n, vv.g, z) * 1.15 + side(i.wp, n, 1., z) * .5);
  c += E * pow(sat(dot(n, normalize(V + L))), gloss) * (.25 + .0025 * gloss) * (.3 + ca) + eye * E * pow(sat(dot(n, normalize(V + L))), 120.) * 1.5;
  return fin(fog(c, i.wp, z));
}
@vertex fn vsManta(i: VI) -> VO {
  var o: VO;
  let t = g.cam.w; let R = i.a.w; let sz = i.b.z;
  let ta = t * i.b.y + i.b.x;
  let P = i.a.xyz + vec3f(R * cos(ta), 2.5 * sin(2. * ta + i.b.w), R * .75 * sin(ta));
  let T = normalize(vec3f(-R * sin(ta), 5. * cos(2. * ta + i.b.w) * 1., R * .75 * cos(ta))) * sign(i.b.y);
  var S = normalize(cross(vec3f(0., 1., 0.), T)); var Up = cross(T, S);
  let bank = -.28 * sign(i.b.y);
  let S2 = S * cos(bank) + Up * sin(bank); Up = Up * cos(bank) - S * sin(bank); S = S2;
  let u = i.n.w; let au = abs(u);
  let fp = t * 1.25 + i.b.w * 5. - au * 1.2;
  let amp = .36 * pow(au, 1.6);
  var l = i.p;
  l.y += amp * sin(fp) - .1 * sin(t * 1.25 + i.b.w * 5.);
  let tail = ss(-.5, -1.9, l.z) * step(au, .001);
  l.x += tail * sin(t * .8 + l.z * 2.) * .12;
  let sl = (.576 * pow(au, .6) * sin(fp) - .43 * pow(au, 1.6) * cos(fp)) * sign(u);
  let ln = normalize(vec3f(i.n.x - sl * i.n.y, i.n.y + sl * i.n.x, i.n.z));
  let w = P + (S * l.x + Up * l.y + T * l.z) * sz;
  o.cp = g.vp * vec4f(w, 1.); o.wp = w; o.n = S * ln.x + Up * ln.y + T * ln.z; o.op = i.p; o.sd = i.b.w;
  o.lt = 1.;
  return o;
}
@fragment fn fsManta(i: VO) -> @location(0) vec4f {
  let dist = length(i.wp - g.cam.xyz);
  let ca = caus(i.wp, dist);
  let tx = textureSample(tD, sR, i.op.xz * .9 + i.sd);
  let n = normalize(i.n + (vec3f(tx.r, 0., tx.g) - vec3f(.5, 0., .5)) * .5); let L = g.sun.xyz; let V = normalize(g.cam.xyz - i.wp);
  let z = zone(i.wp); let vv = vol(i.wp);
  let top = ss(-.2, .25, normalize(i.n).y);
  let au = abs(i.op.x);
  let gill = ss(.25, .0, abs(au - .13) * 8.) * ss(.04, .12, i.op.z) * ss(.34, .26, i.op.z) * ss(.2, .8, sin(i.op.z * 110.));
  var belly = vec3f(.13, .17, .21) * (.6 + .6 * tx.b) * (1. - .7 * gill);
  belly = mix(belly, vec3f(.05, .08, .11), sat(ss(.45, .9, au + tx.a * .35) + ss(-.1, -.4, i.op.z + tx.b * .2) * .7));
  var back = vec3f(.04, .065, .10) + vec3f(.10, .16, .2) * ss(.5, .75, tx.a);
  back = mix(back, vec3f(.36, .46, .52), ss(.25, .0, abs(au - .26) * 3.5 + abs(i.op.z - .12) * 5.) * .8);
  var alb = mix(belly, back, top);
  let E = sunE(i.wp.y, z) * shadow4(i.wp + n * .3);
  let ndv = sat(dot(n, V));
  let ir = .5 + .5 * cos(TAU * (vec3f(0., .33, .67) + ndv * 1.1 + tx.a * 1.5 + .55));
  let fillN = vec3f(n.x, abs(n.y) * .55 + .25, n.z);
  var c = alb * (E * sat(dot(n, L)) * (.3 + ca) + amb(i.wp, fillN, vv.g, z) * 1.1 + side(i.wp, n, 1., z) * .8);
  c += ir * vec3f(.35, .16, .6) * (.07 + .22 * tx.b) * (.4 + E.g * .2 * ca.g) * (1. - top * .3);
  c += E * pow(sat(dot(n, normalize(V + L))), 30.) * .5 * (.3 + ca);
  let sky = amb(i.wp, vec3f(0., 1., 0.), vv.g, z);
  c += alb * sky * ca * .45 * (1. - top) + sky * pow(1. - ndv, 3.) * .35;
  return fin(fog(c, i.wp, z));
}
@vertex fn vsJelly(i: VI) -> VS {
  var o: VS;
  let t = g.cam.w; let R = i.a.w; let ph = i.b.x; let spd = i.b.y; let sz = i.b.z; let sd = i.b.w;
  let freq = mix(2.3, 1.15, ss(.35, 1.9, sz));
  let cyc = t * freq + ph * TAU;
  let driftA = t * spd + ph * TAU;
  let P = i.a.xyz + vec3f(cos(driftA) * R, sin(t * .38 + ph * 9.) * (.55 + sz * .45) + sin(cyc - 1.1) * .16 * sz, sin(driftA) * R * .75);
  var l = i.p; var n = i.n.xyz;
  let aux = i.n.w;
  if (aux >= 0.) {
    let rim = ss(0., .38, aux);
    let p = sin(cyc);
    let rad = 1. - .22 * p * rim;
    let vy = 1. + .13 * p;
    l = vec3f(l.x * rad, l.y * vy, l.z * rad);
    n = normalize(vec3f(n.x / rad, n.y / vy, n.z / rad));
  } else {
    let d = -aux;
    let w1 = sin(cyc * .95 - d * 5.2 + sd * 12.);
    let w2 = cos(cyc * .72 - d * 4.1 + sd * 19.);
    let amp = (.06 + .32 * d * d);
    l.x += w1 * amp;
    l.z += w2 * amp;
    l.y -= .06 * sin(cyc - d * 2.5) * d;
  }
  let tiltX = sin(t * .45 + ph * 5.) * .14;
  let tiltZ = cos(t * .39 + ph * 7.) * .14;
  let cx = cos(tiltX); let sx = sin(tiltX); let cz = cos(tiltZ); let szz = sin(tiltZ);
  let l1 = vec3f(l.x, l.y * cx - l.z * sx, l.y * sx + l.z * cx);
  let l2 = vec3f(l1.x * cz - l1.y * szz, l1.x * szz + l1.y * cz, l1.z);
  let n1 = vec3f(n.x, n.y * cx - n.z * sx, n.y * sx + n.z * cx);
  let n2 = vec3f(n1.x * cz - n1.y * szz, n1.x * szz + n1.y * cz, n1.z);
  let w = P + l2 * sz;
  o.cp = g.vp * vec4f(w, 1.); o.wp = w; o.n = n2; o.op = i.p; o.sd = sd; o.tip = aux;
  return o;
}
@fragment fn fsJelly(i: VS) -> @location(0) vec4f {
  let V = normalize(g.cam.xyz - i.wp); let L = g.sun.xyz;
  var n = normalize(i.n); if (dot(n, V) < 0.) { n = -n; }
  let z = zone(i.wp); let vv = vol(i.wp);
  let fr = pow(1. - sat(dot(n, V)), 2.2);
  let aux = i.tip;
  var colA = vec3f(.25, .82, 1.0); var colB = vec3f(.72, .32, 1.0);
  if (i.sd > .68) { colA = vec3f(1.0, .42, .62); colB = vec3f(1.0, .78, .35); }
  else if (i.sd > .34) { colA = vec3f(.62, .35, 1.0); colB = vec3f(.25, .95, .88); }
  let ang = atan2(i.op.z, i.op.x);
  let rib = .5 + .5 * cos(ang * 8.);
  let pulse = .75 + .25 * sin(g.cam.w * 1.8 + i.sd * 20. - abs(aux) * 4.);
  var c: vec3f; var al: f32;
  if (aux >= 0.) {
    let rim = ss(.12, .38, aux);
    let base = mix(colA, colB, rim * .75 + rib * .25);
    let E = sunE(i.wp.y, z) * (.35 + .65 * shadow4(i.wp));
    let lit = base * (E * (.25 + .5 * sat(dot(n, L))) + amb(i.wp, n, vv.g, z) * .8);
    let glow = mix(colA, colB, .4 + .6 * rim) * (.35 + 1.45 * fr + .65 * rim * rib) * pulse;
    c = lit + glow * 1.15;
    al = clamp(.22 + .65 * fr + .25 * rim, .18, .92);
  } else {
    let d = -aux;
    let base = mix(colB, colA, d);
    c = base * (1.1 - .55 * d) * pulse * (.7 + .6 * fr);
    al = clamp(.72 * (1. - .55 * d), .15, .78);
  }
  let v = i.wp - g.cam.xyz; let dist = length(v);
  let fade = ss(150., 110., dist) * ss(-.3, -1.2, i.wp.y);
  let fc = fog(c, i.wp, z);
  let a = al * fade;
  return vec4f(min(max(fc * a, vec3f(0.)), vec3f(20.)), a);
}
// ---- land fauna: rabbits & deer (follow live terrain height from tH, blended by hand: r32float has no filtering)
fn landAt(c: vec2i) -> f32 { let n = ${KS * 128}; return textureLoad(tH, ((c % n) + n) % n, 0).r; }
fn landY(xz: vec2f) -> f32 {
  let p = xz * ${128 / CHK} - .5; let i = vec2i(floor(p)); let f = fract(p);
  return mix(mix(landAt(i), landAt(i + vec2i(1, 0)), f.x), mix(landAt(i + vec2i(0, 1)), landAt(i + vec2i(1, 1)), f.x), f.y);
}
// height under the feet and forward slope of an animal whose front and back legs are h from its middle
fn footing(xz: vec2f, dir: vec2f, h: f32) -> vec2f {
  let a = landY(xz + dir * h); let b = landY(xz - dir * h);
  return vec2f((a + b) * .5, (a - b) / (2. * h));
}
fn landShade(i: VS, alb: vec3f, gloss: f32) -> vec4f {
  let L = g.sun.xyz; let V = normalize(g.cam.xyz - i.wp);
  var n = normalize(i.n); if (dot(n, V) < 0.) { n = -n; }
  let z = zone(i.wp); let vv = vol(i.wp);
  let E = sunE(i.wp.y, z) * shadow4(i.wp + n * .2);
  var c = alb * (E * sat(dot(n, L)) + amb(i.wp, n, vv.g, z) * 1.15);
  c += E * pow(sat(dot(n, normalize(V + L))), 24.) * gloss * .45;
  if (g.lamp.w > .01) {
    let lv = g.cam.xyz + g.right.xyz * .35 - g.up.xyz * .22 + g.fwd.xyz * .45 - i.wp;
    let ld = length(lv);
    c += alb * g.lamp.rgb * (1. / (1. + ld * ld * .07)) * ss(g.lamp.w, g.lamp.w * .15, ld) * (.3 + .7 * sat(dot(n, lv / max(ld, .01))));
  }
  c += alb * fires(i.wp, n);
  return fin(fog(c, i.wp, z));
}
@vertex fn vsRabbit(i: VI) -> VS {
  var o: VS;
  let t = g.cam.w; let R = i.a.w; let ph = i.b.x; let spd = i.b.y; let sz = i.b.z; let sd = i.b.w;
  // alternate between lively hopping (70%) and brief sniffing pauses (30%)
  let cyc = t * .22 + sd * 13.;
  let fl = floor(cyc); let fr = fract(cyc);
  let runT = fl * .70 + min(fr, .70);
  var moving = ss(.72, .66, fr) * ss(.0, .04, fr);
  let ta = runT * spd * 4.5 + ph;
  var px = i.a.x + R * cos(ta); var pz = i.a.z + R * .75 * sin(ta);
  var T = normalize(vec3f(-R * sin(ta), 0., R * .75 * cos(ta))) * sign(spd);
  let own = R < 0.; if (own) { let k = sin(3.14159 * ss(.4, 1., -R - 1.)) * .3; T = vec3f(cos(ph), 0., sin(ph)); px = i.a.x + T.x * k; pz = i.a.z + T.z * k; moving = min(spd * 3., 1.); } // startled: posePrey in game/prey.js
  let S = vec3f(-T.z, 0., T.x);
  let gy = landY(vec2f(px, pz));
  let hopPh = select(runT * 26. + sd * 20., i.a.y * 6.2831853, own);
  let hop = max(sin(hopPh), 0.) * moving;
  let hopCos = cos(hopPh) * moving;
  var l = i.p; var n = i.n.xyz;
  let aux = i.n.w;
  // kick legs during hop
  if (aux > .38) {
    let isHind = step(.68, aux);
    let swing = select(hopCos * .08, -hopCos * .11, isHind > .5) * ss(.38, .9, aux);
    l.x += swing;
    l.y += hop * .05 * ss(.38, .9, aux);
  } else if (aux > .14) {
    // subtle ear bob / sniff twitch
    l.x -= hop * .035 + sin(t * 7. + sd * 30.) * .008 * (1. - moving);
  }
  // slight launch/landing pitch
  let pit = hopCos * .28;
  let cp = cos(pit); let sp = sin(pit);
  let lx = l.x * cp - (l.y - .15) * sp;
  let ly = l.x * sp + (l.y - .15) * cp + .15;
  let nx = n.x * cp - n.y * sp;
  let ny = n.x * sp + n.y * cp;
  let P = vec3f(px, gy + hop * .26 * sz, pz);
  let w = P + (T * lx + vec3f(0., 1., 0.) * ly + S * l.z) * sz;
  o.cp = g.vp * vec4f(w, 1.); o.wp = w; o.n = T * nx + vec3f(0., 1., 0.) * ny + S * n.z; o.op = i.p; o.sd = sd; o.tip = aux;
  return o;
}
@fragment fn fsRabbit(i: VS) -> @location(0) vec4f {
  let fur = textureSample(tD, sR, i.op.xz * 8. + i.sd).a;
  let hue = fract(i.sd * 5.3);
  var coat = mix(vec3f(.38, .28, .20), vec3f(.56, .46, .35), hue);
  if (hue > .68) { coat = vec3f(.44, .42, .40); }
  // Snow Hare coat in highlands & alpine peaks (y > 15 m): snowy white with black ear tips
  let snowHare = ss(14.5, 16.5, i.wp.y);
  coat = mix(coat, vec3f(.92, .94, .97), snowHare);
  var alb = coat * (.78 + .42 * fur);
  alb = mix(alb, vec3f(.86, .84, .78), ss(.05, -.45, normalize(i.n).y) * .65);
  // warm pink ear interior (or black ear tips on Snow Hares)
  if (i.tip > .14 && i.tip < .34) {
    if (snowHare > .5 && i.op.y > .48) { alb = vec3f(.05, .05, .06); }
    else if (i.op.x > .10) { alb = mix(alb, vec3f(.72, .45, .44), .45); }
  }
  // bright fluffy white cottontail
  if (i.tip < -.2 && i.tip > -.6) { alb = vec3f(.95, .94, .91); }
  // glossy dark eyes & nose
  alb = mix(alb, vec3f(.015), step(i.tip, -.8));
  return landShade(i, alb, select(.12, .9, i.tip < -.8));
}
// ---- crabs (K 0), lobsters (1) and coconut crabs (2): part codes in aux, see world/crawlers.js
${(() => {
  const v = (a) => 'vec3f(' + a.map((c) => c.toFixed(5)).join(',') + ')';
  const all = [0, 1, 2].flatMap((k) => [0, 1].map((s) => clawFrame(k, s)));
  return ['s', 'h', 'r'].map((q) => 'const CLAW_' + q.toUpperCase() + ' = array<vec3f, 6>(' + all.map((c) => v(c[q])).join(', ') + ');').join('\n');
})()}
const CR_STRIDE = array<f32, 3>(.27, .17, .36); // body-scale metres walked per cycle of the legs
struct Crawl { p: f32, go: f32, turn: f32, rear: f32, lunge: f32, sd: f32 };
fn rotv(v: vec3f, k: vec3f, a: f32) -> vec3f { let c = cos(a); let s = sin(a); return v * c + cross(k, v) * s + k * dot(k, v) * (1. - c); }
// distance walked after cyc cycles, each of them a walk (part of the cycle, gathering and losing speed softly) and a rest;
// and how far into walking the animal is, 0..1. main.js softWalk is the same curve
fn softWalk(cyc: f32, part: f32) -> vec2f {
  let fl = floor(cyc); let u = min((cyc - fl) / part, 1.);
  let run = select(select(1. - (1. - u) * (1. - u) / .255, (u - .075) / .85, u < .85), u * u / .255, u < .15);
  return vec2f((fl + run) * part, sat(min(u, 1. - u) / .15));
}
// along an ellipse with half axes R and R * kz: distance walked (kz .70 and .75), and the turn per metre
fn arcLen(ta: f32, kz: f32) -> f32 { return select(.87947 * ta - .06234 * sin(2. * ta) - .00111 * sin(4. * ta), .85663 * ta - .07471 * sin(2. * ta) - .00164 * sin(4. * ta), kz < .72); }
fn arcTurn(ta: f32, kz: f32, R: f32) -> f32 { let q = sin(ta) * sin(ta) + kz * kz * cos(ta) * cos(ta); return kz / (R * q * sqrt(q)); }
fn crawlPose(l_: vec3f, n_: vec3f, aux: f32, K: i32, w: Crawl) -> array<vec3f, 2> {
  var l = l_; var n = n_; let t = g.cam.w;
  let c = round(aux * 127.); let left = l_.z > 0.; let sgn = select(-1., 1., left); let rest = 1. - w.go;
  var foot = 0.;
  if (c > .5) {
    // neighbouring legs step in turn, opposite legs alternate; a foot on the ground stays where it is put
    let j = floor((c - 1.) / 28.); let f = (c - 1. - 28. * j) / 27.;
    foot = ss(.0, .95, f);
    let q = fract(w.p + select(0., .5, (i32(j) + select(0, 1, left)) % 2 == 1) - j * .08);
    const DUTY = .60; let reach = CR_STRIDE[K] * DUTY * .5;
    let sw = sat((q - DUTY) / (1. - DUTY));
    let D = select(mix(-reach, reach, ss(0., 1., sw)), mix(reach, -reach, q / DUTY), q < DUTY);
    let lift = sin(3.14159 * sw) * ss(0., .5, w.go); let knee = 4. * f * (1. - f);
    // a: along the walk, b: to the right of it. Crabs walk sideways, the others head first
    let a = select(l.x, l.z, K == 0); let b = select(l.z, -l.x, K == 0);
    let da = D * (1. - w.turn * b) * foot; let db = w.turn * D * (a + .5 * D) * foot;
    l += select(vec3f(da, 0., db), vec3f(-db, 0., da), K == 0);
    l.y += lift * (.055 * foot + .030 * knee);
    if (K == 0) { l.y -= D * sgn * .30 * knee; } // the leg folds as its foot comes in and straightens as it goes out
  } else if (c < -.5 && c > -90.5) {
    let k = K * 2 + select(0, 1, left); let arm = ss(0., 1., min((-c - 1.) / 29., 1.));
    let beat = sin(t * 1.9 + w.sd * 20. + sgn * 1.57);
    if (c < -60.5) { // movable finger
      let open = .10 + .10 * max(sin(t * .9 + w.sd * 31. + sgn), 0.) + .16 * rest * max(beat, 0.) + .50 * w.rear * (1. - w.lunge);
      let ax = -CLAW_R[k]; l = CLAW_H[k] + rotv(l - CLAW_H[k], ax, open); n = rotv(n, ax, open);
    }
    // at rest crabs pick at the ground with one claw after the other; a threatening one spreads both
    var up = .04 * sin(6.2832 * w.p + sgn) * w.go + .85 * w.rear - 1.15 * w.lunge;
    up += select(.05 * beat * rest, (.16 * max(beat, 0.) - .20 * max(-beat, 0.)) * rest, K != 1);
    let out = -sgn * (.45 * w.rear * (1. - w.lunge) - .10 * rest * max(beat, 0.));
    let o = CLAW_S[k];
    l = o + rotv(rotv(l - o, vec3f(0., 0., 1.), up * arm), vec3f(0., 1., 0.), out * arm);
    n = rotv(rotv(n, vec3f(0., 0., 1.), up * arm), vec3f(0., 1., 0.), out * arm);
  } else if (c < -90.5 && c > -116.) {
    let f = (-c - 91.) / 24.; let len = select(.10, .16, K > 0) * f * f;
    l.y += len * sin(t * 1.3 + w.sd * 40. + sgn * 1.1 - f * 1.5) * .7; l.z += len * sin(t * .83 + w.sd * 17. + sgn * .6 - f * 1.5);
  } else if (K == 1 && l.x < -.04) { let k = -.04 - l.x; l.y += k * k * .13 * (1. + sin(t * .7 + w.sd * 30.)); } // tail
  let body = 1. - foot;
  l.y += body * (.006 * sin(12.566 * w.p) * w.go + (l_.x + .08) * .30 * w.rear * (1. - w.lunge));
  l.x += body * (.10 * w.lunge + .004 * sin(6.2832 * w.p) * w.go);
  return array<vec3f, 2>(l, n);
}
fn crawlOut(i: VI, P: vec3f, T: vec3f, Up: vec3f, sz: f32, K: i32, w: Crawl) -> VS {
  var o: VS;
  let S = cross(T, Up); let bx = select(T, -S, K == 0); let bz = select(S, T, K == 0);
  let q = crawlPose(i.p, i.n.xyz, i.n.w, K, w);
  let p = P + (bx * q[0].x + Up * q[0].y + bz * q[0].z) * sz;
  o.cp = g.vp * vec4f(p, 1.); o.wp = p; o.n = bx * q[1].x + Up * q[1].y + bz * q[1].z; o.op = i.p; o.sd = w.sd; o.tip = i.n.w;
  return o;
}
// on the seabed: the whole part of b.w is the slope of the ground under the path (world.js seabedPlane), the rest the seed
fn vsSeabed(i: VI, K: i32, rate: f32, part: f32, pace: f32) -> VS {
  let R = i.a.w; let sz = i.b.z; let code = floor(i.b.w); let sd = i.b.w - code;
  let sl = (vec2f(floor(code / 64.), code % 64.) - 32.) / 48.;
  let wk = softWalk(g.cam.w * rate + sd * 13., part); let dir = sign(i.b.y);
  let ta = wk.x * i.b.y * pace + i.b.x;
  let d = vec2f(R * cos(ta), R * .7 * sin(ta));
  let Up = normalize(vec3f(-sl.x, 1., -sl.y));
  let T0 = vec3f(-sin(ta), 0., .7 * cos(ta)) * dir; let T = normalize(T0 - Up * dot(T0, Up));
  return crawlOut(i, i.a.xyz + vec3f(d.x, dot(d, sl), d.y), T, Up, sz, K,
    Crawl(arcLen(ta, .70) * R * dir / (CR_STRIDE[K] * sz) + sd * 7., wk.y, arcTurn(ta, .70, R) * dir * sz, 0., 0., sd));
}
@vertex fn vsCrab(i: VI) -> VS { return vsSeabed(i, 0, .17, .60, 9.8); }
@vertex fn vsLobster(i: VI) -> VS { return vsSeabed(i, 1, .08, .75, 16.7); }
// colour (rgb) and gloss (a)
fn crawlSkin(i: VS, K: i32) -> vec4f {
  let mot = textureSample(tD, sR, i.op.xz * 2.6 + i.sd).a; // these first, as they need derivatives
  let speck = textureSample(tD, sR, i.op.xz * 11. + i.sd * 3.).b;
  let c = i.tip * 127.; let p = i.op; let n = normalize(i.n); let hue = fract(i.sd * 7.7);
  if (c < -118.) { return vec4f(select(vec3f(.012), vec3f(.10, .008, .006), K == 2), 2.2); }
  let leg = step(.5, c); let claw = step(c, -.5) * step(-90.5, c); let f = fract((c - 1.) / 28.) * 28. / 27.;
  var dark = vec3f(.27, .055, .03); var lite = vec3f(.74, .23, .08); var pale = vec3f(.90, .76, .56);
  if (K == 0 && hue > .55) { dark = vec3f(.13, .12, .06); lite = vec3f(.46, .36, .15); }
  if (K == 0 && hue > .82) { dark = vec3f(.17, .05, .09); lite = vec3f(.52, .17, .16); }
  if (K == 1) { dark = vec3f(.13, .035, .02); lite = vec3f(.52, .16, .06); if (hue > .80) { dark = vec3f(.02, .04, .11); lite = vec3f(.09, .22, .44); } }
  if (K == 2) { dark = mix(vec3f(.07, .045, .11), vec3f(.11, .04, .03), hue); lite = mix(vec3f(.24, .17, .34), vec3f(.46, .19, .09), hue); pale = vec3f(.86, .62, .42); }
  var alb = mix(dark, lite, sat(mot * 1.15 - .2 + (speck - .5) * .5));
  let body = (1. - leg) * step(-.5, c);
  if (K == 0) { alb = mix(alb, lite * 1.1, claw * .6); alb *= 1. - .30 * body * ss(.10, .0, abs(p.z)) * ss(.14, .17, p.y); }
  // paler joints on the legs, darker toes
  alb = mix(alb, mix(lite, pale, .55), leg * max(max(ss(.05, .0, abs(f - .40)), ss(.045, .0, abs(f - .58))), ss(.04, .0, abs(f - .83))) * .8);
  alb = mix(alb, dark * .45, leg * ss(.90, .99, f) * .9);
  // dark finger tips on the claws
  let tip = claw * max(ss(-52., -58., c) * step(-60.5, c), ss(-76., -87., c));
  alb = mix(alb, vec3f(.045, .025, .02), tip * .92);
  if (K == 1) { // pale rims on the tail plates and the edge of the tail fan
    let u = (-.035 - p.x) / .0675;
    alb = mix(alb, mix(lite, pale, .5), body * step(0., u) * step(u, 6.1) * ss(.80, .95, fract(u)) * .8);
    alb = mix(alb, dark * .6, body * ss(-.535, -.565, p.x) * .7);
    alb = mix(alb, vec3f(.80, .34, .12), step(c, -90.5) * .75);
  } else if (K == 2) {
    alb *= 1. - .32 * (leg + claw) * ss(.2, .8, sin((p.x * 1.3 + p.y * 2. + p.z) * 130. + mot * 12.)) * ss(.35, .7, mot); // wrinkles across the limbs
    // soft pale skin between the plates of the abdomen, streaks along the shell
    let ab = body * ss(-.10, -.12, p.x);
    alb = mix(alb, mix(lite, pale, .45), ab * (.35 + .35 * mot)); alb *= 1. - .5 * ab * ss(.0035, .0, abs(fract((-.065 - p.x) / .052) - .5) * .052);
    alb = mix(alb, pale, (body - ab) * ss(.62, .78, sin(p.z * 150. + mot * 9.) * .5 + .5) * .16);
  }
  alb = mix(alb, pale, ss(-.15, -.75, n.y) * .7 * (1. - tip) * ss(.05, .45, dot(n, normalize(g.cam.xyz - i.wp)))); // not where only a rim of it shows
  // pits and grains in the shell, fading out before they turn to noise
  let near = ss(5., 1.2, distance(i.wp, g.cam.xyz) / select(1., 2.2, K == 2));
  if (near > 0.) {
    let v = vor(select(vec2f(p.x + p.y, p.z), vec2f(p.x, p.y), abs(n.y) < .5) * select(95., 70., K == 2));
    alb *= 1. + near * (.16 * v.z - .10 - .30 * ss(.30, .08, v.x) * step(.45, v.z));
    if (K == 0) { alb = mix(alb, pale, near * body * ss(.20, .12, v.x) * step(.72, v.z) * ss(.10, .14, p.y) * .55); }
  }
  return vec4f(alb, select(.9, .65, K == 2));
}
fn crawlSea(i: VS, K: i32) -> vec4f {
  let k = crawlSkin(i, K);
  let L = g.sun.xyz; let V = normalize(g.cam.xyz - i.wp);
  var n = normalize(i.n); if (dot(n, V) < 0.) { n = -n; }
  let z = zone(i.wp); let vv = vol(i.wp); let ca = caus(i.wp, length(i.wp - g.cam.xyz));
  let E = sunE(i.wp.y, z) * shadow4(i.wp + n * .2);
  let alb = k.rgb * k.rgb * vec3f(2.6, 1.7, 1.2) + k.rgb * vec3f(.75, .35, .25); // stronger reds: the water takes most of them away
  var c = alb * (E * sat(dot(n, L)) * (.3 + ca) + amb(i.wp, n, vv.g, z) * 1.2 + side(i.wp, n, 1., z) * .45);
  c += E * pow(sat(dot(n, normalize(V + L))), 46.) * .32 * k.a * (.3 + ca);
  return fin(fog(c, i.wp, z));
}
@fragment fn fsCrab(i: VS) -> @location(0) vec4f { return crawlSea(i, 0); }
@fragment fn fsLobster(i: VS) -> @location(0) vec4f { return crawlSea(i, 1); }
// ---- morays, octopuses and cuttlefish: part codes in aux, see world/reefmesh.js; rows and moods from game/reeflife.js
fn seaOut(i: VI, p: vec3f, n: vec3f) -> VS { var o: VS; o.cp = g.vp * vec4f(p, 1.); o.wp = p; o.n = n; o.op = i.p; o.sd = i.b.w; o.tip = i.n.w; return o; }
fn faceTo(yaw: f32, pitch: f32) -> Frame {
  var f: Frame; f.T = vec3f(cos(yaw) * cos(pitch), sin(pitch), sin(yaw) * cos(pitch));
  f.S = normalize(cross(vec3f(0., 1., 0.), f.T)); f.U = cross(f.T, f.S); return f;
}
// where the middle of a moray's body runs, s along it from the door, E how much of it is out: sideways and up
fn eelBend(s: f32, E: f32, sd: f32, calm: f32) -> vec2f {
  let t = g.cam.w; let q = ss(0., .7, s);
  return vec2f(q * calm * (.055 * sin(t * .9 + sd * 20. - s * 2.4) + .02 * sin(t * 2.1 + sd * 9.)) + .10 * sin(s * 5. + sd * 6.) * ss(0., .3, s) * ss(E, E - .5, s),
    .10 * ss(0., 1., s / max(E, .3)) * ss(.2, .6, E) + q * calm * .018 * sin(t * 1.3 + sd * 31.));
}
@vertex fn vsMoray(i: VI) -> VS {
  let sz = i.b.z; let E = i.a.w / sz; let gape = floor(i.b.w) / 31.; let sd = fract(i.b.w); let f = faceTo(i.b.x, i.b.y); let c = round(i.n.w * 127.);
  var l = i.p; var n = i.n.xyz; let calm = 1. - ss(.15, .8, gape);
  // it breathes with its mouth, and opens it wide when it means it
  let open = .13 + .09 * sin(g.cam.w * 1.7 + sd * 20.) * calm + .62 * gape; let H = vec3f(-.185, -.014, 0.);
  if ((c < -.5 && c > -30.5) || c == -41.) { let k = select(ss(0., .35, (-c - 1.) / 29.), 1., c == -41.); l = H + rotv(l - H, vec3f(0., 0., -1.), open * k); n = rotv(n, vec3f(0., 0., -1.), open * k); }
  else if (l.x > -.2 && c > -1.) { let k = ss(-.24, -.12, l.x) * open * .28; l = H + rotv(l - H, vec3f(0., 0., 1.), k); n = rotv(n, vec3f(0., 0., 1.), k); }
  else if (c == -40.) { let k = open * .28; l = H + rotv(l - H, vec3f(0., 0., 1.), k); }
  let s = E + l.x; let q = max(s, -.12); let thin = ss(-.14, .02, s); // what is still in the hole is drawn in to a point
  let b = eelBend(q, E, sd, calm); let b2 = eelBend(q + .02, E, sd, calm); let d = (b2 - b) / .02;
  let T = normalize(f.T + f.S * d.x + f.U * d.y); let S = normalize(cross(vec3f(0., 1., 0.), T)); let U = cross(T, S);
  return seaOut(i, i.a.xyz + (f.T * q + f.S * b.x + f.U * b.y + (U * l.y + S * l.z) * thin) * sz, T * n.x + U * n.y + S * n.z);
}
@vertex fn vsOctopus(i: VI) -> VS {
  let t = g.cam.w; let sz = i.b.z; let jet = i.a.w; let sd = fract(i.b.w); let f = faceTo(i.b.x, i.b.y); let c = round(i.n.w * 127.);
  var l = i.p; var n = i.n.xyz;
  if (c > .5 && c < 112.5) {
    let k = floor((c - 1.) / 14.); let j = c - 1. - 14. * k; let az = (k + .5) / ${ARM.n.toFixed(1)} * TAU; let h = hs(k * 3.7 + sd * 11.);
    let d = vec3f(cos(az), 0., sin(az)); let step = ${ARM.len.toFixed(3)} / 13.; let off = l - (d * (${ARM.root.toFixed(3)} + step * j) + vec3f(0., ${ARM.y.toFixed(3)}, 0.));
    // on the ground it winds outwards and curls up at the end; as it shoots off, all eight trail behind it
    let turn = (select(-1., 1., h > .5) * (.55 + .9 * h)) * .055; let lazy = .020 * sin(t * .55 + k * 2.4 + sd * 30.);
    var C = vec3f(d.x * ${ARM.root.toFixed(3)}, ${ARM.y.toFixed(3)}, d.z * ${ARM.root.toFixed(3)}); var a = az; var D = d; let e = ss(0., .9, jet);
    for (var m = 0.; m < j; m += 1.) {
      a += turn * m * .42 + lazy * m * .5;
      let lift = select(0., .55 * max(sin(t * .7 + h * 40.), 0.) * (m - 6.) / 7., m > 6. && h > .45);
      let rest = vec3f(cos(a), select(-.42, .0, m > 3.) + lift, sin(a));
      let trail = vec3f(1., .10 * sin(t * 7. - m * .7 + k), 0.) + d * (.34 - .05 * m);
      D = normalize(mix(rest, trail, e)); C += D * step;
    }
    C.y = max(C.y, mix(.036 * (1. - .06 * j), C.y, e));
    let S = normalize(cross(D, vec3f(.01, 1., 0.))); let U = cross(S, D); let P0 = vec3f(-d.z, 0., d.x);
    let r = dot(off, P0); l = C + S * r + U * off.y; n = S * dot(n, P0) + U * n.y + D * dot(n, d);
  } else {
    let back = ss(-.05, -.25, l.x); let puff = 1. + back * (.045 * sin(t * 1.5 + sd * 20.) + .10 * sin(t * 9.) * jet);
    l.y = .15 + (l.y - .15) * puff * mix(1., .84, jet * back); l.z *= puff * mix(1., .86, jet * back); l.x *= mix(1., 1.12, jet * back);
    l.y -= (1. - jet) * back * .035 * (1. + sin(t * .8 + sd * 9.)); // it sags a little
  }
  return seaOut(i, i.a.xyz + (f.T * l.x + f.U * l.y + f.S * l.z) * sz, f.T * n.x + f.U * n.y + f.S * n.z);
}
@vertex fn vsCuttle(i: VI) -> VS {
  let t = g.cam.w; let sd = fract(i.b.w); let c = round(i.n.w * 127.); var f: Frame; var jet = 0.;
  if (i.a.w < 0.) { f = faceTo(i.b.x, i.b.y); f.P = i.a.xyz; jet = -1. - i.a.w; }
  else { f = oval(i.a, t * i.b.y + i.b.x, sign(i.b.y), .7, .3, 2., i.b.w * 6., .05); } // CUT in game/reeflife.js
  var l = i.p; var n = i.n.xyz;
  if (c > 117.5) { // the frill ripples from front to back
    let e = (c - 118.) / 4.; let w = t * 5.5 + l.x * 26. + sign(l.z) * .6 + sd * 20.; l.y += e * .030 * sin(w) * (1. - .6 * jet); l.z *= 1. - .22 * e * jet; n = normalize(vec3f(-.8 * e * cos(w), 1., 0.));
  } else if (c > .5) {
    let k = floor((c - 1.) / 14.); let j = (c - 1. - 14. * k) / 13.; let q = j * j;
    l.y += q * (.020 * sin(t * 1.4 + k * 1.9 + sd * 20.) + .05 * jet); l.z += q * .016 * sin(t * 1.1 + k * 2.7 + sd * 13.) * (1. - jet); l.z *= 1. - .45 * jet * j;
  }
  return seaOut(i, f.P + (f.T * l.x + f.U * l.y + f.S * l.z) * i.b.z, f.T * n.x + f.U * n.y + f.S * n.z);
}
@fragment fn fsMoray(i: VS) -> @location(0) vec4f {
  let mot = textureSample(tD, sR, i.op.xy * 3. + i.sd).a; let c = i.tip * 127.; let p = i.op; let sd = fract(i.sd); let kind = fract(sd * 7.3);
  let v = vor(vec2f(p.x * 15., atan2(p.z, p.y) * 1.9) + sd * 40.); let side = abs(normalize(i.n).y);
  var alb = mix(vec3f(.16, .24, .06), vec3f(.36, .42, .12), mot);                                                                 // green
  if (kind > .40) { alb = mix(vec3f(.10, .055, .025), vec3f(.80, .68, .42), ss(.10, .26, v.y - v.x) * (.75 + .4 * mot)); }          // honeycomb of pale lines
  if (kind > .40) { alb = mix(vec3f(.78, .66, .40), alb * .35, ss(.05, .15, v.y - v.x)); }
  if (kind > .72) { alb = mix(vec3f(.34, .22, .11) * (.7 + .6 * mot), vec3f(.045, .03, .02), ss(.42, .30, v.x)); }                  // brown with dark blotches
  alb = mix(alb, alb * 1.35 + .02, step(117., c) * ss(119.5, 121.5, c)); alb *= mix(1., .75, step(117., c));
  // the roof and floor of the mouth
  let inside = select(ss(.0, -.4, i.n.y) * step(-.19, p.x) * step(p.y, .012), ss(.3, .7, i.n.y), c < -.5 && c > -31.) * step(p.x, -.004) * step(-1000., side);
  alb = mix(alb, vec3f(.42, .20, .17), inside * .85);
  alb *= 1. - .6 * ss(.016, .006, length(vec2f(p.x + .30, p.y + .005)));                                                          // the hole it breathes out of
  alb = mix(alb, vec3f(.86, .84, .74), step(c, -35.)); let pupil = ss(.62, .5, length(vec2f(p.x + .072, p.y - .034)) / .0125);
  alb = mix(alb, mix(vec3f(.75, .70, .50), vec3f(.008), pupil), step(c, -100.));
  return seaShade(i, alb, .8 + step(c, -100.), .15 * step(-35., c), 0.);
}
@fragment fn fsOctopus(i: VS) -> @location(0) vec4f {
  let mot = textureSample(tD, sR, i.wp.xz * .9).a; let fine = textureSample(tD, sR, i.op.xz * 5. + i.op.y * 3. + i.sd).a; let c = i.tip * 127.; let p = i.op; let sd = fract(i.sd); let hue = floor(i.sd) / 31.;
  let arm = step(.5, c); let v = vor(p.xz * 34. + p.y * 20.);
  // hidden it has the colours of the sand and weed about it, in blotches; frightened it goes dark red with pale spots, or white
  let calm = mix(mix(vec3f(.17, .17, .11), vec3f(.38, .37, .27), ss(.25, .75, mot)), vec3f(.09, .10, .05), ss(.50, .68, fine) * .8) * (.45 + .95 * fine);
  let wave = ss(-.2, .5, sin(p.x * 14. - g.cam.w * 6. + p.z * 5.));
  let fear = mix(mix(vec3f(.42, .07, .035), vec3f(.62, .17, .07), fine), vec3f(.88, .76, .66), max(ss(.24, .14, v.x) * .55, (1. - wave) * .35 * hue));
  var alb = mix(calm, fear, ss(.05, .7, hue)) * (1. - .30 * ss(.25, .05, v.x) * (1. - hue));
  let k = floor((c - .5) / 14.); let az = (k + .5) / ${ARM.n.toFixed(1)} * TAU; let across = -p.x * sin(az) + p.z * cos(az); let run = p.x * cos(az) + p.z * sin(az);
  let r = .044 * (1. - .95 * pow(sat((run - ${ARM.root.toFixed(3)}) / ${ARM.len.toFixed(3)}), .8)); let under = arm * ss(.25, -.35, (p.y - ${ARM.y.toFixed(3)}) / max(r, .004));
  alb = mix(alb, mix(vec3f(.42, .38, .30), vec3f(.80, .68, .60), hue), under * .7);
  let cup = vec2f((fract(run * 30.) - .5) * 1., (abs(across) / max(r, .004) - .42) * 1.1); alb = mix(alb, alb * 1.4 + .03, under * lineAt(length(cup) - .30, .12) * ss(9., 2., distance(i.wp, g.cam.xyz)));
  let q = vec2f(p.x - .036, p.y - .171) / .019; let eye = step(c, -100.); // a pupil like a slot
  alb = mix(alb, mix(vec3f(.80, .58, .22), vec3f(.008), ss(.30, .20, abs(q.y)) * ss(.85, .7, abs(q.x))), eye);
  return seaShade(i, alb, .7 + eye, .08 * (1. - eye), .1 * arm);
}
@fragment fn fsCuttle(i: VS) -> @location(0) vec4f {
  let mot = textureSample(tD, sR, i.op.xz * 4. + i.sd).a; let c = i.tip * 127.; let p = i.op; let sd = fract(i.sd); let hue = floor(i.sd) / 31.; let t = g.cam.w; let fin = step(117., c);
  // stripes across the back that wander and flow, faster the more it minds you
  let warp = (mot - .5) * 1.7 + .5 * sin(p.z * 22. + sd * 9.); let flow = t * .8; let band = sin(p.x * 46. + warp * 2.4 - flow + abs(p.z) * 9.);
  var alb = mix(vec3f(.30, .15, .08), vec3f(.78, .62, .42), ss(-.35, .45, band)) * (.8 + .35 * mot);
  let pulse = ss(.1, .9, sin(p.x * 9. + t * 9.)); alb = mix(alb, mix(vec3f(.16, .03, .05), vec3f(.92, .80, .62), pulse), hue * .85);
  alb = mix(alb, vec3f(.90, .84, .74), ss(-.05, -.6, i.n.y) * .7 * (1. - fin) * ss(.02, -.02, p.y));
  let arms = step(.5, c) * (1. - fin); alb = mix(alb, mix(vec3f(.46, .30, .16), vec3f(.22, .50, .44), .5 + .5 * sin(p.x * 60. - t * 2.)), arms * .55);
  alb = mix(alb, vec3f(.62, .74, .72), fin * .5); alb = mix(alb, vec3f(.20, .62, .72), fin * lineAt(c - 119.6, .5) * .8); // a line of blue along the frill
  let q = vec2f(p.x - .285, p.y - .008) / .027; let eye = step(c, -100.); // a pupil like a W
  alb = mix(alb, mix(vec3f(.78, .72, .52), vec3f(.008), ss(.20, .10, abs(q.y - .02 - .20 * cos(q.x * 8.))) * ss(.80, .66, abs(q.x))), eye);
  return seaShade(i, alb, .8 + eye, .35 * (1. - eye), .35 * fin);
}
// on land: the body sits on the plane through the ground under its feet
fn crawlLand(i: VI, K: i32, x: vec2f, T0: vec2f, sz: f32, w: Crawl) -> VS {
  let h = .30 * sz; let S = vec2f(-T0.y, T0.x);
  let F = footing(x, T0, h); let Sd = footing(x, S, h);
  let T = normalize(vec3f(T0.x, F.y, T0.y)); let S3 = normalize(vec3f(S.x, Sd.y, S.y));
  return crawlOut(i, vec3f(x.x, (F.x + Sd.x) * .5 + .30 * sz * sin(3.14159 * w.lunge), x.y), T, normalize(cross(S3, T)), sz, K, w);
}
@vertex fn vsShoreCrab(i: VI) -> VS {
  let R = i.a.w; let sz = i.b.z; let dir = sign(i.b.y);
  let wk = softWalk(g.cam.w * .20 + i.b.w * 13., .60); let ta = wk.x * i.b.y * 7. + i.b.x; // as faunaPos in main.js
  return crawlLand(i, 0, i.a.xz + R * vec2f(cos(ta), .7 * sin(ta)), normalize(vec2f(-sin(ta), .7 * cos(ta))) * dir, sz,
    Crawl(arcLen(ta, .70) * R * dir / (CR_STRIDE[0] * sz) + i.b.w * 7., wk.y, arcTurn(ta, .70, R) * dir * sz, 0., 0., i.b.w));
}
@fragment fn fsShoreCrab(i: VS) -> @location(0) vec4f { let k = crawlSkin(i, 0); return landShade(i, k.rgb, k.a); }
// a.w < 0: hunting, as main.js says: a = (x, metres walked, z, -1 - lunge), b = (heading, how far it rears up, size, seed)
@vertex fn vsCoconut(i: VI) -> VS {
  let R = i.a.w; let sz = i.b.z; let st = CR_STRIDE[2] * sz;
  if (R < 0.) {
    return crawlLand(i, 2, i.a.xz, vec2f(cos(i.b.x), sin(i.b.x)), sz, Crawl(i.a.y / st, 1., 0., i.b.y, sat(sin(3.14159 * sat(-R - 1.))), i.b.w));
  }
  let dir = sign(i.b.y); let wk = softWalk(g.cam.w * .09 + i.b.w * 11., .78); let ta = wk.x * i.b.y * 11. + i.b.x;
  return crawlLand(i, 2, i.a.xz + R * vec2f(cos(ta), .75 * sin(ta)), normalize(vec2f(-sin(ta), .75 * cos(ta))) * dir, sz,
    Crawl(arcLen(ta, .75) * R * dir / st + i.b.w * 7., wk.y, arcTurn(ta, .75, R) * dir * sz, 0., 0., i.b.w));
}
@fragment fn fsCoconut(i: VS) -> @location(0) vec4f { let k = crawlSkin(i, 2); return landShade(i, k.rgb, k.a); }
@vertex fn vsLizard(i: VI) -> VS {
  var o: VS;
  let t = g.cam.w; let R = i.a.w; let sz = i.b.z;
  let wk = softWalk(t * .22 + i.b.w * 13., .70); let rest = 1. - ss(0., 1., wk.y);
  let ta = wk.x * i.b.y * 2.6 + i.b.x;
  let px = i.a.x + R * cos(ta); let pz = i.a.z + R * .75 * sin(ta);
  let gy = landY(vec2f(px, pz));
  let T0 = normalize(vec3f(-R * sin(ta), 0., R * .75 * cos(ta))) * sign(i.b.y);
  let S0 = normalize(cross(T0, vec3f(0., 1., 0.)));
  let hF = landY(vec2f(px + T0.x * .45, pz + T0.z * .45));
  let hB = landY(vec2f(px - T0.x * .45, pz - T0.z * .45));
  let hR = landY(vec2f(px + S0.x * .35, pz + S0.z * .35));
  let hL = landY(vec2f(px - S0.x * .35, pz - S0.z * .35));
  let bx = normalize(vec3f(T0.x * .9, hF - hB, T0.z * .9));
  let bz0 = normalize(vec3f(S0.x * .7, hR - hL, S0.z * .7));
  let Up = normalize(cross(bz0, bx));
  let bz = normalize(cross(bx, Up));
  // The gait runs on distance walked (arc length of the elliptical path), so planted feet stay put on the ground
  const STRIDE = .50; const DUTY = .62;
  let dist = R * .8839 * (.9951 * ta - .07 * sin(2. * ta) - .0012 * sin(4. * ta)) * sign(i.b.y);
  let p = fract(dist / (STRIDE * sz) + i.b.w * 7.);
  var l = i.p; let aux = i.n.w;
  if (aux < -.75) { // the tongue stays in the mouth, flicking out now and then at rest
    let f = rest * ss(.93, .97, sin(t * 1.3 + i.b.w * 30.)) * (.55 + .45 * sin(t * 24.));
    l.x -= .075 * (1. - f);
    l.y += max(i.p.x - .60, 0.) * f * sin(t * 24.) * .35;
  }
  let wl = ss(0., .85, (aux - .3) / .7); // 0 at the hip .. 1 at the foot
  // spine: the trunk bows towards the side whose fore foot reaches forward, the tail follows in a travelling wave
  let k = max(-.14 - l.x, 0.);
  var side_ = .020 * cos(6.2832 * p) * cos(9.24 * (l.x - .03)) * ss(.50, .20, l.x) * ss(-.50, -.15, l.x);
  side_ += k * .24 * sin(6.2832 * p - k * 6.5) * mix(1., .35, rest);
  side_ += k * k * .55 * sin(i.b.w * 40. + t * .35);
  // resting: head up, looking about
  let hd = max(l.x - .30, 0.) * (1. - wl);
  side_ += hd * rest * .55 * sin(t * .8 + sin(t * .37 + i.b.w * 9.) * 2.5);
  l.y += (ss(.22, .44, l.x) * .055 - max(l.x - .44, 0.) * .12) * rest * (1. - wl) + .005 * cos(12.566 * p) * (1. - wl) * (1. - rest);
  l.z += side_ * (1. - wl);
  if (aux > .25) {
    // diagonal pairs step together, the hind foot a little behind
    let front = i.p.x > .03; let left = i.p.z > 0.;
    let q = fract(p + select(0., .5, front != left) + select(.06, 0., front));
    let reach = STRIDE * DUTY * .5;
    let sw = sat((q - DUTY) / (1. - DUTY)); let lift = sin(3.14159 * sw) * ss(0., .5, wk.y);
    let dx = select(mix(-reach, reach, ss(0., 1., sw)), mix(reach, -reach, q / DUTY), q < DUTY);
    let ankle = select(-.165, .225, front);
    l.y += lift * (.050 * wl + .030 * 4. * wl * (1. - wl)) - max(i.p.x - ankle, 0.) * lift * (1. - sw) * .9 * wl; // toes trail as the foot lifts
    // on a curved path a planted foot also drifts sideways as seen from the turning body
    let q2 = sin(ta) * sin(ta) + .5625 * cos(ta) * cos(ta);
    let turn = .75 * sz / (R * q2 * sqrt(q2)) * sign(i.b.y);
    let fz = select(-.218, .218, left);
    l.x += dx * (1. - turn * fz) * wl;
    l.z += turn * dx * (ankle + .5 * dx) * wl;
  }
  let w = vec3f(px, gy, pz) + (bx * l.x + Up * l.y + bz * l.z) * sz;
  o.cp = g.vp * vec4f(w, 1.); o.wp = w; o.n = bx * i.n.x + Up * i.n.y + bz * i.n.z; o.op = i.p; o.sd = i.b.w; o.tip = aux;
  return o;
}
@fragment fn fsLizard(i: VS) -> @location(0) vec4f {
  let mot = textureSample(tD, sR, i.op.xz * 1.9 + i.sd).a; // before any branch, as it needs derivatives
  if (i.tip < -.75) { return landShade(i, vec3f(.62, .16, .20), .3); }
  if (i.tip < -.25) { return landShade(i, vec3f(.035, .028, .02), 1.6); }
  let n = normalize(i.n); let p = i.op;
  let hue = fract(i.sd * 5.7);
  var alb = mix(mix(vec3f(.13, .34, .10), vec3f(.20, .34, .12), hue), mix(vec3f(.34, .60, .17), vec3f(.48, .56, .20), hue), ss(.3, .7, mot));
  // dark saddles over the back that become rings on the tail, a pale stripe along the flank, pale belly
  let leg = ss(.28, .36, i.tip);
  let band = ss(.15, .75, sin(p.x * 46. + (mot - .5) * 3.5)) * ss(.42, .30, p.x);
  alb *= 1. - .48 * band * ss(-.1, .5, n.y + ss(-.2, -.45, p.x)) * (1. - leg);
  alb = mix(alb, vec3f(.62, .68, .34), ss(.05, .0, abs(n.y - .12)) * ss(-.22, -.10, p.x) * ss(.46, .36, p.x) * .45 * (1. - leg));
  alb = mix(alb, vec3f(.70, .72, .46), ss(-.05, -.55, n.y) * .75);
  alb *= 1. - .35 * leg * ss(.90, 1., i.tip) * ss(.6, .0, n.y);
  // small scales, fading out before they turn to noise
  let near = ss(5., 1.2, distance(i.wp, g.cam.xyz));
  if (near > 0.) {
    let sc = vor(vec2f(p.x, select(p.y, p.z, abs(n.y) > .6)) * 125.);
    alb *= 1. + near * (.12 * sc.z - .16 * ss(.35, .62, sc.x));
    // mouth line, from the snout back to below the eye
    alb *= 1. - near * .6 * ss(.0035, .001, abs(p.y - .160 - .05 * max(.54 - p.x, 0.))) * ss(.455, .475, p.x) * (1. - leg);
  }
  return landShade(i, alb, .45);
}
// wild turkey (meshTurkey): planted feet, the head held still between steps and thrust forward with each, pecking when it stops
@vertex fn vsTurkey(i: VI) -> VS {
  var o: VS;
  let t = g.cam.w; let R = i.a.w; let sz = i.b.z; let sd = i.b.w; let dir = sign(i.b.y);
  let wk = softWalk(t * .16 + sd * 17., .65); let ta = wk.x * i.b.y * 3.8 + i.b.x; // as faunaPos in main.js
  let own = R < 0.; let yaw = vec2f(cos(i.b.x), sin(i.b.x)); // startled: posePrey in game/prey.js
  let P = select(i.a.xz + R * vec2f(cos(ta), .75 * sin(ta)), i.a.xz + yaw * sin(3.14159 * ss(.4, 1., -R - 1.)) * .35, own); let gy = landY(P);
  let d = select(normalize(vec2f(-sin(ta), .75 * cos(ta))) * dir, yaw, own); let T = vec3f(d.x, 0., d.y); let S = normalize(cross(T, vec3f(0., 1., 0.)));
  let ST = .56; let step_ = select(arcLen(ta, .75) * R * dir / (ST * sz), i.a.y, own) + sd * 7.;
  var l = i.p; var n = i.n.xyz; let c = round(i.n.w * 127.); let go = select(wk.y, min(i.b.y * 4., 1.), own); let rest = select(1. - go, .5 * ss(0., .3, -R - 1.), own);
  if (c > .5 && c < 57.) {
    let right = c > 28.5; let q = (c - select(1., 29., right)) / 27.; // hip 0 -> toes 1
    let f = fract(step_ + select(0., .5, right)); let k = sat((f - .6) / .4); let e = k * k * (3. - 2. * k);
    let fx = select(ST * (.3 - f), ST * .6 * (e - .5), f > .6); let lift = sin(3.14159 * k) * go;
    l.x += fx * pow(q, 1.15) - .085 * lift * sin(3.14159 * min(q * 1.1, 1.)); l.y += .105 * lift * q;
    if (q > .97) { let a = -.7 * lift; let r = l.xy - vec2f(fx, .105 * lift); l.x = fx + r.x * cos(a) - r.y * sin(a); l.y = .105 * lift + r.x * sin(a) + r.y * cos(a); }
    l.y += (landY(P + (T.xz * fx + S.xz * l.z) * sz) - gy) / sz * q;
  } else {
    // neck and head: forward of the breast and above it
    let pk = rest * ss(-.1, .5, sin(t * .9 + sd * 13.)); let jab = pk * .16 * pow(.5 + .5 * sin(t * 7. + sd * 31.), 4.);
    let nk = ss(.53, .80, l.y) * ss(.17, .26, l.x) * f32(c > -30.5 || c < -45.) * step(c, 60.);
    l.x += nk * .040 * go * sin(step_ * 2. * TAU + 1.);
    let a = -nk * (2.05 * pk + jab); let r = l.xy - vec2f(.215, .545); l.x = .215 + r.x * cos(a) - r.y * sin(a); l.y = .545 + r.x * sin(a) + r.y * cos(a);
    n = vec3f(n.x * cos(a) - n.y * sin(a), n.x * sin(a) + n.y * cos(a), n.z);
    let b = -.42 * pk; let h = l.xy - vec2f(0., .40); l.x = h.x * cos(b) - h.y * sin(b); l.y = .40 + h.x * sin(b) + h.y * cos(b);
    n = vec3f(n.x * cos(b) - n.y * sin(b), n.x * sin(b) + n.y * cos(b), n.z);
    l.y += .012 * go * cos(step_ * 2. * TAU);
  }
  let w = vec3f(P.x, gy, P.y) + (T * l.x + vec3f(0., 1., 0.) * l.y + S * l.z) * sz;
  o.cp = g.vp * vec4f(w, 1.); o.wp = w; o.n = T * n.x + vec3f(0., 1., 0.) * n.y + S * n.z; o.op = i.p; o.sd = sd; o.tip = i.n.w;
  return o;
}
@fragment fn fsTurkey(i: VS) -> @location(0) vec4f {
  let c = i.tip * 127.; let p = i.op; let fw = fwidth(p.x) + fwidth(p.y) + fwidth(p.z); let near = ss(.030, .006, fw);
  let fe = textureSample(tD, sR, p.xy * 7. + i.sd).a; let V = normalize(g.cam.xyz - i.wp); let ndv = abs(dot(normalize(i.n), V));
  let a = atan2(p.z, p.y - .46); let s = scaly(vec2f(a * 5.5, p.x * 17. + 40.));
  let sheen = mix(vec3f(.42, .20, .06), vec3f(.10, .26, .12), ss(.3, .7, fract(ndv * 1.6 + fe * .5)));                  // bronze to green gloss
  var alb = mix(vec3f(.085, .055, .035), sheen, .45 * ndv) * (.8 + .5 * fe); var gl = .55;
  alb = mix(alb, mix(vec3f(.02, .016, .014), alb * 1.5, s), near * .85);
  if (c > 60. && c < 75.) { // folded wing: glossy shoulder, barred flight feathers below
    let bar = ss(.35, .65, .5 + .5 * sin((p.x * 1.0 + p.y * .55) * 120.)); let low = ss(.50, .44, p.y + .10 * p.x);
    alb = mix(alb, mix(vec3f(.12, .085, .06), vec3f(.80, .76, .66), bar * near + .4 * (1. - near)), low * .9);
    alb *= 1. - .5 * near * lineAt(fract((p.y - p.x * .16) * 26.) - .5, .12);
  } else if (c > 75.) { alb = vec3f(.02, .017, .015); }
  else if (c > 1. && c < 57.) { alb = mix(vec3f(.48, .27, .22), vec3f(.10, .065, .045), ss(.20, .27, p.y)); alb *= 1. - .35 * near * step(p.y, .22) * ss(.3, .7, fract(p.y * 70.)); gl = .3; }
  else if (c < -1.5 && c > -31.) {
    let u = (-c - 2.) / 28.; let r = length(p - vec3f(-.335, .52, 0.)) / .46; let short = ss(.004, .012, p.x + .335 + .24 * (p.y - .52) + .05 * abs(p.z));
    alb = mix(vec3f(.24, .13, .065), vec3f(.40, .24, .12), .5 + .5 * sin(r * 95. + sin(u * 20.))) * (.75 + .5 * u);
    alb = mix(alb, vec3f(.025, .02, .018), ss(.80, .83, r) * ss(.95, .92, r)); alb = mix(alb, vec3f(.86, .70, .46), ss(.925, .95, r));
    alb = mix(alb, vec3f(.18, .10, .05), lineAt(u - .5, .07) * near); alb *= 1. - .55 * ss(.14, .02, min(u, 1. - u)); gl = .35;
  } else if (c < -35. && c > -60.) { alb = vec3f(.62, .52, .36); }
  else {
    let hd = ss(.66, .76, p.y) * ss(.22, .28, p.x) * step(-35., c); // bare skin: blue-grey head, red throat, wattle and snood
    let red = max(ss(.86, .80, p.y), ss(.414, .424, p.x)); let bump = .75 + .5 * textureSampleLevel(tD, sR, p.xy * 22., 0.).b;
    alb = mix(alb, mix(vec3f(.36, .46, .62), vec3f(.78, .07, .05), red) * bump, hd); alb = eyeTint(alb, c, vec3f(.30, .16, .08), .35); gl = select(mix(gl, .4, hd), 1.2, c < -63.);
  }
  return landShade(i, alb, gl);
}
fn maneAt(p: vec3f) -> f32 { return ss(.34, .48, p.x) * ss(.78, .68, p.x) * ss(.42, .56, p.y); }
@vertex fn vsPredator(i: VI) -> VS {
  var o: VS;
  let t = g.cam.w; let R = i.a.w; let ph = i.b.x; let spd = i.b.y; let sz = i.b.z; let sd = i.b.w;
  var px: f32; var pz: f32; var T0: vec3f; var moving: f32; var gaitPhase: f32;
  var isAI = R < 0.;
  var lunge = 0.;
  var crouch = 0.;
  var sprint = 0.;
  if (isAI) {
    px = i.a.x; pz = i.a.z;
    T0 = vec3f(cos(ph), 0., sin(ph));
    let gSpd = abs(spd);
    lunge = clamp(-R - 1., 0., 1.);
    crouch = select(0., 1., gSpd < .15 && lunge < .05);
    sprint = clamp((gSpd - .8) / 1.4, 0., 1.);
    moving = clamp(gSpd, 0., 1.6);
    gaitPhase = t * (9.5 + 5.5 * sprint) + sd * 15.;
  } else {
    // prowl / trot (78%) + alert scan pause (22%)
    let cyc = t * .09 + sd * 11.;
    let fl = floor(cyc); let fr = fract(cyc);
    let walkT = fl * .78 + min(fr, .78);
    moving = ss(.80, .74, fr) * ss(.0, .05, fr);
    let ta = walkT * spd * 11. + ph;
    px = i.a.x + R * cos(ta); pz = i.a.z + R * .75 * sin(ta);
    T0 = normalize(vec3f(-R * sin(ta), 0., R * .75 * cos(ta))) * sign(spd);
    gaitPhase = walkT * 58. + sd * 15.;
  }
  let ft = footing(vec2f(px, pz), T0.xz, .5 * sz); let gy = ft.x;
  let slope = clamp(ft.y, -.5, .5);
  let arc = sin(lunge * 3.14159);
  let lungePitch = select(0., (cos(lunge * 3.14159) * .38), lunge > .01);
  let T = normalize(vec3f(T0.x, slope + lungePitch, T0.z));
  let S = normalize(cross(vec3f(0., 1., 0.), T));
  let Up = cross(T, S);
  var l = i.p; let aux = i.n.w;
  if (sd >= 4. && sd < 4.45 && aux > -.01 && aux < .2) { l += i.n.xyz * maneAt(l) * vec3f(.05, .13, .12); } // a lion's (coatSeed in game/breeds.js)
  if (crouch > .5) {
    // coiled pre-pounce crouch telegraph (forequarters & head drop low)
    let fW = ss(-.2, .55, l.x);
    l.y -= .18 * fW;
    l.x -= .08 * fW;
  }
  if (aux >= .45) {
    let wLeg = ss(.45, .98, aux);
    // diagonal walk when patrolling; quadrupedal bounding gallop when sprinting
    let diag = select(0., 3.14159, (l.x > 0.) != (l.z > 0.));
    let bound = select(0., 2.6, l.x < 0.);
    let gp = gaitPhase + mix(diag, bound, sprint);
    let stride = mix(.24, .38, sprint);
    l.x += sin(gp) * stride * wLeg * moving * (1. - .6 * arc);
    l.y += max(cos(gp), 0.) * mix(.09, .16, sprint) * wLeg * moving * (1. - .5 * arc);
    if (lunge > .01 && l.x > 0.) {
      // front paws slash forward during lunge
      l.x += .34 * arc * wLeg;
      l.y += .16 * arc * wLeg;
    }
  } else if (aux < -.2 && aux > -.5) {
    // sinuous tail sway (streams straighter when sprinting)
    let tailW = clamp((-l.x - .55) * 1.1, 0., 1.);
    l.z += sin(t * (2.4 + 3.2 * sprint) + sd * 17. - tailW * 2.2) * mix(.16, .08, sprint) * tailW;
  }
  if (lunge > .01 && l.x > .25) {
    // head & snout lunge forward for the bite
    l.x += .18 * arc * ss(.25, .75, l.x);
  }
  let bob = abs(sin(gaitPhase)) * mix(.025, .11, sprint) * moving * (1. - arc) + arc * .52;
  let P = vec3f(px, gy + bob * sz, pz);
  let w = P + (T * l.x + Up * l.y + S * l.z) * sz;
  o.cp = g.vp * vec4f(w, 1.); o.wp = w; o.n = T * i.n.x + Up * i.n.y + S * i.n.z; o.op = i.p; o.sd = sd; o.tip = aux;
  return o;
}
@fragment fn fsWolf(i: VS) -> @location(0) vec4f {
  let fur = textureSample(tD, sR, i.op.xz * 5. + i.sd).a;
  let hue = fract(i.sd * 4.1);
  var coat = mix(vec3f(.28, .27, .26), vec3f(.44, .40, .35), hue);
  if (hue > .72) { coat = vec3f(.16, .16, .18); } // dark timber wolf
  // the breeds, in the order of WOLVES in game/breeds.js
  let c = i32(floor(i.sd)); var pale = vec3f(.76, .74, .70); var eye = vec3f(.95, .72, .15); var saddle = .65;
  if (c == 1) { coat = mix(vec3f(.78, .79, .80), vec3f(.88, .86, .81), hue); pale = vec3f(.93); saddle = .22; eye = vec3f(.45, .70, .85); }
  else if (c == 2) { coat = mix(vec3f(.52, .25, .10), vec3f(.62, .36, .17), hue); pale = vec3f(.80, .68, .52); saddle = .75; }
  else if (c == 3) { coat = vec3f(.075, .07, .072); pale = vec3f(.19, .12, .09); saddle = .3; eye = vec3f(1., .22, .04); }
  else if (c == 4) { coat = mix(vec3f(.24, .20, .17), vec3f(.31, .27, .24), hue); pale = vec3f(.55, .50, .44); saddle = .85; eye = vec3f(.95, .55, .08); }
  else if (c == 5) { coat = mix(vec3f(.34, .25, .15), vec3f(.42, .33, .19), hue); coat *= 1. - .62 * ss(.42, .62, sin(i.op.x * 46. + sin(i.op.y * 17. + i.sd * 9.) * 1.7) * .5 + .5 * fur); pale = vec3f(.62, .56, .42); saddle = .4; eye = vec3f(.62, .80, .22); }
  var alb = coat * (.72 + .46 * fur);
  // darker back saddle & pale silver belly
  alb = mix(alb, coat * .45, ss(.18, .02, abs(i.op.z)) * ss(.62, .80, i.op.y) * saddle);
  alb = mix(alb, pale, ss(.05, -.45, normalize(i.n).y) * .7);
  // glowing amber eyes (tip ~ -0.92), black nose (tip < -0.97)
  if (i.tip < -.85 && i.tip > -.96) { alb = eye; }
  else if (i.tip <= -.96) { alb = vec3f(.02); }
  return landShade(i, alb, select(.14, .9, i.tip < -.85));
}
@fragment fn fsLeopard(i: VS) -> @location(0) vec4f {
  let fur = textureSample(tD, sR, i.op.xz * 5. + i.sd).a;
  var alb = mix(vec3f(.72, .73, .75), vec3f(.86, .84, .80), fur);
  // iconic dark charcoal snow-leopard rosettes (rings)
  let v = vor(vec2f(i.op.x, i.op.z + i.op.y * .65) * 10.5 + i.sd * 13.);
  let ring = ss(.30, .23, v.x) * ss(.10, .17, v.x);
  let dotS = ss(.20, .13, v.x) * step(.45, i.op.x); // smaller solid spots on head/legs
  // the breeds, in the order of CATS in game/breeds.js
  let c = i32(floor(i.sd)); let under = ss(.05, -.45, normalize(i.n).y);
  var ink = vec3f(.12, .13, .15); var mark = max(ring, dotS) * .85; var pale = vec3f(.94, .93, .91); var eye = vec3f(.75, .88, .72); let shade = .82 + .36 * fur;
  if (c == 1) { alb = vec3f(.70, .45, .18) * shade; ink = vec3f(.07, .045, .03); mark = max(mark, ss(.10, .05, v.x) * .3); pale = vec3f(.88, .80, .66); eye = vec3f(.85, .75, .25); }
  else if (c == 2) { alb = vec3f(.042, .038, .042) * shade; ink = vec3f(.012); mark *= .8; pale = vec3f(.07, .06, .06); eye = vec3f(.80, .95, .20); }
  else if (c == 3) { alb = vec3f(.80, .34, .06) * shade; ink = vec3f(.03, .025, .02); pale = vec3f(.92, .88, .80); eye = vec3f(.95, .78, .20);
    let w = sin(i.op.x * 34. + sin(i.op.y * 13. + i.sd * 5.) * 1.5 + sign(i.op.z) * .7) + .35 * sin(i.op.x * 71. + i.op.y * 21.); mark = ss(.55, .80, w) * .95 * ss(.06, .20, i.op.y); }
  else if (c == 4) { alb = vec3f(.64, .45, .23) * shade; mark = 0.; pale = vec3f(.82, .72, .54); eye = vec3f(.90, .62, .15);
    if (i.sd < 4.45) { let mn = maneAt(i.op) * step(-.01, i.tip); alb = mix(alb, mix(vec3f(.30, .15, .06), vec3f(.13, .07, .04), ss(.62, .48, i.op.y)) * (.6 + .8 * fur), mn); pale = mix(pale, alb, mn); } }
  else if (c == 5) { alb = vec3f(.56, .48, .34) * shade; let b = vor(vec2f(i.op.x, i.op.z + i.op.y * .65) * 6. + i.sd * 7.); mark = max(ss(.42, .34, b.x) * ss(.24, .31, b.x) * .9, ss(.34, .20, b.x) * .35); ink = vec3f(.08, .07, .06); pale = vec3f(.85, .81, .72); eye = vec3f(.80, .72, .35); }
  alb = mix(alb, ink, mark * ss(-.35, .15, normalize(i.n).y));
  alb = mix(alb, pale, under * .75);
  if (i.tip < -.85 && i.tip > -.96) { alb = eye; }
  else if (i.tip <= -.96) { alb = vec3f(.03); }
  return landShade(i, alb, select(.16, .9, i.tip < -.85));
}
@vertex fn vsDeer(i: VI) -> VS {
  var o: VS;
  let t = g.cam.w; let R = i.a.w; let ph = i.b.x; let spd = i.b.y; let sz = i.b.z; let sd = i.b.w;
  // calm grazing & striding cycle (72% walk, 28% graze pause)
  let cyc = t * .075 + sd * 9.;
  let fl = floor(cyc); let fr = fract(cyc);
  let walkT = fl * .72 + min(fr, .72);
  var walking = ss(.75, .67, fr) * ss(.0, .06, fr);
  var grazing = (1. - walking) * ss(.74, .82, fr) * ss(.99, .91, fr);
  let ta = walkT * spd * 13. + ph;
  var px = i.a.x + R * cos(ta); var pz = i.a.z + R * .72 * sin(ta);
  var T0 = normalize(vec3f(-R * sin(ta), 0., R * .72 * cos(ta))) * sign(spd);
  var gait = walkT * 52.; var run = 0.;
  if (R < 0.) { // startled: posePrey in game/prey.js
    let hit = -R - 1.; let k = sin(3.14159 * ss(.4, 1., hit)) * .55; T0 = vec3f(cos(ph), 0., sin(ph)); px = i.a.x + T0.x * k; pz = i.a.z + T0.z * k;
    walking = min(spd * 4., 1.); run = ss(.4, .9, spd); gait = i.a.y * 6.2831853; grazing = .85 * ss(0., .35, hit);
  }
  let ft = footing(vec2f(px, pz), T0.xz, .55 * sz); let gy = ft.x;
  let slope = clamp(ft.y, -.45, .45);
  let T = normalize(vec3f(T0.x, slope, T0.z));
  let S = normalize(cross(vec3f(0., 1., 0.), T));
  let Up = cross(T, S);
  var l = i.p; var n = i.n.xyz;
  let aux = i.n.w;
  // 4-beat diagonal walking gait on legs (aux >= 0.45)
  if (aux >= .45) {
    let wLeg = ss(.45, .98, aux);
    let diag = mix(select(0., 3.14159, (l.x > 0.) != (l.z > 0.)), select(2.6, 0., l.x > 0.) + select(0., .5, l.z > 0.), run); // a trot, or at a gallop the forelegs together and then the hind
    let gp = gait + diag + sd * 17.;
    let sw = sin(gp) * walking;
    let lift = max(cos(gp), 0.) * walking;
    l.x += sw * mix(.26, .40, run) * wLeg;
    l.y += lift * mix(.10, .20, run) * wLeg;
  } else if (aux > .02 && aux < .35) {
    // dip neck & head smoothly when grazing
    let wHead = ss(.02, .18, aux);
    l.y -= grazing * .48 * wHead;
    l.x += grazing * .18 * wHead;
  }
  // gentle body stride bob
  let bob = abs(sin((gait + sd * 17.) * mix(1., .5, run))) * mix(.025, .16, run) * walking; l.y += run * .07 * l.x * sin(gait + sd * 17. + 1.);
  let P = vec3f(px, gy + bob * sz, pz);
  let w = P + (T * l.x + Up * l.y + S * l.z) * sz;
  o.cp = g.vp * vec4f(w, 1.); o.wp = w; o.n = T * n.x + Up * n.y + S * n.z; o.op = i.p; o.sd = sd; o.tip = aux;
  return o;
}
@fragment fn fsDeer(i: VS) -> @location(0) vec4f {
  let fur = textureSample(tD, sR, i.op.xz * 4.5 + i.sd).a;
  let hue = fract(i.sd * 3.7);
  var coat = mix(vec3f(.46, .26, .13), vec3f(.62, .39, .20), hue);
  var alb = coat * (.80 + .35 * fur);
  // darker dorsal stripe along spine
  alb = mix(alb, coat * .55, ss(.18, .02, abs(i.op.z)) * ss(1.05, 1.22, i.op.y) * .5);
  // delicate pale fawn spots on some deer
  if (hue > .45 && i.op.y > .92 && i.op.x < .35 && i.op.x > -.55) {
    let sp = vor(i.op.xz * 12. + i.sd * 19.);
    alb = mix(alb, vec3f(.88, .80, .64), ss(.24, .16, sp.x) * .55);
  }
  // cream belly, throat & white tail underside
  alb = mix(alb, vec3f(.86, .80, .68), ss(.10, -.45, normalize(i.n).y) * .65);
  if (i.tip < -.25 && i.tip > -.48) { alb = mix(vec3f(.95, .94, .90), coat * .7, ss(-.1, .35, normalize(i.n).y)); }
  // pale ivory antlers (aux ~ -0.6)
  if (i.tip < -.50 && i.tip > -.75) { alb = vec3f(.80, .74, .60) * (.85 + .25 * fur); }
  // dark hooves, nose & glossy dark eyes
  let hoof = ss(.11, .05, i.op.y);
  alb = mix(alb, vec3f(.07, .06, .05), hoof * .9);
  alb = mix(alb, vec3f(.015), step(i.tip, -.8));
  return landShade(i, alb, select(.14, .85, i.tip < -.8 || hoof > .5));
}
`;

// ---------------------------------------------------------------- birds (src/world/birds.js; SP: the species)
export const W_BIRD = /*wgsl*/`
// Each flies an oval at its own speed (b.y, signed), banking into the turn. Gulls flap in bursts and glide on bent wings,
// pelicans give a few slow beats and glide, cormorants beat fast all the time, the big raptors mostly soar. A wing bends
// along its length: the arm swings at the shoulder, the hand follows late from the wrist and folds back on the way up.
const BW = array<f32, ${BIRDS.length}>(${BIRDS.map((b) => b.W.toFixed(2)).join(', ')});   // half wing span
const BH = array<f32, ${BIRDS.length}>(${BIRDS.map((b) => b.head[0].toFixed(3)).join(', ')}); // where the head is
const BSTAND = array<vec4f, ${BIRDS.length}>(${BIRDS.map((b) => `vec4f(${[...(b.stand || [0.1, 0, 0]), b.head[1]].map((v) => v.toFixed(3)).join(', ')})`).join(', ')}); // leg, tilt of body and neck, height of head
const BHIP = array<vec2f, ${BIRDS.length}>(${BIRDS.map((b) => `vec2f(${hipOf(b).map((v) => v.toFixed(4)).join(', ')})`).join(', ')});
fn tilt(p: vec2f, o: vec2f, a: f32) -> vec2f { let r = p - o; let c = cos(a); let s = sin(a); return o + vec2f(r.x * c + r.y * s, r.y * c - r.x * s); } // (height, along), upwards about o
// a bird on the ground (flocks.js). a: feet, how far it has walked in its own sizes; b: heading, 2 x going (in tenths) + pecking, size, seed
@vertex fn vsStand(i: VI) -> VS {
  var o: VS; let k = i32(SP); let sz = i.b.z; let sd = i.b.w; let st = BSTAND[k]; let hip = BHIP[k]; let hz = BH[k];
  let g10 = floor(i.b.y * .5); let go = g10 * .1; let pk = i.b.y - 2. * g10; let t = g.cam.w;
  let T = vec3f(cos(i.b.x), 0., sin(i.b.x)); let S = vec3f(T.z, 0., -T.x); let c = i.n.w * 127.;
  var l = i.p; var n = i.n.xyz; var op = i.p;
  let ST = st.x * 1.35 + .05; let walk = i.a.w / ST;
  if (abs(c + 40.) < 3.) {
    let q = sat((hip.x - l.y) / st.x); let f = fract(walk + select(0., .5, l.x > 0.)); let u = sat((f - .6) / .4); let e = u * u * (3. - 2. * u);
    let lift = sin(3.14159 * u) * go;
    l.z += (select(ST * (.3 - f), ST * .6 * (e - .5), f > .6) * q - st.x * .22 * lift * sin(3.14159 * q)) * go; l.y += st.x * .28 * lift * q;
  } else {
    let wing = c > 2.; var r = l.yz; var m = n.yz;
    // the head looks level, or down at the ground; the neck bends from its root; then the whole body tilts over the legs
    let look = .10 * sin(t * .7 + sd * 40.) * (1. - go);
    let body = mix(st.y, -.42, pk); let neck = mix(st.z, -.55, pk) + look; let head = mix(-(st.y + st.z) - look, -.35, pk);
    if ((!wing && c > -31.) || c < -45.) {
      let hw = ss(hz - .085, hz - .02, l.z); let nw = ss(.10, hz - .03, l.z) * step(.05, l.z);
      r = tilt(r, vec2f(st.w, hz - .02), head * hw); m = tilt(m, vec2f(0.), head * hw);
      r = tilt(r, vec2f(.005, .145), neck * nw); m = tilt(m, vec2f(0.), neck * nw);
      r.y += .022 * go * sin(walk * 2. * TAU) * hw; // thrust forward with each step
    }
    if (c < -1.5 && c > -31.) { l.x *= .45; }
    r = tilt(r, hip, body); m = tilt(m, vec2f(0.), body);
    l = vec3f(l.x, r); n = vec3f(n.x, m); l.y += .010 * go * cos(walk * 2. * TAU);
    if (wing) { op = vec3f(sign(i.p.x) * BW[k] * sat((.14 - i.p.z) / .60), .05, -.05); } // as the open wing is coloured
  }
  l.y += st.x - hip.x;
  let w = i.a.xyz + (S * l.x + vec3f(0., l.y, 0.) + T * l.z) * sz;
  o.cp = g.vp * vec4f(w, 1.); o.wp = w; o.n = S * n.x + vec3f(0., n.y, 0.) + T * n.z; o.op = op; o.sd = sd; o.tip = i.n.w;
  return o;
}
@vertex fn vsBird(i: VI) -> VS {
  var o: VS;
  let t = g.cam.w; let sz = i.b.z; let sd = i.b.w;
  let gull = SP < .5; let pel = abs(SP - 1.) < .5;
  let soar = SP > 4.5 && SP < 7.5; // condor (5), hawk (6), eagle (7) soar on wide thermals
  let corv = SP > 2.5 && SP < 4.5; // crow (3), raven (4)
  let ibis = SP > 7.5 && SP < 8.5; let quick = SP > 8.5; // quick: sandpiper, dove, grouse
  let free = i.a.w < -.5; // one of flocks.js: a is where it is and -2 - its climb; b.x its heading, b.y how hard it beats
  let ta = t * i.b.y + i.b.x;
  let k = select(1., .8, gull || soar); let bob = select(.3, select(1.4, 2.2, gull), gull || soar || corv);
  var fr = oval(i.a, ta, sign(i.b.y), k, bob, 2., sd * 6., select(.18, .36, gull || soar || corv));
  if (free) {
    let up = -i.a.w - 2.; fr.P = i.a.xyz; fr.T = normalize(vec3f(cos(i.b.x), up, sin(i.b.x)));
    fr.S = normalize(cross(vec3f(0., 1., 0.), fr.T)); fr.U = cross(fr.T, fr.S);
  }
  var f = select(select(select(4.4, 1.5, pel), 2.6, gull), select(select(3.4, 1.35, soar), 2.8, ibis), SP > 2.5);
  if (quick) { f = select(7.5, 5.5, abs(SP - 10.) < .5); } else if (free) { f = max(f, 3.2); }
  var gate = select(
    select(select(1., ss(.35, .75, sin(t * .3 + sd * 20.)), pel), ss(-.3, .4, sin(t * .45 + sd * 20.)), gull),
    select(select(ss(-.1, .5, sin(t * .55 + sd * 20.)), ss(.55, .90, sin(t * .22 + sd * 20.)), soar), ss(-.4, .3, sin(t * .5 + sd * 20.)), ibis),
    SP > 2.5
  );
  if (free) { gate = i.b.y; }
  let amp = select(select(.60, .50, pel), select(.62, .45, soar), gull || soar) * gate; let still = 1. - gate;
  let fp = TAU * f * t + sd * 30.; let W = BW[i32(SP)]; let wr = .42 * W;
  // angle of the arm, then what the hand adds to it
  let arm = amp * (sin(fp) + .12) + still * select(select(.06, .24, gull), select(.05, .15, SP > 5.5 && SP < 6.5), soar);
  let hand = -amp * .85 * cos(fp) - still * select(.10, .34, gull) * select(1., -.5, soar);
  let fold = gate * max(cos(fp), 0.); let flex = -amp * .35 * cos(fp) + still * select(.03, .22, soar);
  let s = sign(i.p.x); let ax = abs(i.p.x); let c = i.n.w * 127.;
  var l = i.p; var n = i.n.xyz;
  if (c > 2. && ax > .045) {
    var q = vec2f(.045, 0.); let dx = (ax - .045) / 8.; var th = 0.;
    for (var j = 0; j < 8; j++) {
      let x = .045 + (f32(j) + .5) * dx; th = arm + hand * ss(wr * .7, wr * 1.35, x) + flex * pow(x / W, 3.);
      q += vec2f(cos(th), sin(th)) * dx * (1. - .20 * fold * ss(wr * .8, wr * 1.3, x));
    }
    let cs = cos(th); let sn = sin(th); let y = l.y - .036;
    l = vec3f(s * (q.x - y * sn), .036 + q.y + y * cs, l.z - fold * .42 * max(ax - wr * .8, 0.));
    n = vec3f(n.x * cs - s * n.y * sn, s * n.x * sn + n.y * cs, n.z);
    l.y += (i.p.z - .10) * ax / W * cos(fp) * amp * .45;                          // the wing turns its edge into the beat
  } else if (c < -1.5 && c > -31.) { // the tail steers: it twists and spreads a little
    let a = .22 * sin(t * .7 + sd * 40.); let e = -.33 - l.z; l.y += l.x * a - .10 * e * amp * sin(fp); l.x *= 1. + .18 * still * ss(0., .2, e);
  }
  l.y -= .07 * amp * sin(fp);
  let w = fr.P + (fr.S * l.x + fr.U * l.y + fr.T * l.z) * sz;
  o.cp = g.vp * vec4f(w, 1.); o.wp = w; o.n = fr.S * n.x + fr.U * n.y + fr.T * n.z; o.op = i.p; o.sd = sd; o.tip = i.n.w;
  return o;
}
@fragment fn fsBird(i: VS) -> @location(0) vec4f {
  let L = g.sun.xyz; let V = normalize(g.cam.xyz - i.wp); let p = i.op; let c = i.tip * 127.;
  let n0 = normalize(i.n); var n = n0; if (dot(n, V) < 0.) { n = -n; }
  let z = zone(i.wp); let vv = vol(i.wp);
  let fw = fwidth(p.x) + fwidth(p.z); let near = ss(.030, .005, fw);
  let fe = textureSample(tD, sR, p.xz * vec2f(6., 3.) + i.sd).a;
  let u = abs(p.x) / BW[i32(SP)]; let hz = BH[i32(SP)];
  let flight = step(3., c) * step(c, 66.); let arm = step(90., c); let wing = flight + arm;
  let tail = step(c, -1.5) * step(-31., c); let bill = step(abs(c + 50.), 4.); let leg = step(abs(c + 40.), 4.);
  let body = step(abs(c), 1.); let blade = flight + tail;
  let top = select(step(p.y, .036) * -1. + 1., step(0., dot(n0, V)), blade > .5) * (1. - body) + body * ss(-.02, .03, p.y - .25 * max(p.z - .15, 0.));
  let a = select((c - 4.) / 60., (-c - 2.) / 28., tail > .5);                        // across a feather
  // small feathers in overlapping rows on the body and the arm
  let ang = atan2(p.x, p.y); let small = scaly(select(vec2f(p.x * 26., p.z * 30. + 40.), vec2f(ang * 6.4, p.z * 40. + 40.), body > .5));
  var lay = mix(1., .74 + .36 * small, near * (body * select(.22, .60, SP > 1.5 && SP < 5.5) + arm) * ss(hz + .02, hz - .10, p.z));
  let barb = .5 + .5 * sin((p.x * sign(p.x) * .6 + p.z) * 420. + abs(a - .5) * 34.);
  lay *= mix(1., (.80 + .28 * a) * (1. - .42 * ss(.13, .02, a)) * (1. + .10 * (barb - .5) * ss(.012, .003, fw)), blade * near);
  let shaft = blade * near * lineAt(a - .5, .055);
  let tz = -.40 - p.z; // how far down the tail
  var alb: vec3f; var sp = .08; var eyeC = vec3f(.10, .07, .05); var billC = vec3f(.04, .04, .045); var legC = vec3f(.05, .05, .05); var shC = .72;
  if (SP < .5) {
    // herring gull: white with a grey back and wings, black wing tips with white spots, yellow bill with a red one
    let grey = vec3f(.50, .56, .63);
    alb = mix(vec3f(.93, .94, .95), grey, top * (wing + body * ss(-.30, -.22, p.z) * ss(.15, .10, p.z) * ss(.030, .050, p.y)));
    alb = mix(alb, vec3f(.95), top * flight * ss(-.115, -.135, p.z) * ss(.62, .52, u));
    alb = mix(alb, vec3f(.035), ss(.76, .82, u - .35 * (p.z + .10)) * wing); alb = mix(alb, vec3f(.95), flight * ss(.965, .975, u + .10 * a) * .9);
    eyeC = vec3f(.95, .85, .45); billC = mix(vec3f(.98, .74, .12), vec3f(.85, .10, .05), ss(.014, .008, length(vec2f(p.z - hz - .145, p.y - .030)))); legC = vec3f(.85, .55, .50);
  } else if (SP < 1.5) {
    // brown pelican: silver-brown, dark flight feathers, a pale head with a yellow crown, a long bill over its pouch
    alb = mix(vec3f(.30, .27, .24), vec3f(.46, .44, .41), arm * top) * (.85 + .3 * fe);
    alb = mix(alb, vec3f(.085, .08, .075), flight); alb = mix(alb, vec3f(.40, .38, .35), tail * .8);
    alb = mix(alb, mix(vec3f(.20, .10, .06), vec3f(.94, .90, .78), ss(.0, .04, p.y - .062 - (p.z - hz) * .2 + .05 * ss(hz - .06, hz, p.z))), ss(.14, .19, p.z) * body);
    alb = mix(alb, vec3f(.95, .78, .34), ss(hz - .03, hz + .01, p.z) * ss(.145, .165, p.y) * body);
    eyeC = vec3f(.85, .80, .60); billC = mix(vec3f(.62, .56, .48), vec3f(.95, .45, .16), ss(hz + .30, hz + .50, p.z)); billC = mix(billC, vec3f(.19, .18, .15), ss(.078, .066, p.y + .05 * (p.z - hz)));
  } else if (SP < 2.5) {
    // cormorant: black with a green gloss, scaled in bronze on the wings, bare orange skin at the bill
    alb = mix(vec3f(.020, .028, .030), vec3f(.085, .070, .050), arm * top) * (.8 + .4 * fe); sp = .35;
    alb = mix(alb, vec3f(.95, .46, .06), body * ss(hz + .008, hz + .020, p.z) * ss(.062, .050, p.y)); eyeC = vec3f(.05, .55, .48); billC = vec3f(.30, .27, .22);
  } else if (SP < 3.5) {
    alb = vec3f(.030, .032, .040) * (.82 + .36 * fe); sp = .30; shC = 1.5; // crow
  } else if (SP < 4.5) {
    alb = mix(vec3f(.018, .018, .028), vec3f(.055, .040, .105), top * fe); sp = .50; shC = 1.6; // raven: blue-violet gloss
  } else if (SP < 5.5) {
    // condor: black, white wing linings below and a silver bar above, white ruff, bare pink head
    alb = vec3f(.030, .028, .028) * (.85 + .3 * fe); shC = 1.5;
    alb = mix(alb, vec3f(.90, .89, .86), arm * (1. - top) * ss(.92, .70, u + .1 * fe)); alb = mix(alb, vec3f(.52, .52, .52), flight * top * ss(.60, .50, u) * ss(-.20, -.12, p.z));
    alb = mix(alb, vec3f(.90, .89, .87) * (.8 + .2 * fe), body * ss(.215, .225, p.z) * ss(.300, .292, p.z)); alb = mix(alb, mix(vec3f(.86, .42, .28), vec3f(.62, .24, .24), fe), body * ss(.296, .306, p.z));
    eyeC = vec3f(.55, .10, .06); billC = mix(vec3f(.16, .12, .12), vec3f(.88, .82, .70), ss(hz + .05, hz + .10, p.z)); legC = vec3f(.45, .42, .40);
  } else if (SP < 6.5) {
    // red-tailed hawk: brown above, cream below with a streaked belly, barred flight feathers, brick-red tail
    let bar = ss(.25, .75, .5 + .5 * sin((p.z + .35 * abs(p.x)) * 95.));
    let over = mix(vec3f(.17, .095, .050), vec3f(.36, .23, .13), fe); let under = mix(vec3f(.86, .78, .64), vec3f(.52, .33, .19), .45 * ss(.45, .7, fe));
    alb = mix(under, over, top); alb = mix(alb, mix(alb * .55, vec3f(.80, .74, .64) * mix(1., .42, top), 1. - .55 * bar * near), flight);
    alb = mix(alb, vec3f(.12, .07, .04), arm * (1. - top) * ss(.145, .18, p.z) * .7); alb = mix(alb, vec3f(.07, .05, .04), flight * ss(.82, .92, u));
    alb = mix(alb, vec3f(.24, .13, .07), body * (1. - top) * ss(-.22, -.14, p.z) * ss(.02, -.06, p.z) * ss(.4, .6, fe)); alb = mix(alb, over, body * ss(.20, .26, p.z) * .9);
    let red = mix(vec3f(.80, .50, .36), vec3f(.62, .17, .06), top); alb = mix(alb, mix(red, vec3f(.05, .03, .02), ss(.170, .178, tz) * ss(.200, .192, tz) * .9), tail);
    eyeC = vec3f(.55, .30, .10); billC = mix(vec3f(.95, .75, .15), vec3f(.05), ss(hz + .062, hz + .072, p.z)); legC = vec3f(.92, .72, .14);
  } else if (SP < 7.5) {
    // bald eagle: dark brown with paler feather edges, white head and tail, heavy yellow bill
    alb = mix(vec3f(.075, .045, .028), vec3f(.19, .125, .075), fe * (.5 + .5 * top)); alb = mix(alb, vec3f(.055, .035, .024), flight * .8); alb = mix(alb, vec3f(.30, .21, .14), (1. - small) * near * (body + arm) * .5);
    alb = mix(alb, vec3f(.95, .95, .92) * (.82 + .2 * fe), max(tail, body * max(ss(.205, .235, p.z + .03 * (fe - .5)), ss(-.335, -.355, p.z))));
    eyeC = vec3f(.95, .80, .25); billC = vec3f(.98, .72, .08); legC = vec3f(.96, .70, .08);
  } else if (SP < 8.5) {
    // ibis, scarlet or white: black wing tips, bare red face, a long curved bill, trailing red legs
    let sc = i.sd > .45;
    alb = select(vec3f(.94, .92, .88), mix(vec3f(.78, .065, .030), vec3f(.95, .16, .07), fe), sc); alb = mix(alb, vec3f(.030), flight * ss(.84, .90, u)); alb = mix(alb, vec3f(.86, .22, .14), body * ss(hz + .010, hz + .022, p.z));
    eyeC = select(vec3f(.60, .80, .90), vec3f(.08, .05, .04), sc); billC = select(vec3f(.86, .26, .16), vec3f(.32, .12, .10), sc); legC = vec3f(.86, .28, .18);
  } else if (SP < 9.5) {
    // sandpiper: mottled grey-brown above, white below, a dark eye stripe, a white bar along the open wing
    let back = mix(vec3f(.30, .24, .18), vec3f(.62, .54, .43), ss(.3, .7, fe) * .7 + .3 * small); let upper = top * (wing + body * ss(.0, .03, p.y + .10 * ss(.05, .25, p.z)));
    alb = mix(vec3f(.93, .92, .89), back, max(upper, tail * top)); alb = mix(alb, vec3f(.95), arm * top * ss(.030, .0, abs(p.z + .015)) * step(p.y, .045));
    alb = mix(alb, vec3f(.10, .085, .07), flight * ss(.55, .75, u) * .8); alb = mix(alb, vec3f(.66, .58, .48), body * ss(.12, .17, p.z) * ss(hz - .03, hz - .08, p.z) * ss(.06, -.02, p.y) * .5);
    alb = mix(alb, vec3f(.16, .12, .09), body * ss(hz - .05, hz, p.z) * ss(.009, .004, abs(p.y - .076)) * .8); legC = vec3f(.10, .11, .10);
  } else if (SP < 10.5) {
    // dove: soft grey-buff with a rosy breast, black spots on the wing, dark primaries, white tips to the tail
    alb = mix(vec3f(.66, .52, .47), vec3f(.50, .45, .41), top) * (.9 + .2 * fe); alb = mix(alb, vec3f(.56, .55, .58), body * ss(hz - .06, hz, p.z) * .7);
    alb = mix(alb, vec3f(.06), arm * top * ss(.62, .72, fe)); alb = mix(alb, vec3f(.17, .15, .145), flight * ss(.50, .70, u)); alb = mix(alb, vec3f(.93), tail * ss(.24, .28, tz + abs(p.x) * .8));
    alb = mix(alb, mix(vec3f(.35, .55, .45), vec3f(.62, .34, .50), fe), body * ss(.17, .19, p.z) * ss(.225, .205, p.z) * .55); eyeC = vec3f(.80, .34, .10); legC = vec3f(.76, .24, .22);
  } else {
    // grouse: barred in brown and buff, a red comb over the eye; half of them still in winter white
    let bar = ss(.3, .7, .5 + .5 * sin(p.z * 95. + ang * 2. + fe * 7.)); let white = step(.6, i.sd);
    alb = mix(vec3f(.20, .125, .07), vec3f(.58, .42, .25), bar * .75) * (.8 + .4 * fe); alb = mix(alb, vec3f(.92, .91, .88) * (.9 + .12 * fe), max(white * ss(.25, .40, fe + .25), flight * .0 + .55 * (1. - top) * body));
    alb = mix(alb, vec3f(.05, .04, .035), tail * .85); alb = mix(alb, vec3f(.80, .07, .04), body * ss(.012, .007, length(vec2f((p.z - hz - .012) * .6, p.y - .117)))); legC = mix(vec3f(.50, .40, .30), vec3f(.88), white);
  }
  alb *= lay; alb = mix(alb, alb * shC, shaft); alb = mix(alb, billC, bill); alb = mix(alb, legC, leg); alb = eyeTint(alb, c, eyeC, .40);
  let E = sunE(i.wp.y, z) * shadow4(i.wp + n * .3);
  var col = alb * (E * sat(dot(n, L)) + amb(i.wp, n, vv.g, z) * 1.1);
  col += alb * E * sat(dot(-n, L)) * .35 * (blade + arm * .7); // sunlight through the thin feathers
  let hard = bill + step(c, -63.);
  col += E * pow(sat(dot(n, normalize(V + L))), mix(26., 90., hard)) * mix(sp, .7, hard);
  return fin(fog(col, i.wp, z));
}
`;

// ---------------------------------------------------------------- water surface seen from below
export const W_SURF = S_B + /*wgsl*/`
struct VO { @builtin(position) cp: vec4f, @location(0) wp: vec3f, @location(1) rp: vec2f };
// a disc of ${SURF_R} rings x ${SURF_S} segments around the camera, rings packed close near it, displaced by the swell
@vertex fn vs(@builtin(vertex_index) vi: u32) -> VO {
  var o: VO;
  let q = vi / 6u; let c = vi % 6u;
  let ring = f32(q / ${SURF_S}u + select(0u, 1u, c == 2u || c == 3u || c == 5u));
  let seg = f32(q % ${SURF_S}u + select(0u, 1u, c == 1u || c == 4u || c == 5u));
  let u = ring / ${SURF_R}.; let r = 900. * u * u * sqrt(u); let a = seg * (TAU / ${SURF_S}.);
  o.rp = g.cam.xz + r * vec2f(cos(a), sin(a));
  let sw = swell(o.rp, g.cam.w, r);
  o.wp = vec3f(o.rp.x, 0., o.rp.y) + sw.o;
  o.cp = g.vp * vec4f(o.wp, 1.);
  return o;
}
@fragment fn fs(i: VO) -> @location(0) vec4f {
  let v = i.wp - g.cam.xyz; let d = length(v); let V = v / d;
  let fl = ss(260., 60., d);
  let s = (textureSample(tW, sR, i.wp.xz / 13.).ba + textureSample(tW, sR, i.wp.zx / 4.7 + .2).ba * .7 + textureSample(tW, sR, i.wp.xz / 37. + .6).ba * .8) * fl;
  let sn = swell(i.rp, g.cam.w, length(i.rp - g.cam.xz)).n;
  let n = -normalize(sn / sn.y + vec3f(s.x * .8, 0., s.y * .8));
  let ci = sat(dot(V, -n));
  let k = 1. - 1.769 * (1. - ci * ci);
  let win = ss(0., .22, k);
  let rr = refract(V, n, 1.33);
  let sd = max(dot(rr, g.sun.xyz), 0.);
  let fr = pow(1. - sqrt(max(k, 0.)), 5.);
  let sky = (vec3f(.30, .78, 1.) * 1.3 * clamp(1. + 3.8 * (s.x * .6 - s.y * .8), .25, 3.) + vec3f(1., .95, .85) * (pow(sd, 60.) * 1.3 + pow(sd, 500.) * 12.)) * (1. - fr);
  let z = zone(i.wp);
  let R = reflect(V, n);
  let refl = fogIn(i.wp, R, 300., z, g.sun.xyz) * 1.15;
  let c = mix(refl, sky, win);
  return fin(fog(c, i.wp, z));
}
// seen from above (alpha blended over what lies under it, premultiplied): the sky reflected by the Fresnel share, the
// sun's glitter, and foam where the swell runs up an island's beach
@fragment fn fsA(i: VO) -> @location(0) vec4f {
  let v = i.wp - g.cam.xyz; let d = length(v); let V = v / d;
  let fl = ss(260., 60., d);
  let s = (textureSample(tW, sR, i.wp.xz / 13.).ba + textureSample(tW, sR, i.wp.zx / 4.7 + .2).ba * .7 + textureSample(tW, sR, i.wp.xz / 37. + .6).ba * .8) * fl * (.55 + .72 * length(g.wnd.xy)) * ss(-.25, .4, length(g.wnd.xy)) + select(vec2f(0.), rings(i.wp.xz, g.rn.w) * ss(22., 8., d) * .45, g.rn.w > .02 && d < 22.); // the wind roughens it
  let sn = swell(i.rp, g.cam.w, length(i.rp - g.cam.xz)).n;
  let n = normalize(sn / sn.y + vec3f(s.x, 0., s.y));
  let ci = sat(dot(-V, n));
  let fr = .02 + .98 * pow(1. - ci, 5.);
  var R = reflect(V, n); R.y = abs(R.y);
  let mu = sat(dot(R, g.sun.xyz));
  let cs = cloudSh(i.wp);
  var c = skyA(R) * fr + g.sunC.rgb * (pow(mu, 900.) * 60. + pow(mu, 90.) * 1.2) * fl * cs;
  var a = fr;
  for (var k = 0; k < i32(g.gp.y); k++) { // firelight glittering on the water
    let lv = g.li[k * 2].xyz - i.wp; let ld = length(lv);
    c += g.li[k * 2 + 1].rgb * (pow(sat(dot(R, lv / ld)), 260.) * 2.2 + pow(sat(dot(R, lv / ld)), 30.) * .10) * ss(90., 10., ld) * (.15 + fr);
  }
  // foam: terrain height (ground map g) within a metre or so under the surface, faded out before chunk wrap distance
  let gm = textureSample(tM, sM, i.wp.xz / ${KS * CHK}.);
  let dep = i.wp.y - (gm.g * 96. - 52.);
  let f0 = select(0., ss(.75, .05, dep), gm.g > .004) * ss(-.5, .05, dep) * ss(145., 95., d);
  let pat = textureSample(tW, sR, i.wp.xz / 4.3 + vec2f(g.cam.w * .02, 0.)).r + textureSample(tW, sR, i.wp.zx / 9.1).r * .6;
  // white horses: where the water bunches up at the crests of a high sea
  let cap = ss(.92, .62, sn.y + (.5 - pat * .5) * .25) * ss(1.1, 1.55, g.so.w) * ss(420., 120., d);
  let fo = max(f0 * ss(.35, .75, pat * .8 + f0 * .45), cap * ss(.2, .6, pat) * .85);
  c = mix(c, (g.sunC.rgb * .9 * cs + vec3f(.25, .32, .45) * (.2 + .8 * g.skyH.w) * g.cV.w) * .9, fo); a = mix(a, 1., fo * .9);
  let T = exp(-d * g.cM.w);
  return vec4f(min(mix(g.skyH.rgb * a, c, T), vec3f(40.)), a);
}
// behind everything: where no terrain is drawn, use exact ray-to-sea distance so background matches fsA & fogA identically
@vertex fn vsB(@builtin(vertex_index) i: u32) -> VO {
  var o: VO;
  let p = vec2f(f32(i & 1u), f32(i >> 1u)) * 2. - 1.;
  o.wp = g.cam.xyz + g.fwd.xyz + g.right.xyz * (p.x * g.right.w) + g.up.xyz * (p.y * g.up.w);
  o.cp = vec4f(p, 1e-7, 1.);
  return o;
}
@fragment fn fsB(i: VO) -> @location(0) vec4f {
  let rd = normalize(i.wp - g.cam.xyz);
  if (air()) {
    if (rd.y >= 0.) { return fin(skyA(rd)); }
    let dSea = min(max(g.cam.y, 0.) / max(-rd.y, 1e-4), 1200.);
    let pSea = g.cam.xyz + rd * dSea;
    return fin(mix(g.skyH.rgb, deepA(rd, zone(pSea)), exp(-dSea * g.cM.w) * ss(0., -.02, rd.y)));
  }
  let p = g.cam.xyz + rd * 240.;
  return fin(fog(vec3f(0.), p, zone(p)));
}
`;

// ---------------------------------------------------------------- lakes, pools and streams (water.js), blended over their beds, premultiplied
export const W_FRESH = S_B + /*wgsl*/`
struct FO { @builtin(position) cp: vec4f, @location(0) wp: vec3f, @location(1) f: vec3f };
@vertex fn vs(@location(0) p: vec3f, @location(1) f: vec3f) -> FO { var o: FO; o.wp = p; o.f = f; o.cp = g.vp * vec4f(p, 1.); return o; }
fn ripple(p: vec2f) -> vec2f { return textureSample(tW, sR, p / 5.3).ba + textureSample(tW, sR, p.yx / 2.1 + .3).ba * .6; }
@fragment fn fs(i: FO) -> @location(0) vec4f {
  let v = i.wp - g.cam.xyz; let d = length(v); let V = v / d; let p = i.wp.xz; let t = g.cam.w;
  let fl = ss(150., 30., d); let sp = length(i.f.yz);
  // ripples are carried by the current: two sets half a cycle apart, each faded out before it stretches
  let k0 = fract(t * .45); let k1 = fract(t * .45 + .5); let w = abs(k0 * 2. - 1.);
  let run = mix(ripple(p - i.f.yz * (k0 - .5) * 2.2), ripple(p - i.f.yz * (k1 - .5) * 2.2 + 7.7), w);
  let drops = select(vec2f(0.), rings(p, g.rn.w) * ss(22., 8., d) * .45, g.rn.w > .02 && d < 22.);
  let s = run * fl * (.10 + .16 * length(g.wnd.xy) + min(sp, 2.5) * .22) + drops;
  let n = normalize(vec3f(s.x, 1., s.y)); let ci = sat(dot(-V, n)); let fr = .02 + .98 * pow(1. - ci, 5.);
  var R = reflect(V, n); R.y = abs(R.y);
  let mu = sat(dot(R, g.sun.xyz)); let sh = cloudSh(i.wp) * shadow4(i.wp + vec3f(0., .1, 0.));
  let lit = g.sunC.rgb * sh * sat(g.sun.y + .15) * .55 + vec3f(.16, .21, .28) * (.12 + .88 * g.skyH.w);
  // how much water you look through: shallows show the bed, deep water its own blue-green
  let thick = max(i.f.x, 0.) / max(ci, .4); let body = .93 * (1. - exp(-thick * .75));
  let deep = mix(vec3f(.060, .150, .115), vec3f(.018, .075, .085), ss(.3, 3., i.f.x));
  var c = deep * lit * body * (1. - fr) + skyA(R) * fr + g.sunC.rgb * sh * (pow(mu, 700.) * 32. + pow(mu, 80.) * .5) * fl;
  var a = body * (1. - fr) + fr;
  for (var k = 0; k < i32(g.gp.y); k++) {
    let lv = g.li[k * 2].xyz - i.wp; let ld = length(lv); let m = sat(dot(R, lv / ld));
    c += g.li[k * 2 + 1].rgb * (pow(m, 260.) * 2.2 + pow(m, 30.) * .10) * ss(90., 10., ld) * (.15 + fr);
  }
  // white water where it runs down steeply, and a line of it along the banks of a quick stream
  let pat = mix(textureSample(tW, sR, (p - i.f.yz * (k0 - .5) * 2.2) / 2.6).r, textureSample(tW, sR, (p - i.f.yz * (k1 - .5) * 2.2) / 2.6 + .37).r, w);
  // drawn out along the current, so it reads as streaks of broken water
  let al = i.f.yz / max(sp, .01); let q0 = p - i.f.yz * (k0 - .5) * 2.2; let q1 = p - i.f.yz * (k1 - .5) * 2.2;
  let st = mix(textureSample(tW, sR, vec2f(dot(q0, al) / 3.4, dot(q0, vec2f(-al.y, al.x)) / 1.1)).r, textureSample(tW, sR, vec2f(dot(q1, al) / 3.4, dot(q1, vec2f(-al.y, al.x)) / 1.1) + .37).r, w);
  let fo = ss(.84, 1.16, pat * .35 + st * .62 + ss(1.1, 3., sp) * .20 + ss(.22, .02, i.f.x) * ss(.4, 1.2, sp) * .18) * ss(.7, 1.9, sp) * ss(130., 60., d) * .72;
  c = mix(c, lit * 1.05, fo); a = mix(a, 1., fo);
  let edge = ss(-.03, .10, i.f.x); let T = exp(-d * g.cM.w);
  return vec4f(min(mix(g.skyH.rgb * a, c, T), vec3f(40.)), a) * edge;
}
`;

// ---------------------------------------------------------------- sprites: bubbles (alpha) and drifting particles (additive)
export const W_SPR = S_B + /*wgsl*/`
struct PO { @builtin(position) cp: vec4f, @location(0) uv: vec2f, @location(1) @interpolate(flat) c: vec4f };
// the light on a drop or flake in the air
fn airLit(p: vec3f) -> vec3f { return g.skyH.rgb * .95 + vec3f(.10, .12, .16) * (1. - g.skyH.w) + g.sunC.rgb * cloudSh(p) * .30 + g.lamp.rgb * .25 * ss(g.lamp.w, 0., distance(p, g.cam.xyz)); }
fn around(a: vec3f, off: vec3f, B: f32) -> vec3f { return g.cam.xyz + (fract((a * B + off - g.cam.xyz) / B) - .5) * B; }
// falling rain: streaks along the slant, a near shower and a coarser one behind it
@vertex fn vsRain(@builtin(vertex_index) vi: u32, @location(0) a: vec4f) -> PO {
  var o: PO; o.cp = vec4f(0., 0., -1., 1.); let q = quad(vi);
  let far = a.w > .55; let B = select(18., 36., far);
  let p = around(a.xyz, g.ro.xyz, B); let v = p - g.cam.xyz; let d = length(v);
  if (p.y < 0. || d > B * .5 || d < .5 || dot(v, g.fwd.xyz) < 0. || p.y > g.rn.z + (a.x - .5) * 3. || rainAt(p) < .5) { return o; }
  let dir = normalize(vec3f(g.rn.x, -1., g.rn.y)); let len = select(.5, 1.0, far) * (.7 + .6 * fract(a.w * 37.));
  let w0 = select(.0028, .0065, far); let w = max(w0, d * .0010);
  let x = p - dir * len * (q.y * .5 + .5) + normalize(cross(dir, v)) * q.x * w;
  o.cp = g.vp * vec4f(x, 1.); o.uv = q;
  o.c = vec4f(airLit(p), .62 * w0 / w * ss(.5, 1.6, d) * ss(B * .5, B * .36, d));
  return o;
}
@fragment fn fsRain(i: PO) -> @location(0) vec4f { let k = i.c.a * (1. - i.uv.x * i.uv.x) * ss(1., .1, abs(i.uv.y)); return vec4f(i.c.rgb * k, k); }
// snowflakes: slow, wandering
@vertex fn vsFlake(@builtin(vertex_index) vi: u32, @location(0) a: vec4f) -> PO {
  var o: PO; o.cp = vec4f(0., 0., -1., 1.); let q = quad(vi); let t = g.cam.w;
  let far = a.w > .5; let B = select(16., 36., far); let h = fract(a.w * 91.);
  let p = around(a.xyz, g.so.xyz, B) + .22 * vec3f(sin(t * (1. + h) + a.x * 60.), 0., cos(t * (1.3 - h * .5) + a.z * 70.));
  let d = distance(p, g.cam.xyz);
  if (p.y < 0. || d > B * .5 || d < .4 || p.y < g.rn.z + (a.x - .5) * 3. || rainAt(p) < .5) { return o; }
  let s0 = mix(.010, .024, h); let s = max(s0, d * .0012);
  o.cp = g.vp * vec4f(p + (g.right.xyz * q.x + g.up.xyz * q.y) * s, 1.); o.uv = q;
  o.c = vec4f(airLit(p) * 1.15, .9 * (s0 / s) * ss(.4, 1.2, d) * ss(B * .5, B * .36, d));
  return o;
}
@fragment fn fsFlake(i: PO) -> @location(0) vec4f { let k = i.c.a * ss(1., .35, length(i.uv)); return vec4f(i.c.rgb * k, k); }
// insects (insects.js places the swarms): a = foot of the swarm, share of it that is out; b = slope of the ground xz, seed
fn corner(i: u32) -> vec2f { return quad(array<u32, 6>(0u, 1u, 2u, 2u, 1u, 3u)[i]); }
// small flies: most dance in a column over one spot, a few larger ones loop about it. Wings flash, brightest against the sun
@vertex fn vsMidge(@builtin(vertex_index) vi: u32, @location(0) a: vec4f, @location(1) b: vec4f) -> PO {
  var o: PO; o.cp = vec4f(0., 0., -1., 1.); let q = corner(vi % 6u); let k = f32(vi / 6u); let t = g.cam.w;
  let sd = vec2f(k * 3.17 + .3, b.z * 91.7); let h = h22(sd); let h2 = h22(sd + 41.3); let h3 = h22(sd + 87.1);
  if (h3.x > a.w) { return o; }
  let an = h.x * TAU; let big = k < 4.; var p: vec3f;
  if (big) {
    let w = (.5 + .5 * h.y) * select(-1., 1., h2.x > .5); let R = 1.3 + 1.4 * h2.y;
    p = vec3f(cos(t * w + an) * R + .5 * sin(t * 1.7 + an), .9 + .7 * h3.y + .35 * sin(t * 1.3 + an * 2.) + .12 * sin(t * 3.7 + an), sin(t * w * 1.23 + an) * R + .5 * cos(t * 2.1 + an));
  } else {
    let f = 1.6 + 2.6 * h2;
    p = vec3f(cos(an), 0., sin(an)) * .55 * sqrt(h.y) + vec3f(0., .75 + 1.25 * h3.y, 0.)
      + .20 * vec3f(sin(t * f.x + an), 1.5 * sin(t * f.y + an * 3.), cos(t * f.y * .83 + an * 5.)) + .07 * vec3f(sin(t * 9.1 + an * 7.), sin(t * 7.3 + an * 2.), cos(t * 8.3 + an * 4.))
      + .35 * vec3f(sin(t * .31 + b.z * 60.), .3 * sin(t * .23 + b.z * 20.), cos(t * .27 + b.z * 40.)) + vec3f(g.wnd.x, 0., g.wnd.y) * .4 * sin(t * .7 + b.z * 9.);
  }
  p = a.xyz + p + vec3f(0., dot(b.xy, p.xz), 0.);
  let v = p - g.cam.xyz; let d = length(v);
  if (d < .35 || dot(v, g.fwd.xyz) < 0.) { return o; }
  let s0 = select(.0075, .0130, big) * (.8 + .4 * h.y); let s = max(s0, d * .0017);
  o.cp = g.vp * vec4f(p + (g.right.xyz * q.x + g.up.xyz * q.y) * s, 1.); o.uv = q;
  let wing = .35 + .65 * pow(.5 + .5 * sin(t * (11. + 9. * h2.x) + an * 9.), 3.); // the beat itself is far too fast to see; this is how it flickers
  let mu = sat(dot(v / d, g.sun.xyz)); let glow = 1.5 + 5. * mu * mu * mu;
  o.c = vec4f(g.sunC.rgb * vec3f(1.1, 1., .78) * shadow1(p) * wing * glow + g.skyH.rgb * .16, .95 * min(1., s0 / s * 1.5) * ss(.35, .9, d) * ss(38., 24., d));
  return o;
}
// fireflies: they drift over the grass, and each lights up for a second as it rises, then goes dark
@vertex fn vsFirefly(@builtin(vertex_index) vi: u32, @location(0) a: vec4f, @location(1) b: vec4f) -> PO {
  var o: PO; o.cp = vec4f(0., 0., -1., 1.); let q = corner(vi % 6u); let k = f32(vi / 6u);
  let sd = vec2f(k * 3.17 + .3, b.z * 91.7); let h = h22(sd); let h2 = h22(sd + 41.3); let h3 = h22(sd + 87.1);
  if (h3.x > a.w) { return o; }
  let T = 3.4 + 2.8 * h2.x; let x = g.cam.w / T + h2.y; let age = fract(x) * T; let lit = ss(0., .16, age) * ss(1.25, .35, age);
  if (lit < .004 || h22(vec2f(floor(x) * .37, sd.x + sd.y)).x < .25) { return o; } // now and then one skips its turn
  let t = g.cam.w; let an = h.x * TAU;
  var p = vec3f(cos(an), 0., sin(an)) * 5. * sqrt(h.y) + vec3f(sin(t * .31 + an * 3.) + .4 * sin(t * .83 + an), 0., cos(t * .27 + an * 5.) + .4 * cos(t * .71 + an * 2.));
  p.y = .45 + 1.5 * h3.y * h3.y + .25 * sin(t * .43 + an * 7.) + .30 * age * age;
  p = a.xyz + p + vec3f(0., dot(b.xy, p.xz), 0.);
  let d = distance(p, g.cam.xyz); if (d < .4) { return o; }
  let s0 = .085; let s = max(s0, d * .0045);
  o.cp = g.vp * vec4f(p + (g.right.xyz * q.x + g.up.xyz * q.y) * s, 1.); o.uv = q;
  o.c = vec4f(mix(vec3f(.62, 1., .10), vec3f(1., .82, .12), h.y * .6), lit * (s0 / s) * ss(.4, 1.4, d) * ss(62., 42., d));
  return o;
}
@fragment fn fsFirefly(i: PO) -> @location(0) vec4f { let r = length(i.uv); let halo = sat(1. - r); return vec4f(i.c.rgb * i.c.a * (9. * ss(.24, .06, r) + .5 * halo * halo * halo), 0.); }
// butterflies: alone or a few together, all of one kind; b.w = how many + how much of their stay has passed.
// Each is two wings and a body, 18 vertices. c = wing colour, d = colour of the pattern, kind: both lit by fsFlutter with l
struct BO { @builtin(position) cp: vec4f, @location(0) uv: vec2f, @location(1) @interpolate(flat) c: vec4f, @location(2) @interpolate(flat) d: vec4f, @location(3) @interpolate(flat) l: vec4f };
// wing colour and half span in metres (twice life size, to be seen at all): monarch, brimstone, cabbage white, common blue, morpho, swallowtail, red admiral, violet copper
const WINGS = array<vec4f, 8>(vec4f(.86, .27, .025, .088), vec4f(.86, .80, .10, .064), vec4f(.86, .86, .78, .060), vec4f(.22, .36, .88, .046), vec4f(.03, .26, .90, .122), vec4f(.90, .74, .26, .108), vec4f(.060, .032, .022, .074), vec4f(.50, .16, .66, .052));
const MARKS = array<vec3f, 8>(vec3f(.018, .012, .010), vec3f(.85, .38, .05), vec3f(.05, .05, .055), vec3f(.75, .78, .85), vec3f(.010, .012, .022), vec3f(.022, .018, .016), vec3f(.88, .15, .03), vec3f(.07, .03, .07));
// where one is at time t, from the middle of its patch: they share a wandering course, and circle about it when together
fn flit(t: f32, s: f32, h: vec2f, loose: f32) -> vec3f {
  let a = s * 60.; let b = h.x * TAU; let w = 1.1 + .7 * h.y;
  let c = vec2f(2.6 * sin(t * .23 + a) + .9 * sin(t * .61 + a * 3.), 2.6 * cos(t * .19 + a * 2.) + .9 * sin(t * .53 + a * 5.));
  let o = loose * vec2f(.50 * sin(t * w + b) + .25 * sin(t * .47 + b * 2.), .50 * cos(t * w * .9 + b) + .25 * cos(t * .39 + b * 3.)) + .10 * vec2f(sin(t * 3.1 + b), cos(t * 2.7 + b * 2.));
  return vec3f(c.x + o.x, 1.25 + .35 * sin(t * .37 + a) + .25 * sin(t * 1.3 + b) + .10 * sin(t * 3.7 + b * 2.) + loose * .3 * (h.y - .5), c.y + o.y);
}
@vertex fn vsFlutter(@builtin(vertex_index) vi: u32, @location(0) a: vec4f, @location(1) b: vec4f) -> BO {
  var o: BO; o.cp = vec4f(0., 0., -1., 1.); let k = f32(vi / 18u); let many = floor(b.w); if (k >= many) { return o; }
  let h = h22(vec2f(k * 3.17 + .3, b.z * 91.7)); let loose = step(1.5, many); let t = g.cam.w + h.y * .3;
  let kind = min(u32(fract(b.z * 37.) * 8.), 7u); let W = WINGS[kind];
  var p = flit(t, b.z, h, loose); let ahead = flit(t + .12, b.z, h, loose) - p;
  let age = b.w - many; p.y += 7. * (ss(.12, 0., age) + ss(.88, 1., age)); // they come down from above, and leave that way
  p = a.xyz + p + vec3f(0., dot(b.xy, p.xz), 0.);
  let v = p - g.cam.xyz; let d = length(v); if (d < .3 || dot(v, g.fwd.xyz) < 0.) { return o; }
  let s0 = W.w * (.85 + .3 * h.x); let s = max(s0, d * .0042);
  // quick beats with short glides between them; small ones beat faster, and the body sinks as the wings rise
  let beat = sin(t * mix(58., 34., sat(W.w * 8.)) + h.x * 40.); let go = ss(-.75, -.35, sin(t * 1.15 + h.x * 30.) + .4 * sin(t * 2.9 + h.y * 20.));
  let th = mix(.38, .38 + .95 * beat, go); p.y -= .25 * s0 * beat * go;
  let fw = normalize(vec3f(ahead.x, clamp(ahead.y, -.04, .04) + .25 * length(ahead.xz), ahead.z)); let rt = normalize(cross(fw, vec3f(0., 1., 0.))); let up = cross(rt, fw);
  let part = (vi % 18u) / 6u; let q = corner(vi % 6u); let sg1 = select(-1., 1., part == 1u); var x: vec3f; var n = up;
  if (part == 2u) { // the body turns its flat side to the viewer
    x = p + fw * q.y * s * .40 + normalize(cross(fw, v)) * q.x * s * .055; o.uv = q;
  } else {
    let u = q.x * .5 + .5; let out = rt * sg1 * cos(th) + up * sin(th); n = normalize(cross(out, fw));
    x = p + out * u * s + fw * q.y * s * .82; o.uv = vec2f(u, q.y);
  }
  o.cp = g.vp * vec4f(x, 1.);
  // both faces of a wing glow a little with the sun behind it
  let nl = dot(n, g.sun.xyz); let nv = dot(n, v); let lit = abs(nl) * select(.50, 1., nl * nv < 0.);
  o.l = vec4f(g.sunC.rgb * shadow1(p) * (lit * 1.05 + .20) + amb(p, vec3f(0., 1., 0.), 1., g.sun.w), min(1., s0 / s * 1.3) * ss(.3, .7, d) * a.w);
  o.c = vec4f(W.rgb, f32(part == 2u)); o.d = vec4f(MARKS[kind], f32(kind)); return o;
}
@fragment fn fsFlutter(i: BO) -> @location(0) vec4f {
  let q = vec2f(i.uv.x, i.uv.y * .82); let aa = max(fwidth(i.uv.y) * 2., .02); let K = i.d.w; let m = i.d.rgb;
  if (i.c.a > .5) { let k = i.l.a * ss(1., .7, length(i.uv)); return vec4f(vec3f(.030, .022, .018) * i.l.rgb * k, k); }
  // a long fore wing swept forward, over a rounder hind wing; e runs 0..1 from the middle of either to its edge
  let f = q - vec2f(.50, .36); let f1 = length(vec2f(dot(f, vec2f(.84, .54)) / .56, dot(f, vec2f(-.54, .84)) / .29));
  let f2 = length((q - vec2f(.35, -.33)) / vec2f(.40, .40)); let e = min(f1, f2); let fore = step(f1, f2); let r = length(q);
  let k = i.l.a * ss(1. + aa, 1. - aa, e); if (k < .004) { discard; }
  let rim = ss(.70, .86, e) * ss(.35, .55, r); let veins = ss(.80, .97, abs(sin(atan2(q.y, q.x + .06) * 9.))) * ss(.12, .3, r);
  let dots = ss(.45, .8, sin(atan2(q.y, q.x) * 26.)) * ss(.78, .84, e) * ss(.97, .91, e) * rim;
  var c = i.c.rgb * (.82 + .18 * ss(0., .4, r));
  if (K < .5) { c = mix(mix(c, m, max(rim, veins * .9)), vec3f(.85), dots); }                                   // monarch
  else if (K < 1.5) { c = mix(c, m, ss(.14, .07, length(q - vec2f(.42, select(-.34, .36, fore > .5)))) * .8); }   // brimstone
  else if (K < 2.5) { c = mix(c, m, max(ss(.80, .92, r) * fore, ss(.09, .06, length(q - vec2f(.55, .33)))) * .9); } // white
  else if (K < 3.5) { c = mix(c, mix(m, vec3f(.03), ss(.84, .80, e)), ss(.74, .82, e)); }                            // blue
  else if (K < 4.5) { c = mix(c * (1. + .5 * ss(.6, .2, e)), m, ss(.58, .80, e) * ss(.35, .6, r)); }                // morpho
  else if (K < 5.5) { c = mix(c, m, max(rim, ss(.2, .6, sin(q.x * 21. + q.y * 5.)) * fore * .95)); c = mix(c, vec3f(.10, .25, .75), dots * (1. - fore)); } // swallowtail
  else if (K < 6.5) { c = mix(c, m, max(fore * ss(.085, .05, abs(q.x + q.y * .5 - .68)), (1. - fore) * ss(.70, .78, e) * ss(.4, .5, r))); c = mix(c, vec3f(.85), ss(.07, .045, length(q - vec2f(.80, .56)))); } // red admiral
  else { c = mix(c, m, max(rim, ss(.5, .8, sin(q.x * 24.) * sin(q.y * 24.)) * .8)); }                              // copper
  return vec4f(c * i.l.rgb * k, k);
}
// a lightning bolt: instance 0 the main channel, 1..6 its branches, 7..13 the same again as a soft glow
fn n1(x: f32, s: f32) -> vec2f { let i = floor(x); let f = x - i; let u = f * f * (3. - 2. * f); return mix(h22(vec2f(i, s)), h22(vec2f(i + 1., s)), u) - .5; }
fn jag(u: f32, s: f32) -> vec2f { return n1(u * 4., s) * 190. + n1(u * 11., s + 3.) * 80. + n1(u * 27., s + 7.) * 34. + n1(u * 61., s + 9.) * 15.; }
fn chan(u: f32) -> vec3f { let j = jag(u, g.fl.z) * min(1., min(u * 9., (1. - u) * 28.)); return mix(vec3f(g.fl.x, 780., g.fl.y), vec3f(g.fc.y, g.baseL.x, g.fc.z), u) + vec3f(j.x, 0., j.y); }
fn twig(b: f32, v: f32) -> vec3f {
  if (b < .5) { return chan(v); }
  let h = h22(vec2f(b, g.fl.z)); let k = h22(vec2f(g.fl.z, b * 3.1)); let j = jag(v * .5, g.fl.z + b * 13.) * v;
  return chan(.08 + .11 * b) + (vec3f(h.x - .5, -.42, h.y - .5) * (260. + 320. * k.x) * v) + vec3f(j.x, 0., j.y) * .7;
}
@vertex fn vsBolt(@builtin(vertex_index) vi: u32, @builtin(instance_index) ii: u32) -> PO {
  var o: PO; let halo = ii >= 7u; let b = f32(ii % 7u); let v = f32(vi >> 1u) / 60.; let q = f32(vi & 1u) * 2. - 1.;
  let p = twig(b, v); let e = p - g.cam.xyz; let d = length(e);
  let side = normalize(cross(twig(b, v + .008) - twig(b, v - .008), e));
  let w = clamp(d * .006, .14, max(.8, d * .0012)) * select(1., .6 * (1. - .8 * v), b > .5) * select(1., 11., halo);
  o.cp = g.vp * vec4f(p + side * q * w, 1.); o.uv = vec2f(q, v);
  o.c = vec4f(vec3f(.72, .80, 1.) * g.fc.x * exp(-d * ((g.cM.w - .0018) * .25 + .00012)) * select(22., 1.1, halo) * select(1., .5 * (1. - .7 * v), b > .5), f32(halo));
  return o;
}
@fragment fn fsBolt(i: PO) -> @location(0) vec4f { let x = 1. - abs(i.uv.x); return vec4f(i.c.rgb * select(ss(0., .7, x), x * x, i.c.a > .5) * ss(0., .04, i.uv.y), 0.); }
// splashes: each lands wherever the rain map says the rain is stopped, be it ground, roof or sea
@vertex fn vsSplash(@builtin(vertex_index) vi: u32, @location(0) a: vec4f) -> PO {
  var o: PO; o.cp = vec4f(0., 0., -1., 1.); let q = quad(vi);
  let tt = g.cam.w * 4.2 + a.z * 7.; let life = fract(tt); let h = h22(a.xy * 97. + floor(tt) * 3.7);
  let R = select(9., 24., a.w > .5);
  let U = g.cam.xz + g.fwd.xz * R * .45 + g.rn.xy * (g.cam.y - 1.6) + (h - .5) * R;
  let uv = (U - g.rc.xy) * g.rc.z + .5; if (any(uv < vec2f(0.)) || any(uv >= vec2f(1.))) { return o; }
  var y = RTOP - textureLoad(tRn, vec2i(uv * ${RAIN.size}.), 0) * RSPAN;
  if (y < 1.) { y = max(y, swell(U, g.cam.w, 0.).o.y); }
  if (y > g.rn.z) { return o; }
  let p = vec3f(U.x - g.rn.x * y, y, U.y - g.rn.y * y); let d = distance(p, g.cam.xyz);
  if (d < .6) { return o; }
  let s = mix(.035, .075, a.w) * (.5 + .7 * life);
  o.cp = g.vp * vec4f(p + (normalize(vec3f(g.right.x, 0., g.right.z)) * q.x + vec3f(0., q.y * .7 + .75, 0.)) * s, 1.); o.uv = vec2f(q.x, q.y);
  o.c = vec4f(airLit(p), .5 * (1. - life) * ss(R, R * .6, d));
  return o;
}
@fragment fn fsSplash(i: PO) -> @location(0) vec4f {
  let r = length(vec2f(i.uv.x, (i.uv.y + 1.) * .62)); let an = atan2(i.uv.x, i.uv.y + 1.02);
  let k = i.c.a * ss(1., .86, r) * (ss(.45, .9, r) * (.45 + .55 * ss(-.2, .6, sin(an * 9.))) + .5 * ss(.5, 0., r));
  return vec4f(i.c.rgb * k, k);
}
struct VO { @builtin(position) cp: vec4f, @location(0) uv: vec2f, @location(1) @interpolate(flat) pr: vec4f, @location(2) wp: vec3f };
fn quad(i: u32) -> vec2f { return vec2f(f32(i & 1u), f32(i >> 1u)) * 2. - 1.; }
@vertex fn vsBub(@builtin(vertex_index) vi: u32, @location(0) a: vec4f, @location(1) b: vec4f) -> VO {
  var o: VO; let q = quad(vi); let t = g.cam.w;
  let life = fract(t * b.y / b.z + b.x);
  let h = life * b.z;
  var p = a.xyz + vec3f(0., h, 0.);
  let wob = b.w * (.3 + h * .035);
  p.x += sin(t * 1.7 + b.x * 50. + h * .6) * wob + sin(h * .13 + b.x * 9.) * b.w * 2.;
  p.z += cos(t * 1.3 + b.x * 33. + h * .5) * wob + cos(h * .11 + b.x * 7.) * b.w * 2.;
  let sz = a.w * (.55 + .7 * life) * ss(0., .03, life) * ss(0., -1.2, p.y);
  let w = p + (g.right.xyz * q.x + g.up.xyz * q.y) * sz;
  o.cp = g.vp * vec4f(w, 1.); o.uv = q; o.wp = p;
  o.pr = vec4f(b.x, sz, shadow1(p), 0.);
  return o;
}
@fragment fn fsBub(i: VO) -> @location(0) vec4f {
  let t = g.cam.w;
  let an = atan2(i.uv.y, i.uv.x + 1e-4);
  let big = ss(.04, .22, i.pr.y);
  let r = length(i.uv) / (.9 + big * .05 * sin(an * 3. + t * 5. + i.pr.x * 40.) + big * .02 * sin(an * 5. - t * 7.));
  let aa = fwidth(r) * 1.5;
  let disc = 1. - ss(1. - aa, 1., r);
  let rim = ss(.55, .98, r);
  let hl = ss(.34, .0, length(i.uv - vec2f(-.36, .42))) + .5 * ss(.2, .0, length(i.uv - vec2f(.4, -.42)));
  let z = zone(i.wp);
  let E = sunE(i.wp.y, z) * (.25 + .75 * i.pr.z);
  let hi = fogIn(i.wp, vec3f(0., 1., 0.), 80., z, g.sun.xyz) * 1.5;
  let lo = fogIn(i.wp, vec3f(0., -1., 0.), 80., z, g.sun.xyz);
  var c = mix(lo, hi, ss(-.5, .8, i.uv.y + rim * .4)) * (.5 + 1.2 * rim) + E * hl * 1.6;
  var al = disc * sat(.03 + rim * rim * rim * .9 + hl);
  let v = i.wp - g.cam.xyz; let d = length(v);
  let T = exp(-SIG.g * d) * ss(1.2, 3., d);
  c = c * T + fogIn(g.cam.xyz, v / d, d, z, g.sun.xyz) * (1. - T);
  al *= mix(.35, 1., T);
  return vec4f(min(max(c * al, vec3f(0.)), vec3f(20.)), al);
}
// ink let go under water (game/reeflife.js): a = where and when; b = seed, seconds it lasts, size
@vertex fn vsInk(@builtin(vertex_index) vi: u32, @location(0) a: vec4f, @location(1) b: vec4f) -> VO {
  var o: VO; o.cp = vec4f(0., 0., -1., 1.); let k = f32(vi / 6u); let q = quad(array<u32, 6>(0u, 1u, 2u, 2u, 1u, 3u)[vi % 6u]);
  let age = g.cam.w - a.w; if (age < 0. || age > b.y) { return o; }
  let h = h22(vec2f(k * 3.7 + .5, b.x * 77.)); let h2 = h22(vec2f(k * 1.9 + 20., b.x * 53.)); let grow = 1. - exp(-age * 1.5);
  let an = h.x * TAU; let up = h.y * 2. - 1.; let d = vec3f(cos(an) * sqrt(1. - up * up), up * .7, sin(an) * sqrt(1. - up * up));
  let p = a.xyz + (d * (.15 + .75 * h2.x) * grow + vec3f(0., .05 * age, 0.)) * b.z; let sz = b.z * (.10 + (.42 + .4 * h2.y) * grow + .04 * age);
  let turn = h2.x * 6. + age * .15; let r = vec2f(q.x * cos(turn) - q.y * sin(turn), q.x * sin(turn) + q.y * cos(turn));
  let w = p + (g.right.xyz * r.x + g.up.xyz * r.y) * sz;
  if (w.y > -.05) { return o; }
  o.cp = g.vp * vec4f(w, 1.); o.uv = q; o.wp = w; o.pr = vec4f(h.x * 7., .80 * ss(b.y, b.y * .35, age) * ss(0., .15, age) * ss(.15, .7, distance(p, g.cam.xyz)), 0., 0.);
  return o;
}
@fragment fn fsInk(i: VO) -> @location(0) vec4f {
  let n = textureSample(tD, sR, i.uv * .22 + i.pr.x).a; let r = length(i.uv) + (n - .5) * .55; let al = i.pr.y * ss(.95, .15, r);
  let z = zone(i.wp); let v = i.wp - g.cam.xyz; let d = length(v); let T = exp(-SIG.g * d);
  let c = (vec3f(.012, .010, .016) + sunE(i.wp.y, z) * .008) * T + fogIn(g.cam.xyz, v / d, d, z, g.sun.xyz) * (1. - T);
  return vec4f(c * al, al);
}
@vertex fn vsSnow(@builtin(vertex_index) vi: u32, @location(0) a: vec4f) -> VO {
  var o: VO; let q = quad(vi); let t = g.cam.w;
  let B = 44.;
  var p = a.xyz * B + vec3f(t * .22, t * .05, t * .13) + .5 * vec3f(sin(t * .3 + a.x * 60.), sin(t * .23 + a.y * 50.), cos(t * .27 + a.z * 70.));
  p = g.cam.xyz + (fract((p - g.cam.xyz) / B + .5) - .5) * B;
  let d = length(p - g.cam.xyz);
  let sz = (.012 + .045 * a.w * a.w * a.w);
  let w = p + (g.right.xyz * q.x + g.up.xyz * q.y) * max(sz, d * .0011);
  o.cp = g.vp * vec4f(w, 1.); o.uv = q; o.wp = p;
  let fade = ss(B * .5, B * .32, d) * ss(.6, 2.5, d) * min(1., sz / (d * .0011)) * ss(-.3, -1.5, p.y);
  let tw = .6 + .4 * sin(t * (1. + a.w * 2.) + a.x * 100.);
  o.pr = vec4f(fade * tw, shadow1(p), a.w, d);
  return o;
}
@fragment fn fsSnow(i: VO) -> @location(0) vec4f {
  let r = length(i.uv);
  let m = ss(1., .2, r);
  let z = zone(i.wp);
  let c = (sunE(i.wp.y, z) * i.pr.y * .8 + amb(i.wp, vec3f(0., 1., 0.), 1., z) * .3) * mix(vec3f(1.), vec3f(.7, 1., .9), i.pr.z);
  return vec4f(min(max(c * m * m * i.pr.x * exp(-SIG.g * i.pr.w), vec3f(0.)), vec3f(8.)), 0.);
}
`;

// ---------------------------------------------------------------- volumetric light shafts (half res)
export const FARZ = 5e-5; // depth of what is 2 km away, further than anything drawn under water; the background counts as that far
export const W_RAYS = S_G + W_FS + /*wgsl*/`
@group(0) @binding(0) var<uniform> g: G;
@group(0) @binding(1) var sR: sampler;
@group(0) @binding(2) var sS: sampler_comparison;
@group(0) @binding(3) var tSh: texture_depth_2d;
@group(0) @binding(4) var tW: texture_2d<f32>;
@group(0) @binding(5) var tDp: texture_depth${AA > 1 ? '_multisampled' : ''}_2d;
@group(0) @binding(6) var tV: texture_3d<f32>;
@group(0) @binding(7) var sC: sampler;
@fragment fn fs(@builtin(position) fc: vec4f) -> @location(0) vec4f {
  let dp = textureLoad(tDp, vec2i(fc.xy) * 2, 0);
  let uv = fc.xy * 2. * g.res.zw;
  let nd = vec2f(uv.x * 2. - 1., 1. - uv.y * 2.);
  let rv = g.fwd.xyz + g.right.xyz * (nd.x * g.right.w) + g.up.xyz * (nd.y * g.up.w);
  let rl = length(rv); let rd = rv / rl;
  let zl = g.fwd.w / max(dp, ${FARZ}); // kept in 16 bits: past 65504 some phones store infinity, and the blur of that is black
  var tm = min(zl * rl, 120.);
  if (rd.y > 1e-4) { tm = min(tm, (swell(g.cam.xz, g.cam.w, 0.).o.y - g.cam.y) / rd.y); tm = max(tm, 0.); } // the swell overhead, taken as level
  let ro = g.cam.xyz; let sx = g.sun.xyz; let k = kd(g.sun.w); let sgz = sg(g.sun.w);
  let dt = tm / ${RAYN}.;
  let j = ign(fc.xy);
  var acc = vec3f(0.);
  for (var n = 0; n < ${RAYN}; n++) {
    let t = (f32(n) + j) * dt;
    let p = ro + rd * t;
    let s = g.sm * vec4f(p, 1.);
    let vis = textureSampleCompareLevel(tSh, sS, vec2f(s.x * .5 + .5, .5 - s.y * .5), s.z - .0006);
    let q = p.xz - sx.xz * (p.y / sx.y);
    let pat = ss(.3, .7, textureSampleLevel(tW, sR, q / 27., 2.5).r) * ss(.15, .6, textureSampleLevel(tW, sR, q.yx / 11. + .3, 2.).r);
    let o = textureSampleLevel(tV, sC, vec3f(p.x, p.y + ${-OY}., p.z) / vec3f(${KS * CHK}., ${NY * VS}., ${KS * CHK}.), 0.).r;
    let mist = sat(1. - (o - .5) * 3.4);
    acc += exp(-sgz * t + k * (p.y / sx.y)) * (vis * (.012 + pat * 6.) * (1. + 1.2 * mist * mist));
  }
  let mu = max(dot(rd, sx), 0.);
  let ph = mix(.2 + 2.0 * mu * mu * mu, .8, g.sun.w);
  let wc = mix(WCOL + vec3f(.04, .07, .05), PCOL + vec3f(.28, .16, .12), g.sun.w);
  return vec4f(min(acc * dt * sgz * wc * g.sunC.rgb * ph * g.mis.y * g.cS.w * (1. - .55 * g.sun.w), vec3f(20.)), zl);
}
`;
// depth-aware 3x3 blur of the half-res shafts (hides the sampling dither)
export const W_RBLUR = W_FS + /*wgsl*/`
@group(0) @binding(0) var tR: texture_2d<f32>;
@fragment fn fs(@builtin(position) fc: vec4f) -> @location(0) vec4f {
  let p = vec2i(fc.xy); let mx = vec2i(textureDimensions(tR)) - 1;
  let c = textureLoad(tR, p, 0);
  var acc = vec3f(0.); var ws = 0.;
  for (var y = -1; y <= 1; y++) { for (var x = -1; x <= 1; x++) {
    let r = textureLoad(tR, clamp(p + vec2i(x, y) , vec2i(0), mx), 0);
    let w = 1. / (.03 + abs(r.a - c.a) / max(c.a, 1e-4)); // a = 0: no shafts drawn (above the water)
    acc += r.rgb * w; ws += w;
  } }
  return vec4f(acc / ws, c.a);
}
`;

// ---------------------------------------------------------------- final composite
export const W_POST = S_G + W_FS + /*wgsl*/`
@group(0) @binding(0) var<uniform> g: G;
@group(0) @binding(1) var sC: sampler;
@group(0) @binding(2) var tS: texture_2d<f32>;
@group(0) @binding(3) var tR: texture_2d<f32>;
@group(0) @binding(4) var tB: texture_2d<f32>;
@group(0) @binding(5) var tDp: texture_depth${AA > 1 ? '_multisampled' : ''}_2d;
fn tmap(x: vec3f) -> vec3f { return sat3((x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14)); }
fn sat3(x: vec3f) -> vec3f { return clamp(x, vec3f(0.), vec3f(1.)); }
@fragment fn fs(@builtin(position) fc: vec4f) -> @location(0) vec4f {
  let px = vec2i(fc.xy);
  let uv = fc.xy * g.res.zw;
  let zf = g.fwd.w / max(textureLoad(tDp, px, 0), ${FARZ});
  // depth-aware upsample of the half-res shafts
  let h = fc.xy * .5 - .5; let b = floor(h); let f = h - b; let bi = vec2i(b);
  let mx = vec2i(textureDimensions(tR)) - 1;
  var acc = vec3f(0.); var ws = 0.;
  for (var k = 0; k < 4; k++) {
    let o = vec2i(k & 1, k >> 1);
    let r = textureLoad(tR, clamp(bi + o, vec2i(0), mx), 0);
    let bw = mix(1. - f.x, f.x, f32(o.x)) * mix(1. - f.y, f.y, f32(o.y));
    let w = (bw + .02) / (.02 + abs(r.a - zf) / zf);
    acc += r.rgb * w; ws += w;
  }
  var c = textureLoad(tS, px, 0).rgb + acc / ws;
  let bl = textureSampleLevel(tB, sC, uv, 0.).rgb;
  c = mix(c, bl, .06) + bl * .03;
  c *= g.mis.x;
  let q = uv - .5;
  c *= 1. - dot(q, q) * .55;
  c = tmap(c);
  let l0 = dot(c, vec3f(.2126, .7152, .0722));
  let l = mix(l0, l0 * l0 * (3. - 2. * l0), .55);
  c *= l / max(l0, 1e-4);
  c = mix(c, vec3f(l), ss(.55, 1., l) * .1);
  c = mix(vec3f(l), c, .93) + vec3f(.008, .002, 0.);
  c = pow(max(c, vec3f(0.)), vec3f(g.gp.z));
  let n = ign(fc.xy) + ign(fc.xy + 37.) - 1.;
  return vec4f(c + n / 255., 1.);
}
`;

// ---------------------------------------------------------------- build-mode hologram preview
export const W_GHOST = S_B + /*wgsl*/`
struct VI { @location(0) p: vec3f, @location(1) n: vec4f, @location(2) a: vec4f, @location(3) b: vec4f, @location(4) c: vec4f };
struct VO { @builtin(position) cp: vec4f, @location(0) wp: vec3f, @location(1) n: vec3f, @location(2) @interpolate(flat) ok: f32 };
@vertex fn vsGhost(i: VI) -> VO {
  var o: VO;
  let wn = qrot(i.b, i.n.xyz);
  let w = i.a.xyz + qrot(i.b, i.p * i.a.w) + wn * .006;
  o.cp = g.vp * vec4f(w, 1.);
  o.cp.z += .00012 * o.cp.w; // slight reversed-Z bias so overlapping holograms never Z-fight
  o.wp = w; o.n = wn; o.ok = i.c.z;
  return o;
}
@fragment fn fsGhost(i: VO) -> @location(0) vec4f {
  let V = normalize(g.cam.xyz - i.wp);
  var n = normalize(i.n); if (dot(n, V) < 0.) { n = -n; }
  let fr = pow(1. - sat(dot(n, V)), 1.8);
  let scan = .78 + .22 * sin(i.wp.y * 18. - g.cam.w * 6.);
  let col = select(vec3f(1.3, .22, .25), vec3f(.22, 1.35, 1.15), i.ok > .5);
  let a = clamp(.24 + .58 * fr, .22, .82);
  let c = col * (.65 + 1.1 * fr) * scan;
  return vec4f(c * a, a);
}
`;
