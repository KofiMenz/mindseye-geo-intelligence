import { MigrationInterface, QueryRunner } from "typeorm";

export class Phase81797544185888 implements MigrationInterface {
    name = 'Phase81797544185888'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "tenants" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "orgId" uuid NOT NULL, "facilityId" uuid NOT NULL, "spaceId" uuid, "name" character varying(200) NOT NULL, "unitNumber" character varying(40), "category" character varying(40) NOT NULL DEFAULT 'other', "status" character varying(20) NOT NULL DEFAULT 'pending', "contactName" character varying(160), "contactPhone" character varying(30), "contactEmail" character varying(200), "leaseStart" date, "leaseEnd" date, "monthlyRent" numeric(12,2), "currency" character varying(10) NOT NULL DEFAULT 'GHS', "notes" text, "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_53be67a04681c66b87ee27c9321" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_ba0b5e1e8d50d4f90cb00cc3cb" ON "tenants" ("orgId") `);
        await queryRunner.query(`CREATE INDEX "IDX_a87d1186a5017763b9efa9617d" ON "tenants" ("facilityId") `);
        await queryRunner.query(`CREATE INDEX "IDX_36579e154232356dd66c655cfd" ON "tenants" ("orgId", "facilityId", "status") `);
        await queryRunner.query(`CREATE TABLE "facility_events" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "orgId" uuid NOT NULL, "facilityId" uuid NOT NULL, "title" character varying(200) NOT NULL, "type" character varying(40) NOT NULL DEFAULT 'other', "status" character varying(20) NOT NULL DEFAULT 'draft', "description" text, "venue" character varying(160), "startAt" TIMESTAMP WITH TIME ZONE NOT NULL, "endAt" TIMESTAMP WITH TIME ZONE NOT NULL, "expectedVisitors" integer, "organizerName" character varying(160), "createdByUserId" uuid, "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_d5d211941fc0bf16e07e711f44b" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_6ebe9304809b80eb80544e9055" ON "facility_events" ("orgId") `);
        await queryRunner.query(`CREATE INDEX "IDX_cecbc8b6512747856b2b1c2def" ON "facility_events" ("facilityId") `);
        await queryRunner.query(`CREATE INDEX "IDX_69b78f96f7d62d11df8f83e066" ON "facility_events" ("orgId", "status") `);
        await queryRunner.query(`CREATE INDEX "IDX_7cef94413aeb4afcfd56172468" ON "facility_events" ("orgId", "facilityId", "startAt") `);
        await queryRunner.query(`CREATE TABLE "exhibitors" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "orgId" uuid NOT NULL, "eventId" uuid NOT NULL, "tenantId" uuid, "name" character varying(200) NOT NULL, "boothNumber" character varying(40), "category" character varying(40) NOT NULL DEFAULT 'other', "status" character varying(20) NOT NULL DEFAULT 'applied', "contactName" character varying(160), "contactPhone" character varying(30), "contactEmail" character varying(200), "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_da0b2a4b7accd514a707c8eadb3" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_fe0abb3f4b67d8c76b492999e3" ON "exhibitors" ("orgId") `);
        await queryRunner.query(`CREATE INDEX "IDX_c7736ab7096fbb5cf2c6b43d72" ON "exhibitors" ("eventId") `);
        await queryRunner.query(`CREATE INDEX "IDX_d7754fdfa80ea3ccda31156fb4" ON "exhibitors" ("orgId", "eventId") `);
        await queryRunner.query(`ALTER TABLE "tenants" ADD CONSTRAINT "FK_ba0b5e1e8d50d4f90cb00cc3cb4" FOREIGN KEY ("orgId") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "tenants" ADD CONSTRAINT "FK_a87d1186a5017763b9efa9617d9" FOREIGN KEY ("facilityId") REFERENCES "facilities"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "tenants" ADD CONSTRAINT "FK_54271f675dcf31cb22a990276d0" FOREIGN KEY ("spaceId") REFERENCES "spaces"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "facility_events" ADD CONSTRAINT "FK_6ebe9304809b80eb80544e90552" FOREIGN KEY ("orgId") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "facility_events" ADD CONSTRAINT "FK_cecbc8b6512747856b2b1c2def4" FOREIGN KEY ("facilityId") REFERENCES "facilities"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "facility_events" ADD CONSTRAINT "FK_3a7cfe3c37a30b095f8e94758e8" FOREIGN KEY ("createdByUserId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "exhibitors" ADD CONSTRAINT "FK_fe0abb3f4b67d8c76b492999e3f" FOREIGN KEY ("orgId") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "exhibitors" ADD CONSTRAINT "FK_c7736ab7096fbb5cf2c6b43d727" FOREIGN KEY ("eventId") REFERENCES "facility_events"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "exhibitors" ADD CONSTRAINT "FK_31b29937a4a6ceca6aeb201fd94" FOREIGN KEY ("tenantId") REFERENCES "tenants"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "exhibitors" DROP CONSTRAINT "FK_31b29937a4a6ceca6aeb201fd94"`);
        await queryRunner.query(`ALTER TABLE "exhibitors" DROP CONSTRAINT "FK_c7736ab7096fbb5cf2c6b43d727"`);
        await queryRunner.query(`ALTER TABLE "exhibitors" DROP CONSTRAINT "FK_fe0abb3f4b67d8c76b492999e3f"`);
        await queryRunner.query(`ALTER TABLE "facility_events" DROP CONSTRAINT "FK_3a7cfe3c37a30b095f8e94758e8"`);
        await queryRunner.query(`ALTER TABLE "facility_events" DROP CONSTRAINT "FK_cecbc8b6512747856b2b1c2def4"`);
        await queryRunner.query(`ALTER TABLE "facility_events" DROP CONSTRAINT "FK_6ebe9304809b80eb80544e90552"`);
        await queryRunner.query(`ALTER TABLE "tenants" DROP CONSTRAINT "FK_54271f675dcf31cb22a990276d0"`);
        await queryRunner.query(`ALTER TABLE "tenants" DROP CONSTRAINT "FK_a87d1186a5017763b9efa9617d9"`);
        await queryRunner.query(`ALTER TABLE "tenants" DROP CONSTRAINT "FK_ba0b5e1e8d50d4f90cb00cc3cb4"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_d7754fdfa80ea3ccda31156fb4"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_c7736ab7096fbb5cf2c6b43d72"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_fe0abb3f4b67d8c76b492999e3"`);
        await queryRunner.query(`DROP TABLE "exhibitors"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_7cef94413aeb4afcfd56172468"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_69b78f96f7d62d11df8f83e066"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_cecbc8b6512747856b2b1c2def"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_6ebe9304809b80eb80544e9055"`);
        await queryRunner.query(`DROP TABLE "facility_events"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_36579e154232356dd66c655cfd"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_a87d1186a5017763b9efa9617d"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_ba0b5e1e8d50d4f90cb00cc3cb"`);
        await queryRunner.query(`DROP TABLE "tenants"`);
    }

}
