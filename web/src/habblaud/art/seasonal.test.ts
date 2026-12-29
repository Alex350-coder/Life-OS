// Origen: Habblaud (MIT), commit faa1a, client/src/art/seasonal.test.ts. Ver LICENSE-habblaud.txt y ORIGEN.md.
// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { renderSeasonalProp } from './seasonal';

describe('acessórios sazonais', () => {
  it('mantém decorações dentro das folhas de desenho, com margem transparente', () => {
    for (const kind of ['tree', 'gift', 'pumpkin', 'ghost', 'wreath', 'bat'] as const) {
      const { buf } = renderSeasonalProp(kind);
      const bounds = buf.bounds()!;
      expect(buf.countOpaque()).toBeGreaterThan(40);
      expect(bounds.x).toBeGreaterThan(0);
      expect(bounds.y).toBeGreaterThan(0);
      expect(bounds.x + bounds.w).toBeLessThan(buf.w);
      expect(bounds.y + bounds.h).toBeLessThan(buf.h);
    }
  });
});
