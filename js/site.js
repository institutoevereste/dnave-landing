/* DNAVe · site: formulários, abas e pequenos comportamentos.
   Entra depois de js/app.js (a base da LP do piloto, usada sem alterações). */
(() => {
  'use strict';
  const semMovimento = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];

  /* ---------- Máscaras e validações ---------- */
  const soDigitos = (v) => v.replace(/\D/g, '');
  const mascaras = {
    telefone: (v) => {
      const d = soDigitos(v).slice(0, 11);
      if (d.length < 3) return d ? '(' + d : '';
      const meio = d.length > 10 ? 7 : 6; // celular tem 9 dígitos, fixo tem 8
      return `(${d.slice(0, 2)}) ${d.slice(2, meio)}${d.length > meio ? '-' + d.slice(meio) : ''}`;
    },
    cpf: (v) => {
      const d = soDigitos(v).slice(0, 11);
      return [d.slice(0, 3), d.slice(3, 6), d.slice(6, 9)].filter(Boolean).join('.') + (d.length > 9 ? '-' + d.slice(9) : '');
    },
  };
  const cpfValido = (v) => {
    const d = soDigitos(v);
    if (d.length !== 11 || /^(\d)\1{10}$/.test(d)) return false;
    const verificador = (n) => { let s = 0; for (let i = 0; i < n; i++) s += +d[i] * (n + 1 - i); return (s * 10) % 11 % 10; };
    return verificador(9) === +d[9] && verificador(10) === +d[10];
  };
  /* mensagem de erro do campo, ou '' quando está certo */
  const erroDe = (c) => {
    const msg = c.dataset.msg || 'Preencha este campo.';
    if (c.type === 'radio') return c.required && !$$(`[name="${c.name}"]`, c.form).some(r => r.checked) ? msg : '';
    if (c.type === 'checkbox') return c.required && !c.checked ? msg : '';
    const v = c.value.trim();
    if (!v) return c.required ? msg : '';
    if (c.dataset.mascara === 'telefone' && soDigitos(v).length < 10) return msg;
    if (c.dataset.mascara === 'cpf' && !cpfValido(v)) return 'Confira o CPF.';
    if (c.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) return 'Confira o e-mail.';
    return '';
  };
  const conferir = (c) => {
    const campo = c.closest('.campo'), erro = erroDe(c);
    if (campo) {
      const p = $('[data-erro]', campo);
      campo.classList.toggle('erro', !!erro);
      if (p) {
        p.id = p.id || `erro-${c.id || c.name}`;
        p.textContent = erro;
        if (erro) c.setAttribute('aria-describedby', p.id); else c.removeAttribute('aria-describedby');
      }
    }
    c.setAttribute('aria-invalid', String(!!erro));
    return !erro;
  };

  /* ---------- Formulários ----------
     data-endpoint vazio = modo de visualização: valida, mostra a resposta e não envia nem guarda nada.
     Com endpoint, envia os campos em JSON por POST. */
  $$('form[data-form]').forEach((form) => {
    const caixa = form.parentElement, sucesso = $('[data-sucesso]', caixa), aviso = $('[data-aviso]', form);
    const botao = $('[type=submit]', form), endpoint = form.dataset.endpoint;
    // um representante por grupo de rádio; os demais campos entram todos
    const campos = () => $$('input,select,textarea', form).filter(c => c.type !== 'radio' || c === $(`[name="${c.name}"]`, form));
    $$('[data-modo]', form).forEach(el => { el.hidden = !!endpoint; });

    form.addEventListener('input', (e) => {
      const c = e.target, mascara = mascaras[c.dataset.mascara];
      if (mascara) c.value = mascara(c.value);
      if (c.closest('.campo.erro')) conferir(c.type === 'radio' ? $(`[name="${c.name}"]`, form) : c);
    });
    form.addEventListener('focusout', (e) => {
      const c = e.target;
      if (c.matches('input,select,textarea') && c.type !== 'radio' && c.type !== 'checkbox' && c.value.trim()) conferir(c);
    });

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const ruins = campos().filter(c => !conferir(c));
      if (ruins.length) { ruins[0].focus(); return; }
      const dados = Object.fromEntries(new FormData(form));
      $$('input[type=checkbox]', form).forEach(c => { dados[c.name] = c.checked; });
      if (aviso) aviso.hidden = true;
      if (endpoint) {
        botao.disabled = true;
        try {
          const r = await fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...dados, formulario: form.id, pagina: location.pathname }) });
          if (!r.ok) throw new Error(r.status);
        } catch (falha) {
          botao.disabled = false;
          if (aviso) { aviso.textContent = 'Não foi possível enviar agora. Tente de novo em instantes.'; aviso.hidden = false; }
          return;
        }
        botao.disabled = false;
      }
      const nome = $('[data-nome]', sucesso);
      if (nome) nome.textContent = (dados.nome || '').trim().split(/\s+/)[0] || 'você';
      $$('[data-modo-nota]', sucesso).forEach(el => { el.hidden = !!endpoint; });
      form.reset();
      form.hidden = true;
      sucesso.hidden = false;
      sucesso.focus();
    });
  });

  /* ---------- Links que ainda não existem ---------- */
  const flutuante = Object.assign(document.createElement('div'), { className: 'aviso-flutuante', hidden: true });
  flutuante.setAttribute('role', 'status');
  document.body.append(flutuante);
  let tempoAviso = 0;
  document.addEventListener('click', (e) => {
    const a = e.target.closest('[data-pendente]');
    if (!a) return;
    e.preventDefault();
    flutuante.textContent = 'Disponível em breve.';
    flutuante.hidden = false;
    clearTimeout(tempoAviso);
    tempoAviso = setTimeout(() => { flutuante.hidden = true; }, 3200);
  });

  /* ---------- Avanço automático ----------
     data-ciclo="ms" na raiz: avança sozinho enquanto está na tela e pausa com o ponteiro ou o foco numa das zonas.
     Devolve a função que encerra o avanço de vez. */
  const girar = (raiz, zonas, total, ir) => {
    const ms = +raiz.dataset.ciclo;
    if (!ms || semMovimento || total < 2) return () => {};
    let relogio = 0, i = 0, naTela = false, pausa = false, fim = false;
    const rodar = () => {
      clearInterval(relogio);
      if (naTela && !pausa && !fim) relogio = setInterval(() => ir(i = (i + 1) % total), ms);
    };
    new IntersectionObserver(([en]) => { naTela = en.isIntersecting; rodar(); }, { threshold: 0.35 }).observe(raiz);
    zonas.forEach((zona) => {
      ['pointerenter', 'focusin'].forEach(ev => zona.addEventListener(ev, () => { pausa = true; rodar(); }));
      ['pointerleave', 'focusout'].forEach(ev => zona.addEventListener(ev, () => { pausa = false; rodar(); }));
    });
    return () => { fim = true; rodar(); };
  };

  /* ---------- Abas (chips das personalizações) ---------- */
  $$('[role=tablist]').forEach((lista) => {
    const abas = $$('[role=tab]', lista);
    const paineis = abas.map(a => document.getElementById(a.getAttribute('aria-controls')));
    let atual = Math.max(0, abas.findIndex(a => a.getAttribute('aria-selected') === 'true'));
    const ativar = (i) => {
      if (i === atual) return;
      atual = i;
      abas.forEach((a, n) => {
        a.classList.toggle('ativo', n === i);
        a.setAttribute('aria-selected', String(n === i));
        a.tabIndex = n === i ? 0 : -1;
      });
      const entra = paineis[i], esconder = () => paineis.forEach((p, n) => { p.hidden = n !== atual; p.classList.remove('entrando'); });
      entra.hidden = false;
      if (semMovimento) { esconder(); return; }
      entra.classList.add('entrando'); // o painel anterior fica por baixo até o novo terminar de entrar
      entra.addEventListener('animationend', esconder, { once: true });
    };
    const raiz = lista.closest('[data-ciclo]');
    const encerrar = raiz ? girar(raiz, [lista, paineis[0].parentElement], abas.length, ativar) : () => {};
    abas.forEach((a, n) => a.addEventListener('click', () => { encerrar(); ativar(n); }));
    lista.addEventListener('keydown', (e) => {
      const passo = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      const alvo = e.key === 'Home' ? 0 : e.key === 'End' ? abas.length - 1 : passo ? (atual + passo + abas.length) % abas.length : -1;
      if (alvo < 0) return;
      e.preventDefault();
      encerrar();
      ativar(alvo);
      abas[alvo].focus();
    });
  });

  /* ---------- Tela do app: a seleção passeia pelas classes ---------- */
  $$('[data-ciclo]').forEach((raiz) => {
    if ($('[role=tablist]', raiz)) return;
    const itens = $$('[data-ciclo-item]', raiz), rotulo = $('[data-ciclo-rotulo]', raiz);
    girar(raiz, [raiz], itens.length, (i) => {
      itens.forEach((it, n) => it.classList.toggle('ativo', n === i));
      if (rotulo) rotulo.textContent = itens[i].dataset.rotulo;
    });
  });

  /* ---------- Chegada pelo link "#time": leva o foco ao campo do time ---------- */
  const focarTime = () => {
    const campo = location.hash === '#time' && $('#a-time');
    if (campo) setTimeout(() => campo.focus({ preventScroll: true }), 700);
  };
  focarTime();
  addEventListener('hashchange', focarTime);

  /* ---------- Conferência rápida das regras acima ---------- */
  console.assert(cpfValido('529.982.247-25') && !cpfValido('529.982.247-24') && !cpfValido('111.111.111-11'), 'cpfValido');
  console.assert(mascaras.telefone('92991234567') === '(92) 99123-4567' && mascaras.telefone('9233334444') === '(92) 3333-4444' && mascaras.telefone('92') === '(92', 'máscara de telefone');
  console.assert(mascaras.cpf('52998224725') === '529.982.247-25' && mascaras.cpf('5299') === '529.9', 'máscara de CPF');
})();
