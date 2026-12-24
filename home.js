const done = JSON.parse(localStorage.getItem("pfz-done") || "{}");
fetch("lessons/index.json").then(r => r.json()).then(({ parts, live }) => {
  const ready = live.filter(isOpen).length;
  if (live[ready]) reloadAt(live[ready]);
  const total = parts.reduce((a, p) => a + p.lessons.length, 0);
  const ruler = document.getElementById("ruler"), main = document.getElementById("parts");
  for (let n = 1; n <= total; n++) {
    const i = document.createElement("i");
    if (n % 10 === 0) { i.className = "ten"; i.dataset.n = n; }
    if (done[n]) i.classList.add("done");
    ruler.append(i);
  }
  const k = Object.keys(done).length;
  ruler.setAttribute("aria-label", `${k} of ${total} lessons finished`);
  document.getElementById("count").textContent = `${k} of ${total} lessons finished`;
  const next = Array.from({ length: ready }, (_, i) => i + 1).find(n => !done[n]) || ready;
  const start = document.getElementById("start");
  start.href = `lesson.html?n=${next}`; start.textContent = `${k ? "Continue with" : "Start"} lesson ${next}`;
  let n = 0;
  for (const p of parts) {
    const s = document.createElement("section"), h = document.createElement("h2"), ol = document.createElement("ol");
    s.className = "part"; h.textContent = p.title;
    for (const t of p.lessons) {
      const li = document.createElement("li"); li.value = ++n;
      if (done[n]) li.className = "done";
      if (n <= ready) { const a = document.createElement("a"); a.href = `lesson.html?n=${n}`; a.textContent = t; li.append(a); }
      else li.textContent = live[n - 1] ? `${t} (opens ${opens(live[n - 1], { month: "long", day: "numeric" })})` : t;
      ol.append(li);
    }
    s.append(h, ol); main.append(s);
  }
});
