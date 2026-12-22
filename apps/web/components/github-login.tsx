import { fetchAuthProviders } from "@/lib/auth-providers";
import { GithubButton } from "./github-button";

export async function GithubLogin() {
  const { github } = await fetchAuthProviders();
  return github ? <GithubButton /> : null;
}
