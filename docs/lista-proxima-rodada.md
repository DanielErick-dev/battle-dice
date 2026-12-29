# Lista da próxima rodada

Montada com o Daniel a partir de 25/12/2026. **Começou em 26/12/2026, parou no mesmo dia (carregador quebrado) e foi retomada em 28/12/2026.**

**Permissões para essa rodada (Daniel, 25/12):** commit e push à vontade, incluindo as correções da noite de 25/12; navegador escondido liberado; processador sem limite (ninguém em casa); gerar a arte das cartas da Morwen; um agente revisor no final. Depois ele testa tudo.

- [x] **1. Morwen (ex-Bruxa):** refazer habilidade, passiva, cartas, animações e visual. Detalhes em [morwen-kit.md](morwen-kit.md). *Tudo decidido.*
  - Regras, 5 cartas, bots e testes; online incluído (servidor reconstruído).
  - Bichos no mapa: lobo, aranha, sapo, filhotes e as três formas dela.
  - Animações de tudo: Morwen, bichos e vítimas (arrastada, engolida, cuspida, presa).
  - Arte pintada das 5 cartas.
  - Partidas simuladas para medir a força, em 1 contra 1, mais jogadores e duplas.
- [x] **2. Necromante, animação de levantar os mortos (a entrada no menu):** os braços ficam colados no corpo, só os antebraços abrem. Refazer no Blender com os cotovelos longe do tronco e os braços subindo de verdade, como quem puxa os mortos do chão.
  - Manter os tempos em que os ossos sobem (`introBones` em `sheets/necromancer.ts`) ou ajustá-los junto.
  - Guardar a animação antiga.
  - Renderizar o movimento inteiro, de frente e de lado, e **olhar se ficou bom** antes de entregar (pedido do Daniel).
- [x] **3. Necromante, gesto da habilidade na partida:** olhar a animação completa de hoje, refazê-la com os braços soltos do corpo, mais natural e fluida, e usá-la como gesto (`cast`) dentro do jogo. Para a entrada no menu, o Claude escolhe a versão que ficar melhor (Daniel, 25/12).
- [ ] **4. Filme da tela de carregamento (`public/videos/charge`):** o Daniel achou engraçado, mas abaixo do nível, e sente falta de som. O arquivo não tem áudio nenhum. 
  - **Em andamento (28/12):** o Daniel está gerando os clipes curtos no Gemini; o primeiro protótipo (Coringa e Encantadora, 10 s, 1280×720) mostra a direção, ainda não é o final.
  - **Direção do Daniel (25/12):** gerar com IA em pedaços e juntar tudo num vídeo só. Procurar depois a ferramenta (o conector do ElevenLabs já ligado gera vídeo, mas gasta créditos: estimar o custo e pedir o ok antes).
  - **Som:** pôr trilha. Se a pessoa recarregar a página e ficar mudo, tudo bem.
- [x] **5. No fim:** agente revisor sobre tudo, corrigir o que ele achar, conferir na tela e entregar o relatório.

**Se o limite de uso bater:** continuar sozinho quando voltar (pedido do Daniel). No começo da rodada, criar o lembrete agendado que retoma esta lista; apagá-lo no fim. Marcar aqui cada item pronto e fazer commit por etapa, para retomar do ponto certo.

**Fora desta rodada**
- O filme (item 4) espera os clipes que o Daniel está fazendo no Gemini.
- Outros personagens (Cronos em diante): reformular **em outro dia**, com ele.

## Extras aprovados pelo Daniel (25/12), depois dos itens 1 a 3

Ordem: **A, C, F, H, B, G, D, E**. O item 5 (revisor e relatório) vem depois de tudo.

- [x] **A.** Tentar reproduzir a tela preta do inferno no navegador e confirmar a correção.
- [x] **B.** Trilha na tela de carregamento atual, que serve depois para o vídeo novo.
- [x] **C.** Sons dos bichos e das cartas da Morwen.
- [x] **D.** Gesto da habilidade para Alva, Coringa, Escriba e Têmis.
- [x] **E.** Entrada e gesto para Auric, Guardião, Kage e Seraphiel (as duas formas). O Anjo Caído aparece no menu inicial e em Personagens, com entrada e altar próprios (Daniel, 28/12).
- [x] **F.** Partidas online completas com dois navegadores e em tela de celular, procurando textos sobrepostos e travadas.
- [x] **G.** Relatório de equilíbrio de todos os personagens, solo e duplas: só números e propostas, sem mudar nada.
- [x] **H.** Propostas detalhadas de Cronos, Necromante, Arqueira, Monge e Vinicius, no nível da Morwen, para ele só escolher.
