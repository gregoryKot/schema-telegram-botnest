import { useContext, useRef, type CSSProperties, type MutableRefObject, type ReactNode } from 'react';
import type { BetweenSessionsItem, TechniqueId } from '../../../../../shared/src/schemaTherapy/guide';
import type { GuideNotes } from '../../../../../shared/src/therapy/conceptGraph/guideHistory';
import type { SheetLook } from '../../../../../shared/src/theme/entityLook';
import { SignHero } from '../../paper/SignHero';
import { Disclosure, DS_FOLD } from '../../../../../shared/src/components/Disclosure';
import { ConceptFullscreenSheet, type SheetBack } from '../ConceptFullscreenSheet';
import { GuideSection } from './GuideSection';
import { GuideSelectionBar } from './marks/GuideSelectionBar';
import { GuideSources } from './GuideSources';
import { Cited } from './GuideText';
import { GuideTabs, type GuideTabsProps } from './GuideTabs';
import { splitLede } from './guideLede';
import { GuideNestedContext } from './guideNested';
import type { PlanSeed } from './guidePlan';
import { GuidePoints } from './GuidePoints';
import '../../../styles/therapist-guide.css';

/** Ширина колонки листа подсказок на планшете (на телефоне лист уже, на компьютере — панель справа): строка ~70 знаков,
 *  а не во всю ширину окна. То же число — max-width у .gd-page (therapist-guide.css). */
const GUIDE_COLUMN = 680;

/** Раздел под «Подробнее»: подпись и абзац или своё содержимое (копинг схемы). Пустой не рисуется. */
export interface GuideMorePart { title: string; text?: string; children?: ReactNode; address?: string }

export interface PageProps {
  /** Что за лист — подпись в шапке: «Техника», «Режим», «Схема». */
  label: string;
  title: string;
  /** Суть одной-двумя фразами — подпись героя. */
  lede: string;
  /** Вид листа (guideLook.ts): бумага группы, домена или раздела — квадратик под знаком героя и лист «Что сказать клиенту»;
   *  без знака герой стоит без картинки, без вида (неизвестная схема) — бумага реплики по умолчанию. */
  look?: SheetLook | null;
  onClose: () => void;
  /** Пункты «Подробнее» из текста раздела (`more`). */
  more?: string[];
  /** Разделы «Подробнее» после пунктов. */
  moreParts?: GuideMorePart[];
  sources: string;
  /** Сюда лист кладёт свой goBack: «журнал →» сначала закрывает листы (useConceptGuide). */
  backRef?: MutableRefObject<SheetBack | null>;
  /** Вкладки листа: «Подробнее» и источники ложатся на «Теорию»; нет — разделы одной лентой (`children`). */
  tabs?: GuideTabsProps;
  badge?: ReactNode; // плашка «Для клиента» под героем (GuideClientBadge)
  alert?: ReactNode; // выше остатка сути («В план клиента» у техники)
  children?: ReactNode;
}

/**
 * Каркас листа подсказок (#995) — один на все листы: в шапке подпись и «Закрыть» (из другого листа — «Назад»), крупный герой (заголовок Literata,
 * суть, знак на квадратике бумаги группы или домена — SignHero). Длинный лист — вкладки (`tabs`, GuideTabs): «Подробнее»
 * и источники на «Теории» на виду; короткий — разделы лентой, «Подробнее» и «Источники» свёрнуты внизу. Оболочка —
 * ConceptFullscreenSheet `panel` (useHistorySheet): на компьютере — панель справа, на телефоне — весь экран.
 */
export function GuidePage({ label, title, lede, look, onClose, more = [], moreParts = [], sources, backRef, tabs, alert, badge, children }: PageProps) {
  const nested = useContext(GuideNestedContext);
  const { head, rest } = splitLede(lede);
  const intro = <>{alert}{rest && <p className="gd-text"><Cited text={rest} /></p>}</>;
  const items = more.filter((m) => m.trim());
  const parts = moreParts.filter((p) => p.children || p.text?.trim());
  const extra = parts.map((p) => <GuideSection key={p.title} title={p.title} text={p.text} address={p.address}>{p.children}</GuideSection>);
  const points = items.length > 0 && <GuidePoints items={items} />;
  const pageRef = useRef<HTMLDivElement>(null);
  return (
    <ConceptFullscreenSheet title={title} label={label} column={GUIDE_COLUMN} closeLabel={nested ? 'Назад' : 'Закрыть'} onClose={onClose} backRef={backRef} panel>
      <GuideSelectionBar pageRef={pageRef} />
      <div className="gd-page" ref={pageRef} style={look ? { '--h': look.hue } as CSSProperties : undefined}>
        <div className="gd-hero">
          <h2 className="pp-hero-title">{title}</h2>
          {look?.sign && <span className="pp-paper gd-hero-art"><SignHero sign={look.sign} /></span>}
          {head && <p className="pp-hero-text"><Cited text={head} /></p>}
        </div>
        {badge}
        {!tabs && intro}
        {children}
        {tabs ? (
          <GuideTabs
            {...tabs}
            panels={{ ...tabs.panels, brief: <>{intro}{tabs.panels.brief}</>, theory: <>{tabs.panels.theory}{points && <GuideSection title="Подробнее">{points}</GuideSection>}{extra}<GuideSources text={sources} open /></> }}
          />
        ) : (
          <>
            {(points || extra.length > 0) && (
              <div className="gd-more">
                <Disclosure classes={DS_FOLD} title="Подробнее">{points}{extra}</Disclosure>
              </div>
            )}
            <GuideSources text={sources} />
          </>
        )}
      </div>
    </ConceptFullscreenSheet>
  );
}

/** Колбэки листа раздела (режима или схемы). */
export interface GuideSheetActions {
  onOpenTechnique: (id: TechniqueId) => void;
  /** «Дать заданием»; нет — лист без кнопок заданий (справочник без клиента). */
  onAssign?: (item: BetweenSessionsItem) => void;
  /** «В план» у рубрик листа; нет — лист без этих кнопок. */
  onPlan?: (seed: PlanSeed) => void;
  onClose: () => void;
  /** История серым: «делали …» у техники, «давали …» у задания; нет — без строк. */
  notes?: GuideNotes;
  /** «журнал →» за «делали …» — журнал техник карточки клиента; нет — без ссылки. */
  onOpenJournal?: () => void;
  /** Сюда лист кладёт свой goBack: «журнал →» сначала закрывает листы (useConceptGuide). */
  backRef?: MutableRefObject<SheetBack | null>;
}
