export type ServerClock = ReturnType<typeof createServerClock>;

export function createServerClock() {
  let offsetMs = 0;

  return {
    now() {
      return Date.now() + offsetMs;
    },
    async syncWith<T extends { serverTime: number }>(request: () => Promise<T>) {
      const sentAt = Date.now();
      const response = await request();
      const midpoint = (sentAt + Date.now()) / 2;
      offsetMs = Math.round(response.serverTime - midpoint);
      return response;
    },
  };
}
