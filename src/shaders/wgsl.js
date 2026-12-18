import { GRASS } from "../world/grass.js";
import { LV, SHADOW, AA, WATER, RAYN } from "../engine/quality.js";
import { YTOP, SWELL_Q, SWELL, KS, CHK, NY, VS, OY, SURF_R, SURF_S } from "../engine/math.js";
import { WORLD_SEED } from "../world/terrain.js";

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
struct U { n: vec4u, o: vec4f, c: vec4u, e: vec4u }; // n.w: first z layer of this dispatch
@group(0) @binding(0) var<uniform> u: U;
@group(0) @binding(1) var<storage, read_write> D: array<f32>;
@group(0) @binding(2) var<storage, read> P: array<vec4f>;
const WSEED: u32 = ${WORLD_SEED}u;
fn hash2u(ix: i32, iz: i32, s: u32) -> f32 {
  var h: u32 = bitcast<u32>(ix) * 374761393u + bitcast<u32>(iz) * 668265263u + (WSEED + s) * 1442695041u;
  h = (h ^ (h >> 13u)) * 1274126177u;
  return f32(h ^ (h >> 16u)) / 4294967296.;
}
fn vn2(p: vec2f, s: u32) -> f32 {
  let i = vec2i(floor(p)); let f = fract(p); let u = f * f * (3. - 2. * f);
  return mix(
    mix(hash2u(i.x, i.y, s), hash2u(i.x + 1, i.y, s), u.x),
    mix(hash2u(i.x, i.y + 1, s), hash2u(i.x + 1, i.y + 1, s), u.x),
    u.y
  );
}
fn fbm2(p: vec2f, n: i32, s: u32) -> f32 {
  var a = .5; var sum = 0.; var q = p;
  for (var i = 0; i < n; i++) {
    sum += a * vn2(q, s + u32(i) * 19u);
    q = q * 2.03 + vec2f(17.1, 31.7);
    a *= .5;
  }
  return sum / (1. - 2. * a);
}
fn landH(p: vec2f) -> f32 {
  let wx = (fbm2(p * .0022, 3, 11u) - .5) * 140.;
  let wz = (fbm2(p * .0022 + vec2f(5.2, 1.3), 3, 29u) - .5) * 140.;
  let q = p + vec2f(wx, wz);
  var cont = fbm2(q * .00115, 4, 101u);
  let d0 = length(p);
  let archFade = ss(700., 560., d0);
  cont = mix(cont, .28, archFade);
  cont = max(cont, .62 * ss(115., 45., d0));
  let islN = fbm2(q * .0044, 3, 211u);
  let islMask = ss(.64, .78, islN) * ss(.56, .44, cont);
  let archN = fbm2(q * .0068, 3, 211u);
  let archIsl = ss(.54, .68, archN) * ss(590., 480., d0) * ss(95., 155., d0);
  let land = clamp(mix(cont, max(cont, .65), max(islMask, archIsl)), 0., 1.);
  if (land < .49) {
    let t = ss(.49, .26, land);
    let floorN = (fbm2(p * .012, 3, 307u) - .5) * 7.5;
    return -.6 - t * 40. + floorN * (.25 + .75 * t);
  }
  let inland = ss(.49, .80, land);
  let beach = ss(.49, .55, land);
  let hills = fbm2(p * .0075, 4, 401u);
  let ridgeRaw = 1. - abs(fbm2(q * .0052, 3, 503u) * 2. - 1.);
  let ridges = pow(max(ridgeRaw, 0.), 2.1);
  let detail = (fbm2(p * .032, 2, 607u) - .5) * 2.2;
  let h = beach * 2.4 + inland * (8.5 + hills * 15. + ridges * 18. * ss(.18, .65, inland)) + detail * beach;
  return clamp(h, -46., 39.);
}
fn smax(a: f32, b: f32, k: f32) -> f32 { let h = max(k - abs(a - b), 0.) / k; return max(a, b) + h * h * k * .25; }
fn smin(a: f32, b: f32, k: f32) -> f32 { return -smax(-a, -b, k); }
fn seg2(p: vec2f, a: vec2f, b: vec2f) -> f32 { let pa = p - a; let ba = b - a; let h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-4), 0., 1.); return length(pa - ba * h); }
fn dens(p: vec3f) -> f32 {
  let lh = landH(p.xz);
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
  let crag = ss(12., 24., lh) * ss(6., 14., p.y);
  if (crag > .01) {
    let cn = (fbm(p * .12, 3) - .5) * 2.4 + (.5 - wor(p * .18)) * 1.6;
    d += crag * cn;
  }
  return min(d, ${YTOP - 1.5} - p.y);
}
@compute @workgroup_size(4, 4, 4) fn main(@builtin(global_invocation_id) id: vec3u) {
  let c = vec3u(id.x, id.y, id.z + u.n.w);
  if (any(c >= u.n.xyz)) { return; }
  var d = dens(u.o.xyz + vec3f(c) * u.o.w);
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
struct G { vp: mat4x4f, sm: mat4x4f, cam: vec4f, right: vec4f, up: vec4f, fwd: vec4f, sun: vec4f, res: vec4f, mis: vec4f, skyH: vec4f, sunC: vec4f, lamp: vec4f, baseL: vec4f };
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
// ocean swell (see SWELL in math.js): SW = direction, wavenumber, amplitude; SWB = angular speed, phase, wavelength
const SWQ = ${SWELL_Q}.;
const SW = array<vec4f, ${SWELL.length}>(${SWELL.map((w) => `vec4f(${w.slice(0, 4).map((v) => v.toFixed(6)).join(', ')})`).join(', ')});
const SWB = array<vec3f, ${SWELL.length}>(${SWELL.map((w) => `vec3f(${w.slice(4, 7).map((v) => v.toFixed(6)).join(', ')})`).join(', ')});
struct Sw { o: vec3f, n: vec3f }
// the water at rest point p (xz) at time t: o = where it has moved to (relative to p), n = the up-facing normal (not unit).
// Waves too short for the mesh at distance d are faded out.
fn swell(p: vec2f, t: f32, d: f32) -> Sw {
  var o = vec3f(0.); var tx = vec3f(1., 0., 0.); var tz = vec3f(0., 0., 1.);
  for (var i = 0; i < ${SWELL.length}; i++) {
    let a = SW[i]; let b = SWB[i];
    let A = a.w * ss(8. * b.z, 4. * b.z, d); let kA = a.z * A;
    let th = a.z * dot(a.xy, p) - b.x * t + b.y; let c = cos(th); let s = sin(th);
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
fn shUV(p: vec3f) -> vec3f { let s = g.sm * vec4f(p, 1.); return vec3f(s.x * .5 + .5, .5 - s.y * .5, s.z - .0007); }
fn shadow1(p: vec3f) -> f32 { let s = shUV(p); return textureSampleCompareLevel(tSh, sS, s.xy, s.z); }
fn shadow4(p: vec3f) -> f32 {
  let s = shUV(p); let e = 1.8 / ${SHADOW}.;
  return (textureSampleCompareLevel(tSh, sS, s.xy + vec2f(-e, -e), s.z) + textureSampleCompareLevel(tSh, sS, s.xy + vec2f(e, -e), s.z)
        + textureSampleCompareLevel(tSh, sS, s.xy + vec2f(-e, e), s.z) + textureSampleCompareLevel(tSh, sS, s.xy + vec2f(e, e), s.z)) * .25;
}
fn shadow9(p: vec3f) -> f32 {
  if (LOW) { return shadow1(p); }
  let s = shUV(p); let e = 2.1 / ${SHADOW}.; var a = 0.;
  for (var x = -1; x <= 1; x++) { for (var y = -1; y <= 1; y++) { a += textureSampleCompareLevel(tSh, sS, s.xy + vec2f(f32(x), f32(y)) * e, s.z); } }
  return a / 9.;
}
const HAZE = vec3f(.64, .79, 1.) * 1.25;
const HAZEK = .0018;
const WUP = .55; // the light the water scatters back up, against the light it scatters sideways under water
fn air() -> bool { return g.mis.w > .5; } // the camera is above the water
fn wa(y: f32) -> f32 { return ss(-.3, .3, y); } // 0 under the water, 1 in the air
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
fn sunE(y: f32, z: f32) -> vec3f { return mix(g.sunC.rgb * exp(kd(z) * (min(y, 0.) / max(g.sun.y, .12))) * (.5 + .5 * sat(-y / 30.)), g.sunC.rgb, wa(y)); }
// the volume and the ground map are windows of ${KS} x ${KS} chunks that wrap around: a chunk's slot is its index modulo ${KS}
fn vol(p: vec3f) -> vec4f { return textureSampleLevel(tV, sV, vec3f(p.x, p.y + ${-OY}., p.z) / vec3f(${KS * CHK}., ${NY * VS}., ${KS * CHK}.), 0.); }
fn amb(p: vec3f, n: vec3f, sky: f32, z: f32) -> vec3f {
  let up = n.y * .5 + .5;
  let df = g.skyH.w;
  let w = mix(vec3f(.22, .60, .80), vec3f(.34, .56, .82), z) * exp(kd(z) * min(p.y, 0.) * 1.2) * (.3 + .7 * sky) * (.24 + .76 * up * up) * 1.3 * (.55 + .45 * sat(-p.y / 30.)) * (.22 + .78 * df) + vec3f(.004, .012, .020);
  // in the air: sky above, warm/cool bounce below, scaled by day-night factor
  let skyA0 = mix(vec3f(.07, .12, .24), vec3f(.42, .58, .92) * .75, df);
  let gndA0 = mix(vec3f(.04, .05, .08), vec3f(.30, .26, .20) * .45, df);
  let a = mix(gndA0, skyA0, up) * (.35 + .65 * sky);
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
// dynamic day-night sky: horizon haze, zenith gradient, drifting clouds, sun/moon disc, and starry night sky
fn skyA(rd: vec3f) -> vec3f {
  let y = max(rd.y, 0.);
  let df = g.skyH.w;
  let zen = mix(vec3f(.012, .024, .062), vec3f(.10, .33, .95) * 1.2, df);
  var c = mix(g.skyH.rgb, zen, pow(y, .52));
  let uv = rd.xz / max(rd.y, .03) * .045 + g.cam.w * vec2f(.0011, .0004);
  let a = textureSampleLevel(tD, sR, uv, 1.).a; let b = textureSampleLevel(tD, sR, uv * 2.7 + .31, 0.).a;
  let cl = ss(.56, .8, a * .72 + b * .38) * ss(0., .14, rd.y);
  let mu = max(dot(rd, g.sun.xyz), 0.);
  let clCol = mix(vec3f(.07, .10, .18), g.sunC.rgb * 1.08 + vec3f(.18, .20, .24), df) * (.72 + .35 * b);
  c = mix(c, clCol, cl * .85);
  // crisp twinkling stars at dusk & night
  if (g.sunC.w > .01 && rd.y > .02) {
    let sp = floor(rd * 260.);
    let h1 = hs(dot(sp, vec3f(12.9898, 78.233, 37.719)));
    if (h1 > .9945) {
      let tw = .55 + .45 * sin(g.cam.w * (1.8 + fract(h1 * 91.) * 3.) + h1 * 100.);
      let stCol = mix(vec3f(.75, .88, 1.), vec3f(1., .92, .78), fract(h1 * 37.));
      c += stCol * (h1 - .9945) * 420. * tw * g.sunC.w * ss(.02, .22, rd.y) * (1. - cl * .9);
    }
  }
  c += g.sunC.rgb * (pow(mu, 12.) * .35 + pow(mu, 180.) * 1.4);
  return c + g.sunC.rgb * mix(16., 45., df) * ss(.9995, .99985, mu) * (1. - cl);
}
// deep water seen from the air, along rd (pointing down)
fn deepA(rd: vec3f, z: f32) -> vec3f { return fogIn(vec3f(0.), rd, 1e3, z, g.sun.xyz) * WUP * (.2 + .8 * g.skyH.w); }
// From the air: a point under the water is seen through the water below the surface; past draw distance fades to sky/deep water; then haze.
fn fogA(c: vec3f, wp: vec3f, z: f32) -> vec3f {
  let v = wp - g.cam.xyz; let d = length(v); let rd = v / d;
  let dh = length(v.xz);
  var col = c;
  var dHaze = d;
  if (wp.y < 0.) {
    // Use exact ray-to-water-surface distance so drawn seabed cells match fsB & fsA with zero seam or flicker
    let dSurf = select(d, min(max(g.cam.y, 0.) / max(-rd.y, 1e-4), d), rd.y < -1e-4);
    let dw = max(d - dSurf, 0.);
    col = c * exp(-sg(z) * dw) + fogIn(wp - rd * dw, rd, dw, z, g.sun.xyz) * WUP * (.2 + .8 * g.skyH.w);
    col = mix(deepA(rd, z), col, ss(172., 108., dh));
    dHaze = dSurf;
  } else if (dh > 112.) {
    // Smoothly dissolve distant islands & trees into exact sky (above horizon) or Fresnel-reflected ocean (below horizon)
    // using horizontal distance dh so they emerge gradually out of the sea mist well before the 200 m cell-cull boundary
    var bg: vec3f;
    if (rd.y < 0.) {
      let fr0 = .02 + .98 * pow(1. - sat(-rd.y), 5.);
      bg = mix(deepA(rd, z), skyA(vec3f(rd.x, abs(rd.y), rd.z)), fr0);
    } else {
      bg = skyA(rd);
    }
    col = mix(bg, col, ss(188., 112., dh));
  }
  return mix(g.skyH.rgb, col, exp(-dHaze * HAZEK));
}
fn qrot(q: vec4f, v: vec3f) -> vec3f { return v + 2. * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
`;

// ---------------------------------------------------------------- solid meshes (terrain, rocks, set pieces, sponges, coral)
export const W_SOLID = S_B + /*wgsl*/`
const GBLADES = ${GRASS.blades}.; const GRANGE = ${GRASS.range}.; const GHALF = ${GRASS.half}.; const GWIDTH = f32(${GRASS.width});
// wind offset shared by trunks and leaf cards, so leaves stay on their twigs
fn treeSway(p: vec3f, aux: f32, sc: f32, mat: f32, sd: f32) -> vec3f {
  let t = g.cam.w; let ph = sd * 40.; let h = max(p.y, 0.) * sc;
  let sw = select(.0018, .00075, mat > 10.) * h * h;
  return vec3f((sin(t * .7 + ph) * .6 + sin(t * 1.9 + ph * 1.3) * .25) * sw,
    max(aux, 0.) * sin(t * 2.6 + ph + p.x * 1.3 + p.z * 1.1) * select(.14, .055, mat > 10.) * sc,
    (cos(t * .55 + ph * .7) * .5 + sin(t * 1.7 + ph) * .2) * sw);
}
struct VI { @location(0) p: vec3f, @location(1) n: vec4f, @location(2) a: vec4f, @location(3) b: vec4f, @location(4) c: vec4f };
struct VO { @builtin(position) cp: vec4f, @location(0) wp: vec3f, @location(1) n: vec3f, @location(2) op: vec3f, @location(3) on: vec3f,
  @location(4) @interpolate(flat) m: vec4f, @location(5) @interpolate(flat) q: vec4f, @location(6) ao: f32 };
@vertex fn vs(i: VI) -> VO {
  var o: VO;
  var sc = i.a.w;
  if (i.c.x < 1.5 && i.c.z > 1.5 && g.res.x > 0.) { sc *= 1. - ss(i.c.z * .7, i.c.z, distance(i.a.xyz, g.cam.xyz) / g.mis.z); }
  var lp_ = i.p;
  if (abs(i.c.x - 18.) < .5 && i.n.w < -.45 && i.n.w > -.72) { // spin wind generator turbine blades around hub (0, 4.15, 0.74)
    let a = g.cam.w * 2.4 + i.c.y * 20.;
    let ca = cos(a); let sa = sin(a);
    let dx = lp_.x; let dy = lp_.y - 4.15;
    lp_ = vec3f(dx * ca - dy * sa, dx * sa + dy * ca + 4.15, lp_.z);
  }
  if (abs(i.c.x - 15.) < .5 && i.n.w < -.2 && i.n.w > -.5) { // raft canvas sail furling & wind billow (i.c.w = 0..1 sailOpen)
    let sail = clamp(i.c.w, .08, 1.);
    let topY = 3.90;
    let drop = topY - lp_.y;
    lp_.y = topY - drop * sail;
    let billow = sin(clamp(drop / 1.75, 0., 1.) * 3.14159) * sail;
    lp_.z -= billow * (.18 + .07 * sin(g.cam.w * 4.2 + lp_.x * 2.5));
  }
  if (i.c.w < -1.5) { // dynamic mob limb, arm, weapon, wingbeat, slither & head animation (-2 idle, -3 moving, -4 attacking)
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
  if (abs(i.c.x - 15.) > .5 && i.c.w > -.5) { w.y += sin(g.cam.w * .3 + i.c.y * 40.) * i.c.w; }
  if (i.c.w > -.5 && (abs(i.c.x - 6.) < .5 || abs(i.c.x - 12.) < .5 || abs(i.c.x - 14.) < .5)) { // palm, pine & oak wind sway
    w += treeSway(i.p, i.n.w, sc, i.c.x, i.c.y);
  }
  o.cp = g.vp * vec4f(w, 1.); o.wp = w; o.n = qrot(i.b, i.n.xyz); o.op = i.p * i.a.w + i.c.y * 37.; o.on = i.n.xyz;
  o.m = i.c; o.q = i.b; o.ao = i.n.w;
  return o;
}
// headlamp and base light, shared by solids and leaf cards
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
  if (g.baseL.w > .01) {
    let lv = g.baseL.xyz - wp; let ld = length(lv);
    let att = (1. / (1. + ld * ld * .05)) * ss(g.baseL.w, g.baseL.w * .12, ld);
    let ldir = lv / max(ld, .01);
    let lndl = .28 + .72 * sat(dot(N, ldir));
    let bcol = vec3f(1.4, 2.2, 2.6);
    c += alb * bcol * att * lndl + bcol * pow(sat(dot(N, normalize(V + ldir))), 32.) * gloss * att * .35;
  }
  return c;
}
// cardinal regions by distance and direction from the world centre
struct Rg { wN: f32, wS: f32, wE: f32, wW: f32, diag: f32, deep: f32, dist: f32 };
fn region(xz: vec2f) -> Rg {
  var r: Rg;
  r.dist = length(xz);
  let ring = ss(560., 860., r.dist); let d = xz / max(r.dist, 1.);
  r.deep = ss(1450., 2800., r.dist);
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
  let mat = i32(i.m.x + .5); let sd = i.m.y; let fl_ = select(-1., 1., ff);
  let on = normalize(i.on) * fl_; let n0 = normalize(i.n) * fl_;
  let dist = length(i.wp - g.cam.xyz);
  let ts = select(1., i.m.z, mat >= 2);
  let A = tri(i.op, on, .1 * ts); let B = tri(i.op, on, .43 * ts); let C = tri(i.op, on, 1.9 * ts); let F = tri(i.op, on, 6.7 * ts); let fk = ss(10., 1.5, dist) * f32(mat <= 1);
  let Wd = textureSample(tD, sR, vec2f(i.op.x * .06, (i.op.y + i.op.z) * .7));
  let big = textureSample(tD, sR, i.op.xz * .013 + i.op.y * .021).a;
  let big2 = textureSample(tD, sR, i.op.zx * .031 + i.op.y * .043 + .37).a;
  var sgro = 0.;
  let sk = textureSample(tD, sR, vec2f((i.op.x + i.op.z) * .33, i.op.y * .035));
  let sk2 = textureSample(tD, sR, vec2f((i.op.x - i.op.z) * 1.1, i.op.y * .11));
  let gm = textureSample(tM, sM, i.wp.xz / ${KS * CHK}.);
  let ca = caus(i.wp, dist);
  let hgt = A.h * .5 + B.h * .35 + C.h * .15;
  var bump = 1.7; var gloss = .1; var alb = vec3f(0.); var emi = vec3f(0.); var vao = 1.; var flu = 0.; var sand = 0.;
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
      let cCap = ss(2900., 3400., cDist);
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
    }
  } else if (mat == 2) {
    // whale fluke: smooth pale stone with dark streaks running along its length
    alb = mix(vec3f(.42, .47, .48), vec3f(.10, .13, .15), ss(.40, .62, sk.a * .6 + sk2.b * .5)) * (.75 + .3 * B.h);
    alb = mix(alb, vec3f(.60, .64, .62), ss(.62, .75, sk2.a) * .5);
    gloss = .9; bump = .3;
  } else if (mat == 3) {
    alb = mix(vec3f(.13, .085, .05), vec3f(.36, .25, .14), Wd.b) * (.6 + .5 * B.h);
    let pk = fract(atan2(i.op.z, 2. - i.op.y) * 7.);
    alb *= .35 + .65 * ss(0., .12, min(pk, 1. - pk));
    alb = mix(alb, vec3f(.08, .22, .16), ss(.5, .7, A.c) * .6);
    gloss = .2; bump = .7;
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
  } else if (mat == 15) {
    // crafted timber planks (ao < -.78 = green IN port, -.5..-.2 = cream sail cloth, ao > .78 = amber OUT port, ao > .45 = iron)
    if (i.ao < -.78) {
      alb = vec3f(.25, .98, .55); emi = vec3f(.16, 1.35, .52); gloss = .8; bump = .1;
    } else if (i.ao < -.2 && i.ao > -.5) {
      alb = vec3f(.92, .88, .76) * (.88 + .18 * B.h); gloss = .08; bump = .25; // cream canvas sail
    } else if (i.ao > .78) {
      alb = vec3f(1.0, .62, .18); emi = vec3f(1.6, .75, .15); gloss = .8; bump = .1;
    } else if (i.ao > .45) {
      alb = vec3f(.16, .18, .20) * (.75 + .4 * B.h);
      gloss = .75; bump = .35;
    } else if (i.ao > .28) {
      // Woven golden-tan dried palm-frond thatch
      let reed = fract((i.op.x * 5.2 + i.op.z * 1.4 + B.c * .35));
      let strand = ss(.0, .18, min(reed, 1. - reed));
      alb = mix(vec3f(.58, .48, .25), vec3f(.36, .28, .13), B.c) * (.76 + .38 * C.h) * (.84 + .16 * strand);
      gloss = .04; bump = 1.15;
    } else {
      let plank = fract((i.op.y + i.op.z * .5) * 3.2);
      let groove = ss(.0, .06, min(plank, 1. - plank));
      var wcol = mix(vec3f(.34, .21, .11), vec3f(.52, .35, .18), Wd.b) * (.72 + .42 * B.h);
      wcol *= mix(.85, 1.0, groove);
      if (i.ao > .15) { wcol *= .74; } // darker trim beams
      alb = wcol;
      gloss = .16; bump = .55;
    }
  } else if (mat == 16) {
    // dressed cut stone foundation masonry
    let row = floor(i.op.y * 2.2);
    let u = fract((i.op.x + i.op.z) * 1.1 + (row % 2.) * .5);
    let v = fract(i.op.y * 2.2);
    let mort = ss(.0, .055, min(u, 1. - u)) * ss(.0, .07, min(v, 1. - v));
    alb = mix(vec3f(.24, .25, .26), vec3f(.46, .45, .42), B.c) * (.72 + .45 * C.h) * (.65 + .35 * mort);
    if (i.ao > .2) { alb *= 1.12; }
    gloss = .12; bump = .85;
  } else if (mat == 17) {
    // obsidian runestone / mana structures (sd <= .78) & living heartwood spirit timber (sd > .78)
    if (i.ao < .5) {
      if (sd > .78) {
        let vein = ss(.58, .78, B.c) * (.75 + .25 * sin(g.cam.w * 2.2 + i.op.y * 2.));
        alb = mix(vec3f(.12, .26, .16), vec3f(.24, .46, .28), B.h);
        if (i.ao > .15) { alb *= .78; }
        emi = vec3f(.05, .36, .18) * vein;
        gloss = .32; bump = .6;
      } else {
        let rune = ss(.66, .84, B.c) * (.7 + .3 * sin(g.cam.w * 2.5 + i.op.x * 1.8));
        alb = vec3f(.13, .10, .16) * (.72 + .42 * B.h);
        emi = vec3f(.24, .08, .42) * rune;
        gloss = .45; bump = .65;
      }
    } else {
      let pulse = .88 + .12 * sin(g.cam.w * 4.5 + sd * 12.);
      alb = vec3f(.75, .96, 1.0);
      emi = vec3f(1.4, 2.2, 2.6) * pulse;
      gloss = .95; bump = .05;
    }
  } else if (mat == 18) {
    // industrial steel (sd <= .78) & Solaris photonic alloy (sd > .78)
    if (i.ao > .92) {
      let pls = .85 + .15 * sin(g.cam.w * 4. + sd * 12.);
      alb = vec3f(.55, .95, 1.0); emi = vec3f(.65, 1.85, 2.4) * pls; gloss = .95; bump = .05;
    } else if (i.ao > .75) {
      let flk = .85 + .15 * sin(g.cam.w * 11. + sd * 15.);
      alb = vec3f(1.0, .55, .15); emi = vec3f(2.6, 1.05, .20) * flk; gloss = .4; bump = .15;
    } else if (i.ao > .35) {
      alb = vec3f(.72, .38, .12) * (.78 + .35 * B.h); gloss = .55; bump = .35;
    } else if (i.ao < -.78) {
      alb = vec3f(.25, .98, .55); emi = vec3f(.16, 1.35, .52); gloss = .8; bump = .1; // glowing emerald IN port
    } else if (i.ao < -.4) {
      alb = vec3f(.86, .89, .92) * (.85 + .2 * B.h); gloss = .5; bump = .15; // white turbine blades
    } else if (sd > .78) {
      let seam = ss(.94, .99, abs(sin(i.op.y * 2.1))) + ss(.95, .995, abs(sin((i.op.x + i.op.z) * 1.6)));
      alb = mix(vec3f(.78, .85, .90), vec3f(.56, .68, .76), i.ao * 2.5) * (.86 + .18 * B.h);
      emi = vec3f(.08, .38, .52) * clamp(seam, 0., 1.);
      gloss = .78; bump = .18;
    } else {
      alb = vec3f(.20, .24, .28) * (.75 + .4 * B.h); gloss = .65; bump = .4;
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
  } else if (mat == 22) {
    // Castaway dirty forearm & clenched fist (ao < .35 = ragged dirty cloth cuff, ao >= .35 = weathered sun-tanned skin with grime)
    if (i.ao < .35) {
      alb = mix(vec3f(.22, .19, .15), vec3f(.13, .11, .09), B.c) * (.75 + .4 * C.h);
      gloss = .04; bump = .85;
    } else {
      let skin = mix(vec3f(.46, .31, .21), vec3f(.58, .41, .29), ss(.45, .92, i.ao));
      let grime = ss(.36, .76, B.c * .65 + C.h * .45);
      alb = mix(skin, vec3f(.20, .15, .10), grime * .58) * (.82 + .28 * C.h);
      vao = .68 + .32 * ss(.35, .95, i.ao);
      gloss = .06; bump = .55;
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
  sgro *= 1. - sand;
  let rip = select(0., flt * sand * ss(2.8, 1.2, i.wp.y) * cos((i.wp.x * .8 + i.wp.z * .35) * 5. + A.c * 9.) * .65, mat == 0);
  let N = normalize(qrot(i.q, normalize(on + (A.n * .85 + B.n * .65 + C.n * .45 * ss(60., 12., dist) + F.n * .5 * fk) * bump + vec3f(.8, sgro, .35) * vec3f(rip, 1., rip))));
  let L = g.sun.xyz; let V = normalize(g.cam.xyz - i.wp);
  let v1 = vol(i.wp + n0 * 1.5); let v2 = vol(i.wp + n0 * 4.5);
  let ao = (sat((v1.r - .5) * 8.) * .55 + sat((v2.r - .5) * 2.7) * .45) * vao * mix(ss(.12, .6, hgt), 1., max(sand, f32(mat == 6 || mat >= 8)));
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
  return fin(fog(c, i.wp, z));
}

// ---- leaf cards (mat 14 oak, 12 pine, 6 palms, ferns and other tropical plants), cut out of the leaf atlas. r coverage, g leaf tone, b vein, a stem
@group(1) @binding(0) var tLf: texture_2d<f32>;
struct FI { @location(0) p: vec3f, @location(1) n: vec4f, @location(2) a: vec4f, @location(3) b: vec4f, @location(4) c: vec4f, @location(5) uv: vec2f };
struct FO { @builtin(position) cp: vec4f, @location(0) wp: vec3f, @location(1) n: vec3f, @location(2) uv: vec2f, @location(3) ao: f32, @location(4) @interpolate(flat) m: vec2f };
@vertex fn vsFol(i: FI) -> FO {
  var o: FO;
  let w = i.a.xyz + qrot(i.b, i.p * i.a.w) + treeSway(i.p, i.n.w, i.a.w, i.c.x, i.c.y);
  o.cp = g.vp * vec4f(w, 1.); o.wp = w; o.n = qrot(i.b, i.n.xyz); o.uv = i.uv; o.ao = i.n.w; o.m = i.c.xy;
  return o;
}
@fragment fn fsFolSh(i: FO) { if (textureSample(tLf, sR, i.uv).r < .5) { discard; } }
@fragment fn fsFol(i: FO) -> @location(0) vec4f {
  let t = textureSample(tLf, sR, i.uv);
  // one-pixel-wide edge around the 0.5 contour, resolved by alpha-to-coverage (plain cutout without MSAA)
  let cut = ${AA > 1 ? 'sat((t.r - .5) / max(fwidth(t.r), .001) + .5)' : 'step(.5, t.r)'};
  // cards seen edge-on would draw as thin streaks: fade them out
  let face = abs(dot(normalize(cross(dpdx(i.wp), dpdy(i.wp))), normalize(g.cam.xyz - i.wp)));
  let mat = i32(i.m.x + .5); let sd = i.m.y;
  let cov = cut * select(1., ${AA > 1 ? 'select(ss(.02, .10, face), ss(.06, .24, face), mat == 14)' : 'step(select(.04, .12, mat == 14), face)'}, mat != 6);
  if (cov < .02) { discard; }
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
  let tone = .42 + .95 * t.g + .2 * t.b;
  let stem = t.a;
  let alb = mix(mix(darkL, litL, ss(.1, .9, lit)) * tone, vec3f(.17, .13, .09), stem);
  let gloss = select(.22, .36, mat == 6);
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
  c += E * litL * tone * thru * (.35 + .65 * lit) * (1. - stem);
  c += E * pow(sat(dot(N, normalize(V + L))), 24.) * gloss * .35;
  c += lamps(i.wp, N, V, alb, gloss);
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
  let thin = sqrt(keep);
  let wid = .0078 * GWIDTH * (.75 + .5 * b.y) / max(thin, .16) * stand;
  // leaning its own way, pushed by travelling gusts, and parted around the player's feet
  let ya = b.z * 6.2832;
  let tm = g.cam.w;
  let gust = textureSampleLevel(tD, sR, root.xz * .011 - tm * vec2f(.020, .009), 2.).a;
  var lean = vec2f(cos(ya), sin(ya)) * mix(.12, .62, a.z)
    + vec2f(.89, .45) * (ss(.35, .7, gust) * .55 + .07 * sin(tm * 3.1 + root.x * 2.3 + root.z * 1.7 + b.y * 4.));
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
  let alb = mix(base * hue, vec3f(dot(base, vec3f(.5))) * vec3f(1.75, 1.45, .80), straw) * mix(.42, 1.38, up);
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
  c += E * pow(sat(dot(N, normalize(V + L))), 18.) * .05 * t;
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
  if (d > 120. || dot(p - g.cam.xyz, g.fwd.xyz) < -1.) { o.cp = vec4f(0., 0., 2., 1.); return o; }
  let tw = pow(.5 + .5 * sin(t * (.35 + .9 * hs(b.x)) + b.x * 100.), 4.);
  let sz = min(max(b.z, d * .0026), d * .0045);
  let w = p + (g.right.xyz * q.x + g.up.xyz * q.y) * sz;
  o.cp = g.vp * vec4f(w, 1.); o.uv = q;
  let z = zone(p);
  let lit = .3 + 1.8 * shadow1(p) * sunE(p.y, z).g;
  let e = b.z / sz;
  o.col = pal(b.y) * (.12 + tw * 1.7) * lit * e * e * exp(-SIG.g * d) * ss(.4, 1.5, d) * 17.;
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
@vertex fn vsFish(i: VI) -> VO {
  var o: VO;
  let s = i.b.x; let h = vec3f(hs(s), hs(s + .37), hs(s + .71));
  let R = i.a.w; let t = g.cam.w;
  let ta = t * i.b.y + i.b.w * 6.3 + (h.x - .5) * (26. / R);
  let ph = i.b.w * 17.;
  let P = i.a.xyz + vec3f(R * cos(ta), 2.2 * sin(3. * ta + ph), R * .6 * sin(ta));
  let T = normalize(vec3f(-R * sin(ta), 6.6 * cos(3. * ta + ph), R * .6 * cos(ta))) * sign(i.b.y);
  let S = normalize(cross(vec3f(0., 1., 0.), T)); let Up = cross(T, S);
  let off = S * ((h.y - .5) * 5. + sin(t * .6 + s * 40.) * .5) + Up * ((h.z - .5) * 3.2 + cos(t * .5 + s * 31.) * .4);
  var l = i.p * i.b.z * (.75 + .5 * h.z);
  l.z += sin(t * 9. + s * 50. + l.x * 5.) * .22 * (.25 * i.b.z - l.x);
  let w = P + off + T * l.x + Up * l.y + S * l.z;
  o.cp = g.vp * vec4f(w, 1.); o.wp = w; o.n = T * i.n.x + Up * i.n.y + S * i.n.z; o.op = i.p; o.sd = s;
  o.lt = shadow1(w);
  return o;
}
@fragment fn fsFish(i: VO) -> @location(0) vec4f {
  let n = normalize(i.n); let L = g.sun.xyz; let V = normalize(g.cam.xyz - i.wp);
  let z = zone(i.wp); let vv = vol(i.wp);
  var alb = mix(vec3f(.50, .68, .80), vec3f(.10, .22, .40), ss(-.05, .2, i.op.y));
  alb = mix(alb, vec3f(.95, .8, .3), step(.86, fract(i.sd * 7.7)) * .6);
  let E = sunE(i.wp.y, z) * i.lt;
  var c = alb * (E * (.25 + .75 * sat(dot(n, L))) + amb(i.wp, n, vv.g, z) * 1.3);
  c += E * pow(sat(dot(n, normalize(V + L))), 24.) * 1.6 + vec3f(.3, .6, .7) * pow(1. - sat(dot(n, V)), 3.) * .25 * vv.g;
  return fin(fog(c, i.wp, z));
}
struct VS { @builtin(position) cp: vec4f, @location(0) wp: vec3f, @location(1) n: vec3f, @location(2) op: vec3f, @location(3) @interpolate(flat) sd: f32, @location(4) tip: f32 };
@vertex fn vsShark(i: VI) -> VS {
  var o: VS;
  let t = g.cam.w; let R = i.a.w; let sz = i.b.z;
  let ta = t * i.b.y + i.b.x;
  let P = i.a.xyz + vec3f(R * cos(ta), 1.8 * sin(2. * ta + i.b.w * 6.), R * .7 * sin(ta));
  let T = normalize(vec3f(-R * sin(ta), 3.6 * cos(2. * ta + i.b.w * 6.), R * .7 * cos(ta))) * sign(i.b.y);
  let S = normalize(cross(vec3f(0., 1., 0.), T)); let Up = cross(T, S);
  var l = i.p;
  let sw = sin(t * 3.4 * (.8 + .4 * i.b.w) - l.x * 4. + i.b.w * 20.);
  l.z += sw * .09 * ss(.5, -1., l.x) * (.4 + .6 * ss(.2, -.9, l.x));
  let w = P + (T * l.x + Up * l.y + S * l.z) * sz;
  o.cp = g.vp * vec4f(w, 1.); o.wp = w; o.n = T * i.n.x + Up * i.n.y + S * i.n.z; o.op = i.p; o.sd = i.b.w; o.tip = i.n.w;
  return o;
}
@fragment fn fsShark(i: VS) -> @location(0) vec4f {
  let L = g.sun.xyz; let V = normalize(g.cam.xyz - i.wp);
  var n = normalize(i.n); if (dot(n, V) < 0.) { n = -n; }
  let z = zone(i.wp); let vv = vol(i.wp);
  let dist = length(i.wp - g.cam.xyz); let ca = caus(i.wp, dist);
  let mot = textureSample(tD, sR, i.op.xz * 2.5 + i.sd).a;
  let up = ss(-.3, .5, n.y);
  var alb = mix(vec3f(.78, .80, .78), vec3f(.20, .22, .22) * (.8 + .5 * mot), up);
  alb = mix(alb, vec3f(.012, .012, .014), max(ss(.45, .85, i.tip), ss(.3, .8, -i.tip)));
  let E = sunE(i.wp.y, z) * shadow4(i.wp + n * .3);
  var c = alb * (E * sat(dot(n, L)) * (.3 + ca) + amb(i.wp, n, vv.g, z) * 1.2 + side(i.wp, n, 1., z) * .5);
  c += E * pow(sat(dot(n, normalize(V + L))), 40.) * .5 * (.3 + ca);
  return fin(fog(c, i.wp, z));
}
// barracuda: fast, straight-bodied swimmers with a little tail-driven sway
@vertex fn vsBarra(i: VI) -> VS {
  var o: VS;
  let t = g.cam.w; let R = i.a.w; let sz = i.b.z;
  let ta = t * i.b.y + i.b.x;
  let P = i.a.xyz + vec3f(R * cos(ta), 1.6 * sin(2. * ta + i.b.w * 6.), R * .7 * sin(ta));
  let T = normalize(vec3f(-R * sin(ta), 3.2 * cos(2. * ta + i.b.w * 6.), R * .7 * cos(ta))) * sign(i.b.y);
  let S = normalize(cross(vec3f(0., 1., 0.), T)); let Up = cross(T, S);
  var l = i.p;
  let sw = sin(t * 5.5 * (.9 + .2 * fract(i.b.w * 7.)) - l.x * 4. + i.b.w * 20.);
  l.z += sw * .08 * ss(.3, -.8, l.x) * (.25 + .75 * ss(0., -.8, l.x));
  let w = P + (T * l.x + Up * l.y + S * l.z) * sz;
  o.cp = g.vp * vec4f(w, 1.); o.wp = w; o.n = T * i.n.x + Up * i.n.y + S * i.n.z; o.op = i.p; o.sd = i.b.w; o.tip = i.n.w;
  return o;
}
fn barraShade(i: VS, alb: vec3f, n: vec3f) -> vec4f {
  let L = g.sun.xyz; let V = normalize(g.cam.xyz - i.wp);
  let z = zone(i.wp); let vv = vol(i.wp);
  let dist = length(i.wp - g.cam.xyz); let ca = caus(i.wp, dist);
  let E = sunE(i.wp.y, z) * shadow4(i.wp + n * .3);
  var c = alb * (E * sat(dot(n, L)) * (.3 + ca) + amb(i.wp, n, vv.g, z) * 1.2 + side(i.wp, n, 1., z) * .5);
  c += E * pow(sat(dot(n, normalize(V + L))), 36.) * .9 * (.3 + ca);
  return fin(fog(c, i.wp, z));
}
@fragment fn fsGreatBarra(i: VS) -> @location(0) vec4f {
  var n = normalize(i.n); if (dot(n, normalize(g.cam.xyz - i.wp)) < 0.) { n = -n; }
  let k = ss(-.1, .5, n.y + i.op.y * 2.);
  var alb = mix(vec3f(.80, .82, .80), vec3f(.28, .33, .33), k);
  let blot = ss(.55, .8, textureSample(tD, sR, i.op.xz * 6. + i.sd).a) * ss(-.04, .0, -i.op.y) * step(i.op.x, .45);   // dark blotches on the flank
  alb = mix(alb, vec3f(.07, .08, .08), blot * .8);
  alb = mix(alb, vec3f(.05), step(i.tip, -.5));
  return barraShade(i, alb, n);
}
@fragment fn fsChevronBarra(i: VS) -> @location(0) vec4f {
  var n = normalize(i.n); if (dot(n, normalize(g.cam.xyz - i.wp)) < 0.) { n = -n; }
  let k = ss(-.1, .5, n.y + i.op.y * 2.);
  var alb = mix(vec3f(.86, .86, .80), vec3f(.30, .38, .34), k);
  // dark chevron bars, pointing forward, along the upper flank
  let ch = abs(fract((i.op.x + abs(i.op.y) * 1.6) * 7.) - .5);
  alb = mix(alb, vec3f(.06, .07, .07), step(ch, .15) * ss(-.03, .0, i.op.y) * step(i.op.x, .5) * step(-.55, i.op.x));
  alb = mix(alb, vec3f(.95, .85, .3), ss(.5, .7, i.tip) * step(.0, i.tip) * step(i.op.x, -.6) * .8);
  alb = mix(alb, vec3f(.05), step(i.tip, -.5));
  return barraShade(i, alb, n);
}
// dolphins (flukes beat up and down, glide with a slow rise and fall) and tuna (fast, stiff, tail-driven sway)
@vertex fn vsDolphin(i: VI) -> VS {
  var o: VS;
  let t = g.cam.w; let R = i.a.w; let sz = i.b.z;
  let ta = t * i.b.y + i.b.x;
  let P = i.a.xyz + vec3f(R * cos(ta), 2.5 * sin(2. * ta + i.b.w * 6.), R * .7 * sin(ta));
  let T = normalize(vec3f(-R * sin(ta), 5. * cos(2. * ta + i.b.w * 6.), R * .7 * cos(ta))) * sign(i.b.y);
  let S = normalize(cross(vec3f(0., 1., 0.), T)); let Up = cross(T, S);
  var l = i.p;
  let sw = sin(t * 4.2 * (.9 + .2 * fract(i.b.w * 7.)) - l.x * 3. + i.b.w * 20.);
  l.y += sw * .1 * ss(.3, -1., l.x) * (.3 + .7 * ss(0., -.9, l.x));
  let w = P + (T * l.x + Up * l.y + S * l.z) * sz;
  o.cp = g.vp * vec4f(w, 1.); o.wp = w; o.n = T * i.n.x + Up * i.n.y + S * i.n.z; o.op = i.p; o.sd = i.b.w; o.tip = i.n.w;
  return o;
}
@fragment fn fsDolphin(i: VS) -> @location(0) vec4f {
  let L = g.sun.xyz; let V = normalize(g.cam.xyz - i.wp);
  var n = normalize(i.n); if (dot(n, V) < 0.) { n = -n; }
  let z = zone(i.wp); let vv = vol(i.wp);
  let dist = length(i.wp - g.cam.xyz); let ca = caus(i.wp, dist);
  let mot = textureSample(tD, sR, i.op.xz * 3. + i.sd).a;
  let up = ss(-.15, .45, n.y + i.op.y * 1.5);
  var alb = mix(vec3f(.80, .80, .78), vec3f(.30, .35, .40) * (.85 + .3 * mot), up);
  alb = mix(alb, vec3f(.15, .17, .20), ss(.1, .6, abs(i.op.z) * 4.) * step(.0, i.op.x) * .0);
  alb = mix(alb, vec3f(.015), step(i.tip, -.5));
  let E = sunE(i.wp.y, z) * shadow4(i.wp + n * .3);
  var c = alb * (E * sat(dot(n, L)) * (.3 + ca) + amb(i.wp, n, vv.g, z) * 1.2 + side(i.wp, n, 1., z) * .5);
  c += E * pow(sat(dot(n, normalize(V + L))), 50.) * .7 * (.3 + ca);
  return fin(fog(c, i.wp, z));
}
@vertex fn vsTuna(i: VI) -> VS {
  var o: VS;
  let t = g.cam.w; let R = i.a.w; let sz = i.b.z;
  let ta = t * i.b.y + i.b.x;
  let P = i.a.xyz + vec3f(R * cos(ta), 2. * sin(3. * ta + i.b.w * 6.), R * .7 * sin(ta));
  let T = normalize(vec3f(-R * sin(ta), 6. * cos(3. * ta + i.b.w * 6.), R * .7 * cos(ta))) * sign(i.b.y);
  let S = normalize(cross(vec3f(0., 1., 0.), T)); let Up = cross(T, S);
  var l = i.p;
  let sw = sin(t * 9. * (.9 + .2 * fract(i.b.w * 7.)) - l.x * 5. + i.b.w * 20.);
  l.z += sw * .09 * ss(.1, -.7, l.x) * (.2 + .8 * ss(-.1, -.8, l.x));
  let w = P + (T * l.x + Up * l.y + S * l.z) * sz;
  o.cp = g.vp * vec4f(w, 1.); o.wp = w; o.n = T * i.n.x + Up * i.n.y + S * i.n.z; o.op = i.p; o.sd = i.b.w; o.tip = i.n.w;
  return o;
}
@fragment fn fsTuna(i: VS) -> @location(0) vec4f {
  let L = g.sun.xyz; let V = normalize(g.cam.xyz - i.wp);
  var n = normalize(i.n); if (dot(n, V) < 0.) { n = -n; }
  let z = zone(i.wp); let vv = vol(i.wp);
  let dist = length(i.wp - g.cam.xyz); let ca = caus(i.wp, dist);
  let k = ss(-.1, .5, n.y + i.op.y * 2.);
  var alb = mix(vec3f(.78, .80, .82), vec3f(.05, .11, .24), k);
  alb = mix(alb, vec3f(.9, .72, .12), step(.0, i.op.y + .01) * ss(.0, .06, .09 - abs(i.op.y)) * .0 + ss(.5, .75, i.tip) * step(.0, i.tip));
  alb = mix(alb, vec3f(.01), step(i.tip, -.5));
  let E = sunE(i.wp.y, z) * shadow4(i.wp + n * .3);
  var c = alb * (E * sat(dot(n, L)) * (.3 + ca) + amb(i.wp, n, vv.g, z) * 1.2 + side(i.wp, n, 1., z) * .5);
  c += E * pow(sat(dot(n, normalize(V + L))), 30.) * 1.0 * (.3 + ca) * (1. - k * .6);
  return fin(fog(c, i.wp, z));
}
// Moorish idol and butterflyfish (the bodies swim as the schooling fish do, in vsFish)
fn reefLight(alb: vec3f, i: VO) -> vec4f {
  let L = g.sun.xyz; let V = normalize(g.cam.xyz - i.wp);
  var n = normalize(i.n); if (dot(n, V) < 0.) { n = -n; }
  let z = zone(i.wp); let vv = vol(i.wp);
  let E = sunE(i.wp.y, z) * i.lt;
  var c = alb * (E * (.25 + .75 * sat(dot(n, L))) + amb(i.wp, n, vv.g, z) * 1.3);
  c += E * pow(sat(dot(n, normalize(V + L))), 24.) * 1.2 + vec3f(.3, .6, .7) * pow(1. - sat(dot(n, V)), 3.) * .25 * vv.g;
  return fin(fog(c, i.wp, z));
}
@fragment fn fsIdol(i: VO) -> @location(0) vec4f {
  let x = i.op.x; let y = i.op.y;
  var alb = mix(vec3f(.95, .94, .88), vec3f(.98, .8, .15), ss(.06, -.02, x) * ss(-.2, -.1, x));
  alb = mix(alb, vec3f(.97, .5, .1), ss(.34, .42, x) * .85);
  alb = mix(alb, vec3f(.015, .015, .02), max(ss(.14, .17, x) * ss(.31, .28, x), ss(-.15, -.19, x)));
  alb = mix(alb, vec3f(.95, .95, .9), ss(.3, .36, y) * (1. - ss(.2, .0, x) * .0));
  alb = mix(alb, vec3f(.015, .015, .02), ss(.3, .36, y) * ss(.0, .1, x) * .9);
  alb = mix(alb, vec3f(.9, .9, .85), ss(-.5, -.54, x) * .8);
  return reefLight(alb, i);
}
@fragment fn fsButterfly(i: VO) -> @location(0) vec4f {
  let x = i.op.x; let y = i.op.y;
  var alb = mix(vec3f(.98, .85, .12), vec3f(.97, .96, .9), ss(.16, .26, x));
  alb = mix(alb, vec3f(.015, .015, .02), ss(.12, .15, x) * ss(.24, .21, x));
  let d = length(vec2f(x + .16, (y - .12) * 1.2));
  alb = mix(alb, vec3f(.95, .95, .9), ss(.07, .06, d)); alb = mix(alb, vec3f(.01, .01, .015), ss(.045, .035, d));
  alb = mix(alb, vec3f(.1, .08, .03), ss(.2, .26, abs(y)) * .5);
  alb = mix(alb, vec3f(.95, .9, .5), ss(-.3, -.5, x) * .6);
  return reefLight(alb, i);
}
// crabs and lobsters: crawl in small loops, legs lift and swing (vertex aux = how much a vertex moves)
fn crawlVS(i: VI, side: bool) -> VS {
  var o: VS;
  let t = g.cam.w; let R = i.a.w; let sz = i.b.z;
  let ta = t * i.b.y + i.b.x;
  let P = i.a.xyz + vec3f(R * cos(ta), .1 * sz, R * .7 * sin(ta));
  let T = normalize(vec3f(-R * sin(ta), 0., R * .7 * cos(ta))) * sign(i.b.y);
  let S = normalize(cross(vec3f(0., 1., 0.), T)); let Up = vec3f(0., 1., 0.);
  let bx = select(T, S, side); let bz = select(-S, T, side);
  var l = i.p; let wg = sat(i.n.w);
  let ph = i.p.x * 14. + select(0., 3.14, i.p.z > 0.) + i.b.w * 20.;
  let sp = abs(i.b.y) * R * 14. + 2.;
  l.y += max(sin(t * sp + ph), 0.) * .03 * wg;
  if (side) { l.z += cos(t * sp + ph) * .025 * wg; } else { l.x += cos(t * sp + ph) * .025 * wg; l.z += sin(t * 1.1 + i.b.w * 9. + l.x * 3.) * .06 * wg * step(.3, l.x); }
  let w = P + (bx * l.x + Up * l.y + bz * l.z) * sz;
  o.cp = g.vp * vec4f(w, 1.); o.wp = w; o.n = bx * i.n.x + Up * i.n.y + bz * i.n.z; o.op = i.p; o.sd = i.b.w; o.tip = i.n.w;
  return o;
}
@vertex fn vsCrab(i: VI) -> VS { return crawlVS(i, true); }
@vertex fn vsLobster(i: VI) -> VS { return crawlVS(i, false); }
@fragment fn fsCrab(i: VS) -> @location(0) vec4f {
  let L = g.sun.xyz; let V = normalize(g.cam.xyz - i.wp);
  var n = normalize(i.n); if (dot(n, V) < 0.) { n = -n; }
  let z = zone(i.wp); let vv = vol(i.wp);
  let dist = length(i.wp - g.cam.xyz); let ca = caus(i.wp, dist);
  let mot = textureSample(tD, sR, i.op.xz * 4.5 + i.sd).a;
  let speck = textureSample(tD, sR, i.op.xz * 14. + i.sd * 3.).b;
  var alb = mix(vec3f(.48, .12, .06), vec3f(.86, .34, .12), mot * .75 + speck * .25);
  // subtle darker dorsal carapace ridge & cream underside
  alb = mix(alb, alb * .62, ss(.02, .07, i.op.y) * ss(.6, .95, speck) * .55);
  alb = mix(alb, vec3f(.92, .80, .62), ss(.1, -.25, n.y) * .65);
  // darker tips on the open pincers, warm orange claw palms
  let isClaw = step(.22, i.tip) * step(i.tip, .45) * ss(.24, .34, i.op.x);
  alb = mix(alb, vec3f(.92, .42, .16), isClaw * .6);
  alb = mix(alb, vec3f(.12, .05, .03), isClaw * ss(.37, .42, i.tip) * .85);
  alb = mix(alb, vec3f(.01), step(i.tip, -.5));
  let E = sunE(i.wp.y, z) * shadow4(i.wp + n * .2);
  var c = alb * (E * sat(dot(n, L)) * (.3 + ca) + amb(i.wp, n, vv.g, z) * 1.2 + side(i.wp, n, 1., z) * .45);
  c += E * pow(sat(dot(n, normalize(V + L))), 42.) * .65 * (.3 + ca);
  return fin(fog(c, i.wp, z));
}
@fragment fn fsLobster(i: VS) -> @location(0) vec4f {
  let L = g.sun.xyz; let V = normalize(g.cam.xyz - i.wp);
  var n = normalize(i.n); if (dot(n, V) < 0.) { n = -n; }
  let z = zone(i.wp); let vv = vol(i.wp);
  let dist = length(i.wp - g.cam.xyz); let ca = caus(i.wp, dist);
  let mot = textureSample(tD, sR, i.op.xz * 5. + i.sd).a;
  let speck = textureSample(tD, sR, i.op.xz * 15. + i.sd * 2.).b;
  var alb = mix(vec3f(.32, .09, .06), vec3f(.68, .22, .10), mot * .7 + speck * .3);
  // pale amber bands along the 6 overlapping abdomen plates
  let band = ss(.38, .49, abs(fract((i.op.x + .03) * 13.04) - .5)) * step(i.op.x, -.04) * step(-.52, i.op.x);
  alb = mix(alb, vec3f(.88, .72, .44), band * .72);
  // warm coral-orange claws, legs & sweeping antennae; dark pincer tips
  let isClaw = step(.22, i.tip) * step(i.tip, .45) * ss(.36, .48, i.op.x);
  alb = mix(alb, vec3f(.85, .32, .12), isClaw * .65);
  alb = mix(alb, vec3f(.14, .05, .03), isClaw * ss(.37, .42, i.tip) * .8);
  alb = mix(alb, vec3f(.82, .46, .20), step(.1, i.tip) * ss(.32, .55, i.op.x) * (1. - isClaw) * .55);
  alb = mix(alb, vec3f(.85, .74, .54), ss(.1, -.25, n.y) * .5);
  alb = mix(alb, vec3f(.01), step(i.tip, -.5));
  let E = sunE(i.wp.y, z) * shadow4(i.wp + n * .2);
  var c = alb * (E * sat(dot(n, L)) * (.3 + ca) + amb(i.wp, n, vv.g, z) * 1.2 + side(i.wp, n, 1., z) * .45);
  c += E * pow(sat(dot(n, normalize(V + L))), 48.) * .75 * (.3 + ca);
  return fin(fog(c, i.wp, z));
}
// boxfish: a brown one with pale speckles and a dark blue one with bright blue-white spots
fn boxSpots(i: VO, sc: f32) -> vec3f { let v = vor(i.op.xy * sc + vec2f(i.sd * 9., abs(i.op.z) * 0.) + select(0., 31., i.op.z < 0.)); return v; }
fn boxEye(alb: vec3f, i: VO) -> vec3f {
  let d = length(vec2f(i.op.x - .27, i.op.y - .06));
  var a = mix(alb, vec3f(.9, .85, .6), ss(.05, .04, d)); a = mix(a, vec3f(.01), ss(.03, .025, d)); return a;
}
@fragment fn fsBoxBrown(i: VO) -> @location(0) vec4f {
  let v = boxSpots(i, 14.);
  var alb = mix(vec3f(.62, .42, .12), vec3f(.35, .2, .06), ss(.1, .3, abs(i.op.y)) * .6);
  alb = mix(alb, vec3f(.94, .88, .62), ss(.2, .14, v.x) * .9);
  alb = mix(alb, vec3f(.85, .75, .4), ss(-.15, -.28, i.op.y) * .5);
  alb = mix(alb, vec3f(.7, .5, .15), ss(-.4, -.5, i.op.x) * .7);
  return reefLight(boxEye(alb, i), i);
}
@fragment fn fsBoxBlue(i: VO) -> @location(0) vec4f {
  let v = boxSpots(i, 11.);
  var alb = mix(vec3f(.03, .08, .26), vec3f(.05, .13, .38), ss(-.2, .2, i.op.y));
  alb = mix(alb, vec3f(.62, .85, .98), ss(.2, .13, v.x) * .95);
  alb = mix(alb, vec3f(.9, .82, .2), ss(.3, .4, i.op.x) * .0 + ss(.34, .39, i.op.x) * .7);
  alb = mix(alb, vec3f(.1, .2, .5), ss(-.4, -.5, i.op.x) * .6);
  return reefLight(boxEye(alb, i), i);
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
// ---- land fauna: rabbits & deer (follow live terrain height from tM)
fn landY(xz: vec2f) -> f32 { return textureSampleLevel(tM, sM, xz / ${KS * CHK}., 0.).g * 96. - 52.; }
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
  return fin(fog(c, i.wp, z));
}
@vertex fn vsRabbit(i: VI) -> VS {
  var o: VS;
  let t = g.cam.w; let R = i.a.w; let ph = i.b.x; let spd = i.b.y; let sz = i.b.z; let sd = i.b.w;
  // alternate between lively hopping (70%) and brief sniffing pauses (30%)
  let cyc = t * .22 + sd * 13.;
  let fl = floor(cyc); let fr = fract(cyc);
  let runT = fl * .70 + min(fr, .70);
  let moving = ss(.72, .66, fr) * ss(.0, .04, fr);
  let ta = runT * spd * 4.5 + ph;
  let px = i.a.x + R * cos(ta); let pz = i.a.z + R * .75 * sin(ta);
  let T = normalize(vec3f(-R * sin(ta), 0., R * .75 * cos(ta))) * sign(spd);
  let S = vec3f(-T.z, 0., T.x);
  let gy = landY(vec2f(px, pz));
  let hopPh = runT * 26. + sd * 20.;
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
@vertex fn vsShoreCrab(i: VI) -> VS {
  var o: VS;
  let t = g.cam.w; let R = i.a.w; let sz = i.b.z;
  let ta = t * i.b.y + i.b.x;
  let px = i.a.x + R * cos(ta); let pz = i.a.z + R * .7 * sin(ta);
  let gy = landY(vec2f(px, pz));
  let P = vec3f(px, gy + .10 * sz, pz);
  let T = normalize(vec3f(-R * sin(ta), 0., R * .7 * cos(ta))) * sign(i.b.y);
  let S = normalize(cross(vec3f(0., 1., 0.), T)); let Up = vec3f(0., 1., 0.);
  let bx = S; let bz = T; // crabs scuttle sideways
  var l = i.p; let wg = sat(i.n.w);
  let ph = i.p.x * 14. + select(0., 3.14, i.p.z > 0.) + i.b.w * 20.;
  let sp = abs(i.b.y) * R * 16. + 3.;
  l.y += max(sin(t * sp + ph), 0.) * .03 * wg;
  l.z += cos(t * sp + ph) * .025 * wg;
  let w = P + (bx * l.x + Up * l.y + bz * l.z) * sz;
  o.cp = g.vp * vec4f(w, 1.); o.wp = w; o.n = bx * i.n.x + Up * i.n.y + bz * i.n.z; o.op = i.p; o.sd = i.b.w; o.tip = i.n.w;
  return o;
}
@vertex fn vsLizard(i: VI) -> VS {
  var o: VS;
  let t = g.cam.w; let R = i.a.w; let sz = i.b.z;
  let cyc = t * .22 + i.b.w * 13.; let fl = floor(cyc); let fr = cyc - fl;
  let runT = fl * .70 + min(fr, .70);
  let ta = runT * i.b.y * 4.5 + i.b.x;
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
  let moving = select(0., 1., fr < .70);
  var l = i.p;
  let und = sin(t * 14. + i.b.w * 20. - l.x * 6.5) * .045 * moving;
  l.z += und * (1. - ss(.15, .45, l.x));
  let P = vec3f(px, gy + .01 * sz, pz);
  let w = P + (bx * l.x + Up * l.y + bz * l.z) * sz;
  o.cp = g.vp * vec4f(w, 1.); o.wp = w; o.n = bx * i.n.x + Up * i.n.y + bz * i.n.z; o.op = i.p; o.sd = i.b.w; o.tip = i.n.w;
  return o;
}
@fragment fn fsLizard(i: VS) -> @location(0) vec4f {
  let mot = textureSample(tD, sR, i.op.xz * 6. + i.sd).a;
  var alb = mix(vec3f(.16, .42, .14), vec3f(.38, .66, .20), mot);
  alb = mix(alb, vec3f(.72, .76, .46), ss(.1, -.25, normalize(i.n).y) * .65);
  return landShade(i, alb, .38);
}
@vertex fn vsTurkey(i: VI) -> VS {
  var o: VS;
  let t = g.cam.w; let R = i.a.w; let sz = i.b.z;
  let cyc = t * .16 + i.b.w * 17.; let fl = floor(cyc); let fr = cyc - fl;
  let walkT = fl * .65 + min(fr, .65);
  let ta = walkT * i.b.y * 3.8 + i.b.x;
  let px = i.a.x + R * cos(ta); let pz = i.a.z + R * .78 * sin(ta);
  let gy = landY(vec2f(px, pz));
  let T0 = normalize(vec3f(-R * sin(ta), 0., R * .78 * cos(ta))) * sign(i.b.y);
  let S0 = normalize(cross(T0, vec3f(0., 1., 0.)));
  let moving = select(0., 1., fr < .65);
  var l = i.p;
  // Strutting leg swing & pecking head bob when paused
  let legW = ss(.36, .12, l.y);
  l.x += sin(t * 10. + i.b.w * 25.) * .08 * moving * sign(l.z) * legW;
  let peck = (1. - moving) * max(0., sin(t * 4.5 + i.b.w * 13.)) * ss(.24, .38, l.x);
  l.y -= peck * .22;
  let P = vec3f(px, gy, pz);
  let w = P + (T0 * l.x + vec3f(0., 1., 0.) * l.y + S0 * l.z) * sz;
  o.cp = g.vp * vec4f(w, 1.); o.wp = w; o.n = T0 * i.n.x + vec3f(0., 1., 0.) * i.n.y + S0 * i.n.z; o.op = i.p; o.sd = i.b.w; o.tip = i.n.w;
  return o;
}
@fragment fn fsTurkey(i: VS) -> @location(0) vec4f {
  let fe = textureSample(tD, sR, i.op.xy * 7. + i.sd).a;
  var alb = mix(vec3f(.16, .10, .06), vec3f(.34, .21, .11), fe); // iridescent bronze-brown body
  // Banned pale-tipped tail fan (tip > .80)
  let isTail = ss(.78, .88, i.tip);
  let band = ss(.88, .96, i.tip);
  alb = mix(alb, mix(vec3f(.24, .14, .07), vec3f(.84, .74, .56), band), isTail);
  // Red wattle & bluish-red turkey head (tip in .55..75)
  let isHead = ss(.52, .60, i.tip) * ss(.76, .70, i.tip);
  alb = mix(alb, mix(vec3f(.72, .12, .10), vec3f(.48, .22, .38), ss(.78, .86, i.op.y)), isHead);
  return landShade(i, alb, .32);
}
@fragment fn fsShoreCrab(i: VS) -> @location(0) vec4f {
  let mot = textureSample(tD, sR, i.op.xz * 4.5 + i.sd).a;
  var alb = mix(vec3f(.72, .22, .10), vec3f(.95, .48, .18), mot);
  alb = mix(alb, vec3f(.94, .84, .68), ss(.1, -.25, normalize(i.n).y) * .65);
  let isClaw = step(.22, i.tip) * step(i.tip, .45) * ss(.24, .34, i.op.x);
  alb = mix(alb, vec3f(.12, .05, .03), isClaw * ss(.37, .42, i.tip) * .85);
  alb = mix(alb, vec3f(.01), step(i.tip, -.5));
  return landShade(i, alb, .45);
}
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
  let gy = landY(vec2f(px, pz));
  let gyF = landY(vec2f(px, pz) + T0.xz * .85);
  let slope = clamp((gyF - gy) / .85, -.5, .5);
  let arc = sin(lunge * 3.14159);
  let lungePitch = select(0., (cos(lunge * 3.14159) * .38), lunge > .01);
  let T = normalize(vec3f(T0.x, slope + lungePitch, T0.z));
  let S = normalize(cross(vec3f(0., 1., 0.), T));
  let Up = cross(T, S);
  var l = i.p; let aux = i.n.w;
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
  var alb = coat * (.72 + .46 * fur);
  // darker back saddle & pale silver belly
  alb = mix(alb, coat * .45, ss(.18, .02, abs(i.op.z)) * ss(.62, .80, i.op.y) * .65);
  alb = mix(alb, vec3f(.76, .74, .70), ss(.05, -.45, normalize(i.n).y) * .7);
  // glowing amber eyes (tip ~ -0.92), black nose (tip < -0.97)
  if (i.tip < -.85 && i.tip > -.96) { alb = vec3f(.95, .72, .15); }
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
  alb = mix(alb, vec3f(.12, .13, .15), max(ring, dotS) * .85 * ss(-.35, .15, normalize(i.n).y));
  alb = mix(alb, vec3f(.94, .93, .91), ss(.05, -.45, normalize(i.n).y) * .75);
  if (i.tip < -.85 && i.tip > -.96) { alb = vec3f(.75, .88, .72); }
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
  let walking = ss(.75, .67, fr) * ss(.0, .06, fr);
  let grazing = (1. - walking) * ss(.74, .82, fr) * ss(.99, .91, fr);
  let ta = walkT * spd * 13. + ph;
  let px = i.a.x + R * cos(ta); let pz = i.a.z + R * .72 * sin(ta);
  let T0 = normalize(vec3f(-R * sin(ta), 0., R * .72 * cos(ta))) * sign(spd);
  let gy = landY(vec2f(px, pz));
  let gyF = landY(vec2f(px, pz) + T0.xz * .9);
  let slope = clamp((gyF - gy) / .9, -.45, .45);
  let T = normalize(vec3f(T0.x, slope, T0.z));
  let S = normalize(cross(vec3f(0., 1., 0.), T));
  let Up = cross(T, S);
  var l = i.p; var n = i.n.xyz;
  let aux = i.n.w;
  // 4-beat diagonal walking gait on legs (aux >= 0.45)
  if (aux >= .45) {
    let wLeg = ss(.45, .98, aux);
    let diag = select(0., 3.14159, (l.x > 0.) != (l.z > 0.));
    let gp = walkT * 52. + diag + sd * 17.;
    let sw = sin(gp) * walking;
    let lift = max(cos(gp), 0.) * walking;
    l.x += sw * .26 * wLeg;
    l.y += lift * .10 * wLeg;
  } else if (aux > .02 && aux < .35) {
    // dip neck & head smoothly when grazing
    let wHead = ss(.02, .18, aux);
    l.y -= grazing * .48 * wHead;
    l.x += grazing * .18 * wHead;
  }
  // gentle body stride bob
  let bob = abs(sin(walkT * 52. + sd * 17.)) * .025 * walking;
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

// ---------------------------------------------------------------- sea birds (SP: 0 gull, 1 pelican, 2 cormorant)
export const W_BIRD = /*wgsl*/`
// Each flies an oval at its own speed (b.y, signed), banking into the turn. Gulls flap in bursts and glide with their
// wings raised, pelicans give a few slow beats and glide, cormorants beat fast all the time. A wing turns about its root
// (the tips lag and swing further); the body dips as the wings come up.
@vertex fn vsBird(i: VI) -> VS {
  var o: VS;
  let t = g.cam.w; let R = i.a.w; let sz = i.b.z; let sd = i.b.w;
  let gull = SP < .5; let pel = abs(SP - 1.) < .5;
  let soar = SP > 4.5 && SP < 7.5; // condor (5), hawk (6), eagle (7) soar on wide thermals
  let corv = SP > 2.5 && SP < 4.5; // crow (3), raven (4)
  let ibis = SP > 7.5;
  let ta = t * i.b.y + i.b.x;
  let k = select(1., .8, gull || soar); let bob = select(.3, select(1.4, 2.2, gull), gull || soar || corv);
  let P = i.a.xyz + vec3f(R * cos(ta), bob * sin(2. * ta + sd * 6.), R * k * sin(ta));
  let T = normalize(vec3f(-R * sin(ta), 2. * bob * cos(2. * ta + sd * 6.), R * k * cos(ta))) * sign(i.b.y);
  var S = normalize(cross(vec3f(0., 1., 0.), T)); var Up = cross(T, S);
  let bank = -select(.18, .36, gull || soar || corv) * sign(i.b.y);
  let S2 = S * cos(bank) + Up * sin(bank); Up = Up * cos(bank) - S * sin(bank); S = S2;
  let f = select(select(select(4.4, 1.5, pel), 2.6, gull), select(select(3.4, 1.35, soar), 2.8, ibis), SP > 2.5);
  let gate = select(
    select(select(1., ss(.35, .75, sin(t * .3 + sd * 20.)), pel), ss(-.3, .4, sin(t * .45 + sd * 20.)), gull),
    select(select(ss(-.1, .5, sin(t * .55 + sd * 20.)), ss(.55, .90, sin(t * .22 + sd * 20.)), soar), ss(-.4, .3, sin(t * .5 + sd * 20.)), ibis),
    SP > 2.5
  );
  let amp = select(select(.7, .55, pel), select(.75, .48, soar), gull || soar) * gate;
  let glide = select(select(.04, .03, pel), select(.16, .10, soar), gull || soar) * (1. - gate);
  let u = i.n.w; let au = abs(u); let s = sign(u);
  let fp = TAU * f * t + sd * 30. - au * .9;
  var l = i.p; var n = i.n.xyz;
  if (au > 0.) {
    let th = s * (glide + amp * sin(fp) * (.75 + .5 * au)); let c = cos(th); let sn = sin(th);
    let rx = l.x - s * .07;
    l = vec3f(s * .07 + rx * c - l.y * sn, rx * sn + l.y * c, l.z);
    n = vec3f(n.x * c - n.y * sn, n.x * sn + n.y * c, n.z);
  }
  l.y -= .05 * amp * sin(fp);
  let w = P + (S * l.x + Up * l.y + T * l.z) * sz;
  o.cp = g.vp * vec4f(w, 1.); o.wp = w; o.n = S * n.x + Up * n.y + T * n.z; o.op = i.p; o.sd = sd; o.tip = u;
  return o;
}
@fragment fn fsBird(i: VS) -> @location(0) vec4f {
  let L = g.sun.xyz; let V = normalize(g.cam.xyz - i.wp);
  let n0 = normalize(i.n); var n = n0; if (dot(n, V) < 0.) { n = -n; }
  let z = zone(i.wp); let vv = vol(i.wp);
  let au = abs(i.tip); let p = i.op; let body = f32(au < .03);
  let top = ss(-.25, .35, n0.y);
  let fe = textureSample(tD, sR, p.xz * vec2f(6., 3.) + i.sd).a; // feathering
  var alb: vec3f; var sp = .08;
  if (SP < .5) {
    // herring gull: white with a grey back and wings, black wing tips, yellow bill
    alb = vec3f(.93, .94, .95);
    alb = mix(alb, vec3f(.56, .61, .67), top * max(ss(.05, .14, au), body * ss(-.2, -.05, p.z) * ss(.04, .08, p.y)));
    alb = mix(alb, vec3f(.04), ss(.74, .84, au));
    alb = mix(alb, vec3f(.97, .78, .16), ss(.4, .42, p.z) * body);
  } else if (SP < 1.5) {
    // brown pelican: grey-brown, dark flight feathers, a pale head and neck, a long grey-orange bill
    alb = vec3f(.34, .32, .29) * (.8 + .35 * top) * (.85 + .3 * fe);
    alb = mix(alb, vec3f(.12, .11, .1), ss(.5, .75, au) + ss(-.05, -.18, p.z - (.12 - .36 * au)) * f32(au > .03) * .6);
    alb = mix(alb, vec3f(.92, .88, .74), ss(.17, .24, p.z) * body);
    alb = mix(alb, vec3f(.62, .47, .34), ss(.36, .39, p.z) * body);
  } else if (SP < 2.5) {
    // 2: cormorant: glossy black, yellow-orange patch at bill base
    alb = vec3f(.03, .035, .035) * (.8 + .4 * fe);
    alb = mix(alb, vec3f(.85, .55, .14), ss(.53, .55, p.z) * ss(.6, .58, p.z) * body);
    sp = .35;
  } else if (SP < 3.5) {
    // 3: crow: sleek charcoal-black corvid
    alb = vec3f(.045, .048, .055) * (.82 + .36 * fe);
    sp = .22;
  } else if (SP < 4.5) {
    // 4: raven: larger glossy blue-violet iridescent black
    alb = mix(vec3f(.03, .032, .048), vec3f(.07, .055, .11), top * fe);
    sp = .42;
  } else if (SP < 5.5) {
    // 5: condor: huge black scavenger with bright white underwing patch & bald pinkish-red head
    alb = vec3f(.045, .042, .040) * (.85 + .3 * fe);
    alb = mix(alb, vec3f(.90, .88, .84), ss(.18, .32, au) * ss(.72, .55, au) * (1. - top * .5));
    alb = mix(alb, vec3f(.76, .42, .38), ss(.34, .42, p.z) * body);
  } else if (SP < 6.5) {
    // 6: red-tailed hawk: warm brown back, cream mottled underside, brick-red tail
    alb = mix(vec3f(.82, .76, .64) * (.78 + .4 * fe), vec3f(.32, .20, .11) * (.82 + .35 * fe), top);
    alb = mix(alb, vec3f(.62, .20, .10), ss(-.38, -.48, p.z) * body);
    alb = mix(alb, vec3f(.85, .68, .18), ss(.41, .45, p.z) * body);
  } else if (SP < 7.5) {
    // 7: bald eagle: dark chocolate wings/body, snow-white head & tail, bright yellow hooked beak
    alb = vec3f(.16, .11, .07) * (.8 + .38 * fe);
    alb = mix(alb, vec3f(.95, .95, .93), max(ss(.24, .32, p.z), ss(-.42, -.52, p.z)) * body);
    alb = mix(alb, vec3f(.96, .76, .14), ss(.47, .51, p.z) * body);
  } else {
    // 8: ibis (scarlet or white morph based on seed), black wingtips, long crimson curved bill
    let isScarlet = i.sd > .45;
    let baseC = select(vec3f(.94, .92, .88), vec3f(.88, .20, .14), isScarlet);
    alb = baseC * (.86 + .25 * fe);
    alb = mix(alb, vec3f(.04), ss(.78, .88, au));
    alb = mix(alb, vec3f(.72, .14, .10), ss(.58, .64, p.z) * body);
  }
  let E = sunE(i.wp.y, z) * shadow4(i.wp + n * .3);
  var c = alb * (E * sat(dot(n, L)) + amb(i.wp, n, vv.g, z) * 1.1);
  c += alb * E * sat(dot(-n, L)) * .3 * (1. - body); // sunlight through the thin wings
  c += E * pow(sat(dot(n, normalize(V + L))), 30.) * sp;
  return fin(fog(c, i.wp, z));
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
  let s = (textureSample(tW, sR, i.wp.xz / 13.).ba + textureSample(tW, sR, i.wp.zx / 4.7 + .2).ba * .7 + textureSample(tW, sR, i.wp.xz / 37. + .6).ba * .8) * fl;
  let sn = swell(i.rp, g.cam.w, length(i.rp - g.cam.xz)).n;
  let n = normalize(sn / sn.y + vec3f(s.x, 0., s.y));
  let ci = sat(dot(-V, n));
  let fr = .02 + .98 * pow(1. - ci, 5.);
  var R = reflect(V, n); R.y = abs(R.y);
  let mu = sat(dot(R, g.sun.xyz));
  var c = skyA(R) * fr + g.sunC.rgb * (pow(mu, 900.) * 60. + pow(mu, 90.) * 1.2) * fl;
  var a = fr;
  // foam: terrain height (ground map g) within a metre or so under the surface, faded out before chunk wrap distance
  let gm = textureSample(tM, sM, i.wp.xz / ${KS * CHK}.);
  let dep = i.wp.y - (gm.g * 96. - 52.);
  let f0 = select(0., ss(.75, .05, dep), gm.g > .004) * ss(-.5, .05, dep) * ss(145., 95., d);
  let pat = textureSample(tW, sR, i.wp.xz / 4.3 + vec2f(g.cam.w * .02, 0.)).r + textureSample(tW, sR, i.wp.zx / 9.1).r * .6;
  let fo = f0 * ss(.35, .75, pat * .8 + f0 * .45);
  c = mix(c, (g.sunC.rgb * .9 + vec3f(.25, .32, .45) * (.2 + .8 * g.skyH.w)) * .9, fo); a = mix(a, 1., fo * .9);
  let T = exp(-d * HAZEK);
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
    return fin(mix(g.skyH.rgb, deepA(rd, zone(pSea)), exp(-dSea * HAZEK) * ss(0., -.02, rd.y)));
  }
  let p = g.cam.xyz + rd * 240.;
  return fin(fog(vec3f(0.), p, zone(p)));
}
`;

// ---------------------------------------------------------------- sprites: bubbles (alpha) and drifting particles (additive)
export const W_SPR = S_B + /*wgsl*/`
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
  let zl = g.fwd.w / max(dp, 1e-6);
  var tm = min(zl * rl, 120.);
  if (rd.y > 1e-4) { tm = min(tm, (swell(g.cam.xz, g.cam.w, 0.).o.y - g.cam.y) / rd.y); } // the swell overhead, taken as level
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
  return vec4f(min(acc * dt * sgz * wc * g.sunC.rgb * ph * g.mis.y * (1. - .55 * g.sun.w), vec3f(20.)), zl);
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
  let zf = g.fwd.w / max(textureLoad(tDp, px, 0), 1e-6);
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
  c = pow(max(c, vec3f(0.)), vec3f(1. / 2.2));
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
