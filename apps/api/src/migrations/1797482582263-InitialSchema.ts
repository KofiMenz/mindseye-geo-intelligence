import { MigrationInterface, QueryRunner } from "typeorm";

export class InitialSchema1797482582263 implements MigrationInterface {
    name = 'InitialSchema1797482582263'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "organisations" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "name" character varying(200) NOT NULL, "slug" character varying(80) NOT NULL, "plan" character varying(20) NOT NULL DEFAULT 'trial', "country" character varying(2) NOT NULL DEFAULT 'GH', "contactEmail" character varying(200), "phone" character varying(40), "address" character varying(500), "isActive" boolean NOT NULL DEFAULT true, "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_7bf54cba378d5b2f1d4c10ef4df" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE UNIQUE INDEX "IDX_db67ac918db3917134d0c9edbb" ON "organisations" ("slug") `);
        await queryRunner.query(`CREATE TABLE "users" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "orgId" uuid, "email" character varying(254) NOT NULL, "passwordHash" character varying(255) NOT NULL, "firstName" character varying(100) NOT NULL, "lastName" character varying(100) NOT NULL, "role" character varying(40) NOT NULL, "phone" character varying(20), "isActive" boolean NOT NULL DEFAULT true, "lastLoginAt" TIMESTAMP WITH TIME ZONE, "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_a3ffb1c0c8416b9fc6f907b7433" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_1890588e47e133fd85670f187d" ON "users" ("orgId") `);
        await queryRunner.query(`CREATE UNIQUE INDEX "IDX_97672ac88f789774dd47f7c8be" ON "users" ("email") `);
        await queryRunner.query(`CREATE TABLE "spaces" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "orgId" uuid NOT NULL, "floorId" uuid NOT NULL, "name" character varying(160) NOT NULL, "spaceType" character varying(40) NOT NULL, "geometryGeoJson" jsonb, "areaSqm" double precision, "capacity" integer, "isActive" boolean NOT NULL DEFAULT true, "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_dbe542974aca57afcb60709d4c8" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_0d7d11654008484c2f8cd5cbd1" ON "spaces" ("orgId") `);
        await queryRunner.query(`CREATE INDEX "IDX_bfbf3964c6d557adabf2414d1c" ON "spaces" ("floorId") `);
        await queryRunner.query(`CREATE TABLE "floors" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "orgId" uuid NOT NULL, "buildingId" uuid NOT NULL, "level" integer NOT NULL, "name" character varying(80) NOT NULL, "outlineGeoJson" jsonb, "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_dae78234002afa84842d3a08ee0" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_cad1b1729af6682df290202636" ON "floors" ("orgId") `);
        await queryRunner.query(`CREATE INDEX "IDX_58ed6d6bd6268cdf83b7c72d1b" ON "floors" ("buildingId") `);
        await queryRunner.query(`CREATE TABLE "buildings" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "orgId" uuid NOT NULL, "facilityId" uuid NOT NULL, "name" character varying(160) NOT NULL, "code" character varying(40), "floorCount" integer NOT NULL DEFAULT '1', "outlineGeoJson" jsonb, "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_bc65c1acce268c383e41a69003a" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_374f6b2cb0e6a4da49e057efde" ON "buildings" ("orgId") `);
        await queryRunner.query(`CREATE INDEX "IDX_0eb82eaf79ef412ddb41868128" ON "buildings" ("facilityId") `);
        await queryRunner.query(`CREATE TABLE "facilities" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "orgId" uuid NOT NULL, "name" character varying(200) NOT NULL, "type" character varying(40) NOT NULL, "description" text, "address" character varying(300), "city" character varying(100), "country" character varying(10), "latitude" double precision, "longitude" double precision, "timezone" character varying(60) NOT NULL DEFAULT 'Africa/Accra', "isActive" boolean NOT NULL DEFAULT true, "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_2e6c685b2e1195e6d6394a22bc7" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_2fe4471e84188b0a633079ac33" ON "facilities" ("orgId") `);
        await queryRunner.query(`CREATE TABLE "geofence_zones" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "orgId" uuid NOT NULL, "facilityId" uuid NOT NULL, "buildingId" uuid, "floorId" uuid, "name" character varying(160) NOT NULL, "zoneType" character varying(30) NOT NULL, "alertMode" character varying(20) NOT NULL DEFAULT 'both', "isActive" boolean NOT NULL DEFAULT true, "centerLatitude" double precision, "centerLongitude" double precision, "radiusMeters" double precision, "polygonGeoJson" jsonb, "anchorRef" character varying(255), "minDwellSeconds" integer NOT NULL DEFAULT '0', "metadata" jsonb, "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_ea4a1d9e1ff81eee336b4e8d071" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_185e7602b76e7eced90ffeb871" ON "geofence_zones" ("orgId") `);
        await queryRunner.query(`CREATE INDEX "IDX_b1b78bd97c7e74fd9d2a9c5afa" ON "geofence_zones" ("facilityId") `);
        await queryRunner.query(`CREATE TABLE "zone_events" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "orgId" uuid NOT NULL, "facilityId" uuid NOT NULL, "zoneId" uuid NOT NULL, "subjectId" character varying(120) NOT NULL, "eventType" character varying(20) NOT NULL, "latitude" double precision, "longitude" double precision, "occurredAt" TIMESTAMP WITH TIME ZONE NOT NULL, "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_62b5d959c21fedb92d42bf22a51" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_57947b03e1731c6f8ef8cb031a" ON "zone_events" ("orgId") `);
        await queryRunner.query(`CREATE INDEX "IDX_6ec23a33872dbfaeae514f9734" ON "zone_events" ("facilityId") `);
        await queryRunner.query(`CREATE INDEX "IDX_e2fe93e308f983f6b8003ed752" ON "zone_events" ("zoneId", "createdAt") `);
        await queryRunner.query(`CREATE INDEX "IDX_9dc23532dbaf9db5623eb04c9c" ON "zone_events" ("orgId", "createdAt") `);
        await queryRunner.query(`CREATE TABLE "refresh_tokens" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "userId" uuid NOT NULL, "tokenHash" character varying(255) NOT NULL, "expiresAt" TIMESTAMP WITH TIME ZONE NOT NULL, "revokedAt" TIMESTAMP WITH TIME ZONE, "deviceLabel" character varying(100), "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_7d8bee0204106019488c4c50ffa" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_610102b60fea1455310ccd299d" ON "refresh_tokens" ("userId") `);
        await queryRunner.query(`CREATE UNIQUE INDEX "IDX_c25bc63d248ca90e8dcc1d92d0" ON "refresh_tokens" ("tokenHash") `);
        await queryRunner.query(`CREATE TABLE "consent_records" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "orgId" uuid, "userId" uuid NOT NULL, "purpose" character varying(60) NOT NULL, "granted" boolean NOT NULL, "policyVersion" character varying(20) NOT NULL, "ip" character varying(60), "userAgent" character varying(300), "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_030be152eaa44998166470b2ccc" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_f3ef38d4b2c5461cdb555c57b8" ON "consent_records" ("orgId") `);
        await queryRunner.query(`CREATE INDEX "IDX_325a36bd104daa11a3d4542afa" ON "consent_records" ("userId") `);
        await queryRunner.query(`CREATE INDEX "IDX_904c14de91c6b33617b52a84eb" ON "consent_records" ("purpose") `);
        await queryRunner.query(`CREATE TABLE "audit_logs" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "orgId" uuid, "userId" uuid, "action" character varying(120) NOT NULL, "entityType" character varying(80), "entityId" character varying(80), "metadata" jsonb, "ip" character varying(60), "userAgent" character varying(300), "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_1bb179d048bbc581caa3b013439" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_99e589da8f9e9326ee0d01a028" ON "audit_logs" ("userId", "createdAt") `);
        await queryRunner.query(`CREATE INDEX "IDX_4e264baa6b15240371e6607a36" ON "audit_logs" ("orgId", "createdAt") `);
        await queryRunner.query(`ALTER TABLE "users" ADD CONSTRAINT "FK_1890588e47e133fd85670f187d6" FOREIGN KEY ("orgId") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "spaces" ADD CONSTRAINT "FK_0d7d11654008484c2f8cd5cbd15" FOREIGN KEY ("orgId") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "spaces" ADD CONSTRAINT "FK_bfbf3964c6d557adabf2414d1c0" FOREIGN KEY ("floorId") REFERENCES "floors"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "floors" ADD CONSTRAINT "FK_cad1b1729af6682df290202636a" FOREIGN KEY ("orgId") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "floors" ADD CONSTRAINT "FK_58ed6d6bd6268cdf83b7c72d1b5" FOREIGN KEY ("buildingId") REFERENCES "buildings"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "buildings" ADD CONSTRAINT "FK_374f6b2cb0e6a4da49e057efdea" FOREIGN KEY ("orgId") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "buildings" ADD CONSTRAINT "FK_0eb82eaf79ef412ddb41868128e" FOREIGN KEY ("facilityId") REFERENCES "facilities"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "facilities" ADD CONSTRAINT "FK_2fe4471e84188b0a633079ac335" FOREIGN KEY ("orgId") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "geofence_zones" ADD CONSTRAINT "FK_185e7602b76e7eced90ffeb871b" FOREIGN KEY ("orgId") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "geofence_zones" ADD CONSTRAINT "FK_b1b78bd97c7e74fd9d2a9c5afa7" FOREIGN KEY ("facilityId") REFERENCES "facilities"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "geofence_zones" ADD CONSTRAINT "FK_3878b0f7027b59cfefc77957d1c" FOREIGN KEY ("buildingId") REFERENCES "buildings"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "geofence_zones" ADD CONSTRAINT "FK_17587523019f190f6e7dafbc034" FOREIGN KEY ("floorId") REFERENCES "floors"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "zone_events" ADD CONSTRAINT "FK_57947b03e1731c6f8ef8cb031a0" FOREIGN KEY ("orgId") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "zone_events" ADD CONSTRAINT "FK_6ec23a33872dbfaeae514f97341" FOREIGN KEY ("facilityId") REFERENCES "facilities"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "zone_events" ADD CONSTRAINT "FK_4e2eb3870bfef61a65ca6d199df" FOREIGN KEY ("zoneId") REFERENCES "geofence_zones"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "refresh_tokens" ADD CONSTRAINT "FK_610102b60fea1455310ccd299de" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "consent_records" ADD CONSTRAINT "FK_f3ef38d4b2c5461cdb555c57b84" FOREIGN KEY ("orgId") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "consent_records" ADD CONSTRAINT "FK_325a36bd104daa11a3d4542afa9" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        // PostGIS spatial index for fast outdoor geofence evaluation
        await queryRunner.query(`CREATE INDEX "IDX_geofence_zones_center_geo" ON "geofence_zones" USING GIST (CAST(ST_SetSRID(ST_MakePoint("centerLongitude", "centerLatitude"), 4326) AS geography)) WHERE "centerLatitude" IS NOT NULL AND "centerLongitude" IS NOT NULL`);
        await queryRunner.query(`CREATE INDEX "IDX_facilities_latlng_geo" ON "facilities" USING GIST (CAST(ST_SetSRID(ST_MakePoint("longitude", "latitude"), 4326) AS geography)) WHERE "latitude" IS NOT NULL AND "longitude" IS NOT NULL`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP INDEX "public"."IDX_facilities_latlng_geo"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_geofence_zones_center_geo"`);
        await queryRunner.query(`ALTER TABLE "consent_records" DROP CONSTRAINT "FK_325a36bd104daa11a3d4542afa9"`);
        await queryRunner.query(`ALTER TABLE "consent_records" DROP CONSTRAINT "FK_f3ef38d4b2c5461cdb555c57b84"`);
        await queryRunner.query(`ALTER TABLE "refresh_tokens" DROP CONSTRAINT "FK_610102b60fea1455310ccd299de"`);
        await queryRunner.query(`ALTER TABLE "zone_events" DROP CONSTRAINT "FK_4e2eb3870bfef61a65ca6d199df"`);
        await queryRunner.query(`ALTER TABLE "zone_events" DROP CONSTRAINT "FK_6ec23a33872dbfaeae514f97341"`);
        await queryRunner.query(`ALTER TABLE "zone_events" DROP CONSTRAINT "FK_57947b03e1731c6f8ef8cb031a0"`);
        await queryRunner.query(`ALTER TABLE "geofence_zones" DROP CONSTRAINT "FK_17587523019f190f6e7dafbc034"`);
        await queryRunner.query(`ALTER TABLE "geofence_zones" DROP CONSTRAINT "FK_3878b0f7027b59cfefc77957d1c"`);
        await queryRunner.query(`ALTER TABLE "geofence_zones" DROP CONSTRAINT "FK_b1b78bd97c7e74fd9d2a9c5afa7"`);
        await queryRunner.query(`ALTER TABLE "geofence_zones" DROP CONSTRAINT "FK_185e7602b76e7eced90ffeb871b"`);
        await queryRunner.query(`ALTER TABLE "facilities" DROP CONSTRAINT "FK_2fe4471e84188b0a633079ac335"`);
        await queryRunner.query(`ALTER TABLE "buildings" DROP CONSTRAINT "FK_0eb82eaf79ef412ddb41868128e"`);
        await queryRunner.query(`ALTER TABLE "buildings" DROP CONSTRAINT "FK_374f6b2cb0e6a4da49e057efdea"`);
        await queryRunner.query(`ALTER TABLE "floors" DROP CONSTRAINT "FK_58ed6d6bd6268cdf83b7c72d1b5"`);
        await queryRunner.query(`ALTER TABLE "floors" DROP CONSTRAINT "FK_cad1b1729af6682df290202636a"`);
        await queryRunner.query(`ALTER TABLE "spaces" DROP CONSTRAINT "FK_bfbf3964c6d557adabf2414d1c0"`);
        await queryRunner.query(`ALTER TABLE "spaces" DROP CONSTRAINT "FK_0d7d11654008484c2f8cd5cbd15"`);
        await queryRunner.query(`ALTER TABLE "users" DROP CONSTRAINT "FK_1890588e47e133fd85670f187d6"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_4e264baa6b15240371e6607a36"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_99e589da8f9e9326ee0d01a028"`);
        await queryRunner.query(`DROP TABLE "audit_logs"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_904c14de91c6b33617b52a84eb"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_325a36bd104daa11a3d4542afa"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_f3ef38d4b2c5461cdb555c57b8"`);
        await queryRunner.query(`DROP TABLE "consent_records"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_c25bc63d248ca90e8dcc1d92d0"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_610102b60fea1455310ccd299d"`);
        await queryRunner.query(`DROP TABLE "refresh_tokens"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_9dc23532dbaf9db5623eb04c9c"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_e2fe93e308f983f6b8003ed752"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_6ec23a33872dbfaeae514f9734"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_57947b03e1731c6f8ef8cb031a"`);
        await queryRunner.query(`DROP TABLE "zone_events"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_b1b78bd97c7e74fd9d2a9c5afa"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_185e7602b76e7eced90ffeb871"`);
        await queryRunner.query(`DROP TABLE "geofence_zones"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_2fe4471e84188b0a633079ac33"`);
        await queryRunner.query(`DROP TABLE "facilities"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_0eb82eaf79ef412ddb41868128"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_374f6b2cb0e6a4da49e057efde"`);
        await queryRunner.query(`DROP TABLE "buildings"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_58ed6d6bd6268cdf83b7c72d1b"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_cad1b1729af6682df290202636"`);
        await queryRunner.query(`DROP TABLE "floors"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_bfbf3964c6d557adabf2414d1c"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_0d7d11654008484c2f8cd5cbd1"`);
        await queryRunner.query(`DROP TABLE "spaces"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_97672ac88f789774dd47f7c8be"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_1890588e47e133fd85670f187d"`);
        await queryRunner.query(`DROP TABLE "users"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_db67ac918db3917134d0c9edbb"`);
        await queryRunner.query(`DROP TABLE "organisations"`);
    }

}
