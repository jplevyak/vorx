// ============================================================================
// fire: flames, smoke and sparks
// ============================================================================
// A flame is a small glowing volume, marched along the view ray and carved by rising noise. Every fire is one instance:
// a = foot of the flame, its radius; b = height, seed, strength, height the smoke may rise to; c = lean xz (per metre of
// height), smoke, how open to the wind. Colours follow hot soot, about 1100 K at the tips to 1900 K at the heart; that,
// the dark gaps between tongues and the blue root are after github.com/Leonxlnx/procedural-fire (MIT).
import { S_B } from './wgsl.js';

export const FIRE_FLOATS = 12, SMOKE_PUFFS = 44, SPARKS = 14;

export const W_FIRE = S_B + /*wgsl*/`
struct FI { @location(0) a: vec4f, @location(1) b: vec4f, @location(2) c: vec4f };
struct FO { @builtin(position) cp: vec4f, @location(0) wp: vec3f, @location(1) @interpolate(flat) a: vec4f, @location(2) @interpolate(flat) b: vec4f,
  @location(3) @interpolate(flat) c: vec4f, @location(4) @interpolate(flat) e: vec4f, @location(5) sq: vec2f };
fn corner(i: u32) -> vec2f { return vec2f(f32(i & 1u), f32(i >> 1u)) * 2. - 1.; }
fn corner6(i: u32) -> vec2f { return corner(select(i, i - 2u, i > 2u)); } // 0 1 2, 1 2 3
fn h1(x: f32) -> f32 { return fract(sin(x * 12.9898) * 43758.5453); }
fn haze(d: f32) -> f32 { return exp(-d * g.cM.w); }

@vertex fn vsFlame(@builtin(vertex_index) vi: u32, i: FI) -> FO {
  var o: FO; o.cp = vec4f(0., 0., -1., 1.); o.a = i.a; o.b = i.b; o.c = i.c;
  if (i.b.z < .01) { return o; }
  let h = i.b.x; let r = i.a.w; let lean = length(i.c.xy) * h;
  let mid = i.a.xyz + vec3f(i.c.x * h * .45, h * .56, i.c.y * h * .45);
  let e = vec2f(r * 1.65 + lean * .62, h * .70 + r * .25);
  let f = normalize(mid - g.cam.xyz + vec3f(1e-4, 0., 1e-4)); let rt = normalize(cross(f, vec3f(0., 1., 0.))); let up = cross(rt, f);
  let q = corner(vi) * 1.12;
  o.wp = mid + rt * q.x * e.x + up * q.y * max(e.y * sqrt(max(1. - f.y * f.y, 0.)), e.x);
  o.e = vec4f(mid, e.x); o.cp = g.vp * vec4f(o.wp, 1.);
  return o;
}
// radiance of hot soot, t 0..1
fn soot(t: f32) -> vec3f { return vec3f(1., .07 + .37 * t * (.4 + .6 * t), .006 + .15 * t * t * t) * mix(.45, 6.2, t * t); }
@fragment fn fsFlame(i: FO) -> @location(0) vec4f {
  let h = i.b.x; let r = i.a.w; let sd = i.b.y; let ro = g.cam.xyz; let v = i.wp - ro; let rd = normalize(v);
  let ax = vec3f(i.e.w, h * .70 + r * .25, i.e.w);
  let O = (ro - i.e.xyz) / ax; let D = rd / ax; let A = dot(D, D); let B = dot(O, D); let disc = B * B - A * (dot(O, O) - 1.);
  if (disc <= 0.) { discard; }
  let sq = sqrt(disc); let t0 = max((-B - sq) / A, .02); let t1 = (-B + sq) / A;
  if (t1 <= t0) { discard; }
  let dist = length(i.e.xyz - ro);
  let n = clamp(i32(h / dist * select(90., 45., LOW)), select(12, 10, LOW), select(26, 20, LOW));
  let dt = (t1 - t0) / f32(n); var t = t0 + dt * (.3 + .4 * ign(i.cp.xy));
  let time = g.cam.w; let v1 = 1.9 * sqrt(h); let f1 = 1. / (3.1 * r + .25 * h);
  let off = vec3f(sd * 7.31, sd * 3.17, sd * 5.77);
  var L = vec3f(0.); var Tr = 1.;
  for (var k = 0; k < n; k++) {
    let p = ro + rd * t - i.a.xyz; t += dt;
    let u = p.y / h;
    if (u < -.02 || u > 1.25) { continue; }
    let uu = max(u, 0.);
    var q = p.xz - i.c.xy * p.y * uu * 1.3;
    // slow broad sway, then tongues: the noise rides up with the gas, stretched along it
    let w1 = textureSampleLevel(tCn, sR, vec3f(q.x, (p.y - time * v1 * .8) * .42, q.y).xzy * f1 * .55 + off, 0.);
    q += (w1.ar - vec2f(.5, .48)) * r * (.35 + 2.6 * uu);
    let w2 = textureSampleLevel(tCn, sR, vec3f(q.x, (p.y - time * v1) * .40, q.y).xzy * f1 * 1.25 + off.zxy, 0.);
    let R = r * mix(.82, 1.05, ss(0., .22, uu)) * pow(max(1. - uu * .80, .02), .85);
    let m = 1. - length(q) / R;
    // a third, finer layer splits it into tongues with dark gaps between
    let w3 = textureSampleLevel(tCn, sR, vec3f(q.x, (p.y - time * v1 * 1.15) * .34, q.y).xzy * f1 * 2.7 + off.yzx, 0.).a;
    let f = m * .95 + (w2.a - .5) * (1.6 + 1.7 * uu) + (w3 - .5) * (1.3 + .9 * uu) - uu * .30 - .04;
    let den = ss(.08, .42, f) * ss(-.02, .07, u);
    if (den > 0.) {
      let T = sat(.20 + f * .95 - uu * .36);
      let a = 1. - exp(-den * dt / r * 2.8);
      L += Tr * a * soot(T); Tr *= 1. - a * .55;
    }
    // gas that has made no soot yet burns blue at the root
    L += Tr * vec3f(.03, .10, .55) * ss(.16, .02, u) * ss(-.15, .3, m) * ss(-.02, .02, u) * dt / r * .9;
  }
  let s = i.b.z * haze(dist);
  return vec4f(min(L * s, vec3f(30.)), (1. - Tr) * .55 * s);
}

// ---- smoke: puffs that rise, spread and go with the wind
@vertex fn vsSmoke(@builtin(vertex_index) vi: u32, i: FI) -> FO {
  var o: FO; o.cp = vec4f(0., 0., -1., 1.); o.a = i.a; o.c = i.c;
  if (i.c.z < .01) { return o; }
  let k = f32(vi / 6u); let q = corner6(vi % 6u); let sd = i.b.y * 3.7 + k * 1.618;
  let T = 6.5; let x = g.cam.w / T + k / ${SMOKE_PUFFS}. + h1(i.b.y); let life = fract(x); let h = h22(vec2f(floor(x), sd)); let age = life * T;
  let rise = i.b.x * (.12 + .62 * i.b.z) + 1.25 * pow(age, .86) * (.8 + .4 * h.x);
  let drift = g.wnd.xy * 3.2 * i.c.w * age * ss(-.5, 3., age);
  let sw = vec2f(sin(age * 1.1 + sd * 9.), cos(age * .9 + sd * 5.)) * .10 * age;
  let p = i.a.xyz + vec3f(i.c.x * i.b.x * .6 + drift.x + sw.x, rise, i.c.y * i.b.x * .6 + drift.y + sw.y);
  let v = p - g.cam.xyz; let d = length(v);
  let s = i.a.w * .7 + .08 + (.20 + .16 * h.y) * age;
  let al = i.c.z * .46 * ss(0., .05, life) * pow(1. - life, 1.6) * ss(i.b.w, i.b.w - .9, rise) * ss(.6, 2.2, d);
  if (al < .003) { return o; }
  let f = v / d; let rt = normalize(cross(f, vec3f(0., 1., 0.))); let up = cross(rt, f);
  o.wp = p + (rt * q.x + up * q.y) * s; o.cp = g.vp * vec4f(o.wp, 1.);
  let sky = g.skyH.rgb * .55 + g.sunC.rgb * cloudSh(p) * .16 + vec3f(.012, .014, .018) + vec3f(.55, .65, .9) * g.fc.w * .4;
  let glow = vec3f(1.25, .46, .10) * i.b.z * exp(-max(rise - i.b.x * .7, 0.) * 1.5 / (.4 + i.b.x));
  o.e = vec4f(mix(g.skyH.rgb, mix(vec3f(.80, .80, .82), vec3f(.36, .35, .34), i.b.z) * sky * 1.5 + glow * .22, haze(d)), al); o.b = vec4f(0., 0., sd, age); o.sq = q;
  return o;
}
@fragment fn fsSmoke(i: FO) -> @location(0) vec4f {
  let q = i.sq;
  let n = textureSampleLevel(tCn, sR, vec3f(q * .16 + i.b.z * 1.7, i.b.w * .045 + i.b.z), 0.);
  let a = i.e.w * ss(1., .1, length(q) + (n.a - .5) * 1.3) * (.5 + n.r) * ss(1., .8, length(q));
  return vec4f(i.e.rgb * a, a);
}

// ---- sparks: thrown up with the hot gas, cooling as they go
@vertex fn vsSpark(@builtin(vertex_index) vi: u32, i: FI) -> FO {
  var o: FO; o.cp = vec4f(0., 0., -1., 1.);
  let k = f32(vi / 6u); let q = corner6(vi % 6u); let sd = i.b.y * 5.1 + k * 2.399;
  let T = 1.1 + 1.3 * h1(sd); let x = g.cam.w / T + h1(sd + 3.); let life = fract(x); let h = h22(vec2f(floor(x) * .37, sd)); let h2 = h22(vec2f(sd, floor(x) * .71));
  if (h2.x > .42 * i.b.z || i.b.z < .05) { return o; } // most of the time a spark is waiting its turn
  let z = i.b.x; let an = h.x * TAU; let age = life * T;
  let pth = vec3f(cos(an), 0., sin(an)) * (i.a.w * .5 * sqrt(h.y) + z * .16 * age) + vec3f(0., z * (.15 + 1.5 * age - .28 * age * age) * (.7 + .5 * h2.y), 0.)
    + vec3f(sin(age * 7. + sd), 0., cos(age * 6. + sd * 2.)) * .05 * z * age;
  let w = vec3f(i.c.x, 0., i.c.y) * z * age + vec3f(g.wnd.x, 0., g.wnd.y) * 2.2 * i.c.w * age * age * .5;
  let p = i.a.xyz + pth + w; let d = distance(p, g.cam.xyz);
  if (p.y > i.a.y + i.b.w) { return o; }
  let s0 = .0065 * min(1., z * 1.3); let s = max(s0, d * .0011);
  o.wp = p + (g.right.xyz * q.x + g.up.xyz * q.y * 1.7) * s; o.cp = g.vp * vec4f(o.wp, 1.); o.sq = q;
  o.e = vec4f(mix(vec3f(14., 5.2, 1.1), vec3f(4., .6, .05), life) * (1. - life) * (s0 / s) * haze(d), 1.);
  return o;
}
@fragment fn fsSpark(i: FO) -> @location(0) vec4f { return vec4f(i.e.rgb * ss(1., .2, length(i.sq)), 0.); }
`;
