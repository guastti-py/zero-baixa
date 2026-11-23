/* Zero Baixa — interações. Sem dependências. */
(() => {
  'use strict';

  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const reduz = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- dados das unidades (horários do AppBarber, nov/2026) ---------- */
  // turnos por dia da semana (0 = domingo), em minutos desde 00:00
  const h = (a, b) => [a, b];
  const m = (hh, mm = 0) => hh * 60 + mm;
  const UNIDADES = {
    'cabo-frio': {
      nome: 'Cabo Frio',
      agendar: 'https://sites.appbarber.com.br/zerobaixacabofr-vfg3',
      turnos: [[], [h(m(9), m(19))], [h(m(9), m(19))], [h(m(9), m(19))], [h(m(9), m(19))], [h(m(9), m(19))], [h(m(9), m(19))]],
    },
    araruama: {
      nome: 'Araruama',
      agendar: 'https://sites.appbarber.com.br/httpsappbarbercombrdownlo',
      turnos: [
        [],
        [h(m(9), m(12, 30)), h(m(13), m(19))],
        [h(m(9), m(12, 30)), h(m(13), m(19))],
        [h(m(9), m(12, 30)), h(m(13), m(20))],
        [h(m(9), m(12, 30)), h(m(13), m(20))],
        [h(m(9), m(12, 30)), h(m(13), m(20))],
        [h(m(8), m(12, 30)), h(m(13), m(18))],
      ],
    },
  };
  const DIAS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];

  /* ---------- hora local de São Paulo, independente do aparelho ---------- */
  function agoraSP() {
    try {
      const p = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Sao_Paulo', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date());
      const get = (t) => p.find((x) => x.type === t).value;
      const dia = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(get('weekday'));
      return { dia, min: +get('hour') * 60 + +get('minute') };
    } catch {
      const d = new Date();
      return { dia: d.getDay(), min: d.getHours() * 60 + d.getMinutes() };
    }
  }
  const fmt = (min) => {
    const hh = Math.floor(min / 60), mm = min % 60;
    return mm ? `${hh}h${String(mm).padStart(2, '0')}` : `${hh}h`;
  };

  function statusDe(chave) {
    const u = UNIDADES[chave];
    const { dia, min } = agoraSP();
    const hoje = u.turnos[dia];
    const turno = hoje.find(([a, b]) => min >= a && min < b);
    if (turno) {
      const fim = turno[1];
      const seguinte = hoje.find(([a]) => a >= fim);
      const texto = seguinte && seguinte[0] - fim <= 60 ? `Aberto agora · pausa às ${fmt(fim)}` : `Aberto agora · até ${fmt(fim)}`;
      return { estado: 'aberto', texto };
    }
    const maisTarde = hoje.find(([a]) => a > min);
    if (maisTarde) return { estado: 'fechado', texto: `Fechado · abre às ${fmt(maisTarde[0])}` };
    for (let i = 1; i <= 7; i++) {
      const d = (dia + i) % 7;
      if (u.turnos[d].length) {
        const quando = i === 1 ? 'amanhã' : DIAS[d];
        return { estado: 'fechado', texto: `Fechado · abre ${quando} às ${fmt(u.turnos[d][0][0])}` };
      }
    }
    return { estado: 'fechado', texto: 'Fechado' };
  }

  function pintarStatus() {
    $$('[data-status]').forEach((el) => {
      const s = statusDe(el.dataset.status);
      el.dataset.estado = s.estado;
      el.textContent = s.texto;
    });
    const { dia } = agoraSP();
    $$('.horas tr').forEach((tr) => tr.classList.toggle('hoje', +tr.dataset.dia === dia));
  }
  pintarStatus();
  setInterval(pintarStatus, 60_000);

  /* ---------- unidade escolhida: URL > memória ---------- */
  const CHAVE = 'zb-unidade';
  let unidade = null;
  try {
    const q = new URLSearchParams(location.search).get('unidade');
    unidade = UNIDADES[q] ? q : localStorage.getItem(CHAVE);
    if (!UNIDADES[unidade]) unidade = null;
  } catch { /* sem storage */ }

  function aplicarUnidade(chave, { salvar = true } = {}) {
    if (!UNIDADES[chave]) return;
    unidade = chave;
    const u = UNIDADES[chave];
    if (salvar) {
      try { localStorage.setItem(CHAVE, chave); } catch { /* ok */ }
      try {
        const url = new URL(location.href);
        url.searchParams.set('unidade', chave);
        history.replaceState(null, '', url);
      } catch { /* ok */ }
    }
    const troca = $('[data-troca]');
    if (troca) {
      troca.dataset.sel = chave;
      $$('[data-escolher]', troca).forEach((b) => b.setAttribute('aria-checked', String(b.dataset.escolher === chave)));
    }
    $$('[data-casa]').forEach((c) => c.classList.toggle('is-sua', c.dataset.casa === chave));
    $$('[data-unidade-link]').forEach((a) => a.classList.toggle('is-sua', a.dataset.unidadeLink === chave));
    $$('.pessoa').forEach((p) => p.classList.toggle('is-fora', p.dataset.unidade !== chave));
    // todo "Agendar" genérico passa a ir direto para a unidade
    $$('[data-agendar]').forEach((a) => {
      a.href = u.agendar;
      a.target = '_blank';
      a.rel = 'noopener';
      const t = $('[data-agendar-texto]', a);
      if (t) t.textContent = `Agendar em ${u.nome}`;
      else if (a.classList.contains('selo')) a.textContent = a.closest('.topo') ? 'Agendar' : `Agendar em ${u.nome}`;
    });
  }

  $$('[data-escolher]').forEach((b) => b.addEventListener('click', () => aplicarUnidade(b.dataset.escolher)));
  // setas do teclado no radiogroup
  const troca = $('[data-troca]');
  if (troca) {
    troca.addEventListener('keydown', (e) => {
      if (!['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
      const bs = $$('[data-escolher]', troca);
      const i = bs.indexOf(document.activeElement);
      const n = bs[(i + (e.key === 'ArrowRight' ? 1 : bs.length - 1)) % bs.length];
      n.focus();
      aplicarUnidade(n.dataset.escolher);
      e.preventDefault();
    });
  }
  // agendar numa placa também registra a preferência
  $$('[data-unidade-link]').forEach((a) => a.addEventListener('click', () => aplicarUnidade(a.dataset.unidadeLink)));
  if (unidade) aplicarUnidade(unidade, { salvar: false });

  /* ---------- letra-caixa e persiana ---------- */
  // atrasos não uniformes: cada caixa entra um pouco mais perto da anterior
  const ATRASO = [0, 70, 130, 180, 220, 255];
  $$('.caixa').forEach((c) => $$('.caixa__p', c).forEach((p, i) => p.style.setProperty('--d', `${ATRASO[Math.min(i, ATRASO.length - 1)]}ms`)));
  $$('.revela').forEach((el) => {
    const p = document.createElement('span');
    p.className = 'persiana';
    p.setAttribute('aria-hidden', 'true');
    p.innerHTML = '<i></i>'.repeat(6);
    $$('i', p).forEach((i, n) => i.style.setProperty('--i', n));
    el.prepend(p);
  });

  if ('IntersectionObserver' in window && !reduz) {
    const io = new IntersectionObserver((ents) => {
      ents.forEach((e) => {
        if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -12% 0px', threshold: 0.12 });
    const pendentes = new Set($$('.caixa, .revela'));
    pendentes.forEach((el) => io.observe(el));
    // rolagem rápida ou salto por âncora pode pular o observer: tudo que já passou da tela é revelado
    let agendado = false;
    const varrer = () => {
      agendado = false;
      pendentes.forEach((el) => {
        if (el.classList.contains('is-in')) { pendentes.delete(el); return; }
        if (el.getBoundingClientRect().top < innerHeight) { el.classList.add('is-in'); io.unobserve(el); pendentes.delete(el); }
      });
      if (!pendentes.size) removeEventListener('scroll', aoRolar);
    };
    const aoRolar = () => { if (!agendado) { agendado = true; requestAnimationFrame(varrer); } };
    addEventListener('scroll', aoRolar, { passive: true });
    addEventListener('hashchange', aoRolar);
  } else {
    $$('.caixa, .revela').forEach((el) => el.classList.add('is-in'));
  }
  // o título do hero é instalado logo na chegada
  requestAnimationFrame(() => $('.caixa--hero')?.classList.add('is-in'));

  /* ---------- topo sólido, barra mobile e seção ativa ---------- */
  const topo = $('[data-topo]');
  const barra = $('[data-barra]');
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([e]) => {
      topo.classList.toggle('is-solido', !e.isIntersecting);
    }, { rootMargin: '-72px 0px 0px 0px', threshold: 0 }).observe($('.hero__texto'));
    new IntersectionObserver(([e]) => barra.classList.toggle('is-visivel', !e.isIntersecting), { threshold: 0 }).observe($('.hero__agenda'));

    const links = $$('.topo__nav a');
    const alvo = new Map(links.map((a) => [a.getAttribute('href').slice(1), a]));
    const secIO = new IntersectionObserver((ents) => {
      ents.forEach((e) => {
        if (!e.isIntersecting) return;
        links.forEach((a) => a.removeAttribute('aria-current'));
        alvo.get(e.target.id)?.setAttribute('aria-current', 'true');
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    $$('main > section').forEach((s) => secIO.observe(s));
  }

  /* ---------- barbearia · bem-estar · resenha · café ---------- */
  const quatro = $$('[data-quatro]');
  const fotos = $$('[data-quatro-foto]');
  if (quatro.length && 'IntersectionObserver' in window) {
    const io4 = new IntersectionObserver((ents) => {
      ents.forEach((e) => {
        if (!e.isIntersecting) return;
        const n = e.target.dataset.quatro;
        quatro.forEach((li) => li.classList.toggle('ativo', li === e.target));
        fotos.forEach((f) => f.classList.toggle('ativo', f.dataset.quatroFoto === n));
      });
    }, { rootMargin: '-40% 0px -40% 0px' });
    quatro.forEach((li) => io4.observe(li));
    quatro[0].classList.add('ativo');
  }

  /* ---------- menu mobile ---------- */
  const menu = $('[data-menu]');
  $('[data-menu-abrir]')?.addEventListener('click', () => menu.showModal());
  $('[data-menu-fechar]')?.addEventListener('click', () => menu.close());
  $$('a', menu).forEach((a) => a.addEventListener('click', () => menu.close()));
  menu?.addEventListener('click', (e) => { if (e.target === menu) menu.close(); });

  /* ---------- lightbox da galeria ---------- */
  const lb = $('[data-lb-dialog]');
  const itens = $$('[data-lb]');
  const lbCap = $('[data-lb-cap]');
  const lbImg = document.createElement('img');
  lbImg.decoding = 'async';
  lbCap?.before(lbImg);
  let atual = 0;
  let origem = null;
  function mostrar(i) {
    atual = (i + itens.length) % itens.length;
    const img = $('img', itens[atual]);
    const set = img.getAttribute('srcset');
    const novo = set ? set.split(',').pop().trim().split(' ')[0] : img.src;
    if (lbImg.src && !reduz) {
      lbImg.classList.add('trocando');
      const pronto = new Image();
      pronto.src = novo;
      (pronto.decode ? pronto.decode() : Promise.resolve()).catch(() => {}).then(() => {
        lbImg.src = novo;
        requestAnimationFrame(() => lbImg.classList.remove('trocando'));
      });
    } else {
      lbImg.src = novo;
    }
    lbImg.alt = img.alt;
    lbCap.textContent = `${img.alt} · ${atual + 1} de ${itens.length}`;
  }
  itens.forEach((b, i) => {
    b.setAttribute('aria-label', `Ampliar foto: ${$('img', b).alt}`);
    b.addEventListener('click', () => { origem = b; mostrar(i); lb.showModal(); });
  });
  $('[data-lb-ant]')?.addEventListener('click', () => mostrar(atual - 1));
  $('[data-lb-prox]')?.addEventListener('click', () => mostrar(atual + 1));
  $('[data-lb-fechar]')?.addEventListener('click', () => lb.close());
  lb?.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') mostrar(atual - 1);
    if (e.key === 'ArrowRight') mostrar(atual + 1);
  });
  lb?.addEventListener('click', (e) => { if (e.target === lb) lb.close(); });
  lb?.addEventListener('close', () => origem?.focus());
  // gesto de arrastar no celular
  let x0 = null;
  lb?.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') x0 = e.clientX; });
  lb?.addEventListener('pointerup', (e) => {
    if (x0 === null) return;
    const dx = e.clientX - x0; x0 = null;
    if (Math.abs(dx) > 50) mostrar(atual + (dx < 0 ? 1 : -1));
  });

  /* ---------- vídeo do projeto Kids: toca mudo só na tela, com pausa e som ---------- */
  const video = $('[data-video]');
  if (video) {
    const bPlay = $('[data-video-play]');
    const bSom = $('[data-video-som]');
    let pausadoPeloUsuario = reduz; // com movimento reduzido, só toca quando pedirem
    const icone = (b, id) => $('use', b).setAttribute('href', id);
    const sync = () => {
      const tocando = !video.paused;
      bPlay.setAttribute('aria-label', tocando ? 'Pausar vídeo' : 'Reproduzir vídeo');
      icone(bPlay, tocando ? '#i-pause' : '#i-play');
      bSom.setAttribute('aria-label', video.muted ? 'Ligar o som' : 'Desligar o som');
      icone(bSom, video.muted ? '#i-mudo' : '#i-som');
    };
    const tocar = () => { video.preload = 'auto'; video.play().catch(() => {}); };
    video.addEventListener('play', sync);
    video.addEventListener('pause', sync);
    video.addEventListener('volumechange', sync);
    bPlay.addEventListener('click', () => {
      if (video.paused) { pausadoPeloUsuario = false; tocar(); }
      else { pausadoPeloUsuario = true; video.pause(); }
    });
    bSom.addEventListener('click', () => {
      video.muted = !video.muted;
      if (!video.muted && video.paused) { pausadoPeloUsuario = false; tocar(); }
    });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(([e]) => {
        if (e.isIntersecting) { if (!pausadoPeloUsuario) tocar(); }
        else if (!video.paused) video.pause();
      }, { threshold: 0.35 }).observe(video);
    }
    sync();
  }

  /* ---------- mapas só quando pedidos ---------- */
  $$('[data-mapa]').forEach((box) => {
    $('button', box).addEventListener('click', () => {
      const f = document.createElement('iframe');
      f.src = box.dataset.mapa;
      f.title = box.dataset.titulo;
      f.loading = 'lazy';
      f.referrerPolicy = 'no-referrer-when-downgrade';
      box.replaceChildren(f);
    }, { once: true });
  });
})();
