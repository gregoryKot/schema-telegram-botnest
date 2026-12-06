import type { MutableRefObject } from 'react';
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
import type { SheetBack } from '../ConceptFullscreenSheet';
import type { GuideJournal } from './guideJournal';
import type { PlanSeed } from './guidePlan';
import { ModeGuideSheet } from './ModeGuideSheet';
import { SchemaGuideSheet, type SchemaCopingMarks } from './SchemaGuideSheet';
import { TechniqueSheet } from './TechniqueSheet';

/**
 * Какие листы подсказок открыты: раздел (лист режима или схемы) и поверх него —
 * техника вместе с разделом, из которого её открыли (туда ложится «Делали сегодня»;
 * без раздела — из списка техник «Справочника» — отметки нет). `day` — техника
 * открыта строкой журнала техник: кнопка отметки — про день этой строки.
 */
export interface GuideOpen {
  sheet: GuideFrom | null;
  technique: { id: TechniqueId; from?: GuideFrom; day?: string } | null;
}

/** Куда листы кладут свой goBack: «журнал →» закрывает их до перехода (useConceptGuide). */
export interface GuideBackRefs {
  section: MutableRefObject<SheetBack | null>;
  technique: MutableRefObject<SheetBack | null>;
}

/**
 * Листы подсказок терапевту (#995): лист режима или схемы и лист техники.
 * Техника рисуется позже раздела — на том же слое она лежит поверх него;
 * открытая с плашки, без раздела, — одна. Состояние и события —
 * useConceptGuide. Тексты — отдельный чанк (guideLoader): этот компонент
 * стоит рядом со схемой случая с её открытия, и загрузка начинается раньше
 * первого тапа по фигуре. История серым («давали …», «делали …») — guideNotes
 * по заданиям клиента (`actions.tasks`) и отметкам связи раздела (`journal`);
 * за «делали …» — «журнал →» (`actions.onOpenJournal`).
 */
export function ConceptGuideSheets({ open, actions, journal, backRefs, onPlan, onPlanTechnique, copingFor, onCloseSheet, onCloseTechnique }: {
  open: GuideOpen; actions: ConceptGuideActions; journal?: GuideJournal; backRefs?: GuideBackRefs;
  /** «Про клиента» у стилей копинга листа схемы; нет — без кнопок. */
  copingFor?: (schemaId: string) => SchemaCopingMarks;
  /** «В план» у рубрик листа раздела; нет — без кнопок. */
  onPlan?: (seed: PlanSeed, from: GuideFrom) => void;
  /** «В план клиента» на листе техники; нет — без кнопки. */
  onPlanTechnique?: (technique: TechniqueGuide) => void;
  onCloseSheet: () => void; onCloseTechnique: () => void;
}) {
  const tr = useTr();
  const texts = useGuide();
  const { sheet, technique: openTechnique } = open;
  const modeView = useModeGuide(sheet?.kind === 'mode' ? sheet.id : '');
  const schemaView = useSchemaGuide(sheet?.kind === 'schema' ? sheet.id : '');
  const technique = texts && openTechnique ? texts.techniqueGuide(tr, openTechnique.id) : null;
  const assign = actions.onAssign;
  const notesOf = (from: GuideFrom) => guideNotes(from, actions.tasks, journal?.marksOf(from));
  // Колбэки листа раздела: техника и «Дать заданием» знают, чей это раздел.
  const sheetProps = (from: GuideFrom) => ({
    onOpenTechnique: (id: TechniqueId) => actions.onOpenTechnique(id, from),
    onAssign: assign && ((item: BetweenSessionsItem) => assign(item, from)),
    onPlan: onPlan && ((seed: PlanSeed) => onPlan(seed, from)),
    onClose: onCloseSheet,
    notes: notesOf(from),
    onOpenJournal: actions.onOpenJournal,
    backRef: backRefs?.section,
  });
  const usages = texts && openTechnique ? texts.techniqueUsageGroups(tr, openTechnique.id) : [];
  // Схема из листа режима (режим из листа схемы, оба из техники) встаёт на место: goBack нижнего листа снимает и верхний.
  const swapTo = (go: (id: string) => void) => (id: string) => {
    const back = backRefs?.section.current ?? backRefs?.technique.current;
    if (back) back(() => go(id)); else go(id);
  };
  const [openSchema, openMode] = [swapTo(actions.onOpenSchema), swapTo(actions.onOpenMode)];
  const openConcern = actions.onOpenConcern && swapTo(actions.onOpenConcern);
  // Заметка «Для терапевта» встаёт поверх листа (`over` в useConceptGuide): назад — к нему.
  const onOpenNote = actions.onOpenNote;
  const noteLinks = (kind: 'mode' | 'schema' | 'technique', id: string) => (texts && onOpenNote ? texts.noteBacklinks(tr, kind, id) : []);
  const markFrom = openTechnique?.from;
  // Строка журнала за сегодня — та же кнопка «сегодня», что из схемы случая.
  const day = journal && openTechnique?.day !== journal.today() ? openTechnique?.day : undefined;
  const mark = journal && openTechnique && markFrom && {
    note: notesOf(markFrom).technique(openTechnique.id),
    marked: journal.marked(openTechnique.id, markFrom, day),
    day,
    onToggle: () => journal.toggle(openTechnique.id, markFrom, day),
    onOpenJournal: actions.onOpenJournal,
  };
  return (
    <>
      {sheet?.kind === 'mode' && modeView && (
        <ModeGuideSheet
          modeName={getModeById(sheet.id)?.name ?? getProposedModeById(sheet.id)?.name ?? ''}
          label={getProposedModeById(sheet.id) ? 'Неофициальный режим' : texts?.extendedModeLabel(sheet.id, modeView.guide.sources)} view={modeView} onOpenSchema={openSchema} onOpenConcern={openConcern} noteLinks={noteLinks('mode', sheet.id)} onOpenNote={onOpenNote} {...sheetProps(sheet)} />
      )}
      {sheet?.kind === 'schema' && schemaView && (
        <SchemaGuideSheet schemaName={getSchemaById(sheet.id)?.name ?? getProposedSchemaById(sheet.id)?.name ?? ''}
          label={getProposedSchemaById(sheet.id) ? 'Неофициальная схема' : undefined} view={schemaView} coping={copingFor?.(sheet.id)} onOpenMode={openMode} onOpenConcern={openConcern} noteLinks={noteLinks('schema', sheet.id)} onOpenNote={onOpenNote} {...sheetProps(sheet)} />
      )}
      {technique && (
        <TechniqueSheet technique={technique} usages={usages} mark={mark || undefined} onPlan={onPlanTechnique && (() => onPlanTechnique(technique))} onOpenMode={openMode} onOpenSchema={openSchema} onOpenConcern={openConcern} noteLinks={noteLinks('technique', technique.id)} onOpenNote={onOpenNote} onClose={onCloseTechnique} backRef={backRefs?.technique} />
      )}
    </>
  );
}
