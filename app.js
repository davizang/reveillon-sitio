/* =====================================================
   CONFIGURAÇÃO — troque só isto aqui
   Cole o link do seu Google Forms (o link de "Enviar" → ícone <>,
   ou o link normal terminando em /viewform).
   ===================================================== */
const FORM_URL = "https://docs.google.com/forms/d/e/COLE_AQUI_O_ID_DO_FORM/viewform";

// Horário da virada (horário de Brasília)
const VIRADA = new Date("2027-01-01T00:00:00-03:00");

/* ---------- Contagem regressiva ---------- */
(function countdown() {
  const el = id => document.getElementById(id);
  const pad = n => String(n).padStart(2, "0");
  function tick() {
    const diff = VIRADA - Date.now();
    if (diff <= 0) {
      el("countdown").hidden = true;
      el("countdown-note").textContent = "Feliz 2027! 🎆";
      return;
    }
    const s = Math.floor(diff / 1000);
    el("cd-d").textContent = Math.floor(s / 86400);
    el("cd-h").textContent = pad(Math.floor(s / 3600) % 24);
    el("cd-m").textContent = pad(Math.floor(s / 60) % 60);
    el("cd-s").textContent = pad(s % 60);
    setTimeout(tick, 1000);
  }
  tick();
})();

/* ---------- Abas do cronograma ---------- */
(function tabs() {
  const tabs = [...document.querySelectorAll('[role="tab"]')];
  function select(tab) {
    tabs.forEach(t => {
      const on = t === tab;
      t.setAttribute("aria-selected", on);
      t.tabIndex = on ? 0 : -1;
      document.getElementById(t.getAttribute("aria-controls")).hidden = !on;
    });
  }
  tabs.forEach((t, i) => {
    t.addEventListener("click", () => select(t));
    t.addEventListener("keydown", e => {
      const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
      if (!d) return;
      const next = tabs[(i + d + tabs.length) % tabs.length];
      next.focus(); select(next);
    });
  });
  // Durante o evento, abre direto no dia de hoje
  const hoje = new Date();
  const map = { "11-31": 0, "0-1": 1, "0-2": 2, "0-3": 3 };
  const idx = map[`${hoje.getMonth()}-${hoje.getDate()}`];
  if (idx !== undefined) select(tabs[idx]);
})();

/* ---------- Formulário ---------- */
(function form() {
  const configured = !FORM_URL.includes("COLE_AQUI");
  const open = document.getElementById("form-open");
  if (!configured) {
    open.setAttribute("aria-disabled", "true");
    open.addEventListener("click", e => { e.preventDefault(); alert("O formulário ainda não foi publicado."); });
    return;
  }
  open.href = FORM_URL;
  const embed = FORM_URL.includes("embedded=true")
    ? FORM_URL
    : FORM_URL + (FORM_URL.includes("?") ? "&" : "?") + "embedded=true";
  const frame = document.createElement("iframe");
  frame.src = embed;
  frame.title = "Formulário de inscrição";
  frame.loading = "lazy";
  const box = document.getElementById("form-frame");
  box.innerHTML = "";
  box.appendChild(frame);
})();

/* ---------- Escala (lê data/escala.json) ---------- */
(async function escala() {
  const root = document.getElementById("escala-root");
  try {
    const res = await fetch("data/escala.json", { cache: "no-store" });
    if (!res.ok) return;
    const data = await res.json();
    if (!data.publicada || !Array.isArray(data.dias) || !data.dias.length) return;

    const icon = { "Manhã": "🌅", "Tarde": "☀️", "Noite": "🌙" };
    const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

    root.innerHTML = data.dias.map(dia => `
      <div class="escala-day">
        <h3>${esc(dia.data)}${dia.titulo ? `<small>${esc(dia.titulo)}</small>` : ""}</h3>
        ${(dia.turnos || []).map(t => `
          <div class="shift">
            <h4><span aria-hidden="true">${icon[t.turno] || "•"}</span>${esc(t.turno)}</h4>
            <dl>
              ${(t.tarefas || []).map(tf => `
                <div class="task"><dt>${esc(tf.tarefa)}</dt><dd>${(tf.pessoas || []).map(esc).join(", ") || "—"}</dd></div>
              `).join("")}
            </dl>
          </div>`).join("")}
      </div>`).join("");
  } catch (e) { /* mantém "Em breve" */ }
})();

/* ---------- Fogos na capa ---------- */
(function fireworks() {
  const canvas = document.getElementById("fogos");
  const ctx = canvas.getContext("2d");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const colors = ["#F2C14E", "#FFE08A", "#5CC8D0", "#FF8FA3", "#FFFFFF", "#9BE58F"];
  let W, H, dpr, parts = [], rockets = [], running = true;

  function size() {
    dpr = Math.min(devicePixelRatio || 1, 2);
    W = canvas.clientWidth; H = canvas.clientHeight;
    canvas.width = W * dpr; canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  function burst(x, y) {
    const c = colors[Math.random() * colors.length | 0];
    const n = 46 + Math.random() * 30;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2, v = 1.4 + Math.random() * 2.6;
      parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1, c, r: 1.6 + Math.random() });
    }
  }
  function launch() {
    rockets.push({ x: W * (.15 + Math.random() * .7), y: H, vy: -(6 + Math.random() * 3), ty: H * (.12 + Math.random() * .3) });
  }
  function frame() {
    if (!running) return;
    ctx.globalCompositeOperation = "destination-out";
    ctx.fillStyle = "rgba(0,0,0,.22)";
    ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = "lighter";
    rockets = rockets.filter(r => {
      r.y += r.vy; r.vy += .06;
      ctx.fillStyle = "#FFE08A"; ctx.fillRect(r.x, r.y, 2, 6);
      if (r.y <= r.ty || r.vy >= 0) { burst(r.x, r.y); return false; }
      return true;
    });
    parts = parts.filter(p => {
      p.x += p.vx; p.y += p.vy; p.vy += .035; p.vx *= .985; p.vy *= .985; p.life -= .012;
      ctx.globalAlpha = Math.max(p.life, 0);
      ctx.fillStyle = p.c;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill();
      return p.life > 0;
    });
    ctx.globalAlpha = 1;
    if (Math.random() < .025) launch();
    requestAnimationFrame(frame);
  }
  size(); addEventListener("resize", size);
  if (reduce) {
    // Um único "quadro" estático de fogos
    for (let i = 0; i < 3; i++) burst(W * (.2 + i * .3), H * (.2 + (i % 2) * .1));
    parts.forEach(p => { for (let k = 0; k < 18; k++) { p.x += p.vx; p.y += p.vy; } ctx.fillStyle = p.c; ctx.globalAlpha = .7; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill(); });
    return;
  }
  // Abertura: três estouros seguidos, depois ritmo calmo
  [0, 350, 700].forEach(t => setTimeout(launch, t));
  // Pausa quando a capa sai da tela (economiza bateria)
  new IntersectionObserver(([e]) => {
    const was = running; running = e.isIntersecting;
    if (running && !was) requestAnimationFrame(frame);
  }).observe(canvas);
  requestAnimationFrame(frame);
  // Toque na capa solta um fogo
  document.querySelector(".hero").addEventListener("pointerdown", e => {
    if (e.target.closest("a,button")) return;
    const r = canvas.getBoundingClientRect();
    burst(e.clientX - r.left, e.clientY - r.top);
  });
})();
