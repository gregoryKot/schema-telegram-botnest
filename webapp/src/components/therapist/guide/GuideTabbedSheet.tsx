import type { ReactNode } from 'react';
import type { GuideHintView } from '../../../../../shared/src/therapy/conceptGraph/conceptGuide';
import { GuideBetweenSessions } from './GuideBetweenSessions';
import { GuideSection } from './GuideSection';
import { GuidePage, type GuideSheetActions, type PageProps } from './GuideSheet';
import { GuideVoice } from './GuidePoints';
export type { GuideSheetActions };
import { GuideMoreTechniques, GuideTechniques } from './GuideTechniques';

type Props = GuideSheetActions & Omit<PageProps, 'more' | 'sources' | 'onClose' | 'tabs'> & {
  /** Чей лист: вкладки и точки отметок «Про клиента» на них. */
  article: { kind: 'mode' | 'schema'; id: string };
  voice?: string[];
  lead?: ReactNode; related?: ReactNode; // «Кратко»: цель или потребность, связанные листы
  /** Адрес раздела статьи по пути (articleAddress): «Про клиента» у общих разделов листа. */
  at: (path: string) => string;
  view: GuideHintView & { guide: { stuck?: string; sources: string; more?: string[] } };
};

/**
 * Лист раздела справочника (#995) — режима или схемы, вкладками: «Кратко» (остаток сути, `lead`, связанные листы),
 * «На сессии» (что сказать клиенту, техники, «Ещё техники», свои разделы листа — `children`), «Задания» с «Дать заданием»,
 * «Теория» (`moreParts`, «Где застревают», «Подробнее», источники). История серым — `notes`.
 */
export function GuideSheet({ article, view, voice, lead, related, at, moreParts = [], onOpenTechnique, onAssign, onPlan, onClose, notes, onOpenJournal, children, ...page }: Props) {
  const { guide, techniques, moreTechniques = [] } = view;
  const panels = {
    brief: <>{lead}{related}</>,
    session: (
      <>
        <GuideVoice lines={voice} address={at('voice')} />
        <GuideTechniques techniques={techniques} address={at('techniques')} onOpen={onOpenTechnique} onPlan={onPlan} notes={notes} onOpenJournal={onOpenJournal} />
        <GuideMoreTechniques techniques={moreTechniques} address={at('moreTechniques')} onOpen={onOpenTechnique} notes={notes} onOpenJournal={onOpenJournal} />
        {children}
      </>
    ),
    between: <GuideBetweenSessions items={guide.betweenSessions} address={at('betweenSessions')} onAssign={onAssign} onPlan={onPlan} notes={notes} />,
    theory: <GuideSection title="Где застревают" text={guide.stuck} address={at('stuck')} />,
  };
  return (
    <GuidePage
      {...page} onClose={onClose} sources={guide.sources} more={guide.more} moreParts={moreParts}
      tabs={{ kind: article.kind, articleId: article.id, panels }}
    />
  );
}
