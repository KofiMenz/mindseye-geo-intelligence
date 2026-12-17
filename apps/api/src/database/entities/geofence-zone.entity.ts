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
import { GeofenceZoneType, ZoneAlertMode } from '@mindseye/shared';
import { Organisation } from './organisation.entity';
import { Facility } from './facility.entity';
import { Building } from './building.entity';
import { Floor } from './floor.entity';

/**
 * Geofence zone. Outdoor GPS zones are defined by a centre point + radius
 * (evaluated with PostGIS geography). Indoor zones (QR/BLE/Wi-Fi/UWB) anchor
 * to a floor/space and are triggered by beacon/scanner events in later phases.
 */
@Entity('geofence_zones')
export class GeofenceZone {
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
  buildingId: string | null;

  @ManyToOne(() => Building, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'buildingId' })
  building: Building | null;

  @Column({ type: 'uuid', nullable: true })
  floorId: string | null;

  @ManyToOne(() => Floor, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'floorId' })
  floor: Floor | null;

  @Column({ type: 'varchar', length: 160 })
  name: string;

  @Column({ type: 'varchar', length: 30 })
  zoneType: GeofenceZoneType;

  @Column({ type: 'varchar', length: 20, default: 'both' })
  alertMode: ZoneAlertMode;

  @Column({ type: 'boolean', default: true })
  isActive: boolean;

  // ── Outdoor GPS geometry (WGS84) ─────────────────────────
  @Column({ type: 'double precision', nullable: true })
  centerLatitude: number | null;

  @Column({ type: 'double precision', nullable: true })
  centerLongitude: number | null;

  @Column({ type: 'double precision', nullable: true })
  radiusMeters: number | null;

  /** Arbitrary polygon/multipolygon in WGS84 GeoJSON for complex outdoor zones. */
  @Column({ type: 'jsonb', nullable: true })
  polygonGeoJson: Record<string, unknown> | null;

  // ── Indoor positioning anchors ───────────────────────────
  /** QR code payload / beacon UUID / SSID or space reference for indoor zones. */
  @Column({ type: 'varchar', length: 255, nullable: true })
  anchorRef: string | null;

  @Column({ type: 'int', default: 0 })
  minDwellSeconds: number;

  /**
   * When set, entering this zone raises a security incident.
   * e.g. 'staff_only', 'badge_required', 'emergency_only'.
   */
  @Column({ type: 'varchar', length: 30, nullable: true })
  restrictedLevel: string | null;

  @Column({ type: 'varchar', length: 300, nullable: true })
  restrictionNote: string | null;

  @Column({ type: 'jsonb', nullable: true })
  metadata: Record<string, unknown> | null;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;
}
