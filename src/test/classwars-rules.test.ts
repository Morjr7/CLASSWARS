import{describe,it,expect}from'vitest';
import{publicName,validName,ageAt,sameAgeBand,teamScore,codePrefix,blockedCodes,canChangeClass,classKey}from'@/lib/classwars-rules';
describe('ClassWars business rules',()=>{
 it('abbreviates middle names and skips particles',()=>{expect(publicName('Lucas Martins de Oliveira Souza')).toBe('Lucas M. O. Souza')});
 it('keeps a two-word name readable',()=>{expect(publicName('Ana Lima')).toBe('Ana Lima')});
 it('hides all surnames when privacy is enabled',()=>{expect(publicName('Lucas Martins de Oliveira Souza',true)).toBe('Lucas M. O. S.')});
 it('preserves accents and capitalization',()=>{expect(publicName('joão antônio da silva')).toBe('João A. Silva')});
 it('requires at least two names',()=>{expect(validName('Lucas')).toBe(false);expect(validName("Ana D'Ávila")).toBe(true);expect(validName('Ana 123')).toBe(false)});
 it('only reaches minimum age on the birthday',()=>{expect(ageAt('2013-12-22',new Date('2026-12-21T12:00:00'))).toBe(12);expect(ageAt('2013-12-21',new Date('2026-12-21T12:00:00'))).toBe(13)});
 it('allows friendship only inside the same age band',()=>{expect(sameAgeBand(17,18)).toBe(false);expect(sameAgeBand(13,17)).toBe(true);expect(sameAgeBand(18,35)).toBe(true)});
 it('requires five players for team ranking',()=>{expect(teamScore([90,80,70,60])).toBe(null)});
 it('averages the top rounded-up half',()=>{expect(teamScore([10,20,30,40,50])).toBe(40)});
 it('creates a ten-letter accent-free code prefix',()=>{expect(codePrefix('João Silva')).toBe('JOAO');expect(codePrefix('abcdefghijklmnop Silva')).toBe('ABCDEFGHIJ');expect(blockedCodes).toContain('1488')});
 it('limits class changes to 30 days except school year rollover',()=>{expect(canChangeClass('2026-12-01',new Date('2026-12-21'))).toBe(false);expect(canChangeClass('2026-12-01',new Date('2027-01-01'))).toBe(true)});
 it('retains school, grade, class, shift and year in class key',()=>{expect(classKey('school-id','8EF','B','manha',2026)).toBe('school-id:8EF:B:manha:2026')});
});

import { levelFromXp, levelProgress, xpForLevel } from "@/lib/classwars-rules";
describe("níveis e XP", () => {
  it("curva de níveis", () => {
    expect([0, 99, 100, 299, 300, 600].map(levelFromXp)).toEqual([1, 1, 2, 2, 3, 4]);
    for (let l = 1; l < 60; l++) expect(levelFromXp(xpForLevel(l))).toBe(l);
    expect(levelProgress(420)).toEqual({ level: 3, current: 120, needed: 300 });
  });
});

import { classLabel, formatPhone } from "@/lib/classwars-rules";
describe("formatação", () => {
  it("turma e telefone", () => {
    expect(classLabel("9EF", "A")).toBe("9º A");
    expect(classLabel("1EM", "B")).toBe("1º EM B");
    expect(classLabel("8EF", "U")).toBe("8º");
    expect(formatPhone("+5511999999999")).toBe("+55 (11) 99999-9999");
    expect(formatPhone("+351912345678")).toBe("+351912345678");
  });
});
