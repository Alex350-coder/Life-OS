// Origen: LifeOS (nuevo). Ver ORIGEN.md.
// El arte con el que dibujan el mundo, los avatares y la barra lateral (ADR-0026). Sin elegir nada, es el de Habblaud.
import * as original from './index';
import type { ArtModule } from './api';

let active: ArtModule = original;

export function currentArt(): ArtModule {
  return active;
}

/** Cambia el arte; hay que llamarlo antes de crear el mundo y los avatares. `null` vuelve al de Habblaud. */
export function setCurrentArt(art: ArtModule | null): void {
  active = art ?? original;
}
