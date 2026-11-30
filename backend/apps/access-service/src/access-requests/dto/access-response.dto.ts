import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { AccessResult, DenialReason } from '@app/contracts';

export class AccessResponseDto {
  @ApiProperty({ enum: Object.values(AccessResult) })
  result: AccessResult;

  @ApiPropertyOptional({ enum: Object.values(DenialReason) })
  reasonCode?: DenialReason;
}