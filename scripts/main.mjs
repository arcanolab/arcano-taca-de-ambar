// Taça de Âmbar (Arcano Lab) — battlemap de Westruun para Foundry VTT v14 + dnd5e.
// O módulo traz os arquivos e as macros; a cena, os atores, os diários e as playlists são criados no mundo pelo INSTALADOR (api.instalar()).
const MOD = "arcano-taca-de-ambar", BASE = `modules/${MOD}/assets/`;
const AsyncFn = Object.getPrototypeOf(async function () {}).constructor;
async function roda(arquivo) {
  const src = await fetch(BASE + arquivo + "?t=" + Date.now(), {cache: "no-store"}).then(r => { if (!r.ok) throw new Error(arquivo + ": " + r.status); return r.text(); });
  return new AsyncFn(src)();
}
const PASSOS = [["MACRO_taca_atores.js", "atores do mundo"], ["MACRO_taca_criar_ou_atualizar.js", "cena, níveis, paredes, luzes e sons"], ["MACRO_taca_npcs.js", "NPCs da casa"],
  ["MACRO_taca_tokens.js", "tokens nos lugares"], ["MACRO_taca_diarios.js", "diários e notas do mapa"], ["MACRO_taca_traduzir.js", "fichas em português"],
  ["MACRO_taca_reforcos.js", "Pimm e Grisk (ND 10)"], ["MACRO_taca_gaiolas.js", "sons das gaiolas"]];
const MACROS = [["Taça — Instalar ou atualizar TUDO", `await game.modules.get("${MOD}").api.instalar();`, "icons/svg/upgrade.svg"],
  ["Taça — Quebrar ou consertar o DOMO", `await game.modules.get("${MOD}").api.roda("MACRO_taca_domo.js");`, "icons/svg/explosion.svg"],
  ["Taça — O ESPELHO desperta (ou rearma)", `await game.modules.get("${MOD}").api.roda("MACRO_taca_espelho.js");`, "icons/svg/eye.svg"],
  ["Taça — Entardecer (liga e desliga)", `await game.modules.get("${MOD}").api.roda("MACRO_taca_entardecer.js");`, "icons/svg/sun.svg"]];
async function criaMacros() {
  const pasta = game.folders.find(f => f.type === "Macro" && f.name === "Taça de Âmbar") ?? await Folder.create({name: "Taça de Âmbar", type: "Macro"});
  for (const [name, command, img] of MACROS) {
    const m = game.macros.find(x => x.getFlag(MOD, "macro") === name);
    if (m) { if (m.command !== command) await m.update({command}); }
    else await Macro.create({name, type: "script", command, img, folder: pasta.id, flags: {[MOD]: {macro: name}}});
  }
}
async function instalar() {
  if (!game.user.isGM) return ui.notifications.warn("Só o mestre instala a Taça de Âmbar.");
  if (game.system.id !== "dnd5e") ui.notifications.warn("A Taça de Âmbar foi feita para o sistema dnd5e: as fichas podem não funcionar aqui.");
  await criaMacros();
  for (const [arq, nome] of PASSOS) {
    ui.notifications.info(`Taça de Âmbar: ${nome}…`);
    try { await roda(arq); } catch (e) { console.error(`${MOD} | ${arq}`, e); ui.notifications.error(`Taça de Âmbar: falhou em "${nome}" (${e.message}). Veja o console (F12). Pode rodar o instalador de novo.`); return false; }
  }
  await game.settings.set(MOD, "instalado", game.modules.get(MOD).version);
  ui.notifications.info("Taça de Âmbar instalada. As macros estão na pasta “Taça de Âmbar”. Peça F5 aos jogadores.", {permanent: true});
  return true;
}
Hooks.once("init", () => {
  game.settings.register(MOD, "instalado", {scope: "world", config: false, type: String, default: ""});
  game.modules.get(MOD).api = {instalar, roda, criaMacros};
});
Hooks.once("ready", async () => {
  if (!game.users.activeGM?.isSelf) return;
  const ja = game.settings.get(MOD, "instalado"), ver = game.modules.get(MOD).version; if (ja === ver) return;
  const ok = await foundry.applications.api.DialogV2.confirm({window: {title: "Taça de Âmbar"},
    content: ja ? `<p>O módulo foi atualizado (${ja} → ${ver}). Atualizar a cena, os NPCs e os diários agora?</p><p>Seus ajustes manuais na cena são preservados.</p>`
                : `<p>Instalar a <strong>Taça de Âmbar</strong> neste mundo?</p><p>Cria a cena com 4 níveis, os atores, os tokens, os diários e as playlists. Leva alguns minutos.</p>`});
  if (ok) await instalar(); else { await criaMacros(); ui.notifications.info("Taça de Âmbar: quando quiser, rode a macro “Taça — Instalar ou atualizar TUDO”."); await game.settings.set(MOD, "instalado", ver); }
});

/* ---- Domo: a porta secreta com a flag acao = "domo". ABRIR quebra o domo (troca os tiles, liga a queda pelo rombo e derruba quem estava em cima); FECHAR conserta. */
Hooks.on("updateWall", async (doc, changed) => {
  if (!("ds" in changed) || doc.flags?.[MOD]?.acao !== "domo" || !game.users.activeGM?.isSelf) return;
  const sc = doc.parent, quebrar = changed.ds === CONST.WALL_DOOR_STATES.OPEN;
  const inteiro = sc.tiles.find(t => t.name.startsWith("Domo de âmbar (inteiro)")), quebrado = sc.tiles.find(t => t.name.startsWith("Domo de âmbar (QUEBRADO)"));
  if (!inteiro || !quebrado) return;
  await sc.updateEmbeddedDocuments("Tile", [{_id: inteiro.id, hidden: quebrar}, {_id: quebrado.id, hidden: !quebrar}]);
  const rombo = sc.regions.find(r => r.flags?.[MOD]?.domo === "rombo");
  for (const b of rombo?.behaviors ?? []) await b.update({disabled: !quebrar});
  if (!quebrar || !rombo) { ui.notifications.info("Taça de Âmbar: o domo está inteiro de novo."); return; }
  const f = rombo.flags?.[MOD]?.troca, dest = sc.regions.get(f?.destino);
  let caiu = 0;
  for (const tk of sc.tokens.filter(t => [...t.regions].some(r => r.id === rombo.id))) {
    if (!dest) break;
    const novo = await dest.teleportToken(tk, {placement: "center", snap: true});
    const chao = sc.levels.get(novo._source.level)?.elevation.bottom; if (chao != null) await novo.update({elevation: chao});
    if (f.dano && novo.actor) {
      const r = await new Roll(`${Math.max(1, Math.floor(f.dano / 10))}d6`).evaluate();
      await r.toMessage({speaker: ChatMessage.getSpeaker({token: novo}), flavor: `Queda de ${f.dano} pés pelo domo: dano de concussão`});
      try { await novo.actor.applyDamage([{value: r.total, type: "bludgeoning"}]); } catch (e) { await novo.actor.applyDamage(r.total); }
    }
    caiu++;
  }
  ui.notifications.warn(`Taça de Âmbar: o domo QUEBROU${caiu ? ` — ${caiu} token(s) caíram em cima da Mesa das Dívidas` : ""}. Quem entrar no rombo cai na Sala de Âmbar.`);
});

/* ---- O Espelho desperta. (1) O botão do mapa: porta secreta com a flag acao = "espelho". Clique = roda a macro do Espelho e a porta se fecha de novo.
        Porta quebrada (módulo de portas, flags.arcano-doors.broken) = Espelho quebrado; consertar esconde o vidro estilhaçado e rearma o gatilho. */
Hooks.on("updateWall", async (doc, changed) => {
  if (doc.flags?.[MOD]?.acao !== "espelho" || !game.users.activeGM?.isSelf) return;
  const sc = doc.parent, quebra = foundry.utils.getProperty(changed, "flags.arcano-doors.broken");
  if (quebra !== undefined) {
    const tile = sc.tiles.find(t => (t.texture?.src ?? "").includes("espelho_quebrado")); if (tile) await tile.update({hidden: false, alpha: quebra ? 1 : 0});
    if (!quebra) {
      try { await doc.update({ds: CONST.WALL_DOOR_STATES.CLOSED, door: CONST.WALL_DOOR_TYPES.SECRET}); } catch (e) { console.warn(e); }
      await sc.setFlag(MOD, "espelhoFalou", false);
      ui.notifications.info("Taça de Âmbar: o Espelho está inteiro de novo e o gatilho da Sala de Âmbar foi rearmado.");
    }
    return;
  }
  if (!("ds" in changed) || changed.ds !== CONST.WALL_DOOR_STATES.OPEN || doc.flags?.["arcano-doors"]?.broken) return;
  try { await doc.update({ds: CONST.WALL_DOOR_STATES.CLOSED, door: CONST.WALL_DOOR_TYPES.SECRET}); } catch (e) { console.warn(e); }
  try { await roda("MACRO_taca_espelho.js"); } catch (e) { console.error(e); ui.notifications.error("Taça de Âmbar: não consegui rodar a macro do Espelho."); }
});
/* (2) O efeito de tela, em TODOS os clientes: a cena recebe a flag espelhoFx ({tipo: "abre" | "corte"}) e cada navegador faz o clarão, a vinheta e o tremor. */
Hooks.on("updateScene", (sc, changed) => {
  const fx = changed.flags?.[MOD]?.espelhoFx; if (!fx || sc.id !== canvas.scene?.id) return;
  if (!document.getElementById("ata-espelho-css")) {
    const st = document.createElement("style"); st.id = "ata-espelho-css"; st.textContent = `
      #ata-espelho-fx { position: fixed; inset: 0; pointer-events: none; z-index: 60; }
      #ata-espelho-fx.abre { animation: ataEspAbre 7s ease-out forwards; background: radial-gradient(circle at 50% 42%, rgba(210,230,255,.95) 0%, rgba(110,160,255,.55) 22%, rgba(40,30,120,.35) 55%, rgba(0,0,10,.75) 100%); }
      #ata-espelho-fx.corte { animation: ataEspCorte 1.5s steps(9) forwards; background: repeating-linear-gradient(0deg, rgba(255,255,255,.85) 0 2px, rgba(120,160,255,.25) 2px 5px, rgba(0,0,0,.6) 5px 9px); mix-blend-mode: screen; }
      @keyframes ataEspAbre { 0% { opacity: 0; } 6% { opacity: 1; } 22% { opacity: .55; } 30% { opacity: .85; } 100% { opacity: 0; } }
      @keyframes ataEspCorte { 0% { opacity: 1; transform: translateX(0); } 20% { opacity: .2; transform: translateX(-14px); } 35% { opacity: 1; transform: translateX(9px); } 55% { opacity: .4; } 70% { opacity: 1; background: #fff; } 100% { opacity: 0; } }
      .ata-espelho-treme { animation: ataEspTreme .09s linear 28; }
      @keyframes ataEspTreme { 0% { transform: translate(0,0); } 25% { transform: translate(-5px,3px); } 50% { transform: translate(4px,-4px); } 75% { transform: translate(-3px,-2px); } 100% { transform: translate(0,0); } }`;
    document.head.appendChild(st);
  }
  document.getElementById("ata-espelho-fx")?.remove();
  const d = document.createElement("div"); d.id = "ata-espelho-fx"; d.className = fx.tipo === "corte" ? "corte" : "abre"; document.body.appendChild(d);
  const board = document.getElementById("board"); board?.classList.remove("ata-espelho-treme"); void board?.offsetWidth; board?.classList.add("ata-espelho-treme");
  setTimeout(() => { d.remove(); board?.classList.remove("ata-espelho-treme"); }, fx.tipo === "corte" ? 1700 : 7200);
});

/* ---- Níveis: JOGADOR não interage com token de OUTRO andar (só nas cenas deste módulo). */
Hooks.on("refreshToken", token => {
  if (game.user.isGM || !canvas.scene?.flags?.[MOD]) return;
  const nv = canvas.level?.id, doNivel = token.document.level;
  const outro = !!(nv && doNivel && doNivel !== nv);
  if (outro) { token.eventMode = "none"; token.interactive = false; if (token.nameplate) token.nameplate.visible = false; if (token.tooltip) token.tooltip.visible = false; if (token.bars) token.bars.visible = false; if (token.border) token.border.visible = false; }
  else if (token.eventMode === "none") { token.eventMode = "static"; token.interactive = true; }
});
