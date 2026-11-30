import type { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types';
import { AuditAlertServiceController } from '../src/audit-alert-service.controller';

describe('AuditAlertServiceController (e2e)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    const moduleFixture = await Test.createTestingModule({
      controllers: [AuditAlertServiceController],
      providers: [
        {
          provide: ConfigService,
          useValue: new ConfigService({
            PORTAL_PUBLIC_URL: 'http://localhost:3100',
          }),
        },
      ],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  it('redirects the service root to Alerts on the configured portal port', () => {
    return request(app.getHttpServer())
      .get('/')
      .expect(302)
      .expect('Location', 'http://localhost:3100/alerts');
  });

  afterAll(async () => {
    await app?.close();
  });
});
