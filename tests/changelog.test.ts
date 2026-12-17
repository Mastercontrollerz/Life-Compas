import { describe, expect, it } from 'vitest';
import pkg from '../package.json';
import { CHANGELOG, compareVersions } from '../src/lib/changelog';

describe('versies', () => {
  it('vergelijkt versies', () => {
    expect(compareVersions('v0.5.0', '0.4.9')).toBeGreaterThan(0);
    expect(compareVersions('0.4.0', '0.4.0')).toBe(0);
    expect(compareVersions('0.10.0', '0.9.1')).toBeGreaterThan(0);
    expect(compareVersions('1.0.0', '1.0.1')).toBeLessThan(0);
  });
  it('de nieuwste versie in "Wat is er nieuw" is die van package.json', () => {
    expect(CHANGELOG[0].version).toBe(pkg.version);
  });
  it('elke versie heeft teksten in beide talen', () => {
    for (const r of CHANGELOG) for (const i of r.items) expect(i.nl && i.en).toBeTruthy();
  });
});
