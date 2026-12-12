const DEFAULT_PORT = 3000;
const HTTP_SCHEME = /^https?:\/\//i;
const EXPLICIT_PORT = /:\d+(?:\/|$)/;

export function parseServerUrl(address: string) {
  const hasScheme = HTTP_SCHEME.test(address);
  if (!hasScheme && address.includes("://")) {
    throw new Error(`"${address}" is not an http or https address.`);
  }
  const candidate = hasScheme ? address : `http://${address}`;
  if (!URL.canParse(candidate)) {
    throw new Error(`"${address}" is not a valid server address.`);
  }
  const url = new URL(candidate);
  if (!hasScheme && !EXPLICIT_PORT.test(address)) {
    url.port = String(DEFAULT_PORT);
  }
  return (url.origin + url.pathname).replace(/\/+$/, "");
}
