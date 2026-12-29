const live = "2027-01-17T15:30:00Z";                  // 9 PM in India, when the video goes public
const M = 0.156, RAD = 0.036, AIR = 1.2, G = 9.81, CD = 0.4, LEN = 17.7, HAND = 2.1, HALF = 0.114;    // same as channel/ep63/reverse_swing.py; HALF is half the width of the stumps
const SLOW = 0.3, FAST = { old: -0.31, new: -0.08, rough: -0.09 }, SWITCH = { old: 110, new: 137, rough: 110 };
const $ = id => document.getElementById(id);

function bowl(kmh, aim, ball) {                       // positions: forward, left, height
  const side = kmh / 3.6 < SWITCH[ball] / 3.6 ? SLOW : FAST[ball], k = 0.5 * AIR * Math.PI * RAD * RAD / M, dt = 0.001; let T = LEN / (kmh / 3.6) * 1.06, path;
  for (let j = 0; j < 4; j++) {                       // find how far down the hand must aim
    const d = [1, aim / LEN, (0.3 - HAND + 0.5 * G * T * T) / LEN], n = Math.hypot(...d); let v = d.map(q => q / n * kmh / 3.6), p = [0, 0, HAND]; path = [p];
    while (p[0] < LEN) {
      const s = Math.hypot(...v), a = k * side * s, b = k * CD * s;
      v = [v[0] + (-a * v[1] - b * v[0]) * dt, v[1] + (a * v[0] - b * v[1]) * dt, v[2] + (-b * v[2] - G) * dt];
      p = p.map((q, i) => q + v[i] * dt); path.push(p);
    }
    T = (path.length - 1) * dt;
  }
  return { path, t: T, end: path.at(-1)[1], swing: path.at(-1)[1] - aim };
}

function start() {
  const [ink, soft, red] = ["--ink", "--soft", "--red"].map(v => getComputedStyle(document.documentElement).getPropertyValue(v).trim());
  const cv = $("view"), c = cv.getContext("2d"), names = { old: "old ball", new: "new ball", rough: "rough ball" }; let run = 0, ball = "old", shot = null, n = 0, hits = JSON.parse(localStorage.getItem("swing-hits") || "[]");
  const num = id => +$(id).value;
  function draw() {
    const W = cv.clientWidth, H = cv.clientHeight, d = devicePixelRatio; cv.width = W * d; cv.height = H * d; c.setTransform(d, 0, 0, d, 0, 0);
    const X = x => W * 0.05 + x / LEN * W * 0.87, ky = H * 0.42 / 1.52, Y = y => H / 2 - y * ky, f = Math.max(13, W / 52), r = Math.max(8, W / 80);
    c.fillStyle = "#dff0d3"; c.fillRect(0, 0, W, H); c.fillStyle = "#ead8b0"; c.fillRect(X(-0.4), Y(1.52), X(LEN + 0.9) - X(-0.4), 3.04 * ky); c.strokeStyle = "#fff"; c.lineWidth = 4; c.beginPath(); c.moveTo(X(LEN - 1.22), Y(1.52)); c.lineTo(X(LEN - 1.22), Y(-1.52)); c.stroke();
    c.fillStyle = "#c67a00"; [-1, 0, 1].forEach(i => { c.beginPath(); c.arc(X(LEN), Y(i * (HALF - 0.018)), Math.max(4, 0.03 * ky), 0, 7); c.fill(); });
    c.lineCap = "round"; c.setLineDash([2, 10]); c.strokeStyle = soft; c.lineWidth = 4; c.beginPath(); c.moveTo(X(0), Y(0)); c.lineTo(X(LEN), Y(num("aim") / 100)); c.stroke(); c.setLineDash([]);
    const p = shot ? shot.path.slice(0, n + 1) : [[0, 0, HAND]], e = p.at(-1); c.strokeStyle = red; c.lineWidth = 5; c.beginPath(); p.forEach((q, i) => { if (i % 6 === 0 || i === p.length - 1) c.lineTo(X(q[0]), Y(q[1])); }); c.stroke();
    c.save(); c.translate(X(e[0]), Y(e[1])); c.rotate(-0.35); const half = (a, b, col) => { c.fillStyle = col; c.beginPath(); c.arc(0, 0, r, a, b); c.fill(); };   // the seam side is up, because the seam points left
    half(Math.PI, 2 * Math.PI, ball === "new" ? "#a3131f" : "#8a5d4a"); half(0, Math.PI, ball === "rough" ? "#8a5d4a" : "#a3131f"); c.strokeStyle = "#fbeed2"; c.lineWidth = 3; c.beginPath(); c.moveTo(-r, 0); c.lineTo(r, 0); c.stroke(); c.restore();
    c.fillStyle = ink; c.font = `600 ${f}px "Atkinson Hyperlegible Next",sans-serif`; c.textAlign = "left"; c.fillText("from above, sideways drawn bigger", 12, H - 12); c.fillText("left", 12, f + 8);
  }
  const side = v => v === 0 ? "the middle stump" : `${Math.abs(v)} cm ${v > 0 ? "left" : "right"}`;
  const set = () => { cancelAnimationFrame(run); shot = null; $("bowl").disabled = false; $("verdict").hidden = true; $("ospeed").textContent = `${num("speed")} km/h`; $("oaim").textContent = side(num("aim")); document.querySelectorAll("[data-b]").forEach(b => b.setAttribute("aria-pressed", b.dataset.b === ball)); draw(); };
  const showBest = () => { $("best").textContent = hits.length ? `You hit the stumps with ${hits.length} of 3 balls: ${hits.map(h => names[h]).join(", ")}.` : ""; };
  function done() {
    const box = $("verdict"), y = shot.end, ok = Math.abs(y) < HALF + RAD, s = `It swung ${Math.round(Math.abs(shot.swing) * 100)} cm to the ${shot.swing > 0 ? "left" : "right"}`; box.hidden = false; $("bowl").disabled = false; box.className = ok ? "verdict ok" : "verdict";
    box.textContent = ok ? `Bowled! ${s}, in ${shot.t.toFixed(2)} seconds. Write your aim in the comments.` : `${s}, and missed the stumps by ${Math.max(1, Math.round((Math.abs(y) - HALF - RAD) * 100))} cm on the ${y > 0 ? "left" : "right"}.`;
    if (ok && !hits.includes(ball)) { hits.push(ball); localStorage.setItem("swing-hits", JSON.stringify(hits)); } showBest();
  }
  $("bowl").onclick = () => {
    cancelAnimationFrame(run); $("verdict").hidden = true; $("bowl").disabled = true; shot = bowl(num("speed"), num("aim") / 100, ball); const last = shot.path.length - 1;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { n = last; draw(); return done(); }
    const t0 = performance.now(), frame = now => { const u = Math.min(1, Math.max(0, (now - t0) / (shot.t * 3000))); n = Math.round(u * last); draw(); if (u < 1) run = requestAnimationFrame(frame); else done(); }; run = requestAnimationFrame(frame);
  };
  document.querySelectorAll("[data-b]").forEach(b => { b.onclick = () => { ball = b.dataset.b; set(); }; }); ["aim", "speed"].forEach(i => { $(i).oninput = set; }); addEventListener("resize", draw); showBest(); set();
}

if (typeof document === "undefined" || !$("game")) {}
else if (isOpen(live)) start();
else {
  $("game").remove();
  $("intro").textContent = `This page opens with the video, on ${opens(live, { month: "long", day: "numeric", hour: "numeric", minute: "2-digit" })}.`;
  reloadAt(live);
}
