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
import { Floor } from './floor.entity';

export const BEACON_TYPES = ['qr', 'ble', 'wifi', 'uwb'] as const;
export type BeaconType = (typeof BEACON_TYPES)[number];

/**
 * Registered indoor positioning anchor. QR anchors store the printed payload,
 * BLE anchors store the beacon UUID, Wi-Fi anchors store the BSSID, UWB
 * anchors store the UWB tag/instance address.
 */
@Entity('positioning_beacons')
export class PositioningBeacon {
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

  @Column({ type: 'uuid', nullable: true })
  floorId: string | null;

  @ManyToOne(() => Floor, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'floorId' })
  floor: Floor | null;

  @Column({ type: 'varchar', length: 20 })
  beaconType: BeaconType;

  /** QR payload / BLE UUID / Wi-Fi BSSID / UWB address. Unique per org. */
  @Index()
  @Column({ type: 'varchar', length: 255 })
  ref: string;

  @Column({ type: 'varchar', length: 160 })
  name: string;

  /** Known mounting position in floor-plan coordinates (metres). */
  @Column({ type: 'double precision', nullable: true })
  posX: number | null;

  @Column({ type: 'double precision', nullable: true })
  posY: number | null;

  /** BLE transmit power at 1m (dBm), used for RSSI→distance estimation. */
  @Column({ type: 'int', nullable: true })
  txPower: number | null;

  @Column({ type: 'boolean', default: true })
  isActive: boolean;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;
}
