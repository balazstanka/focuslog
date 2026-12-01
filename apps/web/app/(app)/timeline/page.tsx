import { Suspense } from "react";
import { TimelineView } from "@/components/timeline/timeline-view";

export default function TimelinePage() {
  return (
    <div className="flex flex-col gap-6">
      <Suspense fallback={null}>
        <TimelineView />
      </Suspense>
    </div>
  );
}
