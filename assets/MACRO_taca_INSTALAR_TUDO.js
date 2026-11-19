// Macro (tipo Script) — Taça de Âmbar: CRIA TUDO no mundo (atores, cena, NPCs, tokens no mapa, diários e notas, tradução, reforços, sons das gaiolas).
// v2 (19/11/2026): acha sozinha onde os arquivos estão, não para no primeiro erro e no fim manda um RELATÓRIO no chat (só para o mestre).
// Pode rodar de novo: só cria o que falta e não apaga ajustes manuais da cena.
if (!game.user.isGM) return ui.notifications.warn("Só o mestre instala a Taça de Âmbar.");
const ID = "arcano-taca-de-ambar", PADRAO = `modules/${ID}/assets/`;
// 1) onde estão os arquivos: pela cena que já existe, ou tentando os lugares conhecidos
const tenta = async b => { try { const r = await fetch(b + "taca_de_ambar.json?t=" + Date.now(), {cache: "no-store"}); return r.ok && (r.headers.get("content-type") ?? "").includes("json"); } catch (e) { return false; } };
const cands = []; const cena0 = game.scenes.get("TacaDeAmbarCena1");
if (cena0) { const m = JSON.stringify(cena0.toObject()).match(/"([^"]*?\/)v\d{4}_\d{4}\//); if (m) cands.push(m[1]); }
cands.unshift(PADRAO, `modules/${ID}/`); cands.push("modules/arcano-westruun/assets/battlemaps/taca_de_ambar/");
for (const mod of game.modules) if (/taca|ambar|amber/i.test(mod.id)) cands.push(`modules/${mod.id}/assets/`, `modules/${mod.id}/`);
let BASE = null; for (const b of [...new Set(cands)]) if (await tenta(b)) { BASE = b; break; }
if (!BASE) return ui.notifications.error("Taça de Âmbar: não achei o arquivo taca_de_ambar.json no servidor. Procurei em: " + [...new Set(cands)].join(" · "), {permanent: true});
// 2) flags: o id do módulo só vale se ele estiver ATIVO neste mundo; se não estiver, uso "world" (sempre vale)
const modBase = BASE.match(/^modules\/([^/]+)\//)?.[1]; const ativo = !!game.modules.get(modBase)?.active;
const ESCOPO = ativo ? modBase : "world";
const ajusta = s => { let t = s.split(PADRAO).join("\u0000B\u0000").split("modules/arcano-westruun/assets/battlemaps/taca_de_ambar/").join("\u0000B\u0000");
  if (ESCOPO !== ID) t = t.split(ID).join(ESCOPO);
  if (ESCOPO !== "arcano-westruun") t = t.split("arcano-westruun").join(ESCOPO);
  return t.split("\u0000B\u0000").join(BASE); };
// 3) enquanto instala, todo arquivo de texto da Taça passa pelo ajuste (caminho e flags)
const fetch0 = globalThis.fetch;
globalThis.fetch = async (url, ...resto) => {
  const u = typeof url === "string" ? url : null;
  if (!u || !/taca_[^/]*\.(json|js)(\?|$)/i.test(u)) return fetch0(url, ...resto);
  const r = await fetch0(ajusta(u), ...resto); if (!r.ok) return r;
  return new Response(ajusta(await r.text()), {status: 200, headers: {"content-type": u.includes(".json") ? "application/json" : "text/javascript"}});
};
const PASSOS = [["MACRO_taca_atores.js", "Atores do mundo"], ["MACRO_taca_criar_ou_atualizar.js", "Cena, níveis, paredes, luzes e sons"], ["MACRO_taca_npcs.js", "NPCs da casa"],
  ["MACRO_taca_tokens.js", "Tokens no mapa"], ["MACRO_taca_diarios.js", "Diários e notas do mapa"], ["MACRO_taca_traduzir.js", "Fichas em português"],
  ["MACRO_taca_reforcos.js", "Pimm e Grisk (ND 10)"], ["MACRO_taca_gaiolas.js", "Sons das gaiolas"]];
const AsyncFn = Object.getPrototypeOf(async function () {}).constructor, linhas = []; let erros = 0;
const conta = () => ({a: game.actors.size, j: game.journal.size, p: game.playlists.size, t: game.scenes.get("TacaDeAmbarCena1")?.tokens.size ?? 0, n: game.scenes.get("TacaDeAmbarCena1")?.notes.size ?? 0});
const antes = conta();
try {
  for (const [k, [arq, nome]] of PASSOS.entries()) {
    ui.notifications.info(`Taça de Âmbar (${k + 1}/${PASSOS.length}): ${nome}…`);
    try {
      const r = await fetch(PADRAO + arq + "?t=" + Date.now(), {cache: "no-store"});
      if (!r.ok) { erros++; linhas.push(`❌ <b>${nome}</b>: o arquivo ${arq} não está no servidor (${r.status})`); continue; }
      const ret = await new AsyncFn(await r.text())();
      const extra = ret && typeof ret === "object" ? Object.entries(ret).map(([c, v]) => `${c}: ${Array.isArray(v) ? (v.length > 8 ? v.length : v.join(", ") || 0) : v}`).join(" · ") : "";
      linhas.push(`✅ <b>${nome}</b>${extra ? " — " + extra : ""}`);
    } catch (e) { erros++; console.error("Taça de Âmbar | " + arq, e); linhas.push(`❌ <b>${nome}</b>: ${e.message}`); }
  }
} finally { globalThis.fetch = fetch0; }
const d = conta();
const resumo = `<p><b>Taça de Âmbar — instalação ${erros ? "com " + erros + " erro(s)" : "completa"}</b></p><p>${linhas.join("<br>")}</p>
<p>Criados agora: ${d.a - antes.a} atores · ${d.j - antes.j} diários · ${d.p - antes.p} playlists · ${d.t - antes.t} tokens · ${d.n - antes.n} notas.<br>Na cena: ${d.t} tokens e ${d.n} notas.</p>
<p><small>Arquivos em: ${BASE}<br>Flags em: ${ESCOPO}${ativo ? "" : " (o módulo " + (modBase ?? ID) + " NÃO está ativo neste mundo: o domo e o botão do Espelho só funcionam com ele ativo)"}<br>Foundry ${game.version} · ${game.system.id} ${game.system.version}</small></p>`;
await ChatMessage.create({content: resumo, whisper: [game.user.id]});
ui.notifications[erros ? "warn" : "info"](`Taça de Âmbar: ${erros ? "terminou com " + erros + " erro(s); veja o relatório no chat" : "tudo criado; veja o relatório no chat"}. Peça F5 aos jogadores.`, {permanent: true});
