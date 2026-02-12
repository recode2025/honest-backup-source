import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { getNavbarLinks } from "@/lib/navbar";
import { getSiteConfig } from "@/lib/config";

export default async function SiteLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const rawLinks = await getNavbarLinks();
  const navbarLinks = rawLinks.map(link => ({
    id: link.id,
    label: typeof link.label === 'string'
      ? link.label
      : link.label && typeof link.label === 'object' && !Array.isArray(link.label)
        ? link.label
        : '',
    href: link.href,
    icon: link.icon || undefined,
    order: link.order
  }));
  const siteConfig = await getSiteConfig();

  return (
    <>
      <Navbar initialLinks={navbarLinks} initialConfig={siteConfig} />
      <main className="flex-grow">
        {children}
      </main>
      <Footer initialConfig={siteConfig} />
    </>
  );
}
