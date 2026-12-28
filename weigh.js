const live = "2027-01-05T15:30:00Z";                  // 9 PM in India, when the video goes public
const BIG = 158.04, g = 9.81, R = 6.371e6, EARTH = 5.972e24, FADE = 1500, HOUR = 3600;    // same experiment as channel/ep60/weigh_earth.py
const $ = id => document.getElementById(id), num = id => +$(id).value;
const [ink, soft, line, teal, amber, red] = ["--ink", "--soft", "--line", "--teal", "--amber", "--red"].map(v => getComputedStyle(document.documentElement).getPropertyValue(v).trim());

const pullOf = gap => BIG * g * (R / gap) ** 2 / EARTH;                                    // what really happens
const weigh = (gap, moved, swing) => BIG * (g / ((Math.PI / swing) ** 2 * moved)) * (R / gap) ** 2;    // what you work out
function swingRod(gap, swing) {                        // how far the small ball has moved (m), every 10 seconds for an hour
  const k = (Math.PI / swing) ** 2, end = pullOf(gap) / k, path = [];
  let x = 0, v = 0;
  for (let i = 0; i <= HOUR * 2; i++) { if (i % 20 === 0) path.push(x); v += (k * (end - x) - 2 * v / FADE) * 0.5; x += v * 0.5; }
  return path;
}

function start() {
  let path = null, shown = 0, gap = 0, run = 0, tries = JSON.parse(localStorage.getItem("weigh-tries") || "[]");
  const cv = $("view"), c = cv.getContext("2d");
  function draw() {
    const W = cv.clientWidth, H = cv.clientHeight, d = devicePixelRatio; cv.width = W * d; cv.height = H * d; c.setTransform(d, 0, 0, d, 0, 0);
    const f = Math.max(12, W / 55), disc = (x, y, r, q) => { c.fillStyle = q; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }, seg = (x1, y1, x2, y2, q, w, dash = []) => { c.strokeStyle = q; c.lineWidth = w; c.setLineDash(dash); c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); c.setLineDash([]); };
    const say = (s, x, y, q, a = "left") => { c.fillStyle = q; c.textAlign = a; c.fillText(s, x, y); }; c.font = `600 ${f}px "Atkinson Hyperlegible Next",sans-serif`;
    // the two balls from above, in true proportion
    const m = Math.min(W * 0.8 / 0.72, H * 0.38 / 0.31), y = H * 0.2, sx = W * 0.86, cm = path ? gap : num("gap") / 100, bx = sx - cm * m;
    if (path) { disc(bx, y, 0.149 * m, soft); say("158 kg", bx, y + f / 3, "#fff", "center"); } else { c.strokeStyle = line; c.lineWidth = 3; c.setLineDash([6, 6]); c.beginPath(); c.arc(bx, y, 0.149 * m, 0, 7); c.stroke(); c.setLineDash([]); say("it goes here", bx, y + f / 3, soft, "center"); }
    disc(sx - (path ? path[shown] : 0) * m, y, 0.0254 * m, ink); say("small ball", sx, y - 0.0254 * m - f * 0.6, ink, "center");
    // the graph
    const x0 = f * 3.6, x1 = W - f * 1.5, y0 = H * 0.92 - f, y1 = H * 0.47, top = 12, X = t => x0 + t / 60 * (x1 - x0), Y = q => y0 - q / top * (y0 - y1);
    for (let q = 0; q <= top; q += 3) { seg(x0, Y(q), x1, Y(q), line, 1); say(q ? q : "0 mm", x0 - f * 0.5, Y(q) + f / 3, soft, "right"); }
    for (let t = 0; t <= 60; t += 10) { seg(X(t), y0, X(t), y0 + 6, soft, 1); say(t ? t : "0 min", X(t), y0 + f * 1.5, soft, "center"); }
    if (!path) return;
    c.strokeStyle = teal; c.lineWidth = 4; c.lineJoin = "round"; c.beginPath(); for (let i = 0; i <= shown; i++) c.lineTo(X(i / 6), Y(path[i] * 1000)); c.stroke(); disc(X(shown / 6), Y(path[shown] * 1000), 6, teal);
    if (!$("measure").hidden) { const r = num("rest"), s = num("swing"); seg(x0, Y(r), x1, Y(r), red, 2, [6, 6]); seg(X(0), Y(top) + 4, X(s), Y(top) + 4, ink, 4); seg(X(s), Y(top) + 4, X(s), y0, ink, 2, [6, 6]); }
  }
  const set = () => { $("cm").textContent = `${num("gap")} cm`; $("mm").textContent = `${num("rest").toFixed(2)} mm`; $("min").textContent = `${num("swing").toFixed(2)} min`; draw(); };
  const average = () => { const n = tries.length, a = tries.reduce((p, q) => p + q, 0) / n; $("mean").textContent = n ? `Your average: ${a.toFixed(2)} after ${n} ${n === 1 ? "try" : "tries"}. Today's value: 5.97. Cavendish averaged 29.` : ""; };
  const measure = () => { $("measure").hidden = false; $("start").disabled = false; draw(); };
  $("start").onclick = () => {
    cancelAnimationFrame(run); gap = num("gap") / 100; path = swingRod(gap, (6 + 2.5 * Math.random()) * 60); shown = 0;
    $("verdict").hidden = $("measure").hidden = true; $("start").disabled = $("gap").disabled = true; $("weigh").disabled = false; $("rest").value = 0.5; $("swing").value = 4; set();
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { shown = path.length - 1; return measure(); }
    const t0 = performance.now(), frame = now => { shown = Math.min(path.length - 1, Math.max(0, Math.floor((now - t0) / 9000 * path.length))); draw(); if (shown < path.length - 1) run = requestAnimationFrame(frame); else measure(); };
    run = requestAnimationFrame(frame);
  };
  $("weigh").onclick = () => {
    const box = $("verdict"), r = num("rest"); box.hidden = false; box.className = "verdict";
    if (!r) { box.textContent = "At 0 mm nothing pulled on the ball. Move the red line to where it comes to rest."; return; }
    const m = weigh(gap, r / 1000, num("swing") * 60) / 1e24, off = Math.abs(m / (EARTH / 1e24) - 1) * 100; if (off < 5) box.className = "verdict ok";
    box.textContent = `${m.toFixed(2)} trillion trillion kg. That is ${off.toFixed(off < 1 ? 1 : 0)}% off. ${off < 1.5 ? "As good as Cavendish!" : off < 5 ? "Very close. Try again and take the average." : gap > 0.3 ? "Bring the balls closer: the ball moves more, and that is easier to measure." : "Check both lines on the graph again."}`;
    tries.push(m); localStorage.setItem("weigh-tries", JSON.stringify(tries)); average(); $("weigh").disabled = true; $("gap").disabled = false; $("start").textContent = "Try again with a new wire";
  };
  $("gap").oninput = () => { path = null; $("measure").hidden = true; set(); }; $("rest").oninput = $("swing").oninput = set; addEventListener("resize", draw); set(); average();
}

if (isOpen(live)) start();
else {
  $("game").remove();
  $("intro").textContent = `This page opens with the video, on ${opens(live, { month: "long", day: "numeric", hour: "numeric", minute: "2-digit" })}.`;
  reloadAt(live);
}
