// Macro (tipo Script) — Taça de Âmbar: CONSERTA OS CAMINHOS de imagem e som (19/11/2026).
// Tudo que é da Taça (cena, tiles, tokens, atores, itens, diários, playlists) passa a apontar para dentro de  modules/arcano-taca-de-ambar/  (com ou sem a subpasta assets).
// Como: lista os arquivos que existem nessa pasta e, para cada caminho quebrado, procura o arquivo de mesmo nome lá dentro. Relatório no chat.
if (!game.user.isGM) return ui.notifications.warn("Só o mestre roda isto.");
const BASE = "modules/arcano-taca-de-ambar/", ESCOPOS = ["arcano-taca-de-ambar", "arcano-westruun", "world"];
const FP = foundry.applications?.apps?.FilePicker?.implementation ?? FilePicker;
// ---- 1) o que existe na pasta do módulo
const existe = new Set(), porNome = {};
const lista = async dir => { let r; try { r = await FP.browse("data", dir); } catch (e) { return; } for (const f of r.files) { const p = decodeURIComponent(f).replace(/^https?:\/\/[^/]+\//, ""); existe.add(p); (porNome[p.split("/").pop().toLowerCase()] ??= []).push(p); } for (const s of r.dirs) await lista(decodeURIComponent(s)); };
await lista(BASE.replace(/\/$/, ""));
if (!existe.size) return ui.notifications.error("Não consegui listar " + BASE + " neste servidor. O módulo arcano-taca-de-ambar está instalado com esse nome de pasta?", {permanent: true});
// ---- 2) para onde cada caminho deve ir
const EXT = /\.(webp|png|jpe?g|svg|gif|ogg|mp3|wav|webm|m4a|flac)$/i, trocas = {}, semPar = new Set(), cache = {};
const novo = p => {
  if (p in cache) return cache[p];
  const [limpo, q] = p.split("?"); let r = null;
  if (!EXT.test(limpo) || /^(icons|systems|ui|sounds)\//.test(limpo) || existe.has(decodeURIComponent(limpo))) return cache[p] = null;
  const partes = decodeURIComponent(limpo).split("/"), nome = partes.pop().toLowerCase(), pai = (partes.pop() ?? "").toLowerCase();
  const c = porNome[nome] ?? porNome[pai + "_" + nome] ?? [];
  if (c.length === 1) r = c[0];
  else if (c.length > 1) r = c.find(x => x.toLowerCase().includes("/" + pai + "/")) ?? (porNome[pai + "_" + nome] ?? [])[0] ?? c[0];
  else if (porNome[pai + "_" + nome]) r = porNome[pai + "_" + nome][0];
  const daTaca = /taca|arcano-westruun|arcano-taca/i.test(p);
  if (!r) { if (daTaca) semPar.add(limpo); return cache[p] = null; }
  if (!daTaca && !/^(modules|worlds)\//.test(limpo)) return cache[p] = null;        // não mexe em caminho de outro lugar (ex.: imagem externa)
  const de = limpo.split("/").slice(0, -1).join("/"); trocas[de] = (trocas[de] ?? 0) + 1;
  return cache[p] = r + (q ? "?" + q : "");
};
const RE = /((?:modules|worlds)\/[^"'\\<>()]+?\.(?:webp|png|jpe?g|svg|gif|ogg|mp3|wav|webm|m4a|flac)(?:\?[^"'\\<>()\s]*)?)/gi;
const arruma = v => typeof v === "string" ? v.replace(RE, m => novo(m) ?? m) : Array.isArray(v) ? v.map(arruma) : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, arruma(x)])) : v;
// ---- 3) aplica em cada documento e nos documentos de dentro (tokens, tiles, itens, páginas, sons...)
let mudados = 0; const erros = [];
const conserta = async doc => {
  const filhos = Object.keys(doc.constructor.hierarchy ?? {}), o = doc.toObject(); for (const f of filhos) delete o[f];
  const dif = foundry.utils.diffObject(o, arruma(o));
  if (!foundry.utils.isEmpty(dif)) { try { await doc.update(dif); mudados++; } catch (e) { erros.push(`${doc.documentName} ${doc.name ?? doc.id}: ${e.message}`); } }
  for (const f of filhos) { const col = doc[f]; if (col?.contents) for (const c of col.contents) await conserta(c); }
};
const flag = (doc, k) => { for (const e of ESCOPOS) { const v = doc.flags?.[e]?.[k]; if (v !== undefined) return v; } };
const sc = game.scenes.get("TacaDeAmbarCena1"); let d = null;
try { d = await fetch((porNome["taca_de_ambar.json"] ?? [BASE + "taca_de_ambar.json"])[0] + "?t=" + Date.now(), {cache: "no-store"}).then(r => r.json()); } catch (e) {}
const nomes = new Set(d ? [...d.postos.map(p => p.ator), ...(d.npcs ?? []).map(n => n.nome), ...Object.values(d.publico ?? {})] : []);
const docs = [];
if (sc) docs.push(sc);
for (const a of game.actors) if (nomes.has(a.name) || flag(a, "taca") !== undefined || /taca_de_ambar|arcano-taca/.test(a.img + a.prototypeToken.texture.src) || sc?.tokens.some(t => t.actorId === a.id)) docs.push(a);
for (const j of game.journal) if (flag(j, "tacaLocal") !== undefined || /taca_de_ambar|arcano-taca/.test(JSON.stringify(j.toObject()))) docs.push(j);
for (const p of game.playlists) if (/^Taça/.test(p.name) || /taca_de_ambar|arcano-taca/.test(JSON.stringify(p.toObject()))) docs.push(p);
ui.notifications.info(`Taça de Âmbar: conferindo ${docs.length} documentos…`);
for (const doc of docs) await conserta(doc);
// ---- 4) relatório
const lt = Object.entries(trocas).sort((a, b) => b[1] - a[1]).map(([de, n]) => `${n}× de <code>${de}/</code>`);
await ChatMessage.create({whisper: [game.user.id], content: `<p><b>Taça de Âmbar — caminhos consertados</b></p>
<p>Arquivos achados em ${BASE}: ${existe.size}<br>Documentos conferidos: ${docs.length} · documentos alterados (com os de dentro): ${mudados}</p>
${lt.length ? "<p><b>Trocas:</b><br>" + lt.join("<br>") + "</p>" : "<p>Nenhum caminho precisou de troca.</p>"}
${semPar.size ? "<p><b>Arquivos que NÃO existem na pasta do módulo (" + semPar.size + "):</b><br>" + [...semPar].slice(0, 40).join("<br>") + "</p>" : ""}
${erros.length ? "<p><b>Erros:</b><br>" + erros.slice(0, 20).join("<br>") + "</p>" : ""}`});
ui.notifications.info(`Taça de Âmbar: ${mudados} documentos com caminho consertado${semPar.size ? "; " + semPar.size + " arquivos não estão no servidor (veja o chat)" : ""}. Dê F5.`, {permanent: true});
