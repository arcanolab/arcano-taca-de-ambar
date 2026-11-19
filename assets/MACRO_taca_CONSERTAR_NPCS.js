// Macro (tipo Script) — Taça de Âmbar: CONSERTA OS NPCs e PÕE TODOS NO MAPA (19/11/2026).
// Problema que resolve: o token leva o nome público ("Borun") e a ficha o nome completo ("Borun, o carregador"); se a ficha estiver com o outro nome, o token não acha o ator.
// O que faz: (1) acha cada ator pelo nome completo, pelo nome público ou pelo nome parecido, e acerta: ficha = nome completo, token = nome público;
// (2) cria do pacote os atores que faltam; (3) tira do mapa os tokens da Taça que estão quebrados ou repetidos e põe todos de novo nos postos; (4) relatório no chat.
// Não mexe em paredes, luzes, diários nem em tokens de jogador.
if (!game.user.isGM) return ui.notifications.warn("Só o mestre roda isto.");
const ID = "arcano-taca-de-ambar", ESCOPOS = [ID, "arcano-westruun", "world"];
const sc = game.scenes.get("TacaDeAmbarCena1"); if (!sc) return ui.notifications.error("A cena da Taça de Âmbar não existe neste mundo: rode primeiro a macro de instalar.", {permanent: true});
// ---- onde estão os arquivos
const tenta = async b => { try { const r = await fetch(b + "taca_de_ambar.json?t=" + Date.now(), {cache: "no-store"}); return r.ok && (r.headers.get("content-type") ?? "").includes("json"); } catch (e) { return false; } };
const cands = []; { const m = JSON.stringify(sc.toObject()).match(/"([^"]*?\/)v\d{4}_\d{4}\//); if (m) cands.push(m[1]); }
cands.unshift(`modules/${ID}/assets/`, `modules/${ID}/`); cands.push("modules/arcano-westruun/assets/battlemaps/taca_de_ambar/");
let BASE = null; for (const b of [...new Set(cands)]) if (await tenta(b)) { BASE = b; break; }
if (!BASE) return ui.notifications.error("Não achei o taca_de_ambar.json no servidor. Procurei em: " + cands.join(" · "), {permanent: true});
const modBase = BASE.match(/^modules\/([^/]+)\//)?.[1]; const MOD = game.modules.get(modBase)?.active ? modBase : "world";
const ajusta = s => s.split(`modules/${ID}/assets/`).join(BASE).split("modules/arcano-westruun/assets/battlemaps/taca_de_ambar/").join(BASE);
const le = async arq => { const r = await fetch(BASE + arq + "?t=" + Date.now(), {cache: "no-store"}); return r.ok ? JSON.parse(ajusta(await r.text())) : null; };
const d = await le("taca_de_ambar.json"), pacote = (await le("taca_atores_mundo.json")) ?? [];
const pub = d.publico ?? {}, doPacote = Object.fromEntries(pacote.map(a => [a.name, a]));
const flag = (doc, k) => { for (const e of ESCOPOS) { const v = doc.flags?.[e]?.[k]; if (v !== undefined) return v; } };
// ---- 1) atores: achar, renomear, criar
const limpa = s => (s ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/\s+/g, " ").trim();
const curto = s => limpa(s).split(/,| \(| — | - /)[0].trim();
const nomes = [...new Set([...d.postos.map(p => p.ator), ...(d.npcs ?? []).map(n => n.nome)])];
const ator = {}, renomeados = [], criados = [], semFicha = [], repetidos = [];
for (const n of nomes) {
  let a = game.actors.find(x => x.name === n);
  const outros = game.actors.filter(x => x.name !== n && (x.name === pub[n] || limpa(x.name) === limpa(n) || (pub[n] && limpa(x.name) === limpa(pub[n]))));
  if (!a && !outros.length) { const c = game.actors.filter(x => curto(x.name) === curto(n)); if (c.length === 1 && !nomes.includes(c[0].name)) outros.push(c[0]); }
  if (!a && outros.length) { a = outros.shift(); renomeados.push(`${a.name} → ${n}`); await a.update({name: n}); }
  if (a && outros.length) repetidos.push(...outros.map(o => `${o.name} (repetido de ${n})`));
  if (!a) {
    const p = doPacote[n]; if (!p) { semFicha.push(n); continue; }
    const dados = foundry.utils.deepClone(p); const nomeP = dados._pasta || "Taça de Âmbar"; delete dados._pasta;
    const pasta = game.folders.find(f => f.type === "Actor" && f.name === nomeP) ?? await Folder.create({name: nomeP, type: "Actor"}); dados.folder = pasta.id;
    a = await Actor.create(dados, {keepId: !game.actors.get(dados._id), keepEmbeddedIds: true}); criados.push(n);
  }
  ator[n] = a;
}
// ---- 2) ficha e protótipo no padrão: ficha com o nome completo, token com o nome público, imagens do pacote, rotação travada
let acertados = 0, fichasRefeitas = [];
for (const [n, a] of Object.entries(ator)) {
  const p = doPacote[n], u = {}, pt = p?.prototypeToken ?? {};
  const alvo = pub[n] ?? n; if (a.prototypeToken.name !== alvo) u["prototypeToken.name"] = alvo;
  if (p) {
    if (p.img && a.img !== p.img) u.img = p.img;
    if (pt.texture?.src && a.prototypeToken.texture.src !== pt.texture.src) Object.assign(u, {"prototypeToken.texture.src": pt.texture.src, "prototypeToken.texture.scaleX": pt.texture.scaleX ?? 1, "prototypeToken.texture.scaleY": pt.texture.scaleY ?? 1});
    if (pt.width && (a.prototypeToken.width !== pt.width || a.prototypeToken.height !== pt.height)) Object.assign(u, {"prototypeToken.width": pt.width, "prototypeToken.height": pt.height});
    if (a.prototypeToken.ring?.enabled !== !!pt.ring?.enabled) u["prototypeToken.ring.enabled"] = !!pt.ring?.enabled;
    if (!a.items.size && p.items?.length) { await a.createEmbeddedDocuments("Item", p.items, {keepId: true, keepEmbeddedIds: true}); if (p.system) u.system = p.system; fichasRefeitas.push(n); }
  }
  if ((a.prototypeToken.width ?? 1) === 1 && !a.prototypeToken.lockRotation) u["prototypeToken.lockRotation"] = true;
  if (Object.keys(u).length) { await a.update(u); acertados++; }
}
// ---- 3) mapa: tira os tokens da Taça quebrados, repetidos ou fora da lista e põe todos de novo
const fora = new Set(d.postos_fora ?? []), chaves = new Set(d.postos.map(p => p.chave)), idsBons = new Set(Object.values(ator).map(a => a.id));
const nossosNomes = new Set([...nomes, ...Object.values(pub)].map(limpa));
const tirar = sc.tokens.filter(t => {
  if (t.actor?.hasPlayerOwner) return false;
  const posto = flag(t, "posto");
  if (posto !== undefined) return true;                                   // todo token de posto sai e volta no lugar certo
  if (!t.actor) return nossosNomes.has(limpa(t.name));                    // token órfão (sem ficha) com nome nosso
  return false;
});
if (tirar.length) await sc.deleteEmbeddedDocuments("Token", tirar.map(t => t.id));
const novos = [], semAtor = new Set(), semNivel = new Set();
for (const p of d.postos) {
  if (fora.has(p.chave)) continue;
  const a = ator[p.ator]; if (!a) { semAtor.add(p.ator); continue; }
  const nv = sc.levels.find(l => l.name === p.nivel); if (!nv) { semNivel.add(p.nivel); continue; }
  const td = await a.getTokenDocument({x: p.x, y: p.y, level: nv.id, elevation: nv.elevation.bottom, hidden: !!p.oculto, lockRotation: a.prototypeToken.width === 1, rotation: 0, name: pub[p.ator] ?? p.ator});
  novos.push(foundry.utils.mergeObject(td.toObject(), {flags: {[MOD]: {posto: p.chave}}}));
}
for (let i = 0; i < novos.length; i += 25) await sc.createEmbeddedDocuments("Token", novos.slice(i, i + 25));
await sc.update({[`flags.${MOD}.postos`]: [...chaves]});
// ---- 4) relatório
const li = (t, l) => l.length ? `<br><b>${t}:</b> ${l.join("; ")}` : "";
await ChatMessage.create({whisper: [game.user.id], content: `<p><b>Taça de Âmbar — NPCs consertados</b></p>
<p>Atores conferidos: ${Object.keys(ator).length} de ${nomes.length} · criados: ${criados.length} · renomeados: ${renomeados.length} · protótipos acertados: ${acertados}<br>
Tokens retirados do mapa: ${tirar.length} · tokens postos: ${novos.length} de ${d.postos.length - fora.size}
${li("Renomeados", renomeados)}${li("Criados", criados)}${li("Fichas refeitas (estavam vazias)", fichasRefeitas)}${li("Atores repetidos que deixei no mundo (apague à mão se quiser)", repetidos)}${li("SEM FICHA no pacote", semFicha)}${li("Postos sem ator", [...semAtor])}${li("Níveis que a cena não tem", [...semNivel])}</p>
<p><small>Arquivos em: ${BASE} · flags em: ${MOD} · pacote de atores: ${pacote.length}</small></p>`});
ui.notifications.info(`Taça de Âmbar: ${novos.length} tokens no mapa, ${criados.length} atores criados, ${renomeados.length} renomeados. Relatório no chat.`, {permanent: true});
