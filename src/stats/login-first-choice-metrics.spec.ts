import {
  formatFirstChoice,
  tallyFirstChoice,
} from './login-first-choice-metrics';

describe('первый вход на сайт в /stats', () => {
  it('пустая БД — честная строка без нулей', () => {
    expect(formatFirstChoice(tallyFirstChoice([]))).toContain(
      'новых людей на входе не было',
    );
  });

  it('складывает способы входа, чужую meta не считает', () => {
    const text = formatFirstChoice(
      tallyFirstChoice([
        { meta: { provider: 'vk', answer: 'asked' }, count: 5 },
        { meta: { provider: 'max', answer: 'asked' }, count: 2 },
        { meta: { provider: 'vk', answer: 'new' }, count: 3 },
        { meta: { provider: 'yandex', answer: 'telegram' }, count: 1 },
        { meta: { provider: 'google', answer: 'new' }, count: 90 },
        { meta: null, count: 90 },
      ]),
    );
    expect(text).toContain('впервые ли человек здесь: 7');
    expect(text).toContain('аккаунт создан: 3');
    expect(text).toContain('добавлять вход там: 1');
    expect(text).toContain('Не ответили: 3');
  });
});
