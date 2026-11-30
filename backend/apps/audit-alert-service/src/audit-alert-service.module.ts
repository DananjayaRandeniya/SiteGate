import { Module } from '@nestjs/common';
import { AuditAlertServiceController } from './audit-alert-service.controller';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { envValidationSchema } from './config/env.validation';
import { HealthModule } from './health/health.module';
import { EventsModule } from './events/events.module';

@Module({
  controllers: [AuditAlertServiceController],
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: 'apps/audit-alert-service/.env',
      validationSchema: envValidationSchema,
    }),
    MongooseModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        uri: config.getOrThrow<string>('MONGO_URI'),
      }),
    }),
    HealthModule,
    EventsModule,
  ],
})
export class AuditAlertServiceModule {}
