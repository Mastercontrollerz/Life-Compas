import { describe, expect, it } from 'vitest';
import { DICTS, translate } from '../src/lib/i18n';
import { SUGGESTIONS } from '../src/lib/suggestions';

describe('i18n', () => {
  it('heeft dezelfde sleutels in NL en EN', () => {
    expect(Object.keys(DICTS.en).sort()).toEqual(Object.keys(DICTS.nl).sort());
  });
  it('heeft teksten voor elke suggestie', () => {
    for (const s of SUGGESTIONS) {
      expect(DICTS.nl[`sug.${s.id}.title`], s.id).toBeTruthy();
      expect(DICTS.nl[`sug.${s.id}.why`], s.id).toBeTruthy();
    }
  });
  it('vult parameters in', () => {
    expect(translate('nl', 'now.doneText', { dir: 'Zelfzorg', n: 2 })).toBe('Zelfzorg staat nu op 2 van 5 treden deze week.');
  });
});

describe('alle gebruikte teksten bestaan', () => {
  it('elke t(\'...\') in de code heeft een vertaling', async () => {
    const { readdirSync, readFileSync, statSync } = await import('node:fs');
    const { join } = await import('node:path');
    const files: string[] = [];
    const walk = (d: string) => {
      for (const f of readdirSync(d)) {
        const p = join(d, f);
        if (statSync(p).isDirectory()) walk(p);
        else if (/\.(svelte|ts)$/.test(f)) files.push(p);
      }
    };
    walk('src');
    const missing: string[] = [];
    for (const f of files) {
      const src = readFileSync(f, 'utf8');
      for (const m of src.matchAll(/\bt\('([a-z0-9.-]+)'/g)) if (!DICTS.nl[m[1]]) missing.push(`${f}: ${m[1]}`);
    }
    expect(missing).toEqual([]);
  });
});
