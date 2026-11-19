// Macro (tipo Script) — Taça de Âmbar: põe nos lugares os veículos e os NPCs (atores do mundo, com ficha completa). Pode rodar de novo: só cria o que falta
// (cada token leva a flag arcano-taca-de-ambar.posto; se você moveu ou apagou um token, ele NÃO volta — para repor, apague a flag ou crie à mão).
const MOD = "arcano-taca-de-ambar"; const d = await fetch("modules/arcano-taca-de-ambar/assets/taca_de_ambar.json?t=" + Date.now(), {cache: "no-store"}).then(r => r.json());
const sc = game.scenes.get(d.cena._id); if (!sc) return ui.notifications.error("Crie a cena primeiro (macro de criar ou atualizar).");
const feitos = new Set(sc.getFlag(MOD, "postos") ?? []); const novos = [], faltam = new Set();
const fora = sc.tokens.filter(t => (d.postos_fora ?? []).includes(t.getFlag(MOD, "posto")));                // postos que saíram do mapa (cópias de token repetido)
if (fora.length) await sc.deleteEmbeddedDocuments("Token", fora.map(t => t.id));
for (const p of d.postos) {
  if (feitos.has(p.chave)) continue;
  const ator = game.actors.getName(p.ator); if (!ator) { faltam.add(p.ator); continue; }
  const nv = sc.levels.find(l => l.name === p.nivel);
  const td = await ator.getTokenDocument({x: p.x, y: p.y, level: nv.id, elevation: nv.elevation.bottom, hidden: !!p.oculto, lockRotation: ator.prototypeToken.width === 1, rotation: 0, ...(d.publico?.[p.ator] ? {name: d.publico[p.ator]} : {})});
  novos.push(foundry.utils.mergeObject(td.toObject(), {flags: {[MOD]: {posto: p.chave}}})); feitos.add(p.chave);
}
if (novos.length) await sc.createEmbeddedDocuments("Token", novos);
// (pedido de 19/11) NOME PÚBLICO: o que o jogador lê no token não pode entregar segredo. O nome completo fica só no ator (lista do mestre); o token e o protótipo levam o nome público.
let renomeados = 0;
for (const [ator, pub] of Object.entries(d.publico ?? {})) {
  const a = game.actors.getName(ator); if (!a) continue;
  if (a.prototypeToken.name !== pub) await a.update({"prototypeToken.name": pub});
  const ts = sc.tokens.filter(t => t.actorId === a.id && t.name !== pub); if (ts.length) { await sc.updateEmbeddedDocuments("Token", ts.map(t => ({_id: t.id, name: pub}))); renomeados += ts.length; }
}
await sc.setFlag(MOD, "postos", [...feitos]);
ui.notifications.info(`Taça de Âmbar: ${novos.length} tokens postos nos lugares, ${fora.length} repetidos retirados` + (faltam.size ? `; atores que não existem neste mundo: ${[...faltam].join(", ")}` : "") + ".");
return {criados: novos.length, retirados: fora.length, faltam: [...faltam]};
