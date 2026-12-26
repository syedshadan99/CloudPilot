import { Transform } from "class-transformer";
import { IsEnum, IsOptional, IsString, IsUUID, Length, MaxLength, Matches } from "class-validator";

export enum TicketPriority {
  LOW = "LOW",
  MEDIUM = "MEDIUM",
  HIGH = "HIGH",
  URGENT = "URGENT",
}

export enum TicketStatus {
  OPEN = "OPEN",
  IN_PROGRESS = "IN_PROGRESS",
  WAITING_ON_CUSTOMER = "WAITING_ON_CUSTOMER",
  RESOLVED = "RESOLVED",
  CLOSED = "CLOSED",
}

const trim = ({ value }: { value: unknown }) => typeof value === "string" ? value.trim() : value;
const nonWhitespace = /\S/;

export class CreateTicketDto {
  @Transform(trim) @IsString() @Length(1, 200) @Matches(nonWhitespace) subject!: string;
  @Transform(trim) @IsString() @Length(1, 10_000) @Matches(nonWhitespace) description!: string;
  @IsOptional() @IsEnum(TicketPriority) priority?: TicketPriority;
  @IsOptional() @IsUUID("loose") relatedOrderId?: string;
}

export class AddTicketMessageDto {
  @Transform(trim) @IsString() @Length(1, 10_000) @Matches(nonWhitespace) message!: string;
}

export class UpdateTicketStatusDto {
  @IsEnum(TicketStatus) status!: TicketStatus;
  @IsOptional() @Transform(trim) @IsString() @MaxLength(2_000) resolutionNotes?: string;
}

export class AssignTicketDto {
  @IsUUID("loose") assignedTo!: string;
}

export class SupportTicketQueryDto {
  @IsOptional() @IsEnum(TicketStatus) status?: TicketStatus;
  @IsOptional() @IsEnum(TicketPriority) priority?: TicketPriority;
}
