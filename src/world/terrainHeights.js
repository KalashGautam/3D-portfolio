const RAMPS = [
  { x: -16, z: 6, halfW: 2.6, halfL: 3.25, height: 1.55, rotY: 0 },
  { x: 18, z: -2, halfW: 2.6, halfL: 3.25, height: 1.55, rotY: 0 }
];

export function getRampElevation(x, z, baseTerrainY) {
  let maxRampY = baseTerrainY;

  for (const r of RAMPS) {
    const dx = x - r.x;
    const dz = z - r.z;
    const cos = Math.cos(-r.rotY);
    const sin = Math.sin(-r.rotY);
    const localX = dx * cos - dz * sin;
    const localZ = dx * sin + dz * cos;

    if (Math.abs(localX) <= r.halfW && Math.abs(localZ) <= r.halfL) {
      const progress = (r.halfL - localZ) / (r.halfL * 2);
      const rampY = baseTerrainY + Math.max(0, Math.min(1, progress)) * r.height;
      if (rampY > maxRampY) maxRampY = rampY;
    }
  }

  return maxRampY;
}

export function getTerrainHeight(x, z) {
  const distFromCenter = Math.hypot(x, z);

  // Outer ocean floor beyond the 88m continent coastline
  if (distFromCenter > 88) {
    return -1.8;
  }

  // Keep central spawn avenue & KALASH GAUTAM block plaza flat at y = 0
  if (Math.abs(x) < 15 && z > -10 && z < 18) {
    return 0;
  }

  // Flat paved Engineers' Car Park clearing at (24, -12) for Nikhil & Arjun
  const distToPark = Math.hypot(x - 24, z + 12);
  if (distToPark < 9.5) {
    return 0.05;
  }

  // Level clearings around the 4 distant monumental landmarks
  const zoneCenters = [
    { x: -46, z: -42, h: 1.2 }, // StriSethu
    { x: 42, z: -48, h: 1.6 },  // AI Safety
    { x: -48, z: 36, h: 1.4 },  // Multi-Agent
    { x: 45, z: 34, h: 1.5 }    // Connect
  ];

  for (const zc of zoneCenters) {
    const dz = Math.hypot(x - zc.x, z - zc.z);
    if (dz < 11) {
      return zc.h;
    }
    if (dz < 18) {
      const t = (dz - 11) / 7.0;
      const smooth = t * t * (3 - 2 * t);
      return zc.h * (1 - smooth);
    }
  }

  // Gentle rolling hills kept strictly above 0.1m so no inland water ever pokes through!
  let h =
    0.45 +
    Math.sin(x * 0.055) * Math.cos(z * 0.055) * 0.35 +
    Math.sin(x * 0.028 + z * 0.032) * 0.25;

  if (distFromCenter > 66 && distFromCenter <= 84) {
    const rimT = Math.sin(((distFromCenter - 66) / 18) * Math.PI);
    h += rimT * 3.2;
  }

  if (distFromCenter > 82) {
    const beachT = (distFromCenter - 82) / 6;
    h *= 1 - beachT;
  }

  return h;
}

export function getSurfaceHeight(x, z) {
  const base = getTerrainHeight(x, z);
  return getRampElevation(x, z, base);
}