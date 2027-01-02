-- AlterTable
ALTER TABLE "focus_session" ADD COLUMN     "recordingDeviceId" TEXT;

-- Keep the device of sessions that had exactly one picked device
UPDATE "focus_session" SET "recordingDeviceId" = (
    SELECT MIN("deviceId") FROM "focus_session_device" WHERE "sessionId" = "focus_session"."id"
)
WHERE "recordsOnAllDevices" = false
  AND (SELECT COUNT(*) FROM "focus_session_device" WHERE "sessionId" = "focus_session"."id") = 1;

-- DropTable
DROP TABLE "focus_session_device";

-- AlterTable
ALTER TABLE "focus_session" DROP COLUMN "recordsOnAllDevices";

-- CreateIndex
CREATE INDEX "focus_session_recordingDeviceId_idx" ON "focus_session"("recordingDeviceId");

-- AddForeignKey
ALTER TABLE "focus_session" ADD CONSTRAINT "focus_session_recordingDeviceId_fkey" FOREIGN KEY ("recordingDeviceId") REFERENCES "device"("id") ON DELETE SET NULL ON UPDATE CASCADE;
