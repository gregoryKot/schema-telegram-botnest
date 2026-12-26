// Вынесено из export-policy.client.ts (правило №10): рабочие записи терапевта с
// clientId, которые клиенту в файл не уходят.
import type { ClientExportDecision } from './export-policy.client';

export const THERAPIST_WORK_MATERIAL =
  'рабочие материалы специалиста о клиенте — решение об их выдаче ' +
  'принимает владелец проекта по отдельному запросу';

const withheld = (what: string): ClientExportDecision => ({
  status: 'withhold',
  reason: `${what} — ${THERAPIST_WORK_MATERIAL}`,
});

export const THERAPIST_WORK_WITHHELD: Record<string, ClientExportDecision> = {
  TherapistNote: withheld('заметки психолога о сессиях'),
  TherapyPlanItem: withheld('план работы с клиентом'),
  TherapyPath: withheld('раскладка плана работы по фазам'),
  GuideMark: withheld('отметки терапевта «Про клиента» из справочника'),
  FullConcept: {
    status: 'withhold',
    reason:
      'полная концептуализация с реакциями терапевта на клиента — ' +
      'клиенту не показывается никогда',
  },
};
