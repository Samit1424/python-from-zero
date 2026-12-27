const live = "2026-12-29T15:30:00Z";                  // 9 PM in India, when the video goes public
const $ = id => document.getElementById(id);
const [teal, amber, line, red] = ["--teal", "--amber", "--line", "--red"].map(v => getComputedStyle(document.documentElement).getPropertyValue(v).trim());
const km = d => `${Math.round(d).toLocaleString("en-US")} km`;

function draw(id, half, path, i, sunR, dot) {
  const c = $(id), s = c.clientWidth * devicePixelRatio, g = c.getContext("2d");
  if (c.width !== Math.round(s)) c.width = c.height = Math.round(s);
  const px = v => v / half * s / 2, X = x => s / 2 + px(x), Y = y => s / 2 - px(y);
  g.clearRect(0, 0, s, s);
  g.lineWidth = s / 200; g.strokeStyle = line; g.beginPath(); g.arc(X(0), Y(0), px(1), 0, 7); g.stroke();
  g.fillStyle = amber; g.beginPath(); g.arc(X(0), Y(0), sunR ? px(sunR) : s / 60, 0, 7); g.fill();
  g.strokeStyle = teal; g.lineWidth = s / 130; g.lineJoin = "round"; g.beginPath();
  for (let j = 0; j <= i; j++) g.lineTo(X(path[j][1]), Y(path[j][2]));
  g.stroke();
  g.fillStyle = teal; g.beginPath(); g.arc(X(path[i][1]), Y(path[i][2]), dot * s, 0, 7); g.fill();
}

function show(path, i) {
  const wide = Math.max(1.15, Math.hypot(path[i][1], path[i][2]) * 1.1);
  draw("sky", wide, path, i, 0, 0.018);
  draw("near", SUN * 2.4, path, i, SUN, 0.012);
}

let run = 0;
const still = [[0, 1, 0]];
const speed = () => +$("speed").value;
let best = JSON.parse(localStorage.getItem("earth-best") || "null");
const showBest = () => { $("best").textContent = best ? `Your best: ${km(best.d)} from the Sun's surface, at ${best.v.toFixed(2)} km/s` : ""; };

function set() {
  cancelAnimationFrame(run); $("verdict").hidden = true;
  const v = speed(), p = (1 - v / (V0 * KMS)) * 100;
  $("kms").textContent = `${v.toFixed(2)} km/s`;
  $("lost").textContent = p >= 0 ? `That takes away ${p.toFixed(1)}% of its speed.` : `That is ${(-p).toFixed(1)}% faster than now.`;
  show(still, 0);
}

function finish(v) {
  const d = (closest(v) - SUN) * AU, hit = d <= 0, gone = v / (V0 * KMS) >= Math.SQRT2, near = v < V0 * KMS;
  const box = $("verdict"); box.hidden = false; box.className = hit ? "verdict" : "verdict ok";
  box.textContent = hit ? "It hit the Sun. Give Earth a little more speed." : gone ? "Gone. At this speed Earth leaves and never comes back."
    : near ? `It missed. Closest point: ${km(d)} from the Sun's surface.` : "Too fast: it swings out, away from the Sun. Slow it down to get closer.";
  if (near && !hit && (!best || d < best.d)) { best = { d, v }; localStorage.setItem("earth-best", JSON.stringify(best)); }
  showBest();
}

function go() {
  cancelAnimationFrame(run); $("verdict").hidden = true;
  const v = speed(), path = fly(v), n = path.length - 1;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) { show(path, n); return finish(v); }
  const t0 = performance.now(), ms = 6000;
  const frame = now => {                              // equal numbers of steps per second: slow motion near the Sun
    const i = Math.min(n, Math.max(0, Math.round((now - t0) / ms * n)));
    show(path, i);
    if (i < n) run = requestAnimationFrame(frame); else finish(v);
  };
  run = requestAnimationFrame(frame);
}

if (isOpen(live)) {
  const nudge = s => { $("speed").value = (speed() + s).toFixed(2); set(); };
  $("speed").oninput = set; $("less").onclick = () => nudge(-0.01); $("more").onclick = () => nudge(0.01); $("go").onclick = go;
  addEventListener("resize", set); set(); showBest();
} else {
  $("game").remove();
  $("intro").textContent = `This page opens with the video, on ${opens(live, { month: "long", day: "numeric", hour: "numeric", minute: "2-digit" })}.`;
  reloadAt(live);
}
