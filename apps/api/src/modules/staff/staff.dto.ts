import { IsIn, IsISO8601, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
import { ATTENDANCE_METHODS, AttendanceMethod } from '../../database/entities/staff.entity';

export class UpsertStaffProfileDto {
  @IsOptional() @IsString() @MaxLength(60)
  employeeId?: string;

  @IsOptional() @IsString() @MaxLength(120)
  department?: string;

  @IsOptional() @IsString() @MaxLength(120)
  position?: string;
}

export class CheckInDto {
  @IsOptional() @IsString()
  facilityId?: string;

  @IsIn(ATTENDANCE_METHODS)
  method: AttendanceMethod;

  @IsOptional() @IsString() @MaxLength(200)
  notes?: string;
}

export class ListAttendanceQuery {
  @IsOptional() @IsString()
  userId?: string;

  @IsOptional() @IsString()
  facilityId?: string;

  @IsOptional() @IsISO8601()
  from?: string;

  @IsOptional() @IsISO8601()
  to?: string;

  @IsOptional() @IsString()
  take?: string;
}
