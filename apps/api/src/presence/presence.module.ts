import { Global, Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import appConfig from '../config/configuration';
import { PresenceService } from './presence.service';

@Global()
@Module({
  imports: [ConfigModule.forFeature(appConfig)],
  providers: [PresenceService],
  exports: [PresenceService],
})
export class PresenceModule {}
