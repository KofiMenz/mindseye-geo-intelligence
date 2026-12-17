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
import { Space } from './space.entity';
import { User } from './user.entity';

export const ASSET_STATUSES = [
  'active',
  'in_transit',
  'maintenance',
  'lost',
  'retired',
] as const;
export type AssetStatus = (typeof ASSET_STATUSES)[number];

export const ASSET_CATEGORIES = [
  'equipment',
  'vehicle',
  'it_hardware',
  'furniture',
  'medical',
  'tool',
  'other',
] as const;
export type AssetCategory = (typeof ASSET_CATEGORIES)[number];

@Entity('assets')
@Index(['orgId', 'status'])
@Index(['orgId', 'facilityId'])
export class Asset {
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

  @Column({ type: 'varchar', length: 160 })
  name: string;

  @Index()
  @Column({ type: 'varchar', length: 60 })
  assetTag: string;

  @Column({ type: 'varchar', length: 40, default: 'other' })
  category: AssetCategory;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  @Column({ type: 'varchar', length: 20, default: 'active' })
  status: AssetStatus;

  @Column({ type: 'uuid', nullable: true })
  custodianUserId: string | null;

  @ManyToOne(() => User, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'custodianUserId' })
  custodian: User | null;

  @Column({ type: 'uuid', nullable: true })
  spaceId: string | null;

  @ManyToOne(() => Space, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'spaceId' })
  space: Space | null;

  @Column({ type: 'double precision', nullable: true })
  lastLatitude: number | null;

  @Column({ type: 'double precision', nullable: true })
  lastLongitude: number | null;

  @Column({ type: 'varchar', length: 120, nullable: true })
  lastLocationLabel: string | null;

  @Column({ type: 'timestamptz', nullable: true })
  lastSeenAt: Date | null;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;
}

@Entity('asset_events')
@Index(['orgId', 'assetId', 'createdAt'])
export class AssetEvent {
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
  assetId: string;

  @ManyToOne(() => Asset, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'assetId' })
  asset: Asset;

  @Column({ type: 'varchar', length: 40 })
  type:
    | 'registered'
    | 'location_update'
    | 'status_change'
    | 'custody_change'
    | 'maintenance'
    | 'lost_found';

  @Column({ type: 'varchar', length: 160, nullable: true })
  fromValue: string | null;

  @Column({ type: 'varchar', length: 160, nullable: true })
  toValue: string | null;

  @Column({ type: 'double precision', nullable: true })
  latitude: number | null;

  @Column({ type: 'double precision', nullable: true })
  longitude: number | null;

  @Column({ type: 'varchar', length: 120, nullable: true })
  locationLabel: string | null;

  @Column({ type: 'varchar', length: 200, nullable: true })
  notes: string | null;

  @Column({ type: 'uuid', nullable: true })
  actorUserId: string | null;

  @ManyToOne(() => User, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'actorUserId' })
  actor: User | null;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;
}
