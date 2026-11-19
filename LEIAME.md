# Taça de Âmbar — módulo para Foundry VTT v14 (dnd5e)

Battlemap da Taça de Âmbar (Westruun, Tal'Dorei) com tudo configurado. Versão 1.0.0, imagens da geração `v1119_1846`.

## Instalar
1. Ponha esta pasta em `Data/modules/arcano-taca-de-ambar` (ou instale pelo endereço do `module.json` do release).
2. Ative o módulo no mundo. Ao entrar como mestre aparece a pergunta **Instalar a Taça de Âmbar?** Aceite e espere as mensagens terminarem.
3. Peça F5 aos jogadores.

Para repetir depois: macro **Taça — Instalar ou atualizar TUDO** (pasta de macros “Taça de Âmbar”), ou no console `game.modules.get("arcano-taca-de-ambar").api.instalar()`.
Rodar de novo não apaga ajustes manuais da cena e só cria o que falta.

## O que o instalador faz, na ordem
1. `MACRO_taca_atores.js` — atores do mundo que a cena usa (só os que faltam, pelo nome).
2. `MACRO_taca_criar_ou_atualizar.js` — cena, 4 níveis, paredes, portas, janelas, luzes, sons, regiões, playlists.
3. `MACRO_taca_npcs.js` — NPCs da casa. 4. `MACRO_taca_tokens.js` — tokens nos lugares. 5. `MACRO_taca_diarios.js` — diários e notas no mapa.
6. `MACRO_taca_traduzir.js` — fichas em português. 7. `MACRO_taca_reforcos.js` — Pimm e Grisk (ND 10). 8. `MACRO_taca_gaiolas.js` — playlist dos sons das gaiolas.

## Macros de jogo
- **Quebrar ou consertar o DOMO** (ou abra a porta secreta do domo no telhado).
- **O ESPELHO desperta** (ou clique no botão em frente ao estrado, na Sala de Âmbar; também dispara quando um token de jogador entra na sala).
- **Entardecer** — luz natural de fim de tarde.

## Precisa de
- Foundry VTT 14 e sistema dnd5e 5.x (os NPCs copiam fichas do compêndio de monstros do sistema).
- Recomendado: módulo `arcano-doors`, para quebrar e consertar o Espelho pela porta. Sem ele, use a macro.

## Como este módulo é feito
Não edite os arquivos aqui: eles são gerados. Fonte: `Battlemaps/Taca_de_Ambar/foundry/gerar_cena_taca.py` e depois `montar_modulo_taca.py`.

## Aviso
Contém segredos de mestre e texto baseado em material da Critical Role / Darrington Press (Tal'Dorei). Uso de mesa; não redistribuir publicamente.
