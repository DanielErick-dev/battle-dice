# unlocks: personagens e cartas bloqueados por nível

Alguns personagens só abrem quando a pessoa sobe de nível no [Organizador](../../../../backend/README.md#níveis-do-organizador), concluindo tarefas. Com o login pelo Organizador ligado, cada um tem o **próprio** nível, e quem não entrou ou é convidado fica só com os livres. Sem ele, o nível do dono do jogo vale para todos. Quem decide é o servidor; aqui só chega o número.

- O nível exigido fica na ficha do personagem (`unlockLevel` em `characters/sheets/<id>.ts`). Sem ele, o personagem é livre.
- O nível de uma carta fica no `CARD_CATALOG` (`unlockLevel`); `cardLockedUntil` diz se ela ainda está fechada. Quem monta o baralho é o `characterDeck`, com o `level` de cada jogador (`NewPlayer.level`): na partida local, o deste navegador; no online, o servidor pergunta o de cada um.
- `useLevel()` pergunta o nível ao servidor (`GET /progress`), de novo a cada volta para a aba e quando outra pessoa entra, e guarda o último no navegador. Assim o bloqueio também vale com o servidor fora do ar.
- `null` quer dizer "sem Organizador ligado": tudo aberto.
- `lockedUntil` diz em que nível abre; `openSeats` troca um personagem bloqueado pelo padrão.

No online e no modo festa quem garante é o servidor (`CHARACTER_LOCKED`). Na partida local é só o navegador, então quem mexer no armazenamento dele consegue burlar.
