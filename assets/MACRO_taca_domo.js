// Macro (tipo Script) — Taça de Âmbar: QUEBRAR ou CONSERTAR o domo de âmbar. Troca o tile inteiro pelo quebrado e liga a queda pelo rombo (telhado -> Sala de Âmbar).
const sc = game.scenes.get("TacaDeAmbarCena1") ?? canvas.scene; const MOD = "arcano-taca-de-ambar";
const inteiro = sc.tiles.find(t => t.name.startsWith("Domo de âmbar (inteiro)")), quebrado = sc.tiles.find(t => t.name.startsWith("Domo de âmbar (QUEBRADO)"));
if (!inteiro || !quebrado) return ui.notifications.error("Não achei os tiles do domo nesta cena.");
const quebrar = quebrado.hidden;                                                   // se o quebrado está escondido, a macro quebra; senão, conserta
await sc.updateEmbeddedDocuments("Tile", [{_id: inteiro.id, hidden: quebrar}, {_id: quebrado.id, hidden: !quebrar}]);
const rombo = sc.regions.find(r => r.getFlag(MOD, "domo") === "rombo");
for (const b of rombo?.behaviors ?? []) await b.update({disabled: !quebrar});
ui.notifications.info(quebrar ? "O domo de âmbar está QUEBRADO: quem entrar no rombo cai na Sala de Âmbar." : "O domo de âmbar está inteiro de novo.");
