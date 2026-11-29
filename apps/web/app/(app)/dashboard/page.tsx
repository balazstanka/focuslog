import { Suspense } from "react";
import { DayTimeline } from "@/components/timeline/day-timeline";
import { TimerCard } from "@/components/timer/timer-card";
import { getCurrentUser } from "@/lib/session";

export default function DashboardPage() {
  return (
    <div className="flex flex-col gap-6">
      <Suspense fallback={null}>
        <WelcomeMessage />
      </Suspense>
      <TimerCard />
      <DayTimeline />
    </div>
  );
}

async function WelcomeMessage() {
  const user = await getCurrentUser();

  return <h1 className="mx-auto w-full max-w-5xl text-2xl font-semibold">Welcome, {user.name}</h1>;
}
