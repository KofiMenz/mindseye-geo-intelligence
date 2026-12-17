import { MigrationInterface, QueryRunner } from "typeorm";

export class Parking1797496798162 implements MigrationInterface {
    name = 'Parking1797496798162'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "vehicles" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "orgId" uuid NOT NULL, "userId" uuid, "plateNumber" character varying(20) NOT NULL, "make" character varying(80), "model" character varying(80), "color" character varying(40), "isElectric" boolean NOT NULL DEFAULT false, "ownerName" character varying(120), "ownerPhone" character varying(20), "isActive" boolean NOT NULL DEFAULT true, "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_18d8646b59304dce4af3a9e35b6" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_96944a58694b9eff2496207b0d" ON "vehicles" ("orgId") `);
        await queryRunner.query(`CREATE UNIQUE INDEX "IDX_b65df9334edb3b46d37ae8dff6" ON "vehicles" ("orgId", "plateNumber") `);
        await queryRunner.query(`CREATE TABLE "parking_bays" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "orgId" uuid NOT NULL, "facilityId" uuid NOT NULL, "floorId" uuid, "bayCode" character varying(20) NOT NULL, "zoneName" character varying(80), "posX" double precision, "posY" double precision, "status" character varying(20) NOT NULL DEFAULT 'available', "isAccessible" boolean NOT NULL DEFAULT false, "isEv" boolean NOT NULL DEFAULT false, "capacity" integer, "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_c15eac03b4e034fa36f9211716a" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_95d5aed2c5b5b22259f4d598d4" ON "parking_bays" ("orgId") `);
        await queryRunner.query(`CREATE INDEX "IDX_6a1efe138ec3f7be807f7ac2fb" ON "parking_bays" ("facilityId") `);
        await queryRunner.query(`CREATE INDEX "IDX_c202fd15cb9d0015aa0df50e9a" ON "parking_bays" ("orgId", "facilityId", "status") `);
        await queryRunner.query(`CREATE TABLE "parking_sessions" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "orgId" uuid NOT NULL, "facilityId" uuid NOT NULL, "bayId" uuid NOT NULL, "vehicleId" uuid NOT NULL, "userId" uuid, "status" character varying(20) NOT NULL DEFAULT 'active', "entryMethod" character varying(20) NOT NULL DEFAULT 'app', "startedAt" TIMESTAMP WITH TIME ZONE NOT NULL, "endedAt" TIMESTAMP WITH TIME ZONE, "feeAmount" double precision, "currency" character varying(3) NOT NULL DEFAULT 'GHS', "paymentRef" character varying(120), "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_3e965188d8b19a33232c3972b22" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_927262327ec026aca57d1aa57c" ON "parking_sessions" ("orgId") `);
        await queryRunner.query(`CREATE INDEX "IDX_c078d185c46cbf33b17f85fcbd" ON "parking_sessions" ("facilityId") `);
        await queryRunner.query(`CREATE INDEX "IDX_c60fbc936a8edc27e4135abb2c" ON "parking_sessions" ("bayId") `);
        await queryRunner.query(`CREATE INDEX "IDX_3e19573496fd9db0ff3f9da6d1" ON "parking_sessions" ("orgId", "vehicleId", "status") `);
        await queryRunner.query(`CREATE INDEX "IDX_c1f95572ed68e22a572ac9b410" ON "parking_sessions" ("orgId", "facilityId", "status") `);
        await queryRunner.query(`CREATE TABLE "payments" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "orgId" uuid NOT NULL, "sessionId" uuid, "provider" character varying(30) NOT NULL, "amount" double precision NOT NULL, "currency" character varying(3) NOT NULL DEFAULT 'GHS', "status" character varying(20) NOT NULL DEFAULT 'pending', "reference" character varying(120) NOT NULL, "metadata" jsonb, "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_197ab7af18c93fbb0c9b28b4a59" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_44ebd0df7d0074a63fb5fbe74a" ON "payments" ("orgId") `);
        await queryRunner.query(`CREATE INDEX "IDX_c96a63d98681cc603f7300deeb" ON "payments" ("sessionId") `);
        await queryRunner.query(`CREATE INDEX "IDX_866ddee0e17d9385b4e3b86851" ON "payments" ("reference") `);
        await queryRunner.query(`CREATE INDEX "IDX_199237ec2a4742547396547cec" ON "payments" ("orgId", "createdAt") `);
        await queryRunner.query(`ALTER TABLE "facilities" ADD "parkingHourlyRate" double precision`);
        await queryRunner.query(`ALTER TABLE "vehicles" ADD CONSTRAINT "FK_96944a58694b9eff2496207b0dd" FOREIGN KEY ("orgId") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "vehicles" ADD CONSTRAINT "FK_20f139b9d79f917ef735efacb00" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "parking_bays" ADD CONSTRAINT "FK_95d5aed2c5b5b22259f4d598d4a" FOREIGN KEY ("orgId") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "parking_bays" ADD CONSTRAINT "FK_6a1efe138ec3f7be807f7ac2fb6" FOREIGN KEY ("facilityId") REFERENCES "facilities"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "parking_bays" ADD CONSTRAINT "FK_3135f3393a260eb56a3985d0769" FOREIGN KEY ("floorId") REFERENCES "floors"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "parking_sessions" ADD CONSTRAINT "FK_927262327ec026aca57d1aa57cf" FOREIGN KEY ("orgId") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "parking_sessions" ADD CONSTRAINT "FK_c078d185c46cbf33b17f85fcbd3" FOREIGN KEY ("facilityId") REFERENCES "facilities"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "parking_sessions" ADD CONSTRAINT "FK_c60fbc936a8edc27e4135abb2c9" FOREIGN KEY ("bayId") REFERENCES "parking_bays"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "parking_sessions" ADD CONSTRAINT "FK_f8c8940a71eb7a7110e04ae267d" FOREIGN KEY ("vehicleId") REFERENCES "vehicles"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "parking_sessions" ADD CONSTRAINT "FK_74e1e6c35f47fbe7025bbe37f84" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "payments" ADD CONSTRAINT "FK_44ebd0df7d0074a63fb5fbe74aa" FOREIGN KEY ("orgId") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "payments" ADD CONSTRAINT "FK_c96a63d98681cc603f7300deeb5" FOREIGN KEY ("sessionId") REFERENCES "parking_sessions"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "payments" DROP CONSTRAINT "FK_c96a63d98681cc603f7300deeb5"`);
        await queryRunner.query(`ALTER TABLE "payments" DROP CONSTRAINT "FK_44ebd0df7d0074a63fb5fbe74aa"`);
        await queryRunner.query(`ALTER TABLE "parking_sessions" DROP CONSTRAINT "FK_74e1e6c35f47fbe7025bbe37f84"`);
        await queryRunner.query(`ALTER TABLE "parking_sessions" DROP CONSTRAINT "FK_f8c8940a71eb7a7110e04ae267d"`);
        await queryRunner.query(`ALTER TABLE "parking_sessions" DROP CONSTRAINT "FK_c60fbc936a8edc27e4135abb2c9"`);
        await queryRunner.query(`ALTER TABLE "parking_sessions" DROP CONSTRAINT "FK_c078d185c46cbf33b17f85fcbd3"`);
        await queryRunner.query(`ALTER TABLE "parking_sessions" DROP CONSTRAINT "FK_927262327ec026aca57d1aa57cf"`);
        await queryRunner.query(`ALTER TABLE "parking_bays" DROP CONSTRAINT "FK_3135f3393a260eb56a3985d0769"`);
        await queryRunner.query(`ALTER TABLE "parking_bays" DROP CONSTRAINT "FK_6a1efe138ec3f7be807f7ac2fb6"`);
        await queryRunner.query(`ALTER TABLE "parking_bays" DROP CONSTRAINT "FK_95d5aed2c5b5b22259f4d598d4a"`);
        await queryRunner.query(`ALTER TABLE "vehicles" DROP CONSTRAINT "FK_20f139b9d79f917ef735efacb00"`);
        await queryRunner.query(`ALTER TABLE "vehicles" DROP CONSTRAINT "FK_96944a58694b9eff2496207b0dd"`);
        await queryRunner.query(`ALTER TABLE "facilities" DROP COLUMN "parkingHourlyRate"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_199237ec2a4742547396547cec"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_866ddee0e17d9385b4e3b86851"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_c96a63d98681cc603f7300deeb"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_44ebd0df7d0074a63fb5fbe74a"`);
        await queryRunner.query(`DROP TABLE "payments"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_c1f95572ed68e22a572ac9b410"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_3e19573496fd9db0ff3f9da6d1"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_c60fbc936a8edc27e4135abb2c"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_c078d185c46cbf33b17f85fcbd"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_927262327ec026aca57d1aa57c"`);
        await queryRunner.query(`DROP TABLE "parking_sessions"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_c202fd15cb9d0015aa0df50e9a"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_6a1efe138ec3f7be807f7ac2fb"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_95d5aed2c5b5b22259f4d598d4"`);
        await queryRunner.query(`DROP TABLE "parking_bays"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_b65df9334edb3b46d37ae8dff6"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_96944a58694b9eff2496207b0d"`);
        await queryRunner.query(`DROP TABLE "vehicles"`);
    }

}
