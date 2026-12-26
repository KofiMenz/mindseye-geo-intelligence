import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { createHash } from 'crypto';
import { Repository } from 'typeorm';
import { Permission, RoleName } from '@mindseye/shared';
import { ApiKey } from '../../database/entities/api-key.entity';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator';
import { JwtPayload } from '../types/authenticated-user';
import { AuthenticatedUser } from '../types/authenticated-user';

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly jwt: JwtService,
    private readonly reflector: Reflector,
    @InjectRepository(ApiKey)
    private readonly apiKeys: Repository<ApiKey>,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;

    const request = context.switchToHttp().getRequest();
    const header: string | undefined = request.headers.authorization;

    // Enterprise machine auth: `x-api-key` header resolves to an org-scoped
    // principal whose permissions are the key's scopes.
    if (!header?.startsWith('Bearer ')) {
      const apiKey: string | undefined = request.headers['x-api-key'];
      if (apiKey) return this.authenticateApiKey(request, apiKey);
      throw new UnauthorizedException('Missing bearer token');
    }

    const token = header.slice(7);
    try {
      const payload = await this.jwt.verifyAsync<JwtPayload>(token);
      if (payload.type !== 'access') {
        throw new UnauthorizedException('Invalid token type');
      }
      const user: AuthenticatedUser = {
        id: payload.sub,
        orgId: payload.orgId,
        role: payload.role,
        permissions: payload.permissions ?? [],
        email: (payload as JwtPayload & { email?: string }).email ?? '',
      };
      request.user = user;
      return true;
    } catch {
      throw new UnauthorizedException('Invalid or expired token');
    }
  }

  private async authenticateApiKey(request: any, plaintext: string): Promise<boolean> {
    const keyHash = createHash('sha256').update(plaintext).digest('hex');
    const key = await this.apiKeys.findOne({ where: { keyHash } });
    const now = new Date();
    if (!key || key.revokedAt || (key.expiresAt && key.expiresAt < now)) {
      throw new UnauthorizedException('Invalid or revoked API key');
    }
    // Fire-and-forget last-used stamp.
    void this.apiKeys.update(key.id, { lastUsedAt: now }).catch(() => {});
    const user: AuthenticatedUser = {
      id: `apikey:${key.id}`,
      orgId: key.orgId,
      role: 'api_client' as RoleName,
      permissions: key.scopes as Permission[],
      email: '',
    };
    request.user = user;
    return true;
  }
}
