/* DNAVe Motorista · landing page */
(() => {
  'use strict';
  const doc = document.documentElement;
  doc.classList.add('js');
  const semMovimento = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];

  /* ---------- Topo: estado ao rolar + menu do celular ---------- */
  const topo = $('[data-topo]');
  const botaoMenu = $('[data-menu]');
  const menu = $('#menu-movel');
  const aoRolar = () => topo.classList.toggle('rolado', scrollY > 24);
  addEventListener('scroll', aoRolar, { passive: true });
  aoRolar();
  const fecharMenu = () => {
    menu.hidden = true;
    botaoMenu.setAttribute('aria-expanded', 'false');
    botaoMenu.setAttribute('aria-label', 'Abrir menu');
    $('use', botaoMenu).setAttribute('href', '#i-menu');
  };
  botaoMenu.addEventListener('click', () => {
    const abrir = menu.hidden;
    menu.hidden = !abrir;
    botaoMenu.setAttribute('aria-expanded', String(abrir));
    botaoMenu.setAttribute('aria-label', abrir ? 'Fechar menu' : 'Abrir menu');
    $('use', botaoMenu).setAttribute('href', abrir ? '#i-fechar' : '#i-menu');
    topo.classList.add('rolado');
  });
  $$('a', menu).forEach(a => a.addEventListener('click', fecharMenu));
  addEventListener('keydown', e => { if (e.key === 'Escape' && !menu.hidden) { fecharMenu(); botaoMenu.focus(); } });

  /* ---------- Revelações em cascata ---------- */
  const heroi = $('.heroi');
  requestAnimationFrame(() => setTimeout(() => heroi.classList.add('pronto'), 60));
  const revelar = new IntersectionObserver((entradas) => {
    entradas.forEach(en => {
      if (!en.isIntersecting) return;
      en.target.classList.add('visivel');
      revelar.unobserve(en.target);
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
  $$('[data-revelar]').forEach(el => {
    const irmaos = $$(':scope > [data-revelar]', el.parentElement);
    const i = Math.max(0, irmaos.indexOf(el));
    el.style.setProperty('--atraso', `${Math.min(i, 8) * 0.08}s`);
    revelar.observe(el);
  });
  const palco = $('[data-camadas]');
  if (palco) {
    new IntersectionObserver(([en], obs) => {
      if (en.isIntersecting) { palco.classList.add('visivel'); obs.disconnect(); }
    }, { threshold: 0.3 }).observe(palco);
  }

  /* ---------- Contadores ---------- */
  const contar = new IntersectionObserver((entradas) => {
    entradas.forEach(en => {
      if (!en.isIntersecting) return;
      const el = en.target, fim = +el.dataset.contar;
      contar.unobserve(el);
      if (semMovimento) return;
      const t0 = performance.now(), dur = 1400;
      const passo = (t) => {
        const p = Math.min(1, (t - t0) / dur);
        el.textContent = Math.round(fim * (1 - Math.pow(1 - p, 3)));
        if (p < 1) requestAnimationFrame(passo);
      };
      el.textContent = '0';
      requestAnimationFrame(passo);
    });
  }, { threshold: 0.6 });
  $$('[data-contar]').forEach(el => contar.observe(el));

  /* ---------- Molduras: feixe de luz percorrendo o aro da seta (17/12) ---------- */
  if (!semMovimento) $$('.moldura--heroi, .moldura--clube').forEach(m => {
    m.insertAdjacentHTML('beforeend', '<svg class="moldura__corrida" viewBox="0 0 925 902" preserveAspectRatio="none" aria-hidden="true"><path d="M11 5 5 11 1 19 1 36 174 393 179 407 183 427 183 457 179 477 172 496 3 860 0 869 1 882 5 890 13 897 20 900 34 899 898 458 912 446 921 430 923 423 924 402 917 381 903 365 893 359 31 1 20 1Z" pathLength="1"/></svg>');
  });

  /* ---------- Rotas: traçado de caminho percorrendo os espaços vazios (17/12) ----------
     <div class="rota-deco" data-rota="x,y x,y ..."> com pontos em frações da seção (0–1), em ruas retas com cantos
     arredondados. Desenha quando a seção aparece, com o pino na ponta; depois um brilho passa pela rota de tempos em tempos. */
  const NS = 'http://www.w3.org/2000/svg';
  const caminhoRota = (pts, w, h, r) => {
    const P = pts.map(([x, y]) => [x * w, y * h]);
    let d = `M${P[0][0].toFixed(1)} ${P[0][1].toFixed(1)}`;
    for (let i = 1; i < P.length - 1; i++) {
      const [ax, ay] = P[i - 1], [bx, by] = P[i], [cx, cy] = P[i + 1];
      const l1 = Math.hypot(bx - ax, by - ay), l2 = Math.hypot(cx - bx, cy - by);
      const rr = Math.min(r, l1 / 2, l2 / 2);
      const p1 = [bx - (bx - ax) / l1 * rr, by - (by - ay) / l1 * rr], p2 = [bx + (cx - bx) / l2 * rr, by + (cy - by) / l2 * rr];
      d += ` L${p1[0].toFixed(1)} ${p1[1].toFixed(1)} Q${bx.toFixed(1)} ${by.toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
    }
    const f = P[P.length - 1];
    return d + ` L${f[0].toFixed(1)} ${f[1].toFixed(1)}`;
  };
  const rotas = $$('[data-rota]').map(el => {
    const pts = el.dataset.rota.trim().split(/\s+/).map(p => p.split(',').map(Number));
    const env = el.parentElement.querySelector(':scope > .envelope'); // acima das camadas de fundo, abaixo do conteúdo
    if (env) env.before(el);
    el.innerHTML = '';
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('aria-hidden', 'true');
    const novo = (cls) => { const p = document.createElementNS(NS, 'path'); p.setAttribute('class', cls); svg.appendChild(p); return p; };
    const rua = novo('rota-deco__rua'), trilha = novo('rota-deco__trilha'), cometa = novo('rota-deco__cometa');
    cometa.setAttribute('pathLength', '1');
    const pino = document.createElement('span'); pino.className = 'rota-deco__pino';
    const comSeta = 'rotaSeta' in el.dataset; // ponta com a seta da marca no lugar do ponto, apontando para onde o caminho vai
    if (comSeta) { pino.classList.add('rota-deco__pino--seta'); pino.innerHTML = '<svg viewBox="0 0 92 104"><use href="#seta-simbolo"/></svg>'; }
    el.append(svg, pino);
    const R = { el, pts, svg, rua, trilha, cometa, pino, p: semMovimento ? 1 : 0, L: 0 };
    /* data-rota-ate="seletor" + data-rota-lado="esq|dir": a ponta para antes do texto medido (nunca invade a palavra),
       com folga fixa que já conta o raio do pino e o pulso; o y da ponta fica no meio do texto */
    const alvo = el.dataset.rotaAte ? el.parentElement.querySelector(el.dataset.rotaAte) : null;
    const FOLGA = 24;
    R.montar = () => {
      const w = el.clientWidth, h = el.clientHeight;
      if (!w || !h) return;
      svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
      if (alvo) {
        const rg = document.createRange(); rg.selectNodeContents(alvo);
        const t = alvo.classList.contains('tarja') ? alvo.getBoundingClientRect() : rg.getBoundingClientRect(), e = el.getBoundingClientRect();
        const ult = pts[pts.length - 1], pen = pts[pts.length - 2];
        const x = el.dataset.rotaLado === 'dir' ? t.right + FOLGA : t.left - FOLGA;
        ult[0] = (x - e.left) / w; ult[1] = pen[1] = ((t.top + t.bottom) / 2 - e.top) / h;
      }
      const d = caminhoRota(pts, w, h, 28);
      [rua, trilha, cometa].forEach(p => p.setAttribute('d', d));
      R.L = trilha.getTotalLength();
      trilha.style.strokeDasharray = R.L;
      R.pintar();
    };
    R.pintar = () => {
      trilha.style.strokeDashoffset = R.L * (1 - R.p);
      const pt = trilha.getPointAtLength(R.L * R.p);
      let giro = '';
      if (comSeta) { const tr = trilha.getPointAtLength(Math.max(0, R.L * R.p - 2)); giro = ` rotate(${Math.atan2(pt.y - tr.y, pt.x - tr.x) * 180 / Math.PI + 90}deg)`; }
      pino.style.transform = `translate(${pt.x}px,${pt.y}px)${giro}`;
    };
    R.montar();
    // o título entra subindo: mede de novo quando a animação de entrada termina
    const rev = alvo && alvo.closest('[data-revelar]');
    if (rev) rev.addEventListener('transitionend', (ev) => { if (ev.target === rev) R.montar(); });
    return R;
  });
  if (rotas.length) {
    const obsRota = new IntersectionObserver((entradas) => entradas.forEach(en => {
      if (!en.isIntersecting) return;
      obsRota.unobserve(en.target);
      const R = rotas.find(r => r.el === en.target);
      R.el.classList.add('andando');
      if (semMovimento) { R.el.classList.add('feita'); return; }
      const t0 = performance.now() + 300, dur = 2600, ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      const passo = (t) => {
        R.p = ease(Math.max(0, Math.min(1, (t - t0) / dur)));
        R.pintar();
        if (R.p < 1) requestAnimationFrame(passo); else R.el.classList.add('feita');
      };
      requestAnimationFrame(passo);
    }), { threshold: 0.35 });
    rotas.forEach(R => obsRota.observe(R.el));
    let tmr = 0;
    addEventListener('resize', () => { clearTimeout(tmr); tmr = setTimeout(() => rotas.forEach(R => R.montar()), 150); });
    if (document.fonts) document.fonts.ready.then(() => rotas.forEach(R => R.montar())); // a ponta medida no texto depende da fonte carregada
  }

  /* ---------- Paralaxe leve na moldura do herói ---------- */
  const moldura = $('[data-paralaxe]');
  if (moldura && !semMovimento && matchMedia('(pointer: fine)').matches) {
    let raf = 0;
    heroi.addEventListener('pointermove', (e) => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const r = heroi.getBoundingClientRect();
        moldura.style.setProperty('--px', ((e.clientX - r.left) / r.width - 0.5).toFixed(3));
        moldura.style.setProperty('--py', ((e.clientY - r.top) / r.height - 0.5).toFixed(3));
      });
    });
    heroi.addEventListener('pointerleave', () => { moldura.style.setProperty('--px', 0); moldura.style.setProperty('--py', 0); });
  }

  /* ---------- Benefício ↔ tela em destaque ---------- */
  if (palco) {
    $$('[data-camada]').forEach(card => {
      const ligar = () => { palco.dataset.foco = card.dataset.camada; card.classList.add('foco'); };
      const desligar = () => { delete palco.dataset.foco; card.classList.remove('foco'); };
      card.addEventListener('pointerenter', ligar);
      card.addEventListener('pointerleave', desligar);
    });
  }

  /* ---------- Opções de escolha (leque) ---------- */
  // há dois leques: classes (seção 5) e opções (seção 6)
  $$('[data-leque]').forEach((leque) => {
    const itens = $$('.leque__item', leque);
    const ativar = (alvo) => itens.forEach(it => {
      const sim = it === alvo;
      it.classList.toggle('ativo', sim);
      it.setAttribute('aria-pressed', String(sim));
    });
    const larga = matchMedia('(min-width: 761px)');
    itens.forEach(it => {
      it.addEventListener('click', () => ativar(it));
      it.addEventListener('focus', () => larga.matches && ativar(it));
      it.addEventListener('pointerenter', (e) => { if (larga.matches && e.pointerType === 'mouse') ativar(it); });
    });
  });

  /* ---------- CTA fixo no celular ---------- */
  const ctaFixo = $('[data-cta-fixo]');
  // some quando outro botão principal (ou o formulário) já está na tela
  const visiveis = new Set();
  const atualizarCta = () => {
    const mostrar = scrollY > 200 && visiveis.size === 0;
    ctaFixo.classList.toggle('visivel', mostrar);
    ctaFixo.setAttribute('aria-hidden', String(!mostrar));
    $('a', ctaFixo).tabIndex = mostrar ? 0 : -1;
  };
  const obsCta = new IntersectionObserver((entradas) => {
    entradas.forEach(en => en.isIntersecting ? visiveis.add(en.target) : visiveis.delete(en.target));
    atualizarCta();
  }, { threshold: 0.01 });
  $$('main .botao--primario').forEach(b => obsCta.observe(b));
  obsCta.observe($('#cadastro'));
  addEventListener('scroll', atualizarCta, { passive: true });

  /* ---------- Navegação: seção atual ---------- */
  const linksNav = $$('.topo__nav a');
  const secoes = linksNav.map(a => $(a.getAttribute('href'))).filter(Boolean);
  const navObs = new IntersectionObserver((entradas) => {
    entradas.forEach(en => {
      if (!en.isIntersecting) return;
      linksNav.forEach(a => a.classList.toggle('atual', a.getAttribute('href') === '#' + en.target.id));
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  secoes.forEach(s => navObs.observe(s));

  /* =========================================================
     FORMULÁRIO DE PRÉ-CADASTRO
     ========================================================= */
  const form = $('#form-cadastro');
  if (!form) return;
  const UFS = [['AC','Acre'],['AL','Alagoas'],['AP','Amapá'],['AM','Amazonas'],['BA','Bahia'],['CE','Ceará'],['DF','Distrito Federal'],['ES','Espírito Santo'],['GO','Goiás'],['MA','Maranhão'],['MT','Mato Grosso'],['MS','Mato Grosso do Sul'],['MG','Minas Gerais'],['PA','Pará'],['PB','Paraíba'],['PR','Paraná'],['PE','Pernambuco'],['PI','Piauí'],['RJ','Rio de Janeiro'],['RN','Rio Grande do Norte'],['RS','Rio Grande do Sul'],['RO','Rondônia'],['RR','Roraima'],['SC','Santa Catarina'],['SP','São Paulo'],['SE','Sergipe'],['TO','Tocantins']];
  const selUf = $('[data-uf]', form);
  let selCidade = $('[data-cidade]', form);
  UFS.forEach(([sigla, nome]) => selUf.add(new Option(nome, sigla)));

  const cacheCidades = {};
  const virarCampoTexto = () => { // sem internet / API fora: cidade vira campo de texto
    if (selCidade.tagName === 'INPUT') return;
    const input = document.createElement('input');
    input.type = 'text'; input.id = selCidade.id; input.name = selCidade.name; input.required = true;
    input.autocomplete = 'address-level2'; input.placeholder = 'Digite a cidade';
    selCidade.parentElement.replaceWith(input);
    selCidade = input;
  };
  selUf.addEventListener('change', async () => {
    const uf = selUf.value;
    if (selCidade.tagName === 'INPUT') return;
    selCidade.innerHTML = '';
    if (!uf) { selCidade.add(new Option('Escolha o estado primeiro', '')); selCidade.disabled = true; return; }
    selCidade.add(new Option('Carregando cidades…', ''));
    selCidade.disabled = true;
    try {
      if (!cacheCidades[uf]) {
        const r = await fetch(`https://servicodados.ibge.gov.br/api/v1/localidades/estados/${uf}/municipios?orderBy=nome`);
        if (!r.ok) throw new Error(r.status);
        cacheCidades[uf] = (await r.json()).map(m => m.nome);
      }
      selCidade.innerHTML = '';
      selCidade.add(new Option('Selecione', ''));
      cacheCidades[uf].forEach(n => selCidade.add(new Option(n, n)));
      selCidade.disabled = false;
    } catch (e) {
      virarCampoTexto();
    }
  });

  // máscara de WhatsApp: (00) 00000-0000
  const tel = $('[data-mascara-telefone]', form);
  tel.addEventListener('input', () => {
    const d = tel.value.replace(/\D/g, '').slice(0, 11);
    let v = d;
    if (d.length > 2) v = `(${d.slice(0, 2)}) ${d.slice(2)}`;
    if (d.length > 7) v = `(${d.slice(0, 2)}) ${d.slice(2, d.length - 4)}-${d.slice(-4)}`;
    tel.value = v;
  });
  const ano = $('#f-ano', form);
  ano.addEventListener('input', () => { ano.value = ano.value.replace(/\D/g, '').slice(0, 4); });

  // marca/modelo e ano aparecem quando a pessoa tem acesso a veículo
  const camposVeiculo = $$('[data-veiculo]', form);
  const acessoVeiculo = form.elements.acesso_veiculo; // seleção Sim | Não (roteiro 17/12)
  acessoVeiculo.addEventListener('change', () => {
    const mostrar = acessoVeiculo.value === 'sim';
    camposVeiculo.forEach(c => { c.hidden = !mostrar; });
  });

  const MENSAGENS = {
    nome: 'Informe seu nome completo.',
    whatsapp: 'Informe um WhatsApp com DDD.',
    email: 'Confira o e-mail.',
    estado: 'Selecione o estado.',
    cidade: 'Informe a cidade.',
    experiencia: 'Escolha uma opção.',
    cnh: 'Selecione a categoria da CNH.',
    ano: 'Informe o ano com 4 dígitos.',
    ciente_privacidade: 'Confirme que leu o Aviso de Privacidade.'
  };
  const marcarErro = (campo, msg) => {
    if (!campo) return;
    campo.classList.toggle('erro', !!msg);
    const p = $('[data-erro]', campo);
    if (p) p.textContent = msg || '';
  };
  const campoDe = (el) => el.closest('.campo');
  // valida uma etapa (1, 2 ou 3) ou todas (0)
  const validar = (passo = 0) => {
    const erros = [];
    const f = new FormData(form);
    const checar = (nome, ok, el) => {
      const alvo = el || form.elements[nome];
      const campo = campoDe(alvo instanceof RadioNodeList ? alvo[0] : alvo);
      marcarErro(campo, ok ? '' : MENSAGENS[nome]);
      if (!ok) erros.push(alvo instanceof RadioNodeList ? alvo[0] : alvo);
    };
    if (!passo || passo === 1) {
      const nome = (f.get('nome') || '').trim();
      checar('nome', nome.split(/\s+/).length >= 2 && nome.length >= 5);
      checar('whatsapp', (f.get('whatsapp') || '').replace(/\D/g, '').length >= 10);
      const email = (f.get('email') || '').trim();
      checar('email', !email || /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email));
      checar('estado', !!f.get('estado'));
      checar('cidade', !!(f.get('cidade') || '').trim(), selCidade);
      checar('experiencia', !!f.get('experiencia'));
    }
    if (!passo || passo === 2) {
      checar('cnh', !!f.get('cnh'));
      const a = (f.get('ano') || '').trim();
      if (!camposVeiculo[0].hidden) checar('ano', !a || (/^\d{4}$/.test(a) && +a >= 1950 && +a <= new Date().getFullYear() + 1));
    }
    if (!passo || passo === 3) checar('ciente_privacidade', !!f.get('ciente_privacidade'));
    return erros;
  };

  /* ---------- Etapas ---------- */
  const aviso = $('[data-aviso]', form);
  const etapas = $$('[data-passo]', form);
  const marcadores = $$('[data-passos] li', form);
  const bVoltar = $('[data-voltar]', form), bAvancar = $('[data-avancar]', form), bEnviar = $('[data-enviar]', form);
  let passo = 1;
  const irPara = (n, focar = true) => {
    passo = n;
    etapas.forEach(et => { et.hidden = +et.dataset.passo !== n; });
    marcadores.forEach((li, i) => {
      li.classList.toggle('ativo', i + 1 === n);
      li.classList.toggle('feito', i + 1 < n);
      if (i + 1 === n) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current');
    });
    bVoltar.hidden = n === 1;
    bAvancar.hidden = n === 3;
    bEnviar.hidden = n !== 3;
    aviso.hidden = true;
    if (focar) {
      const primeiro = $('input:not([type=hidden]), select', etapas[n - 1]);
      if (primeiro) primeiro.focus({ preventScroll: true });
      const caixa = $('.formulario-caixa');
      if (caixa.getBoundingClientRect().top < 0) caixa.scrollIntoView({ behavior: semMovimento ? 'auto' : 'smooth', block: 'start' });
    }
  };
  const mostrarErros = (erros) => {
    aviso.hidden = false;
    aviso.textContent = erros.length === 1 ? 'Confira o campo destacado.' : `Confira os ${erros.length} campos destacados.`;
    erros[0].focus({ preventScroll: true });
    erros[0].scrollIntoView({ behavior: semMovimento ? 'auto' : 'smooth', block: 'center' });
  };
  bAvancar.addEventListener('click', () => {
    const erros = validar(passo);
    if (erros.length) return mostrarErros(erros);
    irPara(passo + 1);
  });
  bVoltar.addEventListener('click', () => irPara(passo - 1));
  // Enter num campo avança a etapa em vez de enviar
  form.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && passo < 3 && e.target.tagName === 'INPUT' && e.target.type !== 'checkbox') { e.preventDefault(); bAvancar.click(); }
  });
  // limpa o erro assim que a pessoa corrige
  form.addEventListener('input', (e) => { const c = campoDe(e.target); if (c && c.classList.contains('erro')) marcarErro(c, ''); });
  form.addEventListener('change', (e) => { const c = campoDe(e.target); if (c && c.classList.contains('erro')) marcarErro(c, ''); });

  const sucesso = $('[data-sucesso]');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (passo < 3) { bAvancar.click(); return; }
    // confere tudo; se algo das etapas anteriores falhar, volta para ela
    for (const n of [1, 2, 3]) {
      const erros = validar(n);
      if (erros.length) { if (n !== passo) irPara(n, false); return mostrarErros(erros); }
    }
    aviso.hidden = true;
    const botao = $('button[type=submit]', form);
    botao.disabled = true;
    const dados = Object.fromEntries(new FormData(form));
    try {
      const destino = form.dataset.endpoint;
      if (destino) {
        const r = await fetch(destino, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(dados) });
        if (!r.ok) throw new Error(r.status);
      } else {
        // [A DEFINIR] endereço de envio do pré-cadastro: preencher data-endpoint no <form>
        await new Promise(res => setTimeout(res, 600));
      }
      form.hidden = true;
      sucesso.hidden = false;
      sucesso.focus();
    } catch (err) {
      aviso.hidden = false;
      aviso.textContent = 'Não foi possível enviar agora. Tente de novo em instantes.';
    } finally {
      botao.disabled = false;
    }
  });
})();
