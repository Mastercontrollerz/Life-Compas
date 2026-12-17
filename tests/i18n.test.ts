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
