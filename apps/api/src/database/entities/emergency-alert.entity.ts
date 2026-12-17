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
import { GeofenceZone } from './geofence-zone.entity';
import { User } from './user.entity';

export const ALERT_TYPES = [
  'evacuation',
  'lockdown',
  'fire',
  'medical',
  'security',
  'weather',
  'other',
] as const;
export type AlertType = (typeof ALERT_TYPES)[number];

export const ALERT_SEVERITIES = ['advisory', 'urgent', 'critical'] as const;
export type AlertSeverity = (typeof ALERT_SEVERITIES)[number];

export const ALERT_STATUSES = ['active', 'resolved', 'cancelled'] as const;
export type AlertStatus = (typeof ALERT_STATUSES)[number];

@Entity('emergency_alerts')
@Index(['orgId', 'status'])
@Index(['orgId', 'facilityId'])
export class EmergencyAlert {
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

  /** Optional zone scope (e.g. one building during a partial lockdown). */
  @Column({ type: 'uuid', nullable: true })
  zoneId: string | null;

  @ManyToOne(() => GeofenceZone, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'zoneId' })
  zone: GeofenceZone | null;

  @Column({ type: 'uuid' })
  triggeredByUserId: string;

  @ManyToOne(() => User, { onDelete: 'SET NULL' })
  @JoinColumn({ name: 'triggeredByUserId' })
  triggeredBy: User;

  @Column({ type: 'varchar', length: 30 })
  type: AlertType;

  @Column({ type: 'varchar', length: 20, default: 'urgent' })
  severity: AlertSeverity;

  @Column({ type: 'varchar', length: 20, default: 'active' })
  status: AlertStatus;

  @Column({ type: 'varchar', length: 200 })
  title: string;

  @Column({ type: 'text' })
  message: string;

  @Column({ type: 'timestamptz', nullable: true })
  resolvedAt: Date | null;

  @Column({ type: 'uuid', nullable: true })
  resolvedByUserId: string | null;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;
}
