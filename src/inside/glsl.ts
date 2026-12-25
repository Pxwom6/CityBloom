/** The room's shaders: one for everything in it, one for what lies outside its windows, one for the air behind it. */

import { SPOTS } from './disco';

/** Where a corner is once its mover has moved it: `uMoves` holds a row for each (three rows of its matrix, then what glows). */
const MOVED = /* glsl */ `
uniform highp sampler2D uMoves;
attribute vec4 aColor;
attribute vec4 aInfo;
vec4 mvA; vec4 mvB; vec4 mvC; vec4 mvE;
void fetchMove() {
  int row = int(aInfo.x + aInfo.y * 256.0 + 0.5);
  mvA = texelFetch(uMoves, ivec2(0, row), 0);
  mvB = texelFetch(uMoves, ivec2(1, row), 0);
  mvC = texelFetch(uMoves, ivec2(2, row), 0);
  mvE = texelFetch(uMoves, ivec2(3, row), 0);
}
vec3 movedTo(vec3 p) { vec4 q = vec4(p, 1.0); return vec3(dot(mvA, q), dot(mvB, q), dot(mvC, q)); }
`;

export const ROOM_VERT = /* glsl */ `
#include <common>
#include <shadowmap_pars_vertex>
${MOVED}
varying vec3 vAt;
varying vec3 vNor;
varying vec4 vCol;
varying float vGlow;
varying float vGone;
void main() {
  fetchMove();
  vGone = mvE.y;
  vec3 w = movedTo(position);
  vec3 n = vec3(dot(mvA.xyz, normal), dot(mvB.xyz, normal), dot(mvC.xyz, normal));
  n /= max(length(n), 1e-5);
  vAt = w;
  vNor = n;
  vCol = vec4(pow(aColor.rgb, vec3(2.2)), aColor.a);
  vGlow = aInfo.z / 255.0 * mvE.x;
  vec4 worldPosition = vec4(w, 1.0);
  vec4 mvPosition = viewMatrix * worldPosition;
  vec3 transformedNormal = (viewMatrix * vec4(n, 0.0)).xyz;
  gl_Position = projectionMatrix * mvPosition;
  #include <shadowmap_vertex>
}`;

export const LAMPS = 8;
export const PANES = 12;

export const ROOM_FRAG = /* glsl */ `
#include <common>
#include <packing>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
uniform vec3 uUp;
uniform vec3 uDown;
uniform vec3 uKey;
uniform vec3 uKeyDir;
uniform vec3 uSun;
uniform vec3 uSunDir;
uniform int uPanes;
uniform vec4 uPaneA[${PANES}];
uniform vec4 uPaneB[${PANES}];
uniform int uLamps;
uniform vec4 uLampAt[${LAMPS}];
uniform vec3 uLampCol[${LAMPS}];
uniform sampler2D uShade;
uniform vec4 uShadeBox;
uniform float uClear;
varying vec3 vAt;
varying vec3 vNor;
varying vec4 vCol;
varying float vGlow;
varying float vGone;

${SPOTS}
/** How much of the sun reaches a spot: it has to come in at a window. */
float throughPanes(vec3 p) {
  float all = 0.0;
  for (int i = 0; i < ${PANES}; i++) {
    if (i >= uPanes) break;
    vec4 a = uPaneA[i];
    vec4 b = uPaneB[i];
    vec2 outward = vec2(b.y, -b.x);
    float d = dot(uSunDir.xz, outward);
    if (d < 0.12) continue;
    float t = dot(a.xz - p.xz, outward) / d;
    if (t < 0.0) continue;
    vec3 h = p + uSunDir * t;
    float u = dot(h.xz - a.xz, b.xy);
    float v = h.y - a.y;
    float e = 0.012 + 0.014 * t;
    float shape = floor(b.w / 8.0);
    float bars = b.w - shape * 8.0;
    float m;
    if (shape > 0.5) {
      float r = length(vec2(u / a.w, v / b.z));
      m = 1.0 - smoothstep(1.0 - e * 1.5, 1.0 + e * 1.5, r);
    } else {
      m = (1.0 - smoothstep(a.w - e, a.w + e, abs(u))) * (1.0 - smoothstep(b.z - e, b.z + e, abs(v)));
    }
    if (m <= 0.0) continue;
    float w = 0.024;
    if (bars > 1.5) m *= smoothstep(w - e * 0.6, w + e, abs(u));
    if (bars > 2.5) m *= smoothstep(w - e * 0.6, w + e, abs(v - b.z * 0.1));
    all += m;
  }
  return min(all, 1.0);
}

void main() {
  // (Somebody coming or going: in dots, more and more of them.)
  if (vGone > 0.0) {
    vec2 q = floor(mod(gl_FragCoord.xy, 4.0));
    float dots = fract((q.x * 5.0 + q.y * 11.0 + 0.5) / 16.0);
    if (dots < vGone) discard;
  }
  vec3 n = normalize(vNor);
  if (!gl_FrontFacing) n = -n;
  vec3 eye = normalize(cameraPosition - vAt);
  float shine = vCol.a;
  vec2 uv = (vAt.xz - uShadeBox.xy) * uShadeBox.zw;
  float shade = texture2D(uShade, uv).r;
  // Close to the floor, what stands about takes the light from it; upwards it opens out.
  float ao = mix(shade, 1.0, clamp(vAt.y * 1.15, 0.0, 1.0));
  vec3 light = mix(uDown, uUp, n.y * 0.5 + 0.5) * ao;
  float keyShadow = 1.0;
  float sunShadow = 1.0;
  #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
    DirectionalLightShadow s0 = directionalLightShadows[0];
    keyShadow = getShadow(directionalShadowMap[0], s0.shadowMapSize, s0.shadowIntensity, s0.shadowBias, s0.shadowRadius, vDirectionalShadowCoord[0]);
    #if NUM_DIR_LIGHT_SHADOWS > 1
      DirectionalLightShadow s1 = directionalLightShadows[1];
      sunShadow = getShadow(directionalShadowMap[1], s1.shadowMapSize, s1.shadowIntensity, s1.shadowBias, s1.shadowRadius, vDirectionalShadowCoord[1]);
    #endif
  #endif
  float k = max(dot(n, uKeyDir), 0.0);
  light += uKey * k * keyShadow * mix(1.0, ao, 0.5);
  vec3 spec = vec3(0.0);
  vec3 half0 = normalize(uKeyDir + eye);
  spec += uKey * pow(max(dot(n, half0), 0.0), 48.0) * keyShadow;
  float s = max(dot(n, uSunDir), 0.0);
  if (s > 0.0) {
    float in0 = throughPanes(vAt);
    light += uSun * s * in0 * sunShadow;
    spec += uSun * pow(max(dot(n, normalize(uSunDir + eye)), 0.0), 40.0) * in0 * sunShadow;
  }
  for (int i = 0; i < ${LAMPS}; i++) {
    if (i >= uLamps) break;
    vec3 to = uLampAt[i].xyz - vAt;
    float d2 = dot(to, to);
    float r = uLampAt[i].w;
    float fall = clamp(1.0 - d2 / (r * r), 0.0, 1.0);
    if (fall <= 0.0) continue;
    vec3 l = to / sqrt(max(d2, 1e-4));
    float nl = max((dot(n, l) + 0.25) / 1.25, 0.0);
    vec3 c = uLampCol[i] * fall * fall / (0.55 + d2 * 0.22);
    light += c * nl * mix(ao, 1.0, 0.35);
    spec += c * pow(max(dot(n, normalize(l + eye)), 0.0), 32.0) * 0.8;
  }
  // (At a party the lamps are low.)
  if (uBall.w > 0.0) light *= 1.0 - 0.5 * uBall.w;
  vec3 colour = vCol.rgb * light;
  float edge = pow(1.0 - max(dot(n, eye), 0.0), 4.0);
  colour += (spec * 0.55 + uUp * edge * 0.35) * shine;
  // (A pale floor in full sun keeps its colour.)
  colour /= 1.0 + max(0.0, max(colour.r, max(colour.g, colour.b)) - 0.45) * 0.55;
  colour += vCol.rgb * vGlow * 1.35;
  if (uBall.w > 0.0) colour += spots(vAt, n) * (0.3 + 0.8 * vCol.rgb) * uBall.w;
  float alpha = 1.0;
  if (uClear > 0.5) {
    alpha = clamp(0.2 + edge * 0.6 + dot(spec, vec3(0.33)) * shine + vGlow * 0.5, 0.0, 0.92);
  }
  gl_FragColor = vec4(colour, alpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

/** Into a shadow map: only what throws one. */
export const DEPTH_VERT = /* glsl */ `
${MOVED}
void main() {
  fetchMove();
  gl_Position = aInfo.w > 0.5 && mvE.y < 0.5 ? projectionMatrix * viewMatrix * vec4(movedTo(position), 1.0) : vec4(2.0, 2.0, 2.0, 1.0);
}`;
export const DEPTH_FRAG = /* glsl */ `void main() { gl_FragColor = vec4(1.0); }`;

/**
 * The player's head and shoulders behind something tall (a boat, a tank): a pale shape in dots. It is drawn where what
 * hides it is more than an arm's length in front of it, so never through a chair they stand at, nor through themselves.
 */
export const LOST_VERT = /* glsl */ `
${MOVED}
varying vec3 vCol;
void main() {
  fetchMove();
  vec4 at = viewMatrix * vec4(movedTo(position), 1.0);
  gl_Position = projectionMatrix * at;
  vec4 nearer = projectionMatrix * vec4(at.xy, min(at.z + 0.8, -0.35), 1.0);
  gl_Position.z = nearer.z / nearer.w * gl_Position.w;
  vCol = mix(aColor.rgb, vec3(1.0), 0.45);
}`;
export const LOST_FRAG = /* glsl */ `
varying vec3 vCol;
void main() {
  if (mod(floor(gl_FragCoord.x * 0.5) + floor(gl_FragCoord.y * 0.5), 2.0) > 0.5) discard;
  gl_FragColor = vec4(vCol, 1.0);
}`;

/** What is on the other side of the glass: painted, not built. Nearer things slide past further ones as you move. */
export const PANE_VERT = /* glsl */ `
${MOVED}
attribute vec3 aAlong;
varying vec3 vAt;
varying vec3 vRest;
varying vec3 vAlong;
void main() {
  fetchMove();
  vec3 w = movedTo(position);
  vAt = w;
  vRest = position;
  vAlong = aAlong;
  gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
}`;

export const PANE_FRAG = /* glsl */ `
#include <common>
uniform vec3 uSkyTop;
uniform vec3 uSkyLow;
uniform float uNight;
uniform float uGround;
uniform float uTime;
uniform float uHigh;
/** Leaves, spring blossom, autumn, snow lying; then falling: rain, snow, fog. */
uniform vec4 uSeason;
uniform vec3 uFall;
varying vec3 vAt;
varying vec3 vRest;
varying vec3 vAlong;

float h1(float n) { return fract(sin(n * 127.1) * 43758.5453); }
float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }

vec3 paint(float r) {
  if (r < 0.2) return vec3(0.93, 0.50, 0.42);
  if (r < 0.4) return vec3(0.97, 0.78, 0.38);
  if (r < 0.6) return vec3(0.48, 0.76, 0.72);
  if (r < 0.8) return vec3(0.62, 0.72, 0.92);
  return vec3(0.98, 0.93, 0.84);
}

void main() {
  vec3 dir = normalize(vAt - cameraPosition);
  vec2 along = vAlong.xy;
  vec2 outward = vec2(along.y, -along.x);
  float o = max(dot(dir.xz, outward), 0.08);
  vec2 slip = vec2(dot(dir.xz, along) / o, dir.y / o);
  vec2 q = vec2(dot(vRest.xz, along) + vAlong.z * 37.0, vRest.y);
  float light = uGround;

  // The sky, with its clouds or stars.
  vec2 a = q + slip * vec2(1.6, 0.35);
  vec3 col = mix(uSkyLow, uSkyTop, smoothstep(0.9, 3.4, a.y));
  vec2 cl = vec2(a.x * 0.55 + uTime * 0.01, a.y);
  float puff = 0.0;
  for (int i = 0; i < 3; i++) {
    float c = floor(cl.x) + float(i - 1);
    vec2 at = vec2(c + 0.5 + 0.3 * h1(c), 2.35 + 0.8 * h1(c + 7.0));
    vec2 d = (cl - at) * vec2(1.6, 4.2);
    puff = max(puff, 1.0 - smoothstep(0.42, 0.5, length(d)));
    d = (cl - at - vec2(0.2, 0.07)) * vec2(2.4, 4.4);
    puff = max(puff, 1.0 - smoothstep(0.42, 0.5, length(d)));
  }
  col = mix(col, mix(vec3(1.0), uSkyLow, uNight * 0.85), puff * (0.85 - uNight * 0.6));
  if (uNight > 0.5 && uFall.x + uFall.y + uFall.z < 0.5) {
    vec2 g = floor(a * 7.0);
    float st = step(0.93, h2(g)) * (1.0 - smoothstep(0.05, 0.2, length(fract(a * 7.0) - 0.5)));
    col += st * uNight * step(1.7, a.y);
    vec2 m = a - vec2(1.4 + vAlong.z * 37.0, 2.5);
    col = mix(col, vec3(1.0, 0.96, 0.82), (1.0 - smoothstep(0.2, 0.23, length(m))) * uNight);
  }

  vec3 leaf = mix(mix(vec3(0.42, 0.66, 0.30), vec3(0.98, 0.70, 0.78), uSeason.y), vec3(0.90, 0.52, 0.20), uSeason.z);
  leaf = mix(leaf, vec3(0.93, 0.96, 1.0), uSeason.w);
  vec3 haze = uSkyLow;

  // Hills.
  a = q + slip * vec2(1.3, 0.3);
  a.y += uHigh * 0.55;
  float hill = 1.55 + 0.22 * sin(a.x * 0.5) + 0.12 * sin(a.x * 1.3 + 2.0);
  if (a.y < hill) col = mix(leaf * light, haze, 0.45);

  // The houses over the way, or from high up the roofs of the town.
  a = q + slip * vec2(0.85, 0.24);
  a.y += uHigh * 0.45;
  float cell = mix(2.6, 1.15, uHigh);
  float c = floor(a.x / cell);
  float x = a.x - (c + 0.5) * cell;
  float r = h1(c + 3.0);
  float wide = cell * (0.36 + 0.08 * h1(c + 9.0));
  float tall = mix(1.0 + 0.55 * h1(c + 5.0), 0.75 + 1.75 * r * r, uHigh);
  float roof = mix(0.55, 0.12, uHigh);
  vec3 wall = paint(r) * light;
  vec3 tile = mix(mix(vec3(0.72, 0.33, 0.24), vec3(0.36, 0.42, 0.50), step(0.5, h1(c + 1.0))), vec3(0.95, 0.97, 1.0), uSeason.w) * light;
  if (abs(x) < wide + 0.1 && a.y < tall + roof * (1.0 - abs(x) / (wide + 0.1)) && a.y >= tall) col = tile;
  if (abs(x) < wide && a.y < tall) {
    col = wall;
    vec2 gs = mix(vec2(0.62, 0.55), vec2(0.26, 0.28), uHigh);
    vec2 w = vec2(x, a.y) / gs;
    vec2 f = fract(w) - 0.5;
    if (abs(f.x) < 0.24 && abs(f.y) < 0.28 && a.y > 0.35) {
      float lit = step(0.45, h2(floor(w) + c * 13.0)) * uNight;
      col = mix(vec3(0.33, 0.50, 0.62) * (0.3 + 0.7 * light), vec3(1.0, 0.80, 0.42), lit);
    }
  }

  // Trees and a hedge near by, but not at the top of a tower.
  if (uHigh < 0.5) {
    a = q + slip * vec2(0.42, 0.16);
    float t = floor(a.x / 1.9);
    float tx = a.x - (t + 0.5 + 0.25 * (h1(t + 21.0) - 0.5)) * 1.9;
    float size = 0.34 + 0.16 * h1(t + 30.0);
    if (h1(t + 40.0) > 0.42) {
      if (abs(tx) < 0.05 && a.y < 1.3) col = vec3(0.45, 0.32, 0.22) * light;
      vec2 d = vec2(tx, a.y - 1.35 - size * 0.5);
      if (length(d * vec2(1.0, 0.9)) < size) col = leaf * light * (0.82 + 0.35 * smoothstep(-size, size, d.y - tx * 0.4));
    }
    float hedge = 0.86 + 0.05 * abs(sin(a.x * 4.0));
    if (a.y < hedge) col = mix(vec3(0.33, 0.58, 0.28), vec3(0.92, 0.95, 1.0), uSeason.w * smoothstep(hedge - 0.2, hedge - 0.08, a.y)) * light;
  }
  col = mix(col, haze, uFall.z * 0.62);

  // What is falling.
  if (uFall.x > 0.01) {
    vec2 g = vec2(q.x * 13.0 + q.y * 1.6, q.y * 1.4 + uTime * 3.4);
    float s = step(0.62, h1(floor(g.x) + 5.0)) * smoothstep(0.55, 0.95, fract(g.y + h1(floor(g.x)) * 7.0));
    s *= 1.0 - smoothstep(0.1, 0.28, abs(fract(g.x) - 0.5));
    col = mix(col, vec3(0.86, 0.93, 1.0) * (0.45 + 0.55 * light), s * 0.55 * uFall.x);
  }
  if (uFall.y > 0.01) {
    for (int i = 0; i < 2; i++) {
      float k = 5.0 + float(i) * 3.5;
      vec2 g = vec2(q.x * k + sin(uTime * 0.7 + q.y * 2.0) * 0.4, q.y * k + uTime * (1.6 + float(i)));
      vec2 id = floor(g);
      vec2 f = fract(g) - 0.5 - (vec2(h2(id), h2(id + 9.0)) - 0.5) * 0.5;
      col = mix(col, vec3(1.0) * (0.55 + 0.45 * light), step(0.5, h2(id + 3.0)) * (1.0 - smoothstep(0.1, 0.17, length(f))) * uFall.y);
    }
  }
  // A gleam across the glass.
  float gleam = smoothstep(0.0, 0.03, fract((q.x + q.y * 0.6) * 0.42) - 0.62) * (1.0 - smoothstep(0.0, 0.03, fract((q.x + q.y * 0.6) * 0.42) - 0.8));
  col += gleam * (0.10 - 0.05 * uNight);
  gl_FragColor = vec4(pow(col, vec3(2.2)) * (1.0 + 0.25 * light), 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export const BACK_VERT = /* glsl */ `varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.9999, 1.0); }`;
export const BACK_FRAG = /* glsl */ `
uniform vec3 uTop;
uniform vec3 uLow;
uniform float uNight;
uniform float uWide;
varying vec2 vUv;
float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
void main() {
  vec3 c = mix(uLow, uTop, smoothstep(0.05, 0.95, vUv.y));
  vec2 d = (vUv - vec2(0.5, 0.46)) * vec2(uWide, 1.0);
  c += (1.0 - smoothstep(0.1, 1.0, length(d))) * mix(0.05, 0.035, uNight);
  vec2 g = vUv * vec2(uWide, 1.0) * 26.0;
  float star = step(0.955, h2(floor(g))) * (1.0 - smoothstep(0.03, 0.09, length(fract(g) - 0.5)));
  c += star * uNight * 0.5;
  // (Eight bits show steps in so slow a change: a grain hides them.)
  c += (h2(gl_FragCoord.xy) - 0.5) / 255.0;
  gl_FragColor = vec4(c, 1.0);
}`;

/** The glow round a lamp or a flame. */
export const HALO_VERT = /* glsl */ `
attribute vec4 aGlow;
uniform float uScale;
varying vec4 vGlowing;
void main() {
  vec4 p = viewMatrix * vec4(position, 1.0);
  vGlowing = aGlow;
  gl_Position = projectionMatrix * (p + vec4(0.0, 0.0, 0.25, 0.0));
  gl_PointSize = uScale * aGlow.w / -p.z;
}`;
export const HALO_FRAG = /* glsl */ `
varying vec4 vGlowing;
void main() {
  float d = length(gl_PointCoord - 0.5) * 2.0;
  float a = pow(max(1.0 - d, 0.0), 2.6);
  gl_FragColor = vec4(vGlowing.rgb * a, 1.0);
}`;
