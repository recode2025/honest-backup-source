'use client';

import PageHeader from '@/components/PageHeader';
import { useLocale } from 'next-intl';
import { getLocalizedContent } from '@/utils/locale';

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
  const stat1Val = siteConfig?.about_stat_1_val || '25+';
  const stat1Label = getText('about_stat_1_label', '年行业经验');
  const stat2Val = siteConfig?.about_stat_2_val || '200+';
  const stat2Label = getText('about_stat_2_label', '高精度设备');
  const stat3Val = siteConfig?.about_stat_3_val || '500+';
  const stat3Label = getText('about_stat_3_label', '合作客户');
  const stat4Val = siteConfig?.about_stat_4_val || '99.8%';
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
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24 space-y-24 sm:space-y-32">
          {/* Intro Section */}
          <section className="grid gap-12 lg:grid-cols-2 lg:items-start">
            <div className="space-y-8">
              <h2 className="text-3xl md:text-4xl font-bold text-zinc-900 tracking-tight">{introTitle}</h2>
              <div className="space-y-6">
                <p className="text-lg text-zinc-600 leading-relaxed border-l-2 border-blue-600 pl-6">
                  {introDesc1}
                </p>
                <p className="text-lg text-zinc-600 leading-relaxed">
                  {introDesc2}
                </p>
              </div>
            </div>
            
            {/* Stats Grid - Industrial Style */}
            <div className="grid grid-cols-2 border-t border-l border-zinc-200">
              <div className="p-8 border-r border-b border-zinc-200 hover:bg-zinc-50 transition-colors group">
                <div className="text-4xl font-bold text-zinc-900 font-mono group-hover:text-blue-600 transition-colors">{stat1Val}</div>
                <div className="mt-2 text-zinc-500 font-mono text-sm uppercase tracking-wider">{stat1Label}</div>
              </div>
              <div className="p-8 border-r border-b border-zinc-200 hover:bg-zinc-50 transition-colors group">
                <div className="text-4xl font-bold text-zinc-900 font-mono group-hover:text-blue-600 transition-colors">{stat2Val}</div>
                <div className="mt-2 text-zinc-500 font-mono text-sm uppercase tracking-wider">{stat2Label}</div>
              </div>
              <div className="p-8 border-r border-b border-zinc-200 hover:bg-zinc-50 transition-colors group">
                <div className="text-4xl font-bold text-zinc-900 font-mono group-hover:text-blue-600 transition-colors">{stat3Val}</div>
                <div className="mt-2 text-zinc-500 font-mono text-sm uppercase tracking-wider">{stat3Label}</div>
              </div>
              <div className="p-8 border-r border-b border-zinc-200 hover:bg-zinc-50 transition-colors group">
                <div className="text-4xl font-bold text-zinc-900 font-mono group-hover:text-blue-600 transition-colors">{stat4Val}</div>
                <div className="mt-2 text-zinc-500 font-mono text-sm uppercase tracking-wider">{stat4Label}</div>
              </div>
            </div>
          </section>

          {/* Core Values - Industrial Grid */}
          <section>
            <div className="flex items-center gap-4 mb-10">
              <div className="h-px flex-1 bg-zinc-200"></div>
              <h3 className="text-2xl font-bold text-zinc-900 uppercase tracking-widest font-mono">{getText('about_values_title', '我们的核心价值')}</h3>
              <div className="h-px flex-1 bg-zinc-200"></div>
            </div>
            <div className="grid md:grid-cols-3 border border-zinc-200 divide-y md:divide-y-0 md:divide-x divide-zinc-200">
              {coreValues.map((item, idx) => (
                <div key={idx} className="p-8 md:p-10 hover:bg-zinc-50 transition-colors group">
                  <div className="text-4xl font-mono text-zinc-200 mb-6 group-hover:text-blue-600 transition-colors">0{idx + 1}</div>
                  <div className="text-xl font-bold text-zinc-900 mb-4">{getLocalizedContent(item.title, locale)}</div>
                  <p className="text-zinc-600 leading-relaxed">{getLocalizedContent(item.desc, locale)}</p>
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

          {/* Team & Global - Industrial Contrast */}
          <section className="grid gap-0 lg:grid-cols-2 border border-zinc-200">
            <div className="p-10 md:p-16 bg-zinc-900 text-white flex flex-col justify-center">
              <h3 className="text-2xl font-bold mb-6 font-mono uppercase tracking-wide">{teamTitle}</h3>
              <p className="text-zinc-400 leading-relaxed mb-6">
                {teamDesc1}
              </p>
              <p className="text-zinc-400 leading-relaxed">
                {teamDesc2}
              </p>
            </div>
            
            <div className="p-10 md:p-16 bg-white flex flex-col justify-center">
              <h3 className="text-2xl font-bold text-zinc-900 mb-6 font-mono uppercase tracking-wide">{globalTitle}</h3>
              <p className="text-zinc-600 mb-10 leading-relaxed">
                {globalDesc}
              </p>
              <div className="grid gap-6">
                <div className="group">
                  <div className="text-lg font-bold text-zinc-900 mb-2 group-hover:text-blue-600 transition-colors flex items-center gap-2">
                    <span className="w-2 h-2 bg-blue-600 inline-block"></span>
                    {globalItem1Title}
                  </div>
                  <p className="text-zinc-500 pl-4 border-l border-zinc-200 ml-1">{globalItem1Desc}</p>
                </div>
                <div className="group">
                  <div className="text-lg font-bold text-zinc-900 mb-2 group-hover:text-blue-600 transition-colors flex items-center gap-2">
                    <span className="w-2 h-2 bg-blue-600 inline-block"></span>
                    {globalItem2Title}
                  </div>
                  <p className="text-zinc-500 pl-4 border-l border-zinc-200 ml-1">{globalItem2Desc}</p>
                </div>
              </div>
            </div>
          </section>
        </div>
    </div>
  );
}