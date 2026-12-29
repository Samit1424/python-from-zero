const live = "2027-01-11T15:30:00Z";                  // 9 PM in India, when the video goes public
const M = 0.424, A = 0.0375, RAD = 0.109, CD = 0.27, G = 9.81, POST = 3.66, BAR = 2.44, WALL = 9.15, TALL = 1.85;    // same as channel/ep62/free_kick.py
const $ = id => document.getElementById(id), num = id => +$(id).value;
const [ink, soft, line, teal, amber, red] = ["--ink", "--soft", "--line", "--teal", "--amber", "--red"].map(v => getComputedStyle(document.documentElement).getPropertyValue(v).trim());

function fly({ dist, aim, speed, up, spin, air, wall }) {               // positions: forward, left, height; spin in turns a second, + is to the left
  const side = Math.atan2(aim, dist), a = up * Math.PI / 180, dt = 0.001, k = 0.5 * air * A / M, lift = 0.25 * spin / 10 * 27 / speed, g = air ? G : 1.62;
  let p = [0, 0, RAD], v = [Math.cos(a) * Math.cos(side), Math.cos(a) * Math.sin(side), Math.sin(a)].map(q => q * speed), t = 0; const path = [p], mid = wallMid(dist);
  while (t < 6) {
    const s = Math.hypot(...v), h = Math.hypot(v[0], v[1]), push = k * lift * s * s, old = p;   // more spin for the same speed, more push
    v = [v[0] + (-k * CD * s * v[0] - push * v[1] / h) * dt, v[1] + (-k * CD * s * v[1] + push * v[0] / h) * dt, v[2] + (-k * CD * s * v[2] - g) * dt];
    p = p.map((q, i) => q + v[i] * dt); t += dt; path.push(p);
    if (wall && old[0] < WALL && p[0] >= WALL && Math.abs(p[1] - mid) < 1.33 + RAD && p[2] < TALL + RAD) return { path, t, end: "wall" };
    if (p[0] >= dist) { const y = Math.abs(p[1]), z = p[2]; return { path, t, end: y < POST - RAD && z < BAR - RAD ? "goal" : y < POST + RAD + 0.12 && z < BAR + RAD + 0.12 ? "post" : y > POST ? "wide" : "over", miss: y - POST }; }
    if (p[2] < RAD && v[2] < 0) { p[2] = RAD; v = [v[0] * 0.8, v[1] * 0.8, -v[2] * 0.6]; if (Math.hypot(v[0], v[1]) < 2) return { path, t, end: "short" }; }
  }
  return { path, t, end: "short" };
}
const wallMid = dist => -0.52;                       // five players, a bit to the right, like in the video

function start() {
  const cv = $("view"), c = cv.getContext("2d"); let run = 0, dist = 22, air = 1.2, shot = null, n = 0, best = JSON.parse(localStorage.getItem("kick-best") || "0");
  function draw() {
    const W = cv.clientWidth, H = cv.clientHeight, d = devicePixelRatio, tall = H > W; cv.width = W * d; cv.height = H * d; c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, W, H);
    const top = H * 0.66, k = Math.min(W * 0.86 / (dist + 2), top * 0.9 / 15), x0 = (W - k * (dist + 2)) / 2, y0 = top / 2, X = x => x0 + x * k, Y = y => y0 - y * k, mid = wallMid(dist), f = Math.max(13, W / 48);
    const seg = (a, b, e, g2) => { c.beginPath(); c.moveTo(a, b); c.lineTo(e, g2); c.stroke(); }, dot = (x, y, r, fill) => { c.fillStyle = fill; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
    c.fillStyle = air ? "#dff0d3" : "#dadde3"; c.fillRect(0, 0, W, top); c.strokeStyle = "#fff"; c.lineWidth = 3; seg(X(dist), 0, X(dist), top); c.strokeStyle = ink; c.lineWidth = 4; c.strokeRect(X(dist), Y(POST), 1.6 * k, 2 * POST * k);
    if ($("wall").checked) for (let i = 0; i < 5; i++) dot(X(WALL), Y(mid + (i - 2) * 0.53), 0.24 * k, "#2f7dc1");
    c.setLineDash([2, 9]); c.lineCap = "round"; c.strokeStyle = soft; c.lineWidth = 4; seg(X(0), Y(0), X(dist), Y(num("aim"))); c.setLineDash([]);
    const kz = Math.min(k, (H - top) * 0.8 / 4.2), gy = H - (H - top) * 0.14, Z = z => gy - z * kz; c.fillStyle = ink; c.font = `600 ${f}px "Atkinson Hyperlegible Next",sans-serif`; c.fillText("from above", 10, f + 8); c.fillText("from the side", 10, top + f + 8);
    c.strokeStyle = "#7db65b"; c.lineWidth = 4; seg(0, gy, W, gy); c.strokeStyle = ink; c.lineWidth = 4; seg(X(dist), gy, X(dist), Z(BAR)); seg(X(dist), Z(BAR), X(dist) + 1.2 * k, Z(BAR)); if ($("wall").checked) { c.fillStyle = "#2f7dc1"; c.fillRect(X(WALL) - 5, Z(TALL), 10, TALL * kz); }
    const p = shot ? shot.path.slice(0, n + 1) : [[0, 0, RAD]], r = Math.max(6, W / 110);
    c.strokeStyle = red; c.lineWidth = 5; c.lineJoin = "round"; [q => Y(q[1]), q => Z(q[2])].forEach(V => { c.beginPath(); p.forEach((q, i) => { if (i % 8 === 0 || i === p.length - 1) c.lineTo(X(q[0]), V(q)); }); c.stroke(); const e = p.at(-1); dot(X(e[0]), V(e), r + 2, ink); dot(X(e[0]), V(e), r, "#fff"); });
  }
  const side = (v, l, r, zero) => v === 0 ? zero : `${Math.abs(v).toFixed(1)} ${v > 0 ? l : r}`;
  const set = () => { cancelAnimationFrame(run); shot = null; $("kick").disabled = false; $("verdict").hidden = true; const a = num("aim"); $("oaim").textContent = side(a, "m left", "m right", "the middle"); $("ospin").textContent = side(num("spin"), "turns a second, to the left", "turns a second, to the right", "none"); $("ospeed").textContent = `${Math.round(num("speed") * 3.6)} km/h`; $("oup").textContent = `${num("up")} degrees`; draw(); };
  const showBest = () => { $("best").textContent = best ? `Your farthest goal around or over the wall: ${best} metres.` : ""; };
  function done() {
    const box = $("verdict"), wall = $("wall").checked; box.hidden = false; $("kick").disabled = false; box.className = shot.end === "goal" ? "verdict ok" : "verdict"; const s = `${shot.t.toFixed(2)} seconds`;
    box.textContent = { goal: `Goal! ${s}${wall ? ", past the wall" : ""}.${dist < 30 ? " Now try 30 metres." : " Write your numbers in the comments."}`, wall: "It hits the wall. Aim further away from it, or kick higher.", post: "It hits the frame of the goal. So close!", wide: `Wide by ${(shot.miss || 0).toFixed(1)} metres.`, over: "Over the bar. Kick lower, or slower.", short: "It doesn't get there. Kick harder." }[shot.end];
    if (shot.end === "goal" && wall && air === 1.2 && dist > best) { best = dist; localStorage.setItem("kick-best", best); } showBest();
  }
  $("kick").onclick = () => {
    cancelAnimationFrame(run); $("verdict").hidden = true; $("kick").disabled = true; shot = fly({ dist, air, aim: num("aim"), speed: num("speed"), up: num("up"), spin: num("spin"), wall: $("wall").checked }); const last = shot.path.length - 1;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { n = last; draw(); return done(); }
    const t0 = performance.now(), frame = now => { const u = Math.min(1, Math.max(0, (now - t0) / (shot.t * 1800))); n = Math.round(u * last); draw(); if (u < 1) run = requestAnimationFrame(frame); else done(); }; run = requestAnimationFrame(frame);
  };
  document.querySelectorAll("[data-s]").forEach(b => { b.onclick = () => { const [q, a, s, u, w, o] = b.dataset.s.split(",").map(Number); dist = q; air = o; $("aim").value = a; $("speed").value = s; $("up").value = u; $("spin").value = w; set(); }; });
  ["aim", "spin", "speed", "up"].forEach(i => { $(i).oninput = set; }); $("wall").onchange = set; addEventListener("resize", draw); showBest(); document.querySelector("[data-s]").click();
}

if (typeof document === "undefined" || !$("game")) {}
else if (isOpen(live)) start();
else {
  $("game").remove();
  $("intro").textContent = `This page opens with the video, on ${opens(live, { month: "long", day: "numeric", hour: "numeric", minute: "2-digit" })}.`;
  reloadAt(live);
}
