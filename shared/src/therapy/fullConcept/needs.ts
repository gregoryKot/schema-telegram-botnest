// Девять детских потребностей полной концептуализации: с какой из пяти
// потребностей продукта связана каждая и какие схемы из неё обычно растут
// (кандидаты чипами — выбрать можно любую).
import type { NeedId } from '../../needs/types';
import type { FcNeedId } from './ids';

export const FC_NEED_LINKS: Record<
  FcNeedId,
  { needId: NeedId; schemaIds: readonly string[] }
> = {
  attachment: {
    needId: 'attachment',
    schemaIds: [
      'emotional_deprivation',
      'abandonment',
      'social_isolation',
      'defectiveness',
    ],
  },
  expression: {
    needId: 'expression',
    schemaIds: [
      'subjugation',
      'self_sacrifice',
      'emotional_inhibition',
      'approval_seeking',
    ],
  },
  safety: {
    needId: 'attachment',
    schemaIds: ['abandonment', 'mistrust', 'vulnerability'],
  },
  limits: {
    needId: 'limits',
    schemaIds: ['entitlement', 'insufficient_self_control'],
  },
  play: {
    needId: 'play',
    schemaIds: [
      'emotional_inhibition',
      'negativity',
      'unrelenting_standards',
      'punitiveness_self',
    ],
  },
  competence: {
    needId: 'autonomy',
    schemaIds: ['failure', 'dependence'],
  },
  autonomy: {
    needId: 'autonomy',
    schemaIds: ['dependence', 'enmeshment', 'vulnerability', 'subjugation'],
  },
  worth: {
    needId: 'attachment',
    schemaIds: ['defectiveness', 'failure', 'approval_seeking'],
  },
  model: {
    needId: 'limits',
    schemaIds: [
      'emotional_deprivation',
      'insufficient_self_control',
      'dependence',
    ],
  },
};
