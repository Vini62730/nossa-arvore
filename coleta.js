// Tela do dono: cria o link para os familiares, recebe as respostas e aprova.
window.ArvoreColeta = {
  // Tudo o que falta, no formato da lista pública: só nomes, nunca datas.
  faltas(a, casamentos) {
    const f = {}, um = n => n.trim().split(/\s+/)[0];
    const quem = p => {
      const u = a.pais(p.id)[0], ns = u ? [u.a, u.b].filter(x => a.p.has(x)).map(x => um(a.p.get(x).n)) : [];
      if (ns.length) return 'filho(a) de ' + ns.join(' e ');
      const c = a.unioes(p.id).map(x => a.p.get(a.outro(x, p.id))).find(Boolean); return c ? 'família de ' + um(c.n) : '';
    };
    for (const p of a.p.values()) { const x = { p: p.id, n: p.n, q: quem(p) }; if (!p.b) f['b_' + p.id] = { ...x, c: 'b', o: '' }; if (a.faleceu(p) && !p.d) f['d_' + p.id] = { ...x, c: 'd', o: '' }; }
    if (casamentos) for (const u of a.u.values()) if ((u.t || 'cas') === 'cas' && !u.st && a.p.has(u.a) && a.p.has(u.b)) {
      const [x, y] = !a.pais(u.a).length && a.pais(u.b).length ? [u.b, u.a] : [u.a, u.b], p = a.p.get(x);
      f['c_' + u.id] = { p: x, n: p.n, q: quem(p), c: 'c', o: a.p.get(y).n };
    }
    return f;
  },
  // Nome que aparece no alto da página dos familiares: todas as famílias da árvore.
  tituloPublico(a) {
    const n = (window.ARVORE_FAMILIAS || []).filter(f => a.p.has(f.p)).map(f => f.nome);
    return n.length > 1 ? 'Famílias ' + n.slice(0, -1).join(', ') + ' e ' + n[n.length - 1] : a.titulo();
  },
  tela(a) {
    const { tt, bt, aviso, erro, perguntar, loja } = a, corpo = tt('div', {}, tt('p', { cls: 'mut' }, 'Abrindo…')), arvore = a.arvore();
    let info = null, respostas = [], parar = null, ocupado = false, vivo = true;
    const NOMES = { b: 'Nascimento', c: 'Casamento', d: 'Falecimento' }, CAMPO = { b: 'b', c: 'st', d: 'd' };
    const alvo = k => { const id = k.slice(2), x = (k[0] === 'c' ? a.u : a.p).get(id); return x && { tipo: k[0], x, nome: k[0] === 'c' ? a.casal(x) : x.n }; };
    const boa = v => /^\d{4}(-\d\d(-\d\d)?)?$/.test(v);
    const fazer = async (g, ok) => { if (ocupado) return; ocupado = true; try { await g(); if (ok) aviso(ok); } catch (e) { erro(e); } ocupado = false; if (vivo) pintar(); };
    const link = () => new URL('completar.html#' + info.codigo, location.href.split('#')[0]).href;
    const pendentes = () => new Set(respostas.flatMap(r => Object.keys(r.d || {})));
    const lista = c => { const f = this.faltas(a, c), p = pendentes(); for (const k of p) delete f[k]; return f; };

    async function aceitar(rs) {
      const novos = new Map(), sobra = [];
      for (const r of rs) for (const [k, v] of Object.entries(r.d || {})) {
        const t = alvo(k); if (!t || !boa(v)) continue;
        const tipo = t.tipo === 'c' ? 'u' : 'p', id = t.x.id, y = novos.get(tipo + id) || { t: tipo, id, v: { ...t.x } };
        if (y.v[CAMPO[t.tipo]]) { sobra.push(t.nome); continue; }
        y.v[CAMPO[t.tipo]] = v; novos.set(tipo + id, y);
      }
      if (novos.size && !await a.gravar([...novos.values()])) return;
      await loja.tirar(info.codigo, rs.map(r => r.id), {});
      if (sobra.length) aviso('Mantive as datas que já estavam na árvore: ' + sobra.join(', ') + '.');
    }
    const recusar = rs => { const f = info.aberta ? this.faltas(a, true) : {}, volta = {}; for (const r of rs) for (const k of Object.keys(r.d || {})) if (f[k]) volta[k] = f[k]; return loja.tirar(info.codigo, rs.map(r => r.id), volta); };

    const cartao = r => {
      const quando = r.em ? new Date(r.em).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }) : 'agora', ass = tt('small', {}, `Enviado por ${r.por}, ${quando}`);
      if (r.tipo === 'sugestao') return tt('div', { cls: 'card resp' }, tt('b', {}, r.texto.startsWith('Pessoa que falta: ') ? 'Pessoa que falta na árvore' : 'Sugestão ou correção'), tt('p', { cls: 'txt' }, r.texto), ass, tt('div', { cls: 'row' }, bt('Já resolvi, tirar da lista', () => fazer(() => loja.tirar(info.codigo, [r.id], {}), 'Mensagem retirada.'))));
      const ls = Object.entries(r.d).map(([k, v]) => {
        const t = alvo(k); let al = '';
        if (!t) al = 'Esta pessoa ou união não está mais na árvore.'; else if (!boa(v)) al = 'Data inválida.';
        else if (t.x[CAMPO[t.tipo]]) al = 'A árvore já tem ' + a.data(t.x[CAMPO[t.tipo]]) + '. Aceitar mantém a que já está.';
        else if (t.tipo === 'd' && (t.x.b || r.d['b_' + t.x.id] || '').replace('~', '').slice(0, 4) > v.slice(0, 4)) al = 'Está antes do nascimento.';
        else if (t.tipo === 'b' && t.x.d && t.x.d.replace('~', '').slice(0, 4) < v.slice(0, 4)) al = 'Está depois do falecimento.';
        return tt('p', {}, tt('b', {}, t ? t.nome : 'Não encontrado'), `: ${NOMES[k[0]] || ''} em `, tt('b', {}, boa(v) ? a.data(v) : String(v).slice(0, 20)), al && tt('small', { cls: 'alerta' }, ' ' + al));
      });
      return tt('div', { cls: 'card resp' }, ls, ass, tt('div', { cls: 'row' }, bt('Aceitar', () => fazer(() => aceitar([r])), 'pri'), bt('Recusar', () => fazer(() => recusar([r]), 'Recusado. O nome voltou para a lista.'))));
    };

    const pintar = () => {
      if (!vivo) return;
      const cas = a.caixa('Pedir também as datas de casamento', info && info.casamentos !== undefined ? info.casamentos : true), n = Object.keys(this.faltas(a, true)).length;
      const criar = () => bt('Criar link', () => fazer(async () => { info = await loja.criar(arvore, { titulo: this.tituloPublico(a), casamentos: cas.box.checked, f: this.faltas(a, cas.box.checked) }); ouvir(); }, 'Link criado.'), 'pri');
      const datas = respostas.filter(r => r.tipo === 'datas'), out = [];
      if (!info || !info.codigo) out.push(tt('div', { cls: 'card' }, tt('h3', {}, 'Criar o link'), tt('p', {}, `Faltam ${n} datas na árvore. O link abre sem login, e quem abrir vê os nomes completos, de quem a pessoa é filha e o que falta. Nenhuma data aparece.`), cas, tt('div', { cls: 'row' }, criar())));
      else if (!info.aberta) out.push(tt('div', { cls: 'card' }, tt('h3', {}, 'O link está fechado'), tt('p', {}, respostas.length ? 'Resolva as respostas abaixo antes de criar outro link.' : 'Ninguém mais consegue abrir o link antigo. Você pode criar outro.'), !respostas.length && cas, !respostas.length && tt('div', { cls: 'row' }, criar())));
      else {
        const campo = tt('input', { type: 'text', value: link(), readOnly: true, 'aria-label': 'Link para os familiares', onclick: () => campo.select() }), msg = `Oi, família! Estou montando a nossa árvore genealógica e preciso de ajuda com algumas datas. Procure o seu nome e o de quem você conhece e preencha o que souber. Não precisa de senha: ${link()}`;
        const faltam = Object.keys(info.f || {}).length;
        out.push(tt('div', { cls: 'card' }, tt('h3', {}, 'Link para os familiares'), campo,
          tt('div', { cls: 'row' }, bt('Copiar link', async () => { try { await navigator.clipboard.writeText(link()); aviso('Link copiado.'); } catch { campo.select(); aviso('Copie o texto selecionado.'); } }, 'pri'), tt('a', { cls: 'b', href: 'https://wa.me/?text=' + encodeURIComponent(msg), target: '_blank', rel: 'noopener noreferrer' }, 'Enviar no WhatsApp'), tt('a', { cls: 'b', href: link(), target: '_blank', rel: 'noopener noreferrer' }, 'Ver a página')),
          tt('p', {}, faltam === 1 ? 'Ainda falta 1 data na lista.' : `Ainda faltam ${faltam} datas na lista.`), tt('p', { cls: 'mut' }, 'Quem tiver o link vê os nomes da lista. Feche o link quando terminar.'), cas,
          tt('div', { cls: 'row' }, bt('Atualizar a lista', () => fazer(async () => { const f = lista(cas.box.checked); await loja.atualizar(info.codigo, { f, casamentos: cas.box.checked, titulo: this.tituloPublico(a) }); }, 'Lista atualizada com o que falta agora.')),
            bt('Fechar o link', async () => { if (await perguntar('Fechar o link?', 'A página deixa de abrir na hora e os nomes saem dela. As respostas que já chegaram continuam aqui.', 'Fechar o link')) fazer(() => loja.atualizar(info.codigo, { aberta: false, f: {} }), 'Link fechado.'); }, 'danger'))));
      }
      if (info && info.codigo) out.push(tt('h2', {}, respostas.length ? `Para você conferir (${respostas.length})` : 'Para você conferir'), respostas.length ? null : tt('p', { cls: 'mut' }, 'Nenhuma resposta esperando.'),
        datas.length > 1 && tt('div', { cls: 'row' }, bt(`Aceitar todas as datas (${datas.length})`, async () => { if (await perguntar('Aceitar todas?', 'As datas entram na árvore como foram enviadas. Confira antes a lista abaixo.', 'Aceitar todas', 'pri')) fazer(() => aceitar(datas)); }),
          bt('Recusar todas as datas', async () => { if (await perguntar('Recusar todas?', 'As datas enviadas são apagadas e os nomes voltam para a lista.', 'Recusar todas')) fazer(() => recusar(datas), 'Recusadas.'); })), respostas.map(cartao));
      a.trocar(corpo, out);
    };
    const ouvir = () => { if (parar) parar(); parar = loja.ouvir(info.codigo, x => { if (x.info) info = { ...info, ...x.info }; if (x.respostas) respostas = x.respostas.sort((p, q) => (q.em || 9e15) - (p.em || 9e15)); if (!ocupado) pintar(); }, erro); };
    if (!loja) a.trocar(corpo, tt('p', {}, 'Esta função só existe no site publicado.'));
    else loja.info(arvore).then(i => { if (!vivo) return; info = i; if (i && i.codigo) ouvir(); pintar(); }).catch(e => a.trocar(corpo, tt('div', { cls: 'card' }, tt('p', {}, e.code === 'permission-denied' ? 'As regras do Firebase ainda são as da versão anterior. Publique as novas e abra esta tela de novo.' : 'Não consegui abrir. Confira a internet e tente de novo.'))));
    return { nos: [tt('h1', {}, 'Pedir datas à família'), tt('p', {}, 'Envie um link no WhatsApp. Cada pessoa completa o que sabe, sem login, e você confere antes de entrar na árvore.'), corpo], parar: () => { vivo = false; if (parar) parar(); } };
  },
};
