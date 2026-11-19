// Macro (tipo Script) — Taça de Âmbar: cria ou atualiza os DIÁRIOS da casa (um por cômodo, em pastas por andar), no desenho dos locais de Westruun.
// Pode rodar de novo: o diário é achado pela flag arcano-taca-de-ambar.tacaLocal e as páginas são regravadas pelo nome (uma página que você criou com outro nome fica).
const MOD = "arcano-taca-de-ambar"; const d = await fetch("modules/arcano-taca-de-ambar/assets/taca_diarios.json?t=" + Date.now(), {cache: "no-store"}).then(r => r.json());
const acha = (nome, pai) => game.folders.find(f => f.type === "JournalEntry" && f.name === nome && (f.folder?.id ?? null) === (pai?.id ?? null));
const pai0 = game.folders.find(f => f.type === "JournalEntry" && f.name === "Alas e locais") ?? null;
const raiz = acha("Taça de Âmbar", pai0) ?? await Folder.create({name: "Taça de Âmbar", type: "JournalEntry", folder: pai0?.id ?? null, color: "#b8791f"});
const pastas = {}; for (const p of d.pastas) pastas[p] = acha(p, raiz) ?? await Folder.create({name: p, type: "JournalEntry", folder: raiz.id, sorting: "m", sort: (d.pastas.indexOf(p) + 1) * 1000});
const NADA = CONST.DOCUMENT_OWNERSHIP_LEVELS.NONE; const porId = {}; let criados = 0, atualizados = 0;
const liga = html => html.replace(/\{\{ator:([^}]+)\}\}/g, (m, n) => { const a = game.actors.getName(n); return a ? `@UUID[${a.uuid}]{${n}}` : n; }).replace(/\{\{local:([^}]+)\}\}/g, (m, i) => porId[i] ? `@UUID[${porId[i].uuid}]{${porId[i].name}}` : i);
const pag = (p, k) => p.tipo === "image" ? {name: p.nome, type: "image", src: p.src, sort: (k + 1) * 100, image: {caption: ""}} : {name: p.nome, type: "text", sort: (k + 1) * 100, title: {show: false, level: 1}, text: {content: liga(p.html), format: 1}, ownership: p.gm ? {default: NADA} : {default: -1}};
for (const [k, l] of d.locais.entries()) {
  let j = game.journal.find(x => x.getFlag(MOD, "tacaLocal") === l.id);
  if (!j) { j = await JournalEntry.create({name: l.nome, folder: pastas[l.pasta].id, sort: (k + 1) * 100, pages: l.paginas.map(pag), flags: {[MOD]: {tacaLocal: l.id}}}); criados++; }
  else {
    for (const [i, p] of l.paginas.entries()) { const ex = j.pages.getName(p.nome), np = pag(p, i); if (ex) await ex.update(p.tipo === "image" ? {src: np.src, sort: np.sort} : {"text.content": np.text.content, sort: np.sort}); else await j.createEmbeddedDocuments("JournalEntryPage", [np]); }
    atualizados++;
  }
  porId[l.id] = j;
}
let ind = game.journal.find(x => x.getFlag(MOD, "tacaLocal") === "_indice");
const pi = {name: "Índice dos cômodos", type: "text", sort: 50, title: {show: false, level: 1}, text: {content: liga(d.indice), format: 1}};
if (!ind) ind = await JournalEntry.create({name: "Taça de Âmbar — índice dos cômodos", folder: raiz.id, sort: 1, pages: [pi], flags: {[MOD]: {tacaLocal: "_indice"}}}); else await ind.pages.getName(pi.name)?.update({"text.content": pi.text.content});
// ---- notas no mapa: um alfinete por cômodo, no nível certo (cria as que faltam; se você moveu ou apagou uma, ela NÃO volta: fica registrada na flag notasFeitas da cena)
const cena = game.scenes.get("TacaDeAmbarCena1"); let notasNovas = 0;
if (cena) {
  const feitas = new Set(cena.getFlag(MOD, "notasFeitas") ?? []); const novas = [];
  for (const l of d.locais) {
    if (!l.nota || feitas.has(l.id)) continue;
    const j = game.journal.find(x => x.getFlag(MOD, "tacaLocal") === l.id), nv = cena.levels.find(v => v.name === l.nota.nivel); if (!j || !nv) continue;
    novas.push({entryId: j.id, x: l.nota.x, y: l.nota.y, elevation: nv.elevation.bottom, levels: [nv.id], text: l.nome, fontSize: 28, iconSize: 48, textAnchor: 1, texture: {src: "icons/svg/book.svg", tint: "#f0b040"}, flags: {[MOD]: {tacaNota: l.id}}}); feitas.add(l.id);
  }
  if (novas.length) await cena.createEmbeddedDocuments("Note", novas);
  await cena.setFlag(MOD, "notasFeitas", [...feitas]); notasNovas = novas.length;
}
ui.notifications.info(`Taça de Âmbar: ${criados} diários criados, ${atualizados} atualizados, ${notasNovas} notas postas no mapa.`);
return {criados, atualizados, notasNovas};
