import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Facility } from '../../database/entities/facility.entity';
import { Building } from '../../database/entities/building.entity';
import { Floor } from '../../database/entities/floor.entity';
import { Space } from '../../database/entities/space.entity';
import { BillingService } from '../billing/billing.service';
import {
  CreateBuildingDto,
  CreateFacilityDto,
  CreateFloorDto,
  CreateSpaceDto,
  UpdateBuildingDto,
  UpdateFacilityDto,
  UpdateFloorDto,
} from './facilities.dto';

@Injectable()
export class FacilitiesService {
  constructor(
    @InjectRepository(Facility) private readonly facilities: Repository<Facility>,
    @InjectRepository(Building) private readonly buildings: Repository<Building>,
    @InjectRepository(Floor) private readonly floors: Repository<Floor>,
    @InjectRepository(Space) private readonly spaces: Repository<Space>,
    private readonly billing: BillingService,
  ) {}

  // ── Facilities ────────────────────────────────────────────
  findAllFacilities(orgId: string) {
    return this.facilities.find({
      where: { orgId },
      relations: { buildings: true },
      order: { createdAt: 'DESC' },
    });
  }

  findFacility(orgId: string, id: string) {
    return this.facilities.findOne({
      where: { id, orgId },
      relations: { buildings: { floors: true } },
    });
  }

  async createFacility(orgId: string, dto: CreateFacilityDto) {
    await this.billing.assertCapacity(orgId, 'facilities');
    return this.facilities.save(this.facilities.create({ ...dto, orgId }));
  }

  async updateFacility(orgId: string, id: string, dto: UpdateFacilityDto) {
    const facility = await this.findFacility(orgId, id);
    if (!facility) throw new NotFoundException('Facility not found');
    Object.assign(facility, dto);
    return this.facilities.save(facility);
  }

  // ── Buildings ─────────────────────────────────────────────
  findBuildings(orgId: string, facilityId: string) {
    return this.buildings.find({
      where: { orgId, facilityId },
      relations: { floors: true },
      order: { createdAt: 'ASC' },
    });
  }

  async createBuilding(orgId: string, facilityId: string, dto: CreateBuildingDto) {
    await this.assertFacility(orgId, facilityId);
    return this.buildings.save(
      this.buildings.create({ ...dto, orgId, facilityId }),
    );
  }

  async updateBuilding(orgId: string, facilityId: string, id: string, dto: UpdateBuildingDto) {
    const building = await this.buildings.findOne({ where: { id, orgId, facilityId } });
    if (!building) throw new NotFoundException('Building not found');
    Object.assign(building, dto);
    return this.buildings.save(building);
  }

  // ── Floors ────────────────────────────────────────────────
  findFloors(orgId: string, buildingId: string) {
    return this.floors.find({
      where: { orgId, buildingId },
      order: { level: 'ASC' },
    });
  }

  async createFloor(orgId: string, buildingId: string, dto: CreateFloorDto) {
    const building = await this.buildings.findOne({ where: { id: buildingId, orgId } });
    if (!building) throw new NotFoundException('Building not found');
    return this.floors.save(
      this.floors.create({ ...dto, orgId, buildingId }),
    );
  }

  async updateFloor(orgId: string, buildingId: string, id: string, dto: UpdateFloorDto) {
    const floor = await this.floors.findOne({ where: { id, orgId, buildingId } });
    if (!floor) throw new NotFoundException('Floor not found');
    Object.assign(floor, dto);
    return this.floors.save(floor);
  }

  // ── Spaces ────────────────────────────────────────────────
  findSpaces(orgId: string, floorId: string) {
    return this.spaces.find({
      where: { orgId, floorId },
      order: { name: 'ASC' },
    });
  }

  async createSpace(orgId: string, floorId: string, dto: CreateSpaceDto) {
    const floor = await this.floors.findOne({
      where: { id: floorId, orgId },
      relations: { building: true },
    });
    if (!floor) throw new NotFoundException('Floor not found');
    return this.spaces.save(this.spaces.create({ ...dto, orgId, floorId }));
  }

  async createSpacesBulk(orgId: string, floorId: string, dtos: CreateSpaceDto[]) {
    const floor = await this.floors.findOne({ where: { id: floorId, orgId } });
    if (!floor) throw new NotFoundException('Floor not found');
    if (!dtos.length || dtos.length > 500) {
      throw new BadRequestException('Provide between 1 and 500 spaces');
    }
    return this.spaces.save(
      dtos.map((dto) => this.spaces.create({ ...dto, orgId, floorId })),
    );
  }

  async updateSpace(orgId: string, floorId: string, id: string, dto: Partial<CreateSpaceDto>) {
    const space = await this.spaces.findOne({ where: { id, orgId, floorId } });
    if (!space) throw new NotFoundException('Space not found');
    Object.assign(space, dto);
    return this.spaces.save(space);
  }

  private async assertFacility(orgId: string, facilityId: string) {
    const facility = await this.facilities.findOne({
      where: { id: facilityId, orgId },
    });
    if (!facility) throw new NotFoundException('Facility not found');
    return facility;
  }
}
