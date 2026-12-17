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

export const PROMOTION_AUDIENCES = ['all', 'consented'] as const;
export type PromotionAudience = (typeof PROMOTION_AUDIENCES)[number];

export const PROMOTION_STATUSES = ['draft', 'active', 'paused', 'ended'] as const;
export type PromotionStatus = (typeof PROMOTION_STATUSES)[number];

export const PROMOTION_EVENT_TYPES = ['impression', 'click', 'redeem'] as const;
export type PromotionEventType = (typeof PROMOTION_EVENT_TYPES)[number];

@Entity('promotions')
@Index(['orgId', 'status'])
@Index(['facilityId'])
export class Promotion {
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

  @ManyToOne(() => Facility, { nullable: true, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'facilityId' })
  facility: Facility | null;

  /** Optional zone targeting — when set, only subjects inside the zone see it. */
  @Column({ type: 'uuid', nullable: true })
  zoneId: string | null;

  @ManyToOne(() => GeofenceZone, { nullable: true, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'zoneId' })
  zone: GeofenceZone | null;

  @Column({ type: 'varchar', length: 160 })
  title: string;

  @Column({ type: 'text', nullable: true })
  body: string | null;

  @Column({ type: 'varchar', length: 60, nullable: true })
  ctaLabel: string | null;

  @Column({ type: 'varchar', length: 500, nullable: true })
  ctaUrl: string | null;

  /** 'all' shows to everyone in scope; 'consented' requires a granted
   *  'marketing' consent record for the subject (Act 843). */
  @Column({ type: 'varchar', length: 20, default: 'consented' })
  audience: PromotionAudience;

  @Column({ type: 'varchar', length: 20, default: 'draft' })
  status: PromotionStatus;

  @Column({ type: 'timestamptz' })
  startsAt: Date;

  @Column({ type: 'timestamptz' })
  endsAt: Date;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;
}

@Entity('promotion_events')
@Index(['orgId', 'promotionId', 'occurredAt'])
export class PromotionEvent {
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
  promotionId: string;

  @ManyToOne(() => Promotion, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'promotionId' })
  promotion: Promotion;

  /** Opaque subject reference (userId, deviceId, visitor pass). */
  @Column({ type: 'varchar', length: 120 })
  subjectRef: string;

  @Column({ type: 'varchar', length: 20 })
  type: PromotionEventType;

  @Column({ type: 'double precision', nullable: true })
  latitude: number | null;

  @Column({ type: 'double precision', nullable: true })
  longitude: number | null;

  @Column({ type: 'timestamptz' })
  occurredAt: Date;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;
}
