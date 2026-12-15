-- AlterTable
ALTER TABLE "user" ADD COLUMN     "banExpires" TIMESTAMP(3),
ADD COLUMN     "banReason" TEXT,
ADD COLUMN     "banned" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "role" TEXT NOT NULL DEFAULT 'user';

-- AlterTable
ALTER TABLE "session" ADD COLUMN     "impersonatedBy" TEXT;

-- CreateTable
CREATE TABLE "instance_settings" (
    "id" TEXT NOT NULL,
    "isRegistrationEnabled" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "instance_settings_pkey" PRIMARY KEY ("id")
);


-- The first registered user is the admin; existing databases get theirs here.
UPDATE "user" SET "role" = 'admin' WHERE "id" = (SELECT "id" FROM "user" ORDER BY "createdAt", "id" LIMIT 1);
