import { describe, expect, it } from 'vitest';
import { backupName, contactDue, daysAway, daysToBirthday, makeBackup, peopleCandidates, readBackup } from '../src/lib/modules/more';

const at = (m: number, d: number, h = 12) => new Date(2026, m, d, h).getTime();

describe('mensen', () => {
  it('rekent dagen tot de verjaardag, ook over nieuwjaar', () => {
    expect(daysToBirthday({ id: 'a', name: 'A', birthday: '12-20' }, at(11, 18))).toBe(2);
    expect(daysToBirthday({ id: 'a', name: 'A', birthday: '12-18' }, at(11, 18))).toBe(0);
    expect(daysToBirthday({ id: 'a', name: 'A', birthday: '01-02' }, at(11, 30))).toBe(3);
    expect(daysToBirthday({ id: 'a', name: 'A' }, at(11, 18))).toBeNull();
  });
  it('contactseintje', () => {
    expect(contactDue({ id: 'a', name: 'A', every: 14, lastContact: at(11, 1) }, at(11, 18))).toBe(3);
    expect(contactDue({ id: 'a', name: 'A', every: 14 }, at(11, 18))).toBe(0);
    expect(contactDue({ id: 'a', name: 'A' }, at(11, 18))).toBeNull();
  });
  it('stelt jarigen en contact voor', () => {
    const c = peopleCandidates(
      [
        { id: 'j', name: 'Jarig', birthday: '12-18' },
        { id: 'b', name: 'Bijna', birthday: '12-22' },
        { id: 'c', name: 'Contact', every: 7, lastContact: at(11, 1) },
        { id: 'n', name: 'Niets', birthday: '06-01', every: 30, lastContact: at(11, 10) }
      ],
      at(11, 18)
    );
    expect(c.map((x) => x.id)).toEqual(['jarig:j', 'bijna-jarig:b', 'contact:c']);
    expect(c.every((x) => x.dir === 'vrienden')).toBe(true);
  });
});

describe('herstart en back-up', () => {
  it('telt dagen weg', () => {
    expect(daysAway(at(11, 10, 22), at(11, 14, 8))).toBe(4);
    expect(daysAway(undefined, at(11, 14))).toBe(0);
  });
  it('maakt en leest een back-up', () => {
    const b = makeBackup({ v: 1, tasks: [1] }, '0.11.0', 5);
    const back = readBackup(JSON.stringify(b));
    expect(back?.data).toEqual({ v: 1, tasks: [1] });
    expect(readBackup('{"kind":"x"}')).toBeNull();
    expect(readBackup('niet json')).toBeNull();
    expect(readBackup(JSON.stringify({ kind: 'kompas-backup', data: { v: 2 } }))).toBeNull();
    expect(backupName(new Date(2026, 0, 5).getTime())).toBe('kompas-backup-2026-01-05.json');
  });
});
