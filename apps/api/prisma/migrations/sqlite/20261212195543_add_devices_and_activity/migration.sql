-- CreateTable
CREATE TABLE "device" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "platform" TEXT,
    "keyHash" TEXT NOT NULL,
    "lastSeenAt" BIGINT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "device_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "focus_session_device" (
    "sessionId" TEXT NOT NULL,
    "deviceId" TEXT NOT NULL,

    PRIMARY KEY ("sessionId", "deviceId"),
    CONSTRAINT "focus_session_device_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "focus_session" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "focus_session_device_deviceId_fkey" FOREIGN KEY ("deviceId") REFERENCES "device" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "activity" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "sessionId" TEXT NOT NULL,
    "deviceId" TEXT,
    "startedAt" BIGINT NOT NULL,
    "endedAt" BIGINT NOT NULL,
    "appName" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "receivedAt" BIGINT NOT NULL,
    CONSTRAINT "activity_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "focus_session" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "activity_deviceId_fkey" FOREIGN KEY ("deviceId") REFERENCES "device" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_focus_session" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "activeUserId" TEXT,
    "kind" TEXT NOT NULL DEFAULT 'work',
    "startedAt" BIGINT NOT NULL,
    "plannedEndAt" BIGINT NOT NULL,
    "endedAt" BIGINT,
    "status" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "recordsOnAllDevices" BOOLEAN NOT NULL DEFAULT true,
    CONSTRAINT "focus_session_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_focus_session" ("activeUserId", "createdAt", "endedAt", "id", "kind", "plannedEndAt", "startedAt", "status", "userId") SELECT "activeUserId", "createdAt", "endedAt", "id", "kind", "plannedEndAt", "startedAt", "status", "userId" FROM "focus_session";
DROP TABLE "focus_session";
ALTER TABLE "new_focus_session" RENAME TO "focus_session";
CREATE UNIQUE INDEX "focus_session_activeUserId_key" ON "focus_session"("activeUserId");
CREATE INDEX "focus_session_userId_startedAt_idx" ON "focus_session"("userId", "startedAt");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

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
