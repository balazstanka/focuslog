import { Module } from "@nestjs/common";
import { ActivitiesService } from "./activities.service";
import { TrackerController } from "./tracker.controller";
import { TrackerService } from "./tracker.service";

@Module({ controllers: [TrackerController], providers: [TrackerService, ActivitiesService] })
export class TrackerModule {}
