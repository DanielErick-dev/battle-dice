import { APEX_PULLS, APEX_TURNS } from "@/game/domain/characters/zarek/apex";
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
import {
  COLLAPSE_PER_CARD,
  FIREWALL_TURNS,
  HARVEST_PER_CARD,
  MALWARE_CARDS,
  THRUST_PER_OVERLOADED,
} from "@/game/domain/characters/alva/cards";
import {
  BLOOD_TEAR_CHARGE,
  BREEZE_BURNS,
  BREEZE_STEP,
  BREEZE_TURNS,
  ECLIPSE_FIRES,
  ECLIPSE_GAP,
  ECLIPSE_HYPNOSIS,
  MIRAGE_REACH,
  SWORD_PUSH,
  SWORD_STEP,
  SWORD_SUSANOO_STEP,
} from "@/game/domain/characters/kage/cards";
import { ARMOUR_TURNS, FLAME_ENERGY, FLAME_PUSH } from "@/game/domain/characters/kage/flames";
import {
  FROST_BREATH_CHARGE,
  HARVEST_DRAIN,
  SLIDE_REACH,
  WINGS_REACH,
  ZERO_FREEZE,
  ZERO_RANDOM_TILES,
  ZERO_TRAPS,
  ZERO_WINTER_PUSH,
} from "@/game/domain/characters/fairy/cards";
import { ENCHANT_ADVANCE } from "@/game/domain/characters/fairy/snow";
import { OVERLOAD_HAND } from "@/game/domain/characters/alva/systems";
import { ALCHEMY_REACH, OPUS_PICKS, RAIDER_PICKS } from "@/game/domain/characters/alchemist/cards";
import { OPUS_INVERSION_TURNS } from "@/game/domain/characters/alchemist/inversion";
import {
  FUSED_AEGIS_TURNS,
  FUSED_BLAST_PUSH,
  FUSED_HERB_CHARGE,
  FUSED_LUCKY_BONUS,
  FUSED_SCROLL_DRAWS,
  FUSED_SHIELD_ARMOUR,
  FUSED_WIND_STEP_TILES,
} from "@/game/domain/cards/fusion";
import { AEGIS_TURNS, ARCANE_BLAST_PUSH, HEALING_HERB_ENERGY } from "@/game/domain/cards/effects";
import type { CardId, Rarity } from "@/game/domain/cards/catalog";
import { HUNGRY_RIFT_RANGE, VOID_HUNGER_CHARGE } from "@/game/domain/cards/exclusive";
import {
  CONFISCATED_CARDS,
  CONTAINED_DIE,
  DECREE_ROLLS,
  JUDGMENT_SPAN,
  JUSTICE_MARCH,
  JUSTICE_MARCH_OWN,
} from "@/game/domain/characters/themis/cards";

import {
  EMBER_SLIDE,
  FEVER_SPREAD,
  FUEL_ROLLS,
  HOT_BLOOD_PUSH,
  HOT_BLOOD_REACH,
  SUPERNOVA_STEP,
} from "@/game/domain/characters/akane/cards";
import { BURN_ROUNDS, SCARLET_ROUNDS } from "@/game/domain/characters/akane/fire";
import { FORCED_TAILWIND_BONUS, FORTIFY_NEW_HP, LASH_TETHER_TURNS } from "@/game/domain/characters/tenzai/cards";

/** Player-facing card copy (pt-BR). Rules live in the domain; this is only what the card says. */
export const CARD_TEXT: Readonly<Record<CardId, { name: string; description: string }>> = {
  windStep: { name: "Passo do Vento", description: "Avance 3 casas. A casa onde parar tem efeito." },
  healingHerb: {
    name: "Erva Curativa",
    description: `Recupere ${HEALING_HERB_ENERGY} de energia e cancele o “perde a vez”.`,
  },
  arcaneShield: {
    name: "Escudo Arcano",
    description: "A próxima armadilha não tem efeito sobre você.",
  },
  ancientScroll: {
    name: "Pergaminho Antigo",
    description: "Compre 2 cartas do seu baralho.",
  },
  luckyCharm: {
    name: "Amuleto da Sorte",
    description: "Some +2 à sua próxima rolagem.",
  },
  berserkFury: {
    name: "Fúria Selvagem",
    description: "Na próxima rolagem, role 2 dados e some os dois.",
  },
  oracleEye: {
    name: "Olho do Oráculo",
    description: "Na próxima rolagem, role 2 dados e fique com o maior.",
  },
  arcaneBlast: {
    name: "Rajada Arcana",
    description: `Empurre um oponente ${ARCANE_BLAST_PUSH} casas para trás.`,
  },
  blindingFlash: {
    name: "Clarão Ofuscante",
    description: "Um oponente perde a próxima vez.",
  },
  mysticGate: {
    name: "Portal Místico",
    description: "Vá direto ao próximo portal e atravesse-o.",
  },
  fateRune: {
    name: "Runa do Destino",
    description: "Escolha o valor da sua próxima rolagem.",
  },
  ancestralAwakening: {
    name: "Despertar Ancestral",
    description: "Some +3 às suas próximas 2 rolagens.",
  },
  fateSwap: {
    name: "Troca de Destinos",
    description: "Troque de lugar com um oponente.",
  },
  abyssCall: {
    name: "Chamado do Abismo",
    description: "Arraste um oponente para o inferno: ele percorre todo o inferno e volta onde estava.",
  },
  celestialLight: {
    name: "Luz Celestial",
    description: "Sua energia enche até o máximo.",
  },
  heavenlyAegis: {
    name: "Égide Celestial",
    description: `Nada que os oponentes lancem em você funciona por ${AEGIS_TURNS} rodadas, nem o tempo do Cronos.`,
  },
  ascension: { name: "Ascensão", description: "Sua habilidade fica pronta na hora." },

  blindJustice: {
    name: "Justiça Cega",
    description: `Você anda ${JUSTICE_MARCH_OWN} casas e cada oponente ${JUSTICE_MARCH}, um depois do outro, sem dado. A casa onde cada um parar tem efeito.`,
  },
  confiscation: {
    name: "Confisco de Bens",
    description: `Pegue ${CONFISCATED_CARDS} cartas aleatórias da mão de um oponente para a sua.`,
  },
  justiceMark: {
    name: "Marca da Justiça",
    description: "Todos os oponentes recebem a Marca da Justiça: o próximo ataque deles pode cair no seu Veredito.",
  },
  containmentDecree: {
    name: "Decreto de Contenção",
    description: `Nas próximas ${DECREE_ROLLS} rolagens de cada oponente, o dado não passa de ${CONTAINED_DIE}.`,
  },
  finalJudgment: {
    name: "Julgamento Final",
    description: `Triunfo. Queime outra carta da mão. Escolha um oponente: você anda (distância entre vocês ÷ ${JUDGMENT_SPAN}, para cima) × um Dado da Justiça. Ele fica onde está.`,
  },
  hotBlood: {
    name: "Sangue Quente",
    description: `Gaste suas Chamas Internas: todo oponente a até ${HOT_BLOOD_REACH} casas (à frente ou atrás) volta ${HOT_BLOOD_PUSH} casas por chama.`,
  },
  emberStep: {
    name: "Passo de Brasa",
    description: `Neste turno, se a sua rolagem parar numa casa em chamas, você desliza mais ${EMBER_SLIDE} casas.`,
  },
  scarletFever: {
    name: "Febre Escarlate",
    description: `O oponente na liderança pega fogo por ${BURN_ROUNDS} rodadas, e ${FEVER_SPREAD} casas antes e depois dele queimam por ${SCARLET_ROUNDS} rodadas.`,
  },
  pureFuel: {
    name: "Combustível Puro",
    description: `Nas suas próximas ${FUEL_ROLLS} rolagens, você rola 2 dados se algum oponente estiver pegando fogo.`,
  },
  scarletSupernova: {
    name: "Supernova Escarlate",
    description: `Triunfo. Queime 1 carta. Todo o fogo volta para você: +${SUPERNOVA_STEP} casas por casa em chamas e por oponente queimando.`,
  },
  voidHunger: { name: "Fome do Vazio", description: `O Vazio ganha +${VOID_HUNGER_CHARGE} de carga.` },
  hungryRift: {
    name: "Fenda Faminta",
    description: `O Vazio engole a primeira armadilha, maldição ou “perde a vez” nas próximas ${HUNGRY_RIFT_RANGE} casas, sem gastar a carga.`,
  },
  voidEcho: { name: "Eco do Vazio", description: "A última coisa guardada no Vazio vira duas." },
  voidApex: {
    name: "Ápice do Vazio",
    description: `Todos os oponentes sem proteção são sequestrados para o Vazio por ${APEX_TURNS} rodadas: lá dentro nenhuma carta funciona, e o dado deles move você. Depois, o Vazio puxa de volta até ${APEX_PULLS} das suas fendas.`,
  },
  riftCall: {
    name: "Chamado da Fenda",
    description: "Puxe um oponente de volta até a sua fenda mais próxima atrás dele. Ela o atinge.",
  },
  tectonicFortification: {
    name: "Fortificação Tectônica",
    description: `Terra. Dobra a vida das suas muralhas. Sem nenhuma, ergue uma de ${FORTIFY_NEW_HP} à frente do líder.`,
  },
  riptideLash: {
    name: "Chicote de Ressaca",
    description: `Água. Troca de lugar com quem você prendeu no laço. Sem laço, prende o oponente mais perto à frente por ${LASH_TETHER_TURNS} rodada.`,
  },
  forcedTailwind: {
    name: "Vento de Cauda Forçado",
    description: `Vento. A próxima rolagem do oponente anda +${FORCED_TAILWIND_BONUS}, querendo ou não.`,
  },
  elementalExchange: {
    name: "Câmbio Elemental",
    description: "Gasta uma criação sua (brisa, laço ou muralha) e a troca por outro elemento, com efeito dobrado.",
  },
  elementalConvergence: {
    name: "Convergência dos Quatro",
    description:
      "Muralha à frente do líder, laço nele, brisa armada e dado de combustão, tudo de uma vez: desperta a Convergência.",
  },
  catalyticStep: {
    name: "Passo Catalítico",
    description: `Avança até a primeira casa ruim em até ${ALCHEMY_REACH} à frente e inverte ela para você (armadilha vira avanço, perde a vez vira jogada extra, inferno vira céu).`,
  },
  polarityContamination: {
    name: "Contaminação de Polaridade",
    description: `Mira: o oponente corre até a casa boa mais próxima em até ${ALCHEMY_REACH} à frente, que vira ruim para ele (avanço vira recuo, carta vira perda).`,
  },
  graveyardRaider: {
    name: "Saqueadora de Cemitério",
    description: `Escolha ${RAIDER_PICKS} cartas de qualquer cemitério (o seu ou dos oponentes) e traga para a mão.`,
  },
  strictEquivalence: {
    name: "Troca Equivalente Estrita",
    description:
      "Só numa casa ruim, mirando quem não está numa: vocês trocam de lugar, a casa ruim pega o oponente e vira bônus para você.",
  },
  magnumOpus: {
    name: "Grande Obra da Pedra Filosofal",
    description: `Queima sua mão, cada oponente perde a melhor carta, você pega ${OPUS_PICKS} de qualquer cemitério e o tabuleiro inverte por ${OPUS_INVERSION_TURNS} rodadas.`,
  },
  malwareInjection: {
    name: "Injeção de Malware",
    description: `Injeta ${MALWARE_CARDS} Cartas Corrompidas na mão do oponente escolhido. Elas furam o limite da mão e deixam você ver as cartas dele.`,
  },
  overloadThruster: {
    name: "Propulsor de Sobrecarga",
    description: `Avança ${THRUST_PER_OVERLOADED} casas para cada oponente com mais de ${OVERLOAD_HAND} cartas na mão (Corrompidas contam).`,
  },
  firewallLock: {
    name: "Trava de Firewall",
    description: `O oponente escolhido não joga cartas nem apaga Corrompidas por ${FIREWALL_TURNS} rodadas.`,
  },
  dataCollapse: {
    name: "Colapso Gravitacional de Dados",
    description: `O oponente escolhido recua ${COLLAPSE_PER_CARD} casas para cada carta na mão, Corrompidas incluídas.`,
  },
  bloodTear: {
    name: "Lágrima de Sangue",
    description: `O Despertar Ocular ganha +${BLOOD_TEAR_CHARGE} de carga e você acende 1 fogo negro na casa logo atrás de você.`,
  },
  scarletMirage: {
    name: "Miragem Rubra",
    description: `Um oponente a até ${MIRAGE_REACH} casas de um fogo negro seu é puxado para cima dele e se queima na hora.`,
  },
  amaterasuBreeze: {
    name: "Brisa de Amaterasu",
    description: `Todo fogo negro ganha +${BREEZE_TURNS} rodadas e +${BREEZE_BURNS} queimas e se espalha 1 casa à frente. Você avança ${BREEZE_STEP} casas por fogo negro no mapa.`,
  },
  susanooSword: {
    name: "Espada do Susanoo",
    description: `Avance ${SWORD_STEP} casas e ative o Susanoo por 1 rodada. Já no Susanoo: avance ${SWORD_SUSANOO_STEP} e empurre ${SWORD_PUSH} casas para trás quem você atravessar.`,
  },
  eternalEclipse: {
    name: "Eclipse Eterno",
    description: `Triunfo. Susanoo por ${ARMOUR_TURNS} rodadas, ${ECLIPSE_FIRES} fogos negros a partir de ${ECLIPSE_GAP} casas à frente de cada oponente, e os ${ECLIPSE_HYPNOSIS} mais adiantados pisam no fogo (−${FLAME_ENERGY} de energia, voltam ${FLAME_PUSH} casas).`,
  },
  frostBreath: {
    name: "Sopro de Geada",
    description: `Neve encantada para sempre na casa onde você está e +${FROST_BREATH_CHARGE} de carga no Florescimento Feérico.`,
  },
  slipperyTrack: {
    name: "Pista Escorregadia",
    description: `Um oponente a até ${SLIDE_REACH} casas de uma neve ou gelo seu escorrega para cima dela e fica preso na hora.`,
  },
  crystalWings: {
    name: "Voo das Asas de Cristal",
    description: `Voe até a próxima neve ou gelo seu à frente (até ${WINGS_REACH} casas): ela te leva +${ENCHANT_ADVANCE}, em cadeia, e dá +1 de carga.`,
  },
  glacialHarvest: {
    name: "Colheita Glacial",
    description: `De cada oponente preso na neve ou no gelo, roube 1 carta aleatória; de quem está sem cartas, drene ${HARVEST_DRAIN} de energia.`,
  },
  absoluteZero: {
    name: "Zero Absoluto",
    description: `Triunfo. Todos os oponentes ficam presos onde estão por ${ZERO_FREEZE} rodadas. No Inverno Eterno, o gelo avança +${ZERO_WINTER_PUSH} casas; sem ele, ${ZERO_TRAPS} armadilhas e ${ZERO_RANDOM_TILES} casa ao acaso viram neve.`,
  },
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
    description: `Triunfo. ${JUDGMENT_POISON} cartas de cada oponente são envenenadas. Por carta envenenada ou pergaminho nas mãos deles, +1 de energia e +${JUDGMENT_STEP} casas (até ${JUDGMENT_MAX_WALK}). Sua tinta enche e uma profecia de ${JUDGMENT_CLAUSES} cláusulas cai no líder.`,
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
};

export const RARITY_LABEL: Readonly<Record<Rarity, string>> = {
  common: "Comum",
  uncommon: "Incomum",
  rare: "Rara",
  epic: "Épica",
  legendary: "Lendária",
};

/** What a relic's footer says in place of its rarity. */
export const RELIC_LABEL = "Divina · Caminho Celestial";
export const FUSED_LABEL = "Fundida · 3 em 1";
/** Added to a character's own card's rarity. */
export const EXCLUSIVE_LABEL = "Exclusiva";

/** What a fused card is called and says instead (see fusion.ts); only the cards that fuse. */
const FUSED_TEXT: Readonly<Partial<Record<CardId, { name: string; description: string }>>> = {
  windStep: {
    name: "Vendaval",
    description: `Avance ${FUSED_WIND_STEP_TILES} casas. A casa onde parar tem efeito.`,
  },
  healingHerb: {
    name: "Elixir da Vida",
    description: `Sua energia enche até o máximo, a habilidade carrega +${FUSED_HERB_CHARGE} e cancela o “perde a vez”.`,
  },
  luckyCharm: {
    name: "Trevo Dourado",
    description: `Some +${FUSED_LUCKY_BONUS} à sua próxima rolagem.`,
  },
  arcaneShield: {
    name: "Égide Arcana",
    description: `Escudo Arcano e, por ${FUSED_SHIELD_ARMOUR} rodadas, nada que os oponentes lancem em você funciona.`,
  },
  ancientScroll: {
    name: "Grimório Proibido",
    description: `Compre ${FUSED_SCROLL_DRAWS} cartas do seu baralho.`,
  },
  arcaneBlast: {
    name: "Tempestade Arcana",
    description: `Empurre um oponente ${FUSED_BLAST_PUSH} casas para trás.`,
  },
  celestialLight: {
    name: "Aurora Divina",
    description: "Energia cheia, habilidade pronta, e você se livra do “perde a vez” e da neve.",
  },
  heavenlyAegis: {
    name: "Santuário Celestial",
    description: `Escudo Arcano e, por ${FUSED_AEGIS_TURNS} rodadas, nada que os oponentes lancem funciona, nem o tempo.`,
  },
  ascension: {
    name: "Apoteose",
    description: "Sua habilidade fica pronta na hora, e você joga de novo depois deste turno.",
  },
};

/** The words on a card: its fused form's when it's fused. */
export function cardText(cardId: CardId, fused = false): { name: string; description: string } {
  return (fused && FUSED_TEXT[cardId]) || CARD_TEXT[cardId];
}
