import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Organisation } from './organisation.entity';
import { Facility } from './facility.entity';
import { GeofenceZone } from './geofence-zone.entity';

export type ZoneEventType = 'enter' | 'exit' | 'dwell' | 'presence';

/**
 * Immutable record of a geofence transition. Written by the geofence
 * evaluation worker (BullMQ) and consumed by notifications, analytics and
 * the live events WebSocket stream.
 */
@Entity('zone_events')
@Index(['orgId', 'createdAt'])
@Index(['zoneId', 'createdAt'])
export class ZoneEvent {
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

  @Column({ type: 'uuid' })
  zoneId: string;

  @ManyToOne(() => GeofenceZone, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'zoneId' })
  zone: GeofenceZone;

  /** Anonymous or authenticated subject identifier (device/user/session). */
  @Column({ type: 'varchar', length: 120 })
  subjectId: string;

  @Column({ type: 'varchar', length: 20 })
  eventType: ZoneEventType;

  @Column({ type: 'double precision', nullable: true })
  latitude: number | null;

  @Column({ type: 'double precision', nullable: true })
  longitude: number | null;

  @Column({ type: 'timestamptz' })
  occurredAt: Date;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;
}
