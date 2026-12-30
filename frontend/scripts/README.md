# scripts: preparar os modelos 3D

Scripts Node que pegam os arquivos baixados do Meshy e geram os GLBs leves que o jogo carrega (em `public/models/`). Não rodam no navegador nem no build: você roda na mão quando chega um modelo ou animação nova.

| Arquivo                            | O que faz                                                                                                                                                                                |
| ---------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `characters/build-characters.mjs`  | Junta o modelo e as animações de cada personagem num GLB comprimido                                                                                                                      |
| `characters/manifest.mjs`          | Lista dos personagens, quais clipes cada um tem, as sequências montadas de partes e os clipes que ficam parados no lugar                                                                 |
| `characters/channels.mjs`          | Contas dos quadros-chave: cortar, acelerar, juntar partes, emprestar de outro corpo (com teste)                                                                                          |
| `characters/pose.mjs`              | Pose do esqueleto quadro a quadro e os ajustes feitos com ela: pé no chão (`grounded`), tronco virado (`skyward`), mãos no colo (`rest`)                                                 |
| `props/build-props.mjs`            | Encolhe os objetos estáticos (tronos, varinha, asas, caveira…)                                                                                                                           |
| `props/manifest.mjs`               | Cada prop: arquivo de origem, vértices, tamanho da textura e ajustes (`sloppy`, `cropZ`, `emissive`…)                                                                                    |
| `props/meshOps.mjs`                | Consertos de malha dos props: tira o rig, corta o fundo, normais zeradas, simplificação solta                                                                                            |
| `props/build-kits.mjs`             | Junta as peças dos kits CC0 (KayKit, Kenney) num GLB por kit                                                                                                                             |
| `film/render.mjs`                  | Filma a cena de `film/film.tsx` quadro a quadro e grava o vídeo da tela de espera (`public/videos/charge.*`)                                                                             |
| `film/studio.tsx`, `film/race.tsx` | O estúdio que os filmes dividem, e o vídeo de abertura (corrida no deserto): `FILM=race OUT=<pasta> node scripts/film/render.mjs 1280 720`; com `STILLS=0.7` só tira fotos para conferir |
| `gltf/io.mjs`                      | Leitor/gravador de GLB comum (meshopt pronto), `exists` e a pasta de saída (`--out`)                                                                                                     |
| `gltf/ktx2.mjs`                    | Troca as texturas por KTX2 (os builds chamam no fim; serve para converter um GLB avulso)                                                                                                 |
| `contract/generate-schema.mjs`     | Gera `contracts/game.schema.json` dos tipos do TS (`npm run schema`); ver [contracts/README.md](../../contracts/README.md)                                                               |

Os três builds aceitam `--out <pasta>`: grava fora de `public/models/`, para comparar com o que já está no jogo. Os builds são determinísticos (mesma entrada, mesmo arquivo, byte a byte).

Como rodar, padrão de nomes e pastas: [docs/assets.md](../../docs/assets.md).
