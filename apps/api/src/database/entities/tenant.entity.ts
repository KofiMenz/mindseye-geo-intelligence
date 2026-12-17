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

export const TENANT_STATUSES = [
  'pending',
  'active',
  'suspended',
  'vacant',
] as const;
export type TenantStatus = (typeof TENANT_STATUSES)[number];

export const TENANT_CATEGORIES = [
  'retail',
  'food_beverage',
  'services',
  'entertainment',
  'health',
  'education',
  'office',
  'other',
] as const;
export type TenantCategory = (typeof TENANT_CATEGORIES)[number];

@Entity('tenants')
@Index(['orgId', 'facilityId', 'status'])
export class Tenant {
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

  /** Optional mapped space (shop unit) on a floor plan. */
  @Column({ type: 'uuid', nullable: true })
  spaceId: string | null;

  @ManyToOne(() => Space, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'spaceId' })
  space: Space | null;

  @Column({ type: 'varchar', length: 200 })
  name: string;

  @Column({ type: 'varchar', length: 40, nullable: true })
  unitNumber: string | null;

  @Column({ type: 'varchar', length: 40, default: 'other' })
  category: TenantCategory;

  @Column({ type: 'varchar', length: 20, default: 'pending' })
  status: TenantStatus;

  @Column({ type: 'varchar', length: 160, nullable: true })
  contactName: string | null;

  @Column({ type: 'varchar', length: 30, nullable: true })
  contactPhone: string | null;

  @Column({ type: 'varchar', length: 200, nullable: true })
  contactEmail: string | null;

  @Column({ type: 'date', nullable: true })
  leaseStart: string | null;

  @Column({ type: 'date', nullable: true })
  leaseEnd: string | null;

  @Column({ type: 'numeric', precision: 12, scale: 2, nullable: true })
  monthlyRent: number | null;

  @Column({ type: 'varchar', length: 10, default: 'GHS' })
  currency: string;

  @Column({ type: 'text', nullable: true })
  notes: string | null;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;
}
