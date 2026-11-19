// Macro (tipo Script) — Taça de Âmbar: liga ou desliga a LUZ DE ENTARDECER (pedido de 19/11). Não mexe no mapa: só no ambiente da cena.
// Ligada: a cena escurece um pouco (0,32), a luz geral fica dourada e as sombras ganham um tom azul-violeta; lareiras, lustres e tochas passam a aparecer. Desligada: volta ao que estava.
const MOD = "arcano-taca-de-ambar"; const sc = game.scenes.get("TacaDeAmbarCena1") ?? canvas.scene; const antes = sc.getFlag(MOD, "entardecer");
const tenta = async (u, o) => { try { await sc.update(u, o); } catch (e) { await sc.update(u); } };
if (antes) { await tenta({environment: antes}, {animateDarkness: 2500}); await sc.unsetFlag(MOD, "entardecer"); return ui.notifications.info("Luz de entardecer desligada: a cena voltou ao normal."); }
await sc.setFlag(MOD, "entardecer", foundry.utils.deepClone(sc._source.environment));
await tenta({environment: {darknessLevel: 0.32, cycle: true,
  base: {hue: 0.075, intensity: 0.3, luminosity: 0.02, saturation: 0.12, shadows: 0.28},          // dia: dourado quente
  dark: {hue: 0.70, intensity: 0.5, luminosity: -0.28, saturation: 0.1, shadows: 0.35},            // sombra: azul-violeta
  globalLight: {enabled: true, alpha: 0.6, color: "#ffb866", coloration: 1, luminosity: 0.05, saturation: 0.12, contrast: 0.12, shadows: 0.2, darkness: {min: 0, max: 0.85}}}}, {animateDarkness: 3000});
ui.notifications.info("Luz de entardecer ligada. Rode a macro de novo para desligar.");
