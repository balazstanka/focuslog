import type { FocusSession, SessionKind } from "@focuslog/shared";
import { Button } from "@/components/ui/button";
import type { TimerSettings } from "@/lib/timer-settings";

type TimerControlsProps = {
  session: FocusSession | null;
  breakIsNext: boolean;
  settings: TimerSettings;
  isBusy: boolean;
  canStartWork: boolean;
  onStart: (kind: SessionKind) => void;
  onChange: (type: "pause" | "resume" | "stop") => void;
};

export function TimerControls({
  session,
  breakIsNext,
  settings,
  isBusy,
  canStartWork,
  onStart,
  onChange,
}: TimerControlsProps) {
  if (!session) {
    return (
      <div className="flex flex-wrap justify-center gap-3">
        <Button
          size="lg"
          variant={breakIsNext ? "outline" : "default"}
          disabled={isBusy || !canStartWork}
          onClick={() => onStart("work")}
        >
          Start work ({settings.workMinutes} min)
        </Button>
        <Button
          size="lg"
          variant={breakIsNext ? "default" : "outline"}
          disabled={isBusy}
          onClick={() => onStart("break")}
        >
          Start break ({settings.breakMinutes} min)
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap justify-center gap-3">
      {session.status === "paused" ? (
        <Button size="lg" disabled={isBusy} onClick={() => onChange("resume")}>
          Resume
        </Button>
      ) : (
        <Button size="lg" disabled={isBusy} onClick={() => onChange("pause")}>
          Pause
        </Button>
      )}
      <Button size="lg" variant="outline" disabled={isBusy} onClick={() => onChange("stop")}>
        Stop
      </Button>
    </div>
  );
}
