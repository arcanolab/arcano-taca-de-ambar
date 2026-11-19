// Macro (tipo Script) — Taça de Âmbar: O ESPELHO DESPERTA (escurece, luz, efeito de tela, voz, falas no chat, interferência e corte). Se já aconteceu, APAGA e rearma o gatilho da Sala de Âmbar.
// O botão do mapa (porta secreta em frente ao estrado da Sala de Âmbar, só o mestre vê) roda esta mesma macro.
const MOD = "arcano-taca-de-ambar"; const VOZ = {"falas": [{"t": 1.6, "html": "<p><em>A máscara do alto da moldura abre os olhos. As estrelas do vidro escorrem e se juntam numa figura alta, de manto de luz e rosto de mitral. Ela olha para trás antes de falar.</em></p><p>“Eu não tenho muito tempo, então quem quer que esteja aí, por favor, ouça.”</p>"}, {"t": 8.49, "html": "<p>“Trinta anos atrás um dragão caiu sobre esta cidade. Vocês devem achar que ele morreu. <strong>Umbrasyl</strong> apodrece debaixo do Monte Sombra, e o que escorre dela não é só veneno: é tempo.”</p>"}, {"t": 23.79, "html": "<p>“O sangue dela abriu a pedra, e na pedra cresceu um cristal que faz as horas andarem para trás. Alguém está tirando esse cristal de lá.”</p>"}, {"t": 35.23, "html": "<p>“Eu mandei três dos meus descobrirem quem. Nenhum voltou. O que voltou no lugar deles está subindo a minha montanha agora, e conhece as minhas portas.”</p>"}, {"t": 47.3, "html": "<p>“Eu não posso ir. Se eu soltar o que estou segurando, o Palácio… não, quem sabe Exandria inteira caia antes do amanhecer. E eu não posso mandar mais ninguém que me deva alguma coisa, porque não sei mais quem ainda é meu.”</p>"}, {"t": 63.68, "html": "<p>“Vocês não me devem nada, mas por favor, eu imploro: me ajudem com esse milagre.”</p>"}, {"t": 72.57, "html": "<p><em>A máscara vira de repente, até parar num de vocês.</em></p><p>“Espera, você. <strong>Essa máscara. Eu conheço esse metal. Ele é m—</strong>”</p>"}, {"t": 80.72, "html": "<p><em>Um estrondo do outro lado do vidro. A figura olha para trás.</em></p><p>“Agora não. <strong>AGORA NÃO—</strong>”</p><p><em>O vidro estala e se estilhaça. As estrelas se apagam uma a uma e a máscara fecha os olhos. O Espelho não mostra mais nada.</em></p>"}], "estrondo": 78.97, "corte": 84.4, "duracao": 85.4, "voz": "ElevenLabs (voz_fontes)"}; const SOM = "modules/arcano-taca-de-ambar/assets/voz/milagreiro.ogg";
const dorme = ms => new Promise(r => setTimeout(r, ms));
async function espelhoQuebra(sc, quebrar) {                                        // (pedido de 19/11) o Espelho quebra no fim da fala: aparece o tile do vidro estilhaçado e o botão fica como PORTA QUEBRADA
  const tile = sc.tiles.find(t => (t.texture?.src ?? "").includes("espelho_quebrado")); if (tile && ((tile.alpha > 0.5) !== quebrar || tile.hidden)) await tile.update({hidden: false, alpha: quebrar ? 1 : 0});   // alpha 0 em vez de "oculto": tile oculto aparece meio transparente para o mestre e parecia já quebrado
  const botao = sc.walls.find(w => w.getFlag(MOD, "acao") === "espelho");                              // consertar = Shift + clique no botão (módulo Hinges & Hexes) ou rodar a macro de novo
  if (botao && !!botao.flags?.["arcano-doors"]?.broken !== quebrar) await botao.update({ds: quebrar ? 1 : 0, door: 2, "flags.arcano-doors.broken": quebrar}, {sound: false});
}
async function espelhoApaga(sc, corte) {                                           // corta a ligação: token some, luzes apagam, a cena volta à claridade de antes
  const m = sc.tokens.find(t => t.getFlag(MOD, "posto") === "npc_milagreiro_0");
  if (corte) await sc.setFlag(MOD, "espelhoFx", {tipo: "corte", t: Date.now()});
  if (m) await m.update({hidden: true, light: {dim: 0, bright: 0, animation: {type: null}}});
  const luzes = sc.lights.filter(l => l.getFlag(MOD, "espelho")); if (luzes.length) await sc.deleteEmbeddedDocuments("AmbientLight", luzes.map(l => l.id));
  if (corte) await espelhoQuebra(sc, true);
  const antes = sc.getFlag(MOD, "espelhoEscuro"); if (antes != null) { try { await sc.update({"environment.darknessLevel": antes}, {animateDarkness: 1800}); } catch (e) { await sc.update({"environment.darknessLevel": antes}); } await sc.unsetFlag(MOD, "espelhoEscuro"); }   // se a animação falhar (cena fora da tela), volta sem animar
}
async function espelhoDesperta(sc) {
  if (globalThis._espelhoRodando) return ui.notifications.warn("O Espelho já está falando."); globalThis._espelhoRodando = true;
  try {
    const m = sc.tokens.find(t => t.getFlag(MOD, "posto") === "npc_milagreiro_0"); if (!m) return ui.notifications.warn("O token do Milagreiro não está na cena (rode a macro dos tokens).");
    if (sc.walls.find(w => w.getFlag(MOD, "acao") === "espelho")?.flags?.["arcano-doors"]?.broken) return ui.notifications.warn("O Espelho está quebrado. Conserte (Shift + clique no botão, ou rode a macro) para usar de novo.");
    await sc.setFlag(MOD, "espelhoFalou", true); await sc.setFlag(MOD, "espelhoEscuro", sc.environment.darknessLevel);
    const cx = m.x + sc.grid.size / 2, cy = m.y + sc.grid.size / 2, nv = m.level, el = m.elevation;
    try { await sc.update({"environment.darknessLevel": 0.92}, {animateDarkness: 2600}); } catch (e) { await sc.update({"environment.darknessLevel": 0.92}); }                      // 1. a sala escurece
    try { foundry.audio.AudioHelper.play({src: SOM, volume: 0.9, autoplay: true, loop: false}, true); } catch (e) { console.warn(e); }   // 2. a voz (para todos)
    await dorme(900);
    const luz = (dx, dy, dim, bright, cor, anim, vel, forca) => ({x: cx + dx, y: cy + dy, elevation: el + 5, levels: [nv], flags: {[MOD]: {espelho: true}},
      config: {dim, bright, color: cor, alpha: 0.6, angle: 360, attenuation: 0.4, luminosity: 0.6, darkness: {min: 0, max: 1}, animation: {type: anim, speed: vel, intensity: forca}}});
    const g = sc.grid.size;
    await sc.createEmbeddedDocuments("AmbientLight", [luz(0, 0, 70, 30, "#6aa8ff", "starlight", 4, 8), luz(0, g * 2, 35, 12, "#b08cff", "pulse", 3, 6), luz(-g * 5, g * 4, 25, 8, "#4f7bff", "ghost", 2, 5), luz(g * 5, g * 4, 25, 8, "#4f7bff", "ghost", 2, 5)]);   // 3. a luz
    await sc.setFlag(MOD, "espelhoFx", {tipo: "abre", t: Date.now()});                                 // 4. a tela de todos pisca e treme (módulo)
    for (let k = 0; k < 3; k++) { try { canvas.ping({x: cx, y: cy}, {style: "pulse", color: "#7fb4ff", size: g * (6 + k * 3), duration: 2600}); } catch (e) {} await dorme(350); }
    await m.update({hidden: false, light: {dim: 30, bright: 12, color: "#cfe2ff", alpha: 0.6, angle: 360, animation: {type: "starlight", speed: 3, intensity: 6}}});   // 5. ele aparece
    const t0 = Date.now() - 900 - 1050;                                                              // as falas saem no chat no tempo do áudio
    let estrondou = !VOZ.estrondo;
    for (const f of VOZ.falas) {
      if (!estrondou && f.t > VOZ.estrondo) {                                                         // o ESTRONDO do outro lado do vidro: a tela treme e a luz falha
        const fe = VOZ.estrondo * 1000 - (Date.now() - t0); if (fe > 0) await dorme(fe); estrondou = true;
        await sc.setFlag(MOD, "espelhoFx", {tipo: "corte", t: Date.now()});
        const lz = sc.lights.filter(l => l.getFlag(MOD, "espelho")); if (lz.length) await sc.updateEmbeddedDocuments("AmbientLight", lz.map(l => ({_id: l.id, "config.color": "#ff5a4a", "config.animation.type": "ghost", "config.animation.speed": 8, "config.animation.intensity": 10})));
      }
      const falta = f.t * 1000 - (Date.now() - t0); if (falta > 0) await dorme(falta); await ChatMessage.create({speaker: {alias: "O Milagreiro", scene: sc.id, token: m.id}, content: f.html});
    }
    const ate = VOZ.corte * 1000 - (Date.now() - t0) - 1800; if (ate > 0) await dorme(ate);
    for (let k = 0; k < 7; k++) { await m.update({hidden: k % 2 === 0}); await dorme(120 + Math.random() * 180); }        // 6. interferência: o token pisca
    await espelhoApaga(sc, true);                                                                      // 7. o vidro estala e a ligação cai
  } finally { globalThis._espelhoRodando = false; }
}
const sc = game.scenes.get("TacaDeAmbarCena1"); if (!sc) return ui.notifications.error("Cena da Taça não encontrada.");
if (sc.getFlag(MOD, "espelhoFalou") && !globalThis._espelhoRodando) { await espelhoApaga(sc, false); await espelhoQuebra(sc, false); await sc.setFlag(MOD, "espelhoFalou", false); return ui.notifications.info("O Espelho está inteiro de novo e o gatilho da Sala de Âmbar foi rearmado: clique outra vez para despertar."); }
await espelhoDesperta(sc);
