import { Permission, RoleName } from '@mindseye/shared';

export interface JwtPayload {
  sub: string; // user id
  orgId: string | null;
  role: RoleName;
  permissions: Permission[];
  type: 'access' | 'refresh';
}

export interface AuthenticatedUser {
  id: string;
  orgId: string | null;
  role: RoleName;
  permissions: Permission[];
  email: string;
}
