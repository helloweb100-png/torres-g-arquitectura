/* ==========================================================
   Torres G. Arquitectura — «El plano que se vuelve casa»
   JS puro + canvas 2D. Sin librerías.
   Orden: configuración · cargador · revelados · casa 3D ·
   hero · escenas de scroll · servicios · portafolio · FAQ ·
   formulario · extras (cursor, magnético, WhatsApp).
   ========================================================== */
'use strict';

/* ---------- Configuración (el número vive SOLO aquí) ---------- */
const WHATSAPP_NUMERO = '525575596425';
const NOMBRE_NEGOCIO = 'Torres G. Arquitectura';

function abrirWhatsApp(texto) {
  if (!WHATSAPP_NUMERO) return;
  window.open('https://wa.me/' + WHATSAPP_NUMERO + '?text=' + encodeURIComponent(texto), '_blank', 'noopener');
}

(function () {
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const root = document.documentElement;
  const rm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (rm) root.classList.add('rm');
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = t => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const finePointer = window.matchMedia('(pointer:fine)').matches;

  let vw = window.innerWidth, vh = window.innerHeight;

  /* ---------- Enlaces de WhatsApp (data-wa) ---------- */
  const waFlot = $('#waFlot');
  $$('[data-wa]').forEach(a => {
    if (!WHATSAPP_NUMERO) { a.setAttribute('href', '#contacto'); return; }
    a.setAttribute('href', 'https://wa.me/' + WHATSAPP_NUMERO + '?text=' + encodeURIComponent(a.dataset.wa));
    a.setAttribute('target', '_blank');
    a.setAttribute('rel', 'noopener');
  });
  if (!WHATSAPP_NUMERO) {
    if (waFlot) waFlot.hidden = true;
    const f = $('#fEnviar'); if (f) f.hidden = true;
  }

  /* ---------- Cargador ---------- */
  let t0Casa = null;
  function listo() {
    if (root.classList.contains('listo')) return;
    root.classList.add('listo');
    t0Casa = performance.now();
    setTimeout(() => { if (waFlot) waFlot.classList.add('mostrar'); }, 1000);
  }
  const carg = $('#cargador');
  if (rm || !carg) {
    if (carg) carg.classList.add('fin');
    listo();
  } else {
    const num = $('#cgNum');
    const ini = performance.now();
    (function cuenta(now) {
      const p = clamp((now - ini) / 1600);
      if (num) num.textContent = String(Math.round(p * 100)).padStart(3, '0');
      if (p < 1) requestAnimationFrame(cuenta);
      else {
        carg.classList.add('abre');
        setTimeout(listo, 350);
        setTimeout(() => carg.classList.add('fin'), 750);
      }
    })(ini);
    setTimeout(listo, 2400);
    setTimeout(() => carg.classList.add('fin'), 2600);
  }

  /* ---------- Menú móvil ---------- */
  const burger = $('#burger'), menu = $('#menu');
  function menuEstado(abierto) {
    document.body.classList.toggle('menu-abierto', abierto);
    burger.setAttribute('aria-expanded', abierto);
    burger.setAttribute('aria-label', abierto ? 'Cerrar menú' : 'Abrir menú');
    menu.setAttribute('aria-hidden', !abierto);
  }
  if (burger && menu) {
    burger.addEventListener('click', () => menuEstado(!document.body.classList.contains('menu-abierto')));
    $$('a', menu).forEach(a => a.addEventListener('click', () => menuEstado(false)));
    document.addEventListener('keydown', e => { if (e.key === 'Escape') menuEstado(false); });
  }

  /* ---------- Palabras en máscara (data-split) ---------- */
  $$('[data-split]').forEach(el => {
    const txt = el.textContent.trim();
    el.setAttribute('aria-label', txt);
    el.innerHTML = txt.split(/\s+/).map((w, i) => '<span class="w" aria-hidden="true"><span style="--i:' + i + '">' + w + '</span></span>').join(' ');
  });

  /* ---------- Revelados con respaldo por geometría ---------- */
  const rvEls = $$('.rv');
  function mostrar(el) { el.classList.add('vis'); }
  if (rm) rvEls.forEach(mostrar);
  else {
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver(es => es.forEach(e => {
        if (e.isIntersecting) { mostrar(e.target); io.unobserve(e.target); }
      }), { threshold: .12, rootMargin: '0px 0px -6% 0px' });
      rvEls.forEach(el => io.observe(el));
    }
  }
  function revelarGeo() {
    rvEls.forEach(el => {
      if (el.classList.contains('vis')) return;
      const r = el.getBoundingClientRect();
      if (r.top < vh * .94) mostrar(el);
    });
  }
  setTimeout(revelarGeo, 2000);
  setTimeout(revelarGeo, 4000);
  window.addEventListener('load', () => { setTimeout(revelarGeo, 300); });

  /* ---------- Manifiesto: palabras ---------- */
  const manifTexto = $('#manifTexto');
  let palabras = [];
  if (manifTexto) {
    const frag = document.createDocumentFragment();
    const empuja = (txt, hl) => {
      const s = document.createElement('span');
      s.className = 'pal' + (hl ? ' hl' : '');
      s.textContent = txt;
      frag.appendChild(s);
      frag.appendChild(document.createTextNode(' '));
      palabras.push(s);
    };
    manifTexto.childNodes.forEach(n => {
      if (n.nodeType === 3) n.textContent.trim().split(/\s+/).filter(Boolean).forEach(w => empuja(w, false));
      else if (n.nodeType === 1) empuja(n.textContent, true);
    });
    // Los signos pegados a «confort» / «ergonomía» (la coma) quedan como texto aparte
    manifTexto.setAttribute('aria-label', manifTexto.textContent.replace(/\s+/g, ' ').trim());
    manifTexto.textContent = '';
    manifTexto.appendChild(frag);
    palabras.forEach(p => p.setAttribute('aria-hidden', 'true'));
  }

  /* ==========================================================
     MOTOR 3D: Casa en alambre (canvas 2D)
     ========================================================== */
  // cajas: x0,x1,y0,y1,z0,z1, etapa (0..3)
  const CAJAS = [
    [-8, 8, -.2, 0, -5, 5, 0],
    [-5, 4, 0, 3, -3, 2.5, 1],
    [-5.4, 7.4, 3, 3.4, -3.2, 3.4, 2],
    [-3, 7, 3.4, 6.4, -2.8, 3, 2],
    [-3.4, 7.4, 6.4, 6.7, -3.2, 3.4, 3],
    [-1, .2, 6.7, 8.2, -.8, .4, 3],
    [-2, 1, 0, .15, 2.5, 3.1, 1],
    [-2, 1, 0, .3, 2.5, 2.8, 1],
    [-2, 1, 0, .45, 2.5, 2.5, 1]
  ];
  const ARISTAS = [];
  CAJAS.forEach((c, bi) => {
    const v = i => [i & 1 ? c[1] : c[0], i & 2 ? c[3] : c[2], i & 4 ? c[5] : c[4]];
    for (let i = 0; i < 8; i++) {
      for (let ax = 0; ax < 3; ax++) {
        const bit = 1 << ax;
        if (i & bit) continue;
        const o = [0, 1, 2].filter(a => a !== ax);
        ARISTAS.push({ a: v(i), b: v(i | bit), box: bi, f1: o[0] * 2 + ((i >> o[0]) & 1), f2: o[1] * 2 + ((i >> o[1]) & 1), et: c[6] });
      }
    }
  });
  // Ventanales (cara frontal del volumen alto) y travesaño
  [-1.5, .5, 2.5, 4.5, 6.5].forEach(x => ARISTAS.push({ a: [x, 3.4, 3], b: [x, 6.4, 3], box: -1, et: 3 }));
  ARISTAS.push({ a: [-3, 4.9, 3], b: [7, 4.9, 3], box: -1, et: 3 });
  // Ejes del terreno
  [-6, -3, 0, 3, 6].forEach(z => ARISTAS.push({ a: [-10, 0, z], b: [10, 0, z], box: -1, et: 0, eje: true }));
  [-9, -4.5, 0, 4.5, 9].forEach(x => ARISTAS.push({ a: [x, 0, -7], b: [x, 0, 7], box: -1, et: 0, eje: true }));
  const ARBOLES = [[-11, 3.5, 1.8], [-11, 3.5, 1.1], [-11, 3.5, .45], [11, -3.5, 1.8], [11, -3.5, 1.1], [11, -3.5, .45]];

  function crearCasa(canvas, cfg) {
    const ctx = canvas.getContext('2d');
    let W = 0, H = 0, dpr = 1;
    cfg = cfg || {};
    function resize() {
      const r = canvas.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = r.width; H = r.height;
      canvas.width = Math.max(1, Math.round(W * dpr));
      canvas.height = Math.max(1, Math.round(H * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();

    function dibujar(t, o) {
      const D = 26, F = .9 * Math.min(W, H) * 1.9 * .62 * (o.zoom || 1);
      const th = o.theta, ph = o.phi;
      const ct = Math.cos(th), st = Math.sin(th), cp = Math.cos(ph), sp = Math.sin(ph);
      const cx = W * (o.cx || .5), cy = H * (o.cy || .52);
      const rot = (x, y, z) => {
        y -= 3.5;
        const x1 = x * ct + z * st, z1 = -x * st + z * ct;
        return [x1, y * cp + z1 * sp, -y * sp + z1 * cp];
      };
      const proy = (x, y, z) => {
        const r = rot(x, y, z), s = F / (D + r[2]);
        return [cx + r[0] * s, cy - r[1] * s, r[2]];
      };
      const P = o.etapa == null ? 1 : o.etapa;
      ctx.clearRect(0, 0, W, H);
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';

      // caras visibles por caja
      const NORM = [[-1, 0, 0], [1, 0, 0], [0, -1, 0], [0, 1, 0], [0, 0, -1], [0, 0, 1]];
      const vis = CAJAS.map(() => NORM.map(n => {
        const x1 = n[0] * ct + n[2] * st, z1 = -n[0] * st + n[2] * ct;
        const z2 = -n[1] * sp + z1 * cp;
        return z2 < 0;
      }));

      // plano de escaneo
      let ys = -9;
      if (o.scan) {
        const ph7 = (t % 7) / 7, tri = ph7 < .5 ? ph7 * 2 : 2 - ph7 * 2;
        ys = -.2 + ease(tri) * 8.6;
      }

      // rellenos (caras visibles)
      const rel = o.relleno || 0;
      CAJAS.forEach((c, bi) => {
        const porEscaneo = o.scan && c[3] <= ys && o.scanRelleno !== false;
        const alfa = porEscaneo ? .04 : 0;
        const a2 = rel ? rel : alfa;
        if (!a2) return;
        if (o.etapa != null && P < c[6] * .25) return;
        const col = rel ? (bi === 3 || bi === 4 ? 'rgba(225,19,27,' : 'rgba(12,12,14,') : 'rgba(225,19,27,';
        for (let f = 0; f < 6; f++) {
          if (!vis[bi][f]) continue;
          const ax = f >> 1, side = f & 1, pts = [];
          const quad = [[0, 0], [1, 0], [1, 1], [0, 1]];
          quad.forEach(q => {
            const p3 = [0, 0, 0];
            const oa = [0, 1, 2].filter(a => a !== ax);
            p3[ax] = side ? c[ax * 2 + 1] : c[ax * 2];
            p3[oa[0]] = q[0] ? c[oa[0] * 2 + 1] : c[oa[0] * 2];
            p3[oa[1]] = q[1] ? c[oa[1] * 2 + 1] : c[oa[1] * 2];
            pts.push(proy(p3[0], p3[1], p3[2]));
          });
          // orden correcto del cuadrilátero
          ctx.beginPath();
          ctx.moveTo(pts[0][0], pts[0][1]); ctx.lineTo(pts[1][0], pts[1][1]);
          ctx.lineTo(pts[3][0], pts[3][1]); ctx.lineTo(pts[2][0], pts[2][1]);
          ctx.closePath();
          ctx.fillStyle = col + a2 + ')';
          ctx.fill();
        }
      });

      // elipse del plano de escaneo
      if (o.scan) {
        ctx.beginPath();
        for (let i = 0; i <= 48; i++) {
          const a = i / 48 * Math.PI * 2, p = proy(Math.cos(a) * 11, ys, Math.sin(a) * 7);
          i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]);
        }
        ctx.strokeStyle = 'rgba(225,19,27,.45)'; ctx.lineWidth = 1; ctx.stroke();
      }

      // aristas
      const brillos = [];
      const tin = o.tin == null ? 99 : o.tin;
      ARISTAS.forEach((e, k) => {
        let aStage = 1;
        if (o.etapa != null) aStage = clamp((P - e.et * .25) / .07);
        if (aStage <= 0) return;
        const frac = clamp((tin - k * .011) / 1.1);
        if (frac <= 0) return;
        const pa = proy(e.a[0], e.a[1], e.a[2]), pb = proy(e.b[0], e.b[1], e.b[2]);
        const front = e.box < 0 ? true : (vis[e.box][e.f1] || vis[e.box][e.f2]);
        if (o.scan && !e.eje) {
          if (e.a[1] === e.b[1]) {
            const d = Math.abs(e.a[1] - ys);
            if (d < .6) { brillos.push([pa, pb, 1 - d / .6]); return; }
          } else if (ys >= Math.min(e.a[1], e.b[1]) - .6 && ys <= Math.max(e.a[1], e.b[1]) + .6) {
            brillos.push([pa, pb, .85]); return;
          }
        }
        const al = (e.eje ? .16 : (front ? .6 : .18)) * aStage;
        ctx.beginPath(); ctx.moveTo(pa[0], pa[1]);
        if (frac < 1) {
          ctx.lineTo(pa[0] + (pb[0] - pa[0]) * frac, pa[1] + (pb[1] - pa[1]) * frac);
        } else ctx.lineTo(pb[0], pb[1]);
        ctx.strokeStyle = 'rgba(12,12,14,' + al + ')';
        ctx.lineWidth = e.eje ? 1 : 1.2;
        ctx.stroke();
      });
      // árboles (círculos concéntricos sobre el suelo)
      ARBOLES.forEach((a, i) => {
        const frac = clamp((tin - 1.2 - i * .1) / .8);
        if (frac <= 0) return;
        ctx.beginPath();
        const n = Math.round(40 * frac);
        for (let j = 0; j <= n; j++) {
          const ang = j / 40 * Math.PI * 2, p = proy(a[0] + Math.cos(ang) * a[2], 0, a[1] + Math.sin(ang) * a[2]);
          j ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]);
        }
        ctx.strokeStyle = 'rgba(12,12,14,.35)'; ctx.lineWidth = 1; ctx.stroke();
      });
      // aristas iluminadas por el haz
      if (brillos.length) {
        ctx.save();
        ctx.shadowColor = '#FF3B43'; ctx.shadowBlur = 14; ctx.lineWidth = 1.8;
        brillos.forEach(b => {
          ctx.beginPath(); ctx.moveTo(b[0][0], b[0][1]); ctx.lineTo(b[1][0], b[1][1]);
          ctx.strokeStyle = 'rgba(255,59,67,' + b[2] + ')'; ctx.stroke();
        });
        ctx.restore();
      }
      return proy;
    }
    return { dibujar, resize, get W() { return W; }, get H() { return H; } };
  }

  /* ---------- HERO ---------- */
  const hero = $('#inicio');
  const heroVisual = $('#heroVisual');
  const heroTexto = $('#heroTexto');
  const cvCasa = $('#heroCasa');
  const cvGrid = $('#heroGrid');
  const casaHero = cvCasa ? crearCasa(cvCasa) : null;
  const cotasF = $$('.cota-f');
  let heroVisible = true, heroP = 0;
  if ('IntersectionObserver' in window && hero) {
    new IntersectionObserver(es => { heroVisible = es[0].isIntersecting; }).observe(hero);
  }

  // Retícula de cruces con ola
  const grid = (function () {
    if (!cvGrid) return null;
    const ctx = cvGrid.getContext('2d');
    let W = 0, H = 0, dpr = 1;
    function resize() {
      const r = cvGrid.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      W = r.width; H = r.height;
      cvGrid.width = Math.max(1, Math.round(W * dpr)); cvGrid.height = Math.max(1, Math.round(H * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();
    let mx = -1, my = -1, ultimo = -1e9, px = 0, py = 0;
    window.addEventListener('mousemove', e => {
      const r = cvGrid.getBoundingClientRect();
      mx = e.clientX - r.left; my = e.clientY - r.top; ultimo = performance.now();
    }, { passive: true });
    function dibujar(t) {
      ctx.clearRect(0, 0, W, H);
      const step = 48, ahora = performance.now();
      let tx, ty;
      if (ahora - ultimo < 3000) { tx = mx; ty = my; }
      else { tx = W * (.5 + .38 * Math.sin(t * .3)); ty = H * (.5 + .32 * Math.cos(t * .23)); }
      px = lerp(px || tx, tx, .06); py = lerp(py || ty, ty, .06);
      ctx.strokeStyle = 'rgba(12,12,14,.2)'; ctx.lineWidth = 1;
      ctx.beginPath();
      const rojos = [];
      for (let x = step / 2; x < W; x += step) {
        for (let y = step / 2; y < H; y += step) {
          const d = Math.hypot(x - px, y - py);
          const w = Math.sin(d * .022 - t * 2.2) * Math.exp(-d / 460);
          const s = 3 + 4.5 * Math.max(0, w);
          if (w > .22) rojos.push([x, y, s, w]);
          else { ctx.moveTo(x - s, y); ctx.lineTo(x + s, y); ctx.moveTo(x, y - s); ctx.lineTo(x, y + s); }
        }
      }
      ctx.stroke();
      ctx.lineWidth = 1.4;
      rojos.forEach(c => {
        ctx.strokeStyle = 'rgba(225,19,27,' + Math.min(1, c[3] * 1.3) + ')';
        ctx.beginPath(); ctx.moveTo(c[0] - c[2], c[1]); ctx.lineTo(c[0] + c[2], c[1]); ctx.moveTo(c[0], c[1] - c[2]); ctx.lineTo(c[0], c[1] + c[2]); ctx.stroke();
      });
    }
    return { dibujar, resize };
  })();

  // mouse normalizado para la casa
  let mxN = 0, myN = 0, mxS = 0, myS = 0;
  window.addEventListener('mousemove', e => { mxN = e.clientX / vw * 2 - 1; myN = e.clientY / vh * 2 - 1; }, { passive: true });

  function dibujarHero(t, ahora) {
    if (!casaHero) return;
    mxS = lerp(mxS, mxN, .05); myS = lerp(myS, myN, .05);
    const tin = t0Casa == null ? -1 : (ahora - t0Casa) / 1000;
    const zoom = 1 + .7 * heroP;
    const proy = casaHero.dibujar(t, {
      theta: .15 * t + mxS * .25, phi: .32 + Math.sin(t * .4) * .03 + myS * .08,
      zoom, scan: true, tin, cx: vw >= 1024 ? .54 : .5
    });
    const pts = { a: [-8, 0, 5], b: [8, 0, 5], c: [4, 0, 2.5], d: [7, 6.4, 3] };
    cotasF.forEach(el => {
      const p = proy(...pts[el.dataset.v]);
      el.style.transform = 'translate(' + p[0].toFixed(1) + 'px,' + p[1].toFixed(1) + 'px)';
      if (tin > 2.4) el.classList.add('on');
    });
  }

  /* ---------- Casa del proceso ---------- */
  const cvProc = $('#casaProc');
  const casaProc = cvProc ? crearCasa(cvProc) : null;
  const prEtapa = $('#prEtapa');
  const pasos = $$('.paso');
  const barra = $$('.pr-barra i');
  let procVisible = false, procP = 0, etapaActual = -1;
  const procEl = $('#proceso');
  if ('IntersectionObserver' in window && procEl) {
    new IntersectionObserver(es => { procVisible = es[0].isIntersecting; }).observe(procEl);
  }
  function dibujarProc(t) {
    if (!casaProc) return;
    casaProc.dibujar(t, {
      theta: .4 + procP * Math.PI * 2, phi: .36, etapa: procP, relleno: clamp((procP - .8) / .2) * .1,
      zoom: 1, cx: vw >= 1024 ? .5 : .5
    });
  }

  /* ---------- Escenas fijadas ---------- */
  const escenas = $$('[data-escena]').map(el => ({ el, id: el.dataset.escena, p: -1 }));
  const expEl = $('#exp');
  const banoEl = $('#bano');
  const banoRotulo = $('#banoRotulo');
  const port = $('#proyectos'), pista = $('#portPista');
  const portN = $('#portN');
  let portFijo = false, portMax = 0;
  const tarjetas = $$('.tj[data-px]');

  function medirPort() {
    if (!port || !pista) return;
    const quiere = !rm && vw >= 900;
    port.classList.toggle('fijo', quiere);
    portFijo = quiere;
    pista.style.transform = '';
    if (quiere) {
      portMax = Math.max(0, pista.scrollWidth - vw);
      port.style.height = (portMax + vh) + 'px';
    } else port.style.height = '';
  }
  function parallaxPort() {
    let mejor = 0, dm = 1e9;
    tarjetas.forEach((c, i) => {
      const r = c.getBoundingClientRect(), cx = r.left + r.width / 2, d = (cx - vw / 2) / vw;
      c.style.setProperty('--px', clamp(d, -1, 1).toFixed(3));
      if (Math.abs(d) < dm) { dm = Math.abs(d); mejor = i; }
    });
    if (portN) portN.textContent = String(mejor + 1).padStart(2, '0');
  }
  if (port) { const pin = $('.pin', port); if (pin) pin.addEventListener('scroll', parallaxPort, { passive: true }); }

  function manejarEscena(s, p) {
    switch (s.id) {
      case 'manifiesto': {
        const n = palabras.length;
        palabras.forEach((w, i) => {
          const on = p * 1.15 * n > i;
          if (w._on !== on) { w._on = on; w.classList.toggle('on', on); }
        });
        break;
      }
      case 'proceso': {
        procP = p;
        const et = Math.min(3, Math.floor(p * 4));
        if (et !== etapaActual) {
          etapaActual = et;
          pasos.forEach((el, i) => el.classList.toggle('act', i === et));
          barra.forEach((el, i) => el.classList.toggle('on', i <= et));
          if (prEtapa) prEtapa.textContent = 'ETAPA 0' + (et + 1) + ' / 04';
        }
        break;
      }
      case 'exp':
        expEl.classList.toggle('fin', p > .8);
        break;
      case 'port':
        if (portFijo) pista.style.transform = 'translate3d(' + (-p * portMax).toFixed(1) + 'px,0,0)';
        parallaxPort();
        break;
      case 'bano': {
        const w = clamp((p - .12) / .7);
        banoEl.style.setProperty('--w', w.toFixed(4));
        if (banoRotulo) banoRotulo.textContent = w > .5 ? 'VISTA INTERIOR' : 'VISTA EN PLANTA';
        break;
      }
    }
  }
  // estado inicial coherente en reduced motion / sin scroll
  if (rm) {
    palabras.forEach(w => w.classList.add('on'));
    pasos.forEach(el => el.classList.add('act'));
  }

  /* ---------- Servicios: ladrillos y planta ---------- */
  const muro = $('#muroLadrillos');
  if (muro) {
    const NS = 'http://www.w3.org/2000/svg';
    let idx = 0;
    for (let r = 0; r < 16; r++) {
      const y = 284 - 14 * (r + 1);
      const xs = [];
      if (r % 2 === 0) for (let c = 0; c < 6; c++) xs.push([30 + c * 40, 40]);
      else { xs.push([30, 20]); for (let c = 0; c < 5; c++) xs.push([50 + c * 40, 40]); xs.push([250, 20]); }
      xs.forEach(b => {
        const el = document.createElementNS(NS, 'rect');
        el.setAttribute('x', b[0]); el.setAttribute('y', y); el.setAttribute('width', b[1]); el.setAttribute('height', 14);
        el.setAttribute('class', 'ladr');
        el.style.setProperty('--dl', (idx * .04).toFixed(2) + 's');
        muro.appendChild(el); idx++;
      });
    }
  }
  const panel1 = $('#panel1');
  const flujos = $$('[data-flujo]');
  const pilares = $$('.pilar');

  /* ---------- Marquesinas: velocidad ligada al scroll ---------- */
  const marqAnims = [];
  if (!rm) {
    $$('.marq-pista').forEach(el => {
      const a = el.getAnimations ? el.getAnimations()[0] : null;
      if (a) marqAnims.push(a);
    });
  }
  let rate = 1;

  /* ---------- Progreso, regla, header ---------- */
  const barraProg = $('#progBarra');
  const regla = $('.regla'), reglaPunto = $('#reglaPunto');
  const cab = $('#cab');
  const pie = $('#pie');
  let reglaH = 0;
  function medirRegla() { reglaH = regla ? regla.offsetHeight : 0; }

  /* ---------- Bucle principal ---------- */
  let sy = window.scrollY, lastY = sy, sv = 0, sucio = true;
  window.addEventListener('scroll', () => { sucio = true; if (rm) frameCorto(); }, { passive: true });
  window.addEventListener('resize', () => {
    vw = window.innerWidth; vh = window.innerHeight; sucio = true;
    if (casaHero) casaHero.resize(); if (casaProc) casaProc.resize(); if (grid) grid.resize();
    medirPort(); medirRegla(); requestAnimationFrame(() => { revelarGeo(); if (rm) dibujarEstatico(); });
  });
  if ('ResizeObserver' in window) {
    const ro = new ResizeObserver(() => {
      if (casaHero) casaHero.resize(); if (casaProc) casaProc.resize(); if (grid) grid.resize();
      if (rm) dibujarEstatico();
    });
    [cvCasa, cvProc, cvGrid].forEach(c => c && ro.observe(c));
  }

  function actualizarScroll() {
    sy = window.scrollY;
    const dy = sy - lastY; lastY = sy;
    sv = lerp(sv, dy, .15);
    const docH = document.documentElement.scrollHeight - vh;
    const prog = docH > 0 ? clamp(sy / docH) : 0;
    if (barraProg) barraProg.style.transform = 'scaleX(' + prog.toFixed(4) + ')';
    if (reglaPunto && reglaH) reglaPunto.style.transform = 'translateY(' + ((reglaH - 6) * prog).toFixed(1) + 'px)';
    if (cab) cab.classList.toggle('compacto', sy > 80);

    // hero
    if (hero) {
      const hh = hero.offsetHeight || vh;
      heroP = clamp(sy / hh);
      if (heroVisual) heroVisual.style.opacity = (1 - .75 * heroP).toFixed(3);
      if (heroTexto && !rm) heroTexto.style.transform = 'translateY(' + (-12 * heroP).toFixed(2) + '%)';
    }
    // escenas
    for (const s of escenas) {
      const r = s.el.getBoundingClientRect();
      const total = r.height - vh;
      const p = rm ? 1 : (total > 1 ? clamp(-r.top / total) : (r.top < 0 ? 1 : 0));
      if (Math.abs(p - s.p) > .0004 || s.p < 0) {
        s.p = p;
        s.el.style.setProperty('--p', p.toFixed(4));
        manejarEscena(s, p);
      }
    }
    // flujos (pilares, planta)
    flujos.forEach(el => {
      const r = el.getBoundingClientRect();
      el.style.setProperty('--f', clamp((vh - r.top) / (vh + r.height)).toFixed(4));
    });
    if (panel1 && !rm) {
      const r = panel1.getBoundingClientRect();
      panel1.style.setProperty('--d', clamp((vh * .92 - r.top) / (r.height * .8)).toFixed(3));
    }
    pilares.forEach(el => {
      const r = el.getBoundingClientRect();
      el.classList.toggle('on', r.top < vh * .6 && r.bottom > vh * .4);
    });
    // WhatsApp sube con el footer
    if (waFlot && pie) waFlot.classList.toggle('sube', pie.getBoundingClientRect().top < vh - 40);
    // respaldo de revelados
    revelarGeo();
  }
  function frameCorto() { requestAnimationFrame(actualizarScroll); }

  function dibujarEstatico() {
    if (casaHero) casaHero.dibujar(0, { theta: .6, phi: .32, zoom: 1, scan: false, tin: 99, cx: vw >= 1024 ? .54 : .5 });
    if (casaProc) casaProc.dibujar(0, { theta: 1.2, phi: .36, etapa: 1, relleno: .1, zoom: 1 });
    if (grid) grid.dibujar(0);
    cotasF.forEach(el => el.classList.add('on'));
  }

  const tInicio = performance.now();
  function bucle(now) {
    const t = (now - tInicio) / 1000;
    if (sucio) { actualizarScroll(); sucio = Math.abs(sv) > .05; }
    if (heroVisible) { if (grid) grid.dibujar(t); dibujarHero(t, now); }
    if (procVisible) dibujarProc(t);
    if (marqAnims.length) {
      const target = 1 + clamp(sv, -24, 24) * .22;
      rate = lerp(rate, Math.abs(target) < .15 ? .15 : target, .08);
      marqAnims.forEach(a => { try { a.playbackRate = rate; } catch (e) { /* sin soporte */ } });
    }
    requestAnimationFrame(bucle);
  }
  medirPort(); medirRegla();
  actualizarScroll();
  if (rm) dibujarEstatico(); else requestAnimationFrame(bucle);
  window.addEventListener('load', () => { medirPort(); medirRegla(); sucio = true; actualizarScroll(); if (rm) dibujarEstatico(); });
  setTimeout(() => { medirPort(); sucio = true; }, 2200);

  /* ---------- Tilt 3D al mouse ---------- */
  function tilt(host, target, amp) {
    if (!finePointer || rm) return;
    host.addEventListener('mousemove', e => {
      const r = host.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      target.style.setProperty('--ry', (x * 2 * amp).toFixed(2) + 'deg');
      target.style.setProperty('--rx', (-y * 2 * amp).toFixed(2) + 'deg');
    });
    host.addEventListener('mouseleave', () => {
      target.style.setProperty('--ry', '0deg'); target.style.setProperty('--rx', '0deg');
    });
  }
  $$('[data-tilt]').forEach(el => tilt(el, el, parseFloat(el.dataset.tilt) || 3));
  const orbe = $('#despOrbe');
  if (orbe) tilt(orbe, $('.desp-tarj-i', orbe), 8);

  /* ---------- FAQ ---------- */
  $$('.faq-item').forEach(item => {
    const q = $('.faq-q', item);
    q.addEventListener('click', () => {
      const abre = !item.classList.contains('abierto');
      item.classList.toggle('abierto', abre);
      q.setAttribute('aria-expanded', abre);
    });
  });

  /* ---------- Formulario → WhatsApp ---------- */
  const form = $('#formContacto');
  if (form) {
    const nombre = $('#fNombre'), err = $('#eNombre'), nota = $('#formNota');
    nombre.addEventListener('input', () => { if (nombre.value.trim()) { err.textContent = ''; nombre.removeAttribute('aria-invalid'); } });
    form.addEventListener('submit', e => {
      e.preventDefault();
      const n = nombre.value.trim();
      if (!n) {
        err.textContent = 'Escribe tu nombre para poder saludarte.';
        nombre.setAttribute('aria-invalid', 'true');
        nombre.focus();
        return;
      }
      const tipo = ($('input[name="tipo"]:checked', form) || {}).value || 'Aún no lo sé';
      const msg = $('#fMensaje').value.trim();
      const texto = 'Hola, soy ' + n + '. Me interesa: ' + tipo + '. ' + (msg ? msg + ' ' : '') + '— Enviado desde la página web de ' + NOMBRE_NEGOCIO + '.';
      if (!WHATSAPP_NUMERO) { nota.textContent = 'El envío por WhatsApp no está disponible por ahora.'; return; }
      nota.textContent = 'Abriendo WhatsApp con tu mensaje…';
      abrirWhatsApp(texto);
    });
  }

  /* ---------- Cursor de mira ---------- */
  const mira = $('#mira');
  if (mira && finePointer && !rm) {
    let tx = 0, ty = 0, cx = 0, cy = 0, mostrado = false;
    window.addEventListener('mousemove', e => {
      tx = e.clientX; ty = e.clientY;
      if (!mostrado) { mostrado = true; cx = tx; cy = ty; mira.classList.add('vis'); }
    }, { passive: true });
    document.addEventListener('mouseover', e => {
      mira.classList.toggle('grande', !!(e.target.closest && e.target.closest('a,button,label,input,textarea,summary')));
    });
    document.addEventListener('mouseleave', () => mira.classList.remove('vis'));
    (function mover() {
      cx = lerp(cx, tx, .18); cy = lerp(cy, ty, .18);
      mira.style.transform = 'translate3d(' + cx.toFixed(1) + 'px,' + cy.toFixed(1) + 'px,0)';
      requestAnimationFrame(mover);
    })();
  }

  /* ---------- Botón magnético ---------- */
  $$('.magnetico').forEach(b => {
    if (!finePointer || rm) return;
    window.addEventListener('mousemove', e => {
      const r = b.getBoundingClientRect();
      const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
      if (Math.hypot(dx, dy) < 170) b.style.transform = 'translate(' + clamp(dx * .22, -14, 14).toFixed(1) + 'px,' + clamp(dy * .22, -14, 14).toFixed(1) + 'px)';
      else b.style.transform = '';
    }, { passive: true });
  });

  /* ---------- Recorridos virtuales: el video solo se descarga al pulsar play; solo uno suena a la vez ---------- */
  const recVids = $$('.rec-video').map(f => ({ f, v: $('video', f), b: $('.rec-play', f) })).filter(o => o.v && o.b);
  recVids.forEach(o => {
    o.b.addEventListener('click', () => {
      o.f.classList.add('on');
      o.v.preload = 'auto';
      const p = o.v.play();
      if (p && p.catch) p.catch(() => { /* el usuario puede usar los controles nativos */ });
      o.v.focus({ preventScroll: true });
    });
    o.v.addEventListener('play', () => {
      o.f.classList.add('on');
      recVids.forEach(x => { if (x !== o && !x.v.paused) x.v.pause(); });
    });
  });

  /* ---------- Subir ---------- */
  const subir = $('#subir');
  if (subir) subir.addEventListener('click', () => window.scrollTo({ top: 0, behavior: rm ? 'auto' : 'smooth' }));
})();
