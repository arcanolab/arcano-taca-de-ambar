// Macro (tipo Script) para o Foundry v14 — Taça de Âmbar (térreo, 1º andar, 2º andar e telhado).
// Se a cena ainda não existe, CRIA. Se já existe, ATUALIZA SEM PERDER O QUE FOI AJUSTADO À MÃO:
//   compara a cena viva com a geração anterior ("base"); só troca o que continua igual à base. O que você moveu, redimensionou, trancou ou apagou fica como está.
// Os arquivos precisam estar em Data/modules/arcano-taca-de-ambar/assets/ (no servidor: descompacte lá o taca_de_ambar_para_servidor.zip, dentro de Data/).
const MOD = "arcano-taca-de-ambar", fu = foundry.utils;
const d = await fetch("modules/arcano-taca-de-ambar/assets/taca_de_ambar.json?t=" + Date.now(), {cache: "no-store"}).then(r => r.json());
const proprio = s => /battlemaps\/taca_de_ambar\/v\d/.test(s ?? "");                // imagem que veio de uma geração anterior deste pacote (a pasta antiga não existe mais)
for (const p of d.playlists ?? []) {                                             // playlists do lugar: cria as que faltam; as que já existem só trocam o caminho das faixas (a pasta muda a cada geração)
  const ex = game.playlists.getName(p.name);
  if (!ex) { await Playlist.create(p); continue; }
  for (const s of p.sounds) { const f = ex.sounds.getName(s.name); if (!f) await ex.createEmbeddedDocuments("PlaylistSound", [s]); else if (f.path !== s.path && proprio(f.path)) { try { await f.update({path: s.path}); } catch (e) { ui.notifications.warn("Taça de Âmbar: clique uma vez no mapa e rode a macro de novo para atualizar as playlists (o áudio do navegador estava travado)."); } } }
}
for (const a of d.atores) {
  const ex = game.actors.get(a._id) ?? game.actors.getName(a.name);
  if (!ex) { await Actor.create(a, {keepId: true}); continue; }
  const up = {};
  if (ex.img !== a.img && proprio(ex.img)) up.img = a.img;
  if (ex.prototypeToken.texture.src !== a.prototypeToken.texture.src && proprio(ex.prototypeToken.texture.src)) up["prototypeToken.texture.src"] = a.prototypeToken.texture.src;
  if (Object.keys(up).length) await ex.update(up);
}
let sc = game.scenes.get(d.cena._id);
if (!sc) {
  const origem = d.origem ? game.scenes.get(d.origem) : null;
  if (origem && origem.getFlag(MOD, "geracao") === d.geracao_base) {      // primeira vez: DUPLICA a cena anterior (com tudo o que foi ajustado à mão nela) e segue para a mescla; a anterior fica intacta
    sc = await Scene.create({...origem.toObject(), _id: d.cena._id, name: d.cena.name, active: false}, {keepId: true, keepEmbeddedIds: true});
  } else {
    sc = await Scene.create(d.cena, {keepId: true, keepEmbeddedIds: true}); await sc.setFlag(MOD, "geracao", d.geracao); if (d.pxq) await sc.setFlag(MOD, "pxq", d.pxq);
    ui.notifications.info(`Cena criada: ${sc.name} — ${sc.levels.size} níveis, ${sc.walls.size} paredes, ${sc.lights.size} luzes, ${sc.tiles.size} tiles, ${sc.regions.size} regiões.`);
    return "criada";
  }
}
const ger = sc.getFlag(MOD, "geracao");
if (ger && d.geracao_base && ger !== d.geracao_base && ger !== d.geracao) { ui.notifications.error(`Taça de Âmbar: a cena está na geração ${ger}, mas este pacote parte da ${d.geracao_base}. Nada foi alterado.`, {permanent: true}); return "base diferente"; }
// ---- escala: o pacote vem a d.pxq px por quadrado. Se a cena viva ainda está em outra escala (até a rodada 8 era 140), TUDO o que está nela é reescalado antes da mescla,
// com a mesma conta do gerador — paredes, luzes, sons, tiles, tokens, regiões, notas e desenhos, inclusive o que você moveu ou criou à mão.
const pxqViva = sc.getFlag(MOD, "pxq") ?? d.pxq;
if (d.pxq && pxqViva !== d.pxq) {
  const e = v => Math.floor(v * d.pxq / pxqViva + 0.5);
  await Scene.create({...sc.toObject(), name: `${sc.name} — cópia a ${pxqViva}, antes da grade ${d.pxq}`, active: false, navigation: false}, {keepEmbeddedIds: true});   // cópia de segurança da cena como estava
  const ret = (x, y, w, h) => { const x0 = e(x), y0 = e(y); return [x0, y0, e(x + w) - x0, e(y + h) - y0]; };
  const forma = f => {
    f = fu.deepClone(f);
    if (f.type === "polygon") f.points = f.points.map(e);
    else if (f.type === "rectangle") [f.x, f.y, f.width, f.height] = ret(f.x, f.y, f.width, f.height);
    else if (f.type === "ellipse") { f.x = e(f.x); f.y = e(f.y); f.radiusX = e(f.radiusX); f.radiusY = e(f.radiusY); }
    else if (f.type === "circle") { f.x = e(f.x); f.y = e(f.y); f.radius = e(f.radius); }
    return f;
  };
  const semMuro = {animate: false, constrainOptions: {ignoreWalls: true, ignoreCost: true}};
  await sc.updateEmbeddedDocuments("Wall", sc.walls.map(w => ({_id: w.id, c: w.c.map(e)})));
  await sc.updateEmbeddedDocuments("AmbientLight", sc.lights.map(o => ({_id: o.id, x: e(o.x), y: e(o.y)})));
  await sc.updateEmbeddedDocuments("AmbientSound", sc.sounds.map(o => ({_id: o.id, x: e(o.x), y: e(o.y)})));
  await sc.updateEmbeddedDocuments("Tile", sc.tiles.map(o => { const [x, y, width, height] = ret(o.x, o.y, o.width, o.height); return {_id: o.id, x, y, width, height}; }));
  await sc.updateEmbeddedDocuments("Region", sc.regions.map(r => ({_id: r.id, shapes: r._source.shapes.map(forma)})));
  await sc.updateEmbeddedDocuments("Note", sc.notes.map(o => ({_id: o.id, x: e(o.x), y: e(o.y)})));
  await sc.updateEmbeddedDocuments("Drawing", sc.drawings.map(o => { const [x, y, w, h] = ret(o.x, o.y, o.shape.width ?? 0, o.shape.height ?? 0); return {_id: o.id, x, y, "shape.width": w, "shape.height": h, "shape.points": (o.shape.points ?? []).map(e)}; }));
  await sc.updateEmbeddedDocuments("Token", sc.tokens.map(o => ({_id: o.id, x: e(o._source.x), y: e(o._source.y)})), semMuro);
  await sc.update({width: e(sc.width), height: e(sc.height), "grid.size": d.pxq, "initial.x": e(sc.initial.x ?? 0), "initial.y": e(sc.initial.y ?? 0), "initial.scale": Math.round((sc.initial.scale ?? 0.3) * pxqViva / d.pxq * 1000) / 1000});
  await sc.setFlag(MOD, "pxq", d.pxq);
  ui.notifications.info(`Taça de Âmbar: cena reescalada de ${pxqViva} para ${d.pxq} px por quadrado (grade ${d.pxq}).`);
}
// a (gerado) está contido em b (cena viva)? Campos a mais na cena viva (padrões do Foundry) não contam como mudança
// solto = comparação "base × cena viva": ignora a pasta da geração nos caminhos das nossas imagens (ela muda a cada geração e não é ajuste do usuário)
const semVersao = t => t.trim().replace(/\/taca_de_ambar\/v[0-9_]+\//, "/taca_de_ambar/*/");
const igual = (a, b, solto = false) => {
  if (a === b) return true;
  if (a == null || b == null) return (a ?? null) === (b ?? null);
  if (typeof a === "number" && typeof b === "number") return Math.abs(a - b) < 1e-6;
  if (typeof a === "string" && typeof b === "string") return solto ? semVersao(a) === semVersao(b) : a.trim() === b.trim();      // o Foundry apara o texto dos scripts ao gravar
  if (Array.isArray(a)) return Array.isArray(b) && a.length === b.length && a.every((v, i) => igual(v, b[i], solto));
  if (typeof a === "object") return typeof b === "object" && !Array.isArray(b) && Object.keys(a).every(k => igual(a[k], b[k], solto));
  return false;
};
const folhas = (o, pre = "", out = {}) => { for (const [k, v] of Object.entries(o ?? {})) { const p = pre ? pre + "." + k : k; if (v && typeof v === "object" && !Array.isArray(v)) folhas(v, p, out); else out[p] = v; } return out; };
const mescla = (nosso, base, vivo, forca = []) => {
  const up = {}, fb = folhas(base);
  for (const [p, v] of Object.entries(folhas(nosso))) {
    if (p === "_id") continue;
    const lv = fu.getProperty(vivo, p);
    if (igual(v, lv)) continue;                        // já está como o gerado
    if (p in fb && !igual(fb[p], lv, true) && !forca.includes(p)) continue;        // mexido à mão: fica como está (menos os campos que a versão nova precisa impor)
    up[p] = v;
  }
  return up;
};
const sem = (o, col) => col === "regions" && o ? Object.fromEntries(Object.entries(o).filter(([k]) => k !== "behaviors")) : o;   // comportamentos de região só entram na criação
const rel = {criados: 0, atualizados: 0, removidos: 0, mantidos: []};
for (const [col, tipo] of [["levels", "Level"], ["walls", "Wall"], ["lights", "AmbientLight"], ["sounds", "AmbientSound"], ["tiles", "Tile"], ["regions", "Region"], ["tokens", "Token"]]) {
  const bm = new Map((d.base?.[col] ?? []).map(x => [x._id, x])), nm = new Map((d.cena[col] ?? []).map(x => [x._id, x]));
  const criar = [], atual = [], apagar = [];
  for (const [id, n] of nm) {
    const v = sc[col].get(id);
    if (!v) { if (!bm.has(id)) criar.push(n); continue; }               // existia na base e você apagou: continua apagado
    const up = mescla(sem(n, col), sem(bm.get(id), col), v.toObject(), d.forcar_campos?.[id] ?? []);
    if (Object.keys(up).length) atual.push({_id: id, ...up});
    if (col === "regions") {                                             // comportamentos da região: mesma regra (cria os novos, troca os não mexidos, tira os antigos não mexidos)
      const bb = new Map((bm.get(id)?.behaviors ?? []).map(x => [x._id, x])), nb = new Map(n.behaviors.map(x => [x._id, x])); const c2 = [], a2 = [], d2 = [];
      for (const [bid, b] of nb) { const lv = v.behaviors.get(bid); if (!lv) { if (!bb.has(bid)) c2.push(b); continue; } const u2 = mescla(b, bb.get(bid), lv.toObject()); if (Object.keys(u2).length) a2.push({_id: bid, ...u2}); }
      for (const [bid, b] of bb) { if (nb.has(bid)) continue; const lv = v.behaviors.get(bid); if (lv && igual(b, lv.toObject(), true)) d2.push(bid); }
      if (d2.length) await v.deleteEmbeddedDocuments("RegionBehavior", d2);
      if (c2.length) await v.createEmbeddedDocuments("RegionBehavior", c2, {keepId: true});
      if (a2.length) await v.updateEmbeddedDocuments("RegionBehavior", a2);
      rel.comportamentos = (rel.comportamentos ?? 0) + d2.length + c2.length + a2.length;
    }
  }
  for (const [id, b] of bm) {
    if (nm.has(id)) continue;
    const v = sc[col].get(id); if (!v) continue;
    if (d.forcar?.includes(id) || igual(sem(b, col), v.toObject(), true)) apagar.push(id); else rel.mantidos.push(`${tipo}: ${v.name ?? id}`);
  }
  if (apagar.length) await sc.deleteEmbeddedDocuments(tipo, apagar);
  if (criar.length) await sc.createEmbeddedDocuments(tipo, criar, {keepId: true});
  if (atual.length) await sc.updateEmbeddedDocuments(tipo, atual);
  rel.criados += criar.length; rel.atualizados += atual.length; rel.removidos += apagar.length; rel[col] = [criar.length, atual.length, apagar.length];
}
const campos = ["name", "width", "height", "padding", "grid", "environment", "initial", "tokenVision", "thumb", "initialLevel"];
const pega = o => Object.fromEntries(campos.filter(k => o && k in o).map(k => [k, o[k]]));
const upc = mescla(pega(d.cena), pega(d.base), sc.toObject());
if (Object.keys(upc).length) await sc.update(upc);
await sc.setFlag(MOD, "geracao", d.geracao);
ui.notifications.info(`Taça de Âmbar atualizada (${d.geracao}): ${rel.criados} criados, ${rel.atualizados} atualizados, ${rel.removidos} removidos` + (rel.mantidos.length ? `; ${rel.mantidos.length} antigos mantidos porque você mexeu neles` : "") + ".");
return rel;
