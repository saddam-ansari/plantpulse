-- CreateEnum
CREATE TYPE "ControllerStatus" AS ENUM ('ONLINE', 'OFFLINE', 'FAULT');

-- CreateEnum
CREATE TYPE "MeasurementQuality" AS ENUM ('GOOD', 'BAD', 'UNCERTAIN');

-- CreateEnum
CREATE TYPE "AlarmCondition" AS ENUM ('HIGH', 'HIGH_HIGH', 'LOW', 'LOW_LOW', 'DEVIATION', 'BAD_QUALITY');

-- CreateEnum
CREATE TYPE "AlarmSeverity" AS ENUM ('INFO', 'LOW', 'MEDIUM', 'HIGH', 'CRITICAL');

-- CreateEnum
CREATE TYPE "AlarmState" AS ENUM ('ACTIVE', 'ACKNOWLEDGED', 'CLEARED');

-- CreateEnum
CREATE TYPE "WorkOrderStatus" AS ENUM ('OPEN', 'IN_PROGRESS', 'ON_HOLD', 'COMPLETED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "WorkOrderPriority" AS ENUM ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL');

-- CreateEnum
CREATE TYPE "WorkOrderType" AS ENUM ('PREVENTIVE', 'CORRECTIVE', 'INSPECTION', 'EMERGENCY');

-- CreateEnum
CREATE TYPE "CalibrationResult" AS ENUM ('PASSED', 'FAILED', 'CONDITIONAL');

-- CreateEnum
CREATE TYPE "AuditActorType" AS ENUM ('SYSTEM', 'VISITOR', 'USER');

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "InstrumentType" ADD VALUE 'PH';
ALTER TYPE "InstrumentType" ADD VALUE 'TURBIDITY';
ALTER TYPE "InstrumentType" ADD VALUE 'CONDUCTIVITY';
ALTER TYPE "InstrumentType" ADD VALUE 'CHLORINE';

-- CreateTable
CREATE TABLE "IOController" (
    "id" TEXT NOT NULL,
    "tag" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "status" "ControllerStatus" NOT NULL DEFAULT 'ONLINE',
    "isSimulated" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "areaId" TEXT NOT NULL,

    CONSTRAINT "IOController_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "IOChannel" (
    "id" TEXT NOT NULL,
    "tag" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "signalType" "SignalType" NOT NULL,
    "channelNumber" INTEGER NOT NULL,
    "address" TEXT,
    "unit" TEXT,
    "rawMin" DOUBLE PRECISION,
    "rawMax" DOUBLE PRECISION,
    "engineeringMin" DOUBLE PRECISION,
    "engineeringMax" DOUBLE PRECISION,
    "isSimulated" BOOLEAN NOT NULL DEFAULT true,
    "isEnabled" BOOLEAN NOT NULL DEFAULT true,
    "description" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "controllerId" TEXT NOT NULL,
    "instrumentId" TEXT,
    "equipmentId" TEXT,

    CONSTRAINT "IOChannel_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Measurement" (
    "id" TEXT NOT NULL,
    "rawValue" DOUBLE PRECISION NOT NULL,
    "engineeringValue" DOUBLE PRECISION NOT NULL,
    "unit" TEXT,
    "quality" "MeasurementQuality" NOT NULL DEFAULT 'GOOD',
    "recordedAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "instrumentId" TEXT NOT NULL,

    CONSTRAINT "Measurement_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AlarmRule" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "condition" "AlarmCondition" NOT NULL,
    "threshold" DOUBLE PRECISION,
    "severity" "AlarmSeverity" NOT NULL DEFAULT 'MEDIUM',
    "delaySeconds" INTEGER NOT NULL DEFAULT 0,
    "deadband" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "isEnabled" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "instrumentId" TEXT,
    "equipmentId" TEXT,

    CONSTRAINT "AlarmRule_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AlarmEvent" (
    "id" TEXT NOT NULL,
    "state" "AlarmState" NOT NULL DEFAULT 'ACTIVE',
    "message" TEXT NOT NULL,
    "triggerValue" DOUBLE PRECISION,
    "triggeredAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "acknowledgedAt" TIMESTAMP(3),
    "clearedAt" TIMESTAMP(3),
    "acknowledgedBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "alarmRuleId" TEXT NOT NULL,

    CONSTRAINT "AlarmEvent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MaintenanceWorkOrder" (
    "id" TEXT NOT NULL,
    "workOrderNo" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "type" "WorkOrderType" NOT NULL DEFAULT 'CORRECTIVE',
    "priority" "WorkOrderPriority" NOT NULL DEFAULT 'MEDIUM',
    "status" "WorkOrderStatus" NOT NULL DEFAULT 'OPEN',
    "scheduledAt" TIMESTAMP(3),
    "startedAt" TIMESTAMP(3),
    "completedAt" TIMESTAMP(3),
    "assignedTo" TEXT,
    "remarks" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "equipmentId" TEXT NOT NULL,

    CONSTRAINT "MaintenanceWorkOrder_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CalibrationRecord" (
    "id" TEXT NOT NULL,
    "calibratedAt" TIMESTAMP(3) NOT NULL,
    "nextDueAt" TIMESTAMP(3),
    "result" "CalibrationResult" NOT NULL,
    "performedBy" TEXT NOT NULL,
    "referenceStandard" TEXT,
    "asFoundValue" DOUBLE PRECISION,
    "asLeftValue" DOUBLE PRECISION,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "instrumentId" TEXT NOT NULL,

    CONSTRAINT "CalibrationRecord_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AuditLog" (
    "id" TEXT NOT NULL,
    "actorType" "AuditActorType" NOT NULL DEFAULT 'SYSTEM',
    "actorId" TEXT,
    "action" TEXT NOT NULL,
    "entityType" TEXT NOT NULL,
    "entityId" TEXT,
    "details" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "workspaceId" TEXT NOT NULL,

    CONSTRAINT "AuditLog_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "IOController_areaId_idx" ON "IOController"("areaId");

-- CreateIndex
CREATE INDEX "IOController_status_idx" ON "IOController"("status");

-- CreateIndex
CREATE UNIQUE INDEX "IOController_areaId_tag_key" ON "IOController"("areaId", "tag");

-- CreateIndex
CREATE UNIQUE INDEX "IOChannel_instrumentId_key" ON "IOChannel"("instrumentId");

-- CreateIndex
CREATE INDEX "IOChannel_signalType_isEnabled_idx" ON "IOChannel"("signalType", "isEnabled");

-- CreateIndex
CREATE INDEX "IOChannel_equipmentId_idx" ON "IOChannel"("equipmentId");

-- CreateIndex
CREATE UNIQUE INDEX "IOChannel_controllerId_tag_key" ON "IOChannel"("controllerId", "tag");

-- CreateIndex
CREATE UNIQUE INDEX "IOChannel_controllerId_channelNumber_key" ON "IOChannel"("controllerId", "channelNumber");

-- CreateIndex
CREATE INDEX "Measurement_instrumentId_recordedAt_idx" ON "Measurement"("instrumentId", "recordedAt");

-- CreateIndex
CREATE INDEX "Measurement_quality_recordedAt_idx" ON "Measurement"("quality", "recordedAt");

-- CreateIndex
CREATE UNIQUE INDEX "Measurement_instrumentId_recordedAt_key" ON "Measurement"("instrumentId", "recordedAt");

-- CreateIndex
CREATE INDEX "AlarmRule_instrumentId_idx" ON "AlarmRule"("instrumentId");

-- CreateIndex
CREATE INDEX "AlarmRule_equipmentId_idx" ON "AlarmRule"("equipmentId");

-- CreateIndex
CREATE INDEX "AlarmRule_isEnabled_severity_idx" ON "AlarmRule"("isEnabled", "severity");

-- CreateIndex
CREATE INDEX "AlarmEvent_state_triggeredAt_idx" ON "AlarmEvent"("state", "triggeredAt");

-- CreateIndex
CREATE INDEX "AlarmEvent_alarmRuleId_triggeredAt_idx" ON "AlarmEvent"("alarmRuleId", "triggeredAt");

-- CreateIndex
CREATE UNIQUE INDEX "MaintenanceWorkOrder_workOrderNo_key" ON "MaintenanceWorkOrder"("workOrderNo");

-- CreateIndex
CREATE INDEX "MaintenanceWorkOrder_equipmentId_idx" ON "MaintenanceWorkOrder"("equipmentId");

-- CreateIndex
CREATE INDEX "MaintenanceWorkOrder_status_priority_idx" ON "MaintenanceWorkOrder"("status", "priority");

-- CreateIndex
CREATE INDEX "MaintenanceWorkOrder_scheduledAt_idx" ON "MaintenanceWorkOrder"("scheduledAt");

-- CreateIndex
CREATE INDEX "CalibrationRecord_instrumentId_calibratedAt_idx" ON "CalibrationRecord"("instrumentId", "calibratedAt");

-- CreateIndex
CREATE INDEX "CalibrationRecord_nextDueAt_idx" ON "CalibrationRecord"("nextDueAt");

-- CreateIndex
CREATE INDEX "AuditLog_workspaceId_createdAt_idx" ON "AuditLog"("workspaceId", "createdAt");

-- CreateIndex
CREATE INDEX "AuditLog_entityType_entityId_idx" ON "AuditLog"("entityType", "entityId");

-- CreateIndex
CREATE INDEX "AuditLog_actorType_createdAt_idx" ON "AuditLog"("actorType", "createdAt");

-- AddForeignKey
ALTER TABLE "IOController" ADD CONSTRAINT "IOController_areaId_fkey" FOREIGN KEY ("areaId") REFERENCES "Area"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "IOChannel" ADD CONSTRAINT "IOChannel_controllerId_fkey" FOREIGN KEY ("controllerId") REFERENCES "IOController"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "IOChannel" ADD CONSTRAINT "IOChannel_instrumentId_fkey" FOREIGN KEY ("instrumentId") REFERENCES "Instrument"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "IOChannel" ADD CONSTRAINT "IOChannel_equipmentId_fkey" FOREIGN KEY ("equipmentId") REFERENCES "Equipment"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Measurement" ADD CONSTRAINT "Measurement_instrumentId_fkey" FOREIGN KEY ("instrumentId") REFERENCES "Instrument"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AlarmRule" ADD CONSTRAINT "AlarmRule_instrumentId_fkey" FOREIGN KEY ("instrumentId") REFERENCES "Instrument"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AlarmRule" ADD CONSTRAINT "AlarmRule_equipmentId_fkey" FOREIGN KEY ("equipmentId") REFERENCES "Equipment"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AlarmEvent" ADD CONSTRAINT "AlarmEvent_alarmRuleId_fkey" FOREIGN KEY ("alarmRuleId") REFERENCES "AlarmRule"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MaintenanceWorkOrder" ADD CONSTRAINT "MaintenanceWorkOrder_equipmentId_fkey" FOREIGN KEY ("equipmentId") REFERENCES "Equipment"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CalibrationRecord" ADD CONSTRAINT "CalibrationRecord_instrumentId_fkey" FOREIGN KEY ("instrumentId") REFERENCES "Instrument"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AuditLog" ADD CONSTRAINT "AuditLog_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;
