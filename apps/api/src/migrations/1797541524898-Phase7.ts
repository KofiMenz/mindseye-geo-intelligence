import { MigrationInterface, QueryRunner } from "typeorm";

export class Phase71797541524898 implements MigrationInterface {
    name = 'Phase71797541524898'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "visitors" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "orgId" uuid NOT NULL, "facilityId" uuid, "fullName" character varying(200) NOT NULL, "phone" character varying(30) NOT NULL, "email" character varying(200), "idType" character varying(40), "idNumber" character varying(80), "hostName" character varying(200), "hostUserId" uuid, "purpose" character varying(200), "status" character varying(20) NOT NULL DEFAULT 'expected', "qrToken" character varying(80) NOT NULL, "expectedAt" TIMESTAMP WITH TIME ZONE, "checkedInAt" TIMESTAMP WITH TIME ZONE, "checkedOutAt" TIMESTAMP WITH TIME ZONE, "checkInMethod" character varying(20), "checkedInByUserId" uuid, "privacyConsent" boolean NOT NULL DEFAULT false, "createdByUserId" uuid, "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_d0fd6e34a516c2bb3bbec71abde" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_0188a5ee41552aca15e5cc3c48" ON "visitors" ("orgId") `);
        await queryRunner.query(`CREATE UNIQUE INDEX "IDX_928d7e14eb28d094c7c96180ad" ON "visitors" ("qrToken") `);
        await queryRunner.query(`CREATE INDEX "IDX_af45a34ad533db8ac3716ed47e" ON "visitors" ("orgId", "facilityId") `);
        await queryRunner.query(`CREATE INDEX "IDX_44e4eac2e6d0667b692e26257e" ON "visitors" ("orgId", "status") `);
        await queryRunner.query(`CREATE TABLE "staff_profiles" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "orgId" uuid NOT NULL, "userId" uuid NOT NULL, "employeeId" character varying(60), "department" character varying(120), "position" character varying(120), "attendanceConsent" boolean NOT NULL DEFAULT false, "attendanceConsentAt" TIMESTAMP WITH TIME ZONE, "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_6d4c6c0b447e39147b4a6dcbede" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_5d72ffd148776bc0a72abb3702" ON "staff_profiles" ("orgId") `);
        await queryRunner.query(`CREATE INDEX "IDX_538ab8c582b6c827244952a292" ON "staff_profiles" ("userId") `);
        await queryRunner.query(`CREATE UNIQUE INDEX "IDX_8ddd673ba19577f7f633b808b7" ON "staff_profiles" ("orgId", "userId") `);
        await queryRunner.query(`CREATE TABLE "attendance_records" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "orgId" uuid NOT NULL, "facilityId" uuid, "userId" uuid NOT NULL, "method" character varying(20) NOT NULL, "checkedInAt" TIMESTAMP WITH TIME ZONE NOT NULL, "checkedOutAt" TIMESTAMP WITH TIME ZONE, "consentRecordId" uuid, "notes" character varying(200), "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_946920332f5bc9efad3f3023b96" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_e2a1b1c808011f20c30de6a85a" ON "attendance_records" ("orgId") `);
        await queryRunner.query(`CREATE INDEX "IDX_3e24aad29f272e2606de046242" ON "attendance_records" ("userId") `);
        await queryRunner.query(`CREATE INDEX "IDX_88653baa83975b8bcc69f7d6be" ON "attendance_records" ("orgId", "facilityId") `);
        await queryRunner.query(`CREATE INDEX "IDX_1f8da7712b8a29efc70ec658b5" ON "attendance_records" ("orgId", "userId", "checkedInAt") `);
        await queryRunner.query(`CREATE TABLE "assets" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "orgId" uuid NOT NULL, "facilityId" uuid NOT NULL, "name" character varying(160) NOT NULL, "assetTag" character varying(60) NOT NULL, "category" character varying(40) NOT NULL DEFAULT 'other', "description" text, "status" character varying(20) NOT NULL DEFAULT 'active', "custodianUserId" uuid, "spaceId" uuid, "lastLatitude" double precision, "lastLongitude" double precision, "lastLocationLabel" character varying(120), "lastSeenAt" TIMESTAMP WITH TIME ZONE, "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_da96729a8b113377cfb6a62439c" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_be25684786aae23b10f234e840" ON "assets" ("orgId") `);
        await queryRunner.query(`CREATE INDEX "IDX_4af47255e7bed258ba59d649ce" ON "assets" ("facilityId") `);
        await queryRunner.query(`CREATE INDEX "IDX_d0a2cd54d0988d03e130fad0c0" ON "assets" ("assetTag") `);
        await queryRunner.query(`CREATE INDEX "IDX_501d385b6455ff68569574ceca" ON "assets" ("orgId", "facilityId") `);
        await queryRunner.query(`CREATE INDEX "IDX_50d41375c4781a2e9d5900d3ef" ON "assets" ("orgId", "status") `);
        await queryRunner.query(`CREATE TABLE "asset_events" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "orgId" uuid NOT NULL, "assetId" uuid NOT NULL, "type" character varying(40) NOT NULL, "fromValue" character varying(160), "toValue" character varying(160), "latitude" double precision, "longitude" double precision, "locationLabel" character varying(120), "notes" character varying(200), "actorUserId" uuid, "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_1a73fcca3bea5c19d1a53d331f5" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_f80a06dca4e3f4ab21b0026c5f" ON "asset_events" ("orgId") `);
        await queryRunner.query(`CREATE INDEX "IDX_7bd6444014e1bd50fc6f53f36c" ON "asset_events" ("assetId") `);
        await queryRunner.query(`CREATE INDEX "IDX_88ed387d22d2da99addc7374ba" ON "asset_events" ("orgId", "assetId", "createdAt") `);
        await queryRunner.query(`ALTER TABLE "visitors" ADD CONSTRAINT "FK_0188a5ee41552aca15e5cc3c482" FOREIGN KEY ("orgId") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "visitors" ADD CONSTRAINT "FK_69ecbc071f39038b852bd1002f4" FOREIGN KEY ("facilityId") REFERENCES "facilities"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "visitors" ADD CONSTRAINT "FK_f94513cc0fbd207bf58fb79964b" FOREIGN KEY ("hostUserId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "staff_profiles" ADD CONSTRAINT "FK_5d72ffd148776bc0a72abb3702b" FOREIGN KEY ("orgId") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "staff_profiles" ADD CONSTRAINT "FK_538ab8c582b6c827244952a2923" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "attendance_records" ADD CONSTRAINT "FK_e2a1b1c808011f20c30de6a85a6" FOREIGN KEY ("orgId") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "attendance_records" ADD CONSTRAINT "FK_d5dbb9a8b4ce7b01f8db62d3abd" FOREIGN KEY ("facilityId") REFERENCES "facilities"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "attendance_records" ADD CONSTRAINT "FK_3e24aad29f272e2606de0462420" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "attendance_records" ADD CONSTRAINT "FK_a39ebd22e60d9206cbe199640b0" FOREIGN KEY ("consentRecordId") REFERENCES "consent_records"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "assets" ADD CONSTRAINT "FK_be25684786aae23b10f234e8402" FOREIGN KEY ("orgId") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "assets" ADD CONSTRAINT "FK_4af47255e7bed258ba59d649cef" FOREIGN KEY ("facilityId") REFERENCES "facilities"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "assets" ADD CONSTRAINT "FK_ad087daa4b927d3cdea6069b937" FOREIGN KEY ("custodianUserId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "assets" ADD CONSTRAINT "FK_48b4b00768a5fe809cb678f3bd9" FOREIGN KEY ("spaceId") REFERENCES "spaces"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "asset_events" ADD CONSTRAINT "FK_f80a06dca4e3f4ab21b0026c5fa" FOREIGN KEY ("orgId") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "asset_events" ADD CONSTRAINT "FK_7bd6444014e1bd50fc6f53f36cb" FOREIGN KEY ("assetId") REFERENCES "assets"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "asset_events" ADD CONSTRAINT "FK_c9157f5ddd0bcc6f01af1c59b29" FOREIGN KEY ("actorUserId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "asset_events" DROP CONSTRAINT "FK_c9157f5ddd0bcc6f01af1c59b29"`);
        await queryRunner.query(`ALTER TABLE "asset_events" DROP CONSTRAINT "FK_7bd6444014e1bd50fc6f53f36cb"`);
        await queryRunner.query(`ALTER TABLE "asset_events" DROP CONSTRAINT "FK_f80a06dca4e3f4ab21b0026c5fa"`);
        await queryRunner.query(`ALTER TABLE "assets" DROP CONSTRAINT "FK_48b4b00768a5fe809cb678f3bd9"`);
        await queryRunner.query(`ALTER TABLE "assets" DROP CONSTRAINT "FK_ad087daa4b927d3cdea6069b937"`);
        await queryRunner.query(`ALTER TABLE "assets" DROP CONSTRAINT "FK_4af47255e7bed258ba59d649cef"`);
        await queryRunner.query(`ALTER TABLE "assets" DROP CONSTRAINT "FK_be25684786aae23b10f234e8402"`);
        await queryRunner.query(`ALTER TABLE "attendance_records" DROP CONSTRAINT "FK_a39ebd22e60d9206cbe199640b0"`);
        await queryRunner.query(`ALTER TABLE "attendance_records" DROP CONSTRAINT "FK_3e24aad29f272e2606de0462420"`);
        await queryRunner.query(`ALTER TABLE "attendance_records" DROP CONSTRAINT "FK_d5dbb9a8b4ce7b01f8db62d3abd"`);
        await queryRunner.query(`ALTER TABLE "attendance_records" DROP CONSTRAINT "FK_e2a1b1c808011f20c30de6a85a6"`);
        await queryRunner.query(`ALTER TABLE "staff_profiles" DROP CONSTRAINT "FK_538ab8c582b6c827244952a2923"`);
        await queryRunner.query(`ALTER TABLE "staff_profiles" DROP CONSTRAINT "FK_5d72ffd148776bc0a72abb3702b"`);
        await queryRunner.query(`ALTER TABLE "visitors" DROP CONSTRAINT "FK_f94513cc0fbd207bf58fb79964b"`);
        await queryRunner.query(`ALTER TABLE "visitors" DROP CONSTRAINT "FK_69ecbc071f39038b852bd1002f4"`);
        await queryRunner.query(`ALTER TABLE "visitors" DROP CONSTRAINT "FK_0188a5ee41552aca15e5cc3c482"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_88ed387d22d2da99addc7374ba"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_7bd6444014e1bd50fc6f53f36c"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_f80a06dca4e3f4ab21b0026c5f"`);
        await queryRunner.query(`DROP TABLE "asset_events"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_50d41375c4781a2e9d5900d3ef"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_501d385b6455ff68569574ceca"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_d0a2cd54d0988d03e130fad0c0"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_4af47255e7bed258ba59d649ce"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_be25684786aae23b10f234e840"`);
        await queryRunner.query(`DROP TABLE "assets"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_1f8da7712b8a29efc70ec658b5"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_88653baa83975b8bcc69f7d6be"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_3e24aad29f272e2606de046242"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_e2a1b1c808011f20c30de6a85a"`);
        await queryRunner.query(`DROP TABLE "attendance_records"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_8ddd673ba19577f7f633b808b7"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_538ab8c582b6c827244952a292"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_5d72ffd148776bc0a72abb3702"`);
        await queryRunner.query(`DROP TABLE "staff_profiles"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_44e4eac2e6d0667b692e26257e"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_af45a34ad533db8ac3716ed47e"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_928d7e14eb28d094c7c96180ad"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_0188a5ee41552aca15e5cc3c48"`);
        await queryRunner.query(`DROP TABLE "visitors"`);
    }

}
