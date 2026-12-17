import { MigrationInterface, QueryRunner } from "typeorm";

export class Phase91797544914027 implements MigrationInterface {
    name = 'Phase91797544914027'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "incidents" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "orgId" uuid NOT NULL, "facilityId" uuid NOT NULL, "zoneId" uuid, "reportedByUserId" uuid, "subjectRef" character varying(120), "type" character varying(40) NOT NULL, "severity" character varying(20) NOT NULL DEFAULT 'medium', "status" character varying(20) NOT NULL DEFAULT 'open', "title" character varying(200) NOT NULL, "description" text, "latitude" double precision, "longitude" double precision, "locationLabel" character varying(160), "occurredAt" TIMESTAMP WITH TIME ZONE, "acknowledgedAt" TIMESTAMP WITH TIME ZONE, "acknowledgedByUserId" uuid, "resolvedAt" TIMESTAMP WITH TIME ZONE, "resolvedByUserId" uuid, "resolution" text, "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_ccb34c01719889017e2246469f9" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_be8500906deae2b7fc64b7a0dd" ON "incidents" ("orgId") `);
        await queryRunner.query(`CREATE INDEX "IDX_4a086804fc22500d7f51d48f1b" ON "incidents" ("facilityId") `);
        await queryRunner.query(`CREATE INDEX "IDX_1e12f028f24d2c0b77298690a3" ON "incidents" ("orgId", "facilityId") `);
        await queryRunner.query(`CREATE INDEX "IDX_57f6b85f22517a1441b932b4bf" ON "incidents" ("orgId", "status", "severity") `);
        await queryRunner.query(`CREATE TABLE "incident_notes" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "orgId" uuid NOT NULL, "incidentId" uuid NOT NULL, "authorUserId" uuid NOT NULL, "body" text NOT NULL, "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_213673177d807c19f3081e18b2e" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_c9cec41b07b6097c462ba8f1d0" ON "incident_notes" ("orgId") `);
        await queryRunner.query(`CREATE INDEX "IDX_259cda8167949c4b3830491f2f" ON "incident_notes" ("incidentId") `);
        await queryRunner.query(`CREATE INDEX "IDX_d29467f2632d8dada79f90f012" ON "incident_notes" ("orgId", "incidentId", "createdAt") `);
        await queryRunner.query(`CREATE TABLE "emergency_alerts" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "orgId" uuid NOT NULL, "facilityId" uuid, "zoneId" uuid, "triggeredByUserId" uuid NOT NULL, "type" character varying(30) NOT NULL, "severity" character varying(20) NOT NULL DEFAULT 'urgent', "status" character varying(20) NOT NULL DEFAULT 'active', "title" character varying(200) NOT NULL, "message" text NOT NULL, "resolvedAt" TIMESTAMP WITH TIME ZONE, "resolvedByUserId" uuid, "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_c0a1cae4572ece44529b12f4583" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_2320932cc748fc798e0c13b877" ON "emergency_alerts" ("orgId") `);
        await queryRunner.query(`CREATE INDEX "IDX_b8ac5defed6592d9e7b69e6f62" ON "emergency_alerts" ("orgId", "facilityId") `);
        await queryRunner.query(`CREATE INDEX "IDX_a448a9f3024923017aee4dbff0" ON "emergency_alerts" ("orgId", "status") `);
        await queryRunner.query(`ALTER TABLE "geofence_zones" ADD "restrictedLevel" character varying(30)`);
        await queryRunner.query(`ALTER TABLE "geofence_zones" ADD "restrictionNote" character varying(300)`);
        await queryRunner.query(`ALTER TABLE "incidents" ADD CONSTRAINT "FK_be8500906deae2b7fc64b7a0ddd" FOREIGN KEY ("orgId") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "incidents" ADD CONSTRAINT "FK_4a086804fc22500d7f51d48f1bf" FOREIGN KEY ("facilityId") REFERENCES "facilities"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "incidents" ADD CONSTRAINT "FK_fbecebec59098d91a11bd2b3473" FOREIGN KEY ("zoneId") REFERENCES "geofence_zones"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "incidents" ADD CONSTRAINT "FK_5b166bfaba20d8509f33ccbc33d" FOREIGN KEY ("reportedByUserId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "incident_notes" ADD CONSTRAINT "FK_c9cec41b07b6097c462ba8f1d08" FOREIGN KEY ("orgId") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "incident_notes" ADD CONSTRAINT "FK_259cda8167949c4b3830491f2f3" FOREIGN KEY ("incidentId") REFERENCES "incidents"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "incident_notes" ADD CONSTRAINT "FK_2e3a04c885dfd025af2e3f95e1a" FOREIGN KEY ("authorUserId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "emergency_alerts" ADD CONSTRAINT "FK_2320932cc748fc798e0c13b8772" FOREIGN KEY ("orgId") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "emergency_alerts" ADD CONSTRAINT "FK_ea90ceaad7980d7d74e76378a41" FOREIGN KEY ("facilityId") REFERENCES "facilities"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "emergency_alerts" ADD CONSTRAINT "FK_d3f0041bc69a438b7cfbe729d99" FOREIGN KEY ("zoneId") REFERENCES "geofence_zones"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "emergency_alerts" ADD CONSTRAINT "FK_2d1b101d4bc81522c442bcb7d32" FOREIGN KEY ("triggeredByUserId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "emergency_alerts" DROP CONSTRAINT "FK_2d1b101d4bc81522c442bcb7d32"`);
        await queryRunner.query(`ALTER TABLE "emergency_alerts" DROP CONSTRAINT "FK_d3f0041bc69a438b7cfbe729d99"`);
        await queryRunner.query(`ALTER TABLE "emergency_alerts" DROP CONSTRAINT "FK_ea90ceaad7980d7d74e76378a41"`);
        await queryRunner.query(`ALTER TABLE "emergency_alerts" DROP CONSTRAINT "FK_2320932cc748fc798e0c13b8772"`);
        await queryRunner.query(`ALTER TABLE "incident_notes" DROP CONSTRAINT "FK_2e3a04c885dfd025af2e3f95e1a"`);
        await queryRunner.query(`ALTER TABLE "incident_notes" DROP CONSTRAINT "FK_259cda8167949c4b3830491f2f3"`);
        await queryRunner.query(`ALTER TABLE "incident_notes" DROP CONSTRAINT "FK_c9cec41b07b6097c462ba8f1d08"`);
        await queryRunner.query(`ALTER TABLE "incidents" DROP CONSTRAINT "FK_5b166bfaba20d8509f33ccbc33d"`);
        await queryRunner.query(`ALTER TABLE "incidents" DROP CONSTRAINT "FK_fbecebec59098d91a11bd2b3473"`);
        await queryRunner.query(`ALTER TABLE "incidents" DROP CONSTRAINT "FK_4a086804fc22500d7f51d48f1bf"`);
        await queryRunner.query(`ALTER TABLE "incidents" DROP CONSTRAINT "FK_be8500906deae2b7fc64b7a0ddd"`);
        await queryRunner.query(`ALTER TABLE "geofence_zones" DROP COLUMN "restrictionNote"`);
        await queryRunner.query(`ALTER TABLE "geofence_zones" DROP COLUMN "restrictedLevel"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_a448a9f3024923017aee4dbff0"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_b8ac5defed6592d9e7b69e6f62"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_2320932cc748fc798e0c13b877"`);
        await queryRunner.query(`DROP TABLE "emergency_alerts"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_d29467f2632d8dada79f90f012"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_259cda8167949c4b3830491f2f"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_c9cec41b07b6097c462ba8f1d0"`);
        await queryRunner.query(`DROP TABLE "incident_notes"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_57f6b85f22517a1441b932b4bf"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_1e12f028f24d2c0b77298690a3"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_4a086804fc22500d7f51d48f1b"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_be8500906deae2b7fc64b7a0dd"`);
        await queryRunner.query(`DROP TABLE "incidents"`);
    }

}
