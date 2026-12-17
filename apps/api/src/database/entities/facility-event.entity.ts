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
import { Tenant } from './tenant.entity';

export const EVENT_TYPES = [
  'exhibition',
  'trade_fair',
  'conference',
  'concert',
  'sports',
  'promotion',
  'other',
] as const;
export type EventType = (typeof EVENT_TYPES)[number];

export const EVENT_STATUSES = [
  'draft',
  'published',
  'cancelled',
  'completed',
] as const;
export type EventStatus = (typeof EVENT_STATUSES)[number];

@Entity('facility_events')
@Index(['orgId', 'facilityId', 'startAt'])
@Index(['orgId', 'status'])
export class FacilityEvent {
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

  @Column({ type: 'varchar', length: 200 })
  title: string;

  @Column({ type: 'varchar', length: 40, default: 'other' })
  type: EventType;

  @Column({ type: 'varchar', length: 20, default: 'draft' })
  status: EventStatus;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  @Column({ type: 'varchar', length: 160, nullable: true })
  venue: string | null;

  @Column({ type: 'timestamptz' })
  startAt: Date;

  @Column({ type: 'timestamptz' })
  endAt: Date;

  @Column({ type: 'int', nullable: true })
  expectedVisitors: number | null;

  @Column({ type: 'varchar', length: 160, nullable: true })
  organizerName: string | null;

  @Column({ type: 'uuid', nullable: true })
  createdByUserId: string | null;

  @ManyToOne(() => User, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'createdByUserId' })
  createdBy: User | null;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;
}

export const EXHIBITOR_STATUSES = [
  'applied',
  'confirmed',
  'checked_in',
  'cancelled',
] as const;
export type ExhibitorStatus = (typeof EXHIBITOR_STATUSES)[number];

@Entity('exhibitors')
@Index(['orgId', 'eventId'])
export class Exhibitor {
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
  eventId: string;

  @ManyToOne(() => FacilityEvent, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'eventId' })
  event: FacilityEvent;

  /** Optional link when the exhibitor is a registered tenant. */
  @Column({ type: 'uuid', nullable: true })
  tenantId: string | null;

  @ManyToOne(() => Tenant, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'tenantId' })
  tenant: Tenant | null;

  @Column({ type: 'varchar', length: 200 })
  name: string;

  @Column({ type: 'varchar', length: 40, nullable: true })
  boothNumber: string | null;

  @Column({ type: 'varchar', length: 40, default: 'other' })
  category: string;

  @Column({ type: 'varchar', length: 20, default: 'applied' })
  status: ExhibitorStatus;

  @Column({ type: 'varchar', length: 160, nullable: true })
  contactName: string | null;

  @Column({ type: 'varchar', length: 30, nullable: true })
  contactPhone: string | null;

  @Column({ type: 'varchar', length: 200, nullable: true })
  contactEmail: string | null;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;
}
