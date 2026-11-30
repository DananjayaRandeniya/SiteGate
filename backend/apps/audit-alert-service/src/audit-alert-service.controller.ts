import { Controller, Get, HttpStatus, Redirect } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ApiExcludeController } from '@nestjs/swagger';

@ApiExcludeController()
@Controller()
export class AuditAlertServiceController {
  constructor(private readonly config: ConfigService) {}

  @Get()
  @Redirect(undefined, HttpStatus.FOUND)
  redirectToAlerts() {
    const portalUrl = this.config.getOrThrow<string>('PORTAL_PUBLIC_URL');
    return { url: new URL('/alerts', portalUrl).href };
  }
}
