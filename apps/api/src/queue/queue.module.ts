import { Global, Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { ConfigModule, ConfigService } from '@nestjs/config';
import appConfig from '../config/configuration';

export const QUEUE_NAMES = {
  GEOFENCE_EVENTS: 'geofence-events',
  NOTIFICATIONS: 'notifications',
  ANALYTICS: 'analytics',
  EMAIL: 'email',
  BILLING: 'billing',
} as const;

@Global()
@Module({
  imports: [
    BullModule.forRootAsync({
      imports: [ConfigModule.forFeature(appConfig)],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const url = new URL(
          config.get<string>('app.redisUrl') ?? 'redis://localhost:6379',
        );
        return {
          connection: {
            host: url.hostname,
            port: Number(url.port || 6379),
            username: url.username || undefined,
            password: url.password || undefined,
            maxRetriesPerRequest: null,
          },
        };
      },
    }),
    BullModule.registerQueue(
      { name: QUEUE_NAMES.GEOFENCE_EVENTS },
      { name: QUEUE_NAMES.NOTIFICATIONS },
      { name: QUEUE_NAMES.ANALYTICS },
      { name: QUEUE_NAMES.EMAIL },
      { name: QUEUE_NAMES.BILLING },
    ),
  ],
  exports: [BullModule],
})
export class QueueModule {}
