import { MigrationInterface, QueryRunner } from "typeorm";

export class NavEdges1797485465960 implements MigrationInterface {
    name = 'NavEdges1797485465960'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "nav_edges" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "orgId" uuid NOT NULL, "fromSpaceId" uuid NOT NULL, "toSpaceId" uuid NOT NULL, "edgeType" character varying(20) NOT NULL DEFAULT 'walk', "weightMeters" double precision, "bidirectional" boolean NOT NULL DEFAULT true, "isActive" boolean NOT NULL DEFAULT true, "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_74d2b31844f867feeee72f1af00" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_fdaff4f4c55373451522c54215" ON "nav_edges" ("orgId") `);
        await queryRunner.query(`CREATE INDEX "IDX_5289a5c0612f65837befdf2ea5" ON "nav_edges" ("fromSpaceId") `);
        await queryRunner.query(`CREATE INDEX "IDX_381158c0e1ede2a466ff3af559" ON "nav_edges" ("toSpaceId") `);
        await queryRunner.query(`ALTER TABLE "nav_edges" ADD CONSTRAINT "FK_fdaff4f4c55373451522c54215e" FOREIGN KEY ("orgId") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "nav_edges" ADD CONSTRAINT "FK_5289a5c0612f65837befdf2ea5b" FOREIGN KEY ("fromSpaceId") REFERENCES "spaces"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "nav_edges" ADD CONSTRAINT "FK_381158c0e1ede2a466ff3af5596" FOREIGN KEY ("toSpaceId") REFERENCES "spaces"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "nav_edges" DROP CONSTRAINT "FK_381158c0e1ede2a466ff3af5596"`);
        await queryRunner.query(`ALTER TABLE "nav_edges" DROP CONSTRAINT "FK_5289a5c0612f65837befdf2ea5b"`);
        await queryRunner.query(`ALTER TABLE "nav_edges" DROP CONSTRAINT "FK_fdaff4f4c55373451522c54215e"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_381158c0e1ede2a466ff3af559"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_5289a5c0612f65837befdf2ea5"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_fdaff4f4c55373451522c54215"`);
        await queryRunner.query(`DROP TABLE "nav_edges"`);
    }

}
