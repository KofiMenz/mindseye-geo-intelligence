import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { NavEdge, NavEdgeType } from '../../database/entities/nav-edge.entity';
import { Space } from '../../database/entities/space.entity';
import { Floor } from '../../database/entities/floor.entity';
import { Building } from '../../database/entities/building.entity';
import { Facility } from '../../database/entities/facility.entity';
import { CreateNavEdgeDto } from './navigation.dto';

interface NavNode {
  spaceId: string;
  name: string;
  spaceType: string;
  floorLevel: number | null;
  floorName: string | null;
  buildingName: string | null;
}

interface RouteStep {
  instruction: string;
  spaceId: string;
  spaceName: string;
  edgeType: NavEdgeType | 'start' | 'arrive';
  distanceMeters: number;
}

const EDGE_INSTRUCTION: Record<NavEdgeType, string> = {
  walk: 'Continue straight',
  door: 'Go through the doorway',
  elevator: 'Take the elevator',
  escalator: 'Take the escalator',
  stairs: 'Take the stairs',
  entrance: 'Enter through the main entrance',
  exit: 'Exit the building',
};

@Injectable()
export class NavigationService {
  constructor(
    @InjectRepository(NavEdge) private readonly edges: Repository<NavEdge>,
    @InjectRepository(Space) private readonly spaces: Repository<Space>,
    @InjectRepository(Floor) private readonly floors: Repository<Floor>,
    @InjectRepository(Building) private readonly buildings: Repository<Building>,
    @InjectRepository(Facility) private readonly facilities: Repository<Facility>,
  ) {}

  // ── Edge CRUD ─────────────────────────────────────────────
  findEdges(orgId: string, facilityId?: string) {
    const qb = this.edges
      .createQueryBuilder('e')
      .innerJoinAndSelect('e.fromSpace', 'fs')
      .innerJoinAndSelect('e.toSpace', 'ts')
      .innerJoinAndSelect('fs.floor', 'ff')
      .innerJoinAndSelect('ts.floor', 'tf')
      .where('e."orgId" = :orgId', { orgId })
      .andWhere('e."isActive" = true');
    if (facilityId) {
      qb.andWhere('(ff."buildingId" IN (SELECT b.id FROM buildings b JOIN facilities f ON f.id = b."facilityId" WHERE f.id = :facilityId) OR tf."buildingId" IN (SELECT b.id FROM buildings b JOIN facilities f ON f.id = b."facilityId" WHERE f.id = :facilityId))', { facilityId });
    }
    return qb.getMany();
  }

  async createEdge(orgId: string, dto: CreateNavEdgeDto) {
    if (dto.fromSpaceId === dto.toSpaceId) {
      throw new BadRequestException('fromSpaceId and toSpaceId must differ');
    }
    const found = await this.spaces.find({
      where: { id: In([dto.fromSpaceId, dto.toSpaceId]), orgId },
    });
    if (found.length !== 2) throw new NotFoundException('One or both spaces not found');
    const edge = this.edges.create({
      orgId,
      fromSpaceId: dto.fromSpaceId,
      toSpaceId: dto.toSpaceId,
      edgeType: dto.edgeType ?? 'walk',
      weightMeters: dto.weightMeters ?? null,
      bidirectional: dto.bidirectional ?? true,
    });
    return this.edges.save(edge);
  }

  async deleteEdge(orgId: string, id: string) {
    const edge = await this.edges.findOne({ where: { id, orgId } });
    if (!edge) throw new NotFoundException('Edge not found');
    await this.edges.remove(edge);
    return { success: true };
  }

  // ── Routing ───────────────────────────────────────────────
  /** Dijkstra over the tenant's nav graph. */
  async route(orgId: string, fromSpaceId: string, toSpaceId: string) {
    if (fromSpaceId === toSpaceId) {
      throw new BadRequestException('Origin and destination are the same');
    }

    const edges = await this.edges.find({ where: { orgId, isActive: true } });
    const adjacency = new Map<string, Array<{ to: string; edge: NavEdge }>>();
    for (const e of edges) {
      const w = e.weightMeters ?? 10;
      if (!adjacency.has(e.fromSpaceId)) adjacency.set(e.fromSpaceId, []);
      adjacency.get(e.fromSpaceId)!.push({ to: e.toSpaceId, edge: e });
      if (e.bidirectional) {
        if (!adjacency.has(e.toSpaceId)) adjacency.set(e.toSpaceId, []);
        adjacency.get(e.toSpaceId)!.push({ to: e.fromSpaceId, edge: e });
      }
    }

    // Dijkstra
    const dist = new Map<string, number>();
    const prev = new Map<string, { spaceId: string; edge: NavEdge }>();
    const visited = new Set<string>();
    dist.set(fromSpaceId, 0);

    while (true) {
      let current: string | null = null;
      let best = Infinity;
      for (const [id, d] of dist) {
        if (!visited.has(id) && d < best) {
          best = d;
          current = id;
        }
      }
      if (current === null) break;
      if (current === toSpaceId) break;
      visited.add(current);

      for (const { to, edge } of adjacency.get(current) ?? []) {
        if (visited.has(to)) continue;
        const w = edge.weightMeters ?? 10;
        const nd = best + w;
        if (nd < (dist.get(to) ?? Infinity)) {
          dist.set(to, nd);
          prev.set(to, { spaceId: current, edge });
        }
      }
    }

    if (!dist.has(toSpaceId)) {
      throw new NotFoundException(
        'No route found — the navigation graph is not fully connected',
      );
    }

    // Reconstruct path
    const spaceIds: string[] = [toSpaceId];
    const edgeByStep: NavEdge[] = [];
    let cursor = toSpaceId;
    while (cursor !== fromSpaceId) {
      const p = prev.get(cursor);
      if (!p) break;
      edgeByStep.unshift(p.edge);
      spaceIds.unshift(p.spaceId);
      cursor = p.spaceId;
    }

    const nodes = await this.loadNodes(orgId, [...new Set(spaceIds)]);
    const steps: RouteStep[] = [];
    steps.push({
      instruction: `Start at ${nodes.get(fromSpaceId)?.name ?? 'origin'}`,
      spaceId: fromSpaceId,
      spaceName: nodes.get(fromSpaceId)?.name ?? '',
      edgeType: 'start',
      distanceMeters: 0,
    });
    edgeByStep.forEach((edge, i) => {
      const targetId = spaceIds[i + 1];
      const target = nodes.get(targetId);
      steps.push({
        instruction: `${EDGE_INSTRUCTION[edge.edgeType] ?? 'Continue'} → ${target?.name ?? 'next space'}`,
        spaceId: targetId,
        spaceName: target?.name ?? '',
        edgeType: edge.edgeType,
        distanceMeters: edge.weightMeters ?? 10,
      });
    });
    steps.push({
      instruction: `Arrive at ${nodes.get(toSpaceId)?.name ?? 'destination'}`,
      spaceId: toSpaceId,
      spaceName: nodes.get(toSpaceId)?.name ?? '',
      edgeType: 'arrive',
      distanceMeters: 0,
    });

    const total = dist.get(toSpaceId) ?? 0;
    return {
      fromSpaceId,
      toSpaceId,
      totalDistanceMeters: Math.round(total * 10) / 10,
      steps,
      nodeCount: spaceIds.length,
    };
  }

  /** Simple outdoor route: haversine distance + bearing between two points. */
  outdoorRoute(fromLat: number, fromLng: number, toLat: number, toLng: number) {
    const R = 6371000;
    const toRad = (d: number) => (d * Math.PI) / 180;
    const dLat = toRad(toLat - fromLat);
    const dLng = toRad(toLng - fromLng);
    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos(toRad(fromLat)) * Math.cos(toRad(toLat)) * Math.sin(dLng / 2) ** 2;
    const distance = R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    const bearing =
      (Math.atan2(
        Math.sin(dLng) * Math.cos(toRad(toLat)),
        Math.cos(toRad(fromLat)) * Math.sin(toRad(toLat)) -
          Math.sin(toRad(fromLat)) * Math.cos(toRad(toLat)) * Math.cos(dLng),
      ) * 180) /
      Math.PI;
    return {
      distanceMeters: Math.round(distance),
      bearingDegrees: Math.round(((bearing + 360) % 360) * 10) / 10,
      note: 'Direct-distance estimate. Road-network routing requires a mapping provider integration (Phase 11 enterprise APIs).',
    };
  }

  /** List navigable spaces for a facility (for route planners). */
  async listSpaces(orgId: string, facilityId: string) {
    const facility = await this.facilities.findOne({
      where: { id: facilityId, orgId },
      relations: { buildings: { floors: { spaces: true } } },
    });
    if (!facility) throw new NotFoundException('Facility not found');
    const out: NavNode[] = [];
    for (const b of facility.buildings ?? []) {
      for (const f of b.floors ?? []) {
        for (const s of f.spaces ?? []) {
          if (!s.isActive) continue;
          out.push({
            spaceId: s.id,
            name: s.name,
            spaceType: s.spaceType,
            floorLevel: f.level,
            floorName: f.name,
            buildingName: b.name,
          });
        }
      }
    }
    return out;
  }

  private async loadNodes(orgId: string, spaceIds: string[]) {
    const spaces = await this.spaces.find({
      where: { id: In(spaceIds), orgId },
      relations: { floor: { building: true } },
    });
    const map = new Map<string, NavNode>();
    for (const s of spaces) {
      map.set(s.id, {
        spaceId: s.id,
        name: s.name,
        spaceType: s.spaceType,
        floorLevel: s.floor?.level ?? null,
        floorName: s.floor?.name ?? null,
        buildingName: s.floor?.building?.name ?? null,
      });
    }
    return map;
  }
}
