// Signed-out pages: a soft ground, the brand header and one frosted card; signed-in people go straight to Today
import { redirect } from "next/navigation";
import { BrandPanel } from "@/components/auth/brand-panel";
import { getSessionUser } from "@/server/auth";

export default async function AuthLayout({ children }: LayoutProps<"/">) {
  if (await getSessionUser()) redirect("/today");
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-8 bg-surface-page px-4 py-10">
      <BrandPanel />
      <main className="w-full max-w-md rounded-3xl border border-border bg-white/80 p-6 shadow-float backdrop-blur-card sm:p-8">{children}</main>
      <p className="m-0 flex items-center gap-2 font-reading text-caption text-fg-secondary">
        <span className="size-2 rounded-full bg-brand" aria-hidden />
        Kotila Farms Ltd · internal use
      </p>
    </div>
  );
}
