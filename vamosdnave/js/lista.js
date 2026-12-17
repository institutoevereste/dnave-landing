/* DNAVe · Lista de Embarque: código do motorista e formulário do passageiro */
(() => {
  'use strict';
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  // links que ainda não existem (regulamento e aviso de privacidade aguardam o Jurídico)
  $$('a[data-pendente]').forEach(a => {
    a.title = 'Disponível em breve';
    a.addEventListener('click', (e) => { if (a.getAttribute('href') === '#') { e.preventDefault(); a.textContent.endsWith(' (em breve)') || (a.textContent += ' (em breve)'); } });
  });

  const form = $('#form-lista');
  if (!form) return;

  // Código no formato NOME + 4 caracteres (ex.: CARLOS7F3K). A pessoa digita o código que o motorista passou.
  const limpar = (v) => (v || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  const valido = (cod) => /^[A-Z]{2,}[A-Z0-9]{4}$/.test(limpar(cod));
  const campoCodigo = form.elements.codigo;
  const ok = $('[data-codigo-ok]', form);
  const doLink = limpar(new URLSearchParams(location.search).get('codigo'));
  if (doLink) campoCodigo.value = doLink; // se o motorista mandar o link com ?codigo=, já vem preenchido

  const atualizarCodigo = () => {
    const bom = valido(campoCodigo.value);
    ok.hidden = !bom;
    ok.textContent = bom ? 'Código no formato certo' : '';
    return bom;
  };
  campoCodigo.addEventListener('input', () => { campoCodigo.value = limpar(campoCodigo.value); atualizarCodigo(); });
  atualizarCodigo();

  // campo do topo: leva o código para o formulário
  const heroi = $('#form-heroi');
  if (heroi) {
    const h = heroi.elements.codigo;
    if (doLink) h.value = doLink;
    h.addEventListener('input', () => { h.value = limpar(h.value); });
    heroi.addEventListener('submit', (e) => {
      e.preventDefault();
      if (h.value) { campoCodigo.value = limpar(h.value); atualizarCodigo(); }
      $('#cadastro').scrollIntoView({ behavior: 'smooth', block: 'start' });
      setTimeout(() => form.elements[h.value ? 'nome' : 'codigo'].focus({ preventScroll: true }), 600);
    });
  }

  // máscaras
  const tel = form.elements.whatsapp;
  tel.addEventListener('input', () => {
    const d = tel.value.replace(/\D/g, '').slice(0, 11);
    let v = d;
    if (d.length > 2) v = `(${d.slice(0, 2)}) ${d.slice(2)}`;
    if (d.length > 7) v = `(${d.slice(0, 2)}) ${d.slice(2, d.length - 4)}-${d.slice(-4)}`;
    tel.value = v;
  });
  const cpf = form.elements.cpf;
  cpf.addEventListener('input', () => {
    const d = cpf.value.replace(/\D/g, '').slice(0, 11);
    cpf.value = d.replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})\.(\d{3})(\d)/, '$1.$2.$3').replace(/(\d{3})\.(\d{3})\.(\d{3})(\d)/, '$1.$2.$3-$4');
  });
  const cpfValido = (v) => {
    const d = v.replace(/\D/g, '');
    if (d.length !== 11 || /^(\d)\1{10}$/.test(d)) return false;
    const dig = (n) => { let s = 0; for (let i = 0; i < n; i++) s += +d[i] * (n + 1 - i); const r = (s * 10) % 11; return r === 10 ? 0 : r; };
    return dig(9) === +d[9] && dig(10) === +d[10];
  };

  const MSG = {
    codigo: 'Confira o código. Ele tem o nome do motorista e mais 4 letras ou números.',
    nome: 'Escreva seu nome completo.',
    whatsapp: 'Informe um WhatsApp com DDD.',
    cpf: 'Confira o CPF.',
    email: 'Confira o e-mail.',
    aceite: 'Para entrar na lista, aceite o regulamento e o Aviso de Privacidade.'
  };
  const marcar = (el, msg) => {
    const c = el.closest('.campo'); if (!c) return;
    c.classList.toggle('erro', !!msg);
    const p = $('[data-erro]', c); if (p) p.textContent = msg || '';
  };
  const validar = () => {
    const erros = [];
    const checar = (nome, valido) => { const el = form.elements[nome]; marcar(el, valido ? '' : MSG[nome]); if (!valido) erros.push(el); };
    checar('codigo', valido(campoCodigo.value));
    const nome = form.elements.nome.value.trim();
    checar('nome', nome.split(/\s+/).length >= 2 && nome.length >= 5);
    checar('whatsapp', tel.value.replace(/\D/g, '').length >= 10);
    checar('cpf', cpfValido(cpf.value));
    const email = form.elements.email.value.trim();
    checar('email', !email || /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email));
    checar('aceite', form.elements.aceite.checked);
    return erros;
  };
  form.addEventListener('input', (e) => { const c = e.target.closest('.campo'); if (c && c.classList.contains('erro')) marcar(e.target, ''); });
  form.addEventListener('change', (e) => { const c = e.target.closest('.campo'); if (c && c.classList.contains('erro')) marcar(e.target, ''); });

  const aviso = $('[data-aviso]', form);
  const sucesso = $('[data-sucesso]');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const erros = validar();
    if (erros.length) {
      aviso.hidden = false;
      aviso.textContent = erros.length === 1 ? 'Confira o campo destacado.' : `Confira os ${erros.length} campos destacados.`;
      erros[0].focus({ preventScroll: true });
      erros[0].scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    aviso.hidden = true;
    const botao = $('button[type=submit]', form);
    botao.disabled = true;
    try {
      const destino = form.dataset.endpoint;
      const dados = Object.fromEntries(new FormData(form));
      if (destino) {
        const r = await fetch(destino, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(dados) });
        if (!r.ok) throw new Error(r.status);
      } else {
        await new Promise(res => setTimeout(res, 500)); // [A DEFINIR] endereço de envio: preencher data-endpoint no <form>
      }
      const primeiro = form.elements.nome.value.trim().split(/\s+/)[0];
      $$('[data-codigo-usado]').forEach(el => { el.textContent = limpar(campoCodigo.value); });
      $$('[data-primeiro-nome]').forEach(el => { el.textContent = primeiro; });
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
