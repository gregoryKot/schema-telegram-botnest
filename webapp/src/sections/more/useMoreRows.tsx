import type { ReactNode } from 'react';
import type { Section } from '../../components/appShell/navigation';
import { useTherapyTarget } from '../../components/therapy/useTherapyTarget';
import { useTherapyBridgeTexts } from '../../components/therapy/useTherapyBridgeTexts';
import { SignArt } from '../../components/art/SignArt';
import { ENTITY_LOOK, type SignKey } from '../../../../shared/src/theme/entityLook';
import { useNewTasksCount } from '../tasks/newTasks';
import { showTasksRow, tasksRowSub } from './moreGroups';

export interface Row {
  id: string; art?: ReactNode; title: string; sub: string; onClick: () => void; href?: string; phoneOnly?: boolean;
  /** Счётчик новых справа от заголовка (новые задания терапевта); 0 — нет. */
  badge?: number;
}

export interface MoreRowsDeps {
  onNavigate: (s: Section) => void;
  onOpenAdvanced: () => void;
  onOpenWhy: () => void;
  onOpenJourney: () => void;
  onOpenTasks: () => void;
  userRole?: 'CLIENT' | 'THERAPIST';
  onOpenTherapistCabinet?: () => void;
  /** Связь с терапевтом не загрузилась: строки «поговорить» нет, вместо неё плашка в MoreSection; «Задания» остаются. */
  linkUnknown?: boolean;
}

const sign = (key: SignKey) => <SignArt sign={key} size="row" />;
const TALK = sign(ENTITY_LOOK.therapist.sign);

/** Строки «Ещё»: подписи — docs/design/CLIENT_SIMPLE_2026-10.md, порядок и группы — moreGroups.ts; картинка слева — по таблице мотивов.
 *  Один знак — одна строка, у каждой строки знак есть (колонка заголовков ровная; сверка — useMoreRows.test.tsx):
 *  «Зачем это всё» — знак продукта, как на самом листе; кабинет терапевта — `Talk` (строки «Поговорить» у терапевта нет). */
export function useMoreRows(d: MoreRowsDeps): { rows: Row[]; sheet: ReactNode; connected: boolean } {
  const bridge = useTherapyBridgeTexts();
  const target = useTherapyTarget('more');
  const newTasks = useNewTasksCount();
  // Терапевту строка «поговорить» не нужна. Подключён терапевт с каналом — сразу ссылка на него;
  // без канала — лист «Терапевт рядом» (подпись про своего терапевта, не про автора, U4); нет терапевта — «Поговорить с кем-то».
  const talkRow: Row[] = d.userRole === 'THERAPIST' || target.hidden || d.linkUnknown
    ? []
    : target.write
      ? [{ id: 'talk', art: TALK, title: bridge.moreWriteTitle, sub: bridge.moreWriteSub, href: target.write.url, onClick: target.write.onClick }]
      : target.connected
        ? [{ id: 'talk', art: TALK, title: bridge.moreTherapistTitle, sub: bridge.moreTherapistSub, onClick: target.open }]
        : [{ id: 'talk', art: TALK, title: bridge.moreTalkTitle, sub: bridge.moreTalkSub, onClick: target.open }];
  const tasksRow: Row[] = showTasksRow(target.connected || !!d.linkUnknown, newTasks)
    ? [{ id: 'tasks', art: sign('check'), title: 'Задания', sub: tasksRowSub(target.connected), onClick: d.onOpenTasks, badge: newTasks }]
    : [];
  const rows: Row[] = [
    { id: 'schemas', art: sign('layers'), title: 'Мои паттерны', sub: 'Схемы, режимы, потребности и тест на схемы', onClick: () => d.onNavigate('schemas'), phoneOnly: true },
    { id: 'journey', art: sign('sheets'), title: 'Мой путь', sub: 'Всё, что уже собрано: записи, разборы, тесты', onClick: d.onOpenJourney },
    { id: 'practice', art: sign('breath'), title: 'Практики', sub: 'Дыхание, упражнения, свои цели', onClick: () => d.onNavigate('practice'), phoneOnly: true },
    ...tasksRow,
    ...talkRow,
    ...(d.userRole === 'THERAPIST' && d.onOpenTherapistCabinet
      ? [{ id: 'cabinet', art: TALK, title: 'Кабинет терапевта', sub: 'Клиенты и сессии', onClick: d.onOpenTherapistCabinet }]
      : []),
    // Служебное — одной строкой внизу (compact): подписи не показываются.
    { id: 'profile', title: 'Профиль', sub: 'Портрет, терапевт, ближайшая встреча', onClick: () => d.onNavigate('profile'), phoneOnly: true },
    { id: 'settings', title: 'Настройки', sub: 'Напоминания, обращение, данные', onClick: d.onOpenAdvanced, phoneOnly: true }, // на компьютере «Настройки» — в подвале левого меню
    { id: 'why', title: 'Зачем это всё', sub: 'Откуда это и что даёт каждое действие', onClick: d.onOpenWhy },
  ];
  return { rows, sheet: target.sheet, connected: target.connected };
}
