export function log(message: string) {
  console.log(`[${new Date().toLocaleTimeString()}] ${message}`);
}

export function describeError(error: unknown) {
  return error instanceof Error ? error.message : String(error);
}
