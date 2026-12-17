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
import { Space } from './space.entity';

export const NAV_EDGE_TYPES = [
  'walk',
  'door',
  'elevator',
  'escalator',
  'stairs',
  'entrance',
  'exit',
] as const;
export type NavEdgeType = (typeof NAV_EDGE_TYPES)[number];

/**
 * Directed (or bidirectional) traversable connection between two spaces.
 * Vertical transitions (elevator/escalator/stairs) link spaces on different
 * floors; the router emits "take the elevator" style instructions from
 * edgeType.
 */
@Entity('nav_edges')
export class NavEdge {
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
  fromSpaceId: string;

  @ManyToOne(() => Space, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'fromSpaceId' })
  fromSpace: Space;

  @Index()
  @Column({ type: 'uuid' })
  toSpaceId: string;

  @ManyToOne(() => Space, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'toSpaceId' })
  toSpace: Space;

  @Column({ type: 'varchar', length: 20, default: 'walk' })
  edgeType: NavEdgeType;

  /** Traversal cost in metres (defaults to 10 when unset). */
  @Column({ type: 'double precision', nullable: true })
  weightMeters: number | null;

  @Column({ type: 'boolean', default: true })
  bidirectional: boolean;

  @Column({ type: 'boolean', default: true })
  isActive: boolean;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;
}
