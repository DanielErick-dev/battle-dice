# codex: as telas Personagens e Cartas

## Personagens

Rota `/personagens`, aberta pelo botão **Personagens** do menu principal.

- `CharactersScreen.tsx`: a lista dos personagens, o palco 3D do escolhido (o mesmo do menu) e quatro abas:
  - **Estilo**: o papel e como o personagem vence;
  - **Habilidade**: nome, carga e a descrição de `shared/text/abilityText.ts`;
  - **Cartas**: as cartas exclusivas dele, desenhadas com o `CardView` da partida;
  - **Dicas**: as dicas de jogo.
- O texto de estilo e as dicas ficam em `features/characters/guide.ts` (um por personagem; o tipo obriga a ter todos).

`codex` importa `menu` (o palco) e `match` (as cartas); ninguém importa `codex`.

## Cartas

Rota `/cartas`, pelo botão **Cartas** do menu.

- `CardsScreen.tsx`: todas as cartas, separadas por baralho (comum, cartas de nível, relíquias do Céu, a do Inferno, cada personagem), com busca e filtro por raridade e baralho. Clicar numa carta abre ela grande, com a forma fundida ao lado; as setas passam para a próxima.
- `cardCollection.ts`: monta os grupos a partir do `CARD_CATALOG` e filtra. Carta nova no catálogo aparece sozinha.
- `LockedCard.tsx`: a carta que o nível ainda não abriu, apagada sob correntes e um cadeado dourado com o nível.
