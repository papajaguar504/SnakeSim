// What each planet type looks like: one paint() per family, in the graphics card's language. The shared noise, craters and
// cracks are in surface.js; every number (P_...) and colour (C_...) comes from VIEW.SURFACE in core/config.js.
// paint() gets the point on the unit sphere, the size of a pixel there, how squarely it is seen (1 = straight down),
// and the direction of the sun, all in the planet's own turning frame.

// Temperate, jungle and ocean worlds: sea and land, climate by latitude, weather
const EARTHLIKE = `
void paint(vec3 dir, float pixel, float facing, vec3 sun, inout vec3 color, inout vec3 glow) {
  // Terrain height: continents and coasts
  vec2 h = surfaceLayers(dir, 1.6, 14, P_terrainGain, pixel, uSeed);
  // Island chains: volcanic arcs along winding lines, broken into separate islands by hills and hollows along them
  if (P_isles > 0.0) {
    vec3 sway = vec3(blockNoise(dir * 9.0 + 5.1), blockNoise(dir * 9.0 + 29.7), blockNoise(dir * 9.0 + 61.3)) * 0.05;
    float arc = 1.0 - smoothstep(0.0, 0.11, abs(surfaceNoise((dir + sway) * 4.5, uSeed + 1201u)));
    arc *= smoothstep(-0.2, 0.1, surfaceNoise(dir * 2.3, uSeed + 1301u));
    vec2 beads = surfaceLayers(dir, 38.0, 9, P_terrainGain, pixel, uSeed + 1401u);
    h.x = h.x * 0.5 + arc * (P_isles + beads.x * 0.8);   // low continents, so the chains show
    h.y = h.y * 0.5 + arc * beads.y * 0.8;
  }
  float soft = h.y + fwidth(h.x) * 0.5 + 0.0005;
  float land = smoothstep(P_sea - soft, P_sea + soft, h.x);
  float high = clamp((h.x - P_sea) / 0.3, 0.0, 1.0);

  // Patchiness from hundreds of kilometres down to a few hundred metres, and where it rains
  float patches = surfaceLayers(dir, 24.0, 10, P_detailGain, pixel, uSeed + 71u).x;
  float wet = surfaceLayers(dir, 3.1, 5, 0.65, pixel, uSeed + 137u).x + patches * 0.25;

  // Climate by latitude (the poles lie on the spin axis): wet tropics, dry belt near 30 degrees, forests, tundra, ice
  float lat = degrees(asin(clamp(abs(dir.y), 0.0, 1.0))) + wet * 14.0 + patches * 5.0;
  float dry = P_dry * smoothstep(10.0, 22.0, lat) * (1.0 - smoothstep(32.0, 45.0, lat));
  vec3 ground = mix(C_grass, C_forest, smoothstep(-0.05, 0.05, wet + patches * 0.7));
  ground = mix(ground, C_desert, dry * (1.0 - smoothstep(-0.08, 0.12, wet)));
  ground = mix(ground, C_tundra, smoothstep(58.0, 66.0, lat));
  ground = mix(ground, C_rock, smoothstep(0.35, 0.65, high + patches * 0.4));
  // Snow lies higher up the nearer the equator
  float snowline = mix(0.85, 0.0, smoothstep(15.0, 72.0, lat)) + P_snowLift;
  ground = mix(ground, C_snow, smoothstep(snowline - 0.06, snowline + 0.06, high + patches * 0.2));
  ground *= clamp(1.0 + patches * 1.3, 0.6, 1.45);

  vec3 sea = mix(C_deep, C_shallow, smoothstep(P_sea - P_shelf, P_sea, h.x));
  // Currents and plankton blooms colour the water in streaks
  float swirl = surfaceLayers(dir + patches * 0.04, 14.0, 5, P_detailGain, pixel, uSeed + 601u).x;
  sea = mix(sea, C_shallow, smoothstep(0.02, 0.35, swirl) * P_streaks);
  sea *= clamp(1.0 + patches * 0.5 + swirl * 0.5, 0.65, 1.5);
  sea = mix(sea, C_snow, smoothstep(72.0, 77.0, lat + patches * 20.0));   // sea ice
  color = mix(sea, ground, land);

  // Weather: clouds bent into swirls; more at the equator and in the storm belts, fewer in the dry belt
  vec3 bend = vec3(blockNoise(dir * 3.0 + 11.3), blockNoise(dir.yzx * 3.0 + 47.9), blockNoise(dir.zxy * 3.0 + 83.1)) * 0.7;
  vec2 c = surfaceLayers(dir * vec3(1.0, 1.7, 1.0) + bend * 0.35, 2.6, 11, P_detailGain * 0.9, pixel, uSeed + 503u);
  float alat = degrees(asin(clamp(abs(dir.y), 0.0, 1.0)));
  vec3 away = (vec3(alat) - vec3(0.0, 55.0, 25.0)) / vec3(9.0, 12.0, 10.0);   // how far from each belt
  float belt = dot(exp(-away * away), vec3(0.07, 0.07, -0.09));
  float cloud = smoothstep(P_cloud - c.y, P_cloud + 0.2 + c.y, c.x + belt);
  float thick = clamp(0.75 + (c.x - P_cloud) * 1.2 + patches * 0.8, 0.25, 0.95);
  // Cloud tops are lumpy and banded, never a flat white sheet
  vec3 tops = C_cloud * clamp(0.86 + patches * 0.7 + (c.x - P_cloud) * 0.25, 0.62, 1.05);
  color = mix(color, tops, cloud * thick * P_veil);
  // Small fair-weather cumulus, in fields, a few to some tens of kilometres across
  vec2 puff = surfaceLayers(dir + bend * 0.004, 330.0, 4, 0.8, pixel, uSeed + 701u);
  float field = smoothstep(-0.12, 0.2, surfaceLayers(dir, 30.0, 2, 0.7, pixel, uSeed + 809u).x);
  color = mix(color, C_cloud, smoothstep(0.08 - puff.y, 0.36 + puff.y, puff.x) * field * 0.85 * P_veil);
}
`;

// Airless rock: bright highlands, dark lava plains, craters of every size
const BARREN = `
void paint(vec3 dir, float pixel, float facing, vec3 sun, inout vec3 color, inout vec3 glow) {
  float plains = smoothstep(P_plains - 0.02, P_plains + 0.03, surfaceLayers(dir, 1.8, 9, 0.65, pixel, uSeed).x);
  float patches = surfaceLayers(dir, 14.0, 11, 0.82, pixel, uSeed + 71u).x;
  color = mix(C_high, C_plain, plains);
  color *= clamp(1.0 + patches * 0.8, 0.65, 1.35);
  vec2 k = craters(dir, 3.0, 10, P_craters, pixel, sun, uSeed + 301u);
  color *= clamp(1.0 + k.x * 0.7 + k.y * (1.0 - plains * 0.6), 0.35, 1.9);
}
`;

// Ice: a young, smooth shell crossed by reddish-brown cracks, with few craters
const ICE = `
void paint(vec3 dir, float pixel, float facing, vec3 sun, inout vec3 color, inout vec3 glow) {
  float patches = surfaceLayers(dir, 16.0, 11, 0.82, pixel, uSeed + 71u).x;
  float stain = surfaceLayers(dir, 2.2, 8, 0.65, pixel, uSeed).x;
  color = mix(C_ice, C_stain, smoothstep(0.0, 0.2, stain));
  color *= clamp(1.0 + patches * 0.45, 0.8, 1.2);
  vec3 bent = dir + vec3(blockNoise(dir * 5.0 + 3.1), blockNoise(dir * 5.0 + 9.7), blockNoise(dir * 5.0 + 17.3)) * 0.08;
  float cracks = lines(bent, 3.0, 7, 0.045, pixel, uSeed + 211u);
  color = mix(color, C_crack, clamp(cracks, 0.0, 1.0) * 0.8);
  vec2 k = craters(dir, 5.0, 7, P_craters, pixel, sun, uSeed + 301u);
  color *= clamp(1.0 + k.x * 0.4 + k.y * 0.5, 0.6, 1.4);
}
`;

// Lava: dark crust broken by glowing cracks and lakes; the glow shows on the night side
const LAVA = `
void paint(vec3 dir, float pixel, float facing, vec3 sun, inout vec3 color, inout vec3 glow) {
  float patches = surfaceLayers(dir, 18.0, 11, 0.82, pixel, uSeed + 71u).x;
  float flows = surfaceLayers(dir, 2.5, 9, 0.7, pixel, uSeed).x;
  color = mix(C_crust, C_old, smoothstep(-0.12, 0.15, flows));
  color = mix(color, C_sulfur, smoothstep(0.12, 0.3, surfaceLayers(dir, 4.5, 6, 0.65, pixel, uSeed + 137u).x + patches * 0.3) * P_sulfur);
  color *= clamp(1.0 + patches * 1.0, 0.6, 1.4);
  vec3 bent = dir + vec3(blockNoise(dir * 7.0 + 3.1), blockNoise(dir * 7.0 + 9.7), blockNoise(dir * 7.0 + 17.3)) * 0.06;
  float cracks = lines(bent, 4.0, 7, 0.028, pixel, uSeed + 211u) * smoothstep(-0.15, 0.1, -flows);
  float lake = surfaceLayers(dir, 3.4, 10, 0.68, pixel, uSeed + 401u).x + patches * 0.12;
  float soft = fwidth(lake) + 0.01;
  float molten = smoothstep(0.24 - soft, 0.24 + soft, lake);
  float heat = clamp(cracks + molten * (0.8 + patches), 0.0, 1.0);
  color = mix(color, C_crust * 0.5, heat);
  glow = mix(C_magma, C_white, molten * smoothstep(0.0, 0.25, patches)) * heat * P_glow;
}
`;

// Desert: rust-coloured dust, darker rock showing through, canyons, old craters and small polar caps
const DESERT = `
void paint(vec3 dir, float pixel, float facing, vec3 sun, inout vec3 color, inout vec3 glow) {
  float patches = surfaceLayers(dir, 20.0, 11, 0.82, pixel, uSeed + 71u).x;
  float rock = surfaceLayers(dir, 2.0, 12, 0.7, pixel, uSeed).x;
  float dust = surfaceLayers(dir, 3.5, 6, 0.65, pixel, uSeed + 137u).x;
  color = mix(C_sand, C_rust, smoothstep(-0.15, 0.15, dust));
  color = mix(color, C_dark, smoothstep(0.02, 0.14, rock + patches * 0.15));
  color *= clamp(1.0 + patches * 0.7, 0.7, 1.3);
  vec3 bent = dir + vec3(blockNoise(dir * 6.0 + 3.1), blockNoise(dir * 6.0 + 9.7), blockNoise(dir * 6.0 + 17.3)) * 0.07;
  float canyon = lines(bent, 2.4, 6, 0.03, pixel, uSeed + 211u) * smoothstep(0.0, 0.15, surfaceLayers(dir, 1.5, 3, 0.6, pixel, uSeed + 223u).x);
  color *= 1.0 - clamp(canyon, 0.0, 1.0) * 0.45;
  vec2 k = craters(dir, 4.0, 9, P_craters, pixel, sun, uSeed + 301u);
  color *= clamp(1.0 + k.x * 0.45 + k.y * 0.3, 0.6, 1.4);
  color = mix(color, C_cap, smoothstep(P_cap - 0.008, P_cap + 0.008, abs(dir.y) + patches * 0.05));
}
`;

// Toxic: an unbroken deck of cloud, like Venus: soft swirls and faint bands
const TOXIC = `
void paint(vec3 dir, float pixel, float facing, vec3 sun, inout vec3 color, inout vec3 glow) {
  vec3 swirl = vec3(blockNoise(dir * 3.0 + 3.1), blockNoise(dir * 3.0 + 9.7), blockNoise(dir * 3.0 + 17.3));
  float turn = surfaceLayers(dir * vec3(1.0, 3.0, 1.0) + swirl * 0.3, 2.0, 9, 0.7, pixel, uSeed).x;
  float fine = surfaceLayers(dir * vec3(1.0, 3.5, 1.0) + swirl * 0.4 + turn * 0.2, 14.0, 11, 0.8, pixel, uSeed + 71u).x;
  float band = blockNoise(vec3((dir.y + turn * 0.18) * 6.0, 4.2, 8.4));
  color = mix(C_bright, C_shade, smoothstep(-0.25, 0.3, turn * 0.8 + band * 0.5));
  color = mix(color, C_stain, smoothstep(0.05, 0.4, band + turn) * 0.4);
  color *= clamp(1.0 + fine * 0.45, 0.82, 1.15);
  color *= 0.7 + 0.3 * sqrt(clamp(facing, 0.0, 1.0));
}
`;

// Gas giant: belts and zones along the lines of latitude, stirred at their edges, with oval storms
const GAS = `
void paint(vec3 dir, float pixel, float facing, vec3 sun, inout vec3 color, inout vec3 glow) {
  float turn = surfaceLayers(dir * vec3(1.0, 3.0, 1.0), 2.5, 9, 0.7, pixel, uSeed).x;
  float fine = surfaceLayers(dir * vec3(1.0, 5.0, 1.0) + turn * 0.4, 16.0, 11, 0.8, pixel, uSeed + 71u).x;
  float lat = dir.y + turn * 0.05 + fine * 0.012;
  float shift = float(uSeed % 997u) * 0.13;
  float wide = blockNoise(vec3(lat * 8.0 + shift, 3.3, 7.7)), thin = blockNoise(vec3(lat * 23.0 + shift, 9.1, 1.9));
  color = mix(C_zone, C_belt, smoothstep(-0.14, 0.14, wide + thin * 0.45));
  color = mix(color, C_accent, smoothstep(0.08, 0.4, thin) * 0.55);
  color = mix(color, C_pole, smoothstep(0.62, 0.92, abs(dir.y) + turn * 0.1));
  for (int i = 0; i < 5; i++) {
    vec3 g = surfaceGradient(ivec3(i, 7, 3), uSeed + 911u);
    vec3 at = normalize(vec3(g.x, g.y * 0.45, g.z));
    float size = i == 0 ? 0.13 : 0.035 + 0.01 * float(i);
    float d = length((dir - at) * vec3(1.0, 1.9, 1.0)) / size + turn * 0.6 + fine * 0.3;
    color = mix(color, i == 0 ? C_storm : C_zone * 1.15, (1.0 - smoothstep(0.7, 1.1, d)) * 0.85);
  }
  color *= clamp(1.0 + fine * 0.55, 0.78, 1.2);
  color *= 0.55 + 0.45 * sqrt(clamp(facing, 0.0, 1.0));
}
`;

// Ice giant: methane blue-green, only faint bands, a few high white streaks and a dark spot
const ICEGIANT = `
void paint(vec3 dir, float pixel, float facing, vec3 sun, inout vec3 color, inout vec3 glow) {
  float turn = surfaceLayers(dir * vec3(1.0, 3.0, 1.0), 2.0, 9, 0.68, pixel, uSeed).x;
  float fine = surfaceLayers(dir * vec3(1.0, 6.0, 1.0) + turn * 0.3, 12.0, 11, 0.8, pixel, uSeed + 71u).x;
  float shift = float(uSeed % 997u) * 0.13;
  float band = blockNoise(vec3((dir.y + turn * 0.04) * 6.0 + shift, 3.3, 7.7));
  color = mix(C_base, C_deep, smoothstep(-0.15, 0.25, band) * 0.6);
  color = mix(color, C_pole, smoothstep(0.65, 0.95, abs(dir.y)));
  vec3 at = normalize(surfaceGradient(ivec3(1, 7, 3), uSeed + 911u) * vec3(1.0, 0.4, 1.0));
  float spot = length((dir - at) * vec3(1.0, 1.8, 1.0)) / 0.12 + turn * 0.3;
  color = mix(color, C_deep * 0.75, (1.0 - smoothstep(0.6, 1.1, spot)) * 0.8);
  float streak = surfaceLayers(dir * vec3(1.0, 7.0, 1.0) + turn * 0.3, 4.0, 11, 0.75, pixel, uSeed + 137u).x;
  float where = smoothstep(0.0, 0.2, surfaceLayers(dir, 2.0, 3, 0.6, pixel, uSeed + 223u).x);
  color = mix(color, C_streak, smoothstep(0.1, 0.35, streak) * where * 0.75);
  color *= clamp(1.0 + fine * 0.2, 0.92, 1.08);
  color *= 0.6 + 0.4 * sqrt(clamp(facing, 0.0, 1.0));
}
`;

export const PAINTS = { earthlike: EARTHLIKE, barren: BARREN, ice: ICE, lava: LAVA, desert: DESERT, toxic: TOXIC, gas: GAS, icegiant: ICEGIANT };
