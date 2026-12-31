// Modelos E (lista em uma folha A4) e F (caderno A4) do PDF.
// Só calcula onde cada texto e linha ficam; quem desenha é o arvore.js.
window.ArvoreA4 = (() => {
  const PW = 595.28, PH = 841.89, TINTA = '#2b2a24', CINZA = '#5f5d50', VERDE = '#24503d', AVISO = '#8a6d1c';
  const CORES = ['#2f6b4f', '#a3541f', '#2d5f86', '#7a3f6d', '#a03a4a', '#8a6d1c', '#1f6f78', '#5b4a9c', '#a8327a', '#5b7d1a', '#1b3a6b', '#6a1b4d', '#455a64'], NEUTRA = '#6b5c4d';
  const sup = n => ['', '¹', '²', '³'][n] || '(' + n + ')';
  const clara = (c, q) => '#' + [1, 3, 5].map(i => Math.round(255 - (255 - parseInt(c.slice(i, i + 2), 16)) * q).toString(16).padStart(2, '0')).join('');

  function gerar(o) {
    // o: raiz, tipo ('E' ou 'F'), titulo, data, limite, unioes(id), filhos(uniao), pessoa(id), outro(uniao, id), vida(pessoa), largura(texto, negrito) em corpo 1
    const vistos = new Set(o.vistos || []), ini = o.inicio || 0, medidas = new Map();
    const larg = (s, corpo, b) => { const k = (b ? 'n' : 'c') + s; if (!medidas.has(k)) medidas.set(k, o.largura(s, b)); return medidas.get(k) * corpo; };
    let total = 0, geracoes = 0;
    const conta = (id, g) => { if (id && !vistos.has(id)) { vistos.add(id); total++; } geracoes = Math.max(geracoes, g); };
    const montar = (id, g, marca, so) => {
      const p = o.pessoa(id), rep = vistos.has(id);
      conta(id, g);
      const us = rep ? [] : o.unioes(id).filter(u => !so || u.id === so);
      const no = { id, n: p.n, vida: o.vida(p), marca, rep, us: [], k: [] };
      us.forEach((u, i) => {
        const c = o.pessoa(o.outro(u, id));
        if (c) conta(c.id, g);
        no.us.push({ n: c && c.n, vida: c && o.vida(c), num: us.length > 1 ? i + 1 : 0, rel: (u.t || 'cas') !== 'cas', fim: u.end === 'div' ? ' (div.)' : u.end === 'sep' ? ' (sep.)' : '' });
      });
      if (g < o.limite) us.forEach((u, i) => o.filhos(u).forEach(f => no.k.push(montar(f.id, g + 1, us.length < 2 ? null : no.us[i].n ? sup(i + 1) : 'sem', null))));
      return no;
    };
    let raiz;
    if (o.raiz.u) { const u = o.raiz.uniao; raiz = montar(u.a || u.b, 1, null, u.id); } else raiz = montar(o.raiz.p, 1, null, null);

    // Enquanto houver um filho só com família própria, ele entra no alto, junto dos pais.
    const topo = [raiz];
    // O mesmo vale quando só um dos filhos tem descendentes: os irmãos dele vão para uma linha à parte, e cada ramo abaixo ganha a sua cor.
    const irmaos = [];
    for (;;) {
      const u = topo[topo.length - 1], cf = u.k.filter(k => k.k.length); if (cf.length !== 1) break;
      const so = u.k.filter(k => k !== cf[0]); if (so.length) irmaos.push({ de: u.n, so });
      topo.push(cf[0]);
    }
    const base = topo[topo.length - 1], ramos = base.k;
    let c = 0;
    ramos.forEach(r => { r.cor = r.k.length ? CORES[c++ % CORES.length] : NEUTRA; });
    const gente = r => (r.rep ? 0 : 1) + r.us.filter(u => u.n).length + r.k.reduce((s, k) => s + gente(k), 0);

    // Texto corrido com quebra de linha
    const pedacosUniao = (no, cor, supCor) => no.us.filter(u => u.n).flatMap(u => [
      ...(u.num ? [{ s: ' ' + sup(u.num), f: supCor || cor, b: 1 }] : []),
      { s: (u.num ? '' : ' ') + (u.rel ? '~ ' : '+ ') + u.n + (u.vida ? ' ' + u.vida : '') + u.fim, f: cor }]);
    const pedacos = (no, cor, negrito, corUniao, supCor) => [
      { s: no.n, f: cor, b: negrito },
      ...(no.marca && no.marca !== 'sem' ? [{ s: no.marca, f: supCor || cor, b: 1 }] : []),
      ...(no.vida ? [{ s: ' ' + no.vida, f: corUniao }] : []),
      ...(no.marca === 'sem' ? [{ s: ' outro genitor não informado', f: AVISO }] : []),
      ...(no.rep ? [{ s: ' já aparece na árvore', f: AVISO }] : []),
      ...pedacosUniao(no, corUniao, supCor)];
    const quebrar = (ps, corpo, max) => {
      const linhas = [[]]; let x = 0;
      for (const p of ps) for (const t of p.s.match(/\s+|[^\s]+/g) || []) {
        const w = larg(t, corpo, p.b), vazio = !t.trim(), l = linhas[linhas.length - 1];
        if (vazio && !l.length) continue;
        if (!vazio && x + w > max && l.length) { linhas.push([{ x: 0, s: t, p }]); x = w; continue; }
        const u = l[l.length - 1];
        if (u && u.p === p) u.s += t; else if (!vazio) l.push({ x, s: t, p });
        x += w;
      }
      return linhas;
    };
    const escrever = (pg, linhas, x, y, corpo, alt) => linhas.forEach((l, i) => l.forEach(t => t.s.trim() && pg.push({ k: 't', x: x + t.x, y: y + i * alt + corpo * .8, s: t.s.replace(/\s+$/, ''), size: corpo, bold: t.p.b ? 1 : 0, fill: t.p.f, anchor: 'start' })));
    const larguraDe = (ps, corpo) => ps.reduce((s, p) => s + larg(p.s, corpo, p.b), 0);
    const ret = (pg, x, y, w, h, fill, r = 3, stroke) => pg.push({ k: 'r', x, y, w, h, r, fill, stroke });
    const traco = (pg, pts, cor, w = .6) => pg.push({ k: 'p', pts, stroke: cor, w });

    // Uma linha da lista por pessoa, com as guias que ligam pais e filhos
    const listar = (no, cor, nivel, guias, saida) => {
      saida.push({ no, cor, nivel, guias });
      const antes = guias.length ? [...guias.slice(0, -1), guias[guias.length - 1] === 't' ? 'v' : 'n'] : [];
      no.k.forEach((k, i) => listar(k, cor, nivel + 1, [...antes, i < no.k.length - 1 ? 't' : 'l'], saida));
      return saida;
    };
    const medir = (r, e, w) => {
      const caixa = r.nivel === e.caixa, corpo = caixa ? e.corpo * e.maior : e.corpo, alt = corpo * 1.18, gx = r.guias.length * e.passo;
      const cheia = caixa && e.cheia, cor = cheia ? '#ffffff' : r.nivel === 2 ? r.cor : TINTA;
      const linhas = quebrar(pedacos(r.no, cor, r.nivel <= 3 ? 1 : 0, cheia ? '#ffffff' : CINZA, cheia ? '#ffffff' : r.cor), corpo, w - gx - (caixa ? e.corpo * .9 : 0));
      return { ...r, caixa, cheia, corpo, alt, gx, linhas, antes: caixa ? e.corpo * (r.no.k.length || r.solto === false ? .75 : .4) : 0, h: linhas.length * alt + (caixa ? e.corpo * .4 : e.folga) };
    };
    const porLinha = (pg, r, e, x, y, w) => {
      if (r.caixa) {
        ret(pg, x, y, w, r.h, r.cheia ? r.cor : clara(r.cor, .13), 2.5);
        if (!r.cheia) ret(pg, x, y, 2.4, r.h, r.cor, .6);
        escrever(pg, r.linhas, x + e.corpo * .55, y + e.corpo * .2 + r.corpo * .06, r.corpo, r.alt); return;
      }
      const meio = y + e.folga / 2 + r.corpo * .58;
      r.guias.forEach((g, i) => {
        const gx = x + (i + .4) * e.passo;
        if (g === 'v' || g === 't') traco(pg, [[gx, y], [gx, y + r.h]], r.cor);
        if (g === 'l') traco(pg, [[gx, y], [gx, meio]], r.cor);
        if (g === 't' || g === 'l') traco(pg, [[gx, meio], [gx + e.passo * .45, meio]], r.cor);
      });
      escrever(pg, r.linhas, x + r.gx, y + e.folga / 2 + r.corpo * .06, r.corpo, r.alt);
    };
    // Enche uma coluna a partir da linha i e devolve onde parou
    const encher = (rs, i, h) => {
      let y = 0; const lugar = [];
      while (i < rs.length) {
        const r = rs[i], a = lugar.length ? r.antes : 0, prox = rs[i + 1], junto = r.caixa && prox && !prox.caixa ? prox.h : 0;
        if (y + a + r.h + junto > h + .01 && (y + a + r.h > h + .01 || lugar.length)) break;
        y += a; lugar.push([r, y]); y += r.h; i++;
      }
      return { i, lugar, y };
    };

    // Casais do alto
    const caixas = maior => topo.map((n, i) => {
      const ult = i === topo.length - 1, corpo = maior * (ult ? 1 : .88), cor = ult ? '#ffffff' : TINTA;
      const ps = [{ s: n.n, f: cor, b: 1 }, ...(n.vida ? [{ s: ' ' + n.vida, f: cor }] : [])];
      n.us.filter(u => u.n).forEach(u => ps.push({ s: u.rel ? '  ~  ' : '  +  ', f: '#c9a75a', b: 1 }, { s: u.n, f: cor, b: 1 }, { s: (u.vida ? ' ' + u.vida : '') + u.fim, f: cor }));
      return { ps, corpo, ult, w: larguraDe(ps, corpo) + corpo * 2 };
    });
    const alturaTopo = cs => cs.reduce((s, b) => s + b.corpo * 1.9, 0) + (cs.length - 1) * cs[0].corpo * .8;
    const porTopo = (pg, cs, cx, y, max) => cs.forEach((b, i) => {
      const f = Math.min(1, max / b.w), corpo = b.corpo * f, w = b.w * f, h = b.corpo * 1.9;
      ret(pg, cx - w / 2, y, w, h, b.ult ? VERDE : '#f3ead6', 5, b.ult ? undefined : '#d9c48f');
      escrever(pg, quebrar(b.ps, corpo, 1e9), cx - w / 2 + corpo, y + (h - corpo) / 2 + corpo * .02, corpo, corpo);
      y += h;
      if (i < cs.length - 1) { traco(pg, [[cx, y], [cx, y + cs[0].corpo * .8]], NEUTRA, .8); y += cs[0].corpo * .8; }
    });

    // Abaixo dos casais: quantos descendentes há em cada geração e os irmãos sem descendentes registrados
    const cont = o.contagem && o.contagem.itens.length ? o.contagem : null;
    const linhasIrmaos = (corpo, w) => irmaos.flatMap(z => quebrar([{ s: `Outros filhos de ${z.de}, sem filhos registrados: `, b: 1, f: CINZA }, ...z.so.flatMap((n, q) => [...pedacos(n, TINTA, 0, CINZA, CINZA), { s: q < z.so.length - 1 ? ' · ' : '', f: CINZA }])], corpo, w));
    const porExtras = (pg, x, y, w, corpo, grande) => {
      if (cont && grande) {
        const n = cont.itens.length, v = 6, cw = Math.min(82, (w - (n - 1) * v) / n), tw = n * cw + (n - 1) * v, x0 = x + (w - tw) / 2, tit = `Descendentes de ${cont.nome}`;
        if (pg) {
          pg.push({ k: 't', x: x + w / 2, y: y + 10, s: tit, size: Math.min(10.5, 10.5 * w / larg(tit, 10.5, 1)), bold: 1, fill: VERDE });
          cont.itens.forEach(([r, q], k) => { const xx = x0 + k * (cw + v); ret(pg, xx, y + 17, cw, 38, '#eef3e8', 4, '#c9d6bf'); pg.push({ k: 't', x: xx + cw / 2, y: y + 35, s: String(q), size: 16, bold: 1, fill: VERDE }, { k: 't', x: xx + cw / 2, y: y + 48, s: r, size: Math.min(9, 9 * (cw - 6) / larg(r, 9)), fill: CINZA }); });
        }
        y += 65;
      } else if (cont) {
        const q = quebrar([{ s: `Descendentes de ${cont.nome}: `, b: 1, f: VERDE }, ...cont.itens.flatMap(([r, c], k) => [{ s: `${r} ${c}`, f: TINTA }, { s: k < cont.itens.length - 1 ? ' · ' : '.', f: CINZA }])], corpo, w);
        if (pg) escrever(pg, q, x, y, corpo, corpo * 1.3); y += q.length * corpo * 1.3 + 2;
      }
      const li = linhasIrmaos(corpo, w); if (li.length) { if (pg) escrever(pg, li, x, y, corpo, corpo * 1.3); y += li.length * corpo * 1.3 + 4; }
      return y;
    };

    // Legenda
    const chefe = base.n.split(' ')[0], comFilhos = ramos.filter(r => r.k.length);
    const legenda = [
      [{ s: 'Cores: ', b: 1, f: TINTA }, { s: `cada cor é o ramo de um dos filhos de ${chefe}. `, f: CINZA }, ...comFilhos.flatMap((r, i) => [{ s: r.n.split(' ')[0], b: 1, f: r.cor }, { s: i < comFilhos.length - 1 ? ', ' : '.', f: CINZA }])],
      [{ s: 'Letras: ', b: 1, f: TINTA }, { s: 'faixa colorida', b: 1, f: VERDE }, { s: `, filhos de ${chefe}; `, f: CINZA }, { s: 'negrito colorido', b: 1, f: VERDE }, { s: ', netos; ', f: CINZA }, { s: 'negrito preto', b: 1, f: TINTA }, { s: ', bisnetos; ', f: CINZA }, { s: 'preto comum', f: TINTA }, { s: ', gerações seguintes; cinza, cônjuges e companheiros.', f: CINZA }],
      [{ s: 'Sinais: ', b: 1, f: TINTA }, { s: '† falecido(a)  ·  + casamento  ·  ~ relacionamento ou união estável  ·  (div.) divorciados  ·  (sep.) separados  ·  ¹ ² ³ de qual união é cada filho(a).', f: CINZA }]];
    const porLegenda = (pg, x, y, w, corpo) => { for (const l of legenda) { const q = quebrar(l, corpo, w); if (pg) escrever(pg, q, x, y, corpo, corpo * 1.25); y += q.length * corpo * 1.25 + corpo * .25; } return y; };
    const resumo = `${o.parte ? o.parte + ' · ' : ''}${total} ${total === 1 ? 'pessoa' : 'pessoas'} em ${geracoes} ${geracoes === 1 ? 'geração' : 'gerações'}`;

    if (o.tipo === 'E') {
      const pg = [], M = 22, W = PW - 2 * M, cs = caixas(9.5), ht = alturaTopo(cs), lt = larg(o.titulo, 19, 1), lc = Math.max(...cs.map(b => b.w)), lado = lt + lc + 20 <= W;
      pg.push({ k: 't', x: M, y: M + 16, s: o.titulo, size: Math.min(19, 19 * W / lt), bold: 1, fill: VERDE, anchor: 'start' }, { k: 't', x: M, y: M + 29, s: resumo + ' · ' + o.data, size: 8, fill: CINZA, anchor: 'start' });
      const yt = lado ? M : M + 38; porTopo(pg, cs, lado ? PW - M - lc / 2 : PW / 2, yt, W);
      const yx = Math.max(M + 36, yt + ht) + 7, y0 = porExtras(pg, M, yx, W, 7.4, false) + (cont || irmaos.length ? 4 : 2), hl = porLegenda(null, 0, 0, W, 6.6), y1 = PH - M - hl - 4;
      let melhor = null;
      const itens = ramos.flatMap(r => listar(r, r.cor, 1, [], []));
      for (const n of [2, 3, 4, 5]) for (let corpo = 11; corpo >= 3; corpo -= .1) {
        if (melhor && corpo <= melhor.e.corpo) break;
        const e = { corpo, passo: corpo * .95, folga: corpo * .06, caixa: 1, maior: 1.02, cheia: 1 }, w = (W - (n - 1) * 9) / n, rs = itens.map(r => medir(r, e, w));
        let i = 0; const cols = [];
        for (let k = 0; k < n && i < rs.length; k++) { const c = encher(rs, i, y1 - y0); if (c.i === i) break; cols.push(c.lugar); i = c.i; }
        if (i >= rs.length) { melhor = { e, w, cols }; break; }
      }
      if (melhor) melhor.cols.forEach((col, k) => {
        const x = M + k * (melhor.w + 9);
        if (k) traco(pg, [[x - 4.5, y0], [x - 4.5, y1]], '#e2e6dc', .5);
        col.forEach(([r, y]) => porLinha(pg, r, melhor.e, x, y0 + y, melhor.w));
      });
      porLegenda(pg, M, y1 + 6, W, 6.6);
      return { paginas: [pg], vistos, corpo: melhor ? melhor.e.corpo : 0, total, w: PW, h: PH };
    }

    // Caderno
    const M = 36, W = PW - 2 * M, y1 = PH - 42, paginas = [], onde = new Map(), capa = [];
    paginas.push(capa);
    const e = { corpo: 10, passo: 11, folga: 1.6, caixa: 2, maior: 1.1, cheia: 0 }, vao = 18, w = (W - vao) / 2;
    let pg = null, y = 0;
    const nova = () => { pg = []; paginas.push(pg); y = M; };
    for (const r of comFilhos) {
      const rs = r.k.flatMap(k => listar(k, r.cor, 2, [], [])).map(x => medir(x, e, w));
      const sub = quebrar(pedacosUniao(r, '#ffffff'), 11, W - 28), hb = 44 + (sub[0].length ? sub.length * 13.5 : 0) + 6;
      const arrumar = (i, h) => { const a = encher(rs, i, h), b = encher(rs, a.i, h); return { a, b, i: b.i, h: Math.max(a.y, b.y) }; };
      const equilibrar = (i, h) => { let c = arrumar(i, h); if (c.i < rs.length) return c; for (let t = 20; t < h; t += 6) { c = arrumar(i, t); const u = c.a.lugar.length && c.a.lugar[c.a.lugar.length - 1][0]; if (c.i >= rs.length && !(u && u.caixa && u.no.k.length)) return c; } return arrumar(i, h); };
      const sobra = y1 - y - 24 - hb - 12;
      if (pg && sobra > 40 && (sobra > (y1 - M) * .45 || equilibrar(0, sobra).i >= rs.length)) y += 24; else nova();
      onde.set(r, paginas.length);
      ret(pg, M, y, W, hb, r.cor, 6);
      pg.push({ k: 't', x: M + 14, y: y + 15, s: 'Ramo de', size: 9, fill: '#ffffff', anchor: 'start' });
      const nt = r.n + (r.vida ? ' ' + r.vida : ''); pg.push({ k: 't', x: M + 14, y: y + 36, s: nt, size: Math.min(21, 21 * (W - 28) / larg(nt, 21, 1)), bold: 1, fill: '#ffffff', anchor: 'start' });
      escrever(pg, sub, M + 14, y + 42, 11, 13.5);
      y += hb + 12;
      let i = 0;
      while (i < rs.length) {
        const c = equilibrar(i, y1 - y);
        if (c.i === i) { nova(); continue; }
        [c.a, c.b].forEach((col, k) => col.lugar.forEach(([l, dy]) => porLinha(pg, l, e, M + k * (w + vao), y + dy, w)));
        y += c.h; i = c.i;
        if (i < rs.length) { nova(); ret(pg, M, y, W, 20, r.cor, 4); pg.push({ k: 't', x: M + 10, y: y + 14, s: `Ramo de ${r.n} (continuação)`, size: 11, bold: 1, fill: '#ffffff', anchor: 'start' }); y += 30; }
      }
    }
    // Capa
    const f = Math.min(32, 32 * W / larg(o.titulo, 32, 1));
    capa.push({ k: 't', x: PW / 2, y: M + 28, s: o.titulo, size: f, bold: 1, fill: VERDE }, { k: 't', x: PW / 2, y: M + 46, s: resumo + ' · ' + o.data, size: 11, fill: CINZA });
    const cs = caixas(13); porTopo(capa, cs, PW / 2, M + 62, W);
    const cy0 = porExtras(capa, M, M + 62 + alturaTopo(cs) + 14, W, 9, true) + 6, hl = porLegenda(null, 0, 0, W, 8.6), fim = y1 - hl - 10, cw = (W - 24) / 3; let cy = cy0, alvo = capa, desvio = 0;
    const cartoes = corpo => ramos.map(r => {
      const tit = quebrar([{ s: r.n + (r.vida ? ' ' + r.vida : ''), b: 1, f: '#ffffff' }], corpo * 1.12, cw - 14), a = corpo * 1.22, un = quebrar(pedacosUniao(r, CINZA, r.cor), corpo, cw - 14);
      const li = r.k.length ? r.k.flatMap(k => quebrar([{ s: k.n, f: TINTA }, ...(k.marca && k.marca !== 'sem' ? [{ s: k.marca, f: r.cor, b: 1 }] : []), ...(k.vida ? [{ s: ' ' + k.vida, f: CINZA }] : [])], corpo, cw - 14)) : [[{ x: 0, s: 'Sem filhos registrados', p: { f: '#77756a' } }]];
      const ht = tit.length * corpo * 1.3 + 6, hu = un[0].length ? un.length * a + 3 : 0, hp = r.k.length ? corpo * 1.5 + 3 : 0;
      return { r, corpo, a, tit, un, li, ht, hu, hp, h: ht + hu + li.length * a + 9 + hp };
    });
    let cols;
    const caber = (teto, piso) => { for (let corpo = 10; corpo >= piso; corpo -= .25) {
      cols = [[], [], []]; const hs = [0, 0, 0];
      cartoes(corpo).forEach(q => { const k = hs.indexOf(Math.min(...hs)); cols[k].push([q, hs[k]]); hs[k] += q.h + 9; });
      if (Math.max(...hs) - 9 <= teto) return true;
    } return false; };
    // Se os ramos não couberem na capa com letra boa de ler, eles ganham uma página só para eles
    if (!caber(fim - cy, 8)) { alvo = []; desvio = 1; cy = M + 40; paginas.splice(1, 0, alvo); alvo.push({ k: 't', x: PW / 2, y: M + 20, s: 'Os ramos da família', size: 20, bold: 1, fill: VERDE }); caber(y1 - cy, 4); }
    cols.forEach((col, k) => col.forEach(([q, dy]) => {
      const x = M + k * (cw + 12), yy = cy + dy, r = q.r;
      ret(alvo, x, yy, cw, q.h, '#fffefb', 5, r.cor); ret(alvo, x, yy, cw, q.ht, r.cor, 5);
      escrever(alvo, q.tit, x + 7, yy + 3, q.corpo * 1.12, q.corpo * 1.3);
      let t = yy + q.ht + 4; if (q.hu) { escrever(alvo, q.un, x + 7, t, q.corpo, q.a); t += q.hu; }
      escrever(alvo, q.li, x + 7, t, q.corpo, q.a); t += q.li.length * q.a + 5;
      if (q.hp) { traco(alvo, [[x, t], [x + cw, t]], '#d3dacd'); alvo.push({ k: 't', x: x + 7, y: t + q.corpo * 1.12 + 1, s: `${gente(r)} pessoas neste ramo · página ${onde.get(r) + ini + desvio}`, size: q.corpo * .9, bold: 1, fill: r.cor, anchor: 'start' }); }
    }));
    porLegenda(capa, M, fim + 10, W, 8.6);
    paginas.forEach((p, i) => p.push({ k: 't', x: M, y: PH - 20, s: o.titulo, size: 8, fill: '#77756a', anchor: 'start' }, { k: 't', x: PW - M - 12, y: PH - 20, s: String(i + 1 + ini), size: 9, bold: 1, fill: '#77756a', anchor: 'start' }));
    return { paginas, vistos, corpo: 10, total, w: PW, h: PH };
  }
  return { gerar };
})();
