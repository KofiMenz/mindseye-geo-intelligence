import { SetMetadata } from '@nestjs/common';
import { Permission } from '@mindseye/shared';

export const PERMISSIONS_KEY = 'required_permissions';
export const RequirePermissions = (...permissions: Permission[]) =>
  SetMetadata(PERMISSIONS_KEY, permissions);
