export const WORMHOLE_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  varying float vDepth;
  void main() {
    vUv = uv;
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vDepth = -mvPos.z;
    gl_Position = projectionMatrix * mvPos;
  }
`

export const WORMHOLE_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uWarp;
  uniform float uOpacity;
  uniform vec3 uPrimary;
  uniform vec3 uSecondary;
  uniform vec3 uAccent;

  varying vec2 vUv;
  varying float vDepth;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 4; i++) {
      v += a * noise(p);
      p = p * 2.03 + vec2(1.7, 9.2);
      a *= 0.5;
    }
    return v;
  }

  void main() {
    float angle = vUv.x * 6.2831853;
    float flowSpeed = uTime * (0.32 + uWarp * 0.95);
    float twist = angle + vUv.y * (5.5 + uWarp * 2.2) - uTime * 0.25;

    // Seamless polar sampling
    vec2 polar = vec2(cos(twist), sin(twist)) * (1.8 + vUv.y * 2.2);
    float n1 = fbm(polar + vec2(0.0, -flowSpeed * 2.6));
    float n2 = fbm(polar * 1.9 - vec2(flowSpeed * 1.1, flowSpeed * 3.8));

    // Luminous longitudinal warp streaks
    float streakCoord = fract(vUv.x * 28.0 + sin(vUv.y * 12.0 + uTime * 0.5) * 0.15);
    float streak = smoothstep(0.42, 0.5, streakCoord) * smoothstep(0.58, 0.5, streakCoord);
    float pulse = smoothstep(0.25, 0.95, sin(vUv.y * 42.0 - flowSpeed * 16.0 + n1 * 8.0) * 0.5 + 0.5);
    float streaks = streak * pulse * (0.55 + uWarp * 0.95);

    vec3 nebula = mix(uSecondary * 0.22, uPrimary * 0.78, smoothstep(0.25, 0.78, n1));
    nebula = mix(nebula, uAccent * 0.85, smoothstep(0.62, 0.94, n2) * 0.5);
    nebula += mix(uPrimary, vec3(0.85, 0.94, 1.0), 0.42) * streaks * 0.65;

    // Fade at near camera mouth & controlled center core glow
    float nearFade = smoothstep(0.0, 0.18, vUv.y);
    float farGlow = smoothstep(0.76, 1.0, vUv.y);
    nebula += mix(uPrimary, uAccent, 0.35) * farGlow * (0.48 + uWarp * 0.55);

    float alpha = (0.28 + n1 * 0.48 + streaks * 0.38) * nearFade * uOpacity;
    gl_FragColor = vec4(nebula, clamp(alpha, 0.0, 0.88));
  }
`

export const ARCANE_RIM_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

export const ARCANE_RIM_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uWarp;
  uniform float uOpacity;
  uniform float uHeatDistort;
  uniform vec3 uCoreColor;
  uniform vec3 uOuterColor;

  varying vec2 vUv;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  void main() {
    vec2 p = vUv * 2.0 - 1.0;
    float r = length(p);
    float a = atan(p.y, p.x);

    // Subtle heat wave radial flicker around the portal rim
    float wave = (noise(vec2(a * 6.0 - uTime * 3.8, r * 14.0 - uTime * 2.1)) - 0.5) * uHeatDistort;
    float ringR = 0.62 + wave * 0.045;
    float dist = abs(r - ringR);

    float coreRing = exp(-dist * 58.0);
    float outerFlame = exp(-dist * 14.0) * (0.45 + 0.55 * noise(vec2(a * 12.0 - uTime * 5.2, r * 8.0)));

    // Travelling bright spark knots along the circumference
    float knot = pow(max(0.0, sin(a * 7.0 - uTime * (3.6 + uWarp * 4.0)) * 0.5 + 0.5), 5.0);
    float knot2 = pow(max(0.0, sin(a * 11.0 + uTime * 2.7) * 0.5 + 0.5), 6.0);
    float rimEnergy = coreRing * (1.25 + knot * 0.8 + knot2 * 0.45) + outerFlame * (0.65 + uWarp * 0.4);

    // Soft inner portal halo
    float halo = smoothstep(0.62, 0.48, r) * smoothstep(0.18, 0.56, r) * 0.16;

    vec3 col = mix(uOuterColor, uCoreColor, clamp(coreRing * 1.15 + knot * 0.4, 0.0, 1.0));
    col += uOuterColor * halo;

    float alpha = clamp((rimEnergy * 0.85 + halo) * uOpacity, 0.0, 1.0);
    if (alpha < 0.01) discard;
    gl_FragColor = vec4(col, alpha);
  }
`

export const SPARK_VERTEX_SHADER = /* glsl */ `
  attribute float aSize;
  attribute float aLife;
  attribute float aSeed;

  varying float vLife;
  varying float vSeed;

  void main() {
    vLife = aLife;
    vSeed = aSeed;
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    float distScale = 220.0 / max(-mvPos.z, 1.0);
    gl_PointSize = clamp(aSize * distScale * (0.55 + 0.65 * aLife), 1.5, 28.0);
    gl_Position = projectionMatrix * mvPos;
  }
`

export const SPARK_FRAGMENT_SHADER = /* glsl */ `
  uniform vec3 uCoreColor;
  uniform vec3 uOuterColor;
  uniform float uOpacity;

  varying float vLife;
  varying float vSeed;

  void main() {
    vec2 c = gl_PointCoord - vec2(0.5);
    // Elongated spark silhouette rotated slightly by seed
    float cs = cos(vSeed * 6.2831);
    float sn = sin(vSeed * 6.2831);
    vec2 rc = vec2(c.x * cs - c.y * sn, (c.x * sn + c.y * cs) * 2.1);
    float d = length(rc);
    if (d > 0.5) discard;

    float glow = pow(1.0 - d * 2.0, 1.9);
    float hotCore = pow(1.0 - d * 2.0, 4.2);
    vec3 col = mix(uOuterColor, uCoreColor, hotCore * (0.65 + vLife * 0.35));
    float alpha = glow * smoothstep(0.0, 0.18, vLife) * uOpacity;
    gl_FragColor = vec4(col * (1.1 + hotCore * 0.8), alpha);
  }
`
