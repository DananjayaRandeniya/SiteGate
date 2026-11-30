import { Controller, Get, Param } from '@nestjs/common';
import { OnSiteService } from './on-site.service';
import { ApiOkResponse, ApiOperation, ApiParam, ApiTags } from '@nestjs/swagger';
import { OnSiteWorkerDto } from './dto/on-site-worker.dto';

@ApiTags('on-site')
@Controller('sites')
export class OnSiteController {
  constructor(private readonly onSite: OnSiteService) {}

  @ApiOperation({ summary: 'Workers currently on site' })
  @ApiParam({ name: 'siteId', example: 'S-01' })
  @ApiOkResponse({ type: OnSiteWorkerDto, isArray: true })
  @Get(':siteId/on-site')
  list(@Param('siteId') siteId: string) {
    return this.onSite.list(siteId);
  }
}