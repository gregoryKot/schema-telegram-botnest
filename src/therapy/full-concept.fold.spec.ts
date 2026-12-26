import { foldChapters } from './full-concept.fold';

describe('foldChapters', () => {
  it('берёт из проигравшего только отсутствующие главы', () => {
    const winner = { person: { age: '30' }, goals: {} };
    const loser = {
      person: { age: '99', work: 'x' },
      goals: { comment: 'y' },
      roots: { childhood: 'z' },
    };
    expect(foldChapters(winner, loser)).toEqual({
      person: { age: '30' },
      goals: {},
      roots: { childhood: 'z' },
    });
  });

  it('нечего добавить — null', () => {
    expect(foldChapters({ person: {} }, { person: { age: '1' } })).toBeNull();
    expect(foldChapters({ person: {} }, {})).toBeNull();
  });
});
