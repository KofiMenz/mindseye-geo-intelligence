import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { ApiKey } from './database/entities/api-key.entity';
import configuration from './config/configuration';
import { JwtAuthGuard } from './common/guards/jwt-auth.guard';
import { PermissionsGuard } from './common/guards/permissions.guard';
import { DatabaseModule } from './database/database.module';
import { AuthModule } from './modules/auth/auth.module';
import { OrgsModule } from './modules/orgs/orgs.module';
import { UsersModule } from './modules/users/users.module';
import { FacilitiesModule } from './modules/facilities/facilities.module';
import { GeofencesModule } from './modules/geofences/geofences.module';
import { AuditModule } from './modules/audit/audit.module';
import { HealthModule } from './modules/health/health.module';
import { QueueModule } from './queue/queue.module';
import { PresenceModule } from './presence/presence.module';
import { WorkersModule } from './workers/workers.module';
import { IndoorModule } from './modules/indoor/indoor.module';
import { NavigationModule } from './modules/navigation/navigation.module';
import { ParkingModule } from './modules/parking/parking.module';
import { VisitorsModule } from './modules/visitors/visitors.module';
import { StaffModule } from './modules/staff/staff.module';
import { AssetsModule } from './modules/assets/assets.module';
import { CommerceModule } from './modules/commerce/commerce.module';
import { SecurityModule } from './modules/security/security.module';
import { AnalyticsModule } from './modules/analytics/analytics.module';
import { BillingModule } from './modules/billing/billing.module';
import { EnterpriseModule } from './modules/enterprise/enterprise.module';
import { PromotionsModule } from './modules/promotions/promotions.module';
import { EventsModule } from './events/events.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [configuration],
      envFilePath: ['../../.env', '.env'],
    }),
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 300 }]),
    DatabaseModule,
    // ApiKey repo is needed by the global JwtAuthGuard for x-api-key auth.
    TypeOrmModule.forFeature([ApiKey]),
    AuthModule,
    OrgsModule,
    UsersModule,
    FacilitiesModule,
    GeofencesModule,
    IndoorModule,
    NavigationModule,
    ParkingModule,
    VisitorsModule,
    StaffModule,
    AssetsModule,
    CommerceModule,
    SecurityModule,
    AnalyticsModule,
    BillingModule,
    EnterpriseModule,
    PromotionsModule,
    AuditModule,
    HealthModule,
    QueueModule,
    PresenceModule,
    WorkersModule,
    EventsModule,
  ],
  providers: [
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: PermissionsGuard },
  ],
})
export class AppModule {}
