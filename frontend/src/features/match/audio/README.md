# match/audio: som da partida

Quase todo o som é **sintetizado no navegador** (Web Audio API), sem arquivos de áudio. Só as falas dos personagens e a trilha da tela de carregamento são gravações.

| Arquivo           | O que faz                                                                                                                                                                      |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `soundEffects.ts` | Cada efeito do jogo (dado, passo, armadilha…) montado com o `synth`                                                                                                            |
| `beastSounds.ts`  | As vozes das feras da Morwen: uivo, rosnado e mordida do lobo, patas e fio da aranha, coaxo, língua e engolida do sapo                                                         |
| `deadSounds.ts`   | Os mortos do Necromante: alma, ossos, dados do duelo, praga, mãos da cova, Colosso e a Noite dos Mortos                                                                        |
| `music.ts`        | Toca a música de fundo, gerada nota a nota                                                                                                                                     |
| `score.ts`        | A partitura: o que soa em cada passo (bordão, acordes, sinos e batida em ré frígio), sem Web Audio, testada                                                                    |
| `ambience.ts`     | O ambiente: mar, chuva e, nos mapas com fogo aceso (masmorra e terra devastada), braseiros estalando                                                                           |
| `curtainMusic.ts` | A trilha da tela de carregamento: segue tocando quando uma cortina dá lugar a outra e some quando a última sobe. Depois de recarregar a página, só toca após o primeiro clique |
| `voices.ts`       | Falas dos personagens: uma pasta por personagem em `public/audio/voices/<id>/`, arquivos `<id>-<fala>.mp3` (ex.: `themis/themis-intro.mp3`, `zarek/zarek-intro.mp3`)           |
| `matchAudio.ts`   | Decide **qual** som tocar a partir das mudanças da `MatchView`                                                                                                                 |

Falas: uma de cada vez (`VoiceSlot`, uma fala nova corta a anterior), nenhuma durante uma animação pulada, e todas as do elenco são pré-carregadas quando a cortina da partida sobe (`voiceFilesOf`). Falas de kit só tocam para o dono certo: a chama negra que o Zarek põe não fala com a voz da Kage, nem o atropelo da Akane com a do Bjorn.

O motor (`audioEngine.ts`) e os blocos de síntese (`synth.ts`) ficam em `features/shared/audio/`, porque o menu também os usa.

Quem liga isso à tela são os hooks `useGameAudio` (cria o motor), `useMatchAudio` (escuta a view) e `useCurtainMusic` (trilha do carregamento), em `../hooks/`.
