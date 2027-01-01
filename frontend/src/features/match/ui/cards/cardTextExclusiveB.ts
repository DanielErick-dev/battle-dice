import {
  CLING_REACH,
  CLING_ROUNDS,
  MOON_ROUNDS,
  SHE_WOLF_REACH,
  SHE_WOLF_RUN,
  WHISTLE_YANK,
} from "@/game/domain/characters/morwen/cards";
import { TADPOLE_SPIT, TONGUE_REACH } from "@/game/domain/characters/morwen/frog";
import { NIGHT_STEP, REBIRTH_REACH } from "@/game/domain/characters/necromancer/dead";
import { PLAGUE_ROUNDS } from "@/game/domain/characters/necromancer/falls";
import { COLOSSUS_DEAD, COLOSSUS_ROUNDS, NIGHT_ROUNDS, PLAGUE_REACH } from "@/game/domain/characters/necromancer/cards";
import { CUB_DRAG, TWIN_FOOD, TWIN_ROUNDS } from "@/game/domain/characters/morwen/wolf";
import {
  ALL_IN_JACKPOT_STOLEN,
  ALL_IN_STOLEN,
  BLUFF_BACK,
  BLUFF_ENERGY,
  COIN_BACK,
  COIN_ENERGY,
  ROULETTE_BACK,
  ROULETTE_ENERGY,
  ROULETTE_PUSH,
} from "@/game/domain/characters/jester/cards";
import { BORROWED_ENERGY, KISS_ROUNDS } from "@/game/domain/characters/enchantress/cards";
import { GRAND_BALL_REACH, GRAND_BALL_ROUNDS } from "@/game/domain/characters/enchantress/ball";
import {
  ECLIPSE_CARDS,
  ECLIPSE_ENERGY,
  ECLIPSE_ROUNDS,
  SILENT_STEP_CHARGE,
  SILENT_STEP_ROUNDS,
  SILENT_STEP_WALK,
} from "@/game/domain/characters/warden/cards";
import {
  ECLIPSE_TRAP_GAP,
  GHOST_ENERGY,
  GHOST_RANGE,
  GHOST_RANGE_HIDDEN,
  GHOST_TRAPS,
} from "@/game/domain/characters/warden/specters";
import {
  DELUGE_FLOODS,
  DELUGE_RIDE,
  REVERSE_ROUNDS,
  TUNNEL_RANGE,
  TUNNEL_WHIRLPOOL,
  UNDERTOW_AHEAD,
  UNDERTOW_CHARGE,
} from "@/game/domain/characters/auric/cards";
import { LEVIATHAN_ROUNDS, LEVIATHAN_WAVE } from "@/game/domain/characters/auric/tide";
import {
  FLAGELLATION_BACK,
  FLAGELLATION_CHARGE,
  FLAGELLATION_INK,
  JUDGMENT_CLAUSES,
  JUDGMENT_MAX_WALK,
  JUDGMENT_POISON,
  JUDGMENT_STEP,
  TAMPERED_DISCOUNT,
  TAMPERED_EXTRA,
} from "@/game/domain/characters/scribe/cards";
import { ASH_ENERGY, ASH_INK, FLESH_PUSH, SEAL_RANGE } from "@/game/domain/characters/scribe/seals";
import { SCROLL_BREAK_ENERGY } from "@/game/domain/characters/scribe/contract";
import {
  AVALANCHE_ENERGY,
  AVALANCHE_MOMENTUM,
  AVALANCHE_STEP,
  HUNT_BLAST,
  HUNT_DEBT,
  HUNT_PUSH,
  HUNT_STEP,
  SCENT_EXTRA,
  SCENT_RANGE,
  SCENT_STEP,
} from "@/game/domain/characters/bjorn/cards";
import { CRYSTAL_PUSH, CRYSTAL_ROUNDS, CRYSTAL_ROW } from "@/game/domain/characters/bjorn/crystals";
import { BRUTE_PUSH, TRAMPLE_PUSH } from "@/game/domain/characters/bjorn/untamed";
import {
  APOCALYPSE_DEPTH,
  APOCALYPSE_GATE_TURNS,
  ASH_AURA_ENERGY,
  ASH_AURA_REACH,
  GRACE_FLIGHT_STEP,
  JUDGMENT_PICKS,
  JUDGMENT_STEP as SERAPH_JUDGMENT_STEP,
  PILLAR_BONUS,
  PRAYER_CHARGE,
} from "@/game/domain/characters/seraphiel/cards";
import { HARVEST_PER_CARD, MALWARE_CARDS } from "@/game/domain/characters/alva/cards";
import type { CardId } from "@/game/domain/cards/catalog";

/** Character cards, the Shadow Warden to the Fallen Seraph (see cardText.ts). */
export const EXCLUSIVE_CARD_TEXT_B = {
  silentStep: {
    name: "Passo Sem Rastro",
    description: `Suma nas sombras por ${SILENT_STEP_ROUNDS} rodada e ganhe +${SILENT_STEP_CHARGE} de carga no Roubo de Face. Já invisível, avance ${SILENT_STEP_WALK} casas em silêncio.`,
  },
  ghostTrap: {
    name: "Armadilha Fantasma",
    description: `Arme ${GHOST_TRAPS} Armadilhas das Sombras que só você vê, até ${GHOST_RANGE} casas à frente (${GHOST_RANGE_HIDDEN} se estiver invisível). Quem passar ou parar nelas perde 1 carta aleatória e ${GHOST_ENERGY} de energia para você.`,
  },
  hollowClone: {
    name: "Clone Oco",
    description:
      "Fique invisível e deixe um Clone Oco no seu lugar, andando com o próprio dado. Ele some quando alguém mirar uma carta ou habilidade nele (você aparece) ou quando você mexer no mapa.",
  },
  hollowMirror: {
    name: "Espelho Oco",
    description:
      "A próxima habilidade roubada que você usar neste turno dispara sem sair do espaço dela. Exige ter uma habilidade roubada guardada.",
  },
  facelessEclipse: {
    name: "Eclipse do Sem Rosto",
    description: `Triunfo. Fique invisível por ${ECLIPSE_ROUNDS} rodadas, zere a carga de todos os oponentes, roube ${ECLIPSE_CARDS} cartas e ${ECLIPSE_ENERGY} de energia de cada um e arme uma armadilha a ${ECLIPSE_TRAP_GAP} casas à frente de cada rival (quem cair perde a vez e te dá +1 de carga).`,
  },
  purifyingUndertow: {
    name: "Ressaca Purificadora",
    description: `Alague a sua casa e as ${UNDERTOW_AHEAD} à frente para sempre, lavando o que os outros deixaram nelas, e ganhe +${UNDERTOW_CHARGE} de carga no Domínio Abissal.`,
  },
  reverseCurrent: {
    name: "Correnteza Reversa",
    description: `Por ${REVERSE_ROUNDS} rodadas, o oponente que rolar o dado em cima de uma casa alagada anda para trás.`,
  },
  currentTunnel: {
    name: "Túnel das Correntezas",
    description: `Numa casa alagada, mergulhe e emerja na casa alagada mais distante à frente (até ${TUNNEL_RANGE}), surfando ao sair. Um redemoinho fica onde você estava e puxa os oponentes a até ${TUNNEL_WHIRLPOOL} casas.`,
  },
  seaDragonDive: {
    name: "Mergulho do Dragão Marinho",
    description: `Desperta o Leviatã: ele salta agora e a cada ${LEVIATHAN_ROUNDS} rodadas. Cada salto deixa todos os oponentes 1 rodada sem jogar e alaga ${LEVIATHAN_WAVE} casas onde a onda rebenta, no líder.`,
  },
  sunkenDeluge: {
    name: "Dilúvio do Reino Submerso",
    description: `Triunfo. Lava todo feitiço dos oponentes no mapa (até ${DELUGE_FLOODS} dessas casas viram água), puxa os oponentes em terra seca para a água mais próxima e faz o Leviatã saltar. No Reino Submerso, você ainda surfa +${DELUGE_RIDE} casas.`,
  },
  selfFlagellation: {
    name: "Tinta de Autoflagelo",
    description: `Recue ${FLAGELLATION_BACK} casas e ganhe +${FLAGELLATION_INK} Gotas de Tinta e +${FLAGELLATION_CHARGE} de carga no Contrato Envenenado.`,
  },
  bloodAndAshSeals: {
    name: "Selos de Sangue e Cinza",
    description: `Escreve 2 selos iguais até ${SEAL_RANGE} casas à frente ou atrás. Carne: quem parar volta ${FLESH_PUSH} casas e tem 1 carta envenenada. Cinza: blefe; quem parar (ou a água que o lavar) te dá +${ASH_INK} de tinta e +${ASH_ENERGY} de energia.`,
  },
  tamperedClause: {
    name: "Cláusula Adulterada",
    description: `Num oponente sob profecia: +${TAMPERED_EXTRA} cláusulas secretas e suas cartas custam ${TAMPERED_DISCOUNT} a menos. Sem profecia: escreve uma na hora, sem gastar tinta.`,
  },
  cursedHandSpasm: {
    name: "Espasmo da Mão Maldita",
    description:
      "O oponente joga na hora 1 carta aleatória da mão, de graça. Envenenada, vira contra ele; um pergaminho é rasgado sem ele escolher.",
  },
  livingGrimoire: {
    name: "Juízo Final do Grimório Vivo",
    description: `Triunfo. ${JUDGMENT_POISON} cartas de cada oponente sem proteção são envenenadas. Por carta envenenada ou pergaminho nas mãos deles, +1 de energia e +${JUDGMENT_STEP} casas (até ${JUDGMENT_MAX_WALK}). Sua tinta enche e uma profecia de ${JUDGMENT_CLAUSES} cláusulas cai no líder.`,
  },
  sealedScroll: {
    name: "Pergaminho Selado",
    description: `Do Contrato Envenenado. Não pode ser jogado. Rasgue por ${SCROLL_BREAK_ENERGY} de energia: o verdadeiro acaba com o contrato; o falso espalha o veneno.`,
  },
  scentOfBlood: {
    name: "Faro de Sangue na Neve",
    description: `Avance ${SCENT_STEP} casas; com um oponente a até ${SCENT_RANGE} casas à frente, +${SCENT_EXTRA} (atropelando quem estiver no caminho).`,
  },
  doubleImpact: {
    name: "Impacto Duplo",
    description: `Até o fim do seu próximo turno, o atropelo joga o dobro: ${TRAMPLE_PUSH * 2} casas, ou ${BRUTE_PUSH * 2} na Fúria Indomável.`,
  },
  glacialPunch: {
    name: "Soco Sísmico Glacial",
    description: `${CRYSTAL_ROW} cristais de gelo brotam logo à frente de cada oponente por ${CRYSTAL_ROUNDS} rodadas. Quem entrar ou parar num deles é arremessado ${CRYSTAL_PUSH} casas para trás (você os ignora).`,
  },
  avalanche: {
    name: "Avalancha Imparável",
    description: `Dispare ${AVALANCHE_STEP} casas. Cada oponente atropelado te dá +${AVALANCHE_MOMENTUM} casas de embalo e +${AVALANCHE_ENERGY} de energia, em cadeia.`,
  },
  glacialHunt: {
    name: "Caçada do Alfa Glacial",
    description: `Triunfo. Fúria Indomável (ou +2 rodadas), avance ${HUNT_STEP} casas jogando ${HUNT_PUSH} para trás quem atravessar ou estiver a até ${HUNT_BLAST} de onde parar, cristais à frente de todos, e cada atingido fica com −${HUNT_DEBT} nos próximos dados.`,
  },
  swiftPrayer: {
    name: "Prece Acelerada",
    description: `+${PRAYER_CHARGE} de carga na Bênção do Serafim (acelera o Eco Celestial).`,
  },
  graceFlight: {
    name: "Voo da Graça",
    description: `Avance ${GRACE_FLIGHT_STEP} casas para cada carta do Céu na mão de qualquer jogador.`,
  },
  firmamentPortal: {
    name: "Portal do Firmamento",
    description:
      "Teleporte para a casa do Céu mais próxima à frente e suba por ela. Sem uma à frente, não pode ser usada.",
  },
  holyPillar: {
    name: "Pilar de Luz Sagrada",
    description: `Ganhe 1 bênção aleatória do Céu e, enquanto tiver qualquer bênção ativa, +${PILLAR_BONUS} em toda rolagem.`,
  },
  seraphJudgment: {
    name: "Juízo do Serafim",
    description: `Triunfo. Todas as suas bênçãos ativas dobram; escolha ${JUDGMENT_PICKS} bênçãos do Céu e receba cada uma em dobro; avance ${SERAPH_JUDGMENT_STEP} casas por oponente no Céu.`,
  },
  darkRite: { name: "Rito Sombrio", description: `+${PRAYER_CHARGE} de carga no Arrasto Infernal.` },
  celestialDesecration: {
    name: "Profanação Celestial",
    description: "Destrói todas as cartas do Céu da mão do oponente escolhido.",
  },
  abyssRift: {
    name: "Fenda do Abismo",
    description: "Abre uma fenda sob um oponente e o manda para o Inferno, sem gastar a carga do Arrasto.",
  },
  ashAura: {
    name: "Aura de Cinzas",
    description: `Oponentes a até ${ASH_AURA_REACH} casas perdem ${ASH_AURA_ENERGY} de energia e sofrem a maldição do Inferno onde estão (perdem 1 carta).`,
  },
  apocalypseFall: {
    name: "Queda do Apocalipse",
    description: `Triunfo. Todos os oponentes vão para o Inferno, ${APOCALYPSE_DEPTH} casas mais fundo. Por ${APOCALYPSE_GATE_TURNS} rodadas, onde você parar abre um portal para o Inferno na casa logo atrás.`,
  },
  apocalypseProtocol: {
    name: "Protocolo Apocalipse",
    description: `Injeta ${MALWARE_CARDS} Corrompidas em todos os oponentes, explode a Sobrecarga de Memória na hora e você avança ${HARVEST_PER_CARD} casas por carta destruída.`,
  },
  enchantedKiss: {
    name: "Beijo Encantado",
    description: `Escolha um rival a qualquer distância: ele fica encantado por ${KISS_ROUNDS} rodadas (soma ao que já tinha).`,
  },
  forcedWaltz: {
    name: "Valsa Forçada",
    description: "Dois encantados trocam de lugar: o mais à frente e o mais atrás. Nenhuma das casas faz efeito.",
  },
  borrowedHeart: {
    name: "Coração Emprestado",
    description: `Tire até ${BORROWED_ENERGY} de energia do encantado sem proteção mais rico. Não gasta a carta do turno: pague outra com ela.`,
  },
  loveShield: {
    name: "Escudo de Amor",
    description:
      "Secreta: os rivais só veem que você jogou uma carta. O próximo ataque mirado em você acerta um encantado no seu lugar.",
  },
  coinToss: {
    name: "Cara ou Coroa",
    description: `Jogue uma moeda. Cara: ganhe +${COIN_ENERGY} de energia e jogue outra carta neste turno. Coroa: recue ${COIN_BACK} casas.`,
  },
  markedCard: {
    name: "Carta Marcada",
    description:
      "Guarda um truque para o seu próximo dado da sorte (Aposta do Coringa ou All-in): se cair 1 ou 2, vira 6.",
  },
  bluff: {
    name: "Blefe",
    description: `Marca em segredo 1 carta da mão de um oponente. Ao ser jogada, ela falha e ele te entrega 1 carta à escolha dele. Sem cartas, perde até ${BLUFF_ENERGY} de energia; sem energia, recua ${BLUFF_BACK} casas.`,
  },
  roulette: {
    name: "Roleta",
    description: `Aposte no vermelho (casas pares) ou no preto (ímpares). Acertou: os oponentes nessas casas recuam ${ROULETTE_PUSH} e você ganha +${ROULETTE_ENERGY} de energia por cada um. Errou: você recua ${ROULETTE_BACK}.`,
  },
  allIn: {
    name: "All-in",
    description: `Queime 1 carta, com pelo menos mais 1 sobrando na mão, e jogue o dado da sorte contra todos. 1–2: perde 1 carta para cada oponente. 3–5: rouba ${ALL_IN_STOLEN} de cada. 6: rouba as ${ALL_IN_JACKPOT_STOLEN} melhores de cada e enche a energia.`,
  },
  grandBall: {
    name: "Grande Baile",
    description: `Triunfo. Queime outra carta da mão. Todos os rivais ficam encantados por ${GRAND_BALL_ROUNDS} rodadas, e você escolhe para onde cada um anda: até ${GRAND_BALL_REACH} casas, para frente ou para trás.`,
  },
  whistle: {
    name: "Assobio",
    description: `Escolha uma fera sua para agir agora: o lobo ataca, a aranha puxa os presos ${WHISTLE_YANK} casas para trás ou o sapo engole alguém a até ${TONGUE_REACH} casas atrás dele. Não gasta as rodadas da fera.`,
  },
  preyScent: {
    name: "Cheiro de Presa",
    description: `Só com um lobo no mapa. Um segundo lobo sai de dentro do primeiro e caça o mesmo líder por ${TWIN_ROUNDS} rodadas. Esse só se acalma com ${TWIN_FOOD} de energia.`,
  },
  metamorphosis: {
    name: "Metamorfose",
    description: `No lugar do dado, vire uma fera. Lobo: corre até ${SHE_WOLF_REACH} casas e para atrás do próximo rival (sem ninguém, anda ${SHE_WOLF_RUN}). Sapo: salta até a próxima casa de sapo. Aranha: gruda por ${CLING_ROUNDS} rodadas no próximo rival, a até ${CLING_REACH} casas, e vai junto com ele.`,
  },
  brood: {
    name: "Ninhada",
    description: `Cada espécie sua no mapa ganha um filhote por ${TWIN_ROUNDS} rodadas. Lobinho: arrasta o 2º colocado ${CUB_DRAG} casas. Aranhinha: amarra mais um rival na teia. Girino: engole e cospe ${TADPOLE_SPIT} casas atrás.`,
  },
  crimsonMoon: {
    name: "Lua Carmesim",
    description: `Triunfo. Queime outra carta da mão. Por ${MOON_ROUNDS} rodadas, nada atinge você: nem casas ruins, nem rivais. Você joga dois dados e escolhe qual vale, e as suas feras recusam comida.`,
  },
  plagueBreath: {
    name: "Sopro da Praga",
    description: `Um rival a até ${PLAGUE_REACH} casas pega a Praga por ${PLAGUE_ROUNDS} rodadas: cada casa em que ele parar ganha uma alma. Ele se livra dela passando por outro rival seu, que fica com ela.`,
  },
  bodySwap: {
    name: "Trocar de Corpo",
    description: `Abandone seu corpo e acorde em um esqueleto seu a até ${REBIRTH_REACH} casas. O corpo que você deixou vira um esqueleto.`,
  },
  graveHands: {
    name: "Mãos da Cova",
    description:
      "Mãos de osso arrastam todos os rivais até a armadilha mais próxima: a da frente ou, se não houver, a de trás. A armadilha dispara, ninguém ganha casas com isso, e cada um deixa uma alma.",
  },
  boneColossus: {
    name: "Colosso de Ossos",
    description: `Funda ${COLOSSUS_DEAD} esqueletos seus em um gigante. Por ${COLOSSUS_ROUNDS} rodadas você anda no ombro dele, e nada no chão atinge você: casa ruim, fogo, neve, sapo ou portal do inferno.`,
  },
  nightOfTheDead: {
    name: "Noite dos Mortos",
    description: `Triunfo. Queime outra carta da mão. Por ${NIGHT_ROUNDS} rodadas seus esqueletos correm ${NIGHT_STEP} casas por rodada. Quando ela acaba, você renasce no que estiver mais à frente.`,
  },
} satisfies Partial<Record<CardId, { name: string; description: string }>>;
