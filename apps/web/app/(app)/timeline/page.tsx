import MonthTimeline from "@/components/timeline/month-timeline";
import { Suspense } from "react";

export default function TimelinePage() {
  return (
    <div className="flex flex-col gap-6">
      <Suspense fallback={null}>
        <MonthTimeline />
      </Suspense>
    </div>
  );
}
