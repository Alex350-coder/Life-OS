// Origen: Habblaud (MIT), commit faa1a, client/src/art/character/render.ts. Ver LICENSE-habblaud.txt y ORIGEN.md.
// Renderização procedural dos personagens chibi (puro: desenha num PixelBuf).
// Folha de 24x34 px com âncora (12, 31) no centro dos pés. Em pé: cabelo a partir de y≈5,
// cabeça y 7–17, tronco 18–23, calça 24–28, sapatos 29–30. Sentado: tronco/cabeça 4px abaixo.
import type { Appearance, CharacterFrameRequest, HeldItem, Pose } from '../api';
import { luminance, mix, ramp, shade, type Ramp } from '../core/color';
import { PixelBuf, type Palette } from '../core/pixbuf';

export const CHAR_W = 24;
export const CHAR_H = 34;
export const CHAR_AX = 12;
export const CHAR_AY = 31;
/** Origem da grade da cabeça (coluna 0, linha 0) em pé. */
const HX = 5;
const HY = 3;
/** Quanto o corpo desce quando sentado. */
export const SEAT_DROP = 4;

export const POSE_FRAMES: Readonly<Record<Pose, number>> = {
  stand: 2, walk: 4, run: 4, sit: 2, type: 4, sleep: 2, drink: 2, use: 2, raise_hand: 2, talk: 2, stretch: 2,
  read: 2, play: 2, wait: 2, cheer: 2, laugh: 2, game: 2, rps: 2, groom: 2, sulk: 2,
};

export const POSE_DURATION: Readonly<Record<Pose, number>> = {
  stand: 650, walk: 140, run: 95, sit: 800, type: 120, sleep: 1000, drink: 700, use: 380, raise_hand: 320, talk: 280,
  stretch: 800, read: 1100, play: 200, wait: 480, cheer: 260, laugh: 190, game: 150, rps: 300, groom: 420, sulk: 1300,
};

const SEATED_ONLY: ReadonlySet<Pose> = new Set<Pose>(['sit', 'type', 'sleep', 'wait']);
const NEVER_SEATED: ReadonlySet<Pose> = new Set<Pose>(['walk', 'run', 'stretch', 'play', 'groom']);
/** Poses que posicionam as mãos (e o item) por conta própria: a lógica genérica de itens não mexe nelas. */
const OWN_HANDS: ReadonlySet<Pose> = new Set<Pose>(['play', 'drink', 'raise_hand', 'stretch', 'cheer', 'laugh', 'game', 'rps', 'groom', 'sulk']);
/** Gestos do jokenpô (a mão vira pedra, papel ou tesoura). */
const GESTURES: ReadonlySet<HeldItem> = new Set<HeldItem>(['rock', 'paper', 'scissors']);

export function isSeated(pose: Pose, seated?: boolean): boolean {
  return SEATED_ONLY.has(pose) || (!!seated && !NEVER_SEATED.has(pose));
}

// ---------------------------------------------------------------- paleta

export interface CharPal {
  skin: Ramp;
  hair: Ramp;
  top: Ramp;
  acc: Ramp;
  bottom: Ramp;
  shoes: Ramp;
  item: Ramp;
  eyeTop: string;
  eyeBot: string;
  blush: string;
  mouth: string;
  mouthOpen: string;
  shaved: string;
  stubble: string;
}

const palCache = new Map<Appearance, CharPal>();

export function paletteOf(a: Appearance): CharPal {
  let p = palCache.get(a);
  if (p) return p;
  const skin = ramp(a.skin, 0.07);
  const dark = luminance(a.skin) < 0.38;
  p = {
    skin,
    hair: ramp(a.hair, 0.09),
    top: ramp(a.top, 0.08),
    acc: ramp(a.topAccent, 0.08),
    bottom: ramp(a.bottom, 0.07),
    shoes: ramp(a.shoes, 0.08),
    item: ramp(a.accessoryColor, 0.1),
    eyeTop: dark ? '#ece8f2' : '#1d1826',
    eyeBot: dark ? mix(a.eyes, '#0c0910', 0.55) : mix(a.eyes, '#1d1826', 0.25),
    blush: mix(a.skin, '#ff7a7a', 0.32),
    mouth: shade(a.skin, -0.2),
    mouthOpen: '#7a2e35',
    shaved: mix(a.skin, a.hair, 0.42),
    stubble: mix(a.skin, a.hair, 0.3),
  };
  if (palCache.size > 4096) palCache.clear();
  palCache.set(a, p);
  return p;
}

// ---------------------------------------------------------------- rig (pose -> posições)

type Pt = readonly [number, number];

export interface Arm {
  /** Caminho do pincel 2x2: ombro -> ... -> mão (coordenadas em pé, sem deslocamento). */
  pts: readonly Pt[];
}

type HeadView = 'down' | 'up' | 'side';

export interface Rig {
  view: HeadView;
  seated: boolean;
  /** Deslocamento vertical do tronco/braços/cabeça (sentado, respiração, quique). */
  ub: number;
  /** Deslocamento extra só da cabeça (cochilo). */
  hd: number;
  /** Inclinação para frente no perfil (corrida): desloca cabeça/tronco em x. */
  lean: number;
  /** Pés: deslocamento vertical (frente/costas) ou horizontal (perfil) de cada perna. */
  legA: { dx: number; dy: number };
  legB: { dx: number; dy: number };
  /** Braço A = esquerdo da tela (frente/costas) ou distante (perfil). B = direito/próximo. */
  armA: Arm;
  armB: Arm;
  /** 'half' = pálpebras a meio mastro (tédio/impaciência); 'happy' = olhos fechados em arco (^ ^), rindo. */
  eyes: 'open' | 'closed' | 'half' | 'happy';
  /** 'wide' = gargalhada (boca larga com a língua aparecendo); 'frown' = boca triste (cantos para baixo). */
  mouth: 'none' | 'open' | 'wide' | 'frown';
  held: HeldItem;
  /** Item atrás do corpo (costas). */
  itemBehind: boolean;
  /** Mãos que seguram o item com as duas mãos (desenhadas por cima do item). */
  twoHands: boolean;
  /**
   * Posição FIXA do item (coordenadas em pé, sem ub/lean), independente da mão — ex.: o balde de
   * pipoca no colo enquanto a mão vai do balde à boca. null = o item acompanha a mão do braço B.
   */
  itemAt: Pt | null;
  /** Sentado: a ponta do sapato direito sobe 1px (pé batendo, impaciência). */
  toeTap: boolean;
  /** Pontas dos dedos (2 px de pele) batendo sobre o braço — de costas, nos braços cruzados. */
  tapAt: Pt | null;
  /** Uma pipoca entre os dedos (2 px), a caminho da boca. */
  kernelAt: Pt | null;
  /** De frente: braços cruzados desenhados à mão (ver drawCrossedArms); 1 = dedos levantados. */
  crossFront: 0 | 1 | null;
}

/** Braços retos ao lado do corpo (frente/costas). */
const DOWN_A: Arm = { pts: [[6, 18], [6, 22]] };
const DOWN_B: Arm = { pts: [[16, 18], [16, 22]] };

function arm(...pts: Pt[]): Arm {
  return { pts };
}

const TWO_HANDED: ReadonlySet<HeldItem> = new Set<HeldItem>(['box', 'laptop', 'papers', 'book']);

export function makeRig(req: CharacterFrameRequest, view: HeadView): Rig {
  const pose = req.pose;
  const n = POSE_FRAMES[pose];
  const f = ((Math.floor(req.frame) % n) + n) % n;
  const seated = isSeated(pose, req.seated);
  const held: HeldItem = req.held ?? 'none';
  const rig: Rig = {
    view,
    seated,
    ub: seated ? SEAT_DROP : 0,
    hd: 0,
    lean: 0,
    legA: { dx: 0, dy: 0 },
    legB: { dx: 0, dy: 0 },
    armA: view === 'side' ? arm([12, 18], [12, 22]) : DOWN_A,
    armB: view === 'side' ? arm([10, 18], [10, 22]) : DOWN_B,
    eyes: 'open',
    mouth: 'none',
    held,
    itemBehind: view === 'up',
    twoHands: false,
    itemAt: null,
    toeTap: false,
    tapAt: null,
    kernelAt: null,
    crossFront: null,
  };
  const side = view === 'side';

  switch (pose) {
    case 'stand':
    case 'sit':
      // Respiração: a cabeça desce 1px no segundo quadro.
      if (f === 1) rig.hd = 1;
      break;
    case 'walk':
    case 'run': {
      const run = pose === 'run';
      const amp = run ? 2 : 1;
      if (f === 1 || f === 3) rig.ub -= 1;
      if (side) {
        const sw = [amp + 2, 0, -(amp + 2), 0][f];
        rig.legB = { dx: -sw, dy: f === 3 ? -2 : 0 };
        rig.legA = { dx: sw, dy: f === 1 ? -2 : 0 };
        const hs = [-2 - (run ? 1 : 0), 0, 2 + (run ? 1 : 0), 0][f];
        rig.armB = arm([10, 18], [10 + hs, run ? 21 : 22]);
        rig.armA = arm([12, 18], [12 - hs, run ? 21 : 22]);
        if (run) rig.lean = -1;
      } else {
        rig.legA.dy = [1, 0, 0, -amp][f];
        rig.legB.dy = [0, -amp, 1, 0][f];
        const sA = [-1, 0, 1, 0][f] * (run ? 2 : 1);
        rig.armA = arm([6, 18], [6 - (run ? 1 : 0), 22 + sA]);
        rig.armB = arm([16, 18], [16 + (run ? 1 : 0), 22 - sA]);
      }
      break;
    }
    case 'type': {
      const up = f % 2 === 0;
      if (view === 'up') {
        rig.armA = arm([7, 19], [5, 21], [6, 18 + (up ? -1 : 0)]);
        rig.armB = arm([15, 19], [17, 21], [16, 18 + (up ? 0 : -1)]);
      } else if (view === 'down') {
        rig.armA = arm([6, 18], [6, 21], [8, 22 + (up ? 0 : 1)]);
        rig.armB = arm([16, 18], [16, 21], [14, 22 + (up ? 1 : 0)]);
      } else {
        rig.armB = arm([10, 18], [9, 21], [6, 21 + (up ? 0 : -1)]);
        rig.armA = arm([12, 18], [11, 21], [7, 21 + (up ? -1 : 0)]);
      }
      break;
    }
    case 'sleep':
      rig.hd = f === 0 ? 2 : 3;
      rig.eyes = 'closed';
      if (view === 'down') {
        rig.armA = arm([6, 18], [7, 21], [9, 22]);
        rig.armB = arm([16, 18], [15, 21], [13, 22]);
      }
      break;
    case 'raise_hand': {
      const wave = f === 1 ? 1 : 0;
      if (side) {
        rig.armB = arm([10, 18], [4, 14], [3 - wave, 6]);
      } else {
        rig.armB = arm([16, 18], [19, 14], [19 + wave, 7 + wave]);
      }
      rig.mouth = view === 'down' && f === 0 ? 'open' : 'none';
      break;
    }
    case 'talk':
      rig.mouth = f === 0 ? 'open' : 'none';
      if (side) {
        rig.armB = arm([10, 18], [9, 21], f === 0 ? [6, 19] : [7, 21]);
      } else if (f === 0) {
        rig.armB = arm([16, 18], [17, 21], [18, 19]);
      } else {
        rig.armA = arm([6, 18], [5, 21], [4, 19]);
      }
      break;
    case 'stretch':
      rig.eyes = 'closed';
      rig.mouth = view === 'down' ? 'open' : 'none';
      if (f === 1) rig.ub -= 1;
      if (side) {
        rig.armB = arm([10, 18], [5, 13], [5, f === 0 ? 4 : 3]);
        rig.armA = arm([12, 18], [17, 12], [16, f === 0 ? 4 : 3]);
      } else {
        rig.armA = arm([6, 18], [4, 13], f === 0 ? [5, 5] : [4, 4]);
        rig.armB = arm([16, 18], [18, 13], f === 0 ? [17, 5] : [18, 4]);
      }
      break;
    case 'read': {
      rig.held = held === 'none' ? 'book' : held;
      if (f === 1) rig.hd = 1;
      break;
    }
    case 'play':
      rig.held = 'paddle';
      if (side) {
        rig.armB = f === 0 ? arm([10, 18], [13, 20], [15, 18]) : arm([10, 18], [8, 19], [5, 18]);
      } else {
        rig.armB = f === 0 ? arm([16, 18], [18, 20], [19, 18]) : arm([16, 18], [18, 17], [19, 14]);
      }
      break;
    case 'use': {
      const p = f === 1 ? 1 : 0;
      if (view === 'up') rig.armB = arm([16, 18], [17, 15], [16, 12 - p]);
      else if (view === 'down') rig.armB = arm([16, 18], [16, 21], [14, 23 + p]);
      else rig.armB = arm([10, 18], [8, 20], [5 - p, 20]);
      break;
    }
    case 'wait':
      waitRig(rig, view, f, held);
      break;
    case 'drink': {
      if (held === 'none') rig.held = 'coffee';
      const up = f === 1;
      if (side) rig.armB = up ? arm([10, 18], [8, 19], [6, 15]) : arm([10, 18], [10, 21], [8, 21]);
      else if (view === 'down') rig.armB = up ? arm([16, 18], [16, 19], [13, 15]) : arm([16, 18], [17, 21], [16, 21]);
      else rig.armB = up ? arm([16, 18], [18, 17], [16, 14]) : arm([16, 18], [17, 21], [16, 21]);
      break;
    }
    case 'cheer':
      cheerRig(rig, view, f);
      break;
    case 'laugh':
      laughRig(rig, view, f);
      break;
    case 'game':
      gameRig(rig, view, f);
      break;
    case 'rps':
      rpsRig(rig, view, f, held);
      break;
    case 'groom':
      groomRig(rig, view, f, held);
      break;
    case 'sulk':
      sulkRig(rig, view, f);
      break;
  }

  // Itens segurados: braços e posição do item (exceto poses que já posicionam a mão).
  const h = rig.held;
  if (h !== 'none' && !rig.itemAt && !OWN_HANDS.has(pose)) {
    if (TWO_HANDED.has(h) || pose === 'read') {
      rig.twoHands = true;
      if (side) {
        rig.armB = arm([10, 18], [10, 21], [7, 21]);
        rig.armA = arm([12, 18], [12, 21], [8, 20]);
      } else {
        rig.armA = arm([6, 18], [6, 20], [8, 21]);
        rig.armB = arm([16, 18], [16, 20], [14, 21]);
      }
    } else if (pose !== 'type' && pose !== 'use' && pose !== 'sleep' && pose !== 'talk') {
      // Copo, garrafa ou raquete numa mão só, braço dobrado à frente.
      if (side) rig.armB = arm([10, 18], [10, 21], [8, 21]);
      else rig.armB = arm([16, 18], [17, 21], [16, 21]);
    }
  }
  if (h === 'paddle' && pose !== 'play') rig.held = pose === 'stand' || pose === 'walk' || pose === 'run' ? 'paddle' : 'none';
  return rig;
}

/**
 * Pose 'wait' (esperando um shell terminar): sentado e recostado 1px para trás — para cima de frente
 * (o encosto fica ao norte), para baixo de costas (encosto ao sul) e para trás no perfil.
 * - Com pipoca: balde no colo/abraçado e a mão alternando entre o balde (quadro 0) e a boca (1).
 *   De costas o balde fica apoiado ao lado do quadril (fora do encosto) para continuar legível.
 * - Sem item: braços cruzados, dedos batendo no braço e a ponta do pé batendo; olhar entediado.
 * - Outros itens: como 'sit' segurando o item (a lógica genérica de itens cuida dos braços).
 */
function waitRig(rig: Rig, view: HeadView, f: number, held: HeldItem): void {
  if (view === 'down') rig.ub -= 1;
  else if (view === 'up') rig.ub += 1;
  else rig.lean = 1;
  const eat = f === 1;
  if (held === 'popcorn') {
    rig.itemBehind = false;
    if (view === 'down') {
      // Balde abraçado colado ao queixo: a desk_back (verso do monitor) esconde o sprite a partir de
      // y≈26, então pipoca, aro e três listras precisam caber acima disso. A mão vai da lateral do
      // balde (mastigando, boca aberta) até a boca (cobrindo-a, com uma pipoca entre os dedos).
      rig.itemAt = [9, 17];
      rig.armA = arm([6, 18], [6, 21], [9, 21]);
      rig.armB = eat ? arm([16, 18], [17, 19], [11, 15]) : arm([16, 18], [16, 20], [15, 20]);
      rig.mouth = eat ? 'none' : 'open';
      if (eat) rig.kernelAt = [11, 14];
    } else if (view === 'up') {
      // De costas: balde ao lado do quadril esquerdo; o braço esquerdo mergulha nele e leva à boca
      // (a mão some atrás da cabeça, o cotovelo aparece para fora).
      rig.itemAt = [0, 18];
      rig.armB = arm([16, 18], [16, 22]);
      rig.armA = eat ? arm([6, 18], [3, 16], [6, 13]) : arm([6, 18], [4, 20], [3, 18]);
    } else {
      // Perfil (virado à esquerda): balde no colo, à frente da barriga.
      rig.itemAt = [3, 18];
      rig.armA = arm([12, 18], [12, 21], [8, 22]);
      rig.armB = eat ? arm([10, 18], [9, 21], [5, 16]) : arm([10, 18], [10, 21], [6, 19]);
      rig.mouth = eat ? 'none' : 'open';
      if (eat) rig.kernelAt = [5, 15];
    }
    return;
  }
  if (held !== 'none') return;
  // Braços cruzados, batendo os dedos (no 2º quadro a mão de cima sobe 1px) e o pé.
  const lifted = f === 1;
  rig.eyes = 'half';
  rig.toeTap = lifted;
  const tap = lifted ? -1 : 0;
  if (view === 'down') {
    rig.crossFront = lifted ? 1 : 0;
  } else if (view === 'up') {
    // De costas só aparecem os cotovelos para fora; a ponta dos dedos bate no braço esquerdo.
    rig.armA = arm([6, 18], [4, 20], [6, 22]);
    rig.armB = arm([16, 18], [18, 20], [16, 22]);
    rig.tapAt = [3, 19 + tap];
  } else {
    rig.armA = arm([12, 18], [12, 21], [9, 21]);
    rig.armB = arm([10, 18], [10, 21], [7, 20 + tap]);
  }
}

// ---------------------------------------------------------------- vida social

/**
 * 'cheer' (comemorando): os dois braços para o alto em V com os punhos fechados e a boca aberta.
 * No quadro 1, pulinho (o corpo inteiro sobe 2 px; sentado, só um quique) e olhos de alegria.
 * De perfil o braço de trás passa por trás da cabeça e aparece acima dela.
 */
function cheerRig(rig: Rig, view: HeadView, f: number): void {
  const jump = f === 1;
  rig.mouth = 'open';
  if (jump) rig.eyes = 'happy';
  if (jump) {
    if (rig.seated) rig.ub -= 1;
    else {
      rig.ub -= 2;
      rig.legA = { dx: 0, dy: -2 };
      rig.legB = { dx: 0, dy: -2 };
    }
  }
  // Punhos acima do topo da cabeça: sentado de costas (sofá diante da TV) só a cabeça e as mãos
  // passam do encosto.
  if (view === 'side') {
    rig.armB = jump ? arm([10, 18], [5, 13], [3, 3]) : arm([10, 18], [6, 13], [4, 4]);
    rig.armA = jump ? arm([12, 18], [17, 12], [18, 2]) : arm([12, 18], [16, 12], [17, 3]);
    return;
  }
  rig.armA = jump ? arm([6, 18], [3, 12], [2, 3]) : arm([6, 18], [4, 12], [3, 4]);
  rig.armB = jump ? arm([16, 18], [19, 12], [20, 3]) : arm([16, 18], [18, 12], [19, 4]);
}

/**
 * 'laugh' (gargalhando): olhos fechados em arco, boca larga, uma mão na barriga e o corpo
 * sacudindo 1 px; no quadro 1 a outra mão bate na coxa e, de perfil, o corpo dobra para a frente.
 */
function laughRig(rig: Rig, view: HeadView, f: number): void {
  rig.eyes = 'happy';
  rig.mouth = f === 0 ? 'wide' : 'open';
  if (f === 0) rig.ub -= 1;
  if (view === 'side') {
    rig.lean = f === 0 ? 1 : -1;
    rig.armB = arm([10, 18], [10, 21], [7, 22]);
    rig.armA = f === 0 ? arm([12, 18], [12, 22]) : arm([12, 18], [11, 21], [9, 23]);
    return;
  }
  if (view === 'up') {
    // De costas: cotovelos para fora (as mãos estão na barriga, escondidas pelo corpo).
    rig.armA = arm([6, 18], [4, 21], [7, 22]);
    rig.armB = arm([16, 18], [18, 21], [15, 22]);
    return;
  }
  rig.armB = arm([16, 18], [17, 21], [14, 22]);
  rig.armA = f === 0 ? arm([6, 18], [6, 22]) : arm([6, 18], [5, 21], [4, 23]);
}

/**
 * 'game' (videogame): controle nas duas mãos à frente do peito, polegares alternando (uma mão sobe
 * 1 px a cada quadro). De perfil o corpo inclina para a tela; de costas só os cotovelos para fora,
 * mexendo — o controle fica escondido pelo corpo.
 */
function gameRig(rig: Rig, view: HeadView, f: number): void {
  rig.held = 'controller';
  rig.twoHands = true;
  const a = f === 0 ? 0 : 1;
  const b = 1 - a;
  if (view === 'down') {
    rig.itemAt = [9, 20];
    rig.armA = arm([6, 18], [6, 20], [8, 20 + a]);
    rig.armB = arm([16, 18], [16, 20], [15, 20 + b]);
    return;
  }
  if (view === 'side') {
    rig.lean = -1;
    rig.itemAt = [4, 19];
    rig.armA = arm([12, 18], [11, 21], [7, 20 + a]);
    rig.armB = arm([10, 18], [10, 21], [6, 20 + b]);
    return;
  }
  rig.held = 'none';
  rig.twoHands = false;
  rig.armA = arm([6, 18], [4, 20], [7, 21 + a]);
  rig.armB = arm([16, 18], [18, 20], [15, 21 + b]);
}

/**
 * 'rps' (pedra-papel-tesoura). Sem gesto: o punho sobe (quadro 0, gritando) e desce (1) na
 * contagem. Com gesto: braço estendido para o adversário mostrando a mão — de perfil para a frente,
 * de frente diante do peito e de costas para o lado (para continuar legível).
 */
function rpsRig(rig: Rig, view: HeadView, f: number, held: HeldItem): void {
  const reveal = GESTURES.has(held);
  rig.held = reveal ? held : 'rock';
  rig.itemBehind = false;
  if (!reveal) {
    const up = f === 0;
    if (view !== 'up') rig.mouth = up ? 'open' : 'none';
    if (view === 'side') {
      rig.armB = up ? arm([10, 18], [6, 16], [3, 12]) : arm([10, 18], [6, 18], [3, 16]);
      rig.armA = arm([12, 18], [12, 22]);
    } else if (view === 'down') {
      rig.armB = up ? arm([16, 18], [18, 15], [18, 11]) : arm([16, 18], [18, 18], [18, 15]);
      rig.armA = arm([6, 18], [5, 21], [6, 22]);
    } else {
      rig.armB = up ? arm([16, 18], [19, 15], [20, 11]) : arm([16, 18], [19, 18], [20, 15]);
      rig.armA = arm([6, 18], [6, 22]);
    }
    return;
  }
  const bob = f === 1 ? -1 : 0;
  if (view === 'side') {
    rig.armB = arm([10, 18], [7, 19], [4, 19 + bob]);
    rig.armA = arm([12, 18], [12, 22]);
  } else if (view === 'down') {
    rig.armB = arm([16, 18], [16, 20], [13, 20 + bob]);
    rig.armA = arm([6, 18], [6, 22]);
  } else {
    rig.armB = arm([16, 18], [19, 18], [21, 17 + bob]);
    rig.armA = arm([6, 18], [6, 22]);
  }
}

/**
 * 'groom' (diante do espelho): uma mão perto do rosto/cabelo indo e voltando. De costas (o normal,
 * virado para o espelho) o cotovelo fica levantado para fora e a mão aparece na lateral da cabeça;
 * de frente a mão passa o batom/pente na altura da boca/cabelo.
 */
function groomRig(rig: Rig, view: HeadView, f: number, held: HeldItem): void {
  rig.itemBehind = false;
  const comb = held === 'comb';
  if (view === 'up') {
    rig.armB = f === 0 ? arm([16, 18], [20, 15], [18, 11]) : arm([16, 18], [20, 14], [17, 9]);
    return;
  }
  if (view === 'side') {
    rig.armB = comb
      ? f === 0 ? arm([10, 18], [8, 15], [9, 9]) : arm([10, 18], [8, 14], [11, 8])
      : f === 0 ? arm([10, 18], [9, 17], [6, 15]) : arm([10, 18], [9, 16], [6, 14]);
    return;
  }
  rig.armB = comb
    ? f === 0 ? arm([16, 18], [19, 14], [18, 9]) : arm([16, 18], [19, 13], [16, 8])
    : f === 0 ? arm([16, 18], [18, 17], [14, 15]) : arm([16, 18], [18, 17], [13, 15]);
  if (!comb) rig.mouth = 'none';
}

/** 'sulk' (chateado): ombros caídos, cabeça baixa, olhos semicerrados e braços pendurados. */
function sulkRig(rig: Rig, view: HeadView, f: number): void {
  rig.eyes = 'half';
  rig.mouth = 'frown';
  rig.hd = f === 0 ? 1 : 2;
  if (!rig.seated) rig.ub += 1;
  if (view === 'side') {
    rig.lean = -1;
    rig.armB = arm([10, 18], [10, 22]);
    rig.armA = arm([12, 18], [12, 22]);
    return;
  }
  rig.armA = arm([6, 18], [7, 22]);
  rig.armB = arm([16, 18], [15, 22]);
}

// ---------------------------------------------------------------- desenho

/** Contexto de desenho: buffer + paleta + rig. */
export interface Dc {
  b: PixelBuf;
  a: Appearance;
  p: CharPal;
  r: Rig;
}

// ----- corpo

// ----- itens segurados

const MUG: readonly string[] = ['wwwo', 'cccw', 'rrrh', 'wwwh', 'www.'];
const CUP: readonly string[] = ['bbb', 'www', 'www', '.w.'];

export function drawItem(dc: Dc, x: number, y: number): void {
  const { b, r } = dc;
  const it = r.held;
  const side = r.view === 'side';
  switch (it) {
    case 'coffee':
      b.stamp(MUG, x, y, { w: '#f4f2ee', c: '#6b4226', r: '#e2604f', h: '#cfcac0', o: '#f4f2ee' }, side);
      break;
    case 'water':
      b.stamp(CUP, x, y, { b: '#9ad4f5', w: '#eef6fb' });
      break;
    case 'papers':
      if (side) {
        b.rect(x, y, 2, 6, '#f6f4ee');
        b.vline(x + 1, y, y + 5, '#d9d5cb');
      } else {
        b.rect(x + 1, y - 1, 6, 6, '#e7e3d8');
        b.rect(x, y, 6, 6, '#f8f6f0');
        for (let i = 0; i < 3; i++) b.hline(x + 1, x + 3 + (i % 2), y + 1 + i * 2, '#a6b0c0');
      }
      break;
    case 'book':
      if (side) {
        b.rect(x, y, 2, 6, '#3f63a8');
        b.vline(x + 1, y + 1, y + 4, '#f2efe6');
      } else if (r.view === 'down' && r.twoHands) {
        // Livro aberto diante do peito.
        b.rect(x, y, 8, 5, '#f6f3ea');
        b.vline(x + 3, y, y + 4, '#cfc8b8');
        b.vline(x + 4, y, y + 4, '#e2dccd');
        for (let i = 0; i < 2; i++) {
          b.hline(x + 1, x + 2, y + 1 + i * 2, '#a8b0bf');
          b.hline(x + 5, x + 6, y + 1 + i * 2, '#a8b0bf');
        }
        b.hline(x, x + 7, y + 5, '#3f63a8');
      } else {
        b.rect(x, y, 5, 6, '#3f63a8');
        b.rect(x + 1, y + 1, 3, 1, '#f2c14e');
        b.vline(x + 4, y, y + 5, '#2d4a85');
      }
      break;
    case 'laptop':
      if (side) {
        b.rect(x, y, 2, 7, '#aeb6c2');
        b.vline(x, y, y + 6, '#d3d8df');
      } else {
        b.rect(x, y, 8, 5, '#b9c0cb');
        b.hline(x, x + 7, y, '#d9dee5');
        b.rect(x + 3, y + 2, 2, 1, '#eef1f5');
        b.hline(x, x + 7, y + 4, '#8d96a5');
      }
      break;
    case 'box': {
      const w = side ? 6 : 10;
      b.rect(x, y, w, 7, '#c99a5e');
      b.hline(x, x + w - 1, y, '#dcb27a');
      b.hline(x, x + w - 1, y + 6, '#a87b45');
      b.rect(x + Math.floor(w / 2) - 1, y, 2, 7, '#e8d3a8');
      b.vline(x + w - 1, y + 1, y + 5, '#b3854d');
      break;
    }
    case 'paddle':
      b.stamp(['.rr.', 'rRrr', 'rrrd', '.rd.', '.h..', '.h..'], x, y, { r: '#d64545', R: '#ef7a6a', d: '#a83232', h: '#6b4a32' }, side);
      break;
    case 'popcorn':
      b.stamp(POPCORN, x, y, POPCORN_PAL);
      break;
    case 'controller':
      b.stamp(side ? CONTROLLER_SIDE : CONTROLLER, x, y, CONTROLLER_PAL);
      break;
    case 'phone':
      b.stamp(side ? PHONE_SIDE : PHONE, x, y, PHONE_PAL);
      break;
    case 'lipstick':
      // Batom deitado, ponta vermelha para o lado da boca (de costas não aparece).
      if (r.view !== 'up') b.stamp(['rgG'], x, y, { r: '#d8365a', g: '#f0c75a', G: '#b38a2e' });
      break;
    case 'comb':
      b.stamp(['cccc', 'c.c.'], x, y, { c: '#3d4252' });
      break;
    case 'rock':
    case 'paper':
    case 'scissors':
      drawGesture(dc, it, x, y);
      break;
    case 'none':
      break;
  }
}

/** Controle de videogame (7x3): corpo grafite com brilho, direcional escuro e dois botões. */
const CONTROLLER: readonly string[] = ['.hLLLL.', 'LdLLrbL', 'cc...cc'];
const CONTROLLER_SIDE: readonly string[] = ['hLL', 'cLr'];
const CONTROLLER_PAL: Palette = { L: '#4c5263', h: '#737b8f', d: '#1d2029', r: '#e8545a', b: '#4f8fe6', c: '#363b48' };
/** Celular (3x5) com a tela azul acesa; de perfil (2x4), a borda com a tela virada para o rosto. */
const PHONE: readonly string[] = ['dDd', 'dBd', 'dbd', 'dbd', 'ddd'];
const PHONE_SIDE: readonly string[] = ['dB', 'db', 'db', 'dd'];
const PHONE_PAL: Palette = { d: '#2b2f3a', D: '#5a6172', b: '#6fbdf0', B: '#c8eaff' };

/**
 * Gestos do jokenpô em pele (L = luz, s = base, S = sombra), relativos à mão (canto do pincel 2x2).
 * De perfil apontam para a frente (esquerda); de costas usam o mesmo desenho espelhado (para a
 * direita, braço aberto para o lado); de frente aparecem diante do peito.
 */
interface GestureTpl {
  rows: readonly string[];
  dx: number;
  dy: number;
}
const GESTURE_SIDE: Readonly<Record<'rock' | 'paper' | 'scissors', GestureTpl>> = {
  // Punho redondo, maior que a mão parada.
  rock: { rows: ['.LLs', 'LsLs', 'sssS', '.SS.'], dx: -2, dy: -1 },
  // Mão aberta em leque: quatro dedos separados e o polegar para cima.
  paper: { rows: ['..L.L.', 'L.L.Ls', '.LsLss', 'LsssSS', '.SSSS.'], dx: -4, dy: -3 },
  // Indicador e médio abertos em V para a frente.
  scissors: { rows: ['L....', '.L...', '..Lss', '.SsSS', 'S....'], dx: -3, dy: -2 },
};
const GESTURE_FRONT: Readonly<Record<'rock' | 'paper' | 'scissors', GestureTpl>> = {
  rock: { rows: ['.LL.', 'LsLs', 'sSsS', '.SS.'], dx: -1, dy: -1 },
  paper: { rows: ['L.L.L', 'L.L.s', 'sLsLs', 'sssss', 'SsssS', '.SSS.'], dx: -2, dy: -4 },
  scissors: { rows: ['L...s', 'L...s', '.L.s.', '.LsS.', '.sSS.', '..S..'], dx: -2, dy: -4 },
};

function drawGesture(dc: Dc, kind: 'rock' | 'paper' | 'scissors', hx: number, hy: number): void {
  const { b, p, r } = dc;
  const pal: Palette = { L: p.skin.lt, s: p.skin.base, S: p.skin.dk };
  let rows: readonly string[];
  let x0: number;
  let flip = false;
  if (r.view === 'down') {
    const g = GESTURE_FRONT[kind];
    rows = g.rows;
    x0 = hx + g.dx;
    hy += g.dy;
  } else {
    const g = GESTURE_SIDE[kind];
    rows = g.rows;
    flip = r.view === 'up';
    // Espelhado em torno do centro da mão (o pincel ocupa hx..hx+1).
    x0 = flip ? hx - g.dx - rows[0].length + 2 : hx + g.dx;
    hy += g.dy;
  }
  b.stamp(rows, x0, hy, pal, flip);
  // Contorno próprio onde o gesto passa por cima da roupa (o contorno geral só pega o lado de fora).
  const ink = mix(p.skin.dd, '#1d2433', 0.45);
  const w = rows[0].length;
  const on = (cx: number, cy: number) => {
    if (cy < 0 || cy >= rows.length || cx < 0 || cx >= w) return false;
    const ch = rows[cy][flip ? w - 1 - cx : cx];
    return ch !== '.' && ch !== ' ';
  };
  const skins = [p.skin.lt, p.skin.base, p.skin.dk, p.skin.hi].map(hexKey);
  for (let cy = -1; cy <= rows.length; cy++) {
    for (let cx = -1; cx <= w; cx++) {
      if (on(cx, cy)) continue;
      if (!(on(cx - 1, cy) || on(cx + 1, cy) || on(cx, cy - 1) || on(cx, cy + 1))) continue;
      const X = x0 + cx;
      const Y = hy + cy;
      if (b.alpha(X, Y) < 160 || skins.includes(pixelKey(b, X, Y))) continue;
      b.set(X, Y, ink);
    }
  }
}

function hexKey(c: string): number {
  const m = /^#([0-9a-f]{6})$/i.exec(c);
  return m ? parseInt(m[1], 16) : -1;
}

function pixelKey(b: PixelBuf, x: number, y: number): number {
  const xi = x + b.ox;
  const yi = y + b.oy;
  if (!b.inside(xi, yi)) return -1;
  const i = (yi * b.w + xi) * 4;
  return (b.data[i] << 16) | (b.data[i + 1] << 8) | b.data[i + 2];
}

/**
 * Balde de pipoca (6x7, canto superior esquerdo = início da pipoca): pipocas transbordando por cima,
 * aro claro e listras verticais vermelho/branco que afinam para baixo. Luz do alto-esquerda.
 */
const POPCORN: readonly string[] = ['.pk.p.', 'kpypkK', 'aAAAAa', 'lwrwrW', 'lwrwrW', 'lwrwrW', '.wrwr.'];
export const POPCORN_PAL: Palette = {
  p: '#fff9e6', // pipoca (luz)
  k: '#f3e3b8', // pipoca (sombra)
  K: '#e2cc92',
  y: '#ffd75e', // manteiga
  a: '#e9e3d6', // aro (bordas)
  A: '#fbf8f1', // aro
  l: '#ef6457', // listra vermelha iluminada (borda esquerda)
  r: '#d8413f', // listra vermelha
  w: '#f6f1e6', // listra branca
  W: '#cfc6b6', // listra branca na sombra (borda direita)
};

/** Posição do item em relação à mão (mão = último ponto do braço B, em coordenadas desenhadas). */
export function itemPos(dc: Dc): Pt | null {
  const { r } = dc;
  const it = r.held;
  if (it === 'none') return null;
  if (r.itemAt) return [r.itemAt[0] + r.lean, r.itemAt[1] + r.ub];
  const hand = r.armB.pts[r.armB.pts.length - 1];
  const hx = hand[0] + r.lean;
  const hy = hand[1] + r.ub;
  if (GESTURES.has(it)) return [hx, hy];
  if (r.twoHands) {
    if (r.view === 'side') return [hx - 2, hy - 3];
    const y = 18 + r.ub + 1;
    if (it === 'phone') return [10, y];
    if (it === 'box') return [7, y];
    if (it === 'laptop') return [8, y + 1];
    if (it === 'book' && r.view === 'down') return [8, y + 1];
    return [9, y];
  }
  switch (it) {
    case 'coffee':
      return r.view === 'side' ? [hx - 3, hy - 3] : [hx, hy - 3];
    case 'water':
      return r.view === 'side' ? [hx - 2, hy - 3] : [hx, hy - 3];
    case 'paddle':
      return r.view === 'side' ? [hx - 2, hy - 5] : [hx + 1, hy - 4];
    case 'popcorn':
      // Segurado pela lateral do balde (a mão fica na borda de trás/esquerda).
      return r.view === 'side' ? [hx - 5, hy - 4] : [hx + 1, hy - 4];
    case 'controller':
      return r.view === 'side' ? [hx - 2, hy] : [hx - 2, hy];
    case 'phone':
      return r.view === 'side' ? [hx - 2, hy - 3] : [hx, hy - 4];
    case 'lipstick':
      return r.view === 'side' ? [hx - 2, hy + 1] : [hx - 2, hy + 1];
    case 'comb':
      return [hx - 1, hy - 2];
    default:
      return [hx, hy - 2];
  }
}

// ---------------------------------------------------------------- composição

/** Usa o mesmo rig da cabeça para acompanhar quique, cochilo e poses sentadas. */
export function drawCostume(dc: Dc, costume: CharacterFrameRequest['costume']): void {
  if (!costume) return;
  const { b, r } = dc;
  const x = HX + r.lean;
  const y = HY + r.ub + r.hd;
  if (costume === 'santa') {
    b.rect(x + 2, y, 9, 4, '#c93945');
    b.rect(x + 4, y - 2, 5, 2, '#e95452');
    b.rect(x + 9, y - 1, 3, 3, '#a82436');
    b.rect(x + 11, y + 1, 3, 3, '#fff3d9');
    b.rect(x + 1, y + 4, 11, 2, '#fff3d9');
    b.hline(x + 2, x + 10, y + 5, '#ddd9cb');
  } else if (costume === 'witch') {
    b.rect(x + 6, y - 2, 2, 2, '#50336f');
    b.rect(x + 5, y, 4, 2, '#69428e');
    b.rect(x + 3, y + 2, 7, 3, '#50336f');
    b.hline(x + 3, x + 9, y + 4, '#e9a548');
    b.rect(x - 1, y + 5, 15, 2, '#372641');
    b.set(x + 7, y + 4, '#ffe0a3');
  } else if (costume === 'pumpkin') {
    b.rect(x + 6, y - 2, 2, 3, '#47754b');
    b.rect(x + 2, y + 1, 10, 4, '#ed963c');
    b.rect(x + 1, y + 2, 12, 3, '#dc792e');
    b.vline(x + 4, y + 1, y + 4, '#f9ae48');
    b.vline(x + 8, y + 1, y + 4, '#f9ae48');
    b.hline(x + 2, x + 11, y + 5, '#8d4930');
  } else {
    // Gola da capa: rosto e crachá continuam visíveis.
    b.rect(x, y + 12, 2, 5, '#702743');
    b.rect(x + 12, y + 12, 2, 5, '#702743');
  }
}
