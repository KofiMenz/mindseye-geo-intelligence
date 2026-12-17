import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  Promotion,
  PromotionEvent,
} from '../../database/entities/promotion.entity';
import { GeofenceZone } from '../../database/entities/geofence-zone.entity';
import { ConsentRecord } from '../../database/entities/consent-record.entity';
import {
  CreatePromotionDto,
  RecordPromotionEventDto,
  ServePromotionsQuery,
  UpdatePromotionDto,
} from './promotions.dto';

function haversineMeters(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
): number {
  const R = 6_371_000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

@Injectable()
export class PromotionsService {
  constructor(
    @InjectRepository(Promotion)
    private readonly promotions: Repository<Promotion>,
    @InjectRepository(PromotionEvent)
    private readonly events: Repository<PromotionEvent>,
    @InjectRepository(GeofenceZone)
    private readonly zones: Repository<GeofenceZone>,
    @InjectRepository(ConsentRecord)
    private readonly consents: Repository<ConsentRecord>,
  ) {}

  list(orgId: string, facilityId?: string, status?: string) {
    return this.promotions.find({
      where: {
        orgId,
        ...(facilityId ? { facilityId } : {}),
        ...(status ? { status: status as never } : {}),
      },
      relations: { facility: true, zone: true },
      order: { createdAt: 'DESC' },
    });
  }

  async create(orgId: string, dto: CreatePromotionDto) {
    if (new Date(dto.endsAt) <= new Date(dto.startsAt)) {
      throw new BadRequestException('endsAt must be after startsAt');
    }
    return this.promotions.save(
      this.promotions.create({
        orgId,
        facilityId: dto.facilityId ?? null,
        zoneId: dto.zoneId ?? null,
        title: dto.title,
        body: dto.body ?? null,
        ctaLabel: dto.ctaLabel ?? null,
        ctaUrl: dto.ctaUrl ?? null,
        audience: dto.audience ?? 'consented',
        status: 'draft',
        startsAt: new Date(dto.startsAt),
        endsAt: new Date(dto.endsAt),
      }),
    );
  }

  async update(orgId: string, id: string, dto: UpdatePromotionDto) {
    const promo = await this.promotions.findOne({ where: { id, orgId } });
    if (!promo) throw new NotFoundException('Promotion not found');
    if (dto.status === 'active') {
      const now = new Date();
      if (promo.startsAt > now) {
        throw new BadRequestException('Cannot activate before startsAt');
      }
      if (promo.endsAt <= now) {
        throw new BadRequestException('Cannot activate an expired promotion');
      }
    }
    Object.assign(promo, {
      ...(dto.title !== undefined ? { title: dto.title } : {}),
      ...(dto.body !== undefined ? { body: dto.body } : {}),
      ...(dto.ctaLabel !== undefined ? { ctaLabel: dto.ctaLabel } : {}),
      ...(dto.ctaUrl !== undefined ? { ctaUrl: dto.ctaUrl } : {}),
      ...(dto.audience !== undefined ? { audience: dto.audience } : {}),
      ...(dto.status !== undefined ? { status: dto.status } : {}),
      ...(dto.startsAt !== undefined ? { startsAt: new Date(dto.startsAt) } : {}),
      ...(dto.endsAt !== undefined ? { endsAt: new Date(dto.endsAt) } : {}),
    });
    return this.promotions.save(promo);
  }

  /** Latest 'marketing' consent decision for a subject (userId). */
  private async hasMarketingConsent(subjectRef: string): Promise<boolean> {
    const latest = await this.consents.findOne({
      where: { userId: subjectRef, purpose: 'marketing' },
      order: { createdAt: 'DESC' },
    });
    return latest?.granted === true;
  }

  /**
   * Serve active promotions relevant to a subject's current context.
   * Zone-targeted promos require a position fix inside the zone radius;
   * 'consented' audience promos require a granted marketing consent record.
   */
  async serve(orgId: string, subjectRef: string, q: ServePromotionsQuery) {
    const now = new Date();
    const candidates = await this.promotions.find({
      where: {
        orgId,
        status: 'active' as never,
      },
      relations: { zone: true },
      order: { createdAt: 'DESC' },
    });

    const live = candidates.filter(
      (p) => p.startsAt <= now && p.endsAt > now,
    );

    const consentCache = new Map<string, boolean>();
    const allowed: Promotion[] = [];
    for (const p of live) {
      if (q.facilityId && p.facilityId && p.facilityId !== q.facilityId) continue;
      if (!q.facilityId && p.facilityId) continue;

      if (p.zoneId) {
        // Zone-targeted: subject must be inside (or we can't verify → skip).
        if (q.latitude === undefined || q.longitude === undefined) continue;
        const zone = p.zone ?? (await this.zones.findOne({ where: { id: p.zoneId } }));
        if (!zone?.centerLatitude || !zone.centerLongitude || !zone.radiusMeters) continue;
        const dist = haversineMeters(
          q.latitude,
          q.longitude,
          zone.centerLatitude,
          zone.centerLongitude,
        );
        if (dist > zone.radiusMeters) continue;
      }

      if (p.audience === 'consented') {
        if (!consentCache.has(subjectRef)) {
          consentCache.set(subjectRef, await this.hasMarketingConsent(subjectRef));
        }
        if (!consentCache.get(subjectRef)) continue;
      }
      allowed.push(p);
    }
    return allowed;
  }

  /** Record an impression/click/redeem event (consent re-checked). */
  async recordEvent(
    orgId: string,
    promotionId: string,
    subjectRef: string,
    dto: RecordPromotionEventDto,
  ) {
    const promo = await this.promotions.findOne({ where: { id: promotionId, orgId } });
    if (!promo) throw new NotFoundException('Promotion not found');
    if (promo.status !== 'active') {
      throw new BadRequestException('Promotion is not active');
    }
    const now = new Date();
    if (promo.startsAt > now || promo.endsAt <= now) {
      throw new BadRequestException('Promotion is outside its active window');
    }
    if (promo.audience === 'consented' && !(await this.hasMarketingConsent(subjectRef))) {
      throw new BadRequestException('Marketing consent required');
    }
    return this.events.save(
      this.events.create({
        orgId,
        promotionId,
        subjectRef,
        type: dto.type,
        latitude: dto.latitude ?? null,
        longitude: dto.longitude ?? null,
        occurredAt: now,
      }),
    );
  }

  /** Per-promotion event counts for the command centre. */
  async stats(orgId: string, promotionId: string) {
    const promo = await this.promotions.findOne({ where: { id: promotionId, orgId } });
    if (!promo) throw new NotFoundException('Promotion not found');
    const rows = await this.events
      .createQueryBuilder('e')
      .select('e.type', 'type')
      .addSelect('COUNT(*)', 'count')
      .where('e."orgId" = :orgId AND e."promotionId" = :promotionId', { orgId, promotionId })
      .groupBy('e.type')
      .getRawMany<{ type: string; count: string }>();
    return Object.fromEntries(rows.map((r) => [r.type, Number(r.count)]));
  }
}
