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

export const VISITOR_STATUSES = [
  'expected',
  'checked_in',
  'checked_out',
  'cancelled',
] as const;
export type VisitorStatus = (typeof VISITOR_STATUSES)[number];

@Entity('visitors')
@Index(['orgId', 'status'])
@Index(['orgId', 'facilityId'])
export class Visitor {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index()
  @Column({ type: 'uuid' })
  orgId: string;

  @ManyToOne(() => Organisation, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'orgId' })
  org: Organisation;

  /** Null = organisation-wide pre-registration not tied to one facility. */
  @Column({ type: 'uuid', nullable: true })
  facilityId: string | null;

  @ManyToOne(() => Facility, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'facilityId' })
  facility: Facility | null;

  @Column({ type: 'varchar', length: 200 })
  fullName: string;

  @Column({ type: 'varchar', length: 30 })
  phone: string;

  @Column({ type: 'varchar', length: 200, nullable: true })
  email: string | null;

  @Column({ type: 'varchar', length: 40, nullable: true })
  idType: string | null; // e.g. ghana_card, passport, voter_id

  @Column({ type: 'varchar', length: 80, nullable: true })
  idNumber: string | null;

  @Column({ type: 'varchar', length: 200, nullable: true })
  hostName: string | null;

  @Column({ type: 'uuid', nullable: true })
  hostUserId: string | null;

  @ManyToOne(() => User, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'hostUserId' })
  host: User | null;

  @Column({ type: 'varchar', length: 200, nullable: true })
  purpose: string | null;

  @Column({ type: 'varchar', length: 20, default: 'expected' })
  status: VisitorStatus;

  /** QR credential scanned at check-in points. */
  @Index({ unique: true })
  @Column({ type: 'varchar', length: 80 })
  qrToken: string;

  @Column({ type: 'timestamptz', nullable: true })
  expectedAt: Date | null;

  @Column({ type: 'timestamptz', nullable: true })
  checkedInAt: Date | null;

  @Column({ type: 'timestamptz', nullable: true })
  checkedOutAt: Date | null;

  @Column({ type: 'varchar', length: 20, nullable: true })
  checkInMethod: string | null; // qr | manual | app

  @Column({ type: 'uuid', nullable: true })
  checkedInByUserId: string | null;

  /** Act 843: visitor acknowledged privacy notice. */
  @Column({ type: 'boolean', default: false })
  privacyConsent: boolean;

  @Column({ type: 'uuid', nullable: true })
  createdByUserId: string | null;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;
}
