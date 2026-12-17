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

export const BAY_STATUSES = [
  'available',
  'occupied',
  'reserved',
  'out_of_service',
] as const;
export type BayStatus = (typeof BAY_STATUSES)[number];

@Entity('parking_bays')
@Index(['orgId', 'facilityId', 'status'])
export class ParkingBay {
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
  bayCode: string;

  @Column({ type: 'varchar', length: 80, nullable: true })
  zoneName: string | null;

  /** Floor-plan position (metres) for map rendering. */
  @Column({ type: 'double precision', nullable: true })
  posX: number | null;

  @Column({ type: 'double precision', nullable: true })
  posY: number | null;

  @Column({ type: 'varchar', length: 20, default: 'available' })
  status: BayStatus;

  @Column({ type: 'boolean', default: false })
  isAccessible: boolean;

  @Column({ type: 'boolean', default: false })
  isEv: boolean;

  @Column({ type: 'int', nullable: true })
  capacity: number | null; // >1 for multi-vehicle bays

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;
}
