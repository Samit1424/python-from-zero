// The same loop as the video. Distances in AU (Earth to Sun = 1), time in years.
const GM = 4 * Math.PI ** 2, KMS = 4.740470, AU = 149597870.7, SUN = 695700 / AU, V0 = 2 * Math.PI;

// Closest distance to the Sun's centre, from energy (exact)
const closest = v => { const k2 = (v / KMS / V0) ** 2; return k2 >= 1 ? 1 : k2 / (2 - k2); };

function fly(v, years = 30, far = 12) {
  let x = 1, y = 0, u = 0, w = v / KMS, t = 0, turn = 0, a = 0;
  const path = [[0, 1, 0]];
  while (t < years) {
    let r = Math.hypot(x, y);
    if (r <= SUN || r > far || turn >= 2 * Math.PI) break;
    const dt = 1e-3 * r ** 1.5;                       // small steps, smaller near the Sun
    u -= GM * x / r ** 3 * dt / 2; w -= GM * y / r ** 3 * dt / 2;
    x += u * dt; y += w * dt; r = Math.hypot(x, y);
    u -= GM * x / r ** 3 * dt / 2; w -= GM * y / r ** 3 * dt / 2;
    t += dt;
    const b = Math.atan2(y, x); turn += (b - a + 3 * Math.PI) % (2 * Math.PI) - Math.PI; a = b;
    path.push([t, x, y]);
  }
  return path;
}
if (typeof module !== "undefined") module.exports = { fly, closest, SUN, AU, KMS, V0 };
