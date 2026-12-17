import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { join } from 'path';
import appConfig from '../config/configuration';

@Module({
  imports: [
    ConfigModule.forFeature(appConfig),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const url = config.get<string>('app.databaseUrl');
        const isProd = config.get<string>('app.nodeEnv') === 'production';
        return {
          type: 'postgres',
          url,
          autoLoadEntities: true,
          // Migrations are the source of truth; synchronize only in local dev.
          synchronize: !isProd && process.env.DB_SYNCHRONIZE !== 'false',
          migrationsRun: false,
          migrations: [join(__dirname, '..', 'migrations', '*.{ts,js}')],
          logging: !isProd && process.env.DB_LOGGING !== 'false',
        };
      },
    }),
  ],
})
export class DatabaseModule {}
