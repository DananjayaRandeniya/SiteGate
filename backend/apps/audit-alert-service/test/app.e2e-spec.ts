import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types';
import { AuditAlertServiceController } from '../src/audit-alert-service.controller';

describe('AuditAlertServiceController (e2e)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    const moduleFixture = await Test.createTestingModule({
      controllers: [AuditAlertServiceController],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  it('redirects the service root to API documentation', () => {
    return request(app.getHttpServer())
      .get('/')
      .expect(302)
      .expect('Location', '/docs');
  });

  afterAll(async () => {
    await app?.close();
  });
});
