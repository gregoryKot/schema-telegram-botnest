export interface PathMetrics {
  created30: number; // блок /stats «Путь клиента», всё за месяц: путей собрано
  quick30: number; // из них одним нажатием «Собрать путь»
  phasesStarted30: number; // фаз начато
  phasesFinished30: number; // фаз завершено
  phasesReopened30: number; // раз фазу вернули в работу
  sessionsMarked30: number; // записей итогов сессии с отмеченными пунктами плана
  shifted30: number; // раз сдвигали сроки
  drafts30: number; // черновиков пути собрано
  printed30: number; // раз печатали путь для супервизии
  templatesSaved30: number; // путей сохранено как личный шаблон
  templatesUsed30: number; // путей собрано из личного шаблона
  templatesDeleted30: number; // личных шаблонов удалено
  clientOpened30: number; // раз клиенты открыли свой путь
}
