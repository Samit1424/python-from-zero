const live = "2027-01-09T15:30:00Z";                  // 9 PM in India, when the video goes public
const G = 6.674e-11, DRAG = 9.82 / (200 / 3.6) ** 2, HOUR = 3600;       // air: at most 200 km/h on Earth, same as rootvid/scenes/fall.py
const $ = id => document.getElementById(id), num = id => +$(id).value;
const [ink, soft, line, teal, amber, red] = ["--ink", "--soft", "--line", "--teal", "--amber", "--red"].map(v => getComputedStyle(document.documentElement).getPropertyValue(v).trim());

function fall(km, heavy, air) {                       // drop from the edge; a planet made of the same stuff everywhere
  const R = km * 1e3, k = 4 / 3 * Math.PI * G * heavy * 1000, dt = 1, path = [1];
  let y = R, v = 0, t = 0;
  const step = () => { v -= (k * y + (air ? DRAG * v * Math.abs(v) : 0)) * dt / (air ? 1 + DRAG * Math.abs(v) * dt : 1); y += v * dt; t += dt; };
  if (!air) { v = k * R * dt / 2; do { step(); path.push(y / R); } while (v < 0); return { path, t: Math.PI / Math.sqrt(k), top: R * Math.sqrt(k), out: true }; }
  let top = 0, n = 0; while (y > R * 0.01 && t < 1e8) { step(); top = Math.max(top, -v); if (++n % 60 === 0) path.push(y / R); }
  path.push(0); return { path, t, top, out: false };
}
const time = s => s < 2 * HOUR ? `${(s / 60).toFixed(1)} minutes` : s < 72 * HOUR ? `${(s / HOUR).toFixed(1)} hours` : `${Math.round(s / 24 / HOUR).toLocaleString("en-US")} days`;

function start() {
  const cv = $("view"), c = cv.getContext("2d"); let run = 0, best = JSON.parse(localStorage.getItem("fall-best") || "null"), at = 1, clock = "";
  function draw() {
    const W = cv.clientWidth, H = cv.clientHeight, d = devicePixelRatio; cv.width = W * d; cv.height = H * d; c.setTransform(d, 0, 0, d, 0, 0);
    const f = Math.max(14, W / 34), big = Math.min(H * 0.43, W * 0.4), r = big * (0.35 + 0.65 * Math.log(num("size") / 500) / Math.log(140)), x = W < 520 ? W / 2 : W * 0.36, y = W < 520 ? H * 0.45 : H / 2, w = Math.max(10, r * 0.12);
    const heavy = (num("heavy") - 0.5) / 8.5; c.fillStyle = `hsl(${40 - 22 * heavy} ${55 + 10 * heavy}% ${78 - 45 * heavy}%)`; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
    c.fillStyle = ink; c.fillRect(x - w / 2, y - r - 2, w, 2 * r + 4); if ($("air").checked) { c.fillStyle = "#9fd0f0"; c.fillRect(x - w / 2 + 2, y - r - 2, w - 4, 2 * r + 4); }
    c.fillStyle = red; c.strokeStyle = "#fff"; c.lineWidth = 3; c.beginPath(); c.arc(x, y - r * at, Math.max(8, w * 0.7), 0, 7); c.fill(); c.stroke();
    c.fillStyle = ink; c.font = `800 ${f}px "Atkinson Hyperlegible Next",sans-serif`; c.textAlign = W < 520 ? "center" : "left"; c.fillText(clock, W < 520 ? W / 2 : W * 0.66, W < 520 ? H - f : H / 2 + f / 3);
  }
  const set = () => { cancelAnimationFrame(run); at = 1; clock = ""; $("jump").disabled = false; $("km").textContent = `${num("size").toLocaleString("en-US")} km`; $("times").textContent = `${num("heavy").toFixed(2)} times`; $("verdict").hidden = true; draw(); };
  const showBest = () => { $("best").textContent = best ? `Closest to one hour: ${(best.t / 60).toFixed(1)} minutes, with ${best.km.toLocaleString("en-US")} km and ${best.heavy.toFixed(2)} times as heavy as water.` : ""; };
  const pick = (r, d) => { $("size").value = r; $("heavy").value = d; set(); };
  function done(q, km, heavy) {
    const box = $("verdict"), off = Math.abs(q.t - HOUR) / 60; box.hidden = false; box.className = q.out && off < 0.5 ? "verdict ok" : "verdict"; $("jump").disabled = false;
    if (!q.out) box.textContent = `You reach the middle after ${time(q.t)}, and you stay there. Take the air out to come out on the other side.`;
    else {
      box.textContent = `The other side in ${time(q.t)}, with ${(q.top / 1000).toFixed(1)} km/s in the middle. ${off < 0.5 ? "One hour! Now change only the size and jump again. Surprised?" : q.t > HOUR ? "Too slow for one hour." : "Too fast for one hour."}`;
      if (!best || off < Math.abs(best.t - HOUR) / 60) { best = { t: q.t, km, heavy }; localStorage.setItem("fall-best", JSON.stringify(best)); }
    }
    showBest();
  }
  $("jump").onclick = () => {
    cancelAnimationFrame(run); $("verdict").hidden = true; $("jump").disabled = true; const km = num("size"), heavy = num("heavy"), q = fall(km, heavy, $("air").checked), n = q.path.length - 1;
    const show = u => { at = q.path[Math.round(u * n)]; clock = time(u * q.t); draw(); };
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { show(1); return done(q, km, heavy); }
    const t0 = performance.now(), frame = now => { const u = Math.min(1, Math.max(0, (now - t0) / 4500)); show(u); if (u < 1) run = requestAnimationFrame(frame); else done(q, km, heavy); }; run = requestAnimationFrame(frame);
  };
  document.querySelectorAll("[data-r]").forEach(b => { b.onclick = () => pick(b.dataset.r, b.dataset.d); });
  $("size").oninput = $("heavy").oninput = $("air").onchange = set; addEventListener("resize", draw); showBest(); pick(6371, 5.5);
}

if (isOpen(live)) start();
else {
  $("game").remove();
  $("intro").textContent = `This page opens with the video, on ${opens(live, { month: "long", day: "numeric", hour: "numeric", minute: "2-digit" })}.`;
  reloadAt(live);
}
