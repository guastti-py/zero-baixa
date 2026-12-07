/* Abertura cinematográfica da Barbearia, controlada pela rolagem.
   01 logo no escuro · 02 a câmera recua e revela a casa · 03 cadeiras · 04 espelhos e LED · 05 piso
   06 zoom no espelho central · 07 vórtice até a maquete · 08 a maquete vai para a lateral e "Duas casas" aparece.
   O menu de unidades troca a maquete (travelling entre as duas) sem depender da rolagem.
   Sem JS ou com movimento reduzido: capa estática e "Duas casas" logo abaixo. */
(() => {
  const raiz = document.getElementById('inicio');
  if (!raiz) return;
  const reduz = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const anima = !reduz && window.gsap && window.ScrollTrigger;
  const $ = (s) => raiz.querySelector(s);

  /* ---------- menu de unidades (funciona com ou sem animação) ---------- */
  const NOMES = { araruama: 'Araruama', 'cabo-frio': 'Cabo Frio' };
  const abas = [...raiz.querySelectorAll('[data-unidade] [data-u]')];
  const sel = { u: 'araruama', t: 0 };
  let trocarCena = () => {};                       // a animação substitui quando existir
  const marcar = (u) => {
    sel.u = u;
    abas.forEach((b) => { const sim = b.dataset.u === u; b.setAttribute('aria-selected', String(sim)); b.tabIndex = sim ? 0 : -1; });
  };
  const escolher = (u, { avisar = true, animar = true } = {}) => {
    if (!NOMES[u] || u === sel.u) return;
    marcar(u);
    trocarCena(u, animar);
    document.dispatchEvent(new CustomEvent('zb:casa', { detail: u }));        // o painel "Duas casas" acompanha
    if (avisar) document.dispatchEvent(new CustomEvent('zb:escolher', { detail: u })); // e o resto do site também
  };
  abas.forEach((b) => {
    b.addEventListener('click', () => escolher(b.dataset.u));
    b.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      e.preventDefault();
      const prox = abas[(abas.indexOf(b) + 1) % abas.length];   // são só duas: as setas alternam
      escolher(prox.dataset.u); prox.focus({ preventScroll: true });
    });
  });
  // a unidade escolhida em outro lugar do site (ex.: a barra de agendar) também troca a maquete
  document.addEventListener('zb:unidade', (e) => escolher(e.detail, { avisar: false }));
  // começa na unidade do link (?unidade=); sem ela, sempre na casa principal, Araruama
  const inicial = (() => {
    try {
      const q = new URLSearchParams(location.search).get('unidade');
      if (NOMES[q]) return q;
    } catch { /* ok */ }
    return 'araruama';
  })();
  marcar(inicial);
  document.dispatchEvent(new CustomEvent('zb:casa', { detail: inicial }));

  const raizHtml = document.documentElement;
  if (!anima) { raizHtml.classList.remove('abertura-pre'); return; }   // fica a capa estática

  gsap.registerPlugin(ScrollTrigger);
  // celular: mesmas imagens, menos trabalho por quadro (o computador fica como está)
  const celular = matchMedia('(max-width: 899.98px)').matches;
  const W = 2752, H = 1536;
  const L = {
    chairs:  [[0,749,379,522],[596,749,353,523],[1230,749,297,517],[1750,747,425,527],[2390,748,362,524]],
    mirrors: [[286,426,256,611],[767,426,259,611],[1249,426,258,611],[1729,426,260,611],[2213,426,257,611]],
    sign:    [1035,238,685,184]
  };
  const IMG = 'assets/img/abertura/';
  const pos = (el, [x, y, w, h]) => Object.assign(el.style, { left: x / W * 100 + '%', top: y / H * 100 + '%', width: w / W * 100 + '%', height: h / H * 100 + '%' });
  const camera = $('[data-camera]'), sala = $('[data-sala]'), palco = $('.palco');

  // espelhos (sobem de baixo: o vidro corre dentro de uma janela)
  const espelhos = L.mirrors.map((r, i) => {
    const d = document.createElement('div'); d.className = 'espelho'; pos(d, r);
    const im = new Image(); im.src = `${IMG}espelho-${i + 1}.webp`; im.alt = '';
    d.append(im); $('[data-espelhos]').append(d); return im;
  });
  // luz dos LEDs: uma faixa da camada de luz por espelho
  const leds = L.mirrors.map(([x, , w]) => {
    const d = document.createElement('div'); d.className = 'led';
    const x0 = x - 40, w0 = w + 80;
    Object.assign(d.style, { left: x0 / W * 100 + '%', width: w0 / W * 100 + '%', right: 'auto' });
    const im = new Image(); im.src = `${IMG}led-glow.webp`; im.alt = '';
    Object.assign(im.style, { left: -(x0 / w0) * 100 + '%', width: (W / w0) * 100 + '%' });
    d.append(im); $('[data-leds]').append(d); return d;
  });
  // piso: placas que se completam do fundo para a frente
  const piso = $('[data-piso]');
  const COL = 14, LIN = 7;
  piso.style.gridTemplateColumns = `repeat(${COL}, 1fr)`;
  piso.style.gridTemplateRows = Array.from({ length: LIN }, (_, i) => Math.pow(1.35, i) + 'fr').join(' ');
  const placas = [];
  for (let l = 0; l < LIN; l++) for (let c = 0; c < COL; c++) {
    const i = document.createElement('i'); piso.append(i);
    placas.push({ el: i, ordem: l * 1.6 + Math.abs(c - (COL - 1) / 2) * 0.35 });
  }
  // placa e logo
  const placa = $('[data-placa]'); pos(placa, L.sign);
  const logo = $('[data-logo]');
  const lw = 665, lh = lw * 146 / 697, scx = L.sign[0] + L.sign[2] / 2, scy = L.sign[1] + L.sign[3] / 2;
  pos(logo, [scx - lw / 2, scy - lh / 2, lw, lh]); logo.style.height = 'auto';
  // cadeiras
  const cadeiras = L.chairs.map((r, i) => {
    const im = new Image(); im.className = 'camada cadeira'; im.src = `${IMG}cadeira-${i + 1}.webp`; im.alt = '';
    pos(im, r); $('[data-cadeiras]').append(im); return im;
  });

  raiz.classList.remove('estatica');
  raiz.classList.add('anima');

  /* ---------- câmera ---------- */
  const cam = { p: 0, z: 0, tx: 0, ty: 0 };
  let s0 = 1, cx = 0, cy = 0, pw = 0, ph = 0;
  const ZOOM = [756, 381, 1244, 700];               // o quadro do espelho central = 1º quadro do vídeo
  const aplicar = () => {
    if (cam.z > 0) {                                // 06 · aproximação do espelho central
      const z = cam.z, s = Math.exp(Math.log(W / ZOOM[2]) * z);
      const zx = ZOOM[0] / W * pw, zy = ZOOM[1] / H * ph;
      if (celular) {                                // celular: a tela mostra só o meio; o centro segue reto até o espelho central
        const fx = pw / 2 + ((ZOOM[0] + ZOOM[2] / 2) / W * pw - pw / 2) * z;
        const fy = ph / 2 + ((ZOOM[1] + ZOOM[3] / 2) / H * ph - ph / 2) * z;
        camera.style.transform = `translate(${pw / 2 - s * fx}px, ${ph / 2 - s * fy}px) scale(${s})`;
        return;
      }
      camera.style.transform = `translate(${zx * (1 - z) - s * zx}px, ${zy * (1 - z) - s * zy}px) scale(${s})`;
      return;
    }
    const p = cam.p, s = Math.exp(Math.log(s0) * (1 - p));   // 02 · dolly em escala logarítmica
    // a placa anda em linha reta do centro da tela até o lugar dela na parede
    const qx = cam.tx + (cx - cam.tx) * p, qy = cam.ty + (cy - cam.ty) * p;
    camera.style.transform = `translate(${qx - s * cx}px, ${qy - s * cy}px) scale(${s})`;
  };
  const medir = () => {
    pw = palco.offsetWidth; ph = palco.offsetHeight;
    s0 = Math.max(1, Math.min(innerWidth * 0.62, 980) / (lw / W * pw));
    cx = scx / W * pw; cy = scy / H * ph;
    cam.tx = pw / 2; cam.ty = ph / 2;               // o palco está centrado na tela
    aplicar();
  };
  medir();

  gsap.set(sala, { '--luz': 0 });
  gsap.set(logo, { opacity: 0, filter: 'brightness(.25)' });
  gsap.set(espelhos, { yPercent: 102 });
  gsap.set(cadeiras, { x: (i) => (1.08 - L.chairs[i][0] / W) * pw });
  gsap.set($('[data-titulo]'), { y: 24 });

  // 01–05 rodam sozinhas ao abrir o site (1 unidade da linha do tempo ≈ 8 s)
  const tl = gsap.timeline({ paused: true, defaults: { ease: 'none' } });
  raizHtml.classList.add('abertura-intro');
  raizHtml.classList.remove('abertura-pre');
  tl.to(logo, { opacity: 1, duration: .05 }, .02)                                   // 01
    .to(logo, { filter: 'brightness(1)', '--halo': 1, duration: .07, ease: 'power1.out' }, .03)
    .to(cam, { p: 1, duration: .18, ease: 'power2.inOut', onUpdate: aplicar }, .1)   // 02
    .to(sala, { '--luz': 1, duration: .14, ease: 'power1.in' }, .14)
    .to(logo, { '--halo': 0, duration: .06 }, .2)
    .to(placa, { opacity: 1, duration: .04 }, .24)
    .to(logo, { opacity: 0, duration: .04 }, .25)
    .to(cadeiras, { x: 0, duration: .085, ease: 'power3.inOut', stagger: .04 }, .29)  // 03
    .to(espelhos, { yPercent: 0, duration: .055, ease: 'power2.out', stagger: .028 }, .49); // 04
  leds.forEach((d, i) => tl.to(d, { opacity: 1, duration: .03, ease: 'power1.inOut' }, .49 + i * .028 + .05));
  const maxO = Math.max(...placas.map((p) => p.ordem));                              // 05
  placas.forEach((p) => tl.to(p.el, { opacity: 0, duration: .025 }, .66 + p.ordem / maxO * .09));
  tl.to($('[data-final]'), { opacity: 1, duration: .05 }, .78)                       // capa: a imagem exata
    .to($('[data-veu]'), { opacity: 1, duration: .06 }, .82)
    .to($('[data-titulo]'), { opacity: 1, y: 0, duration: .06 }, .85)
    .call(() => raizHtml.classList.remove('abertura-intro'), null, .2);
  tl.timeScale(1 / 8);

  /* ---------- 06/07 · vórtice (sequência de quadros num canvas) ---------- */
  const canvas = $('[data-vortex]'), ctx = canvas.getContext('2d');
  const cenaU = $('[data-cena-u]');
  const minis = [...raiz.querySelectorAll('[data-mini]')];
  const N = 96, quadros = new Array(N), alvo = { f: 0 };
  let pedidos = false, atual = -1;
  const desenhar = (forcar) => {
    const i = Math.round(alvo.f);
    if (i === atual && !forcar) return;
    let k = i; while (k >= 0 && !quadros[k]) k--;   // o quadro carregado mais próximo enquanto os outros chegam
    if (k < 0) return;
    atual = i;
    const im = quadros[k], cw = canvas.width, ch = canvas.height;
    const r = Math.max(cw / im.naturalWidth, ch / im.naturalHeight);
    ctx.drawImage(im, (cw - im.naturalWidth * r) / 2, (ch - im.naturalHeight * r) / 2, im.naturalWidth * r, im.naturalHeight * r);
  };

  /* ---------- troca de unidade: travelling no estúdio de uma maquete à outra ---------- */
  const troca = $('[data-troca-u]'), tctx = troca.getContext('2d');
  const M = 60, tq = new Array(M);
  let trocaPedida = false;
  const carregarTroca = () => {
    if (trocaPedida) return; trocaPedida = true;
    for (let i = 0; i < M; i++) {
      const im = new Image(); im.decoding = 'async';
      im.onload = () => { tq[i] = im; };
      im.src = `${IMG}troca/${String(i).padStart(3, '0')}.webp`;
    }
  };
  const carregar = () => {
    if (pedidos) return; pedidos = true;
    minis.forEach((m) => { m.src = m.dataset.src; if (celular && m.decode) m.decode().catch(() => {}); });   // só 2 imagens: chegam prontas
    carregarTroca();
    for (let i = 0; i < N; i++) {
      const im = new Image(); im.decoding = 'async';
      im.onload = () => { quadros[i] = im; if (Math.abs(i - alvo.f) < 1) desenhar(true); };
      im.src = `${IMG}vortex/${String(i).padStart(3, '0')}.webp`;
    }
  };
  const desenharTroca = (t) => {
    let k = Math.round(t * (M - 1)); while (k >= 0 && !tq[k]) k--;
    if (k < 0) return;
    const im = tq[k], cw = troca.width, ch = troca.height, retrato = cw <= ch;
    const r = retrato ? cw * 1.12 / im.naturalWidth : Math.max(cw / im.naturalWidth, ch / im.naturalHeight);
    const w = im.naturalWidth * r, h = im.naturalHeight * r, x = (cw - w) / 2, y = retrato ? (ch - h) * .42 : (ch - h) / 2;
    tctx.globalCompositeOperation = 'source-over';
    tctx.clearRect(0, 0, cw, ch);
    tctx.drawImage(im, x, y, w, h);
    if (retrato) {                                  // funde as bordas no cinza do estúdio, como as imagens
      const g = tctx.createLinearGradient(0, y, 0, y + h);
      g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(.09, '#000'); g.addColorStop(.91, '#000'); g.addColorStop(1, 'rgba(0,0,0,0)');
      tctx.globalCompositeOperation = 'destination-in'; tctx.fillStyle = g; tctx.fillRect(0, 0, cw, ch);
      tctx.globalCompositeOperation = 'source-over';
    }
  };
  trocarCena = (u, animar) => {
    const destino = u === 'cabo-frio' ? 1 : 0;
    gsap.killTweensOf(sel);
    const mostrarFinal = () => {
      minis.forEach((m) => { m.style.opacity = m.dataset.mini === u ? 1 : 0; });
      setTimeout(() => { if (sel.t === destino) troca.style.opacity = 0; }, 350);
    };
    if (!animar || !pedidos) { sel.t = destino; mostrarFinal(); troca.style.opacity = 0; return; }
    desenharTroca(sel.t);
    troca.style.opacity = 1;
    minis.forEach((m) => { m.style.opacity = 0; });
    gsap.to(sel, { t: destino, duration: 1.6, ease: 'power2.inOut', onUpdate: () => desenharTroca(sel.t), onComplete: mostrarFinal });
  };
  if (inicial !== 'araruama') trocarCena(inicial, false);   // a maquete já começa na casa escolhida

  /* ---------- a caixa da maquete: a imagem inteira (16:9), cobrindo a tela ---------- */
  const tela = $('.abertura__tela');
  const caixa = { l: 0, t: 0, w: 0, h: 0 };
  const retrato = () => tela.clientWidth <= tela.clientHeight;
  const montarCaixa = () => {
    const vw = tela.clientWidth, vh = tela.clientHeight;
    if (!vw || !vh) return;                          // abertura escondida (modo Family): mantém a última caixa
    if (retrato()) {                                  // no celular em pé a maquete já cabe inteira (CSS)
      Object.assign(caixa, { l: 0, t: 0, w: vw, h: vh });
    } else {
      const w = Math.max(vw, vh * 1920 / 1072), h = w * 1072 / 1920;
      Object.assign(caixa, { l: (vw - w) / 2, t: (vh - h) / 2, w, h });
    }
    Object.assign(cenaU.style, { left: caixa.l + 'px', top: caixa.t + 'px', width: caixa.w + 'px', height: caixa.h + 'px', right: 'auto', bottom: 'auto' });
  };

  const dimensionar = () => {
    montarCaixa();
    const d = Math.min(devicePixelRatio || 1, 1.5);
    if (celular) {                                    // o vídeo tem 1280 px: desenha 1:1 e a tela só amplia
      canvas.width = 1280; canvas.height = Math.round(1280 * palco.offsetHeight / palco.offsetWidth);
    } else { canvas.width = Math.round(palco.offsetWidth * d); canvas.height = Math.round(palco.offsetHeight * d); }
    troca.width = Math.round(caixa.w * d); troca.height = Math.round(caixa.h * d);
    atual = -1; desenhar(); if (sel.t > 0 && sel.t < 1) desenharTroca(sel.t);
  };
  dimensionar();

  /* ---------- 08 · a maquete vai para a lateral, inteira, e os textos aparecem ao lado ---------- */
  const casas = $('[data-lateral]');
  const largo = () => innerWidth >= 900;
  const destinoU = () => {
    const vw = tela.clientWidth, vh = tela.clientHeight;
    if (!largo() && retrato()) {                    // celular em pé: o quadro de ponta a ponta no alto, o painel logo abaixo
      const mo = $('.moldura'), mw = mo.offsetWidth, mh = mo.offsetHeight;
      const cy = mo.offsetTop - .42 * mh + mh / 2;    // centro da maquete (top 42% + translateY(-42%))
      const m = parseFloat(getComputedStyle(casas).paddingLeft) || 18;
      const y0 = (document.querySelector('[data-topo]')?.offsetHeight || 68) + 10;
      // de uma margem à outra; em tela baixa (iPhone SE) o quadro não passa de 20% da altura
      const s = Math.min((vw - 2 * m) / mw, vh < 640 ? vh * .2 / mh : Infinity);
      return { scale: s, x: 0, y: y0 + mh * s / 2 - (vh / 2 + (cy - vh / 2) * s), topo: y0, altura: mh * s, margem: m };
    }
    const topoH = document.querySelector('[data-topo]')?.offsetHeight || 68;
    const area = largo()
      ? { x0: vw * .025, x1: casas.offsetLeft - vw * .01, y0: topoH, y1: vh - vh * .03 }
      : { x0: vw * .03, x1: vw * .97, y0: topoH, y1: vh * .44 };
    const s = Math.min((area.x1 - area.x0) / caixa.w, (area.y1 - area.y0) / caixa.h) * (largo() ? .84 : .94);   // um pouco menor, com folga para a moldura
    return { scale: s, x: (area.x0 + area.x1) / 2 - (caixa.l + caixa.w / 2), y: (area.y0 + area.y1) / 2 - (caixa.t + caixa.h / 2) };
  };
  gsap.set(cenaU, { transformOrigin: '50% 50%' });

  // o poste de barbeiro tem a altura do quadro da maquete e fica na altura dele; o painel de textos para antes do poste
  // só grava medidas válidas: se a abertura estiver escondida ou sem tamanho na hora da medida,
  // um valor NaN quebraria o poste e o painel (fica a última medida boa)
  const gravar = (nome, v) => { if (Number.isFinite(v) && v > 0) raiz.style.setProperty(nome, `${v}px`); };
  const posicionarPoste = () => {
    if (!tela.clientWidth || !tela.clientHeight) return;
    if (!largo()) {
      if (!retrato()) { casas.style.top = ''; return; }
      montarCaixa();                                  // celular em pé: o painel logo abaixo do quadro e o poste à direita do título
      const d = destinoU();
      if (!Number.isFinite(d.topo + d.altura) || d.altura <= 0) return;
      casas.style.top = `${d.topo + d.altura + 8}px`;
      const tit = $('#unidades-titulo'), abas = $('[data-unidade]');
      const y1 = casas.offsetTop + tit.offsetTop, y2 = casas.offsetTop + abas.offsetTop + abas.offsetHeight;
      const h = y2 - y1;                              // da linha do título até o fim das abas
      gravar('--poste-h', h); gravar('--poste-cy', (y1 + y2) / 2); gravar('--poste-w', h * 238 / 620); gravar('--poste-dir', d.margem);
      return;
    }
    casas.style.top = '';
    montarCaixa();
    for (let i = 0; i < 2; i++) {                   // o tamanho do quadro depende de onde o painel começa, e vice-versa
      const d = destinoU(), h = caixa.h * d.scale;
      gravar('--poste-h', h); gravar('--poste-cy', caixa.t + caixa.h / 2 + d.y); gravar('--poste-w', h * 238 / 620);
    }
  };
  posicionarPoste();
  ScrollTrigger.addEventListener('refreshInit', posicionarPoste);
  ScrollTrigger.addEventListener('refresh', posicionarPoste);   // de novo depois do recálculo, com tudo no lugar

  // da capa em diante, quem manda é a rolagem
  const rolo = gsap.timeline({ defaults: { ease: 'none' } });
  rolo.addLabel('zoom', .08)
    // o título fica na tela nos primeiros toques da rolagem e só sai junto com o zoom no espelho,
    // quando a imagem já está se mexendo (antes ele apagava com a casa parada e parecia sumir sozinho)
    .fromTo([$('[data-titulo]'), $('[data-veu]')], { opacity: 1 }, { opacity: 0, duration: .12, ease: 'power1.in', immediateRender: false }, 'zoom+=.07')
    .fromTo(cam, { z: 0 }, { z: 1, duration: .3, ease: 'power2.in', onUpdate: aplicar, immediateRender: false }, 'zoom+=.02')
    .fromTo(canvas, { opacity: 0 }, { opacity: 1, duration: .015, immediateRender: false }, 'zoom+=.315')
    .fromTo(alvo, { f: 0 }, { f: N - 1, duration: .55, ease: 'none', onUpdate: () => desenhar(), immediateRender: false }, 'zoom+=.33')
    .fromTo(cenaU, { opacity: 0 }, { opacity: 1, duration: .05, immediateRender: false }, 'zoom+=.86')
    .to({}, { duration: .06 })
    .addLabel('casas')
    .fromTo(palco, { autoAlpha: 1 }, { autoAlpha: 0, duration: .01, immediateRender: false }, 'casas')
    .fromTo($('[data-fundo-casas]'), { autoAlpha: 0 }, { autoAlpha: 1, duration: .01, immediateRender: false }, 'casas')
    .fromTo(cenaU, { scale: 1, x: 0, y: 0 }, {
      scale: () => destinoU().scale, x: () => destinoU().x, y: () => destinoU().y,
      duration: .2, ease: 'power2.inOut', immediateRender: false
    }, 'casas')
    .fromTo(cenaU, { '--fade-x': '13%', '--fade-y': '12%', '--fade-mini': '9%', '--fundo': 1, '--moldura': 0 },
      { '--fade-x': '0%', '--fade-y': '0%', '--fade-mini': celular ? '9%' : '0%', '--fundo': 0, '--moldura': 1, duration: .2, ease: 'power2.inOut', immediateRender: false }, 'casas')

    .fromTo(casas, { autoAlpha: 0, x: () => (largo() ? 48 : 0), y: () => (largo() ? 0 : 40) },
      { autoAlpha: 1, x: 0, y: 0, duration: .14, ease: 'power2.out', immediateRender: false }, 'casas+=.08')
    .to({}, { duration: .08 });

  // celular: a máscara da maquete muda uma vez só, já por baixo da moldura (redesenhar a máscara a cada quadro travava)
  if (celular) rolo.fromTo(cenaU, { '--fade-mini': '9%' }, { '--fade-mini': '0%', duration: .001, immediateRender: false }, 'casas+=.2');

  // de volta ao topo com a casa já montada: o título e o véu sempre reaparecem
  // (se a pessoa rolava enquanto a casa se montava, eles podiam ficar apagados no topo)
  const tituloVeu = [$('[data-titulo]'), $('[data-veu]')];
  const reacender = () => {
    if (tl.progress() === 1 && rolo.progress() <= (rolo.labels.zoom + .07) / rolo.duration()) gsap.set(tituloVeu, { opacity: 1 });
  };
  rolo.eventCallback('onUpdate', reacender);

  const role = $('[data-role]');
  const st = ScrollTrigger.create({
    trigger: raiz, start: 'top top', end: '+=300%', pin: true, scrub: .6, animation: rolo,
    invalidateOnRefresh: true,
    onRefresh: () => { medir(); dimensionar(); },
    onUpdate: (self) => {
      role.classList.toggle('on', tl.progress() === 1 && self.progress < .01);
      // rolou antes de a casa terminar de se montar: acelera o fim da montagem
      if (self.progress > .002 && tl.progress() < 1) tl.timeScale(1);
      if (self.progress > .02) carregar();
    }
  });

  // começa sozinha quando as camadas da casa estiverem prontas (ou depois de 2,5 s, no máximo)
  const camadas = [...raiz.querySelectorAll('.sala img, [data-final], [data-logo] img, .espelho img, .cadeira')];
  const pronto = (im) => (im.complete ? Promise.resolve() : new Promise((r) => { im.addEventListener('load', r, { once: true }); im.addEventListener('error', r, { once: true }); }));
  // a logo acende já no preto; a câmera só recua quando a casa estiver carregada
  let prontas = false;
  tl.addPause(.1, () => { if (prontas) tl.play(); });
  if (scrollY > st.start + 5) { tl.progress(1); raizHtml.classList.remove('abertura-intro'); }  // chegou já rolado
  else tl.play();
  Promise.race([Promise.all(camadas.map(pronto)), new Promise((r) => setTimeout(r, 2500))]).then(() => {
    prontas = true;
    if (tl.progress() < 1 && scrollY > st.start + 5) { tl.progress(1); raizHtml.classList.remove('abertura-intro'); return; }
    if (tl.paused() && tl.time() >= .1 && tl.progress() < 1) tl.play();
  });
  tl.eventCallback('onComplete', () => {
    // a capa final já é a imagem exata da casa montada: no celular, as camadas de baixo saem da conta
    if (celular) { sala.style.visibility = 'hidden'; logo.style.visibility = 'hidden'; }
    raizHtml.classList.remove('abertura-intro');
    role.classList.toggle('on', st.progress < .01);
    carregar();                                        // o vórtice já fica pronto para a rolagem
    // se a pessoa rolou antes de a montagem acabar, o fim da montagem reacende o título por cima da maquete:
    // redesenha a rolagem no ponto atual para o título voltar a sumir
    const p = rolo.progress();
    if (p > 0) rolo.progress(0, true).progress(p, true);
    reacender();
  });

  // "Unidades" / "Agendar" levam direto ao fim da abertura, onde estão as duas casas
  const fimCasas = () => st.start + (st.end - st.start) * (rolo.labels.casas + .24) / rolo.duration();
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href="#unidades"], a[href="#inicio"]');
    if (!a || raiz.hidden) return;
    e.preventDefault();
    carregar();
    if (tl.progress() < 1) tl.progress(1);
    scrollTo({ top: a.getAttribute('href') === '#inicio' ? 0 : fimCasas(), behavior: 'smooth' });
  }, true);
  if (location.hash === '#unidades') requestAnimationFrame(() => { carregar(); tl.progress(1); scrollTo(0, fimCasas()); });

  // o modo Family esconde a abertura: recalcula as posições quando ela volta
  new MutationObserver(() => ScrollTrigger.refresh()).observe(raiz, { attributes: true, attributeFilter: ['hidden'] });
  addEventListener('load', () => ScrollTrigger.refresh());
})();
