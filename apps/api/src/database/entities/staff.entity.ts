import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { Organisation } from './organisation.entity';
import { Facility } from './facility.entity';
import { User } from './user.entity';
import { ConsentRecord } from './consent-record.entity';

export const ATTENDANCE_METHODS = [
  'qr',
  'ble',
  'wifi',
  'gps',
  'manual',
] as const;
export type AttendanceMethod = (typeof ATTENDANCE_METHODS)[number];

@Entity('staff_profiles')
@Index(['orgId', 'userId'], { unique: true })
export class StaffProfile {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index()
  @Column({ type: 'uuid' })
  orgId: string;

  @ManyToOne(() => Organisation, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'orgId' })
  org: Organisation;

  @Index()
  @Column({ type: 'uuid' })
  userId: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user: User;

  @Column({ type: 'varchar', length: 60, nullable: true })
  employeeId: string | null;

  @Column({ type: 'varchar', length: 120, nullable: true })
  department: string | null;

  @Column({ type: 'varchar', length: 120, nullable: true })
  position: string | null;

  /** Act 843: staff explicitly consented to attendance tracking. */
  @Column({ type: 'boolean', default: false })
  attendanceConsent: boolean;

  @Column({ type: 'timestamptz', nullable: true })
  attendanceConsentAt: Date | null;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;
}

@Entity('attendance_records')
@Index(['orgId', 'userId', 'checkedInAt'])
@Index(['orgId', 'facilityId'])
export class AttendanceRecord {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index()
  @Column({ type: 'uuid' })
  orgId: string;

  @ManyToOne(() => Organisation, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'orgId' })
  org: Organisation;

  @Column({ type: 'uuid', nullable: true })
  facilityId: string | null;

  @ManyToOne(() => Facility, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'facilityId' })
  facility: Facility | null;

  @Index()
  @Column({ type: 'uuid' })
  userId: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user: User;

  @Column({ type: 'varchar', length: 20 })
  method: AttendanceMethod;

  @Column({ type: 'timestamptz' })
  checkedInAt: Date;

  @Column({ type: 'timestamptz', nullable: true })
  checkedOutAt: Date | null;

  /** Proof the staff member held attendance consent at check-in time. */
  @Column({ type: 'uuid', nullable: true })
  consentRecordId: string | null;

  @ManyToOne(() => ConsentRecord, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'consentRecordId' })
  consent: ConsentRecord | null;

  @Column({ type: 'varchar', length: 200, nullable: true })
  notes: string | null;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;
}
