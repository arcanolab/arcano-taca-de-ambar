// Macro (tipo Script) — Taça de Âmbar: aplica os REFORÇOS de ficha (hoje: Pimm / Grisk, ND 10, conjurador de 13º nível com magias novas e traços próprios).
// Pode rodar de novo: só mexe em ator cuja ficha ainda não está na versão do arquivo.
const MOD = "arcano-taca-de-ambar"; const d = await fetch("modules/arcano-taca-de-ambar/assets/taca_reforcos.json?t=" + Date.now(), {cache: "no-store"}).then(r => r.json());
const pack = game.packs.get("dnd5e.spells"); const idx = pack ? await pack.getIndex() : null; const feitos = [], faltou = new Set();
for (const r of d.reforcos) for (const nome of r.atores) {
  const a = game.actors.getName(nome); if (!a || a.getFlag(MOD, "reforco") === r.versao) continue;
  await a.update(r.ficha);
  const velhos = a.items.filter(i => i.getFlag(MOD, "reforco")); if (velhos.length) await a.deleteEmbeddedDocuments("Item", velhos.map(i => i.id));
  const novos = r.tracos.map(t => foundry.utils.mergeObject(foundry.utils.deepClone(t), {flags: {[MOD]: {reforco: r.versao, en: t.name}}}));
  for (const m of r.magias) {
    if (a.items.find(i => (i.getFlag(MOD, "en") ?? i.name) === m.en)) continue;
    const e = idx?.find(i => i.name === m.en); if (!e) { faltou.add(m.en); continue; }
    const o = (await pack.getDocument(e._id)).toObject(); delete o._id; o.name = m.pt; o.system.description.value = m.desc; o.flags = {[MOD]: {reforco: r.versao, en: m.en}}; novos.push(o);
  }
  if (novos.length) await a.createEmbeddedDocuments("Item", novos);
  const conj = a.items.find(i => (i.getFlag(MOD, "en") ?? i.name) === "Spellcasting"); if (conj) await conj.update({"system.description.value": r.conjuracao});
  const bio = a.system.details.biography.value ?? ""; if (!bio.includes("Ficha reforçada")) await a.update({"system.details.biography.value": bio.replace(/<p><em>Ficha base:[^<]*<\/em><\/p>/, "") + r.nota});
  for (const sc of game.scenes) { const ts = sc.tokens.filter(t => t.actorId === a.id && !t.actorLink); for (const t of ts) { try { await t.update({"delta.system.attributes.hp.value": r.ficha["system.attributes.hp.max"]}); } catch (e) {} } }
  await a.setFlag(MOD, "reforco", r.versao); feitos.push(nome);
}
ui.notifications.info(`Taça de Âmbar: fichas reforçadas: ${feitos.length ? feitos.join("; ") : "nenhuma (já estavam na versão)"}` + (faltou.size ? `. Magias não achadas no compêndio: ${[...faltou].join(", ")}` : "") + ".");
return {feitos, faltou: [...faltou]};
