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

/**
 * Enterprise API key. Only the SHA-256 hash is stored; the plaintext key is
 * returned exactly once at creation/rotation time.
 */
@Entity('api_keys')
@Index(['keyHash'], { unique: true })
export class ApiKey {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index()
  @Column({ type: 'uuid' })
  orgId: string;

  @ManyToOne(() => Organisation, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'orgId' })
  org: Organisation;

  @Column({ type: 'varchar', length: 120 })
  name: string;

  /** First characters of the key, safe to display (e.g. "mse_live_a1b2"). */
  @Column({ type: 'varchar', length: 24 })
  prefix: string;

  @Column({ type: 'varchar', length: 64 })
  keyHash: string;

  /** Scopes the key may exercise, e.g. ["analytics:read", "geofences:read"]. */
  @Column({ type: 'jsonb', default: () => "'[]'::jsonb" })
  scopes: string[];

  @Column({ type: 'timestamptz', nullable: true })
  lastUsedAt: Date | null;

  @Column({ type: 'timestamptz', nullable: true })
  expiresAt: Date | null;

  @Column({ type: 'timestamptz', nullable: true })
  revokedAt: Date | null;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;
}
