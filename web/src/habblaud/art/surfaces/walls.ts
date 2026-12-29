// Origen: Habblaud (MIT), commit faa1a, client/src/art/surfaces/walls.ts. Ver LICENSE-habblaud.txt y ORIGEN.md.
// Texturas de parede (puras): cada função gera UMA coluna/tile em PixelBuf; o desenho por quadro
// (art/index.ts) só copia esses tiles já convertidos em canvas.
import { TILE } from '../api';

// ------------------------------------------------------------------ paredes

/** Altura da face da parede norte e da tampa escura no topo. */
export const WALL_FACE_H = TILE * 2;
export const WALL_CAP_H = 4;
export const BASEBOARD_H = 3;
