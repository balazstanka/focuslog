import type { SessionKind } from "@focuslog/shared";

const CHIME_NOTES_HZ = [880, 660, 880];
const CHIME_NOTE_SECONDS = 0.18;

const BLOCK_ENDED_MESSAGES: Record<SessionKind, { title: string; body: string }> = {
  work: { title: "Work block finished", body: "Time for a break." },
  break: { title: "Break is over", body: "Ready for the next work block?" },
};

export async function requestNotificationPermission() {
  if (!("Notification" in window) || Notification.permission !== "default") {
    return;
  }
  await Notification.requestPermission();
}

export function notifyBlockEnded(kind: SessionKind) {
  playChime();
  if (!("Notification" in window) || Notification.permission !== "granted") {
    return;
  }
  const { title, body } = BLOCK_ENDED_MESSAGES[kind];
  new Notification(title, { body, tag: "focuslog-timer" });
}

function playChime() {
  try {
    const context = new AudioContext();
    CHIME_NOTES_HZ.forEach((frequency, index) => {
      const startAt = context.currentTime + index * CHIME_NOTE_SECONDS;
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.frequency.value = frequency;
      gain.gain.setValueAtTime(0.2, startAt);
      gain.gain.exponentialRampToValueAtTime(0.001, startAt + CHIME_NOTE_SECONDS);
      oscillator.connect(gain).connect(context.destination);
      oscillator.start(startAt);
      oscillator.stop(startAt + CHIME_NOTE_SECONDS);
    });
    window.setTimeout(
      () => context.close(),
      CHIME_NOTES_HZ.length * CHIME_NOTE_SECONDS * 1000 + 200,
    );
  } catch {
    return;
  }
}
