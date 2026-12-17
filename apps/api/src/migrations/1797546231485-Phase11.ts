import { MigrationInterface, QueryRunner } from "typeorm";

export class Phase111797546231485 implements MigrationInterface {
    name = 'Phase111797546231485'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "promotions" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "orgId" uuid NOT NULL, "facilityId" uuid, "zoneId" uuid, "title" character varying(160) NOT NULL, "body" text, "ctaLabel" character varying(60), "ctaUrl" character varying(500), "audience" character varying(20) NOT NULL DEFAULT 'consented', "status" character varying(20) NOT NULL DEFAULT 'draft', "startsAt" TIMESTAMP WITH TIME ZONE NOT NULL, "endsAt" TIMESTAMP WITH TIME ZONE NOT NULL, "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_380cecbbe3ac11f0e5a7c452c34" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_0c51ef087719ffdfe8525ef166" ON "promotions" ("orgId") `);
        await queryRunner.query(`CREATE INDEX "IDX_e78e7a8d408927f758d8bc239d" ON "promotions" ("facilityId") `);
        await queryRunner.query(`CREATE INDEX "IDX_3f91d64374d14bdd7c0d465408" ON "promotions" ("orgId", "status") `);
        await queryRunner.query(`CREATE TABLE "promotion_events" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "orgId" uuid NOT NULL, "promotionId" uuid NOT NULL, "subjectRef" character varying(120) NOT NULL, "type" character varying(20) NOT NULL, "latitude" double precision, "longitude" double precision, "occurredAt" TIMESTAMP WITH TIME ZONE NOT NULL, "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_49924dc4d0f1b7b145f863873c9" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_d12b68f4fbab2feaf59d09fadd" ON "promotion_events" ("orgId") `);
        await queryRunner.query(`CREATE INDEX "IDX_efb447da1e08c1c344363b9eeb" ON "promotion_events" ("promotionId") `);
        await queryRunner.query(`CREATE INDEX "IDX_ac340ae4f6a5dbf45410ffee47" ON "promotion_events" ("orgId", "promotionId", "occurredAt") `);
        await queryRunner.query(`CREATE TABLE "subscription_plans" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "code" character varying(40) NOT NULL, "name" character varying(120) NOT NULL, "description" text, "priceMinor" integer NOT NULL, "currency" character varying(3) NOT NULL DEFAULT 'GHS', "interval" character varying(10) NOT NULL DEFAULT 'month', "maxFacilities" integer NOT NULL DEFAULT '1', "maxUsers" integer NOT NULL DEFAULT '5', "maxZones" integer NOT NULL DEFAULT '10', "features" jsonb NOT NULL DEFAULT '[]'::jsonb, "isActive" boolean NOT NULL DEFAULT true, "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "UQ_2d2df70a81d37c893ef216caf8a" UNIQUE ("code"), CONSTRAINT "PK_9ab8fe6918451ab3d0a4fb6bb0c" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "subscriptions" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "orgId" uuid NOT NULL, "planId" uuid NOT NULL, "status" character varying(20) NOT NULL DEFAULT 'trialing', "currentPeriodStart" TIMESTAMP WITH TIME ZONE NOT NULL, "currentPeriodEnd" TIMESTAMP WITH TIME ZONE NOT NULL, "provider" character varying(30) NOT NULL DEFAULT 'manual', "providerRef" character varying(120), "cancelledAt" TIMESTAMP WITH TIME ZONE, "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_a87248d73155605cf782be9ee5e" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_16519322477ef8b09d68ce0488" ON "subscriptions" ("orgId") `);
        await queryRunner.query(`CREATE INDEX "IDX_be846aa29e3393f4f26184c173" ON "subscriptions" ("orgId", "status") `);
        await queryRunner.query(`CREATE TABLE "subscription_invoices" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "orgId" uuid NOT NULL, "subscriptionId" uuid NOT NULL, "number" character varying(30) NOT NULL, "amountMinor" integer NOT NULL, "currency" character varying(3) NOT NULL DEFAULT 'GHS', "interval" character varying(10) NOT NULL DEFAULT 'month', "status" character varying(20) NOT NULL DEFAULT 'open', "periodStart" TIMESTAMP WITH TIME ZONE NOT NULL, "periodEnd" TIMESTAMP WITH TIME ZONE NOT NULL, "issuedAt" TIMESTAMP WITH TIME ZONE NOT NULL, "paidAt" TIMESTAMP WITH TIME ZONE, "provider" character varying(30) NOT NULL DEFAULT 'manual', "providerRef" character varying(120), "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_7050ae7d81f0f0207b8f1cd2efc" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_882383040d637647e3b0c582b3" ON "subscription_invoices" ("orgId") `);
        await queryRunner.query(`CREATE INDEX "IDX_9c3813f2a99935850b2f221019" ON "subscription_invoices" ("subscriptionId") `);
        await queryRunner.query(`CREATE INDEX "IDX_319ee687e0496f4d898aa6abad" ON "subscription_invoices" ("orgId", "status") `);
        await queryRunner.query(`CREATE TABLE "api_keys" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "orgId" uuid NOT NULL, "name" character varying(120) NOT NULL, "prefix" character varying(24) NOT NULL, "keyHash" character varying(64) NOT NULL, "scopes" jsonb NOT NULL DEFAULT '[]'::jsonb, "lastUsedAt" TIMESTAMP WITH TIME ZONE, "expiresAt" TIMESTAMP WITH TIME ZONE, "revokedAt" TIMESTAMP WITH TIME ZONE, "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_5c8a79801b44bd27b79228e1dad" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_d3658702fe5e523d6a31f2ad47" ON "api_keys" ("orgId") `);
        await queryRunner.query(`CREATE UNIQUE INDEX "IDX_df3b25181df0b4b59bd93f16e1" ON "api_keys" ("keyHash") `);
        await queryRunner.query(`ALTER TABLE "promotions" ADD CONSTRAINT "FK_0c51ef087719ffdfe8525ef166d" FOREIGN KEY ("orgId") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "promotions" ADD CONSTRAINT "FK_e78e7a8d408927f758d8bc239d3" FOREIGN KEY ("facilityId") REFERENCES "facilities"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "promotions" ADD CONSTRAINT "FK_1c2ec81c0c6fe8ecc5640788da9" FOREIGN KEY ("zoneId") REFERENCES "geofence_zones"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "promotion_events" ADD CONSTRAINT "FK_d12b68f4fbab2feaf59d09fadd0" FOREIGN KEY ("orgId") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "promotion_events" ADD CONSTRAINT "FK_efb447da1e08c1c344363b9eeb5" FOREIGN KEY ("promotionId") REFERENCES "promotions"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "subscriptions" ADD CONSTRAINT "FK_16519322477ef8b09d68ce04889" FOREIGN KEY ("orgId") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "subscriptions" ADD CONSTRAINT "FK_7536cba909dd7584a4640cad7d5" FOREIGN KEY ("planId") REFERENCES "subscription_plans"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "subscription_invoices" ADD CONSTRAINT "FK_882383040d637647e3b0c582b3a" FOREIGN KEY ("orgId") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "subscription_invoices" ADD CONSTRAINT "FK_9c3813f2a99935850b2f2210191" FOREIGN KEY ("subscriptionId") REFERENCES "subscriptions"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "api_keys" ADD CONSTRAINT "FK_d3658702fe5e523d6a31f2ad476" FOREIGN KEY ("orgId") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "api_keys" DROP CONSTRAINT "FK_d3658702fe5e523d6a31f2ad476"`);
        await queryRunner.query(`ALTER TABLE "subscription_invoices" DROP CONSTRAINT "FK_9c3813f2a99935850b2f2210191"`);
        await queryRunner.query(`ALTER TABLE "subscription_invoices" DROP CONSTRAINT "FK_882383040d637647e3b0c582b3a"`);
        await queryRunner.query(`ALTER TABLE "subscriptions" DROP CONSTRAINT "FK_7536cba909dd7584a4640cad7d5"`);
        await queryRunner.query(`ALTER TABLE "subscriptions" DROP CONSTRAINT "FK_16519322477ef8b09d68ce04889"`);
        await queryRunner.query(`ALTER TABLE "promotion_events" DROP CONSTRAINT "FK_efb447da1e08c1c344363b9eeb5"`);
        await queryRunner.query(`ALTER TABLE "promotion_events" DROP CONSTRAINT "FK_d12b68f4fbab2feaf59d09fadd0"`);
        await queryRunner.query(`ALTER TABLE "promotions" DROP CONSTRAINT "FK_1c2ec81c0c6fe8ecc5640788da9"`);
        await queryRunner.query(`ALTER TABLE "promotions" DROP CONSTRAINT "FK_e78e7a8d408927f758d8bc239d3"`);
        await queryRunner.query(`ALTER TABLE "promotions" DROP CONSTRAINT "FK_0c51ef087719ffdfe8525ef166d"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_df3b25181df0b4b59bd93f16e1"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_d3658702fe5e523d6a31f2ad47"`);
        await queryRunner.query(`DROP TABLE "api_keys"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_319ee687e0496f4d898aa6abad"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_9c3813f2a99935850b2f221019"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_882383040d637647e3b0c582b3"`);
        await queryRunner.query(`DROP TABLE "subscription_invoices"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_be846aa29e3393f4f26184c173"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_16519322477ef8b09d68ce0488"`);
        await queryRunner.query(`DROP TABLE "subscriptions"`);
        await queryRunner.query(`DROP TABLE "subscription_plans"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_ac340ae4f6a5dbf45410ffee47"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_efb447da1e08c1c344363b9eeb"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_d12b68f4fbab2feaf59d09fadd"`);
        await queryRunner.query(`DROP TABLE "promotion_events"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_3f91d64374d14bdd7c0d465408"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_e78e7a8d408927f758d8bc239d"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_0c51ef087719ffdfe8525ef166"`);
        await queryRunner.query(`DROP TABLE "promotions"`);
    }

}
