// Origen: LifeOS (nuevo). Ver ORIGEN.md.
// El arte con el que dibujan el mundo, los avatares y la barra lateral (ADR-0026). El motor no trae ninguno: lo
// elige quien lo monta, antes de crear el mundo y los avatares.
import type { ArtModule } from './api';

let active: ArtModule | null = null;

export function currentArt(): ArtModule {
  if (active === null) throw new Error('Falta el arte: llama a setCurrentArt() antes de montar el mundo.');
  return active;
}

export function setCurrentArt(art: ArtModule): void {
  active = art;
}
