import { describe, expect, it } from 'vitest';
import { OWN_TEMPLATE_NAME_MAX } from './ownTemplate';
import { defaultOwnTemplateName } from './ownTemplateName';

describe('defaultOwnTemplateName', () => {
  it('имя встроенного шаблона, иначе «Мой шаблон»', () => {
    expect(defaultOwnTemplateName('Краткий курс')).toBe('Краткий курс');
    expect(defaultOwnTemplateName(null)).toBe('Мой шаблон');
    expect(defaultOwnTemplateName('  ')).toBe('Мой шаблон');
  });
  it('не длиннее потолка названия', () => {
    expect(defaultOwnTemplateName('я'.repeat(500))).toHaveLength(
      OWN_TEMPLATE_NAME_MAX,
    );
  });
});
