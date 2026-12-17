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
import { ParkingSession } from './parking-session.entity';

/**
 * Payment record for a parking session (or future bookings/ads).
 * `provider` identifies the gateway; 'manual' is used for cash/attendant
 * payments. Real gateway integrations (Paystack, Stripe, MTN MoMo) are
 * Phase 11 — records here are provider-agnostic and auditable.
 */
@Entity('payments')
@Index(['orgId', 'createdAt'])
export class Payment {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index()
  @Column({ type: 'uuid' })
  orgId: string;

  @ManyToOne(() => Organisation, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'orgId' })
  org: Organisation;

  @Index()
  @Column({ type: 'uuid', nullable: true })
  sessionId: string | null;

  @ManyToOne(() => ParkingSession, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'sessionId' })
  session: ParkingSession | null;

  @Column({ type: 'varchar', length: 30 })
  provider: string; // 'manual' | 'paystack' | 'stripe' | 'mtn_momo'

  @Column({ type: 'double precision' })
  amount: number;

  @Column({ type: 'varchar', length: 3, default: 'GHS' })
  currency: string;

  @Column({ type: 'varchar', length: 20, default: 'pending' })
  status: 'pending' | 'succeeded' | 'failed' | 'refunded';

  @Index()
  @Column({ type: 'varchar', length: 120 })
  reference: string;

  @Column({ type: 'jsonb', nullable: true })
  metadata: Record<string, unknown> | null;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;
}
