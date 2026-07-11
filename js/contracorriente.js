/* ============================================================
   MADRUGADA — motor de contracorriente
   Dos corrientes sincronizadas dentro de un escenario sticky:
   la NOCHE (izquierda) baja con el scroll; la MAÑANA (derecha)
   SUBE a contracorriente. El progreso p ∈ [0,1] es la hora de
   la madrugada (23:00 → 07:00): mueve ambas columnas, el reloj
   de pared, la paleta (índigo→durazno vía --p) y el encuentro
   del amanecer (overlay que funde las dos mitades al final).
   Harina flotante en canvas sobre la columna de la noche.
   Sin librerías; todo transform/opacity en el compositor.
   ============================================================ */
(() => {
  "use strict";
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const tramo = document.getElementById("tramo");
  const noche = document.getElementById("col-noche");
  const manana = document.getElementById("col-manana");
  const encuentro = document.getElementById("encuentro");
  const horaEl = document.getElementById("hud-hora");
  const minutera = document.getElementById("aguja-min");
  const horaria = document.getElementById("aguja-hora");
  if (!tramo || !noche || !manana) return;

  const movil = () => innerWidth <= 820;

  /* ---------- progreso desde el scroll ---------- */
  let pMeta = 0, p = 0;
  function leerScroll() {
    const r = tramo.getBoundingClientRect();
    const total = tramo.offsetHeight - innerHeight;
    pMeta = Math.min(Math.max(-r.top / Math.max(total, 1), 0), 1);
  }

  /* ---------- hora de la madrugada: 23:00 → 07:00 ---------- */
  function hora(pv) {
    const mins = 23 * 60 + pv * 8 * 60;         // 8 horas de jornada
    const h = Math.floor(mins / 60) % 24, m = Math.floor(mins % 60);
    return String(h).padStart(2, "0") + ":" + String(m).padStart(2, "0");
  }

  function pintar() {
    if (!movil()) {
      const dn = noche.offsetHeight - innerHeight;
      const dm = manana.offsetHeight - innerHeight;
      noche.style.transform = `translateY(${(-p * dn).toFixed(1)}px)`;
      manana.style.transform = `translateY(${(-(1 - p) * dm).toFixed(1)}px)`; // a contracorriente
    } else {
      noche.style.transform = manana.style.transform = "none";
    }
    /* el amanecer: el encuentro funde las mitades al final */
    if (encuentro) {
      const e = Math.max(0, (p - 0.86) / 0.14);
      encuentro.style.opacity = e.toFixed(3);
      encuentro.style.pointerEvents = e > 0.6 ? "auto" : "none";
    }
    if (horaEl) horaEl.textContent = hora(p);
    const mins = p * 8 * 60;
    if (minutera) minutera.style.transform = `rotate(${(mins % 60) * 6}deg)`;
    if (horaria) horaria.style.transform = `rotate(${(((23 + mins / 60) % 12) / 12) * 360}deg)`;
    document.documentElement.style.setProperty("--p", p.toFixed(4));
  }

  let corriendo = false;
  function frame() {
    p += (pMeta - p) * 0.11;
    pintar();
    if (Math.abs(pMeta - p) > 0.0004) requestAnimationFrame(frame);
    else corriendo = false;
  }
  const pedir = () => { if (!corriendo) { corriendo = true; requestAnimationFrame(frame); } };

  addEventListener("scroll", () => { leerScroll(); if (reduce) { p = pMeta; pintar(); } else pedir(); }, { passive: true });
  addEventListener("resize", () => { leerScroll(); p = pMeta; pintar(); }, { passive: true });
  leerScroll(); p = pMeta; pintar();

  /* ---------- harina flotante (canvas ligero, solo escritorio) ---------- */
  const cv = document.getElementById("harina");
  if (cv && !reduce && matchMedia("(pointer:fine)").matches) {
    const ctx = cv.getContext("2d");
    let W, H, motas;
    function armar() {
      W = cv.width = cv.clientWidth; H = cv.height = cv.clientHeight;
      motas = Array.from({ length: 70 }, () => ({
        x: Math.random() * W, y: Math.random() * H,
        r: 0.6 + Math.random() * 1.7,
        vx: (Math.random() - 0.5) * 0.14, vy: 0.06 + Math.random() * 0.22,
        a: 0.12 + Math.random() * 0.4, f: Math.random() * Math.PI * 2
      }));
    }
    armar();
    addEventListener("resize", armar, { passive: true });
    let tPrev = 0;
    (function nieva(t) {
      // la harina solo vive de noche: se disuelve conforme amanece
      const vida = Math.max(0, 1 - p * 1.25);
      ctx.clearRect(0, 0, W, H);
      if (vida > 0.02) {
        for (const m of motas) {
          m.x += m.vx + Math.sin((t / 1900) + m.f) * 0.12;
          m.y += m.vy;
          if (m.y > H + 4) { m.y = -4; m.x = Math.random() * W; }
          ctx.beginPath();
          ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(240,230,214,${(m.a * vida).toFixed(3)})`;
          ctx.fill();
        }
      }
      requestAnimationFrame(nieva);
    })(0);
  }

  // gancho de QA: fija el progreso sin scroll
  window.__mad = { setP(v) { p = pMeta = Math.min(Math.max(v, 0), 1); pintar(); }, get p() { return p; }, hora };
})();
