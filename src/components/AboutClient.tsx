'use client';

import PageHeader from '@/components/PageHeader';
import { useLocale } from 'next-intl';
import { getLocalizedContent } from '@/utils/locale';
import { GlobalOutlined, CheckCircleOutlined, WechatOutlined } from '@ant-design/icons';
import Image from 'next/image';

interface AboutClientProps {
  siteConfig: Record<string, string>;
}

interface Milestone {
  year: string;
  content: Record<string, string>;
}

interface CoreValue {
  title: Record<string, string>;
  desc: Record<string, string>;
}

export default function AboutClient({ siteConfig }: AboutClientProps) {
  const locale = useLocale();
  const backgroundImage = siteConfig?.hero_about_bg || undefined;
  
  // Helper to parse JSON or return default
  const getList = <T,>(key: string, defaultList: T[]): T[] => {
    if (siteConfig?.[key]) {
      try {
        const parsed = JSON.parse(siteConfig[key]);
        if (Array.isArray(parsed)) return parsed;
      } catch {
        // console.error('Failed to parse config key:', key);
      }
    }
    return defaultList;
  };

  const getText = (key: string, defaultText: string) => {
    return (siteConfig?.[key] && getLocalizedContent(siteConfig[key], locale)) || defaultText;
  };

  // --- Defaults ---

  const defaultMilestones: Milestone[] = [
    { year: '2016', content: { zh: '建立精密加工实验线，形成核心工艺与质量标准。', en: 'Established precision machining pilot line.' } },
    { year: '2019', content: { zh: '通过多项质量体系认证，进入航空与医疗行业供应链。', en: 'Passed multiple quality system certifications.' } },
    { year: '2022', content: { zh: '完成数字化升级，产线实现实时监控与可追溯制造。', en: 'Completed digital upgrade for real-time monitoring.' } },
    { year: '2025', content: { zh: '服务网络扩展至30+国家地区，交付能力持续提升。', en: 'Service network expanded to 30+ countries.' } },
  ];

  const defaultValues: CoreValue[] = [
    { title: { zh: '精度优先', en: 'Precision First' }, desc: { zh: '以微米级标准规划工艺与检验，确保关键尺寸稳定可靠。', en: 'Planning process and inspection with micron-level standards.' } },
    { title: { zh: '过程透明', en: 'Transparent Process' }, desc: { zh: '覆盖全流程数据记录与追溯，质量状态清晰可见。', en: 'Full-process data recording and traceability.' } },
    { title: { zh: '交付可信', en: 'Reliable Delivery' }, desc: { zh: '标准化排产与供应链协同，让交期更可控。', en: 'Standardized scheduling and supply chain collaboration.' } },
  ];

  const milestones = getList<Milestone>('about_milestones', defaultMilestones);
  const coreValues = getList<CoreValue>('about_values', defaultValues);
  
  // Intro
  const introTitle = getText('about_intro_title', '让精密制造成为竞争力');
  const introDesc1 = getText('about_intro_desc_1', '我们是一家深耕高精度零部件制造的技术型企业，服务航空航天、医疗设备、新能源与高端装备等行业。凭借稳定的工艺体系、完善的质量管理与快速响应能力，帮助客户把复杂结构一次做对。');
  const introDesc2 = getText('about_intro_desc_2', '从材料选择、工艺评审到批量交付，我们坚持以数据驱动决策，以流程保障一致性。每一件零件都可追溯、可验证、可复制。');

  // Stats
  const stat1Val = siteConfig?.about_stat_1_val || '15+';
  const stat1Label = getText('about_stat_1_label', '年行业经验');
  const stat2Val = siteConfig?.about_stat_2_val || '50+';
  const stat2Label = getText('about_stat_2_label', '高精度设备');
  const stat3Val = siteConfig?.about_stat_3_val || '50+';
  const stat3Label = getText('about_stat_3_label', '合作客户');
  const stat4Val = siteConfig?.about_stat_4_val || '100%';
  const stat4Label = getText('about_stat_4_label', '准时交付率');

  // Capabilities
  const capTitle = getText('about_cap_title', '能力与资质');
  const capList = getList('about_capabilities', [
    { text: { zh: '多轴联动加工、精密磨削、复杂表面处理与装配能力', en: 'Multi-axis machining, precision grinding, assembly.' } },
    { text: { zh: '完备的尺寸检测与可靠性验证体系', en: 'Complete dimensional inspection and reliability verification.' } },
    { text: { zh: '符合 ISO 9001、IATF 16949 等标准的质量流程', en: 'Quality processes compliant with ISO 9001, IATF 16949.' } },
    { text: { zh: '可提供工艺评审、试制到批量交付的全周期支持', en: 'Full-cycle support from process review to batch delivery.' } }
  ]);
  
  const capTags = getList('about_cap_tags', [
    { text: { zh: '精密计量实验室', en: 'Metrology Lab' } },
    { text: { zh: '全流程可追溯', en: 'Full Traceability' } },
    { text: { zh: '快速试制交付', en: 'Rapid Prototyping' } },
    { text: { zh: '稳定批量产能', en: 'Stable Mass Production' } }
  ]);

  // Team
  const teamTitle = getText('about_team_title', '团队与协作');
  const teamDesc1 = getText('about_team_desc_1', '我们的工程团队由材料、工艺、质量与生产管理专家组成，能够在设计阶段提出可制造性建议，缩短验证周期并降低迭代成本。');
  const teamDesc2 = getText('about_team_desc_2', '以客户目标为导向，我们建立跨部门协作机制，让研发、工艺与交付团队保持同一节奏。');

  // Global Service
  const globalTitle = getText('about_global_title', '全球服务与可持续');
  const globalDesc = getText('about_global_desc', '覆盖亚太、欧洲与北美的合作伙伴网络，让我们能够快速响应区域交付需求，同时保持统一质量标准。');
  const globalItem1Title = getText('about_global_item1_title', '绿色制造');
  const globalItem1Desc = getText('about_global_item1_desc', '优化材料利用率与能耗结构，持续降低碳足迹。');
  const globalItem2Title = getText('about_global_item2_title', '客户成功');
  const globalItem2Desc = getText('about_global_item2_desc', '提供快速响应与持续改进机制，保障项目稳定推进。');

  const breadcrumbItems = [
    { title: getText('about_page_title', '关于我们') }
  ];

  return (
    <div className="bg-white">
      <PageHeader
        title={getText('about_page_title', '关于我们')}
        subtitle={getText('about_page_subtitle', '以精密工艺驱动质量，以数据透明保障交付，做您值得信赖的制造伙伴。')}
        breadcrumbItems={breadcrumbItems}
        backgroundImage={backgroundImage}
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 sm:py-32 space-y-32 sm:space-y-40">
          {/* Intro Section */}
          <section className="grid gap-16 lg:grid-cols-2 lg:items-center">
            <div className="space-y-8">
              {/* Section Badge */}
              <div className="inline-flex items-center gap-2 bg-blue-100 text-blue-700 px-4 py-2 rounded-full text-xs font-semibold">
                <CheckCircleOutlined />
                <span>About Us</span>
              </div>

              <h2 className="text-4xl md:text-5xl font-bold text-gray-900 leading-tight">
                {introTitle}
              </h2>

              <div className="space-y-6">
                <p className="text-lg text-gray-700 leading-relaxed border-l-4 border-blue-500 pl-6 bg-blue-50 py-4 rounded-r">
                  {introDesc1}
                </p>
                <p className="text-base text-gray-600 leading-relaxed">
                  {introDesc2}
                </p>
              </div>
            </div>

            {/* Stats Grid */}
            <div className="bg-gray-50 rounded-xl border border-gray-200 p-6 shadow-sm">
              <div className="grid grid-cols-2 gap-4">
                {[
                  { val: stat1Val, label: stat1Label },
                  { val: stat2Val, label: stat2Label },
                  { val: stat3Val, label: stat3Label },
                  { val: stat4Val, label: stat4Label }
                ].map((stat, idx) => (
                  <div
                    key={idx}
                    className="group bg-white rounded-lg border border-gray-200 hover:border-blue-300 p-8 transition-all hover:shadow-md"
                  >
                    <div className="text-4xl font-bold text-blue-600 mb-2">
                      {stat.val}
                    </div>
                    <div className="text-sm text-gray-600 group-hover:text-gray-900 transition-colors">
                      {stat.label}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* Core Values */}
          <section>
            {/* Section Header */}
            <div className="text-center mb-12">
              <h3 className="text-3xl md:text-4xl font-bold text-gray-900 mb-2">
                {getText('about_values_title', '我们的核心价值')}
              </h3>
              <p className="text-gray-600">Our guiding principles</p>
            </div>

            {/* Value Cards */}
            <div className="grid md:grid-cols-3 gap-8">
              {coreValues.map((item, idx) => (
                <div
                  key={idx}
                  className="group bg-gray-50 hover:bg-white border border-gray-200 hover:border-blue-300 rounded-xl p-8 transition-all hover:shadow-lg"
                >
                  {/* Number Badge */}
                  <div className="inline-flex items-center justify-center w-12 h-12 bg-blue-600 text-white font-bold text-lg rounded-lg mb-6 group-hover:bg-blue-700 transition-colors">
                    {idx + 1}
                  </div>

                  {/* Content */}
                  <div className="text-xl font-bold text-gray-900 mb-4 group-hover:text-blue-600 transition-colors">
                    {getLocalizedContent(item.title, locale)}
                  </div>
                  <p className="text-gray-600 leading-relaxed">
                    {getLocalizedContent(item.desc, locale)}
                  </p>
                </div>
              ))}
            </div>
          </section>

          <section className="grid gap-16 lg:grid-cols-2">
            {/* Milestones - Technical Timeline */}
            <div>
              <h3 className="text-2xl font-bold text-zinc-900 mb-10 font-mono uppercase border-b border-zinc-200 pb-4 inline-block">
                {getText('about_milestones_title', '发展里程碑')}
              </h3>
              <div className="relative border-l border-zinc-300 ml-2 space-y-12 py-2">
                {milestones.map((item, idx) => (
                  <div key={idx} className="relative pl-10 group">
                    <span className="absolute -left-[5px] top-2 h-[9px] w-[9px] bg-white border border-zinc-400 group-hover:border-blue-600 group-hover:bg-blue-600 transition-colors rotate-45" />
                    <div className="flex flex-col gap-1">
                      <span className="text-xl font-bold text-zinc-900 font-mono group-hover:text-blue-600 transition-colors">{item.year}</span>
                      <span className="text-zinc-600 leading-relaxed">{getLocalizedContent(item.content, locale)}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Capabilities - Spec Sheet Style */}
            <div className="bg-zinc-50 p-8 md:p-10 border border-zinc-200">
              <h3 className="text-2xl font-bold text-zinc-900 mb-8 font-mono uppercase">
                {capTitle}
              </h3>
              <div className="space-y-6">
                {capList.map((item: { text: Record<string, string> }, idx: number) => (
                  <div key={idx} className="flex items-start gap-4 group">
                     <div className="mt-1.5 w-1.5 h-1.5 bg-blue-600 flex-shrink-0" />
                     <span className="text-zinc-700 group-hover:text-zinc-900 transition-colors">
                       {getLocalizedContent(item.text, locale)}
                     </span>
                  </div>
                ))}
              </div>
              <div className="mt-10 pt-8 border-t border-zinc-200 grid grid-cols-2 gap-4">
                {capTags.map((item: { text: Record<string, string> }, idx: number) => (
                  <div key={idx} className="bg-white border border-zinc-200 p-3 text-center text-sm font-mono text-zinc-600 uppercase tracking-wide hover:border-blue-600 hover:text-blue-600 transition-colors cursor-default">
                    {getLocalizedContent(item.text, locale)}
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* Team & Global */}
          <section className="grid lg:grid-cols-2 gap-8">
            {/* Team Section */}
            <div className="bg-blue-50 rounded-xl p-12 border border-blue-100">
              {/* Content */}
              <div>
                <div className="inline-flex items-center gap-2 bg-blue-100 text-blue-700 px-4 py-2 rounded-full text-xs font-semibold mb-6">
                  <CheckCircleOutlined />
                  <span>Team</span>
                </div>
                <h3 className="text-3xl font-bold text-gray-900 mb-6">
                  {teamTitle}
                </h3>
                <div className="space-y-4">
                  <p className="text-gray-700 leading-relaxed border-l-4 border-blue-500 pl-6 py-2">
                    {teamDesc1}
                  </p>
                  <p className="text-gray-600 leading-relaxed">
                    {teamDesc2}
                  </p>
                </div>
              </div>
            </div>

            {/* Global Section */}
            <div className="bg-gray-50 rounded-xl p-12 border border-gray-200">
              {/* Content */}
              <div>
                <div className="inline-flex items-center gap-2 bg-gray-200 text-gray-700 px-4 py-2 rounded-full text-xs font-semibold mb-6">
                  <GlobalOutlined />
                  <span>Global</span>
                </div>
                <h3 className="text-3xl font-bold text-gray-900 mb-6">
                  {globalTitle}
                </h3>
                <p className="text-gray-600 mb-8 leading-relaxed">
                  {globalDesc}
                </p>

                {/* Service Items */}
                <div className="space-y-6">
                  <div className="group">
                    <div className="flex items-start gap-3 mb-2">
                      <div className="mt-1.5 w-2 h-2 bg-blue-600 rounded-full flex-shrink-0"></div>
                      <div className="text-lg font-bold text-gray-900 group-hover:text-blue-600 transition-colors">
                        {globalItem1Title}
                      </div>
                    </div>
                    <p className="text-gray-600 pl-5">
                      {globalItem1Desc}
                    </p>
                  </div>

                  <div className="group">
                    <div className="flex items-start gap-3 mb-2">
                      <div className="mt-1.5 w-2 h-2 bg-blue-600 rounded-full flex-shrink-0"></div>
                      <div className="text-lg font-bold text-gray-900 group-hover:text-blue-600 transition-colors">
                        {globalItem2Title}
                      </div>
                    </div>
                    <p className="text-gray-600 pl-5">
                      {globalItem2Desc}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* WeChat QR Code */}
          {siteConfig?.wechatQr && (
            <section className="flex flex-col items-center text-center">
              <div className="inline-flex items-center gap-2 bg-green-100 text-green-700 px-4 py-2 rounded-full text-xs font-semibold mb-6">
                <WechatOutlined />
                <span>WeChat</span>
              </div>
              <h3 className="text-2xl font-bold text-gray-900 mb-8">
                {getText('about_wechat_title', locale === 'zh' ? '微信联系我们' : locale === 'ja' ? 'WeChatでお問い合わせ' : 'Contact Us on WeChat')}
              </h3>
              <div className="w-56 h-56 bg-white border-2 border-gray-200 rounded-xl p-2 shadow-sm">
                <Image
                  src={siteConfig.wechatQr}
                  alt="WeChat QR Code"
                  width={208}
                  height={208}
                  className="w-full h-full object-contain"
                  unoptimized
                />
              </div>
              {siteConfig?.wechat && (
                <p className="mt-4 text-gray-500 text-sm font-mono">{siteConfig.wechat}</p>
              )}
            </section>
          )}
        </div>
    </div>
  );
}