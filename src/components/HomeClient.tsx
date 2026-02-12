'use client';

import { Col, Row, Steps, FloatButton, Button } from 'antd';
import { 
  RocketOutlined, 
  SafetyCertificateOutlined, 
  GlobalOutlined, 
  ArrowRightOutlined,
  CheckCircleOutlined,
  FileSearchOutlined,
  ExperimentOutlined,
  SettingOutlined,
  CheckSquareOutlined,
  CustomerServiceOutlined,
  AppstoreOutlined,
  ThunderboltOutlined
} from '@ant-design/icons';
import { useTranslations, useLocale } from 'next-intl';
import { Link, useRouter } from '@/i18n/routing';
import FeaturedProducts from '@/components/FeaturedProducts';
import { getLocalizedContent } from '@/utils/locale';
import Image from 'next/image';

interface HomeClientProps {
  siteConfig: Record<string, string>;
}

export default function HomeClient({ siteConfig }: HomeClientProps) {
  const t = useTranslations('Home');
  const tProcess = useTranslations('Process');
  const locale = useLocale();
  const router = useRouter();
  
  const heroTitle = (siteConfig?.heroTitle && getLocalizedContent(siteConfig.heroTitle, locale)) || t('heroTitle');
  const heroDesc = (siteConfig?.heroDesc && getLocalizedContent(siteConfig.heroDesc, locale)) || t('heroDesc');
  const heroImage = siteConfig?.heroImage || "https://images.unsplash.com/photo-1565043589221-1a6fd49745ea?ixlib=rb-1.2.1&fm=webp&fit=crop&w=1950&q=80";

  const coreTitle = (siteConfig?.home_core_title && getLocalizedContent(siteConfig.home_core_title, locale)) || t('coreCompetitiveness');
  const coreDesc = (siteConfig?.home_core_desc && getLocalizedContent(siteConfig.home_core_desc, locale)) || t('coreDesc');

  const features = [
    {
      title: (siteConfig?.home_feature_1_title && getLocalizedContent(siteConfig.home_feature_1_title, locale)) || t('cncTitle'),
      description: (siteConfig?.home_feature_1_desc && getLocalizedContent(siteConfig.home_feature_1_desc, locale)) || t('cncDesc'),
      icon: <RocketOutlined className="text-4xl text-blue-600" />,
    },
    {
      title: (siteConfig?.home_feature_2_title && getLocalizedContent(siteConfig.home_feature_2_title, locale)) || t('qualityTitle'),
      description: (siteConfig?.home_feature_2_desc && getLocalizedContent(siteConfig.home_feature_2_desc, locale)) || t('qualityDesc'),
      icon: <SafetyCertificateOutlined className="text-4xl text-blue-600" />,
    },
    {
      title: (siteConfig?.home_feature_3_title && getLocalizedContent(siteConfig.home_feature_3_title, locale)) || t('supplyChainTitle'),
      description: (siteConfig?.home_feature_3_desc && getLocalizedContent(siteConfig.home_feature_3_desc, locale)) || t('supplyChainDesc'),
      icon: <GlobalOutlined className="text-4xl text-blue-600" />,
    },
  ];

  // Capabilities Section dynamic content
  const capTitle = (siteConfig?.capTitle && getLocalizedContent(siteConfig.capTitle, locale)) || t('capabilitiesTitle');
  const capDesc = (siteConfig?.capDesc && getLocalizedContent(siteConfig.capDesc, locale)) || t('capabilitiesDesc');
  const capItems = [
    (siteConfig?.capItem1 && getLocalizedContent(siteConfig.capItem1, locale)) || t('cap1'),
    (siteConfig?.capItem2 && getLocalizedContent(siteConfig.capItem2, locale)) || t('cap2'),
    (siteConfig?.capItem3 && getLocalizedContent(siteConfig.capItem3, locale)) || t('cap3'),
    (siteConfig?.capItem4 && getLocalizedContent(siteConfig.capItem4, locale)) || t('cap4'),
  ];
  
  // CTA Section dynamic content
  const ctaTitle = (siteConfig?.ctaTitle && getLocalizedContent(siteConfig.ctaTitle, locale)) || t('readyToStart');
  const ctaDesc = (siteConfig?.ctaDesc && getLocalizedContent(siteConfig.ctaDesc, locale)) || t('uploadDesc');

  // Capability Images
  const capImages = [
    siteConfig?.home_capability_image_1 || "https://images.unsplash.com/photo-1616423640778-28d1b53229bd?ixlib=rb-1.2.1&auto=format&fit=crop&w=600&q=80",
    siteConfig?.home_capability_image_2 || "https://images.unsplash.com/photo-1531297461136-82lw8z0a7110?ixlib=rb-1.2.1&auto=format&fit=crop&w=600&q=80",
    siteConfig?.home_capability_image_3 || "https://images.unsplash.com/photo-1581091226825-a6a2a5aee158?ixlib=rb-1.2.1&auto=format&fit=crop&w=600&q=80",
    siteConfig?.home_capability_image_4 || "https://images.unsplash.com/photo-1504917595217-d4dc5ebe6122?ixlib=rb-1.2.1&auto=format&fit=crop&w=600&q=80"
  ];

  return (
    <div className="bg-zinc-50 font-sans selection:bg-blue-600 selection:text-white">
      {/* Industrial Hero */}
      <div className="relative overflow-hidden bg-zinc-900 border-b-4 border-blue-600">
        {/* Background Image */}
        <div className="absolute inset-0 z-0">
          <Image
            src={heroImage}
            alt="Hero Background"
            fill
            className="object-cover opacity-30"
            priority
            sizes="100vw"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-zinc-900 via-zinc-900/90 to-zinc-900/50"></div>
          {/* Grid Pattern Overlay */}
          <div className="absolute inset-0 bg-[linear-gradient(to_right,#ffffff05_1px,transparent_1px),linear-gradient(to_bottom,#ffffff05_1px,transparent_1px)] bg-[size:4rem_4rem]"></div>
        </div>
        
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-20 pb-24 lg:pt-32 lg:pb-32">
          <div className="grid lg:grid-cols-2 gap-16 items-center">
            <div className="max-w-2xl relative z-10">
              <div className="inline-flex items-center gap-2 border border-blue-600/30 bg-blue-900/20 text-blue-400 px-3 py-1 text-xs font-mono font-bold uppercase tracking-widest mb-8">
                <span className="w-2 h-2 bg-blue-500 rounded-sm animate-pulse"></span>
                {t('coreCompetitiveness')}
              </div>
              <h1 className="text-4xl sm:text-5xl md:text-7xl font-black text-white leading-none tracking-tight mb-8 uppercase break-words">
                {heroTitle}
              </h1>
              <p className="text-lg md:text-xl text-zinc-400 leading-relaxed font-light mb-12 max-w-lg border-l-2 border-zinc-700 pl-6">
                {heroDesc}
              </p>
              <div className="flex flex-col sm:flex-row gap-6">
                <Link href="/contact">
                  <Button 
                    type="primary" 
                    size="large" 
                    className="!h-14 !px-10 !bg-blue-600 hover:!bg-blue-500 !text-white !text-sm !font-bold !uppercase !tracking-widest !rounded-none !border-none shadow-[4px_4px_0px_0px_rgba(255,255,255,0.2)] hover:shadow-none hover:translate-x-[2px] hover:translate-y-[2px] transition-all"
                  >
                    {t('consultNow')}
                    <ArrowRightOutlined className="ml-2" />
                  </Button>
                </Link>
                <Link href="/products">
                  <Button 
                    size="large" 
                    className="!h-14 !px-10 !bg-transparent hover:!bg-zinc-800 !text-white !text-sm !font-bold !uppercase !tracking-widest !rounded-none !border-2 !border-zinc-700 hover:!border-zinc-600 transition-all"
                  >
                    {t('exploreProducts')}
                  </Button>
                </Link>
              </div>
            </div>
            
            <div className="relative hidden lg:block">
              <div className="relative border-2 border-zinc-700 p-2 bg-zinc-800/50 backdrop-blur-sm">
                <div className="absolute top-0 left-0 w-4 h-4 border-t-2 border-l-2 border-blue-500 -mt-1 -ml-1"></div>
                <div className="absolute top-0 right-0 w-4 h-4 border-t-2 border-r-2 border-blue-500 -mt-1 -mr-1"></div>
                <div className="absolute bottom-0 left-0 w-4 h-4 border-b-2 border-l-2 border-blue-500 -mb-1 -ml-1"></div>
                <div className="absolute bottom-0 right-0 w-4 h-4 border-b-2 border-r-2 border-blue-500 -mb-1 -mr-1"></div>
                
                <div className="relative aspect-[4/3] overflow-hidden bg-zinc-900">
                  <Image
                    src={heroImage}
                    alt="Precision Manufacturing"
                    fill
                    className="object-cover transition-all duration-700"
                    priority
                    sizes="(min-width: 1024px) 50vw, 100vw"
                  />
                  <div className="absolute inset-0 bg-[linear-gradient(rgba(18,18,18,0)_50%,rgba(0,0,0,0.25)_50%),linear-gradient(90deg,rgba(255,0,0,0.06),rgba(0,255,0,0.02),rgba(0,0,255,0.06))] z-10 bg-[length:100%_2px,3px_100%] pointer-events-none"></div>
                </div>
                
                <div className="absolute -bottom-6 right-0 text-zinc-500 font-mono text-xs uppercase tracking-widest">
                    System Status: Operational
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Featured Products Section */}
      <div className="bg-white py-16 md:py-24 border-b border-zinc-200">
          <FeaturedProducts />
      </div>

      {/* Features Section */}
      <div className="py-16 md:py-24 bg-zinc-50 relative overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="mb-16 md:mb-24">
            <div className="flex items-center gap-2 mb-4">
                <div className="h-px bg-zinc-400 flex-1"></div>
                <span className="text-blue-600 font-mono font-bold tracking-widest uppercase text-xs">Core Competitiveness</span>
                <div className="h-px bg-zinc-400 w-12"></div>
            </div>
            <h2 className="text-3xl sm:text-4xl md:text-5xl font-black text-zinc-900 mb-8 uppercase tracking-tight max-w-3xl break-words">
                {coreTitle}
            </h2>
            <p className="text-zinc-600 text-lg max-w-3xl leading-relaxed font-light border-l-4 border-blue-600 pl-3">
              {coreDesc}
            </p>
          </div>
          
          <Row gutter={[24, 24]}>
            {features.map((feature, index) => (
              <Col xs={24} md={8} key={index}>
                <div className="group bg-white p-8 border border-zinc-200 h-full relative overflow-hidden hover:border-blue-600 transition-colors duration-300">
                  <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
                    {feature.icon}
                  </div>
                  <div className="w-12 h-12 bg-zinc-100 flex items-center justify-center text-blue-600 mb-6 border border-zinc-200 group-hover:bg-blue-600 group-hover:text-white transition-colors">
                    <span className="text-xl">{feature.icon}</span>
                  </div>
                  <h3 className="text-xl font-bold text-zinc-900 mb-4 uppercase tracking-tight">{feature.title}</h3>
                  <p className="text-zinc-500 leading-relaxed text-sm font-mono">
                    {feature.description}
                  </p>
                  <div className="absolute bottom-0 left-0 w-full h-1 bg-blue-600 transform scale-x-0 group-hover:scale-x-100 transition-transform duration-300 origin-left"></div>
                </div>
              </Col>
            ))}
          </Row>
        </div>
      </div>

      {/* Process Section */}
      <div className="py-16 md:py-24 bg-zinc-900 border-y border-zinc-800 relative overflow-hidden">
        {/* Background Pattern */}
        <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.03)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.03)_1px,transparent_1px)] bg-[size:40px_40px] opacity-20"></div>
        
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
            <div className="mb-16 md:mb-24 text-center">
                <span className="text-blue-500 font-mono font-bold tracking-widest uppercase text-xs mb-4 block">Process Workflow</span>
                <h2 className="text-3xl sm:text-4xl md:text-5xl font-black text-white mb-6 uppercase tracking-tight break-words">{tProcess('title')}</h2>
                <div className="h-1 w-24 bg-blue-600 mx-auto"></div>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-5 gap-6 relative">
              {/* Connecting Line (Desktop only) */}
              <div className="hidden md:block absolute top-1/2 left-0 w-full h-0.5 bg-zinc-800 -z-10 transform -translate-y-1/2"></div>

              {[
                  { title: tProcess('step1'), icon: <FileSearchOutlined />, status: 'wait' },
                  { title: tProcess('step2'), icon: <ExperimentOutlined />, status: 'wait' },
                  { title: tProcess('step3'), icon: <SettingOutlined className="animate-spin-slow" />, status: 'process', description: 'PROCESSING' },
                  { title: tProcess('step4'), icon: <CheckSquareOutlined />, status: 'wait' },
                  { title: tProcess('step5'), icon: <RocketOutlined />, status: 'wait' },
              ].map((step, index) => (
                <div key={index} className="relative group">
                   {/* Card */}
                   <div className={`bg-zinc-900 border ${step.status === 'process' ? 'border-blue-600 shadow-[0_0_20px_rgba(37,99,235,0.15)]' : 'border-zinc-800'} p-6 hover:border-blue-500 transition-all duration-300 h-full flex flex-col items-center text-center relative overflow-hidden group-hover:shadow-[0_0_20px_rgba(37,99,235,0.2)]`}>
                      {/* Background Number */}
                      <div className={`absolute -right-4 -top-4 text-8xl font-black select-none transition-colors ${step.status === 'process' ? 'text-blue-900/10' : 'text-zinc-800/50 group-hover:text-blue-900/10'}`}>
                        0{index + 1}
                      </div>

                      {/* Icon */}
                      <div className={`w-16 h-16 rounded-full flex items-center justify-center mb-6 z-10 border transition-all duration-300 ${step.status === 'process' ? 'bg-blue-600 text-white border-blue-500' : 'bg-zinc-800 text-zinc-400 border-zinc-700 group-hover:bg-blue-600 group-hover:text-white group-hover:border-blue-500'}`}>
                        <span className="text-2xl flex items-center justify-center">{step.icon}</span>
                      </div>

                      {/* Title */}
                      <h3 className={`font-bold uppercase tracking-wider text-sm mb-2 z-10 relative ${step.status === 'process' ? 'text-blue-500' : 'text-zinc-400 group-hover:text-white'} transition-colors`}>
                        {step.title}
                      </h3>

                      {/* Description/Status */}
                       {step.description && (
                         <div className="text-blue-500 text-xs font-mono font-bold mt-2 animate-pulse z-10">
                           {step.description}
                         </div>
                       )}

                       {/* Decorator Line */}
                       <div className={`w-8 h-1 mt-4 transition-colors z-10 ${step.status === 'process' ? 'bg-blue-600' : 'bg-zinc-800 group-hover:bg-blue-600'}`}></div>
                   </div>

                   {/* Mobile Connector Line */}
                   {index < 4 && (
                     <div className="md:hidden w-0.5 h-6 bg-zinc-800 mx-auto my-2"></div>
                   )}
                </div>
              ))}
            </div>
        </div>
        <style jsx global>{`
            /* Removed industrial-steps styles as they are replaced by custom card layout */
        `}</style>
      </div>

      {/* Showcase / Capabilities */}
      <div className="py-16 md:py-24 bg-white relative overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <Row gutter={[{ xs: 16, sm: 24, md: 32, lg: 48, xl: 64 }, 64]} align="middle">
            <Col xs={24} lg={12}>
              <span className="text-blue-600 font-mono font-bold tracking-widest uppercase text-xs mb-4 block">Manufacturing Capabilities</span>
              <h2 className="text-3xl sm:text-4xl md:text-5xl font-black text-zinc-900 mb-8 leading-none uppercase tracking-tight break-words">
                {capTitle}
              </h2>
              <p className="text-lg text-zinc-600 mb-10 leading-relaxed border-l-4 border-zinc-200 pl-6">
                {capDesc}
              </p>
              <div className="grid grid-cols-1 gap-y-4">
                {capItems.map((item, i) => (
                  <div key={i} className="flex items-center group cursor-default">
                    <div className="mr-4 w-8 h-8 bg-zinc-100 flex items-center justify-center border border-zinc-200 group-hover:bg-blue-600 group-hover:border-blue-600 transition-colors">
                        <CheckCircleOutlined className="text-zinc-400 text-sm group-hover:text-white" />
                    </div>
                    <span className="text-base font-bold text-zinc-800 uppercase tracking-wide group-hover:text-blue-600 transition-colors">{item}</span>
                  </div>
                ))}
              </div>
              <div className="mt-12">
                <Link href="/products">
                  <Button 
                    type="primary" 
                    size="large" 
                    className="!h-14 !px-10 !bg-zinc-900 hover:!bg-zinc-800 !text-white !text-sm !font-bold !uppercase !tracking-widest !rounded-none shadow-lg hover:shadow-xl transition-all"
                  >
                    {t('viewDeviceList')}
                    <ArrowRightOutlined className="ml-2" />
                  </Button>
                </Link>
              </div>
            </Col>
            <Col xs={24} lg={12}>
              <div className="relative p-4 border border-zinc-200 bg-zinc-50">
                <div className="absolute top-0 left-0 w-2 h-2 bg-zinc-900"></div>
                <div className="absolute top-0 right-0 w-2 h-2 bg-zinc-900"></div>
                <div className="absolute bottom-0 left-0 w-2 h-2 bg-zinc-900"></div>
                <div className="absolute bottom-0 right-0 w-2 h-2 bg-zinc-900"></div>
                
                <div className="grid grid-cols-2 gap-4">
                    <div className="relative h-64 border border-zinc-200 transition-all duration-500">
                      <Image
                        src={capImages[0]}
                        alt="Machining Part 1"
                        fill
                        className="object-cover"
                        sizes="(min-width: 1024px) 25vw, 50vw"
                      />
                    </div>
                    <div className="relative h-64 border border-zinc-200 transition-all duration-500 mt-8">
                      <Image
                        src={capImages[1]}
                        alt="Machining Part 2"
                        fill
                        className="object-cover"
                        sizes="(min-width: 1024px) 25vw, 50vw"
                      />
                    </div>
                    <div className="relative h-64 border border-zinc-200 transition-all duration-500 -mt-8">
                      <Image
                        src={capImages[2]}
                        alt="Factory Floor"
                        fill
                        className="object-cover"
                        sizes="(min-width: 1024px) 25vw, 50vw"
                      />
                    </div>
                    <div className="relative h-64 border border-zinc-200 transition-all duration-500">
                      <Image
                        src={capImages[3]}
                        alt="Quality Control"
                        fill
                        className="object-cover"
                        sizes="(min-width: 1024px) 25vw, 50vw"
                      />
                    </div>
                </div>
              </div>
            </Col>
          </Row>
        </div>
      </div>

      {/* Call to Action */}
      <div className="bg-zinc-900 relative overflow-hidden border-t-4 border-blue-600">
        <div className="absolute inset-0 bg-[linear-gradient(45deg,#18181b_25%,transparent_25%,transparent_75%,#18181b_75%,#18181b),linear-gradient(45deg,#18181b_25%,transparent_25%,transparent_75%,#18181b_75%,#18181b)] bg-[length:20px_20px] bg-[position:0_0,10px_10px] opacity-10"></div>
        <div className="max-w-4xl mx-auto px-4 text-center py-20 md:py-32 relative z-10">
          <div className="inline-block border border-blue-600/50 bg-blue-900/20 px-4 py-1 text-blue-400 font-mono text-xs uppercase tracking-widest mb-6">
            Ready to manufacture
          </div>
          <h2 className="text-4xl md:text-6xl font-black text-white mb-8 uppercase tracking-tight">{ctaTitle}</h2>
          <p className="text-lg text-zinc-400 mb-12 max-w-2xl mx-auto font-light">
            {ctaDesc}
          </p>
          <Link href="/contact">
            <Button 
              size="large" 
              className="!h-16 !px-16 !text-lg !font-bold !bg-blue-600 !text-white hover:!bg-blue-500 !border-none !rounded-none shadow-[8px_8px_0px_0px_rgba(255,255,255,0.1)] hover:shadow-none hover:translate-x-[4px] hover:translate-y-[4px] transition-all uppercase tracking-widest"
            >
              {t('getQuote')}
              <ArrowRightOutlined className="ml-3" />
            </Button>
          </Link>
        </div>
      </div>
      
      <FloatButton.Group 
        shape="square"
        style={{ right: 24, bottom: 24 }}
      >
        <FloatButton icon={<CustomerServiceOutlined />} tooltip="Contact" onClick={() => router.push('/contact')} />
        <FloatButton icon={<AppstoreOutlined />} tooltip="Products" onClick={() => router.push('/products')} />
        <FloatButton.BackTop visibilityHeight={300} />
      </FloatButton.Group>
    </div>
  );
}
