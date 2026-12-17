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
import { PositioningBeacon } from './positioning-beacon.entity';

/** Raw beacon/RSSI sighting reported by a device. Immutable ingest log used
 * for fingerprinting, calibration and analytics. */
@Entity('positioning_events')
@Index(['orgId', 'createdAt'])
export class PositioningEvent {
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
  beaconId: string;

  @ManyToOne(() => PositioningBeacon, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'beaconId' })
  beacon: PositioningBeacon;

  @Column({ type: 'varchar', length: 120 })
  subjectId: string;

  @Column({ type: 'int', nullable: true })
  rssi: number | null;

  @Column({ type: 'timestamptz' })
  observedAt: Date;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;
}
