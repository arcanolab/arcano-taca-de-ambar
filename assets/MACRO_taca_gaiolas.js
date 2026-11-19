// Macro (tipo Script) — Taça de Âmbar: cria (ou completa) o PAINEL DE SONS DAS GAIOLAS: 23 sons avulsos dos bichos do Lorde Malvric, um clique por som.
const pl = await fetch("modules/arcano-taca-de-ambar/assets/taca_gaiolas_playlist.json?t=" + Date.now(), {cache: "no-store"}).then(r => r.json());
let ex = game.playlists.getName(pl.name);
if (!ex) { ex = await Playlist.create(pl); return ui.notifications.info(`Painel das gaiolas criado: ${ex.sounds.size} sons. Está na aba de playlists, como "${pl.name}".`); }
const faltam = pl.sounds.filter(s => !ex.sounds.getName(s.name)); if (faltam.length) await ex.createEmbeddedDocuments("PlaylistSound", faltam);
ui.notifications.info(`Painel das gaiolas: já existia; ${faltam.length} sons acrescentados.`);
