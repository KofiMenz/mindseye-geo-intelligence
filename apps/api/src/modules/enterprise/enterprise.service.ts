import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { createHash, randomBytes } from 'crypto';
import { Repository } from 'typeorm';
import { ApiKey } from '../../database/entities/api-key.entity';
import { PERMISSIONS } from '@mindseye/shared';
import { Organisation } from '../../database/entities/organisation.entity';
import { SubscriptionPlan } from '../../database/entities/billing.entity';
import { Subscription } from '../../database/entities/billing.entity';

const KEY_PREFIX = 'mse_live_';

function hashKey(key: string): string {
  return createHash('sha256').update(key).digest('hex');
}

export interface ResolvedApiKey {
  keyId: string;
  orgId: string;
  scopes: string[];
}

@Injectable()
export class EnterpriseService {
  constructor(
    @InjectRepository(ApiKey)
    private readonly keys: Repository<ApiKey>,
    @InjectRepository(Organisation)
    private readonly orgs: Repository<Organisation>,
    @InjectRepository(Subscription)
    private readonly subscriptions: Repository<Subscription>,
    @InjectRepository(SubscriptionPlan)
    private readonly plans: Repository<SubscriptionPlan>,
  ) {}

  private generateKey(): string {
    return `${KEY_PREFIX}${randomBytes(24).toString('base64url')}`;
  }

  async listKeys(orgId: string) {
    const rows = await this.keys.find({
      where: { orgId },
      order: { createdAt: 'DESC' },
    });
    // Never expose hashes.
    return rows.map(({ keyHash: _h, ...rest }) => rest);
  }

  async createKey(orgId: string, name: string, scopes: string[], expiresInDays?: number) {
    const invalid = scopes.filter((s) => !(PERMISSIONS as readonly string[]).includes(s));
    if (invalid.length) {
      throw new BadRequestException(`Unknown scopes: ${invalid.join(', ')}`);
    }
    const key = this.generateKey();
    const saved = await this.keys.save(
      this.keys.create({
        orgId,
        name,
        prefix: key.slice(0, 16),
        keyHash: hashKey(key),
        scopes,
        expiresAt: expiresInDays
          ? new Date(Date.now() + expiresInDays * 86_400_000)
          : null,
      }),
    );
    // Plaintext is returned once — only the hash is persisted.
    return { ...saved, keyHash: undefined, key };
  }

  async revokeKey(orgId: string, id: string) {
    const key = await this.keys.findOne({ where: { id, orgId } });
    if (!key) throw new NotFoundException('API key not found');
    if (!key.revokedAt) {
      await this.keys.update(id, { revokedAt: new Date() });
    }
    return { revoked: true };
  }

  async rotateKey(orgId: string, id: string) {
    const key = await this.keys.findOne({ where: { id, orgId } });
    if (!key) throw new NotFoundException('API key not found');
    const newKey = this.generateKey();
    await this.keys.update(id, {
      keyHash: hashKey(newKey),
      prefix: newKey.slice(0, 16),
      revokedAt: null,
      lastUsedAt: null,
    });
    return { id, key: newKey, rotated: true };
  }

  /** Resolve a plaintext `x-api-key` header to its org + scopes. */
  async resolveKey(plaintext: string): Promise<ResolvedApiKey | null> {
    const row = await this.keys.findOne({ where: { keyHash: hashKey(plaintext) } });
    if (!row || row.revokedAt) return null;
    if (row.expiresAt && row.expiresAt < new Date()) return null;
    await this.keys.update(row.id, { lastUsedAt: new Date() });
    return { keyId: row.id, orgId: row.orgId, scopes: row.scopes };
  }

  /** Enterprise introspection endpoint — works with x-api-key auth only. */
  async whoami(resolved: ResolvedApiKey) {
    const [org, sub] = await Promise.all([
      this.orgs.findOne({ where: { id: resolved.orgId } }),
      this.subscriptions.findOne({
        where: { orgId: resolved.orgId },
        relations: { plan: true },
        order: { createdAt: 'DESC' },
      }),
    ]);
    if (!org) throw new NotFoundException('Organisation not found');
    return {
      organisation: { id: org.id, name: org.name, slug: org.slug },
      apiKey: { id: resolved.keyId, scopes: resolved.scopes },
      plan: sub?.plan
        ? { code: sub.plan.code, name: sub.plan.name, status: sub.status }
        : null,
    };
  }
}
