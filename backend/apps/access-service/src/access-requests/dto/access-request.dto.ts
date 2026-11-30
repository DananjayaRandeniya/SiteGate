import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsNotEmpty, IsString } from 'class-validator';
import { Direction } from '@app/contracts';

export class AccessRequestDto {
  @ApiProperty({ example: 'C-1001' })
  @IsString()
  @IsNotEmpty()
  credentialNumber: string;

  @ApiProperty({ example: 'S-01' })
  @IsString()
  @IsNotEmpty()
  siteId: string;

  @ApiProperty({ example: 'G-01' })
  @IsString()
  @IsNotEmpty()
  gateId: string;

  @ApiProperty({ enum: Object.values(Direction), example: Direction.ENTRY })
  @IsEnum(Direction)
  direction: Direction;
}