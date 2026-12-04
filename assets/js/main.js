/* Zero Baixa — interações. Sem dependências. */
(() => {
  'use strict';

  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const reduz = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // toda visita começa do topo, com a intro (o navegador não devolve a rolagem antiga ao recarregar)
  if (!location.hash) {
    try { history.scrollRestoration = 'manual'; } catch { /* ok */ }
    scrollTo(0, 0);
    addEventListener('load', () => scrollTo(0, 0), { once: true });
  }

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
  // a Family não entra na escolha de unidade; só o horário dela para o aviso de aberto/fechado
  const OUTRAS = {
    family: { turnos: [[], [h(m(8), m(19))], [h(m(8), m(19))], [h(m(8), m(19))], [h(m(8), m(19))], [h(m(8), m(19))], [h(m(8), m(17))]] },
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
    const u = UNIDADES[chave] || OUTRAS[chave];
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

  /* ---------- unidade escolhida: só pelo link (?unidade=); cada visita começa na casa principal ---------- */
  const CHAVE = 'zb-unidade';
  let unidade = null;
  try {
    const q = new URLSearchParams(location.search).get('unidade');
    unidade = UNIDADES[q] ? q : null;
    if (!UNIDADES[unidade]) unidade = null;
  } catch { /* sem storage */ }

  function aplicarUnidade(chave, { salvar = true } = {}) {
    if (!UNIDADES[chave]) return;
    unidade = chave;
    const u = UNIDADES[chave];
    if (salvar) {
      try { localStorage.setItem(CHAVE, chave); } catch { /* ok */ }
    }
    const troca = $('[data-troca]');
    if (troca) {
      troca.dataset.sel = chave;
      $$('[data-escolher]', troca).forEach((b) => b.setAttribute('aria-checked', String(b.dataset.escolher === chave)));
    }
    $$('[data-casa]').forEach((c) => c.classList.toggle('is-sua', c.dataset.casa === chave));
    $$('[data-unidade-link]').forEach((a) => a.classList.toggle('is-sua', a.dataset.unidadeLink === chave));
    abrirEquipe(chave); // a equipe abre na aba da casa escolhida
    abrirCasa(chave); // e "Duas casas" também
    document.dispatchEvent(new CustomEvent('zb:unidade', { detail: chave })); // e a maquete da abertura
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
  // agendar numa casa também registra a preferência
  $$('[data-unidade-link]').forEach((a) => a.addEventListener('click', () => aplicarUnidade(a.dataset.unidadeLink)));
  if (unidade) aplicarUnidade(unidade, { salvar: false });
  // o menu de unidades da abertura (abertura.js) conversa com o resto do site por eventos
  document.addEventListener('zb:escolher', (e) => aplicarUnidade(e.detail));
  document.addEventListener('zb:casa', (e) => abrirCasa(e.detail));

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
  requestAnimationFrame(() => $$('.caixa--hero').forEach((c) => c.classList.add('is-in')));

  /* ---------- topo sólido, barra mobile e seção ativa ---------- */
  const topo = $('[data-topo]');
  const barra = $('[data-barra]');
  if ('IntersectionObserver' in window) {
    // a capa visível: a abertura (Barbearia) ou a capa da Family — a outra fica escondida
    const capas = $$('[data-capa]');
    const naTela = (aoMudar, opcoes) => {
      const vistas = new Set();
      const io = new IntersectionObserver((ents) => {
        ents.forEach((e) => (e.isIntersecting ? vistas.add(e.target) : vistas.delete(e.target)));
        aoMudar(vistas.size > 0);
      }, opcoes);
      capas.forEach((c) => io.observe(c));
    };
    naTela((v) => topo.classList.toggle('is-solido', !v), { rootMargin: '-72px 0px 0px 0px', threshold: 0 });
    naTela((v) => barra.classList.toggle('is-visivel', !v), { threshold: 0 }); // barra de agendar aparece depois da capa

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

  /* ---------- barbearia · bem-estar · resenha · café (sanfona no desktop) ---------- */
  const quatro = $$('[data-quatro]');
  const abrirQuatro = (item) => quatro.forEach((li) => {
    const on = li === item;
    li.classList.toggle('aberto', on);
    $('.quatro__abre', li)?.setAttribute('aria-expanded', String(on));
  });
  const temHover = matchMedia('(hover: hover) and (min-width: 900px)');
  quatro.forEach((li) => {
    $('.quatro__abre', li)?.addEventListener('click', () => abrirQuatro(li));
    li.addEventListener('mouseenter', () => { if (temHover.matches) abrirQuatro(li); });
  });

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

  /* ---------- esteira da galeria: duplica cada fileira para o laço não ter fim ---------- */
  const esteira = $('[data-esteira]');
  if (esteira) {
    $$('[data-esteira-linha]', esteira).forEach((ul) => {
      const originais = [...ul.children];
      // metade da fileira precisa cobrir a tela mais larga: em telas grandes as fotos se repetem mais vezes
      const largura = ul.scrollWidth || 1;
      const k = Math.max(1, Math.ceil(Math.max(screen.width, innerWidth) / largura));
      for (let n = 1; n < 2 * k; n++) {
        originais.forEach((li) => {
          const copia = li.cloneNode(true);
          copia.setAttribute('aria-hidden', 'true');
          const b = $('button', copia);
          b.removeAttribute('data-lb');
          b.tabIndex = -1;
          b.addEventListener('click', () => $('button', li).click()); // abre a mesma foto no lightbox
          ul.append(copia);
        });
      }
      ul.style.animationDuration = `${25 * k}s`; // mesma velocidade, com mais fotos
    });
    // fora da tela, a esteira para (não gasta bateria à toa)
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(([e]) => esteira.classList.toggle('parada', !e.isIntersecting)).observe(esteira);
    }
  }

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

  /* ---------- equipe: uma aba por casa ---------- */
  function abrirEquipe(k, focar = false) {
    const caixa = $('[data-equipe]');
    if (!caixa) return;
    $$('[data-equipe-aba]', caixa).forEach((b) => {
      const sel = b.dataset.equipeAba === k;
      b.setAttribute('aria-selected', String(sel));
      b.tabIndex = sel ? 0 : -1;
      if (sel && focar) b.focus();
    });
    $$('[data-equipe-painel]', caixa).forEach((p) => {
      const era = p.hidden;
      p.hidden = p.dataset.equipePainel !== k;
      if (era && !p.hidden) { const t = $('[data-time]', p); if (t) t.scrollLeft = 0; } // a faixa recomeça do primeiro
    });
  }
  const abasEquipe = $$('[data-equipe-aba]');
  abasEquipe.forEach((b) => {
    b.addEventListener('click', () => abrirEquipe(b.dataset.equipeAba));
    b.addEventListener('keydown', (e) => {
      if (!['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
      e.preventDefault();
      const i = abasEquipe.indexOf(b);
      abrirEquipe(abasEquipe[(i + (e.key === 'ArrowRight' ? 1 : abasEquipe.length - 1)) % abasEquipe.length].dataset.equipeAba, true);
    });
  });

  /* ---------- duas casas: uma aba por casa, igual à equipe ---------- */
  function abrirCasa(k, focar = false) {
    const caixa = $('[data-casas]');
    if (!caixa) return;
    $$('[data-casas-aba]', caixa).forEach((b) => {
      const sel = b.dataset.casasAba === k;
      b.setAttribute('aria-selected', String(sel));
      b.tabIndex = sel ? 0 : -1;
      if (sel && focar) b.focus();
    });
    $$('[data-casas-painel]', caixa).forEach((p) => { p.hidden = p.dataset.casasPainel !== k; });
  }
  const abasCasas = $$('[data-casas-aba]');
  abasCasas.forEach((b) => {
    b.addEventListener('click', () => abrirCasa(b.dataset.casasAba));
    b.addEventListener('keydown', (e) => {
      if (!['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
      e.preventDefault();
      const i = abasCasas.indexOf(b);
      abrirCasa(abasCasas[(i + (e.key === 'ArrowRight' ? 1 : abasCasas.length - 1)) % abasCasas.length].dataset.casasAba, true);
    });
  });

  /* ---------- equipe no celular: em cada aba, as fotos passam sozinhas, com setas ---------- */
  const montarFaixa = (time) => {
    const ctrl = time.nextElementSibling;
    if (!ctrl || !ctrl.matches('[data-time-ctrl]')) return;
    const celular = matchMedia('all'); // a faixa passa sozinha no celular e no desktop
    const cont = $('[data-time-cont]', ctrl);
    const PASSO = 3500;
    // fotos na ordem em que aparecem na faixa
    const fotos = () => $$('.pessoa', time).filter((f) => !f.hidden).sort((a, b) => a.offsetLeft - b.offsetLeft);   // só quem aparece no modo atual
    const recuo = () => parseFloat(getComputedStyle(time).scrollPaddingLeft) || 0;
    const atual = () => {
      const l = time.scrollLeft + recuo();
      const fs = fotos();
      let melhor = 0;
      fs.forEach((f, i) => { if (Math.abs(f.offsetLeft - l) < Math.abs(fs[melhor].offsetLeft - l)) melhor = i; });
      // no fim da faixa a última foto pode não chegar ao início
      if (time.scrollLeft + time.clientWidth >= time.scrollWidth - 4) melhor = fs.length - 1;
      return melhor;
    };
    const contar = () => { cont.textContent = `${atual() + 1} / ${fotos().length}`; };
    // trocar Barbearia ⇄ Family mostra ou esconde barbeiros: o contador acompanha
    new MutationObserver(contar).observe(time, { subtree: true, attributes: true, attributeFilter: ['hidden'] });
    let anim = 0;
    // rolagem própria: a rolagem suave do navegador briga com o scroll-snap
    const rolarPara = (alvo) => {
      cancelAnimationFrame(anim);
      const de = time.scrollLeft;
      const para = Math.max(0, Math.min(alvo, time.scrollWidth - time.clientWidth));
      if (reduz || de === para) { time.scrollLeft = para; contar(); return; }
      const t0 = performance.now(), dur = 560;
      time.style.scrollSnapType = 'none';
      const passo = (t) => {
        const k = Math.min(1, (t - t0) / dur);
        time.scrollLeft = de + (para - de) * (1 - Math.pow(1 - k, 3));
        if (k < 1) anim = requestAnimationFrame(passo);
        else { time.style.scrollSnapType = ''; contar(); }
      };
      anim = requestAnimationFrame(passo);
    };
    const ir = (n) => {
      const fs = fotos();
      const f = fs[(n + fs.length) % fs.length];
      rolarPara(f.offsetLeft - recuo());
    };
    $('[data-time-prox]', ctrl).addEventListener('click', () => { ir(atual() + 1); adiar(); });
    $('[data-time-ant]', ctrl).addEventListener('click', () => { ir(atual() - 1); adiar(); });
    let rolagemT;
    time.addEventListener('scroll', () => { clearTimeout(rolagemT); rolagemT = setTimeout(contar, 120); }, { passive: true });

    // troca automática: para quando a pessoa mexe e volta depois de um tempo; só com a faixa na tela
    let timer = 0, visivel = false, mexeu = 0;
    const parar = () => { clearInterval(timer); timer = 0; };
    const ligar = () => {
      parar();
      if (reduz || !celular.matches || !visivel || document.hidden) return;
      timer = setInterval(() => ir(atual() + 1), PASSO);
    };
    const adiar = () => { parar(); clearTimeout(mexeu); mexeu = setTimeout(ligar, 6000); };
    time.addEventListener('pointerdown', adiar, { passive: true });
    time.addEventListener('touchstart', adiar, { passive: true });
    time.addEventListener('focusin', adiar);
    // no desktop, para enquanto o mouse está em cima das fotos
    time.addEventListener('mouseenter', parar);
    time.addEventListener('mouseleave', adiar);
    document.addEventListener('visibilitychange', ligar);
    celular.addEventListener('change', ligar);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(([e]) => { visivel = e.isIntersecting; if (visivel) contar(); ligar(); }, { threshold: 0.5 }).observe(time);
    }
    contar();
  };
  $$('[data-time]').forEach(montarFaixa);

  /* ---------- Club ZB: o cartão entra quando a seção aparece e sai quando ela some (volta a entrar ao voltar) ---------- */
  const cartao = $('[data-cartao]');
  if (cartao && 'IntersectionObserver' in window) {
    new IntersectionObserver(([e]) => cartao.classList.toggle('is-dentro', e.isIntersecting), { threshold: 0.2 }).observe(cartao.closest('section') || cartao);
  } else if (cartao) cartao.classList.add('is-dentro');

  /* ---------- mapas já carregados (o navegador só baixa quando o mapa chega perto da tela) ---------- */
  $$('[data-mapa]').forEach((box) => {
    const f = document.createElement('iframe');
    f.src = box.dataset.mapa;
    f.title = box.dataset.titulo;
    f.loading = 'lazy';
    f.referrerPolicy = 'no-referrer-when-downgrade';
    box.replaceChildren(f);
  });

  /* ---------- serviços: uma categoria aberta por vez, abrindo e fechando suave ---------- */
  const cats = $$('[data-acordeao] details');
  const DUR_CAT = reduz ? 0 : 420;
  const EASE_CAT = 'cubic-bezier(.22, 1, .36, 1)';
  const corpoCat = (d) => $('.cat__lista, .ficha__info', d);
  // o "name" do HTML fecha as outras na hora; com JS, quem fecha (devagar) é o código abaixo
  cats.forEach((d) => d.removeAttribute('name'));
  const animarCat = (d, abrindo) => {
    const el = corpoCat(d);
    if (d._anim) d._anim.cancel();
    if (!DUR_CAT || !el) { d.open = abrindo; return; }
    if (abrindo) d.open = true;
    const pb = getComputedStyle(el).paddingBottom;
    const h = `${el.offsetHeight}px`;
    const fechado = { height: '0px', paddingBottom: '0px', opacity: 0 };
    const aberto = { height: h, paddingBottom: pb, opacity: 1 };
    el.style.overflow = 'hidden';
    d.dataset.anim = abrindo ? 'abrindo' : 'fechando';
    d._anim = el.animate(abrindo ? [fechado, aberto] : [aberto, fechado], { duration: abrindo ? DUR_CAT : DUR_CAT * 0.75, easing: EASE_CAT });
    d._anim.onfinish = () => {
      if (!abrindo) d.open = false;
      el.style.overflow = '';
      d.dataset.anim = '';
      d._anim = null;
    };
  };
  cats.forEach((d) => $('summary', d)?.addEventListener('click', (e) => {
    e.preventDefault();
    const abrir = !d.open || d.dataset.anim === 'fechando';
    if (abrir) cats.forEach((o) => { if (o !== d && o.open && o.dataset.anim !== 'fechando') animarCat(o, false); });
    animarCat(d, abrir);
  }));
  // "Mais informações" das casas abre e fecha com o mesmo movimento
  $$('.ficha__mais').forEach((d) => $('summary', d).addEventListener('click', (e) => {
    e.preventDefault();
    animarCat(d, !d.open || d.dataset.anim === 'fechando');
  }));
})();

/* Capa dinâmica: alterna Barbearia ⇄ Zero Baixa Family.
   Troca sozinha a cada DUR ms; pausa com o mouse em cima, com foco dentro ou com a aba escondida;
   um clique do visitante encerra a troca automática. Sem troca automática com movimento reduzido. */
(() => {
  const hero = document.querySelector('[data-hero-duo]');
  if (!hero) return;
  const DUR = 7000;
  const reduz = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const tabs = [...hero.querySelectorAll('[data-cena-btn]')];
  const cenas = [...hero.querySelectorAll('[data-cena-painel]')];
  const ordem = tabs.map((t) => t.dataset.cenaBtn);
  hero.style.setProperty('--cena-dur', `${DUR}ms`);

  const reinstalar = (painel) => {
    const caixa = painel.querySelector('.caixa');
    if (!caixa || reduz) return;
    caixa.classList.remove('is-in');
    void caixa.offsetWidth; // reinicia a instalação das caixas
    caixa.classList.add('is-in');
  };

  const mostrar = (nome, foco = false) => {
    hero.dataset.cena = nome;
    document.body.classList.toggle('cena-family', nome === 'family');
    tabs.forEach((t) => {
      const sel = t.dataset.cenaBtn === nome;
      t.setAttribute('aria-selected', sel);
      t.tabIndex = sel ? 0 : -1;
      if (sel && foco) t.focus();
    });
    cenas.forEach((c) => {
      const ativa = c.dataset.cenaPainel === nome;
      c.setAttribute('aria-hidden', !ativa);
      c.inert = !ativa;
      if (ativa) reinstalar(c);
    });
  };

  const parar = () => hero.classList.remove('is-auto', 'is-pausado');

  tabs.forEach((t) => {
    t.addEventListener('click', () => { parar(); if (hero.dataset.cena !== t.dataset.cenaBtn) mostrar(t.dataset.cenaBtn); });
    t.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      e.preventDefault();
      parar();
      const i = ordem.indexOf(hero.dataset.cena);
      mostrar(ordem[(i + (e.key === 'ArrowRight' ? 1 : ordem.length - 1)) % ordem.length], true);
    });
    // fim da barra de tempo = próxima cena
    t.addEventListener('animationend', (e) => {
      if (e.animationName !== 'cena-tempo' || !hero.classList.contains('is-auto')) return;
      const i = ordem.indexOf(hero.dataset.cena);
      mostrar(ordem[(i + 1) % ordem.length]);
    });
  });

  // pré-carrega a foto da Family depois que a página assenta
  addEventListener('load', () => { const f = hero.querySelector('.hero__img--family'); if (f) f.loading = 'eager'; });

  mostrar('barbearia');
  if (reduz) return;
  hero.classList.add('is-auto');

  const pausas = new Set();
  const pausa = (motivo, sim) => {
    sim ? pausas.add(motivo) : pausas.delete(motivo);
    hero.classList.toggle('is-pausado', pausas.size > 0);
  };
  if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
    hero.querySelector('.hero__texto').addEventListener('pointerenter', () => pausa('mouse', true));
    hero.querySelector('.hero__texto').addEventListener('pointerleave', () => pausa('mouse', false));
  }
  hero.addEventListener('focusin', () => pausa('foco', true));
  hero.addEventListener('focusout', (e) => { if (!hero.contains(e.relatedTarget)) pausa('foco', false); });
  document.addEventListener('visibilitychange', () => pausa('aba', document.hidden));
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([e]) => pausa('fora', !e.isIntersecting), { threshold: 0.25 }).observe(hero);
  }
})();
