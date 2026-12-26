import {
  IsInt,
  IsOptional,
  IsString,
  Max,
  Min,
} from "class-validator";

export class CreateUpgradeRequestDto {
  @IsInt()
  @Min(1)
  @Max(64)
  cpuCores!: number;

  @IsInt()
  @Min(1)
  @Max(512)
  ramGb!: number;

  @IsInt()
  @Min(10)
  @Max(10240)
  storageGb!: number;
}

export class RejectUpgradeRequestDto {
  @IsString()
  @IsOptional()
  reason?: string;
}
