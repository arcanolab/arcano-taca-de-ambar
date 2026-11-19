// Macro (tipo Script) — Taça de Âmbar: TRADUZ para português as fichas dos atores da cena (habilidades, magias, armas, armaduras, atividades). Pode rodar de novo: só mexe no que ainda está em inglês.
const MOD = "arcano-taca-de-ambar"; const d = await fetch("modules/arcano-taca-de-ambar/assets/taca_traducao.json?t=" + Date.now(), {cache: "no-store"}).then(r => r.json());
const sc = game.scenes.get("TacaDeAmbarCena1"); const ids = new Set(sc ? sc.tokens.map(t => t.actor?.id).filter(Boolean) : []);
for (const a of game.actors) if (a.getFlag(MOD, "taca")) ids.add(a.id);
let itens = 0, ativ = 0, campos = 0; const faltou = new Set();
for (const id of ids) {
  const a = game.actors.get(id); if (!a) continue; const ups = [];
  for (const i of a.items) {
    const en = i.getFlag(MOD, "en") ?? i.name, desc = i.system.description?.value ?? ""; const u = {_id: i.id};
    const cand = d.itens.filter(t => t.en === en), t = cand.find(x => x.se && desc.includes(x.se)) ?? cand.find(x => !x.se);
    if (t && !i.getFlag(MOD, "en")) { u.name = t.pt; u[`flags.${MOD}.en`] = en; if (t.desc) u["system.description.value"] = t.desc; itens++; }
    else if (!t && /^[A-Z][a-z]+( [A-Za-z()]+)*$/.test(i.name) && !/[áéíóúâêôãõç]/i.test(i.name) && !i.getFlag(MOD, "en") && /\b(the|you|its|with|and)\b/i.test(desc)) faltou.add(i.name);
    for (const act of i.system.activities?.contents ?? []) { const p = d.ativ[act.name]; if (p) { u[`system.activities.${act.id}.name`] = p; ativ++; } }
    if (Object.keys(u).length > 1) ups.push(u);
  }
  if (ups.length) await a.updateEmbeddedDocuments("Item", ups);
  const c = {}; for (const k of ["system.traits.languages.custom", "system.traits.dr.custom", "system.traits.di.custom", "system.traits.dv.custom", "system.traits.ci.custom", "system.attributes.senses.special", "system.attributes.movement.special"]) { const v = foundry.utils.getProperty(a, k); if (v && d.campos[v]) c[k] = d.campos[v]; }
  if (Object.keys(c).length) { await a.update(c); campos += Object.keys(c).length; }
}
ui.notifications.info(`Taça de Âmbar: ${itens} itens traduzidos, ${ativ} atividades, ${campos} campos` + (faltou.size ? `; ainda em inglês: ${[...faltou].join(", ")}` : "") + ".");
return {atores: ids.size, itens, ativ, campos, faltou: [...faltou]};
