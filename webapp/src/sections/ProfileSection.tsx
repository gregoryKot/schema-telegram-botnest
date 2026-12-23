import { useCallback, useMemo, useState } from 'react';
import { api, reportClientError } from '../api';
import { TherapyLine } from '../components/therapy/TherapyLine';
import { useTherapyBridgeTexts } from '../components/therapy/useTherapyBridgeTexts';
import { JourneySheet } from '../components/JourneySheet';
import { PaperAlert } from '../components/paper/PaperAlert';
import { OUTCOME_LOOK } from '../../../shared/src/theme/entityLook';
import { useTr } from '../utils/addressForm';
import { useAsyncData } from '../hooks/useAsyncData';
import { loadProfileData, NOTHING, type ProfileData } from './profile/loadProfileData';
import { AchievementDetail } from '../components/AchievementDetail';
import '../styles/client-profile.css'; import '../styles/client-profile-mobile.css';
import { DeleteAccountDialog } from '../components/DeleteAccountDialog';
import { ProfileHeader } from './profile/ProfileHeader';
import { ProfileShelf } from './profile/ProfileShelf';
import { RhythmBlock } from './profile/RhythmBlock';
import { ProfileStart } from './profile/ProfileStart';
import { ProfileSkeleton } from './profile/ProfileSkeleton';
import { AchievementsCard } from './profile/AchievementsCard';
import { AchievementsDialog } from './profile/AchievementsDialog';
import { PatternsCard } from './profile/PatternsCard';
import { TherapistCard } from './profile/TherapistCard';
import { ProfileLinks } from './profile/ProfileLinks';
import { ScreenBlock } from '../components/customize/ScreenBlock';
import { ScreenCustomizeHost } from '../components/customize/ScreenCustomizeHost';
import { useScreenBlocks } from '../components/customize/useScreenBlocks';
import { BestDayDialog } from './profile/BestDayDialog';
import { ACHIEVEMENT_META } from './profile/profileMeta';
import { freshShelf, freshStartForced, isFreshProfile } from './profile/profileLayout';
import { achievementCardLook } from '../../../shared/src/share/kit/cardLook';
import { useAboutMe } from '../../../shared/src/portrait/useAboutMe';
import { hasPortraitData } from '../../../shared/src/portrait/portraitData';

export const DEFAULT_SECTION_KEY = 'default_section';
/** Сбой загрузки — на нашей стороне: `Breath` на персике 45 (исходы служебных страниц, OUTCOME_LOOK). */
const OUR_SIDE = OUTCOME_LOOK.our_side;

interface Props {
  onOpenSettings?: () => void; onOpenTracker?: () => void; onTakeTest?: () => void;
  refreshKey?: number; displayName?: string | null;
}

export function ProfileSection({ onOpenSettings, onOpenTracker, refreshKey, displayName, onTakeTest }: Props) {
  const tr = useTr();
  const bridge = useTherapyBridgeTexts();
  const blocks = useScreenBlocks('profile');
  // Дневники схем и режимов и историю теста читает только useAboutMe — счётчики, портрет и его лист берут их оттуда.
  const aboutMe = useAboutMe(api, { refreshKey, reportError: (message, error) => reportClientError({ message, section: 'profile-about', error }) });

  const [journeyOpen, setJourneyOpen] = useState(false);
  const [showAchievements, setShowAchievements] = useState(false);
  const [selectedAchievement, setSelectedAchievement] = useState<string | null>(null);
  const [showBestDayInfo, setShowBestDayInfo] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const fetchProfile = useCallback(() => loadProfileData(),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- refreshKey: перечитать после изменения
    [refreshKey]);
  // resetKey: после изменения — снова «загрузка», а не прежние цифры.
  const { data, failed: loadFailed } = useAsyncData<ProfileData | null>(fetchProfile, null, refreshKey);
  const { streak, achievements, insights, levels, relation, diaryCount } = data ?? NOTHING;

  // Силуэт держится, пока не готово всё: пустой профиль от полного отличается только по всем данным сразу.
  const shown = (data !== null || loadFailed) && aboutMe.diaries !== 'loading' && aboutMe.portraitReady && aboutMe.warmWordsReady;
  const failed = loadFailed || !!data?.failed || aboutMe.diaries === 'failed' || aboutMe.ysqHistoryFailed;
  const ysqCount = aboutMe.ysqCount;
  const activeDates = useMemo(() => new Set(levels.keys()), [levels]);
  const currentStreak = streak?.currentStreak ?? 0;
  const totalDays     = streak?.totalDays ?? 0;
  const fresh = !failed && isFreshProfile({
    totalDays, diaryCount, ysqCount, warmWords: aboutMe.warmWordsItems.length, earnedAchievements: achievements?.filter(a => a.earned).length ?? 0,
    patterns: (hasPortraitData(aboutMe.portrait) ? 1 : 0) + aboutMe.portrait.totalModes,
  });
  const hasInsights   = insights && insights.weeklyStats.some(s => s.avg !== null);
  const hasAchievementsCard = !!achievements && !blocks.isHidden('achievements');
  const showInsights = !!hasInsights && !blocks.isHidden('insights');

  return (
    <div className="ds-page cpf-page">
      <ProfileHeader displayName={displayName} totalDays={totalDays} onCustomize={blocks.openByGear} />

      {!shown && <ProfileSkeleton />}

      {shown && failed && (
        <PaperAlert className="cpf-error" sign={OUR_SIDE.sign} hue={OUR_SIDE.hue}
          title={tr('Не удалось загрузить часть данных. Обнови страницу.', 'Не удалось загрузить часть данных. Обновите страницу.')} />
      )}

      {shown && fresh && (
        <>
          {freshStartForced(blocks)
            ? <div className="cpf-blk"><ProfileStart onTakeTest={onTakeTest} /></div>
            : <ScreenBlock id="portrait" blocks={blocks} className="cpf-blk"><ProfileStart onTakeTest={onTakeTest} /></ScreenBlock>}
          <ProfileShelf aboutMe={aboutMe} blocks={blocks} onOpenJourney={() => setJourneyOpen(true)} allow={freshShelf} />
        </>
      )}

      {shown && !fresh && (
        <>
          <ProfileShelf aboutMe={aboutMe} blocks={blocks} onOpenJourney={() => setJourneyOpen(true)} onTakeTest={onTakeTest} />
          <RhythmBlock blocks={blocks} streak={streak} levels={levels} activeDates={activeDates} diaryCount={diaryCount} ysqCount={ysqCount} onOpenTracker={onOpenTracker} />
          {(hasAchievementsCard || showInsights) && (
            <div className="cpf-duo">
              {hasAchievementsCard && achievements && (
                <ScreenBlock id="achievements" blocks={blocks} className="cpf-blk">
                  <AchievementsCard achievements={achievements} onOpen={() => setShowAchievements(true)} />
                </ScreenBlock>
              )}
              {showInsights && insights && (
                <ScreenBlock id="insights" blocks={blocks} className="cpf-blk">
                  <PatternsCard insights={insights} onBestDayInfo={() => setShowBestDayInfo(true)} />
                </ScreenBlock>
              )}
            </div>
          )}
        </>
      )}

      {shown && <TherapistCard relation={relation} />}

      <TherapyLine place="profile" text={bridge.lineHome} />

      {shown && <ProfileLinks onOpenSettings={onOpenSettings} onDeleteAccount={() => setShowDeleteConfirm(true)} />}

      {/* Список прячем, пока открыта деталь; выбор значка закрыл его через историю (goBack(then)) — после детали он снова открыт */}
      {showAchievements && achievements && !selectedAchievement && (
        <AchievementsDialog achievements={achievements} currentStreak={currentStreak} totalDays={totalDays}
          onSelect={(id) => { setShowAchievements(true); setSelectedAchievement(id); }} onClose={() => { setShowAchievements(false); setSelectedAchievement(null); }} />
      )}

      {selectedAchievement && ACHIEVEMENT_META[selectedAchievement] && (
        <AchievementDetail id={selectedAchievement} meta={ACHIEVEMENT_META[selectedAchievement]} look={achievementCardLook(selectedAchievement)} onClose={() => setSelectedAchievement(null)} />
      )}

      {showBestDayInfo && <BestDayDialog onClose={() => setShowBestDayInfo(false)} />}
      {journeyOpen && <JourneySheet onClose={() => setJourneyOpen(false)} onOpenTracker={onOpenTracker} />}
      {showDeleteConfirm && <DeleteAccountDialog onClose={() => setShowDeleteConfirm(false)} />}
      <ScreenCustomizeHost blocks={blocks} />
    </div>
  );
}
