# Encantadora Carmesim: falas para o ElevenLabs

Mesmo esquema das outras: intro, habilidade (várias tomadas para sortear), uma fala por carta e falas de momentos do kit.
Os créditos do mês acabaram em 10/12. Gerar quando renovarem, com a voz escolhida pelo Daniel.

## Voz
Feminina, adulta, sedutora e teatral, com um toque de deboche. Português do Brasil.
Antes de gerar, mandar ao Daniel 3 ou 4 prévias gratuitas (`preview_url`) para ele escolher pelo ouvido.

## Falas
Tags de áudio do modelo eleven_v4 entre colchetes.

### Intro (menu)
1. `[sedutora] Dance comigo... você não tem escolha.`

### Baile Carmesim (habilidade, sorteia uma)
2. `[ri baixinho] Que comece o baile.`
3. `[canta] Um, dois, três... para onde eu mandar.`
4. `[sussurra] Os fios são meus. Os passos também.`

### Encanto (alguém fica encantado, sorteia uma)
5. `[sussurra] Agora você é meu.`
6. `[ri] Mais um coração na minha coleção.`

### "Você não pode atacar quem ama" (encantado tenta atacar)
7. `[carinhosa] Amor, você não pode atacar quem ama.`
8. `[ri] Tsc, tsc... você me ama demais pra isso.`

### Cartas
9. Beijo Encantado: `[sussurra] Um beijo... e você é meu.`
10. Valsa Forçada: `[ri] Troquem de par!`
11. Coração Emprestado: `Seu coração bate por mim... e paga por mim.`
12. Escudo de Amor (quando dispara): `[ri] Achou que ia me acertar? Ele te ama mais.`
13. Grande Baile (triunfo): `[teatral] Todos ao salão! Esta noite, todos dançam pra mim!`

### Momentos
14. Encanto quebrado pelo Elixir: `[irritada] Ninguém foge do meu baile por muito tempo...`

## Onde ligar no código (quando os arquivos chegarem)
- Intro: `introVoice` em `features/characters/sheets/enchantress.ts`.
- Habilidade: `ABILITY_VOICES.crimsonBall` em `features/match/audio/voices.ts`.
- Cartas: `CARD_VOICES` (enchantedKiss, forcedWaltz, borrowedHeart, loveShield, grandBall).
- Encanto, amor e elixir: um `ENCHANTRESS_VOICES { charmed, refused, broken }` tocado pelos eventos `charmed`, `loveRefused` e `charmFaded` com `broken`.
- Arquivos em `public/audio/voices/enchantress/`, normalizados com loudnorm I=-19 TP=-2.
