import { DOLL_RETURNS } from "@/game/domain/characters/morwen/doll";
import { DOUSE_COST, FROG_FOOD, FROG_ROUNDS, FROG_SPIT, MAX_FROGS } from "@/game/domain/characters/morwen/frog";
import { WEB_CALM, WEB_DRAG, WEB_REACH, WEB_ROUNDS, WEB_SLACK, WEB_YANK } from "@/game/domain/characters/morwen/spider";
import { WOLF_DRAG, WOLF_FOOD, WOLF_ROUNDS } from "@/game/domain/characters/morwen/wolf";
import {
  CHARM_FEED,
  CHARM_RANGE,
  CHARM_ROUNDS,
  DIZZY_TILES,
  LOVE_ENERGY,
} from "@/game/domain/characters/enchantress/charm";
import { BALL_REACH } from "@/game/domain/characters/enchantress/ball";
import { abilityCycle } from "@/game/domain/abilities/charge";
import { INVERSION_TURNS } from "@/game/domain/characters/alchemist/inversion";
import { CONDENSER_CARDS } from "@/game/domain/characters/alchemist/condenser";
import { ARROW_RAIN_PINS, ARROW_RAIN_PUSH } from "@/game/domain/characters/archer/arrowRain";
import {
  INK_MAX,
  PROPHECY_CHARGE,
  PROPHECY_CLAUSES,
  PROPHECY_ENERGY,
  PROPHECY_SURCHARGE,
} from "@/game/domain/characters/scribe/prophecy";
import { FALSE_SCROLL_POISON, SCROLL_BREAK_ENERGY } from "@/game/domain/characters/scribe/contract";
import {
  CARD_GAMBLE_DRAWS,
  CARD_GAMBLE_ENERGY,
  CARD_GAMBLE_EPICS,
  CARD_GAMBLE_JACKPOT,
  CARD_GAMBLE_JACKPOT_ENERGY,
  CARD_GAMBLE_LOSES_UP_TO,
  CARD_GAMBLE_LOST,
  CARD_GAMBLE_STOLEN,
} from "@/game/domain/characters/jester/cardGamble";
import { DORMANT_FURY_MULTIPLIER } from "@/game/domain/abilities/basic";
import {
  BREEZE_THRESHOLD,
  COMBUSTION_PUSH,
  COMBUSTION_RADIUS,
  CONVERGENCE_BONUS,
  CONVERGENCE_TURNS,
  MAX_WALLS,
  TETHER_TURNS,
  WALL_HP,
} from "@/game/domain/characters/tenzai/elements";
import {
  BURN_ROUNDS,
  FIRE_TOLL,
  FIRE_ZONE_RANGE,
  IMPETUS_BONUS,
  IMPETUS_PUSH,
  IMPETUS_ROLLS,
  INNER_FLAME_MAX,
  SCARLET_ROUNDS,
} from "@/game/domain/characters/akane/fire";
import {
  BLACKOUT_TURNS,
  BROWNOUT_TURNS,
  OVERLOAD_BURN,
  OVERLOAD_HAND,
  OVERLOAD_ROUNDS,
} from "@/game/domain/characters/alva/systems";
import {
  DOMINION_TILES,
  SUBMERGED_AT,
  SUBMERGED_SURF_TILES,
  SURF_TILES,
  WHIRLPOOL_REACH,
} from "@/game/domain/characters/auric/tide";
import { BRUTE_ENERGY, BRUTE_PUSH, TRAMPLE_PUSH } from "@/game/domain/characters/bjorn/untamed";
import { TIME_ROUNDS } from "@/game/domain/characters/cronos/timeWarp";
import { DEAD_STEP, MAX_DEAD, REBIRTH_REACH } from "@/game/domain/characters/necromancer/dead";
import { PLAGUE_ROUNDS } from "@/game/domain/characters/necromancer/falls";
import { FADE_EVERY, FADE_ROUNDS } from "@/game/domain/characters/warden/shadow";
import { PICKPOCKET_ENERGY } from "@/game/domain/characters/warden/pickpocket";
import { STOLEN_SLOTS } from "@/game/domain/characters/warden/faceTheft";
import { ECHO_EVERY } from "@/game/domain/characters/seraphiel/cards";
import type { AbilityId } from "@/game/domain/abilities/ability";
import {
  ARMOUR_TURNS,
  FLAME_ENERGY,
  FLAME_HITS,
  FLAME_PUSH,
  FLAME_TILES,
  FLAME_TURNS,
} from "@/game/domain/characters/kage/flames";
import { VOID_CAPACITY, VOID_DOUBLE_ENERGY, VOID_SCAR_BACK } from "@/game/domain/characters/zarek/void";
import { ENCHANT_TILES } from "@/game/domain/characters/fairy/bloom";
import { ENCHANT_ADVANCE, ENCHANT_FREEZE, SNOW_DRAIN } from "@/game/domain/characters/fairy/snow";
import { WINTER_PICKS, WINTER_TILES } from "@/game/domain/characters/fairy/winter";
import { BLESSING_TURNS } from "@/game/domain/board/blessings";
import { CROWN_BONUS } from "@/game/domain/characters/seraphiel/seraph";
import { MARKS_TO_JUDGE } from "@/game/domain/characters/themis/verdict";

/** Player-facing copy only (pt-BR): `description` on pickers, `active` once it's used; rules live in the domain. */
export const ABILITY_TEXT: Readonly<Record<AbilityId, { name: string; description: string; active: string }>> = {
  doubleCast: {
    name: "Conjuração Dupla",
    description: `Carrega em ${abilityCycle("doubleCast")} turnos. Ao usar, você pode jogar 2 cartas no turno.`,
    active: "Use até 2 cartas neste turno",
  },
  crimsonBall: {
    name: "Baile Carmesim",
    description: `Encanto (passiva): quem para a até ${CHARM_RANGE} casas de você fica encantado por ${CHARM_ROUNDS} rodadas, e quem mira em você também (o ataque passa). O encanto acumula. Encantado, quem mirar em você perde o ataque e você ganha ${LOVE_ENERGY} de energia ("você não pode atacar quem ama"). Cada rolagem de um encantado te dá +${CHARM_FEED} de carga. Proteções impedem o encanto de pegar, mas não quebram um que já pegou; só o Elixir da Vida quebra. Baile (carrega em ${abilityCycle("crimsonBall")} turnos): escolha para cada encantado de 1 a ${BALL_REACH} casas, para frente ou para trás. A casa onde ele parar faz efeito e ele perde ${DIZZY_TILES} casa na próxima rolagem. O Baile não aumenta o encanto. Sem ninguém encantado, fica inativo.`,
    active: "O baile começou",
  },
  theVoid: {
    name: "O Vazio",
    description: `Carrega em ${abilityCycle("theVoid")} turnos, e +1 a cada armadilha em que alguém cai ou que é destruída ou presa. Pronto, ao cair numa armadilha, maldição ou perde a vez, você escolhe se o Vazio a engole: ela some da casa e fica guardada (até ${VOID_CAPACITY}). Na sua vez, solte o que guardou: uma armadilha abre uma casa nova no caminho, logo depois da casa que você escolher, e pode ter a penalidade dobrada por ${VOID_DOUBLE_ENERGY} de energia. As suas fendas não te atingem. Pronto, também pode ser usado no botão para absorver o feitiço de outro numa casa (fogo, neve, gelo ou selo): ele vai para o Vazio e você o solta onde quiser, e a casa vira uma armadilha roxa sua (volta ${VOID_SCAR_BACK} casas, não te atinge). No inferno você também solta o que guardou, marcando uma casa de lá; no céu, nada entra.`,
    active: "O Vazio agiu",
  },
  fourElements: {
    name: "Domínio dos 4 Elementos",
    description: `Carrega em ${abilityCycle("fourElements")} turnos. Ao usar, escolha um elemento (nunca o mesmo da última vez). Terra: ergue uma muralha numa casa livre perto de alguém; com ${WALL_HP} de vida, ela come o que sobra da rolagem de quem chega nela; se sobrar mais que a vida, ela cai e a pessoa segue andando (até ${MAX_WALLS} muralhas). Água: prende um oponente por ${TETHER_TURNS} rodadas; sempre que ele andar, você é puxado metade. Fogo: tirando 5 ou 6 nesta rolagem, o dado vale o dobro, explode empurrando ${COMBUSTION_PUSH} casas quem estiver a até ${COMBUSTION_RADIUS} de você, e você rola de novo. Vento: armadilha escondida que rouba a próxima rolagem de ${BREEZE_THRESHOLD}+ de um oponente: ele fica parado e você anda o valor. Passiva, Despertar Primordial: cada elemento novo (habilidade ou carta sua) entra na sua órbita; com os 4, a Convergência: intocável por ${CONVERGENCE_TURNS} rodadas, +${CONVERGENCE_BONUS} no dado e a habilidade pronta de novo.`,
    active: "Os elementos responderam",
  },
  fireZone: {
    name: "Zona de Incêndio",
    description: `Carrega em ${abilityCycle("fireZone")} turnos, contados só depois que todo o seu fogo escarlate apagar. Ao usar, as ${FIRE_ZONE_RANGE} casas à sua frente pegam fogo escarlate por ${SCARLET_ROUNDS} rodadas. Quem estiver nelas ou parar nelas pega fogo por ${BURN_ROUNDS} rodadas: o dado anda a metade (para baixo), não ganha energia e te dá ${FIRE_TOLL} de energia por rodada. O fogo derrete a neve e o gelo da Fada; a água do Auric o apaga. Passiva, Ímpeto Brilhante: tirar 1 ou 2 no dado ou cair numa armadilha acende 1 Chama Interna (até ${INNER_FLAME_MAX}). Com ${INNER_FLAME_MAX}, as suas próximas ${IMPETUS_ROLLS} rolagens andam +${IMPETUS_BONUS}, e quem você atravessar pega fogo e volta ${IMPETUS_PUSH} casas.`,
    active: "O caminho está em chamas",
  },
  seraphielBlessing: {
    name: "Bênção do Serafim",
    description: `Carrega em ${abilityCycle("seraphielBlessing")} turnos. Ao usar, recebe um presente do céu aleatório: uma bênção (Asas, Auréola, Inspiração ou Fonte de Luz) ou uma carta do céu na mão (Luz Celestial, Égide Celestial ou Ascensão); dentro do Céu, você escolhe a bênção. Passiva, Eco Celestial: a cada ${ECHO_EVERY} usos, duplique uma bênção ativa ou uma carta do Céu da sua mão. Suas bênçãos duram ${BLESSING_TURNS} rodadas, como as de todos; no céu, você escolhe a bênção e a relíquia de cada casa; ao sair do céu ganha a Coroa Seráfica (+${CROWN_BONUS} casa em toda rolagem até o fim). Cuidado: se pisar no inferno, cai para sempre e vira o Anjo Caído.`,
    active: "O céu respondeu",
  },

  hellsDrag: {
    name: "Arrasto Infernal",
    description: `Carrega em ${abilityCycle("hellsDrag")} turnos. Ao usar, escolha um oponente: uma mão do inferno o agarra e o leva direto para o começo do inferno (quem está no céu ou no inferno escapa). Se ele estiver Indomável ou com armadura, a mão é repelida e a habilidade é gasta à toa. Sem ninguém ao alcance, a habilidade fica parada até alguém aparecer. Passivas do Anjo Caído: o inferno não te fere, o céu está fechado para você e a Coroa Infernal dá +${CROWN_BONUS} casa em toda rolagem.`,
    active: "O inferno cobra a sua parte",
  },
  abyssalDominion: {
    name: "Domínio Abissal",
    description: `Passiva, Nado Hidrodinâmico: ao entrar num trecho de casas alagadas você surfa +${SURF_TILES} casas (uma vez por trecho). O oponente que parar numa casa alagada tem o próximo dado cortado pela metade (no mínimo 1); depois que ele rola, você tira 1 de energia dele e ganha +1 de carga. Carrega em ${abilityCycle("abyssalDominion")} turnos. Ao usar, as ${DOMINION_TILES} casas à frente viram casas alagadas para sempre, lavando o fogo, a neve, os selos e as armadilhas dos outros personagens (+1 de energia por feitiço lavado; as armadilhas do próprio tabuleiro ficam), e um redemoinho na última puxa o oponente mais próximo, até ${WHIRLPOOL_REACH} casas, para dentro da água. Com ${SUBMERGED_AT} casas alagadas surge o Reino Submerso: o surfe passa a +${SUBMERGED_SURF_TILES} e, uma vez por turno, você alaga a casa que quiser.`,
    active: "As águas tomaram o caminho",
  },
  untamed: {
    name: "Fúria Indomável",
    description: `Passiva, Atropelamento: todo oponente que você atravessa ou em quem para, com o dado ou cartas de movimento, volta ${TRAMPLE_PUSH} casas na hora. Carrega em ${abilityCycle("untamed")} turnos, contados só depois que a fúria acaba. Ao usar, por 2 rodadas nada te atinge: armadilhas, maldições, perder a vez, neve, água, fogo, selos, armadilhas das sombras e o que os outros mirarem em você. Bênçãos continuam valendo, e se o tempo do seu dado estiver invertido ele volta a andar para a frente. Força Bruta: enquanto Indomável, quem você atravessar voa ${BRUTE_PUSH} casas para trás e perde ${BRUTE_ENERGY} de energia para você.`,
    active: "Nada te detém",
  },

  silentVerdict: {
    name: "Veredito Silencioso",
    description: `Veredito: carrega em ${abilityCycle("silentVerdict")} turnos e se arma sozinho, em segredo (os oponentes não veem a sua carga). Armado, a próxima carta ou habilidade que um oponente mirar em você volta dobrada contra ele: quem ia empurrar recua o dobro, quem ia cegar ou parar o tempo perde o dobro, quem ia arrastar ao inferno desce, quem ia roubar perde as cartas para você (a Troca e o Chamado da Fenda só são anulados). Passiva, a Marca da Justiça: quem mira um ataque em outro jogador ganha uma marca (o ataque passa). Com ${MARKS_TO_JUDGE === 1 ? "a marca" : `${MARKS_TO_JUDGE} marcas`}, o próximo ataque dele contra qualquer um vem para você e volta dobrado, se o Veredito estiver armado; se não estiver, ele escapa e as marcas se apagam.`,
    active: "O veredito foi dado",
  },
  timeWarp: {
    name: "Engrenagem do Tempo",
    description: `Carrega em ${abilityCycle("timeWarp")} turnos. Ao usar, escolha um oponente e o que fazer com o tempo dele: Parar (fica ${TIME_ROUNDS} rodadas sem jogar) ou Inverter (nas próximas ${TIME_ROUNDS} rodadas o dado dele anda para trás). Soma com o que ele já tinha. Só alcança quem está no mesmo lugar que você (o tabuleiro, o céu ou o inferno). Se o alvo estiver Indomável, no Susanoo, com armadura ou sob a Égide Celestial, o tempo é bloqueado e a habilidade é gasta à toa. A carga só volta a contar depois que essas ${TIME_ROUNDS} rodadas passam (uma casa de habilidade ainda carrega). Sem ninguém ao alcance, você joga de novo depois deste turno.`,
    active: "O tempo obedece",
  },
  empPulse: {
    name: "Pulso Eletromagnético",
    description: `Carrega em ${abilityCycle("empPulse")} turnos, contados depois que o PEM acaba. Ao usar, apagão por ${BLACKOUT_TURNS} rodadas: os oponentes não jogam cartas nem usam habilidade. Depois, ${BROWNOUT_TURNS} rodada de subtensão: as cartas de movimento deles valem a metade. Passiva, Sobrecarga de Memória: a cada ${OVERLOAD_ROUNDS} rodadas, quem tiver mais de ${OVERLOAD_HAND} cartas na mão perde ${OVERLOAD_BURN} cartas (as Corrompidas contam, mas nunca queimam).`,
    active: "Apagão",
  },
  grandInversion: {
    name: "Grande Inversão Alquímica",
    description: `Carrega em ${abilityCycle("grandInversion")} turnos. Ao usar, inverte o tabuleiro por ${INVERSION_TURNS} rodadas: para os oponentes, as casas boas viram ruins (avanço vira recuo, jogar de novo vira perde a vez, carta vira perda, céu vira inferno, bênção vira maldição); para você, as ruins viram boas (armadilha vira avanço, perde a vez vira tantas jogadas extras quanto perderia, maldição vira bênção, inferno vira céu). Passiva, Condensador de Cemitério: a cada ${CONDENSER_CARDS} cartas que vão para qualquer cemitério (as suas também), você escolhe uma do seu cemitério para voltar à mão (cheio, ele para de contar até você pegar a carta).`,
    active: "Tabuleiro invertido",
  },

  beastCall: {
    name: "Chamado das Feras",
    description: `Carrega em ${abilityCycle("beastCall")} turnos. Ao usar, chame uma fera (não há limite de lobos e aranhas). Lobo: morde o líder na hora e no fim de cada turno dele, arrastando ${WOLF_DRAG} casas; fica ${WOLF_ROUNDS} rodadas em cada líder, que pode alimentá-lo com ${WOLF_FOOD} de energia para escapar da rodada, e não entra no céu nem no inferno. Aranha: por ${WEB_ROUNDS} rodadas prende dois rivais a até ${WEB_REACH} casas um do outro; eles nunca ficam a mais de ${WEB_SLACK} casas, quem anda puxa o outro, não entram em portais, e se ninguém voltar em ${WEB_CALM} rodadas ela puxa os dois ${WEB_YANK} para trás. Sozinho na teia, o rival anda ${WEB_DRAG} a menos por dado. Sapos: até ${MAX_FROGS}, por ${FROG_ROUNDS} rodadas, de boca aberta em casas fixas; quem passa é engolido, perde a próxima vez e é cuspido ${FROG_SPIT} casas atrás. Quem já foi engolido pode pagar ${FROG_FOOD} de energia para passar. Com fogo na casa, o sapo foge em chamas: arranque o fogo por ${DOUSE_COST} de energia na sua vez, ou ele vira cinzas. Passiva, Boneco de Vodu: ao parar numa casa ruim, você pode fazer outro jogador sofrer no seu lugar (se ele estiver protegido, você sofre). O boneco volta depois de ${DOLL_RETURNS} usos da habilidade.`,
    active: "As feras atendem ao chamado",
  },
  dormantFury: {
    name: "Fúria Adormecida",
    description: `Carrega em ${abilityCycle("dormantFury")} turnos. Ao usar, a rolagem do turno vale o TRIPLO de casas (1 vira ${DORMANT_FURY_MULTIPLIER}, 6 vira ${6 * DORMANT_FURY_MULTIPLIER}) e você cruza o caminho como um raio.`,
    active: `Rolagem deste turno ×${DORMANT_FURY_MULTIPLIER}`,
  },
  arrowRain: {
    name: "Chuva de Flechas",
    description: `Carrega em ${abilityCycle("arrowRain")} turnos. Ao usar, escolha o alvo da chuva de flechas: todos os oponentes, que voltam ${ARROW_RAIN_PUSH} casas, ou as próximas ${ARROW_RAIN_PINS} armadilhas à frente (ocultas e maldições também), que ficam presas até você passar por elas.`,
    active: "As flechas caíram",
  },
  cardGamble: {
    name: "Aposta do Coringa",
    description: `Carrega em ${abilityCycle("cardGamble")} turnos e pede pelo menos 1 carta na mão e ${CARD_GAMBLE_ENERGY} de energia. Ao usar, escolha o oponente e role o dado da sorte, que decide cartas e energia de uma vez. De 1 a ${CARD_GAMBLE_LOSES_UP_TO}: ele leva ${CARD_GAMBLE_LOST} carta aleatória e ${CARD_GAMBLE_ENERGY} de energia suas. De ${CARD_GAMBLE_LOSES_UP_TO + 1} a ${CARD_GAMBLE_JACKPOT - 1}: você rouba ${CARD_GAMBLE_STOLEN} cartas aleatórias e até ${CARD_GAMBLE_ENERGY} de energia. No ${CARD_GAMBLE_JACKPOT}: rouba ${CARD_GAMBLE_STOLEN} cartas, épicas primeiro, e até ${CARD_GAMBLE_JACKPOT_ENERGY} de energia. Sozinho: o azar descarta 1 carta e tira ${CARD_GAMBLE_ENERGY} de energia; a sorte compra ${CARD_GAMBLE_DRAWS} cartas e dá +${CARD_GAMBLE_ENERGY}; o ${CARD_GAMBLE_JACKPOT} dá ${CARD_GAMBLE_EPICS} épicas e +${CARD_GAMBLE_JACKPOT_ENERGY}. Se a carta roubada for exclusiva de outro personagem, você a falsifica: ela vai para o descarte do dono e você ganha uma carta do baralho comum da mesma raridade. Dá para apostar contra quem está protegido ou fora de alcance: ganhando, é bloqueado; perdendo, 1 carta e ${CARD_GAMBLE_ENERGY} de energia suas vão fora. Sem nenhum oponente ao alcance, você também pode tentar o Lance da Sorte: compra tantas cartas quanto o dado mostrar.`,
    active: "Os dados da sorte rolaram",
  },
  raiseDead: {
    name: "Erguer os Mortos",
    description: `Passiva, Almas Penadas: sempre que um rival cai em armadilha, é jogado para trás, vai para o inferno ou perde a vez, a alma dele fica flutuando naquela casa. Carrega em ${abilityCycle("raiseDead")} turnos. Ao usar, cada alma do mapa vira um esqueleto seu, e mais um se ergue na sua casa (no máximo ${MAX_DEAD}). Eles andam ${DEAD_STEP} casas por rodada. O rival que parar na casa de um esqueleto duela no dado com ele: tirando mais, quebra o esqueleto; empatando ou perdendo, pega a Praga por ${PLAGUE_ROUNDS} rodadas, e cada casa em que ele parar ganha uma alma. Ele se livra da Praga passando por outro rival seu, que fica com ela. E, quando você é mandado para trás ou para o inferno, renasce no esqueleto mais próximo, a até ${REBIRTH_REACH} casas.`,
    active: "Os mortos se ergueram",
  },
  poisonedContract: {
    name: "Contrato Envenenado",
    description: `Passiva, Profecia Sanguínea: você ganha 1 Gota de Tinta no início de cada turno seu e sempre que um oponente joga uma carta. Com ${INK_MAX} gotas, escreva sobre um oponente ${PROPHECY_CLAUSES} cláusulas secretas para o próximo turno dele (dado alto ou baixo, jogar ou não jogar cartas, usar a habilidade, guardá-la carregada, ganhar energia ou cartas, passar por casa com efeito, terminar em casa comum, chegar perto de alguém). Ele só sabe que está sob profecia. Cumprindo 1, perde ${PROPHECY_ENERGY} de energia e ${PROPHECY_CHARGE} de carga para você, e as cartas da mão dele custam +${PROPHECY_SURCHARGE}; cumprindo 2, tudo em dobro. Carrega em ${abilityCycle("poisonedContract")} turnos. Ao usar, dois Pergaminhos Selados iguais entram na mão de um oponente: um é verdadeiro, o outro falso. A cada rodada com eles na mão, 1 carta dele é envenenada (jogada, o efeito vira contra ele). No turno dele, ele pode pagar ${SCROLL_BREAK_ENERGY} de energia para rasgar um: o verdadeiro acaba com o contrato; o falso envenena mais ${FALSE_SCROLL_POISON} cartas e volta.`,
    active: "O contrato foi assinado",
  },
  faceTheft: {
    name: "Roubo de Face",
    description: `Passiva, Sem Rastro: a cada ${FADE_EVERY} rodadas você some nas sombras por ${FADE_ROUNDS} rodadas. Os rivais não veem seu boneco, a câmera deles não segue seus turnos, suas quedas em armadilhas ficam escondidas e ninguém consegue mirar em você. Escondido, você rouba ${PICKPOCKET_ENERGY} de energia de cada rival por quem passar. Carrega em ${abilityCycle("faceTheft")} turnos. Ao usar, escolha um oponente e copie a habilidade dele, já carregada, para usar quando quiser (uma por turno). Você guarda até ${STOLEN_SLOTS}; com duas iguais, pode fundi-las e disparar as duas de uma vez. A sua carga continua subindo enquanto guarda.`,
    active: "Uma face foi roubada",
  },
  fairyBloom: {
    name: "Florescimento Feérico",
    description: `Carrega em ${abilityCycle("fairyBloom")} turnos. Ao usar, as próximas ${ENCHANT_TILES} casas ruins à frente (armadilhas, ocultas também, e maldições) viram casas encantadas para sempre (o fogo negro derrete a neve; a neve não pousa sobre ele). Parando numa delas (passar por cima não conta) você avança ${ENCHANT_ADVANCE} casas; se o avanço terminar em outra neve sua, avança mais ${ENCHANT_ADVANCE} (em qualquer outra casa, nada acontece); o oponente que parar numa delas fica preso na neve por ${ENCHANT_FREEZE} rodadas, e cada rodada presa suga ${SNOW_DRAIN} de energia dele para você. Nos dois casos sua habilidade ganha +1 de carga. Quando não sobra nada ruim à frente, começa o Inverno Eterno: a cada rodada ${WINTER_TILES} casas congelam, do início rumo à chegada, e a partir daí a habilidade congela ${WINTER_PICKS === 1 ? "1 casa" : `${WINTER_PICKS} casas`} à sua escolha, em qualquer lugar do caminho, até sob o fogo negro (o inverno apaga o fogo). O gelo funciona igual à neve: prende o oponente, te carrega ${ENCHANT_ADVANCE} casas e dá +1 de carga.`,
    active: "As casas floresceram",
  },
  ocularAwakening: {
    name: "Despertar Ocular",
    description: `Carrega em ${abilityCycle("ocularAwakening")} turnos. Ao usar, escolha: Chamas Eternas (até ${FLAME_TILES} casas de qualquer lugar do caminho pegam fogo negro por ${FLAME_TURNS} rodadas; o oponente que parar numa delas perde ${FLAME_ENERGY} de energia e volta ${FLAME_PUSH} casas; cada fogo apaga depois de queimar ${FLAME_HITS} vezes, e cada vítima dá +1 de carga à sua habilidade) ou Susanoo (por ${ARMOUR_TURNS} rodadas, cartas, habilidades, selos, armadilhas das sombras, armadilhas, maldições e perder a vez não te atingem; só o que ataca por dentro passa: o espinho da armadilha oculta, o fogo negro e a manipulação do tempo).`,
    active: "Os olhos despertaram",
  },
  weeding: {
    name: "Capina",
    description:
      "Passiva, sempre ligada: se você parar numa armadilha, mesmo escondida, capina ela pela raiz antes que ela te pegue. Ela some do tabuleiro para sempre e nada acontece com você.",
    active: "Capinando",
  },
};
