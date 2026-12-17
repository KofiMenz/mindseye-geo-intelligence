import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';

/**
 * Tracks each subject's current zone memberships in Redis so the geofence
 * worker can detect enter/exit transitions. Keys expire after 24h of silence.
 */
@Injectable()
export class PresenceService implements OnModuleDestroy {
  private readonly redis: Redis;

  constructor(config: ConfigService) {
    const url = config.get<string>('app.redisUrl') ?? 'redis://localhost:6379';
    this.redis = new Redis(url, { maxRetriesPerRequest: null });
  }

  private key(orgId: string, subjectId: string) {
    return `presence:${orgId}:${subjectId}`;
  }

  async currentZones(orgId: string, subjectId: string): Promise<Set<string>> {
    const members = await this.redis.smembers(this.key(orgId, subjectId));
    return new Set(members);
  }

  /** Replace the subject's zone set; returns {entered, exited} zone ids. */
  async transition(
    orgId: string,
    subjectId: string,
    nextZoneIds: string[],
  ): Promise<{ entered: string[]; exited: string[] }> {
    const key = this.key(orgId, subjectId);
    const previous = await this.currentZones(orgId, subjectId);
    const next = new Set(nextZoneIds);

    const entered = [...next].filter((z) => !previous.has(z));
    const exited = [...previous].filter((z) => !next.has(z));

    const multi = this.redis.multi();
    multi.del(key);
    if (next.size) {
      multi.sadd(key, ...nextZoneIds);
      multi.expire(key, 60 * 60 * 24);
    }
    await multi.exec();
    return { entered, exited };
  }

  async onModuleDestroy() {
    await this.redis.quit();
  }
}
