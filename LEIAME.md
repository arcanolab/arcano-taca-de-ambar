# Taça de Âmbar — módulo para Foundry VTT v14 (dnd5e)

Battlemap da Taça de Âmbar (Westruun, Tal'Dorei) com tudo configurado. Versão 1.1.1, imagens da geração `v1119_1846`.

## Instalar
1. Instale pelo endereço do manifesto: `https://github.com/arcanolab/arcano-taca-de-ambar/releases/latest/download/module.json` (a pasta tem de se chamar `arcano-taca-de-ambar`).
2. Ative o módulo no mundo.
3. Aba **Compêndios** → **Taça de Âmbar** → abra a aventura → **Importar**.
4. Abra a cena **Taça de Âmbar**. Peça F5 aos jogadores.

A aventura traz: 1 cena com 4 níveis (75 tokens já nos lugares, 36 notas), 79 atores, 37 diários, 5 playlists e 3 macros de jogo.

## Macros de jogo (pasta de macros “Taça de Âmbar”)
- **Quebrar ou consertar o DOMO** (ou abra a porta secreta do domo no telhado).
- **O ESPELHO desperta** (ou clique no botão em frente ao estrado, na Sala de Âmbar; também dispara quando um token de jogador entra na sala).
- **Entardecer** — luz natural de fim de tarde.

## Precisa de
- Foundry VTT 14 e sistema dnd5e 5.x. Recomendado: módulo `arcano-doors` (quebrar e consertar o Espelho pela porta).

## Como este módulo é feito
Não edite os arquivos aqui: são gerados. Fonte em `Battlemaps/Taca_de_Ambar/foundry/`: `aventura_taca.json` (a aventura inteira) → `montar_aventura_taca.py` grava o compêndio. Para levar para o pacote um ajuste feito no mundo local: `montar_aventura_taca.py --do-mundo`.
As macros `assets/MACRO_taca_*.js` de instalar por partes continuam no pacote só como reserva; o caminho normal é a aventura.

## Aviso
Contém segredos de mestre e texto baseado em material da Critical Role / Darrington Press (Tal'Dorei). Uso de mesa.
