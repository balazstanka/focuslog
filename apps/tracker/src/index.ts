import { RequestRejectedError } from "./api-client";
import { parseCliOptions, USAGE } from "./cli";
import { resolveConnectionSettings } from "./connection-settings";
import { describeError } from "./log";
import { runTracker } from "./tracker";

const HTTP_UNAUTHORIZED = 401;

async function main() {
  const options = parseCliOptions(process.argv.slice(2));
  if (options.help) {
    console.log(USAGE);
    return;
  }
  const { server, apiKey } = resolveConnectionSettings(options);
  if (!apiKey) {
    throw new Error(
      `No API key found for ${server}. Add this computer on the Devices page of the web app, then start the tracker with -k <key>.`,
    );
  }
  await runTracker({ server, apiKey }, createStopSignal());
}

function createStopSignal() {
  const controller = new AbortController();
  for (const signal of ["SIGINT", "SIGTERM", "SIGHUP"] as const) {
    process.once(signal, () => controller.abort());
  }
  return controller.signal;
}

function describeFatalError(error: unknown) {
  if (error instanceof RequestRejectedError && error.status === HTTP_UNAUTHORIZED) {
    return `Authentication failed: ${error.message}. The key is wrong or its device was deleted. Create a new one on the Devices page of the web app and pass it with -k <key>.`;
  }
  return describeError(error);
}

try {
  await main();
} catch (error) {
  console.error(describeFatalError(error));
  process.exitCode = 1;
}
