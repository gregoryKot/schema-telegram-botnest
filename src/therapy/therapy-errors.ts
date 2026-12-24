// Доменные ошибки терапии — сразу HttpException: маршрут без своего try/catch
// отвечает верным кодом, а не 500. Ручка с другим ответом ловит по instanceof.
import { ConflictException, ForbiddenException } from '@nestjs/common';

/** Связи «терапевт — клиент» нет (или клиент чужой). */
export class NoActiveRelationError extends ForbiddenException {
  constructor() {
    super('No active relation with this client');
  }
}

/** Карта режимов чужая, несуществующая или скрыта — отказ одинаковый. */
export class ModeMapDeniedError extends ForbiddenException {}

export class TooManyInvitesError extends ConflictException {
  constructor() {
    super({ message: 'Too many live invites', reason: 'too_many_invites' });
  }
}

/** У клиента уже есть активная связь с другим терапевтом. */
export class AlreadyConnectedError extends ConflictException {
  constructor() {
    super({
      message: 'Already connected to another therapist',
      reason: 'already_connected',
    });
  }
}
