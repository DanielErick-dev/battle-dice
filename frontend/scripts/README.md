# scripts: preparar os modelos 3D

Scripts Node que pegam os arquivos baixados do Meshy e geram os GLBs leves que o jogo carrega (em `public/models/`). Não rodam no navegador nem no build: você roda na mão quando chega um modelo ou animação nova.

| Arquivo                                      | O que faz                                                                                                                                               |
| -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `characters/build-characters.mjs`            | Junta o modelo e as animações de cada personagem num GLB comprimido                                                                                     |
| `characters/far-bodies.mjs`                  | Escreve `far/<id>.bin`: uns 11 mil triângulos sobre os mesmos vértices do GLB, para o personagem pequeno na tela. Rode depois do `build-characters.mjs` |
| `characters/manifest.mjs`                    | Lista dos personagens, quais clipes cada um tem, as sequências montadas de partes e os clipes que ficam parados no lugar                                |
| `characters/channels.mjs`                    | Contas dos quadros-chave: cortar, acelerar, juntar partes, emprestar de outro corpo (com teste)                                                         |
| `characters/pose.mjs`                        | Pose do esqueleto quadro a quadro e os ajustes feitos com ela: pé no chão (`grounded`), mãos no colo (`rest`)                                           |
| `characters/hair.mjs`                        | Cabelo comprido solto dos braços (`armHair` no manifest)                                                                                                |
| `characters/face.mjs`                        | Reduz os vértices do corpo sem tocar no rosto (`keepFace` no manifest)                                                                                  |
| `characters/facePaint.mjs`                   | Dá ao rosto uma faixa própria da pintura, com margem de pele, para a roupa vizinha não vazar (`keepFace`)                                               |
| `characters/twinEyes.mjs`                    | Copia o olho bom, espelhado, sobre o que a Meshy pintou em pedaços (`eyes` no manifest)                                                                 |
| `characters/skirt.mjs`                       | Pano comprido na frente das pernas, repartido entre as duas sem esticar (`legSkirt` no manifest)                                                        |
| `characters/parting.mjs`                     | Separa o que a Meshy fundiu: acha as pontes mais finas entre dois lados da malha, corta e tapa os buracos                                               |
| `characters/body.mjs`                        | O que os quatro abaixo leem do corpo (malha, ossos, pesos) e como devolvem os pesos novos                                                               |
| `characters/sleeves.mjs`                     | Manga larga solta do corpo e das pernas, para não rasgar quando o braço sobe (`sleeves` no manifest)                                                    |
| `characters/coat.mjs`                        | Casaco comprido solto das pernas, pendurado em tiras de ossos próprios que o jogo balança (`coat` no manifest)                                          |
| `characters/hairFall.mjs`                    | Cabelo comprido preso numa corrente de ossos própria (`hairFall` no manifest)                                                                           |
| `characters/hairTips.mjs`                    | Escurece as pontas de mecha que a Meshy pintou de pele (`hairTips` no manifest)                                                                         |
| `characters/closeUps.mjs`                    | Repinta íris e lábios em alta resolução (`closeUps` no manifest: Kage e Afrodite)                                                                       |
| `characters/hairStrands.mjs`                 | Cabelo em mechas soltas, cada uma com ossos próprios que o jogo balança (`hairStrands` no manifest)                                                     |
| `characters/mittens.mjs` | Juntas de dedos para corpos que vieram sem: nós dos dedos, meio e polegar, que o jogo fecha em volta do que a mão segura (`mittens` no manifest, medidas em metros a partir do pulso) |
| `characters/openSkirt.mjs`                   | Abre a saia fundida na frente das pernas (Afrodite)                                                                                                     |
| `characters/velvet.mjs`                      | Tinge e escurece o tecido do vestido (`velvet` no manifest)                                                                                             |
| `characters/handSkin.mjs`                    | Iguala a cor das mãos à do rosto (`handSkin` no manifest)                                                                                               |
| `characters/fingers.mjs`, `name-fingers.mjs` | Acerta os dedos que a Meshy nomeou trocado; roda na mão, em cima do export                                                                              |
| `props/build-props.mjs`                      | Encolhe os objetos estáticos (tronos, varinha, asas, caveira…)                                                                                          |
| `props/manifest.mjs`                         | Cada prop: arquivo de origem, vértices, tamanho da textura e ajustes (`sloppy`, `cropZ`, `emissive`…)                                                   |
| `props/meshOps.mjs`                          | Consertos de malha dos props: tira o rig, corta o fundo, normais zeradas, simplificação solta                                                           |
| `props/build-kits.mjs`                       | Junta as peças dos kits CC0 (KayKit, Kenney) num GLB por kit                                                                                            |
| `film/render.mjs`                            | Filma a cena de `film/film.tsx` quadro a quadro e grava o vídeo da tela de espera (`public/videos/charge.*`)                                            |
| `film/studio.tsx`                            | O estúdio da filmagem: câmera, luz e personagens correndo; com `STILLS=0.7` o `render.mjs` só tira fotos para conferir                                  |
| `gltf/io.mjs`                                | Leitor/gravador de GLB comum (meshopt pronto), `exists` e a pasta de saída (`--out`)                                                                    |
| `gltf/ktx2.mjs`                              | Troca as texturas por KTX2 (os builds chamam no fim; serve para converter um GLB avulso)                                                                |
| `contract/generate-schema.mjs`               | Gera `contracts/game.schema.json` dos tipos do TS (`npm run schema`); ver [contracts/README.md](../../contracts/README.md)                              |

Os três builds aceitam `--out <pasta>`: grava fora de `public/models/`, para comparar com o que já está no jogo. Os builds são determinísticos (mesma entrada, mesmo arquivo, byte a byte).

Como rodar, padrão de nomes e pastas: [docs/assets.md](../../docs/assets.md).
