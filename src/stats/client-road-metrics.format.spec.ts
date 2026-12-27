import {
  formatClientRoad,
  type ClientRoadMetrics,
} from './client-road-metrics.format';

const EMPTY: ClientRoadMetrics = {
  people: 0,
  tracker1: 0,
  tracker3: 0,
  case1: 0,
  case2: 0,
  adult: 0,
  reachable: 0,
  remindersOn: 0,
};

describe('formatClientRoad', () => {
  it('пустая база: одна честная строка, без нулей и NaN', () => {
    const text = formatClientRoad(EMPTY);
    expect(text).toContain('Пока никто не заполнял трекер');
    expect(text).not.toMatch(/NaN|undefined|\d/);
  });

  it('каждый шаг — люди и доля от всех начавших', () => {
    const text = formatClientRoad({
      people: 40,
      tracker1: 30,
      tracker3: 12,
      case1: 10,
      case2: 2,
      adult: 4,
      reachable: 20,
      remindersOn: 16,
    });
    expect(text).toContain('Сделали хоть один из этих шагов: 40');
    expect(text).toContain('трекер хоть раз: 30 (75%)');
    expect(text).toContain('в 3 разных дня и больше: 12 (30%)');
    expect(text).toContain('разбор «Что случилось»: 10 (25%)');
    expect(text).toContain('второй разбор: 2 (5%)');
    expect(text).toContain('ответ Здорового Взрослого: 4 (10%)');
    expect(text).toContain('есть куда прислать: 20 (50%)');
    expect(text).toContain('напоминания не выключены: 16 (40%)');
  });

  it('ноль на шаге виден: «второго разбора нет ни у кого» — тоже ответ', () => {
    const text = formatClientRoad({ ...EMPTY, people: 3, tracker1: 3 });
    expect(text).toContain('второй разбор: 0 (0%)');
  });
});
