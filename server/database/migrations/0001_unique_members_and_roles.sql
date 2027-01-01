DROP INDEX "member_organizationId_idx";--> statement-breakpoint
DROP INDEX "organizationRole_organizationId_idx";--> statement-breakpoint
CREATE UNIQUE INDEX "organization_member_unique" ON "member" USING btree ("organization_id","user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "organization_role_unique" ON "organization_role" USING btree ("organization_id","role");