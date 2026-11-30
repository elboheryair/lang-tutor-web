import { AppNav } from "@/components/app-nav";
import { InterfaceLanguageProvider } from "@/components/interface-language-provider";
import { getInterfaceLanguageFromProfile, getProfileForUser } from "@/lib/profiles";
import { requireUser } from "@/lib/auth/require-user";
import { Suspense } from "react";

export const instant = false;

async function AuthenticatedLanguageShell({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireUser();
  const profile = await getProfileForUser(user.id);
  const interfaceLanguage = getInterfaceLanguageFromProfile(profile);

  return (
    <InterfaceLanguageProvider initialLanguage={interfaceLanguage}>
      <Suspense
        fallback={
          <header className="sticky top-0 z-30 border-b border-white/10 bg-zinc-950/80 px-6 py-4 backdrop-blur-md">
            <span className="text-sm font-semibold text-white">Lang Tutor</span>
          </header>
        }
      >
        <AppNav />
      </Suspense>
      <main className="mx-auto w-full max-w-6xl flex-1 px-6 py-10">{children}</main>
    </InterfaceLanguageProvider>
  );
}

export default function AuthenticatedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-full flex-col bg-zinc-950 text-zinc-100">
      <Suspense
        fallback={
          <main className="mx-auto w-full max-w-6xl flex-1 px-6 py-10">
            {children}
          </main>
        }
      >
        <AuthenticatedLanguageShell>{children}</AuthenticatedLanguageShell>
      </Suspense>
    </div>
  );
}