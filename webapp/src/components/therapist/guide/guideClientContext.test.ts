import { describe, expect, it } from 'vitest';
import { hasConcern, hasEntry, hasMode, hasSchema, type GuideClientContextValue } from './guideClientContext';

const ctx: GuideClientContextValue = { client: { id: 1 as never, name: 'Анна' }, modeIds: ['vulnerable_child'], schemaIds: ['abandonment'], concernIds: ['bpd'] };

describe('guideClientContext', () => {
  it('режим и схема клиента находятся, чужие нет', () => {
    expect(hasMode(ctx, 'vulnerable_child')).toBe(true);
    expect(hasMode(ctx, 'punitive_parent')).toBe(false);
    expect(hasSchema(ctx, 'abandonment')).toBe(true);
    expect(hasSchema(ctx, 'failure')).toBe(false);
    expect(hasConcern(ctx, 'bpd')).toBe(true);
    expect(hasConcern(ctx, 'anxiety')).toBe(false);
  });

  it('без контекста ничего не помечено', () => {
    expect(hasMode(null, 'vulnerable_child')).toBe(false);
    expect(hasSchema(null, 'abandonment')).toBe(false);
    expect(hasConcern(null, 'bpd')).toBe(false);
  });

  it('hasEntry смотрит по виду; техника и прочее — нет', () => {
    expect(hasEntry(ctx, 'mode', 'vulnerable_child')).toBe(true);
    expect(hasEntry(ctx, 'schema', 'abandonment')).toBe(true);
    expect(hasEntry(ctx, 'concern', 'bpd')).toBe(true);
    expect(hasEntry(ctx, 'concern', 'abandonment')).toBe(false);
    expect(hasEntry(ctx, 'mode', 'abandonment')).toBe(false);
    expect(hasEntry(ctx, 'technique', 'vulnerable_child')).toBe(false);
  });
});
