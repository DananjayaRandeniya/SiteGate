import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class OnSiteWorkerDto {
  @ApiProperty({ example: 'w4' })
  workerId: string;

  @ApiPropertyOptional({ example: 'Sunil' })
  name?: string;

  @ApiPropertyOptional({ example: 'c1' })
  contractorId?: string;

  @ApiProperty()
  enteredAt: Date;
}