import {
  IsDateString,
  IsIn,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import {
  ALERT_SEVERITIES,
  ALERT_TYPES,
  AlertSeverity,
  AlertType,
} from '../../database/entities/emergency-alert.entity';
import {
  INCIDENT_SEVERITIES,
  INCIDENT_STATUSES,
  INCIDENT_TYPES,
  IncidentSeverity,
  IncidentStatus,
  IncidentType,
} from '../../database/entities/incident.entity';

export class CreateIncidentDto {
  @IsUUID()
  facilityId: string;

  @IsOptional() @IsUUID()
  zoneId?: string;

  @IsIn(INCIDENT_TYPES)
  type: IncidentType;

  @IsOptional() @IsIn(INCIDENT_SEVERITIES)
  severity?: IncidentSeverity;

  @IsString() @MinLength(3) @MaxLength(200)
  title: string;

  @IsOptional() @IsString()
  description?: string;

  @IsOptional() @IsNumber() @Min(-90) @Max(90)
  latitude?: number;

  @IsOptional() @IsNumber() @Min(-180) @Max(180)
  longitude?: number;

  @IsOptional() @IsString() @MaxLength(160)
  locationLabel?: string;

  @IsOptional() @IsDateString()
  occurredAt?: string;

  @IsOptional() @IsString() @MaxLength(120)
  subjectRef?: string;
}

export class UpdateIncidentDto {
  @IsOptional() @IsIn(INCIDENT_TYPES)
  type?: IncidentType;

  @IsOptional() @IsIn(INCIDENT_SEVERITIES)
  severity?: IncidentSeverity;

  @IsOptional() @IsIn(INCIDENT_STATUSES)
  status?: IncidentStatus;

  @IsOptional() @IsString() @MinLength(3) @MaxLength(200)
  title?: string;

  @IsOptional() @IsString()
  description?: string;

  @IsOptional() @IsString() @MaxLength(160)
  locationLabel?: string;

  @IsOptional() @IsString()
  resolution?: string;
}

export class AddNoteDto {
  @IsString() @MinLength(1)
  body: string;
}

export class CreateAlertDto {
  @IsOptional() @IsUUID()
  facilityId?: string;

  @IsOptional() @IsUUID()
  zoneId?: string;

  @IsIn(ALERT_TYPES)
  type: AlertType;

  @IsOptional() @IsIn(ALERT_SEVERITIES)
  severity?: AlertSeverity;

  @IsString() @MinLength(3) @MaxLength(200)
  title: string;

  @IsString() @MinLength(3)
  message: string;
}

export class ResolveAlertDto {
  @IsOptional() @IsString() @MaxLength(300)
  note?: string;
}
