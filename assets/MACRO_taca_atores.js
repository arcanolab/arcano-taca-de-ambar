// Macro (tipo Script) — Taça de Âmbar: cria os ATORES que a cena usa e que as outras macros não criam (Aelis, Honra, Lorde Malvric, guardas, carruagens...).
// Só cria quem FALTA (procura pelo nome). Quem já existe no mundo não é tocado.
const d = await fetch("modules/arcano-taca-de-ambar/assets/taca_atores_mundo.json?t=" + Date.now(), {cache: "no-store"}).then(r => r.json());
const pastas = {}; let criados = 0, tinha = 0;
for (const a of d) {
  if (game.actors.getName(a.name)) { tinha++; continue; }
  const nomeP = a._pasta || "Taça de Âmbar";
  pastas[nomeP] ??= game.folders.find(f => f.type === "Actor" && f.name === nomeP) ?? await Folder.create({name: nomeP, type: "Actor"});
  const dados = foundry.utils.deepClone(a); delete dados._pasta; dados.folder = pastas[nomeP].id;
  await Actor.create(dados, {keepId: !game.actors.get(a._id), keepEmbeddedIds: true}); criados++;
}
ui.notifications.info(`Taça de Âmbar: ${criados} ator(es) criado(s), ${tinha} já existiam.`);
