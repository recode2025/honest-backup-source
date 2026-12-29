import { getTranslations } from 'next-intl/server';
import type { Metadata } from 'next';
import { Clock3, FileBox, Layers3, Mail, MapPin, MessageCircle, PackageCheck, Phone, QrCode, X } from 'lucide-react';
import { getSiteConfig } from '@/lib/config';
import { pageMetadata } from '@/lib/site-metadata';
import { getProductNames } from '@/lib/catalog';
import { textOf } from '@/components/catalog-content';
import PageHeader from '@/components/PageHeader';
import CatalogImage from '@/components/CatalogImage';
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import ContactClient from './ContactClient';
import { quoteIds } from '../products/quote';

export const dynamic = 'force-dynamic';
type Props = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ subject?: string | string[]; items?: string | string[] }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'Contact' });
  return pageMetadata(locale, '/contact', t('title'), t('formDesc'));
}

async function quoteMessage(locale: string, items: string | string[] | undefined) {
  const ids = quoteIds(typeof items === 'string' ? items : undefined);
  if (!ids.length) return '';

  // Resolve current, published names in the contact page's language.
  const products = await getProductNames(ids);
  const lines = ids.flatMap(id => {
    const product = products.find(item => item.id === id);
    if (!product) return [];
    const name = textOf(product.name, locale).replace(/\s+/g, ' ').trim();
    const shortened = Array.from(name).slice(0, 100).join('');
    return ['• ' + shortened + (shortened.length < name.length ? '…' : '') + ' (#' + String(id).padStart(4, '0') + ')'];
  });
  if (!lines.length) return '';
  const intro = locale === 'zh' ? '请提供以下产品的报价和交期。'
    : locale === 'ja' ? '次の製品の見積もりと納期を教えてください。'
    : 'Please send a quote and lead time for the following products.';
  return [intro, ...lines].join('\n');
}

export default async function ContactPage({ params, searchParams }: Props) {
  const { locale } = await params;
  const { subject, items } = await searchParams;
  const [t, config, list] = await Promise.all([
    getTranslations({ locale, namespace: 'Contact' }),
    getSiteConfig(),
    quoteMessage(locale, items),
  ]);
  const product = typeof subject === 'string' ? subject.trim().slice(0, 240) : '';
  const inquiry = locale === 'zh' ? `我想咨询“${product}”的报价和交期。`
    : locale === 'ja' ? `「${product}」の見積もりと納期を教えてください。`
    : `Please send a quote and lead time for ${product}.`;
  const initialMessage = list || (product ? inquiry : '');
  const address = textOf(config.contactAddress || config.address, locale);
  const email = config.email || config.contactEmail;
  const phone = config.phone;
  const line = 'flex min-h-11 items-center gap-4 rounded-lg text-base font-medium wrap-anywhere';
  const icon = 'size-5 shrink-0 text-primary';
  const preparation = [
    { name: 'drawing', Icon: FileBox }, { name: 'spec', Icon: Layers3 }, { name: 'qty', Icon: PackageCheck },
  ];

  return (
    <>
      <PageHeader section="contact" title={t('title')} subtitle={t('infoDesc')} backgroundImage={config.hero_contact_bg} />
      <div className="site-width grid items-start gap-10 py-10 md:py-14 lg:grid-cols-[minmax(0,0.78fr)_minmax(0,1.22fr)] lg:gap-14 lg:py-16 xl:gap-24">
        <section className="order-last min-w-0 lg:order-first lg:pt-3">
          <h2 className="text-[1.75rem] font-semibold leading-tight tracking-tight sm:text-[2rem]">{t('prep')}</h2>
          <ul className="mt-7 grid gap-6 sm:grid-cols-3 lg:grid-cols-1 lg:gap-8">
            {preparation.map(({ name, Icon }) => (
              <li key={name} className="flex gap-4 sm:flex-col lg:flex-row">
                <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-primary/[.08] text-primary">
                  <Icon className="size-6" aria-hidden />
                </span>
                <div>
                  <h3 className="text-lg font-semibold">{t(name + 'Title')}</h3>
                  <p className="mt-1.5 text-[.9375rem] leading-7 text-muted-foreground">{t(name + 'Description')}</p>
                </div>
              </li>
            ))}
          </ul>
          {(email || phone || address || config.wechat || config.wechatQr) && (
          <address className="mt-8 space-y-1 border-t pt-7 not-italic" aria-label={t('contactInfo')}>
            <h2 className="mb-3 text-xl font-semibold">{t('contactInfo')}</h2>
            {email && <a href={'mailto:' + email} className={line + ' hover:text-primary hover:underline'}>
              <Mail aria-hidden className={icon} />
              <span><span className="sr-only">{t('emailLabel')} </span>{email}</span>
            </a>}
            {phone && <a href={'tel:' + phone.replace(/[^+\d]/g, '')} className={line + ' hover:text-primary hover:underline'}>
              <Phone aria-hidden className={icon} />
              <span><span className="sr-only">{t('phoneLabel')} </span>{phone}</span>
            </a>}
            {address && <p className={line}>
              <MapPin aria-hidden className={icon} />
              <span><span className="sr-only">{t('addressLabel')} </span>{address}</span>
            </p>}
            {config.wechatQr ? (
              <Dialog>
                <DialogTrigger className={line + ' hover:text-primary hover:underline'}>
                  <QrCode className={icon} aria-hidden /> {t('wechat')} · {t('scanQr')}
                </DialogTrigger>
                <DialogContent className="max-h-[90dvh] justify-items-center overflow-y-auto rounded-[1.375rem] py-10 text-center sm:max-w-sm" showCloseButton={false}>
                  <DialogClose className="absolute right-2 top-2 grid size-11 place-items-center rounded-full hover:bg-muted"
                    aria-label={locale === 'zh' ? '关闭' : locale === 'ja' ? '閉じる' : 'Close'}>
                    <X className="size-5" aria-hidden />
                  </DialogClose>
                  <DialogTitle>{t('wechat')}</DialogTitle>
                  <DialogDescription>{t('wechatTip')}</DialogDescription>
                  <div className="relative aspect-square w-full max-w-56 rounded-2xl bg-white">
                    <CatalogImage src={config.wechatQr} alt={t('wechatQr')} width={480} sizes="224px" className="object-contain p-2" />
                  </div>
                  {config.wechat && <p>{config.wechat}</p>}
                </DialogContent>
              </Dialog>
            ) : config.wechat && (
              <p className={line}><MessageCircle className={icon} aria-hidden />{t('wechat')} · {config.wechat}</p>
            )}
          </address>)}
          <p className="mt-5 flex items-center gap-3 border-t pt-6 text-sm text-muted-foreground lg:mt-8">
            <Clock3 className="size-4 shrink-0" aria-hidden />
            <span>{t('responseTimeLabel')} {t('responseTimeValue')}</span>
          </p>
        </section>
        <ContactClient key={initialMessage} initialMessage={initialMessage} />
      </div>
    </>
  );
}
