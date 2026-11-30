/* =====================================================
   CONFIGURAÇÃO — troque só isto aqui
   Cole o link do seu Google Forms (o link de "Enviar" → ícone <>,
   ou o link normal terminando em /viewform).
   ===================================================== */
const FORM_URL = "https://docs.google.com/forms/d/e/1FAIpQLSdlxTrKB0qU2TV7ILI49EAe-ulktzv4UIpmZrE85UEb3KU5GA/viewform";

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
    const look = { "Manhã": ["t-manha", "i-cup"], "Tarde": ["t-fim", "i-pool"], "Noite": ["t-noite", "i-lantern"] };
    const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
    root.innerHTML = data.dias.map(dia => `
      <div class="esc-day">
        <h3>${esc(dia.data)}${dia.titulo ? `<small>${esc(dia.titulo)}</small>` : ""}</h3>
        ${(dia.turnos || []).map(t => {
          const [cls, ico] = look[t.turno] || ["t-tarde", "i-fire"];
          return `<div class="esc-band ${cls}">
            <b><svg class="i"><use href="#${ico}"/></svg>${esc(t.turno)}</b>
            <dl>${(t.tarefas || []).map(tf => `<div class="task"><dt>${esc(tf.tarefa)}</dt><dd>${(tf.pessoas || []).map(esc).join(", ") || "—"}</dd></div>`).join("")}</dl>
          </div>`;
        }).join("")}
      </div>`).join("");
  } catch (e) { /* mantém "Em breve" */ }
})();

/* ---------- Fogos (capa, faixa da virada e rodapé) ---------- */
(function fireworks() {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const colors = ["#F2C14E", "#FFE08A", "#5CC8D0", "#FF8FA3", "#FFFFFF", "#9BE58F"];

  document.querySelectorAll("canvas.fw").forEach(canvas => {
    const ctx = canvas.getContext("2d");
    const hero = canvas.classList.contains("fw-hero");
    let W = 0, H = 0, parts = [], rockets = [], visible = false, looping = false;

    function size() {
      const d = Math.min(devicePixelRatio || 1, 2);
      W = canvas.clientWidth; H = canvas.clientHeight;
      canvas.width = W * d; canvas.height = H * d;
      ctx.setTransform(d, 0, 0, d, 0, 0);
    }
    const k = () => (H < 260 ? .55 : 1);
    function burst(x, y) {
      const c = colors[Math.random() * colors.length | 0], n = (36 + Math.random() * 30) * (k() < 1 ? .7 : 1);
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2, v = (1.4 + Math.random() * 2.6) * k();
        parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1, c, r: (1.5 + Math.random()) * (k() < 1 ? .8 : 1) });
      }
    }
    function launch() {
      rockets.push({ x: W * (.15 + Math.random() * .7), y: H, vy: -(6 + Math.random() * 3) * Math.sqrt(k()), ty: H * (.12 + Math.random() * .3) });
    }
    function frame() {
      if (!visible) { looping = false; return; }
      ctx.globalCompositeOperation = "destination-out";
      ctx.fillStyle = "rgba(0,0,0,.22)"; ctx.fillRect(0, 0, W, H);
      ctx.globalCompositeOperation = "lighter";
      rockets = rockets.filter(r => {
        r.y += r.vy; r.vy += .06 * k();
        ctx.fillStyle = "#FFE08A"; ctx.fillRect(r.x, r.y, 2, 6);
        if (r.y <= r.ty || r.vy >= 0) { burst(r.x, r.y); return false; }
        return true;
      });
      parts = parts.filter(p => {
        p.x += p.vx; p.y += p.vy; p.vy += .035 * k(); p.vx *= .985; p.vy *= .985; p.life -= .012;
        ctx.globalAlpha = Math.max(p.life, 0); ctx.fillStyle = p.c;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill();
        return p.life > 0;
      });
      ctx.globalAlpha = 1;
      if (Math.random() < (hero ? .025 : .035)) launch();
      requestAnimationFrame(frame);
    }
    size(); addEventListener("resize", size);

    if (reduce) {
      for (let i = 0; i < 3; i++) burst(W * (.2 + i * .3), H * (.25 + (i % 2) * .1));
      parts.forEach(p => { for (let j = 0; j < 18; j++) { p.x += p.vx; p.y += p.vy; }
        ctx.globalAlpha = .7; ctx.fillStyle = p.c; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill(); });
      return;
    }
    new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible) {
        if (!W) size();
        if (!looping) { looping = true; [0, 300, 650].forEach(t => setTimeout(launch, t)); requestAnimationFrame(frame); }
      }
    }).observe(canvas);
    if (hero) {
      document.querySelector(".hero").addEventListener("pointerdown", e => {
        if (e.target.closest("a,button")) return;
        const r = canvas.getBoundingClientRect(); burst(e.clientX - r.left, e.clientY - r.top);
      });
    }
  });
})();

/* ---------- Páginas ---------- */
(function pages() {
  const hero = document.querySelector(".hero"), menu = document.querySelector(".home-menu");
  const pages = [...document.querySelectorAll("section.page")];
  function show() {
    const id = location.hash.slice(1);
    const page = pages.find(p => p.id === id);
    hero.hidden = menu.hidden = !!page;
    pages.forEach(p => p.hidden = p !== page);
    window.scrollTo(0, 0);
  }
  addEventListener("hashchange", show); show();
})();

/* ---------- Galeria do sítio ---------- */
(function gallery() {
  const g = document.querySelector(".gallery"); if (!g) return;
  const slides = [...g.querySelectorAll(".slide")], dots = g.querySelector(".dots");
  slides.forEach(() => dots.appendChild(document.createElement("i")));
  let i = 0, timer;
  function go(n) {
    slides[i].classList.remove("on"); dots.children[i].classList.remove("on");
    const v0 = slides[i].querySelector("video"); if (v0) v0.pause();
    i = (n + slides.length) % slides.length;
    slides[i].classList.add("on"); dots.children[i].classList.add("on");
    const v = slides[i].querySelector("video");
    clearTimeout(timer);
    if (v) { v.muted = true; v.currentTime = 0; v.play().catch(() => {}); timer = setTimeout(() => go(i + 1), 8000); }
    else timer = setTimeout(() => go(i + 1), 4000);
  }
  dots.children[0].classList.add("on");
  timer = setTimeout(() => go(1), 4000);
  let x0 = null;
  g.addEventListener("touchstart", e => { x0 = e.touches[0].clientX; }, { passive: true });
  g.addEventListener("touchend", e => { if (x0 === null) return; const dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 40) go(i + (dx < 0 ? 1 : -1)); x0 = null; });
})();
