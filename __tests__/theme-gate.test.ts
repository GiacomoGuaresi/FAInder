/// <reference types="node" />
import { describe, expect, it } from '@jest/globals';
import { readdirSync, readFileSync, statSync } from 'fs';
import { join } from 'path';

const ROOT = join(__dirname, '..');
const DIRS = ['app', 'components', 'contexts'];
const HEX = /#(?:[0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})\b/i;

const walk = (dir: string): string[] =>
  readdirSync(dir).flatMap(name => {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) return walk(full);
    return /\.tsx?$/.test(name) ? [full] : [];
  });

/** I colori vivono solo in constants/theme.ts (docs/DESIGN.md): niente esadecimali nelle schermate. */
describe('design tokens', () => {
  it('no hex colour literal outside constants/theme.ts', () => {
    const offenders = DIRS.flatMap(dir => walk(join(ROOT, dir)))
      .filter(file => HEX.test(readFileSync(file, 'utf8')))
      .map(file => file.replace(`${ROOT}/`, ''));
    expect(offenders).toEqual([]);
  });
});
