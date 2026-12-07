/* Modo Family: escolher "Family" (na capa ou no topo) troca o site inteiro.
   A escolha fica salva e vai na URL (?modo=family), para dar para mandar o link direto da Family.
   A troca automática da capa só mostra as duas casas; quem muda o site é o clique. */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const CHAVE = 'zb-modo';
  const AGENDA_FAMILY = 'https://sites.appbarber.com.br/zerobaixafamily-ejgn';
  const reduz = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const body = document.body;
  const botaoTopo = $('[data-modo-trocar]');
  const meta = $('meta[name="theme-color"]');


  const aplicar = (modo) => {
    const fam = modo === 'family';
    body.dataset.modo = modo;
    $$('[data-so-family]').forEach((el) => { el.hidden = !fam; });
    $$('[data-so-barbearia]').forEach((el) => { el.hidden = fam; });
    if (botaoTopo) {
      botaoTopo.textContent = fam ? 'Barbearia' : 'Family';
      botaoTopo.setAttribute('aria-label', fam ? 'Ver a Zero Baixa Barbearia' : 'Ver a Zero Baixa Family');
    }
    // rótulos "Agendar em <unidade>" viram "Agendar na Family" (e voltam depois)
    $$('a[data-agendar]').forEach((a) => {
      const alvo = $('[data-agendar-texto]', a) || (a.closest('.topo') ? null : a);
      if (!alvo) return;
      if (fam) { if (!('textoBarb' in alvo.dataset)) alvo.dataset.textoBarb = alvo.textContent; alvo.textContent = 'Agendar na Family'; }
      else if ('textoBarb' in alvo.dataset) { alvo.textContent = alvo.dataset.textoBarb; delete alvo.dataset.textoBarb; }
    });
    // serviços: as categorias começam todas fechadas (a pessoa abre a que quiser)
    const kids = $('[data-cat-kids]');
    if (kids) kids.open = false;
    if (meta) meta.content = fam ? '#fecc16' : '#0e0e0e';
    document.title = fam ? 'Zero Baixa Family — Vila Capri, Araruama' : 'Zero Baixa Barbearia — Cabo Frio e Araruama';
    // equipe: a Family só tem a aba Araruama
    if (fam) { const ar = $('[data-equipe-aba="araruama"]'); if (ar && ar.getAttribute('aria-selected') !== 'true') ar.click(); }
    // a capa acompanha (o clique na aba também encerra a troca automática)
    const aba = $(`[data-cena-btn="${modo}"]`);
    if (aba && aba.getAttribute('aria-selected') !== 'true') aba.click();
  };

  /* entrada da Family: a assinatura animada cobre a tela uma vez por entrada no modo Family.
     Toca muda; termina sozinha (ou no "Pular", tocando na tela ou com Esc) e some com um fade. */
  const intro = $('[data-fintro]');
  const introVideo = $('[data-fintro-video]');
  let introAberta = false;
  const fecharIntro = () => {
    if (!introAberta) return;
    introAberta = false;
    intro.classList.add('is-saindo');
    document.documentElement.classList.remove('fintro-aberta');
    setTimeout(() => { intro.hidden = true; intro.classList.remove('is-saindo'); introVideo.pause(); }, 520);
  };
  const abrirIntro = () => {
    if (!intro || !introVideo || reduz) return false;
    introAberta = true;
    intro.classList.remove('is-saindo');
    intro.hidden = false;
    document.documentElement.classList.add('fintro-aberta');
    introVideo.preload = 'auto';
    introVideo.currentTime = 0;
    introVideo.play().catch(fecharIntro);          // sem autoplay: não prende ninguém na tela amarela
    clearTimeout(abrirIntro.trava);
    abrirIntro.trava = setTimeout(fecharIntro, 9500); // garantia, caso o vídeo não carregue
    return true;
  };
  /* fim natural da intro: a logo montada no vídeo sai voando até a logo do cabeçalho (a mesma, deitada) e o amarelo some por trás */
  const LOGO_NO_VIDEO = { x: 262.7 / 1920, y: 480 / 1080, w: 1394.7 / 1920 };  // onde a logo termina no quadro final
  const voarLogo = () => {
    const alvo = $('.topo__logo-family');
    if (!introAberta || !alvo || !introVideo.videoWidth || !alvo.animate) return fecharIntro();
    clearTimeout(abrirIntro.trava);
    // caixa do vídeo dentro da tela (object-fit: contain)
    const caixa = intro.getBoundingClientRect();
    const k = Math.min(caixa.width / introVideo.videoWidth, caixa.height / introVideo.videoHeight);
    const vw = introVideo.videoWidth * k, vh = introVideo.videoHeight * k;
    const vx = caixa.left + (caixa.width - vw) / 2, vy = caixa.top + (caixa.height - vh) / 2;
    const de = { x: vx + LOGO_NO_VIDEO.x * vw, y: vy + LOGO_NO_VIDEO.y * vh, w: LOGO_NO_VIDEO.w * vw };
    de.h = de.w * 105 / 1200;                              // mesma proporção do arquivo da logo
    const fim = alvo.getBoundingClientRect();
    const para = { x: fim.left, y: fim.top, w: fim.width };

    const voa = new Image();
    voa.src = 'assets/img/logo-zb-family-wide.webp';
    voa.alt = '';
    voa.className = 'fintro__voa';
    Object.assign(voa.style, { left: de.x + 'px', top: de.y + 'px', width: de.w + 'px', height: de.h + 'px' });
    document.body.append(voa);
    document.documentElement.classList.add('fintro-voando');
    introVideo.style.opacity = '0';
    intro.classList.add('is-voando');
    document.documentElement.classList.remove('fintro-aberta');

    const s = para.w / de.w;
    const dx = para.x - de.x, dy = para.y - de.y;
    const curva = 'cubic-bezier(.7, 0, .2, 1)';
    const quadros = [{ transform: 'none' }, { transform: `translate(${dx}px, ${dy}px) scale(${s})` }];
    intro.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 650, delay: 150, easing: 'ease', fill: 'forwards' });
    const v = voa.animate(quadros, { duration: 1000, easing: curva, fill: 'forwards' });
    v.onfinish = () => {
      document.documentElement.classList.remove('fintro-voando');
      setTimeout(() => voa.remove(), 320);                // a do cabeçalho reaparece (fade de 300ms) por baixo da que voou
      introAberta = false;
      intro.hidden = true;
      intro.classList.remove('is-voando');
      intro.getAnimations().forEach((a) => a.cancel());
      introVideo.style.opacity = '';
      introVideo.pause();
    };
  };
  if (intro) {
    introVideo.addEventListener('ended', voarLogo);
    intro.addEventListener('click', fecharIntro);
    addEventListener('keydown', (e) => { if (e.key === 'Escape') fecharIntro(); });
  }

  // endereço de cada modo: a Family mora em /family/ (atualizar a página continua na Family); a Barbearia, na raiz
  const RAIZ = new URL('.', location.href);
  const endereco = (modo) => new URL(modo === 'family' ? 'family/' : '', RAIZ);
  const guardar = (modo) => {
    try { localStorage.setItem(CHAVE, modo); } catch { /* ok */ }
    try { history.replaceState(null, '', endereco(modo)); } catch { /* página embutida sem histórico: a troca funciona igual */ }
  };


  const trocar = (modo, suave) => {
    if (body.dataset.modo === modo) return;
    guardar(modo);
    // pelo topo, no meio da página: o site troca e volta para a capa (as seções mudam de lugar)
    const fazer = () => { aplicar(modo); if (suave) scrollTo({ top: 0, behavior: 'instant' }); };
    // entrando na Family: a tela de entrada cobre a troca, então ela acontece por baixo, sem transição
    if (modo === 'family' && abrirIntro()) fazer();
    else if (suave && !reduz && document.startViewTransition) document.startViewTransition(fazer);
    else fazer();
  };

  // clique nas abas da capa = escolher o modo do site
  $$('[data-cena-btn]').forEach((t) => t.addEventListener('click', (e) => {
    if (e.isTrusted) trocar(t.dataset.cenaBtn, false);
  }));
  $$('[data-cena-btn]').forEach((t) => t.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') requestAnimationFrame(() => trocar($('[data-hero-duo]').dataset.cena, false));
  }));
  botaoTopo?.addEventListener('click', () => {
    const novo = body.dataset.modo === 'family' ? 'barbearia' : 'family';
    trocar(novo, scrollY > innerHeight * 0.5);
  });

  // "Conhecer a Family" na capa: troca o site para a Family e desce até a nova casa
  $$('[data-ir-family]').forEach((a) => a.addEventListener('click', (e) => {
    if (body.dataset.modo === 'family') return;
    e.preventDefault();
    trocar('family', false);
    const alvo = $(a.getAttribute('href'));
    requestAnimationFrame(() => alvo?.scrollIntoView({ behavior: reduz ? 'auto' : 'smooth' }));
  }));

  // na Family todo "Agendar" vai para o AppBarber da Family (RJ-106, Vila Capri)
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[data-agendar]');
    if (!a || body.dataset.modo !== 'family') return;
    e.preventDefault();
    window.open(AGENDA_FAMILY, '_blank', 'noopener');
  });

  /* links internos (#servicos, #equipe...): com o <base> fixo, o navegador sairia de /family/ para a raiz.
     Aqui eles só rolam até a seção e põem o # no endereço atual, como antes. */
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const id = decodeURIComponent(a.getAttribute('href').slice(1));
    const alvo = id ? document.getElementById(id) : null;
    if (id && !alvo) return;
    e.preventDefault();
    if (alvo) alvo.scrollIntoView({ behavior: reduz ? 'auto' : 'smooth' });
    else scrollTo({ top: 0, behavior: reduz ? 'auto' : 'smooth' });
    try { history.pushState(null, '', location.pathname + location.search + (id ? '#' + id : '')); } catch { /* ok */ }
    dispatchEvent(new HashChangeEvent('hashchange'));
  });

  // modo inicial: o endereço /family/ (que chega aqui como ?modo=family) abre na Family; toda visita normal começa na barbearia
  const q = new URLSearchParams(location.search).get('modo');
  let inicial = 'barbearia';
  if (q === 'family' || q === 'barbearia') inicial = q;
  body.dataset.modo = 'barbearia';
  if (inicial === 'family') {
    // quem já chega na Family não vê a capa da barbearia virando: aplica sem transição
    document.documentElement.classList.add('sem-transicao');
    const foto = $('.hero__img--family');
    if (foto) { foto.loading = 'eager'; foto.fetchPriority = 'high'; }
    aplicar('family');
    try { history.replaceState(null, '', endereco('family')); } catch { /* ok */ }   // ?modo=family vira /family/
    abrirIntro();
    requestAnimationFrame(() => requestAnimationFrame(() => document.documentElement.classList.remove('sem-transicao')));
  }

  /* vídeos da nova casa: tocam mudos quando aparecem, com pausa e som.
     data-inicio="22" começa (e recomeça o laço) no segundo 22. */
  const videos = $$('[data-fvideo]');
  videos.forEach((video) => {
    const tela = video.closest('.fnova__tela');
    const bPlay = $('[data-fvideo-play]', tela);
    const bSom = $('[data-fvideo-som]', tela);
    const inicio = Number(video.dataset.inicio) || 0;
    let pausadoPeloUsuario = reduz;
    if (inicio) {
      const irInicio = () => { if (video.currentTime < inicio - 0.5) video.currentTime = inicio; };
      video.addEventListener('loadedmetadata', irInicio);
      video.addEventListener('play', irInicio);
      video.addEventListener('ended', () => { video.currentTime = inicio; video.play().catch(() => {}); });
    }
    const icone = (b, id) => $('use', b).setAttribute('href', id);
    const sync = () => {
      const tocando = !video.paused;
      bPlay.setAttribute('aria-label', tocando ? 'Pausar vídeo' : 'Reproduzir vídeo');
      icone(bPlay, tocando ? '#i-pause' : '#i-play');
      bSom.setAttribute('aria-label', video.muted ? 'Ligar o som' : 'Desligar o som');
      icone(bSom, video.muted ? '#i-mudo' : '#i-som');
    };
    const tocar = () => { video.preload = 'auto'; video.play().catch(() => {}); };
    ['play', 'pause', 'volumechange'].forEach((ev) => video.addEventListener(ev, sync));
    bPlay.addEventListener('click', () => {
      if (video.paused) { pausadoPeloUsuario = false; tocar(); } else { pausadoPeloUsuario = true; video.pause(); }
    });
    bSom.addEventListener('click', () => {
      video.muted = !video.muted;
      if (!video.muted) videos.forEach((o) => { if (o !== video) o.muted = true; }); // um som por vez
      if (!video.muted && video.paused) { pausadoPeloUsuario = false; tocar(); }
    });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(([e]) => {
        if (e.isIntersecting) { if (!pausadoPeloUsuario) tocar(); } else if (!video.paused) video.pause();
      }, { threshold: 0.35 }).observe(video);
    }
    sync();
  });

  /* vídeo de apresentação: é uma fala, então só toca quando pedem, já com som e com os controles do navegador */
  const fala = $('[data-fcuidado-video]');
  const bFala = $('[data-fcuidado-play]');
  const capa = $('[data-fcuidado-capa]');
  if (fala && bFala) {
    bFala.addEventListener('click', () => {
      videos.forEach((o) => { o.muted = true; }); // os outros vídeos seguem, mas mudos
      fala.preload = 'auto';
      fala.controls = true;
      fala.muted = false;
      bFala.hidden = true;
      if (capa) capa.hidden = true;
      fala.play().catch(() => {});
      fala.focus();
    });
    if (capa) capa.addEventListener('click', () => bFala.click());   // tocar em qualquer parte da capa também dá o play
    fala.addEventListener('ended', () => { fala.controls = false; fala.currentTime = 0; bFala.hidden = false; if (capa) capa.hidden = false; });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(([e]) => { if (!e.isIntersecting && !fala.paused) fala.pause(); }, { threshold: 0.2 }).observe(fala);
    }
  }

  // "Cuidado para toda a família": o cenário vai se montando (foto da parede, luz, nuvem, madeira, vídeo) e o bloco de texto chega por último
  const cuidado = $('.fcuidado');
  if (cuidado && !reduz && 'IntersectionObserver' in window) {
    cuidado.setAttribute('data-montar', '');
    const io = new IntersectionObserver((es) => {
      if (es.some((e) => e.isIntersecting)) { cuidado.classList.add('is-montado'); io.disconnect(); }
    }, { rootMargin: '0px 0px -45% 0px' });
    io.observe(cuidado);
  }
})();
