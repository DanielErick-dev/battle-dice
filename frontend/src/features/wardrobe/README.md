# Guarda-roupa (`features/wardrobe`)

Cada personagem tem dois trajes além do original. São só aparência: não mudam regra nenhuma.

- **O que é um traje**: `features/characters/looks/index.ts` (nome, descrição, cores). Um traje tinge a pintura do
  próprio modelo no shader (`looks/dye.ts`: "esta faixa de cor vira aquela"), então dobras, costuras e desgaste
  continuam lá, sem baixar outro modelo. Pode ter também centelhas em volta (`LookSparks`) e uma coroa.
- **Como abre** (`wardrobe.ts`): o primeiro, terminando 2 partidas com o personagem; o segundo, vencendo 3. Contam as
  partidas desta tela (`preferences.localMastery`) e as online (`GET /me/stats`, a última resposta fica guardada em
  `preferences.onlineMastery`). Partida local com menos de 3 rodadas não conta, nem a de bots.
- **Quem veste**: a escolha fica neste navegador (`preferences.looks`). Nas partidas daqui todas as pessoas usam os
  trajes deste navegador e os bots vão de original. Online, o traje viaja com o assento da sala (`look`) e entra na
  partida em `Player.look`, por isso todos os jogadores e a TV veem o mesmo.
- **Onde escolher**: `LookPicker`, em Personagens → Trajes, na montagem da partida e na sala online. Clicar num traje
  fechado só o experimenta no palco.

O servidor confere só o formato do nome do traje, não se ele está aberto: é cosmético e a contagem é do navegador.
Um nome que esta versão não conhece aparece como o original. Em desenvolvimento, Personagens → Trajes tem uma
caixinha que abre todos.
