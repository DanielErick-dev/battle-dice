import type { CardId } from "@/game/domain/cards/catalog";
import { cardText } from "./cardText";

/** A face holds about this many characters at a size that can be read. */
export const BRIEF_LENGTH = 112;

/** What the longest cards say on their small face; opened, the card shows its whole text (pt-BR). */
const BRIEFS: Readonly<Partial<Record<CardId, string>>> = {
  facelessEclipse:
    "Triunfo. Invisível por 3 rodadas: zere a carga dos oponentes, roube 2 cartas e 2 de energia de cada.",
  sunkenDeluge: "Triunfo. Lava os feitiços dos oponentes, puxa todos para a água e faz o Leviatã saltar.",
  glacialHunt: "Triunfo. Fúria Indomável, avance 10 casas e jogue 10 para trás quem estiver no caminho.",
  allIn: "Queime 1 carta e aposte contra todos. 1–2: você perde cartas. 3–5: rouba 1 de cada. 6: rouba as 2 melhores.",
  bloodAndAshSeals: "Escreve 2 selos iguais até 12 casas. Carne: volta 5 casas. Cinza: um blefe que te dá tinta.",
  livingGrimoire: "Triunfo. Envenena 2 cartas de cada oponente, enche a sua tinta e lança uma profecia no líder.",
  voidApex: "Os oponentes sem proteção vão para o Vazio por 3 rodadas, e o dado deles move você.",
  hollowClone: "Fique invisível e deixe um Clone Oco no seu lugar. Quem mirar nele gasta a jogada.",
  bluff: "Marca em segredo 1 carta de um oponente. Ao ser jogada, ela falha e ele te entrega 1 carta.",
  currentTunnel: "Mergulhe numa casa alagada e emerja na mais distante à frente (até 30), surfando ao sair.",
  ghostTrap: "Arme 2 armadilhas que só você vê. Quem passar por elas perde 1 carta e 3 de energia para você.",
  eternalEclipse: "Triunfo. Susanoo por 3 rodadas e 2 fogos negros à frente de cada oponente.",
  absoluteZero: "Triunfo. Todos os oponentes ficam presos onde estão por 2 rodadas.",
  grandBall: "Triunfo. Queime outra carta. Encanta todos por 5 rodadas e move cada um até 10 casas.",
  roulette: "Vermelho (pares) ou preto (ímpares)? Acertou: quem está nessas casas recua 5. Errou: você recua 3.",
  seaDragonDive: "Desperta o Leviatã: a cada 6 rodadas ele salta, e os oponentes ficam 1 rodada sem jogar.",
  glacialPunch: "Cristais à frente de cada oponente por 3 rodadas: quem bater neles volta 10 casas.",
  apocalypseFall: "Triunfo. Todos os oponentes vão para o Inferno, 5 casas mais fundo.",
  catalyticStep: "Avança até a primeira casa ruim em até 12 à frente e inverte ela a seu favor.",
  finalJudgment: "Triunfo. Queime outra carta. Quanto mais longe o oponente escolhido, mais você anda.",
  seraphJudgment: "Triunfo. Dobre as suas bênçãos, escolha mais 2 e avance 10 casas por oponente no Céu.",
  tamperedClause: "Num oponente sob profecia: +2 cláusulas secretas. Sem profecia: escreve uma na hora.",
  polarityContamination: "O oponente corre até a casa boa mais próxima em até 12 à frente, que vira ruim para ele.",
  hollowMirror: "A próxima habilidade roubada que você usar neste turno continua guardada.",
  cursedHandSpasm: "O oponente joga na hora 1 carta aleatória da mão. Envenenada, vira contra ele.",
  sealedScroll: "Não pode ser jogado. Rasgue por 3 de energia: um acaba com o contrato, o outro espalha o veneno.",
  purifyingUndertow: "Alague a sua casa e as 2 à frente para sempre, e ganhe +2 de carga.",
  apocalypseProtocol: "Injeta 2 Corrompidas em todos, explode a Sobrecarga e avança 2 casas por carta destruída.",
  magnumOpus: "Queima sua mão, pega 3 cartas de qualquer cemitério e inverte o tabuleiro por 4 rodadas.",
  strictEquivalence: "Numa casa ruim: troque de lugar com um oponente, e ela pega ele.",
  susanooSword: "Avance 4 casas e ative o Susanoo por 1 rodada. Já nele: avance 8 e empurre quem atravessar.",
  amaterasuBreeze: "Todo fogo negro dura mais e se espalha. Você avança 2 casas por fogo negro no mapa.",
  loveShield: "Secreta. O próximo ataque mirado em você acerta um encantado no seu lugar.",
  malwareInjection: "Injeta 2 Cartas Corrompidas na mão de um oponente e deixa você ver as cartas dele.",
  riptideLash: "Água. Troca de lugar com quem está no seu laço. Sem laço, prende o oponente mais perto.",
  whistle: "Uma fera sua age agora, sem gastar as rodadas dela: o lobo morde, a aranha puxa, o sapo engole.",
  preyScent: "Um segundo lobo sai de dentro do seu e caça o mesmo líder. Esse só se acalma com 6 de energia.",
  metamorphosis: "No lugar do dado, vire Lobo (corre até o rival à frente), Sapo (salta) ou Aranha (gruda nele).",
  brood: "Cada espécie sua no mapa ganha um filhote por 2 rodadas: lobinho, aranhinha ou girino.",
  crimsonMoon: "Triunfo. Queime outra carta. Por 2 rodadas nada atinge você, e você escolhe entre dois dados.",
  plagueBreath: "Um rival a até 10 casas fica doente: cada casa em que ele parar ganha uma alma.",
  bodySwap: "Acorde em um esqueleto seu, a até 20 casas. O corpo antigo fica lá.",
  graveHands: "Arrasta cada rival à armadilha mais próxima.",
  boneColossus: "Funde 3 esqueletos num gigante. Por 3 rodadas você anda no ombro dele, e nada no chão te atinge.",
  nightOfTheDead:
    "Triunfo. Queime outra carta. Por 3 rodadas seus esqueletos correm 8 casas, e você renasce no da frente.",
  hellDebt: "Fora do Inferno: um oponente paga, um por turno, cada castigo que você sofreu lá.",
  elementalConvergence: "Os quatro elementos de uma vez no líder e em você: desperta a Convergência.",
};

/** The words for the card's small face. */
export function cardBrief(cardId: CardId, fused = false): string {
  return (!fused && BRIEFS[cardId]) || cardText(cardId, fused).description;
}
