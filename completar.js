// Página aberta para os familiares. Lê só a lista do que falta e envia respostas; nunca lê datas.
(() => {
  const $ = s => document.querySelector(s), C = window.ARVORE_CONFIG || {}, codigo = location.hash.slice(1);
  const base = `projects/${C.projectId}/databases/(default)/documents`, url = 'https://firestore.googleapis.com/v1/';
  const chave = 'key=' + encodeURIComponent(C.apiKey || '');
  const el = (t, p = {}, ...f) => { const n = document.createElement(t); for (const [k, v] of Object.entries(p)) k === 'cls' ? n.className = v : k.startsWith('on') ? n.addEventListener(k.slice(2), v) : k in n ? n[k] = v : n.setAttribute(k, v); n.append(...f.filter(x => x != null)); return n; };
  const semAcento = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const NOMES = { b: 'Nascimento', c: 'Casamento', d: 'Falecimento' }, POR_VEZ = 60;
  let pessoas = [], mostrar = POR_VEZ, relogio;
  const guardado = { ler() { try { return localStorage.quemAjuda || ''; } catch { return ''; } }, por(v) { try { localStorage.quemAjuda = v; } catch { /* sem armazenamento */ } } };
  const recado = t => { $('#toast').textContent = t; $('#toast').hidden = false; clearTimeout(relogio); relogio = setTimeout(() => $('#toast').hidden = true, 6000); };
  const novoId = () => Array.from(crypto.getRandomValues(new Uint8Array(20)), x => 'abcdefghijkmnpqrstuvwxyz23456789'[x % 32]).join('');

  // Aceita 12/03/1950, 03/1950 ou 1950. Devolve null se não for uma data possível.
  function data(t) {
    t = t.trim(); const m = t.match(/^(?:(?:(\d{1,2})[\/.\-])?(\d{1,2})[\/.\-])?(\d{4})$/); if (!m) return null;
    const [d, me, a] = [m[1], m[2], m[3]].map(x => x && +x), hoje = new Date(), dois = n => String(n).padStart(2, '0');
    if (a < 1700 || (me !== undefined && (me < 1 || me > 12)) || (d !== undefined && (d < 1 || d > new Date(a, me, 0).getDate())) || new Date(a, (me || 1) - 1, d || 1) > hoje) return null;
    return a + (me ? '-' + dois(me) : '') + (d ? '-' + dois(d) : '');
  }
  const bonita = v => v.split('-').reverse().join('/');

  async function gravar(resposta, tirar) {
    const id = novoId(), S = v => ({ stringValue: v });
    const writes = [{
      update: { name: `${base}/coleta/${codigo}/respostas/${id}`, fields: { tipo: S(tirar ? 'datas' : 'sugestao'), por: S(resposta.por), texto: S(resposta.texto || ''), d: { mapValue: { fields: Object.fromEntries(Object.entries(resposta.d || {}).map(([k, v]) => [k, S(v)])) } } } },
      currentDocument: { exists: false }, updateTransforms: [{ fieldPath: 'em', setToServerValue: 'REQUEST_TIME' }] }];
    if (tirar) writes.push({ update: { name: `${base}/coleta/${codigo}`, fields: { ultima: S(id) } }, updateMask: { fieldPaths: ['ultima', ...tirar.map(k => 'f.' + k)] }, currentDocument: { exists: true } });
    const r = await fetch(`${url}${base}:commit?${chave}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ writes }) });
    if (!r.ok) throw Object.assign(new Error('envio'), { status: r.status });
  }

  async function carregar() {
    if (!/^[a-z0-9]{20,40}$/.test(codigo)) return fechado('Este link está incompleto. Peça para enviarem de novo.');
    let r; try { r = await fetch(`${url}${base}/coleta/${codigo}?${chave}`, { cache: 'no-store' }); } catch { return fechado('Não consegui abrir a lista. Confira a internet e atualize a página.'); }
    if (r.status === 429) return fechado('Muita gente abriu a lista hoje. Tente de novo amanhã.');
    if (!r.ok) return fechado('Este link não está mais aberto. Fale com quem enviou.');
    const doc = (await r.json()).fields || {}, por = new Map();
    for (const [k, v] of Object.entries((doc.f && doc.f.mapValue.fields) || {})) {
      const x = v.mapValue.fields, id = x.p.stringValue, t = c => (x[c] && x[c].stringValue) || '';
      if (!por.has(id)) por.set(id, { id, n: t('n'), q: t('q'), campos: [] });
      por.get(id).campos.push({ k, c: t('c'), o: t('o') });
    }
    pessoas = [...por.values()].sort((a, b) => a.n.localeCompare(b.n, 'pt-BR') || a.q.localeCompare(b.q, 'pt-BR'));
    pessoas.forEach(p => p.s = semAcento(p.n + ' ' + p.q));
    $('#titulo').textContent = doc.titulo ? doc.titulo.stringValue : '';
    $('#topo').hidden = $('#intro').hidden = false;
    desenhar();
  }
  function fechado(t) { $('#aviso').textContent = t; $('#aviso').hidden = false; $('#lista').replaceChildren(); $('#cab').hidden = true; }

  function desenhar() {
    const ps = semAcento($('#busca').value).split(/\s+/).filter(Boolean), achados = pessoas.filter(p => ps.every(x => p.s.includes(x)));
    $('#conta').textContent = pessoas.length === 1 ? 'Falta completar 1 pessoa.' : `Falta completar ${pessoas.length} pessoas.`;
    $('#lista').replaceChildren(...achados.slice(0, mostrar).map(linha));
    $('#cab').hidden = !achados.length;
    $('#aviso').hidden = false;
    $('#aviso').replaceChildren(!pessoas.length ? 'Tudo completo. Obrigado a todos!' : !achados.length ? 'Ninguém com esse nome está na lista. Ou os dados já foram enviados, ou o nome está escrito de outro jeito.' :
      achados.length > mostrar ? el('button', { cls: 'b', type: 'button', onclick: () => { mostrar += POR_VEZ; desenhar(); } }, `Mostrar mais (${achados.length - mostrar})`) : '');
  }

  function linha(p) {
    if (p.no) return p.no;
    const entradas = [], msg = el('div', { cls: 'msg', hidden: true, role: 'alert' });
    const celula = c => {
      const cs = p.campos.filter(x => x.c === c); if (!cs.length) return el('div', { cls: 'vazio' }, '—');
      return el('div', { cls: 'campo' }, ...cs.flatMap(x => {
        const i = el('input', { type: 'text', inputMode: 'numeric', maxLength: 10, placeholder: 'dd/mm/aaaa', autocomplete: 'off', oninput: e => {
          i.classList.remove('erro'); msg.hidden = true;
          if (e.inputType && e.inputType.startsWith('insert') && i.selectionStart === i.value.length) { const n = i.value; if (/^\d{2}$/.test(n) && +n <= 31 && !/^(17|18|19|20)$/.test(n) || /^\d{2}\/\d{2}$/.test(n)) i.value = n + '/'; else if (/^\d{8}$/.test(n)) i.value = n.replace(/(..)(..)(....)/, '$1/$2/$3'); }
        } });
        i.setAttribute('aria-label', `${NOMES[c]} de ${p.n}${x.o ? ' com ' + x.o : ''}`);
        entradas.push([x, i]);
        return [el('span', {}, NOMES[c]), i, x.o ? el('small', {}, 'com ' + x.o) : null].filter(Boolean);
      }));
    };
    const bt = el('button', { cls: 'b pri', type: 'button', onclick: async () => {
      const d = {}, itens = []; let ruim = null;
      for (const [x, i] of entradas) { if (!i.value.trim()) continue; const v = data(i.value); if (!v) { i.classList.add('erro'); ruim = ruim || i; } else { d[x.k] = v; itens.push([x, v]); } }
      const erro = (t, i) => { msg.textContent = t; msg.hidden = false; if (i) i.focus(); };
      if (ruim) return erro('Confira a data. Use 12/03/1950, 03/1950 ou só 1950.', ruim);
      if (!itens.length) return erro('Escreva pelo menos uma data.', entradas[0][1]);
      const b = itens.find(x => x[0].c === 'b'), f = itens.find(x => x[0].c === 'd'); if (b && f && f[1].slice(0, 4) < b[1].slice(0, 4)) return erro('O falecimento está antes do nascimento. Confira as duas datas.', entradas[0][1]);
      const quem = $('#quem').value.trim(); if (!quem) { $('#quem').classList.add('erro'); $('#quem').scrollIntoView({ block: 'center' }); $('#quem').focus(); return recado('Antes de enviar, escreva o seu nome aqui.'); }
      if (!await conferir(p, itens)) return;
      bt.disabled = true; bt.textContent = 'Enviando…';
      try {
        await gravar({ por: quem, d }, Object.keys(d)); guardado.por(quem);
        p.campos = p.campos.filter(x => !(x.k in d)); const no = p.no; p.no = null;
        if (!p.campos.length) pessoas = pessoas.filter(x => x !== p);
        no.classList.add('foi'); setTimeout(desenhar, 420); recado('Enviado. Obrigado pela ajuda!');
      } catch (e) {
        bt.disabled = false; bt.textContent = 'Enviar';
        erro(e.status === 403 ? 'Não foi aceito. Talvez alguém já tenha enviado esta data. Atualize a página para conferir.' : e.status === 429 ? 'O limite de hoje acabou. Tente de novo amanhã.' : 'Não consegui enviar. Confira a internet e tente de novo.');
      }
    } }, 'Enviar');
    return p.no = el('div', { cls: 'linha' }, el('div', { cls: 'nome' }, el('b', {}, p.n), p.q ? el('small', {}, p.q) : null), celula('b'), celula('c'), celula('d'), el('div', {}, bt), msg);
  }

  const janela = (...f) => { const d = el('dialog', {}, ...f); d.addEventListener('close', () => d.remove()); document.body.append(d); d.showModal(); return d; };
  const conferir = (p, itens) => new Promise(ok => {
    let sim = false;
    const d = janela(el('form', { method: 'dialog' }, el('h2', {}, 'Está certo?'), el('p', {}, el('b', {}, p.n), p.q ? ', ' + p.q : ''),
      el('dl', {}, ...itens.map(([x, v]) => el('div', {}, el('dt', {}, NOMES[x.c] + (x.o ? ' com ' + x.o : '')), el('dd', {}, bonita(v))))),
      el('p', { cls: 'mut' }, 'Depois de enviar, estas datas saem da página.'),
      el('div', { cls: 'fim' }, el('button', { cls: 'b', type: 'button', onclick: () => d.close() }, 'Voltar'), el('button', { cls: 'b pri', type: 'button', onclick: () => { sim = true; d.close(); } }, 'Enviar'))));
    d.addEventListener('close', () => ok(sim));
  });
  $('#sugerir').onclick = () => {
    const texto = el('textarea', { maxLength: 1500, placeholder: 'Ex.: o nome da tia Alda está escrito errado; falta o filho mais novo do João.' }), quem = el('input', { type: 'text', maxLength: 80, value: $('#quem').value, autocomplete: 'name' }), msg = el('p', { cls: 'msg', hidden: true, role: 'alert' });
    const bt = el('button', { cls: 'b pri' }, 'Enviar');
    const d = janela(el('form', { onsubmit: async e => {
      e.preventDefault(); const erro = (t, i) => { msg.textContent = t; msg.hidden = false; if (i) { i.classList.add('erro'); i.focus(); } };
      if (!texto.value.trim()) return erro('Escreva a sua mensagem.', texto); if (!quem.value.trim()) return erro('Escreva o seu nome.', quem);
      bt.disabled = true;
      try { await gravar({ por: quem.value.trim(), texto: texto.value.trim() }); guardado.por(quem.value.trim()); $('#quem').value = quem.value.trim(); d.close(); recado('Mensagem enviada. Obrigado!'); }
      catch (x) { bt.disabled = false; erro(x.status === 403 ? 'Este link não está mais aberto.' : 'Não consegui enviar. Confira a internet e tente de novo.'); }
    } }, el('h2', {}, 'Corrigir ou sugerir'), el('p', { cls: 'mut' }, 'Diga de quem é a informação e o que precisa mudar. Só quem cuida da árvore vai ler.'), el('label', { cls: 'f' }, el('span', {}, 'Mensagem'), texto), el('label', { cls: 'f' }, el('span', {}, 'Seu nome'), quem), msg,
      el('div', { cls: 'fim' }, el('button', { cls: 'b', type: 'button', onclick: () => d.close() }, 'Cancelar'), bt)));
    texto.focus();
  };
  $('#falta').onclick = () => {
    const campo = (rotulo, dica, max, p = {}) => { const i = el('input', { type: 'text', maxLength: max, placeholder: dica, autocomplete: 'off', oninput: () => i.classList.remove('erro'), ...p }); return { i, rotulo, no: el('label', { cls: 'f' }, el('span', {}, rotulo), i) }; };
    const nome = campo('Nome completo de quem falta', '', 120), pais = campo('Filho(a) de quem?', 'Nome do pai e da mãe', 200), par = campo('Casado(a) com (se souber)', '', 120), nasc = campo('Nascimento', 'dd/mm/aaaa', 10), fal = campo('Falecimento', 'se for o caso', 10), obs = campo('Mais alguma coisa? (opcional)', 'Ex.: nomes dos filhos', 500), quem = campo('Seu nome', '', 80, { value: $('#quem').value, autocomplete: 'name' });
    const msg = el('p', { cls: 'msg', hidden: true, role: 'alert' }), bt = el('button', { cls: 'b pri' }, 'Enviar'), v = c => c.i.value.trim();
    const d = janela(el('form', { onsubmit: async e => {
      e.preventDefault(); const erro = (t, c) => { msg.textContent = t; msg.hidden = false; if (c) { c.i.classList.add('erro'); c.i.focus(); } };
      msg.hidden = true;
      if (!v(nome)) return erro('Escreva o nome da pessoa.', nome);
      if (!v(pais) && !v(par)) return erro('Diga de quem a pessoa é filha ou com quem é casada, para acharmos o lugar dela.', pais);
      for (const c of [nasc, fal]) if (v(c) && !data(v(c))) return erro('Confira a data. Use 12/03/1950, 03/1950 ou só 1950.', c);
      if (!v(quem)) return erro('Escreva o seu nome.', quem);
      const linhas = ['Pessoa que falta: ' + v(nome), v(pais) && 'Filho(a) de: ' + v(pais), v(par) && 'Casado(a) com: ' + v(par), v(nasc) && 'Nascimento: ' + bonita(data(v(nasc))), v(fal) && 'Falecimento: ' + bonita(data(v(fal))), v(obs) && 'Observação: ' + v(obs)].filter(Boolean);
      bt.disabled = true;
      try { await gravar({ por: v(quem), texto: linhas.join('\n') }); guardado.por(v(quem)); $('#quem').value = v(quem); d.close(); recado('Enviado. Obrigado! A pessoa entra na árvore depois da conferência.'); }
      catch (x) { bt.disabled = false; erro(x.status === 403 ? 'Este link não está mais aberto.' : 'Não consegui enviar. Confira a internet e tente de novo.'); }
    } }, el('h2', {}, 'Adicionar quem falta'), el('p', { cls: 'mut' }, 'Envie uma pessoa de cada vez. Esta página só lista quem tem datas faltando, então a pessoa pode já estar na árvore. Na dúvida, envie.'), nome.no, pais.no, par.no, el('div', { cls: 'dois' }, nasc.no, fal.no), obs.no, quem.no, msg,
      el('div', { cls: 'fim' }, el('button', { cls: 'b', type: 'button', onclick: () => d.close() }, 'Cancelar'), bt)));
    nome.i.focus();
  };
  $('#quem').value = guardado.ler();
  $('#quem').oninput = () => $('#quem').classList.remove('erro');
  $('#busca').oninput = () => { mostrar = POR_VEZ; desenhar(); };
  addEventListener('hashchange', () => location.reload());
  carregar();
})();
