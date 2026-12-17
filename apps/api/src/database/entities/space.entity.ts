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
import { Floor } from './floor.entity';

export const SPACE_TYPES = [
  'retail_unit',
  'restaurant',
  'office',
  'lobby',
  'corridor',
  'restroom',
  'parking_bay',
  'entrance',
  'elevator',
  'escalator',
  'storage',
  'loading_dock',
  'classroom',
  'ward',
  'exhibition_booth',
  'other',
] as const;
export type SpaceType = (typeof SPACE_TYPES)[number];

@Entity('spaces')
export class Space {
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
  floorId: string;

  @ManyToOne(() => Floor, (f) => f.spaces, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'floorId' })
  floor: Floor;

  @Column({ type: 'varchar', length: 160 })
  name: string;

  @Column({ type: 'varchar', length: 40 })
  spaceType: SpaceType;

  /** Floor-plan geometry in building-local coordinates (GeoJSON polygon/multipolygon). */
  @Column({ type: 'jsonb', nullable: true })
  geometryGeoJson: Record<string, unknown> | null;

  @Column({ type: 'double precision', nullable: true })
  areaSqm: number | null;

  @Column({ type: 'int', nullable: true })
  capacity: number | null;

  @Column({ type: 'boolean', default: true })
  isActive: boolean;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;
}
