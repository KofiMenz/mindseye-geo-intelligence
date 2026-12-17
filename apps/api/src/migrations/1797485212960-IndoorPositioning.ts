import { MigrationInterface, QueryRunner } from "typeorm";

export class IndoorPositioning1797485212960 implements MigrationInterface {
    name = 'IndoorPositioning1797485212960'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "positioning_beacons" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "orgId" uuid NOT NULL, "facilityId" uuid NOT NULL, "floorId" uuid, "beaconType" character varying(20) NOT NULL, "ref" character varying(255) NOT NULL, "name" character varying(160) NOT NULL, "posX" double precision, "posY" double precision, "txPower" integer, "isActive" boolean NOT NULL DEFAULT true, "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_a63029494f07ed4cffeb39999de" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_acca59a6aa6b0d84bae829aedd" ON "positioning_beacons" ("orgId") `);
        await queryRunner.query(`CREATE INDEX "IDX_c65701262c5fe8cd51829500e0" ON "positioning_beacons" ("facilityId") `);
        await queryRunner.query(`CREATE INDEX "IDX_48c14ad3ec86e8dedf17fbfde9" ON "positioning_beacons" ("ref") `);
        await queryRunner.query(`CREATE TABLE "positioning_events" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "orgId" uuid NOT NULL, "facilityId" uuid NOT NULL, "beaconId" uuid NOT NULL, "subjectId" character varying(120) NOT NULL, "rssi" integer, "observedAt" TIMESTAMP WITH TIME ZONE NOT NULL, "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_af7d8674dcc9dec9a30f11d6f23" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_e9d17041e7dcc562ea931cd98c" ON "positioning_events" ("orgId") `);
        await queryRunner.query(`CREATE INDEX "IDX_3cf6534a47d8e98b000618b191" ON "positioning_events" ("facilityId") `);
        await queryRunner.query(`CREATE INDEX "IDX_967b7eb25310533f148d03e456" ON "positioning_events" ("orgId", "createdAt") `);
        await queryRunner.query(`ALTER TABLE "positioning_beacons" ADD CONSTRAINT "FK_acca59a6aa6b0d84bae829aedd9" FOREIGN KEY ("orgId") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "positioning_beacons" ADD CONSTRAINT "FK_c65701262c5fe8cd51829500e0a" FOREIGN KEY ("facilityId") REFERENCES "facilities"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "positioning_beacons" ADD CONSTRAINT "FK_e6c5b1e99846e8b437afc379ae8" FOREIGN KEY ("floorId") REFERENCES "floors"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "positioning_events" ADD CONSTRAINT "FK_e9d17041e7dcc562ea931cd98c2" FOREIGN KEY ("orgId") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "positioning_events" ADD CONSTRAINT "FK_3cf6534a47d8e98b000618b1918" FOREIGN KEY ("facilityId") REFERENCES "facilities"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "positioning_events" ADD CONSTRAINT "FK_024e4072a32b27fb11287fd4b37" FOREIGN KEY ("beaconId") REFERENCES "positioning_beacons"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "positioning_events" DROP CONSTRAINT "FK_024e4072a32b27fb11287fd4b37"`);
        await queryRunner.query(`ALTER TABLE "positioning_events" DROP CONSTRAINT "FK_3cf6534a47d8e98b000618b1918"`);
        await queryRunner.query(`ALTER TABLE "positioning_events" DROP CONSTRAINT "FK_e9d17041e7dcc562ea931cd98c2"`);
        await queryRunner.query(`ALTER TABLE "positioning_beacons" DROP CONSTRAINT "FK_e6c5b1e99846e8b437afc379ae8"`);
        await queryRunner.query(`ALTER TABLE "positioning_beacons" DROP CONSTRAINT "FK_c65701262c5fe8cd51829500e0a"`);
        await queryRunner.query(`ALTER TABLE "positioning_beacons" DROP CONSTRAINT "FK_acca59a6aa6b0d84bae829aedd9"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_967b7eb25310533f148d03e456"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_3cf6534a47d8e98b000618b191"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_e9d17041e7dcc562ea931cd98c"`);
        await queryRunner.query(`DROP TABLE "positioning_events"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_48c14ad3ec86e8dedf17fbfde9"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_c65701262c5fe8cd51829500e0"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_acca59a6aa6b0d84bae829aedd"`);
        await queryRunner.query(`DROP TABLE "positioning_beacons"`);
    }

}
