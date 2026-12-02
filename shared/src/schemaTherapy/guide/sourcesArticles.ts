// Полка GUIDE_SOURCES (sources.ts): книги sourcesShelf.ts и статьи из сборника исследований: метка с годом стоит на полке целиком («Филипсен, 2017»).
// `title` — только сверенное с публикацией название; не сверено — остаётся автор.
import type { GuideSource } from './sources';
import { MORE_SOURCES as BOOKS } from './sourcesShelf';

export const MORE_SOURCES: GuideSource[] = [
  ...BOOKS,
  {
    key: 'Эдвардс, 2022',
    author: 'D. J. A. Edwards',
    title:
      'Using Schema Modes for Case Conceptualization in Schema Therapy: An Applied Clinical Approach. Frontiers in Psychology, 12',
  },
  {
    key: 'Лэйси, 2024',
    author: 'E. Lacy',
    title:
      'STAT: schema therapy for addiction treatment, a proposal for the integrative treatment of addictive disorders. Frontiers in Psychology, 15',
  },
  {
    key: 'Мамали, 2026',
    author:
      'F. C. Mamali, M. M. Rijkeboer, D. Molenaar, S. Rameckers, A. Panzeri, A. Arntz и соавт.',
    title:
      'A next generation of the schema therapy model of personality pathology: A cross-cultural and international study protocol. PLoS One, 21(6), табл. 1',
  },
  {
    key: 'Филипсен, 2017',
    author:
      'A. Philipsen, A. P. Lam, S. Breit, C. Lücke, H. H. Müller, S. Matthies',
    title:
      'Early maladaptive schemas in adult patients with attention deficit hyperactivity disorder. ADHD Attention Deficit and Hyperactivity Disorders, 9',
  },
  {
    key: 'Тиль, 2016',
    author: 'N. Thiel и соавт.',
  },
  {
    key: 'Крувис, 2014',
    author: 'T. Cruwys и соавт.',
    title:
      'Feeling connected again: Interventions that increase social identification reduce depression symptoms in community and clinical settings. Journal of Affective Disorders, 159',
  },
  {
    key: 'Кединг, 2017',
    author:
      'A. Kaeding, C. Sougleris, C. Reid, M. F. van Vreeswijk, C. Hayes, J. Dorrian, S. Simpson',
    title:
      'Professional burnout, early maladaptive schemas, and physical health in clinical and counselling psychology trainees. Journal of Clinical Psychology, 73(12)',
  },
  {
    key: 'Бамбер, 2008',
    author: 'M. Bamber, R. McMahon',
    title:
      'Danger — early maladaptive schemas at work!: The role of early maladaptive schemas in career choice and the development of occupational stress in health workers. Clinical Psychology & Psychotherapy, 15(2)',
  },
  {
    key: 'Фассбиндер, 2018',
    author: 'E. Fassbinder, A. Arntz',
    title:
      'Schema Therapy with Emotionally Inhibited and Fearful Patients. Journal of Contemporary Psychotherapy, 49(1)',
  },
  {
    key: 'Видлер, 2016',
    author: 'A. C. Videler',
    title:
      'Treatment of personality disorders in older adults: Beyond therapeutic nihilism. Диссертация, Тилбургский университет (гл. 2–7)',
  },
  {
    key: 'Видлер, 2018',
    author:
      'A. C. Videler, S. P. J. van Alphen, R. J. J. van Royen, C. M. van der Feltz-Cornelis, G. Rossi, A. Arntz',
    title:
      'Schema therapy for personality disorders in older adults: a multiple-baseline study. Aging & Mental Health, 22(6)',
  },
  {
    key: 'Видлер, 2021',
    author:
      'A. C. Videler, K. A. van Beest, M. A. Ouwens, G. Rossi, R. J. J. van Royen, S. P. J. van Alphen',
    title:
      'Adapting group schema therapy for older adults with personality disorders: lessons learnt. The Cognitive Behaviour Therapist, 14',
  },
];
