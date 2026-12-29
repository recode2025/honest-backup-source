import { ArrowLeft } from 'lucide-react';
import { Link } from '@/i18n/routing';
import CatalogImage from '@/components/CatalogImage';
import SectionMark from '@/components/SectionMark';

const sections = {
  products: { label: 'Product Catalog', image: '/images/honest-portfolio.webp' },
  about: { label: 'About Honest', image: '/images/honest-inspection.webp' },
  news: { label: 'Newsroom', image: '' },
  contact: { label: 'Get in touch', image: '/images/honest-drawing.webp' },
};

interface PageHeaderProps {
  section: keyof typeof sections;
  title: string;
  subtitle: string;
  backgroundImage?: string;
}

export default function PageHeader({ section, title, subtitle, backgroundImage }: PageHeaderProps) {
  const { label, image } = sections[section];
  const cover = backgroundImage || image;
  return (
    <header className="page-intro" data-page={section} data-cover={!!cover || undefined}
      data-custom={!!backgroundImage || undefined}>
      {cover && (
        <div className="page-intro-picture">
          <CatalogImage src={cover} alt="" width={1920} sizes="100vw" preload />
        </div>
      )}
      <div className="site-width">
        <SectionMark inverse={!!cover}>{label}</SectionMark>
        <h1>{title}</h1>
        <p className="page-intro-lead">{subtitle}</p>
      </div>
    </header>
  );
}

export function BackLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="group inline-flex min-h-11 items-center gap-3 rounded-full text-sm font-medium text-muted-foreground hover:text-primary">
      <span className="grid size-9 place-items-center rounded-full border bg-card transition-colors group-hover:border-primary">
        <ArrowLeft className="size-[1.125rem] motion-safe:transition-transform motion-safe:group-hover:-translate-x-0.5" aria-hidden />
      </span>
      {children}
    </Link>
  );
}
