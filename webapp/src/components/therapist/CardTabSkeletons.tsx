// Силуэты вкладок карточки клиента, кроме «Обзора» и «Концептуализации»: каждый повторяет готовый экран.
import type { ReactNode } from 'react';
import { Skeleton } from '../Skeleton';

const Title = ({ w, meta }: { w: number; meta?: number }) => (
  <div className="sks-ct"><Skeleton width={w} height={24} />{meta && <Skeleton width={meta} height={14} />}</div>
);

/** Строки списка: задания — с плиткой знака, записи и сессии — с датой. */
function Rows({ n, lead }: { n: number; lead: 'chip' | 'date' | 'none' }) {
  return (
    <div className="sks-crows">
      {Array.from({ length: n }, (_, i) => (
        <div key={i} className="sks-crow">
          {lead === 'chip' && <Skeleton width={44} height={44} radius="var(--r-16)" />}
          {lead === 'date' && <Skeleton width={48} height={16} />}
          <div className="sks-col"><Skeleton width={`${72 - (i % 3) * 14}%`} height={16} />{lead !== 'none' && <Skeleton width="34%" height={12} />}</div>
        </div>
      ))}
    </div>
  );
}

const Block = ({ children }: { children: ReactNode }) => <div className="sks-sec">{children}</div>;

const TABS: Record<string, () => ReactNode> = {
  sessions: () => <>
    <Block>
      <Title w={170} meta={130} />
      <Skeleton className="sks-area" height="auto" radius="var(--r-16)" />
      <Skeleton height={50} radius="var(--r-20)" />
      <div className="sks-acts"><Skeleton width={110} height={14} /><Skeleton className="sks-save" width={180} height={52} radius="var(--r-pill)" /></div>
    </Block>
    <Block><Title w={190} /><Rows n={3} lead="date" /></Block>
  </>,
  tasks: () => (
    <div className="sks-lead">
      <Block><Title w={150} /><Rows n={4} lead="chip" /></Block>
      <Block>
        <Title w={160} />
        <div className="sks-tpls">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="sks-tpl" height="auto" radius="var(--r-20)" />)}</div>
      </Block>
    </div>
  ),
  ysq: () => <>
    <div className="sks-status"><Skeleton width="min(100%, 260px)" height={14} /></div>
    <Block>
      <Title w={110} />
      <div className="sks-cards">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="sks-ycard" height="auto" radius="var(--r-24)" />)}</div>
    </Block>
  </>,
  client_notes: () => <>
    <div className="sks-filters">{[48, 64, 76, 112].map((w) => <Skeleton key={w} width={w} height={14} />)}</div>
    <Block><Title w={200} /><Rows n={3} lead="date" /></Block>
  </>,
  plan: () => <>
    <Skeleton height={8} radius="var(--r-8)" />
    <Skeleton className="sks-area" height="auto" radius="var(--r-24)" />
    <div className="sks-lead">{[0, 1].map((i) => <Block key={i}><Title w={180} /><Rows n={3} lead="none" /></Block>)}</div>
  </>,
  mode_map: () => <>
    <div className="sks-maps">{[220, 170, 140].map((w) => <Skeleton key={w} width={w} height={44} radius="var(--r-16)" />)}</div>
    <div className="sks-canvas">
      <div className="sks-pal">{[90, 70, 80, 60, 75].map((w, i) => <Skeleton key={i} width={`${w}%`} height={16} />)}</div>
      <Skeleton className="sks-board" height="auto" radius="var(--r-16)" />
    </div>
  </>,
};

export function CardTabSilhouette({ tab }: { tab: string }) {
  const body = TABS[tab];
  return <div className={`sks-ov sks-ov--tab sks-ov--${tab} tk-col`}>{body?.()}</div>;
}
