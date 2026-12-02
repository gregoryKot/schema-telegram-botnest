import type {
  BetweenSessionsItem,
  SchemaDomainGuide,
  TechniqueId,
} from '../types';
import { kloskoSources } from '../kloskoFrameMore';
import { dependenceKlosko } from './kloskoDependence';
import { entitlementKlosko } from './kloskoEntitlement';
import { socialIsolationKlosko } from './kloskoSocialIsolation';
import { failureKlosko } from './kloskoFailure';
import { selfSacrificeKlosko, subjugationKlosko } from './kloskoSubjugation';
import { vulnerabilityKlosko } from './kloskoVulnerability';
import { defectivenessKlosko } from './kloskoDefectiveness';
import { standardsKlosko } from './kloskoStandards';

/** Добавка к записи схемы по Янгу и Клоско: тексты дописываются, списки удлиняются, пометка `sources` считается по меткам. */
export interface KloskoPatch {
  essence?: string;
  inSession?: string;
  interventions?: string[];
  more?: string[];
  moreTechniques?: TechniqueId[];
  betweenSessions?: BetweenSessionsItem[];
  /** Дописывается к «избеганию» и «гиперкомпенсации» на листе копинга. */
  avoidance?: string;
  overcompensation?: string;
}

const MAX_INTERVENTIONS = 6;
const MAX_BETWEEN = 4;

const PATCHES: Record<string, KloskoPatch> = {
  social_isolation: socialIsolationKlosko,
  dependence: dependenceKlosko,
  failure: failureKlosko,
  subjugation: subjugationKlosko,
  self_sacrifice: selfSacrificeKlosko,
  vulnerability: vulnerabilityKlosko,
  defectiveness: defectivenessKlosko,
  entitlement: entitlementKlosko,
  unrelenting_standards: standardsKlosko,
};

const texts = (p: KloskoPatch): string[] => [
  p.essence ?? '',
  p.inSession ?? '',
  ...(p.interventions ?? []),
  ...(p.more ?? []),
];

export const withKloskoPatch = (
  domain: SchemaDomainGuide,
): SchemaDomainGuide => ({
  ...domain,
  schemas: domain.schemas.map((s) => {
    const p = PATCHES[s.schemaId];
    if (!p) return s;
    const join = (a: string, b?: string) => (b ? `${a} ${b}` : a);
    // На плашке схемы не больше шести приёмов: лишнее уходит в «Подробнее».
    const room = Math.max(0, MAX_INTERVENTIONS - s.interventions.length);
    const extra = p.interventions ?? [];
    const tasks = p.betweenSessions ?? [];
    const taskRoom = Math.max(0, MAX_BETWEEN - s.betweenSessions.length);
    const overflow = tasks
      .slice(taskRoom)
      .map((t) => (t.kind === 'custom' ? `${t.title}. ${t.text}` : t.title));
    return {
      ...s,
      essence: join(s.essence, p.essence),
      inSession: join(s.inSession, p.inSession),
      coping: {
        ...s.coping,
        avoidance: join(s.coping.avoidance, p.avoidance),
        overcompensation: join(s.coping.overcompensation, p.overcompensation),
      },
      interventions: [...s.interventions, ...extra.slice(0, room)],
      more: [
        ...(s.more ?? []),
        ...extra.slice(room),
        ...(p.more ?? []),
        ...overflow,
      ],
      moreTechniques: [
        ...(s.moreTechniques ?? []),
        ...(p.moreTechniques ?? []).filter(
          (t) => !s.techniques.includes(t) && !s.moreTechniques?.includes(t),
        ),
      ],
      betweenSessions: [...s.betweenSessions, ...tasks.slice(0, taskRoom)],
      sources: `${s.sources}, ${kloskoSources(texts(p))}`,
    };
  }),
});
