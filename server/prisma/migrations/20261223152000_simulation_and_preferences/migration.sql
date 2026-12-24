-- CreateEnum
CREATE TYPE "Scenario" AS ENUM ('NORMAL', 'FILTER_BLOCKAGE', 'LOW_INTAKE', 'SENSOR_FAILURE');

-- AlterTable
ALTER TABLE "Workspace" ADD COLUMN     "running" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "scannedAt" TIMESTAMP(3),
ADD COLUMN     "scenario" "Scenario" NOT NULL DEFAULT 'NORMAL';

-- AlterTable
ALTER TABLE "IOChannel" ADD COLUMN     "outputValue" DOUBLE PRECISION;

-- AlterTable
ALTER TABLE "AlarmRule" ADD COLUMN     "pendingSince" TIMESTAMP(3);

-- CreateTable
CREATE TABLE "Account" (
    "id" TEXT NOT NULL,
    "handle" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "sessionHash" TEXT,
    "expiresAt" TIMESTAMP(3),
    "favoriteTag" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Account_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Account_handle_key" ON "Account"("handle");

-- CreateIndex
CREATE UNIQUE INDEX "Account_sessionHash_key" ON "Account"("sessionHash");
