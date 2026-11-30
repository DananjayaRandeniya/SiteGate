import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { AccessDecisionService } from './access-decision.service';
import { AccessRequestDto } from './dto/access-request.dto';
import { ApiBadRequestResponse, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AccessResponseDto } from './dto/access-response.dto';

@ApiTags('access-requests')

@Controller('access-requests')
export class AccessRequestsController {
  constructor(private readonly decisions: AccessDecisionService) {}

  @ApiOperation({ summary: 'Ask whether a credential may enter a site' })
  @ApiOkResponse({ type: AccessResponseDto })
  @ApiBadRequestResponse({ description: 'Validation error (code VALIDATION_ERROR)' })
  @Post()
  @HttpCode(HttpStatus.OK)
  async requestAccess(@Body() dto: AccessRequestDto) {
    const decision = await this.decisions.decide(dto);
    return { result: decision.result, reasonCode: decision.reasonCode };
  }
}