import { cookies } from "next/headers";
import { FloatingButtons, Footer } from "@/components/footer";
import { Header } from "@/components/header";
import { PrefsProvider } from "@/components/prefs";
import { getSite } from "@/lib/data";
import type { Lang, Mode } from "@/lib/types";

export default async function SiteLayout({ children }: LayoutProps<"/">) {
  const jar = await cookies();
  const mode: Mode = jar.get("duyum-mode")?.value === "parent" ? "parent" : "kid";
  const lang: Lang = jar.get("duyum-lang")?.value === "ru" ? "ru" : "az";
  const site = await getSite();

  return (
    <PrefsProvider initialMode={mode} initialLang={lang}>
      {process.env.NEXT_PUBLIC_DUYUM_DEMO_MODE === "1" && (
        <p className="bg-grape px-4 py-2 text-center text-sm font-bold text-white">
          {lang === "ru"
            ? "Демо-версия. Не отправляйте реальные данные о себе или о ребёнке."
            : "Demo saytıdır. Özünüz və ya uşağınız barədə real məlumat göndərməyin."}
        </p>
      )}
      <Header site={site} />
      <main className="min-h-[60vh]">{children}</main>
      <Footer site={site} />
      <FloatingButtons site={site} />
    </PrefsProvider>
  );
}
