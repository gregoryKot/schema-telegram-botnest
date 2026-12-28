import { describe, expect, it } from 'vitest';
import { distinctMoments } from './moments';

const at = (createdAt: string, situation: string, modeId = 'a') => ({
  createdAt,
  situation,
  modeId,
});

describe('distinctMoments', () => {
  it('считает и разбор, и подробную, и быструю запись — по одному на ситуацию', () => {
    expect(
      distinctMoments([
        at('2026-03-01T10:00:00Z', 'Ссора с мамой'),
        at('2026-03-01T12:00:00Z', 'Письмо без ответа'),
        at('2026-03-02T09:00:00Z', 'Созвон'),
      ]),
    ).toHaveLength(3);
  });

  it('одна ситуация в один день — один момент, даже в другом режиме', () => {
    const entries = [
      at('2026-03-01T10:05:00Z', ' ссора  с мамой ', 'b'),
      at('2026-03-01T10:00:00Z', 'Ссора с мамой', 'a'),
    ];
    expect(distinctMoments(entries)).toEqual([entries[0]]);
    expect(distinctMoments(entries, (e) => e.modeId)).toHaveLength(2);
  });

  it('та же фраза в другой день и записи без текста не склеиваются', () => {
    expect(
      distinctMoments([
        at('2026-03-01T10:00:00Z', 'Опоздание'),
        at('2026-03-04T10:00:00Z', 'Опоздание'),
        at('2026-03-04T10:00:00Z', ''),
        at('2026-03-04T10:00:00Z', ''),
      ]),
    ).toHaveLength(4);
  });
});
