import { useState } from 'react';
import { ADMIN_ANALYTICS_DAYS, type AdminAnalyticsDays } from '../../../../../shared/src/analytics/adminAnalytics';
import { OverviewTab } from './OverviewTab';
import { TherapistsTab } from './TherapistsTab';
import { PeopleTab } from './PeopleTab';
import { ReportTab } from './ReportTab';
import { SearchEnginesTab } from './SearchEnginesTab';
import { LineTabs } from '../../../components/LineTabs';
import { SubTabs } from './ui';

type Sub = 'main' | 'therapists' | 'people' | 'search' | 'report';
const SUBS: { id: Sub; label: string }[] = [
  { id: 'main', label: 'Главное' }, { id: 'therapists', label: 'Терапевты' }, { id: 'people', label: 'Люди' }, { id: 'search', label: 'Поиск и роботы' }, { id: 'report', label: 'Все цифры' },
];
const WINDOWS = ADMIN_ANALYTICS_DAYS.map((d) => ({ id: d, label: `${d} дней` }));

/** Вкладка «Аналитика» админки: окно периода + пять под-вкладок. */
export function AnalyticsSection({ adminKey }: { adminKey: string }) {
  const [sub, setSub] = useState<Sub>('main');
  const [days, setDays] = useState<AdminAnalyticsDays>(30);
  return (
    <div>
      <div className="u-col10 u-mb18">
        <LineTabs look="scroll" label="Раздел аналитики" tabs={SUBS} value={sub} onPick={setSub} />
        {sub !== 'report' && sub !== 'search' && <SubTabs label="Период" items={WINDOWS} value={days} onChange={setDays} />}
      </div>
      {sub === 'main' && <OverviewTab adminKey={adminKey} days={days} />}
      {sub === 'therapists' && <TherapistsTab adminKey={adminKey} days={days} />}
      {sub === 'people' && <PeopleTab adminKey={adminKey} days={days} />}
      {sub === 'search' && <SearchEnginesTab adminKey={adminKey} />}
      {sub === 'report' && <ReportTab adminKey={adminKey} />}
    </div>
  );
}
