import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AuditLog } from '../../database/entities/audit-log.entity';
import { AuthenticatedUser } from '../../common/types/authenticated-user';

export interface AuditEntry {
  action: string;
  entityType?: string;
  entityId?: string;
  metadata?: Record<string, unknown>;
  ip?: string;
  userAgent?: string;
}

@Injectable()
export class AuditService {
  constructor(
    @InjectRepository(AuditLog)
    private readonly repo: Repository<AuditLog>,
  ) {}

  async log(entry: AuditEntry, user?: AuthenticatedUser | null) {
    const log = this.repo.create({
      orgId: user?.orgId ?? null,
      userId: user?.id ?? null,
      action: entry.action,
      entityType: entry.entityType ?? null,
      entityId: entry.entityId ?? null,
      metadata: entry.metadata ?? null,
      ip: entry.ip ?? null,
      userAgent: entry.userAgent ?? null,
    });
    await this.repo.save(log);
  }

  findAll(orgId: string, query: { take?: number; skip?: number }) {
    return this.repo.find({
      where: { orgId },
      order: { createdAt: 'DESC' },
      take: Math.min(query.take ?? 50, 200),
      skip: query.skip ?? 0,
    });
  }
}
