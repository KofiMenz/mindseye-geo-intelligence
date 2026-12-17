import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Asset, AssetEvent } from '../../database/entities/asset.entity';
import { Facility } from '../../database/entities/facility.entity';
import { User } from '../../database/entities/user.entity';
import { AuthenticatedUser } from '../../common/types/authenticated-user';
import {
  ChangeStatusDto,
  CreateAssetDto,
  ReportLocationDto,
  SetCustodianDto,
  UpdateAssetDto,
} from './assets.dto';

@Injectable()
export class AssetsService {
  constructor(
    @InjectRepository(Asset) private readonly assets: Repository<Asset>,
    @InjectRepository(AssetEvent) private readonly events: Repository<AssetEvent>,
    @InjectRepository(Facility) private readonly facilities: Repository<Facility>,
    @InjectRepository(User) private readonly users: Repository<User>,
  ) {}

  async create(orgId: string, actor: AuthenticatedUser, dto: CreateAssetDto) {
    await this.assertFacility(orgId, dto.facilityId);
    const dup = await this.assets.findOne({
      where: { orgId, assetTag: dto.assetTag },
    });
    if (dup) throw new BadRequestException('Asset tag already in use');

    const asset = this.assets.create({
      orgId,
      facilityId: dto.facilityId,
      name: dto.name,
      assetTag: dto.assetTag,
      category: dto.category ?? 'other',
      description: dto.description ?? null,
      status: 'active',
      custodianUserId: dto.custodianUserId ?? null,
      spaceId: dto.spaceId ?? null,
      lastLatitude: dto.lastLatitude ?? null,
      lastLongitude: dto.lastLongitude ?? null,
      lastLocationLabel: dto.lastLocationLabel ?? null,
      lastSeenAt: dto.lastLatitude != null ? new Date() : null,
    });
    const saved = await this.assets.save(asset);
    await this.recordEvent(orgId, saved.id, 'registered', actor.id, {
      toValue: dto.assetTag,
      latitude: dto.lastLatitude,
      longitude: dto.lastLongitude,
      locationLabel: dto.lastLocationLabel,
    });
    return saved;
  }

  findAll(
    orgId: string,
    filters: { facilityId?: string; status?: string; category?: string; q?: string; take?: number },
  ) {
    const qb = this.assets
      .createQueryBuilder('a')
      .leftJoinAndSelect('a.facility', 'facility')
      .leftJoinAndSelect('a.custodian', 'custodian')
      .leftJoinAndSelect('a.space', 'space')
      .where('a."orgId" = :orgId', { orgId })
      .orderBy('a."createdAt"', 'DESC');
    if (filters.facilityId) qb.andWhere('a."facilityId" = :fid', { fid: filters.facilityId });
    if (filters.status) qb.andWhere('a.status = :st', { st: filters.status });
    if (filters.category) qb.andWhere('a.category = :cat', { cat: filters.category });
    if (filters.q) {
      qb.andWhere('(a.name ILIKE :q OR a."assetTag" ILIKE :q)', { q: `%${filters.q}%` });
    }
    return qb.getMany().then((rows) => rows.slice(0, Math.min(filters.take ?? 100, 500)));
  }

  async findOne(orgId: string, id: string) {
    const asset = await this.assets.findOne({
      where: { id, orgId },
      relations: { facility: true, custodian: true, space: true },
    });
    if (!asset) throw new NotFoundException('Asset not found');
    return asset;
  }

  async update(orgId: string, id: string, dto: UpdateAssetDto) {
    const asset = await this.findOne(orgId, id);
    const previousCustodian = asset.custodianUserId;

    if (dto.name !== undefined) asset.name = dto.name;
    if (dto.category !== undefined) asset.category = dto.category;
    if (dto.description !== undefined) asset.description = dto.description ?? null;
    if (dto.spaceId !== undefined) asset.spaceId = dto.spaceId;
    if (dto.custodianUserId !== undefined) {
      if (dto.custodianUserId) {
        const custodian = await this.users.findOne({
          where: { id: dto.custodianUserId, orgId },
        });
        if (!custodian) throw new NotFoundException('Custodian user not found');
      }
      asset.custodianUserId = dto.custodianUserId ?? null;
    }

    const saved = await this.assets.save(asset);
    if (previousCustodian !== saved.custodianUserId) {
      await this.recordEvent(orgId, id, 'custody_change', null, {
        fromValue: previousCustodian,
        toValue: saved.custodianUserId,
      });
    }
    return saved;
  }

  /** Location ping (manual entry, BLE tag report, QR scan at a checkpoint). */
  async reportLocation(orgId: string, id: string, actor: AuthenticatedUser, dto: ReportLocationDto) {
    const asset = await this.findOne(orgId, id);
    if (dto.latitude !== undefined) asset.lastLatitude = dto.latitude;
    if (dto.longitude !== undefined) asset.lastLongitude = dto.longitude;
    if (dto.spaceId !== undefined) asset.spaceId = dto.spaceId;
    if (dto.locationLabel !== undefined) asset.lastLocationLabel = dto.locationLabel;
    if (dto.latitude != null || dto.longitude != null || dto.spaceId || dto.locationLabel) {
      asset.lastSeenAt = new Date();
    }
    const saved = await this.assets.save(asset);
    await this.recordEvent(orgId, id, 'location_update', actor.id, {
      latitude: dto.latitude,
      longitude: dto.longitude,
      locationLabel: dto.locationLabel,
      notes: dto.method ? `method:${dto.method}` : null,
    });
    return saved;
  }

  async changeStatus(orgId: string, id: string, actor: AuthenticatedUser, dto: ChangeStatusDto) {
    const asset = await this.findOne(orgId, id);
    const from = asset.status;
    if (from === dto.status) return asset;
    asset.status = dto.status;
    const saved = await this.assets.save(asset);
    const lostInvolved = from === 'lost' || dto.status === 'lost';
    await this.recordEvent(
      orgId,
      id,
      lostInvolved ? 'lost_found' : 'status_change',
      actor.id,
      { fromValue: from, toValue: dto.status, notes: dto.notes },
    );
    return saved;
  }

  async listEvents(orgId: string, id: string, take = 100) {
    await this.findOne(orgId, id);
    return this.events.find({
      where: { orgId, assetId: id },
      order: { createdAt: 'DESC' },
      take: Math.min(take, 500),
    });
  }

  private async recordEvent(
    orgId: string,
    assetId: string,
    type: AssetEvent['type'],
    actorId: string | null,
    extra: Partial<AssetEvent> = {},
  ) {
    await this.events.save(
      this.events.create({ orgId, assetId, type, actorUserId: actorId, ...extra }),
    );
  }

  private async assertFacility(orgId: string, facilityId: string) {
    const facility = await this.facilities.findOne({ where: { id: facilityId, orgId } });
    if (!facility) throw new NotFoundException('Facility not found');
    return facility;
  }
}
