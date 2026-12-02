import { describe, it, expect } from 'vitest';
import { planAddJobs } from './planAddJobs';

const base = { rubric: 'session' as const, sourceAddress: 'mode:x/techniques' };
const none = () => false;

describe('planAddJobs', () => {
  it('отмечено 3 части → 3 вызова в порядке листа с общим адресом и рубрикой', () => {
    const { jobs } = planAddJobs([' Раз ', 'Два', 'Три'], ['7'], none, base);
    expect(jobs.map((j) => j.text)).toEqual(['Раз', 'Два', 'Три']);
    expect(jobs.every((j) => j.sourceAddress === base.sourceAddress && j.rubric === 'session')).toBe(true);
  });
  it('часть-дубль пропущена только у того, у кого она стоит', () => {
    const has = (id: string, t: string) => id === '1' && t === 'Два';
    const { jobs, partial, done } = planAddJobs(['Раз', 'Два'], ['1', '2'], has, base);
    expect(jobs.map((j) => [j.text, j.clientIds])).toEqual([['Раз', ['1', '2']], ['Два', ['2']]]);
    expect(partial).toEqual(['1']);
    expect(done).toEqual([]);
  });
  it('все части уже стоят: вызовов нет, клиент — в done', () => {
    const { jobs, done } = planAddJobs(['Раз'], ['1'], () => true, base);
    expect(jobs).toEqual([]);
    expect(done).toEqual(['1']);
  });
  it('пустые части отбрасываются; часть режется до предела сервера', () => {
    const { jobs } = planAddJobs(['  ', 'x'.repeat(6000)], ['1'], none, base);
    expect(jobs).toHaveLength(1);
    expect(jobs[0].text.length).toBe(5000);
  });
});
