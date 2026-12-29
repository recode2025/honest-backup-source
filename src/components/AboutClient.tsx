import { ArrowRight, Check, ClipboardCheck, PackageCheck, ScanLine } from 'lucide-react';
import { getLocale, getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/routing';
import { getLocalizedContent } from '@/utils/locale';
import { Button } from '@/components/ui/button';
import SectionMark from '@/components/SectionMark';
import PageHeader from '@/components/PageHeader';
import CatalogImage from '@/components/CatalogImage';

type Entry = Record<string, unknown>;

function list(value: string | undefined, fallback: Entry[]): Entry[] {
  if (!value) return fallback;
  try {
    const parsed: unknown = JSON.parse(value);
    if (Array.isArray(parsed)) return parsed.filter(item => item && typeof item === 'object');
  } catch {
    // Legacy text settings have no structured list.
  }
  return fallback;
}

const heading = 'text-[1.65rem] font-semibold leading-snug tracking-tight sm:text-3xl lg:text-4xl';
const body = 'space-y-4 text-base leading-relaxed text-muted-foreground sm:text-[1.0625rem] sm:leading-[1.8]';

export default async function About({ siteConfig }: { siteConfig: Record<string, string> }) {
  const [locale, t] = await Promise.all([getLocale(), getTranslations()]);
  const text = (value: unknown) => getLocalizedContent(value, locale);
  const translate = (zh: string, en: string, ja: string) => text({ zh, en, ja });
  const setting = (key: string, fallback: string) => text(siteConfig['about_' + key]) || fallback;

  const years = list(siteConfig.about_milestones, []);
  const valueIcons = [ScanLine, ClipboardCheck, PackageCheck];
  const values = list(siteConfig.about_values, [
    {
      title: translate('精度优先', 'Precision', '精度の追求'),
      desc: translate('从图纸中识别配合面和关键公差，再确定装夹、切削与测量方式。', 'We identify mating surfaces and critical tolerances before planning workholding, machining and inspection.', 'はめ合い面と重要な公差を確認し、固定、切削、測定の方法を決めます。'),
    },
    {
      title: translate('过程透明', 'Traceability', '工程の透明性'),
      desc: translate('从原材料到成品，记录每道工序的加工和检验数据。', 'Trace each part back to its material, machining steps and inspection results.', '材料から完成品まで、各工程の加工・検査データを記録します。'),
    },
    {
      title: translate('可靠交付', 'Reliable delivery', '確実な納品'),
      desc: translate('将采购、排产和检测安排在同一份交付计划中。', 'We coordinate sourcing, production and testing against one delivery schedule.', '調達、生産、検査をひとつの納入計画にまとめます。'),
    },
  ]);
  const capabilities = list(siteConfig.about_capabilities, [
    { text: translate('多轴联动加工、精密磨削、表面处理与装配', 'Multi-axis machining, precision grinding, finishing and assembly', '多軸加工、精密研削、表面処理、組み立て') },
    { text: translate('尺寸检测与可靠性验证', 'Dimensional inspection and reliability testing', '寸法検査と信頼性評価') },
    { text: translate('首件确认、批次抽检与尺寸记录', 'First article inspection, batch sampling and measurement records', '初品確認、ロット検査、寸法の記録') },
    { text: translate('从工艺评审、试制到批量交付的技术支持', 'Engineering support from design review to volume production', '工程審査から試作・量産までの技術支援') },
  ]);
  const tags = list(siteConfig.about_cap_tags, [
    { text: translate('精密计量实验室', 'Metrology lab', '精密測定室') },
    { text: translate('全程可追溯', 'Full traceability', '全工程の追跡') },
    { text: translate('快速试制', 'Rapid prototyping', '短納期試作') },
    { text: translate('批量生产', 'Volume production', '量産対応') },
  ]);
  const configured = [1, 2, 3, 4].map(i => [
    setting('stat_' + i + '_val', ''), setting('stat_' + i + '_label', ''),
  ]).filter(([value]) => value);
  const stats = configured.length ? configured : [
    ['CNC', translate('多轴精密加工', 'Multi-axis machining', '多軸精密加工')],
    ['EDM', translate('电火花加工', 'Electrical discharge machining', '放電加工')],
    ['CMM', translate('三坐标检测', 'Coordinate inspection', '三次元測定')],
    ['CAD', translate('图纸与模型评审', 'Drawing review', '図面とモデルの確認')],
  ];

  return (
    <div className="wrap-anywhere">
      <PageHeader section="about"
        title={setting('page_title', t('Navbar.about'))}
        subtitle={setting('page_subtitle', translate(
          '从图纸评审到零件交付，我们把设计中的关键尺寸落实到每一道加工和检测工序。',
          'From drawing review to delivery, we carry critical dimensions through each machining and inspection step.',
          '図面の検討から納入まで、設計上の重要な寸法を加工・検査の各工程で確認します。',
        ))}
        backgroundImage={siteConfig.hero_about_bg}
      />
      <div className="site-width">
        <dl className={'grid gap-x-5 gap-y-8 border-b py-9 sm:py-12 ' +
          (stats.length === 1 ? 'grid-cols-1' : stats.length === 2 ? 'grid-cols-2' : stats.length === 3 ? 'grid-cols-2 md:grid-cols-3' : 'grid-cols-2 md:grid-cols-4')}>
          {stats.map(([value, label], i) => (
            <div key={i} className="flex min-w-0 flex-col-reverse justify-end gap-2 text-center md:border-l md:first:border-0">
              <dt className="text-sm text-muted-foreground sm:text-base">{label}</dt>
              <dd className="text-[2rem] font-semibold tracking-[-.04em] text-primary tabular-nums sm:text-[2.65rem]">{value}</dd>
            </div>
          ))}
        </dl>
        <section className="grid gap-6 py-14 sm:py-20 lg:grid-cols-[1fr_1.4fr] lg:gap-14">
          <div>
            <SectionMark>Engineering</SectionMark>
            <h2 className="section-title mt-4">{setting('intro_title', translate('从一张图纸到批量交付', 'From drawing to delivery', '図面から量産まで'))}</h2>
          </div>
          <div className={body}>
            <p>{setting('intro_desc_1', translate(
              '在零件成形前，工程师会先评审图纸中的材料、装配关系与关键公差，找出复杂结构的加工难点，与客户确认可行的工艺方案。',
              'Before machining, our engineers review the material, assembly interfaces and critical tolerances on each drawing. Together with the customer, we decide how to make the most complex features.',
              '加工前に、図面から材料、組み立ての条件、重要公差を確認します。複雑な形状の加工方法はお客様と協議して決めます。',
            ))}</p>
            <p>{setting('intro_desc_2', translate(
              '试制时记录刀具、工序和检测结果。进入量产后，这些记录让不同批次的零件也能达到一致的装配要求。',
              'Tooling, operations and measurements from the first prototypes guide production so parts from different batches fit the same assembly.',
              '試作時の工具、加工手順、測定結果を記録し、量産でもロットごとの組み立て精度を保ちます。',
            ))}</p>
          </div>
        </section>
      </div>

      {values.length > 0 && (
        <section className="bg-[#0b1626] py-14 text-white sm:py-20">
          <div className="site-width">
            <h2 className={heading}>{setting('values_title', translate('我们的核心价值', 'Our principles', '大切にすること'))}</h2>
            <ul className="mt-8 grid gap-8 sm:mt-12 md:grid-cols-3 md:gap-12">
              {values.map((value, i) => {
                const Icon = valueIcons[i % valueIcons.length];
                return (
                  <li key={i} className="border-t border-white/20 pt-6">
                    <Icon className="mb-5 size-7 text-[#83b9ff]" aria-hidden />
                    <h3 className="mb-3 text-xl font-semibold sm:text-2xl">{text(value.title)}</h3>
                    <p className="leading-7 text-[#ccd8ec]">{text(value.desc)}</p>
                  </li>
                );
              })}
            </ul>
          </div>
        </section>
      )}

      <div className="site-width divide-y">
        {(years.length > 0 || capabilities.length > 0 || tags.length > 0) && (
          <div className="grid items-center gap-10 py-14 sm:py-20 lg:grid-cols-2 lg:gap-16">
            <div className="relative aspect-[1.38] overflow-hidden rounded-[1.6rem] bg-muted">
              <CatalogImage src="/images/honest-hobbing.webp" width={1200} sizes="(min-width:1024px) 46vw, 100vw"
                className="object-cover object-[90%_50%]" alt={t('Home.method3')} />
            </div>
            {years.length > 0 && (
              <section className="order-last lg:col-span-2">
                <h2 className={heading}>{setting('milestones_title', translate('发展里程碑', 'Milestones', '沿革'))}</h2>
                <ol className="mt-8 grid gap-8 md:grid-cols-2 xl:grid-cols-4">
                  {years.map((item, i) => (
                    <li key={i} className="flex flex-col gap-3 border-t pt-5">
                      <span className="text-3xl font-semibold tabular-nums text-primary">{String(item.year ?? '')}</span>
                      <span className="leading-relaxed text-muted-foreground">{text(item.content)}</span>
                    </li>
                  ))}
                </ol>
              </section>
            )}
            {(capabilities.length > 0 || tags.length > 0) && (
              <section id="capabilities">
                <SectionMark>Capabilities</SectionMark>
                <h2 className="section-title mt-4">{setting('cap_title', translate('制造与检测能力', 'Machining and inspection', '加工・検査技術'))}</h2>
                <ul className="mt-8 space-y-5">
                  {capabilities.map((item, i) => (
                    <li key={i} className="flex items-start gap-3 leading-relaxed text-muted-foreground">
                      <Check className="mt-1 size-5 shrink-0 text-primary" aria-hidden />{text(item.text)}
                    </li>
                  ))}
                </ul>
                <ul className="mt-7 flex flex-wrap gap-2">
                  {tags.map((item, i) => <li key={i} className="rounded-full bg-muted px-4 py-2 text-sm">{text(item.text)}</li>)}
                </ul>
              </section>
            )}
          </div>
        )}

        <div className="grid gap-12 py-14 sm:py-20 lg:grid-cols-2 lg:gap-20">
          <section>
            <h2 className={heading}>{setting('team_title', translate('团队与协作', 'Our engineering team', 'チーム体制'))}</h2>
            <div className={body + ' mt-6'}>
              <p>{setting('team_desc_1', translate(
                '材料、工艺、质量与生产管理工程师共同参与设计评审，尽早发现制造问题，减少反复试制。',
                'Materials, process, quality and production engineers review designs together to catch manufacturing issues before prototyping.',
                '材料・工程・品質・生産管理の技術者が設計審査に参加し、製造上の課題を早期に発見します。',
              ))}</p>
              <p>{setting('team_desc_2', translate(
                '从研发到交付，各团队共享图纸版本、进度和检测结果。',
                'Design, machining and delivery teams share drawings, schedules and inspection records.',
                '開発から納入まで、図面の改訂情報、進捗、検査結果を共有します。',
              ))}</p>
            </div>
          </section>
          <section>
            <h2 className={heading}>{setting('global_title', translate('交付与服务', 'Delivery and service', '納入とサポート'))}</h2>
            <div className={body + ' mt-6'}>
              <p>{setting('global_desc', translate(
                '根据零件特性和交货地点选择包装与运输方案，确认每一批的交付要求。',
                'We select packaging and shipping methods to suit the parts and their destination.',
                '部品の特性や納入先に合わせて梱包方法や輸送手段を選び、ロットごとの納入条件を確認します。',
              ))}</p>
              <p>
                <strong className="mr-3 font-semibold text-foreground">{setting('global_item1_title', translate('绿色制造', 'Sustainability', '環境への配慮'))}</strong>
                {setting('global_item1_desc', translate('提高材料利用率，减少生产能耗。', 'We reduce material waste and energy consumption.', '材料の歩留まりを向上し、消費エネルギーを削減します。'))}
              </p>
              <p>
                <strong className="mr-3 font-semibold text-foreground">{setting('global_item2_title', translate('客户支持', 'Customer support', 'お客様サポート'))}</strong>
                {setting('global_item2_desc', translate('及时跟进客户反馈，持续改进工艺。', 'Customer feedback guides process improvements.', 'お客様の声を工程改善に生かします。'))}
              </p>
            </div>
          </section>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-8 py-10 sm:py-14">
          <Button asChild className="h-auto min-h-12 rounded-full text-base has-[>svg]:px-7">
            <Link href="/contact#inquiry">{t('Home.drawingQuote')} <ArrowRight aria-hidden /></Link>
          </Button>
          {siteConfig.wechatQr && (
            <div className="flex flex-wrap items-center gap-4">
              <div className="relative size-32 rounded-xl bg-white">
                <CatalogImage src={siteConfig.wechatQr} width={480} sizes="128px" alt={t('Contact.wechatQr')} className="object-contain p-1" />
              </div>
              <div>
                <h2 className="font-semibold">{setting('wechat_title', t('Contact.wechat'))}</h2>
                {siteConfig.wechat && <p className="mt-1 text-muted-foreground">{siteConfig.wechat}</p>}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
