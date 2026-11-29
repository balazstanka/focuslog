import { Navbar } from "@/components/navbar";
import { Providers } from "./providers";

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <Providers>
      <Navbar />
      <main className="flex flex-1 flex-col px-4 py-6">{children}</main>
    </Providers>
  );
}
