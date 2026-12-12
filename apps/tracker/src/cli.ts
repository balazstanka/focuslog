import { parseArgs } from "node:util";

const SINGLE_DASH_LONG_OPTION = /^-(?=(?:server|key|help)(?:=|$))/;

export const USAGE = `Usage: pnpm tracker [-s <server>] [-k <key>]

  -s, --server <address>  Focuslog server: an IP address, a host name or a full URL
  -k, --key <key>         API key of this device, from the Devices page of the web app
  -h, --help              Show this help

Without http:// or https:// the address means http, on port 3000 unless it has a port.
The tracker remembers the server and the key after the first successful connection.`;

export function parseCliOptions(args: string[]) {
  const { values } = parseArgs({
    args: args.filter((arg) => arg !== "--").map(expandSingleDashOption),
    options: {
      server: { type: "string", short: "s" },
      key: { type: "string", short: "k" },
      help: { type: "boolean", short: "h" },
    },
  });
  return values;
}

// parseArgs reads "-server x" as "-s erver", so the long names get their second dash here.
function expandSingleDashOption(arg: string) {
  return arg.replace(SINGLE_DASH_LONG_OPTION, "--");
}
