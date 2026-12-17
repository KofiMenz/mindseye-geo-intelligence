import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PermissionsGuard } from './permissions.guard';
import { PERMISSIONS_KEY } from '../decorators/permissions.decorator';

function ctxWithUser(user: unknown): ExecutionContext {
  return {
    getHandler: () => ({}),
    getClass: () => ({}),
    switchToHttp: () => ({
      getRequest: () => ({ user }),
    }),
  } as unknown as ExecutionContext;
}

describe('PermissionsGuard', () => {
  const reflector = {
    getAllAndOverride: jest.fn(),
  } as unknown as Reflector;
  const guard = new PermissionsGuard(reflector);

  beforeEach(() => jest.clearAllMocks());

  it('allows requests with no required permissions', () => {
    (reflector.getAllAndOverride as jest.Mock).mockReturnValue(undefined);
    expect(guard.canActivate(ctxWithUser(null))).toBe(true);
  });

  it('allows when user holds all required permissions', () => {
    (reflector.getAllAndOverride as jest.Mock).mockReturnValue(['facilities:read']);
    expect(
      guard.canActivate(
        ctxWithUser({ id: 'u1', permissions: ['facilities:read', 'facilities:write'] }),
      ),
    ).toBe(true);
  });

  it('rejects when a required permission is missing', () => {
    (reflector.getAllAndOverride as jest.Mock).mockReturnValue([
      'facilities:read',
      'geofences:write',
    ]);
    expect(() =>
      guard.canActivate(
        ctxWithUser({ id: 'u1', permissions: ['facilities:read'] }),
      ),
    ).toThrow(ForbiddenException);
  });
});
