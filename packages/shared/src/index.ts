export const BRAND = {
  name: 'MindsEYE Geo Intelligence',
  tagline: 'SEE SPACES. UNDERSTAND MOVEMENT. MANAGE INTELLIGENTLY.',
  owner: 'MindsEYE Cr8tive Ltd.',
  colors: {
    midnightNavy: '#071B33',
    geoBlue: '#0879D1',
    intelligenceTeal: '#16B89A',
    cloudWhite: '#F5F7FA',
  },
} as const;

export type RoleName =
  | 'org_admin'
  | 'org_manager'
  | 'facility_manager'
  | 'security_officer'
  | 'analyst'
  | 'staff'
  | 'visitor'
  | 'platform_admin';

export const PERMISSIONS = [
  'org:read',
  'org:update',
  'org:delete',
  'users:read',
  'users:write',
  'users:invite',
  'roles:manage',
  'facilities:read',
  'facilities:write',
  'facilities:delete',
  'geofences:read',
  'geofences:write',
  'geofences:delete',
  'events:read',
  'events:write',
  'parking:read',
  'parking:write',
  'visitors:read',
  'visitors:write',
  'attendance:read',
  'attendance:write',
  'tenants:read',
  'tenants:write',
  'assets:read',
  'assets:write',
  'incidents:read',
  'incidents:write',
  'emergency:read',
  'emergency:write',
  'analytics:read',
  'analytics:export',
  'billing:read',
  'billing:write',
  'promotions:read',
  'promotions:write',
  'enterprise:read',
  'enterprise:write',
  'audit:read',
] as const;

export type Permission = (typeof PERMISSIONS)[number];

export const ROLE_PERMISSIONS: Record<RoleName, Permission[]> = {
  org_admin: [...PERMISSIONS],
  org_manager: [
    'org:read',
    'users:read',
    'users:write',
    'users:invite',
    'facilities:read',
    'facilities:write',
    'geofences:read',
    'geofences:write',
    'events:read',
    'parking:read',
    'parking:write',
    'visitors:read',
    'visitors:write',
    'attendance:read',
    'attendance:write',
    'tenants:read',
    'tenants:write',
    'assets:read',
    'assets:write',
    'incidents:read',
    'incidents:write',
    'emergency:read',
    'emergency:write',
    'analytics:read',
    'analytics:export',
    'billing:read',
    'billing:write',
    'promotions:read',
    'promotions:write',
    'enterprise:read',
    'enterprise:write',
    'audit:read',
  ],
  facility_manager: [
    'facilities:read',
    'facilities:write',
    'geofences:read',
    'geofences:write',
    'events:read',
    'events:write',
    'parking:read',
    'parking:write',
    'visitors:read',
    'visitors:write',
    'attendance:read',
    'attendance:write',
    'tenants:read',
    'tenants:write',
    'assets:read',
    'assets:write',
    'incidents:read',
    'incidents:write',
    'emergency:read',
    'emergency:write',
    'analytics:read',
    'promotions:read',
    'promotions:write',
  ],
  security_officer: [
    'facilities:read',
    'geofences:read',
    'events:read',
    'events:write',
    'incidents:read',
    'incidents:write',
    'emergency:read',
    'emergency:write',
    'visitors:read',
    'tenants:read',
    'assets:read',
    'analytics:read',
  ],
  analyst: [
    'facilities:read',
    'geofences:read',
    'events:read',
    'analytics:read',
    'analytics:export',
    'promotions:read',
    'parking:read',
    'tenants:read',
  ],
  staff: [
    'facilities:read',
    'parking:read',
    'parking:write',
    'visitors:read',
    'attendance:read',
    'attendance:write',
    'assets:read',
    'assets:write',
  ],
  visitor: ['facilities:read', 'parking:read'],
  platform_admin: [...PERMISSIONS],
};

export const FACILITY_TYPES = [
  'shopping_mall',
  'car_park',
  'hospital',
  'university',
  'airport',
  'hotel',
  'stadium',
  'exhibition_centre',
  'warehouse',
  'industrial',
  'office',
  'mixed_use',
  'other',
] as const;

export type FacilityType = (typeof FACILITY_TYPES)[number];

export const GEOFENCE_ZONE_TYPES = [
  'outdoor_gps',
  'indoor_qr',
  'indoor_ble',
  'indoor_wifi',
  'uwb',
  'mixed',
] as const;

export type GeofenceZoneType = (typeof GEOFENCE_ZONE_TYPES)[number];

export const ZONE_ALERT_MODES = ['enter', 'exit', 'dwell', 'both'] as const;
export type ZoneAlertMode = (typeof ZONE_ALERT_MODES)[number];

export interface LatLng {
  latitude: number;
  longitude: number;
}

export interface ApiError {
  statusCode: number;
  message: string | string[];
  error?: string;
  timestamp: string;
  path: string;
}
