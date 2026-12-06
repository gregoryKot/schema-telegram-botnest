import request from 'supertest';
import type { INestApplication } from '@nestjs/common';
import { signAccessToken } from './jwt';

/** HTTP-клиент от имени пользователя: Bearer-токен подписан тестовым JWT_SECRET. */
export function agentAs(app: INestApplication, userId: bigint) {
  const token = signAccessToken(userId, process.env.JWT_SECRET as string);
  const call = (r: request.Test) => r.set('Authorization', `Bearer ${token}`);
  const http = () => request(app.getHttpServer());
  return {
    get: (url: string) => call(http().get(url)),
    post: (url: string, body: object = {}) => call(http().post(url)).send(body),
    patch: (url: string, body: object = {}) =>
      call(http().patch(url)).send(body),
    delete: (url: string) => call(http().delete(url)),
  };
}
