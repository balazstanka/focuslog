export function OnlineDot({ isOnline }: { isOnline: boolean }) {
  return (
    <span
      className={
        isOnline
          ? "size-2 rounded-full bg-primary"
          : "size-2 rounded-full border border-muted-foreground"
      }
    />
  );
}
