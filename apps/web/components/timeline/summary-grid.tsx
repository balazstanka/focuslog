import { formatDuration, type RangeSummary } from "@/lib/session-time";

export function SummaryGrid({ summary }: { summary: RangeSummary }) {
  return (
    <dl className="grid grid-cols-2 gap-4 sm:grid-cols-4">
      <SummaryItem label="Focused work" value={formatDuration(summary.workMs)} />
      <SummaryItem label="Breaks" value={formatDuration(summary.breakMs)} />
      <SummaryItem label="Pomodoros" value={String(summary.completedPomodoros)} />
      <SummaryItem label="Stopped early" value={String(summary.cancelledBlocks)} />
    </dl>
  );
}

function SummaryItem({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-1 rounded-lg border border-border p-3">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="text-2xl font-semibold tabular-nums">{value}</dd>
    </div>
  );
}
