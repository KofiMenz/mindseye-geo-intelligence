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
import { ParkingBay } from './parking-bay.entity';
import { Vehicle } from './vehicle.entity';
import { User } from './user.entity';

export const SESSION_STATUSES = ['active', 'completed', 'cancelled'] as const;
export type SessionStatus = (typeof SESSION_STATUSES)[number];

export const ENTRY_METHODS = ['app', 'qr', 'manual', 'kiosk'] as const;
export type EntryMethod = (typeof ENTRY_METHODS)[number];

@Entity('parking_sessions')
@Index(['orgId', 'facilityId', 'status'])
@Index(['orgId', 'vehicleId', 'status'])
export class ParkingSession {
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
  facilityId: string;

  @ManyToOne(() => Facility, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'facilityId' })
  facility: Facility;

  @Index()
  @Column({ type: 'uuid' })
  bayId: string;

  @ManyToOne(() => ParkingBay, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'bayId' })
  bay: ParkingBay;

  @Column({ type: 'uuid' })
  vehicleId: string;

  @ManyToOne(() => Vehicle, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'vehicleId' })
  vehicle: Vehicle;

  @Column({ type: 'uuid', nullable: true })
  userId: string | null;

  @ManyToOne(() => User, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'userId' })
  user: User | null;

  @Column({ type: 'varchar', length: 20, default: 'active' })
  status: SessionStatus;

  @Column({ type: 'varchar', length: 20, default: 'app' })
  entryMethod: EntryMethod;

  @Column({ type: 'timestamptz' })
  startedAt: Date;

  @Column({ type: 'timestamptz', nullable: true })
  endedAt: Date | null;

  /** Computed at session end: hours × facility hourly rate. */
  @Column({ type: 'double precision', nullable: true })
  feeAmount: number | null;

  @Column({ type: 'varchar', length: 3, default: 'GHS' })
  currency: string;

  @Column({ type: 'varchar', length: 120, nullable: true })
  paymentRef: string | null;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;
}
