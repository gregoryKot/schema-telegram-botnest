// @vitest-environment jsdom
// Знаки листов подсказок (docs/design/PAPER_2026-11.md): режим берёт знак своей группы
// (каждая из шести групп — свой), техника — свой знак (общих нет), схема — номер домена
// для DomainArt, раздел «Для терапевта» — свой знак. Каждый знак рисуется SVG без растра и
// литеральных цветов: только палитра бумаги. Сверка с данными: группы — MODE_GROUPS, техники и
// разделы «Для терапевта» — библиотека подсказок.
import { describe, it, expect } from 'vitest';
import { render } from '@testing-library/react';
import { ALL_MODES, MODE_GROUPS } from '../../schemaTherapyData';
import {
  buildModeGuides,
  buildTechniqueGuides,
  practiceNotes,
} from '../../../../shared/src/schemaTherapy/guide';
import {
  GUIDE_SIGNS,
  MODE_GROUP_SIGN,
  modeGroupSign,
  modeSign,
  PRACTICE_NOTE_SIGN,
  practiceNoteSign,
  schemaDomain,
  TECHNIQUE_SIGN,
} from './guideSignsModel';
import { GuideSignArt } from './GuideSigns';
import { CORE_TECHNIQUE_SIGN } from './techniqueSigns';

const tr = (ty: string) => ty;

/** Все разделы «Для терапевта» (#1013; по картам Кембриджа, Янга и Арнца — ПРЛ). */
const NOTE_IDS = [
  'therapist_coping_with_angry_modes',
  'therapist_confronting_avoidance',
  'impasses',
  'chatting',
  'method_errors',
  'therapist_schemas',
  'group_therapy',
  'deliberate_practice',
  'frame_additions',
  'angry_client',
  'silent_client',
  'advice_seeking',
  'suicidal_thoughts',
  'romance_and_partner',
  'online_format',
  'first_session',
  'complaint_to_mode',
  'story_as_mode_signal',
  'stages_of_change',
  'case_conceptualization',
  'history_interview',
  'therapy_aims',
  'evidence_limits',
  'session_structure',
  'self_disclosure',
  'experiential_avoidance',
  'exact_scene',
  'change_blocks',
  'ending_phase',
  'complex_trauma',
  'therapist_wellbeing',
  'group_techniques',
  'suitability',
  'imagery_avoidance',
  'life_decisions',
  'schemas_in_session',
  'therapist_schema_scenarios',
  'same_behavior_by_schema',
  'mode_work_when',
  'mode_work_steps',
  'schema_channel_map',
  'homework_not_done',
  'crisis_call',
  'mode_flipping',
  'group_orientation',
  'group_plan_vs_mode',
  'group_mode_roleplay',
  'dangerous_partner',
  'emdr',
  'coping_style_in_session',
  'mode_family_by_feeling',
  'schema_vs_mode_vs_belief',
  'dependence_in_reparenting',
  'therapist_discomfort_rescripting',
  'taboo_topics',
  'sexuality_and_modes',
  'body_cues_therapist',
  'premature_ending',
  'cbt_with_schemas',
  'questionnaires',
  'reparenting_forms',
  'temperament',
  'positive_patterns_in_session',
  'therapist_mode_reset',
  'therapist_culture_and_schemas',
  'childhood_experience_types',
  'self_practice_why',
  'self_practice_safety',
  'self_practice_formats',
  'self_practice_reflection',
  'self_practice_review',
  'self_practice_group_day',
  'therapist_critic',
  'difficult_client_my_coping',
  'know_your_healthy_adult',
  'therapist_happy_child',
  'therapist_modes_walk',
  'self_monitoring_cycle',
  'problem_analysis_modes',
  'self_mode_management_plan',
  'self_baseline_assessment',
  'therapist_focus_problem',
  'therapist_self_conceptualization',
  'limited_reparenting_style',
  'two_levels_of_experience',
  'schema_therapy_fit',
  'culture_and_needs',
  'attachment_assertiveness_poles',
  'assertiveness_values',
  'chairwork_as_craft',
  'chairwork_therapist_stance',
  'chairwork_therapist_roles',
  'chairwork_dose',
  'multiplicity_of_self',
  'introjection_chairs',
  'paradoxical_change_chairs',
  'difficult_relationship_chairwork',
  'therapist_self_support',
  'session_balance_axes',
  'healthy_adult_six_processes',
  'stabilization_first',
  'mode_states',
  'forgiveness_after_betrayal',
  'couple_separation_decision',
  'infant_modes',
  'teen_parent_triangle',
  'child_imagery_precautions',
  'mbst_protocol',
  'mbst_sessions',
  'mbst_suitability',
  'mbst_group_difficulties',
  'mindfulness_programs',
  'couple_therapy_stages',
  'couple_session_setup',
  'couples_therapist_safety',
  'partner_in_individual_therapy',
  'therapist_attraction_to_client',
  'parent_work',
  'parent_child_collusion',
  'school_work',
  'child_group',
  'emotional_learning',
  'neuro_session_adaptations',
  'affirming_limit_setting',
  'demand_avoidance_stance',
  'eating_assessment',
  'critic_or_overcontroller',
  'connection_limits_balance',
  'cst_bulimia',
  'eating_group',
  'healthy_adult_messages',
  'eating_recovery_blocks',
  'eating_group_stuck',
  'therapist_chemistry_eating',
  'group_formats',
  'group_inpatient',
  'group_brief_cbt',
  'group_psychodynamic',
  'rejection_sensitivity',
  'positive_schemas',
  'broaching_difference',
  'impasse_polarity',
  'critic_approaches_compared',
  'cultural_values_chairs',
  'group_aggressor_limits',
  'group_witnessed_confrontation',
  'therapist_schemas_in_group',
  'four_intervention_levels',
  'naming_modes_with_client',
  'sanction_as_repair',
  'lying_in_therapy',
  'avoidant_dropout_prevention',
  'anger_modes_differentiation',
];

describe('знаки листов подсказок', () => {
  it('у каждой группы режимов свой знак, и группы модели — ровно группы данных', () => {
    expect(Object.keys(MODE_GROUP_SIGN).sort()).toEqual(
      MODE_GROUPS.map((g) => g.id).sort(),
    );
    const signs = Object.values(MODE_GROUP_SIGN);
    expect(new Set(signs).size).toBe(signs.length);
    expect(signs).not.toContain('cluster');
  });

  it('режим берёт знак своей группы; режим без группы — общий знак режимов', () => {
    expect(modeSign('vulnerable_child')).toBe('child_care');
    expect(modeSign('compliant_surrenderer')).toBe('yield');
    expect(modeSign('detached_protector')).toBe('shelter');
    expect(modeSign('overcontroller')).toBe('shield');
    expect(modeSign('punitive_critic')).toBe('looming');
    expect(modeSign('healthy_adult')).toBe('together');
    expect(modeSign('свой_режим')).toBe('cluster');
    for (const m of ALL_MODES) expect(modeSign(m.id), m.id).not.toBe('cluster');
  });

  it('«Сердитый Ребёнок» — свой знак Flare (решение 6), заголовок его группы — знак группы', () => {
    expect(ALL_MODES.some((m) => m.id === 'angry_child')).toBe(true);
    expect(modeSign('angry_child')).toBe('flare');
    expect(modeGroupSign('child')).toBe('child_care');
    expect(modeSign('constructor')).toBe('cluster');
  });

  it('знак группы по id (заголовок группы в палитре холста); неизвестная группа — общий знак режимов', () => {
    for (const g of MODE_GROUPS)
      expect(modeGroupSign(g.id), g.id).toBe(
        MODE_GROUP_SIGN[g.id as keyof typeof MODE_GROUP_SIGN],
      );
    expect(modeGroupSign('critic')).toBe('looming');
    expect(modeGroupSign('нет_такой')).toBe('cluster');
    expect(modeGroupSign(undefined)).toBe('cluster');
    // ключ прототипа — не знак: прежняя копия таблицы (MODE_GROUP_SIGN[g] || 'cluster') вернула бы функцию
    expect(modeGroupSign('toString')).toBe('cluster');
    expect(modeSign('hasOwnProperty')).toBe('cluster');
  });

  it('у каждого листа режима в подсказках есть знак группы', () => {
    for (const g of buildModeGuides(tr))
      expect(modeSign(g.modeId), g.modeId).not.toBe('cluster');
  });

  it('у каждой техники библиотеки есть знак, и он свой: общих между техниками нет', () => {
    const ids = buildTechniqueGuides(tr).map((t) => t.id);
    expect(ids.sort()).toEqual(Object.keys(TECHNIQUE_SIGN).sort());
    const owners = new Map<string, string[]>();
    for (const [id, sign] of Object.entries(TECHNIQUE_SIGN))
      owners.set(sign, [...(owners.get(sign) ?? []), id]);
    expect([...owners.values()].filter((list) => list.length > 1)).toEqual([]);
  });

  it('разведённые знаки ни с кем не делят: «Решение проблем» и меры предосторожности в образах с детьми', () => {
    const all = [
      ...Object.values(TECHNIQUE_SIGN),
      ...Object.values(PRACTICE_NOTE_SIGN),
    ];
    for (const sign of [
      TECHNIQUE_SIGN.problem_solving,
      PRACTICE_NOTE_SIGN.child_imagery_precautions,
    ])
      expect(
        all.filter((s) => s === sign),
        sign,
      ).toHaveLength(1);
  });

  it('семь записей «Для терапевта» получают свои новые знаки, каждый встречается ровно один раз', () => {
    const own = {
      sanction_as_repair: 'mended_cup',
      forgiveness_after_betrayal: 'loose_knot',
      couples_therapist_safety: 'threshold_bell',
      change_blocks: 'split_step',
      therapist_attraction_to_client: 'feeling_scale',
      therapist_self_support: 'chair_backing',
      chairwork_therapist_roles: 'role_row',
    } as const;
    const all = [
      ...Object.values(TECHNIQUE_SIGN),
      ...Object.values(PRACTICE_NOTE_SIGN),
    ];
    for (const [id, sign] of Object.entries(own)) {
      expect(practiceNoteSign(id), id).toBe(sign);
      expect(all.filter((s) => s === sign), sign).toHaveLength(1);
    }
  });

  it('готовый мотив там, где он точно подходит', () => {
    expect(TECHNIQUE_SIGN.chairwork).toBe('talk');
    expect(TECHNIQUE_SIGN.letters).toBe('sheets');
    expect(TECHNIQUE_SIGN.mindfulness).toBe('breath');
    expect(TECHNIQUE_SIGN.self_compassion).toBe('heart');
    expect(TECHNIQUE_SIGN.pattern_breaking).toBe('pattern_steps');
    expect(TECHNIQUE_SIGN.cognitive_work).toBe('pebbles');
  });

  it('у каждого раздела «Для терапевта» свой знак, общих между разделами нет', () => {
    const signs = NOTE_IDS.map((id) => practiceNoteSign(id));
    for (const [i, sign] of signs.entries())
      expect(sign, NOTE_IDS[i]).not.toBeNull();
    expect(new Set(signs).size).toBe(NOTE_IDS.length);
    expect(Object.keys(PRACTICE_NOTE_SIGN).sort()).toEqual(
      [...NOTE_IDS].sort(),
    );
  });

  it('разделы справочника — ровно разделы со знаком; неизвестный раздел — без знака', () => {
    expect(
      practiceNotes(tr)
        .map((n) => n.id)
        .sort(),
    ).toEqual(Object.keys(PRACTICE_NOTE_SIGN).sort());
    expect(practiceNoteSign('нет_такого')).toBeNull();
    expect(practiceNoteSign('toString')).toBeNull();
  });

  it('«Для терапевта»: готовый мотив там, где он не врёт; знак техники — только с тем же смыслом', () => {
    expect(practiceNoteSign('impasses')).toBe('ribbon');
    expect(practiceNoteSign('therapist_schemas')).toBe('layers');
    expect(practiceNoteSign('group_therapy')).toBe('cluster');
    expect(practiceNoteSign('chatting')).not.toBe(TECHNIQUE_SIGN.chairwork);
    const shared = Object.values(PRACTICE_NOTE_SIGN).filter((s) =>
      Object.values(CORE_TECHNIQUE_SIGN).includes(s),
    );
    expect(shared.sort()).toEqual([
      'breath',
      'grown',
      'heart',
      'heart_frame',
      'horizon',
      'pattern_steps',
      'pebbles',
      'rescript',
      'scales',
      'sheets',
      'spotlight',
      'talk',
      'talk_past',
    ]);
  });

  it('схема — номер своего домена; неизвестная — 0', () => {
    expect(schemaDomain('abandonment')).toBe(1);
    expect(schemaDomain('нет_такой')).toBe(0);
  });

  it('каждый знак — декоративный SVG из палитры бумаги', () => {
    for (const sign of GUIDE_SIGNS) {
      const { container, unmount } = render(
        <GuideSignArt sign={sign} size="hero" />,
      );
      const svg = container.querySelector('svg')!;
      expect(svg.getAttribute('aria-hidden'), sign).toBe('true');
      expect(svg.getAttribute('class'), sign).toContain('pp-art--hero');
      expect(svg.children.length, sign).toBeGreaterThan(0);
      expect(svg.innerHTML, sign).not.toMatch(
        /#[0-9a-f]{3,6}\b|rgb\(|<image|filter|blur/i,
      );
      unmount();
    }
  });
});
