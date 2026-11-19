// Macro (tipo Script) — Taça de Âmbar: cria os ATORES dos NPCs novos (guardas, hóspedes, tabaxi, Milagreiro...) com ficha completa. Não mexe em ator que já existe (mesmo nome).
// A ficha vem de um ator do mundo com o nome da base (ex.: "Guarda da Taça") ou, se não houver, do compêndio dnd5e.monsters (SRD). Depois rode a macro dos tokens para pô-los nos postos.
const MOD = "arcano-taca-de-ambar"; const d = await fetch("modules/arcano-taca-de-ambar/assets/taca_de_ambar.json?t=" + Date.now(), {cache: "no-store"}).then(r => r.json());
const pack = game.packs.get("dnd5e.monsters"); const idx = pack ? await pack.getIndex() : null; const criados = [], semBase = [];
const pasta = async nome => game.folders.find(f => f.type === "Actor" && f.name === nome) ?? await Folder.create({name: nome, type: "Actor"});
for (const n of d.npcs ?? []) {
  if (game.actors.getName(n.nome)) continue;
  let base = n.ficha ? foundry.utils.deepClone(n.ficha) : null, origem = n.ficha ? "ficha do pacote" : null;       // ficha completa embutida (adranachs)
  for (const b of (base ? [] : n.bases)) {
    const w = game.actors.getName(b); if (w) { base = w.toObject(); origem = "mundo: " + b; break; }
    const e = idx?.find(i => i.name === b); if (e) { base = (await pack.getDocument(e._id)).toObject(); origem = "SRD: " + b; break; }
  }
  if (!base) { semBase.push(n.nome); continue; }
  delete base._id; delete base.folder; delete base.ownership; delete base._stats;
  base.name = n.nome; base.img = n.retrato ?? n.img; base.folder = (await pasta(n.pasta)).id; base.flags = {[MOD]: {taca: n.slug, base: origem}};
  foundry.utils.mergeObject(base, {"system.details.biography.value": n.bio, "prototypeToken.name": d.publico?.[n.nome] ?? n.nome, "prototypeToken.texture.src": n.img, "prototypeToken.texture.scaleX": 1, "prototypeToken.texture.scaleY": 1,
    "prototypeToken.width": n.tam ?? 1, "prototypeToken.height": n.tam ?? 1, "prototypeToken.actorLink": false, "prototypeToken.disposition": n.atitude, "prototypeToken.displayName": 20, "prototypeToken.ring.enabled": false, "prototypeToken.lockRotation": (n.tam ?? 1) === 1});
  await Actor.create(base); criados.push(n.nome);
}
for (const n of d.npcs ?? []) {                                                   // padrão do Aelis nos atores que já existem: retrato de corpo inteiro na ficha, rotação travada
  const a = game.actors.getName(n.nome); if (!a) continue; const u = {};
  if (n.retrato && a.img !== n.retrato && a.img.split("?")[0] !== n.retrato) u.img = n.retrato;
  if ((n.tam ?? 1) === 1 && !a.prototypeToken.lockRotation) u["prototypeToken.lockRotation"] = true;
  if (Object.keys(u).length) await a.update(u);
}
for (const r of d.retoques ?? []) {                                               // atores que já existem e só trocam de imagem (ex.: Honra Kinnabari), na ficha e nos tokens já postos na cena
  const a = game.actors.getName(r.nome); if (!a || a.prototypeToken.texture.src === r.token) continue;
  await a.update({...(r.retrato ? {img: r.retrato} : {}), "prototypeToken.texture.src": r.token, "prototypeToken.texture.scaleX": 1, "prototypeToken.texture.scaleY": 1, "prototypeToken.ring.enabled": false});
  const sc = game.scenes.get(d.cena._id); if (sc) await sc.updateEmbeddedDocuments("Token", sc.tokens.filter(t => t.actorId === a.id).map(t => ({_id: t.id, "texture.src": r.token, "texture.scaleX": 1, "texture.scaleY": 1, "ring.enabled": false})));
}
ui.notifications.info(`Taça de Âmbar: ${criados.length} atores criados` + (semBase.length ? `; sem ficha-base: ${semBase.join(", ")}` : "") + ".");
return {criados, semBase};
