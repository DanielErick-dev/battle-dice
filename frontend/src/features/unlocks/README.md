# unlocks: personagens bloqueados por nível

Alguns personagens só abrem quando o **dono do jogo** sobe de nível no [Organizador](../../../../backend/README.md#níveis-do-organizador), concluindo tarefas. O nível é um só e vale para todos: amigos, convidados, bots e partida local.

- O nível exigido fica na ficha do personagem (`unlockLevel` em `characters/sheets/<id>.ts`). Sem ele, o personagem é livre.
- `useLevel()` pergunta o nível ao servidor (`GET /progress`), de novo a cada volta para a aba, e guarda o último no navegador. Assim o bloqueio também vale com o servidor fora do ar.
- `null` quer dizer "sem Organizador ligado": tudo aberto.
- `lockedUntil` diz em que nível abre; `openSeats` troca um personagem bloqueado pelo padrão.

No online e no modo festa quem garante é o servidor (`CHARACTER_LOCKED`). Na partida local é só o navegador, então quem mexer no armazenamento dele consegue burlar.
