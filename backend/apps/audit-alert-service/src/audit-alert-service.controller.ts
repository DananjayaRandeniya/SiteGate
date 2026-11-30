import { Controller, Get, HttpStatus, Redirect } from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';

@ApiExcludeController()
@Controller()
export class AuditAlertServiceController {
  @Get()
  @Redirect('/docs', HttpStatus.FOUND)
  redirectToDocs() {}
}
