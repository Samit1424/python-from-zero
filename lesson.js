const n = Number(new URLSearchParams(location.search).get("n")) || 1;
const page = document.getElementById("page"), status = document.getElementById("status");
const get = k => JSON.parse(localStorage.getItem(k) || "{}"), put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html) e.innerHTML = html; return e; };
const LIMIT = 10000;               // ms before a run is stopped
let worker, ready, pending = null, lesson;

function boot() {
  status.textContent = "Starting Python…";
  worker = new Worker("worker.js", { type: "module" });
  ready = new Promise((ok, bad) => {
    worker.onmessage = ({ data }) => {
      if (data.ready) { status.textContent = "Python is ready"; return ok(); }
      if (data.failed) { status.textContent = "Python could not load. Check your connection, then reload the page."; return bad(new Error(data.failed)); }
      if (pending && data.started === pending.id) { pending.timer = pending.start(); return; }
      if (pending && pending.id === data.id) { clearTimeout(pending.timer); pending.done(data); pending = null; }
    };
  });
  worker.onerror = () => { status.textContent = "Python could not load. Check your connection, then reload the page."; };
  ready.catch(() => {});
}
async function run(src, check, answers) {
  await ready;
  return new Promise(done => {
    const id = Math.random();
    const start = () => setTimeout(() => {
      worker.terminate(); pending = null; boot();
      done({ out: "", err: "Stopped after 10 seconds. Is there a loop that never ends?", ok: false, msg: "" });
    }, LIMIT);
    pending = { id, done, start };
    worker.postMessage({ id, src, check, answers });
  });
}
function solve(key, sheet) {
  const s = get("pfz-solved"); s[`${n}.${key}`] = 1; put("pfz-solved", s); sheet.classList.add("solved");
  if (lesson.items.every((x, i) => x.type === "steps" || s[`${n}.${i}`])) {
    const d = get("pfz-done"); d[n] = 1; put("pfz-done", d);
    document.getElementById("finish").hidden = false;
  }
}
function codeItem(x, i, sheet, work) {
  const box = el("div"), bar = el("div", "bar"), go = el("button", "", "Run and check"), reset = el("button", "plain", "Start again"),
    save = el("button", "plain", "Download .py"), out = el("pre", "out"), verdict = el("p", "verdict");
  verdict.hidden = true; verdict.setAttribute("role", "status"); out.textContent = "Your output appears here.";
  const keys = el("textarea", "keys");
  bar.append(go, reset, save); work.append(box);
  if (x.input) {                     // the page has no keyboard for input(), so the answers are typed here first
    const lab = el("label", "keyboard", "<span>Your answers, one on each line. Type them before you run.</span>");
    keys.value = x.input; keys.rows = x.input.split("\n").length; keys.spellcheck = false; lab.append(keys); work.append(lab);
  }
  work.append(bar, out, verdict);
  const cm = CodeMirror(box, { value: x.start, mode: "python", indentUnit: 4, lineNumbers: true, viewportMargin: Infinity,
    extraKeys: { "Ctrl-Enter": () => go.click(), "Cmd-Enter": () => go.click(), Tab: c => c.replaceSelection("    "), Esc: c => c.getInputField().blur() } });
  cm.getInputField().setAttribute("aria-label", `Code for ${x.title}`);
  go.onclick = async () => {
    document.querySelectorAll(".run").forEach(b => b.disabled = true);
    out.textContent = "Running…"; verdict.hidden = true;
    try {
      const r = await run(cm.getValue(), x.check, x.input ? keys.value.replace(/\n+$/, "").split("\n") : []);
      out.textContent = r.out; if (r.err) out.append(Object.assign(el("span", "err"), { textContent: r.err }));
      if (!r.out && !r.err) out.textContent = "(nothing was printed)";
      verdict.className = r.ok ? "verdict ok" : "verdict"; verdict.hidden = false;
      verdict.textContent = r.ok ? x.done : r.err ? "Python stopped. The last line of the message says why." : r.msg;
      if (r.ok) solve(i, sheet);
    } catch { out.textContent = "Python could not load. Check your connection, then reload the page."; }
    document.querySelectorAll(".run").forEach(b => b.disabled = false);
  };
  go.classList.add("run");
  reset.onclick = () => { cm.setValue(x.start); keys.value = x.input || ""; verdict.hidden = true; out.textContent = "Your output appears here."; };
  save.onclick = () => { const a = el("a"); a.href = URL.createObjectURL(new Blob([cm.getValue()], { type: "text/x-python" })); a.download = x.file || "practice.py"; a.click(); URL.revokeObjectURL(a.href); };
}
function quizItem(x, i, sheet, work) {
  const c = el("div", "choices"), verdict = el("p", "verdict"); verdict.hidden = true; verdict.setAttribute("role", "status");
  x.choices.forEach((t, k) => {
    const b = el("button", "", t);
    b.onclick = () => {
      const ok = k === x.answer; b.className = ok ? "right" : "wrong"; verdict.hidden = false;
      verdict.className = ok ? "verdict ok" : "verdict"; verdict.textContent = ok ? x.done : x.why[k]; if (ok) solve(i, sheet);
    };
    c.append(b);
  });
  work.append(c, verdict);
}
function stepsItem(x, i, sheet, work) {
  const ul = el("ul", "steps"), saved = get("pfz-steps");
  x.steps.forEach((t, k) => {
    const li = el("li"), lab = el("label"), cb = el("input"), id = `${n}.${i}.${k}`;
    cb.type = "checkbox"; cb.checked = !!saved[id];
    cb.onchange = () => { const s = get("pfz-steps"); s[id] = cb.checked; put("pfz-steps", s); };
    lab.append(cb, el("span", "", t)); li.append(lab); ul.append(li);
  });
  work.append(ul);
}
fetch(`lessons/${n}.json`).then(r => { if (!r.ok) throw 0; return r.json(); }).then(L => {
  lesson = L; document.title = `${L.title}: practice | Python from Zero`;
  if (!isOpen(L.live)) {
    const day = opens(L.live, { month: "long", day: "numeric" }), time = opens(L.live, { hour: "numeric", minute: "2-digit" });
    page.append(el("h1", "", L.title), el("p", "", `This lesson opens on ${day} at ${time} your time, together with its video.`),
      el("p", "", 'Until then, practise with the lessons that are already out: <a href="index.html">see the lesson list</a>.'));
    return reloadAt(L.live);
  }
  const head = el("div", "intro", L.intro);
  if (L.video) head.append(el("p", "", `<a href="https://www.youtube.com/watch?v=${L.video}">Watch the lesson on YouTube</a>`));
  page.append(el("h1", "", L.title), head);
  const solved = get("pfz-solved");
  L.items.forEach((x, i) => {
    const s = el("section", "sheet"), left = el("div"), work = el("div");
    left.append(el("h2", "", x.title), el("div", "", x.task));
    if (x.hint) left.append(el("details", "", `<summary>Give me a hint</summary>${x.hint}`));
    if (x.answerCode) { const d = el("details", "", "<summary>Show the answer</summary>"), p = el("pre"); p.textContent = x.answerCode; d.append(p); left.append(d); }
    if (solved[`${n}.${i}`]) s.classList.add("solved");
    s.append(left, work); page.append(s);
    ({ code: codeItem, quiz: quizItem, steps: stepsItem })[x.type](x, i, s, work);
  });
  const f = el("section", "intro", `<h2>Lesson ${n} finished</h2><p>${L.next}</p>`); f.id = "finish"; f.hidden = !get("pfz-done")[n]; page.append(f);
  if (L.items.some(x => x.type === "code")) boot();
}).catch(() => { page.append(el("h1", "", "This lesson is not out yet"), el("p", "", 'Pick one from the <a href="index.html">lesson list</a>.')); });
