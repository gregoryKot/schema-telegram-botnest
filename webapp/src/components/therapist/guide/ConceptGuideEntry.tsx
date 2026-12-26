import { useTr } from '../../../utils/addressForm';
import { getModeById, getSchemaById } from '../../../../../shared/src/schemaTherapy/schemaTherapyData';
import { getProposedModeById } from '../../../../../shared/src/schemaTherapy/content/modeProposed';
import { getProposedSchemaById } from '../../../../../shared/src/schemaTherapy/content/schemaProposed';
import type { BetweenSessionsItem, TechniqueGuide, TechniqueId } from '../../../../../shared/src/schemaTherapy/guide';
import {
  useModeGuide, useSchemaGuide, type ConceptGuideActions, type GuideFrom,
} from '../../../../../shared/src/therapy/conceptGraph/conceptGuide';
import { guideNotes } from '../../../../../shared/src/therapy/conceptGraph/guideHistory';
import { useGuide } from '../../../../../shared/src/therapy/conceptGraph/guideLoader';
import type { GuideJournal } from './guideJournal';
import type { PlanSeed } from './guidePlan';
import type { GuideEntry } from './useGuideStack';
import { ModeGuideSheet } from './ModeGuideSheet';
import { SchemaGuideSheet, type SchemaCopingMarks } from './SchemaGuideSheet';
import { TechniqueSheet } from './TechniqueSheet';

/**
 * Лист режима, схемы или техники (#995) — одна запись стопки useGuideStack; связанный лист ложится поверх (`actions`
 * кладут его в стопку). Состояние держит useConceptGuide. Тексты — отдельный чанк (guideLoader), его тянет useConceptGuide
 * до первого тапа по фигуре. История серым («давали …», «делали …») — guideNotes по заданиям клиента (`actions.tasks`)
 * и отметкам связи раздела (`journal`); за «делали …» — «журнал →» (`actions.onOpenJournal`).
 */
export function ConceptGuideEntry({ entry, actions, journal, onPlan, onPlanTechnique, copingFor, onClose }: {
  entry: GuideEntry; actions: ConceptGuideActions; journal?: GuideJournal;
  /** «Про клиента» у стилей копинга листа схемы; нет — без кнопок. */
  copingFor?: (schemaId: string) => SchemaCopingMarks;
  /** «В план» у рубрик листа раздела; нет — без кнопок. */
  onPlan?: (seed: PlanSeed, from: GuideFrom) => void;
  /** «В план клиента» на листе техники; нет — без кнопки. */
  onPlanTechnique?: (technique: TechniqueGuide) => void;
  onClose: () => void;
}) {
  const tr = useTr();
  const texts = useGuide();
  const { kind, id, from: markFrom, back } = entry;
  const modeView = useModeGuide(kind === 'mode' ? id : '');
  const schemaView = useSchemaGuide(kind === 'schema' ? id : '');
  const technique = texts && kind === 'technique' ? texts.techniqueGuide(tr, id as TechniqueId) : null;
  const assign = actions.onAssign;
  const notesOf = (from: GuideFrom) => guideNotes(from, actions.tasks, journal?.marksOf(from));
  const { onOpenMode, onOpenSchema, onOpenConcern, onOpenNote, onOpenJournal } = actions;
  const noteLinks = texts && onOpenNote && (kind === 'mode' || kind === 'schema' || kind === 'technique') ? texts.noteBacklinks(tr, kind, id) : [];
  const links = { onOpenConcern, onOpenNote, noteLinks, onClose, backRef: back };
  // Колбэки листа раздела: техника и «Дать заданием» знают, чей это раздел.
  const sectionProps = (from: GuideFrom) => ({
    ...links,
    onOpenTechnique: (t: TechniqueId) => actions.onOpenTechnique(t, from),
    onAssign: assign && ((item: BetweenSessionsItem) => assign(item, from)),
    onPlan: onPlan && ((seed: PlanSeed) => onPlan(seed, from)),
    notes: notesOf(from),
    onOpenJournal,
  });
  if (kind === 'mode' && modeView) {
    return (
      <ModeGuideSheet
        {...sectionProps({ kind, id })} modeName={getModeById(id)?.name ?? getProposedModeById(id)?.name ?? ''} view={modeView} onOpenSchema={onOpenSchema}
        label={getProposedModeById(id) ? 'Неофициальный режим' : texts?.extendedModeLabel(id, modeView.guide.sources)}
      />
    );
  }
  if (kind === 'schema' && schemaView) {
    return (
      <SchemaGuideSheet
        {...sectionProps({ kind, id })} schemaName={getSchemaById(id)?.name ?? getProposedSchemaById(id)?.name ?? ''} view={schemaView} onOpenMode={onOpenMode}
        label={getProposedSchemaById(id) ? 'Неофициальная схема' : undefined} coping={copingFor?.(id)}
      />
    );
  }
  if (!technique) return null;
  // Строка журнала за сегодня — та же кнопка «сегодня», что из схемы случая.
  const day = journal && entry.day !== journal.today() ? entry.day : undefined;
  const mark = journal && markFrom && {
    note: notesOf(markFrom).technique(technique.id),
    marked: journal.marked(technique.id, markFrom, day),
    day,
    onToggle: () => journal.toggle(technique.id, markFrom, day),
    onOpenJournal,
  };
  return (
    <TechniqueSheet
      {...links} technique={technique} usages={texts?.techniqueUsageGroups(tr, technique.id)} mark={mark || undefined}
      onPlan={onPlanTechnique && (() => onPlanTechnique(technique))} onOpenMode={onOpenMode} onOpenSchema={onOpenSchema}
    />
  );
}
