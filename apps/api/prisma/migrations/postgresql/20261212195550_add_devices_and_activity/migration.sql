-- AlterTable
ALTER TABLE "focus_session" ADD COLUMN     "recordsOnAllDevices" BOOLEAN NOT NULL DEFAULT true;

-- CreateTable
CREATE TABLE "device" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "platform" TEXT,
    "keyHash" TEXT NOT NULL,
    "lastSeenAt" BIGINT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "device_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "focus_session_device" (
    "sessionId" TEXT NOT NULL,
    "deviceId" TEXT NOT NULL,

    CONSTRAINT "focus_session_device_pkey" PRIMARY KEY ("sessionId","deviceId")
);

-- CreateTable
CREATE TABLE "activity" (
    "id" TEXT NOT NULL,
    "sessionId" TEXT NOT NULL,
    "deviceId" TEXT,
    "startedAt" BIGINT NOT NULL,
    "endedAt" BIGINT NOT NULL,
    "appName" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "receivedAt" BIGINT NOT NULL,

    CONSTRAINT "activity_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "device_keyHash_key" ON "device"("keyHash");

-- CreateIndex
CREATE INDEX "device_userId_idx" ON "device"("userId");

-- CreateIndex
CREATE INDEX "focus_session_device_deviceId_idx" ON "focus_session_device"("deviceId");

-- CreateIndex
CREATE INDEX "activity_sessionId_startedAt_idx" ON "activity"("sessionId", "startedAt");

-- CreateIndex
CREATE INDEX "activity_deviceId_idx" ON "activity"("deviceId");

-- AddForeignKey
ALTER TABLE "device" ADD CONSTRAINT "device_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "focus_session_device" ADD CONSTRAINT "focus_session_device_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "focus_session"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "focus_session_device" ADD CONSTRAINT "focus_session_device_deviceId_fkey" FOREIGN KEY ("deviceId") REFERENCES "device"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "activity" ADD CONSTRAINT "activity_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "focus_session"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "activity" ADD CONSTRAINT "activity_deviceId_fkey" FOREIGN KEY ("deviceId") REFERENCES "device"("id") ON DELETE SET NULL ON UPDATE CASCADE;
