import { z } from "zod";
import { ActivitySchema, type Activity } from "@focuslog/shared";
import { RequestRejectedError, type ApiClient } from "./api-client";
import { describeError, log } from "./log";
import { readStoredJson, writeStoredJson } from "./storage";

const UPLOAD_BATCH_SIZE = 100;
const PERMANENT_REJECTIONS = [400, 404, 409];

const PendingActivitiesSchema = z.array(
  z.object({ sessionId: z.string(), activity: ActivitySchema }),
);

export type Outbox = ReturnType<typeof createOutbox>;

export function createOutbox(deviceId: string, api: ApiClient) {
  const fileName = `pending-${deviceId}.json`;
  let pending = readStoredJson(fileName, PendingActivitiesSchema) ?? [];

  // The segments stay in memory, so a failed write only matters if the tracker also stops.
  function save() {
    try {
      writeStoredJson(fileName, pending);
    } catch (error) {
      log(`Could not save unsent segments: ${describeError(error)}`);
    }
  }

  function nextBatch(sessionId: string) {
    return pending
      .filter((item) => item.sessionId === sessionId)
      .slice(0, UPLOAD_BATCH_SIZE)
      .map((item) => item.activity);
  }

  function remove(activities: Activity[]) {
    const ids = new Set(activities.map((activity) => activity.id));
    pending = pending.filter((item) => !ids.has(item.activity.id));
    save();
  }

  return {
    add(sessionId: string, activity: Activity) {
      pending.push({ sessionId, activity });
      save();
    },
    async upload() {
      while (pending[0]) {
        const { sessionId } = pending[0];
        const activities = nextBatch(sessionId);
        await uploadBatch(api, sessionId, activities);
        remove(activities);
      }
    },
  };
}

async function uploadBatch(api: ApiClient, sessionId: string, activities: Activity[]) {
  try {
    const { stored } = await api.uploadActivities({ sessionId, activities });
    log(`Sent ${activities.length} segments, the server stored ${stored}.`);
  } catch (error) {
    if (!(error instanceof RequestRejectedError) || !PERMANENT_REJECTIONS.includes(error.status)) {
      throw error;
    }
    log(`The server refused ${activities.length} segments, dropping them: ${error.message}`);
  }
}
