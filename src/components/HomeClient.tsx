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
    <div className="bg-white font-sans antialiased">
      {/* Clean Hero Section with Light Blue Background */}
      <div className="relative overflow-hidden bg-gradient-to-br from-blue-50 via-white to-blue-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 lg:py-20">
          <div className="grid lg:grid-cols-2 gap-8 lg:gap-12 items-center">
            <div className="max-w-2xl">
              {/* Badge */}
              <div className="inline-flex items-center gap-2 bg-blue-100 text-blue-700 px-4 py-2 rounded-full text-xs font-semibold mb-6">
                <CheckCircleOutlined />
                <span>Manufacturing Excellence</span>
              </div>

              {/* Title */}
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-gray-900 leading-tight mb-4">
                {heroTitle}
              </h1>

              {/* Description */}
              <p className="text-base sm:text-lg text-gray-600 leading-relaxed mb-8">
                {heroDesc}
              </p>

              {/* CTA Buttons */}
              <div className="flex flex-col sm:flex-row gap-4">
                <Link href="/contact">
                  <Button
                    type="primary"
                    size="large"
                    icon={<ArrowRightOutlined />}
                    className="!h-12 !px-8 !rounded-lg !shadow-md hover:!shadow-lg"
                  >
                    {t('consultNow')}
                  </Button>
                </Link>
                <Link href="/products">
                  <Button
                    size="large"
                    className="!h-12 !px-8 !rounded-lg !border-2"
                  >
                    {t('exploreProducts')}
                  </Button>
                </Link>
              </div>

              {/* Features */}
              <div className="mt-8 flex flex-wrap gap-6 text-sm text-gray-600">
                <div className="flex items-center gap-2">
                  <CheckCircleOutlined className="text-green-500" />
                  <span>Quality Assured</span>
                </div>
                <div className="flex items-center gap-2">
                  <RocketOutlined className="text-blue-500" />
                  <span>Fast Delivery</span>
                </div>
                <div className="flex items-center gap-2">
                  <SafetyCertificateOutlined className="text-blue-500" />
                  <span>ISO 9001 Certified</span>
                </div>
              </div>
            </div>

            {/* Hero Image */}
            <div className="relative hidden lg:block">
              <div className="relative rounded-2xl overflow-hidden shadow-xl">
                <div className="relative aspect-[4/3]">
                  <Image
                    src={heroImage}
                    alt="Precision Manufacturing"
                    fill
                    className="object-cover"
                    priority
                    sizes="(min-width: 1024px) 50vw, 100vw"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Featured Products Section */}
      <FeaturedProducts />

      {/* Features Section */}
      <div className="py-16 md:py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Section Header */}
          <div className="mb-12 text-center">
            <span className="text-blue-600 font-semibold text-sm mb-3 block">Core Competitiveness</span>
            <h2 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-4">
              {coreTitle}
            </h2>
            <p className="text-gray-600 text-lg max-w-3xl mx-auto">
              {coreDesc}
            </p>
          </div>

          {/* Feature Cards */}
          <Row gutter={[24, 24]}>
            {features.map((feature, index) => (
              <Col xs={24} md={8} key={index}>
                <div className="group bg-gray-50 hover:bg-white border border-gray-200 hover:border-blue-300 rounded-xl p-8 h-full transition-all hover:shadow-lg">
                  {/* Icon */}
                  <div className="w-14 h-14 bg-blue-100 group-hover:bg-blue-600 rounded-lg flex items-center justify-center mb-6 transition-colors">
                    <span className="text-2xl group-hover:text-white transition-colors">{feature.icon}</span>
                  </div>

                  {/* Content */}
                  <h3 className="text-xl font-bold text-gray-900 mb-3 group-hover:text-blue-600 transition-colors">
                    {feature.title}
                  </h3>
                  <p className="text-gray-600 leading-relaxed">
                    {feature.description}
                  </p>
                </div>
              </Col>
            ))}
          </Row>
        </div>
      </div>

      {/* Process Section */}
      <div className="py-16 md:py-20 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="mb-12 text-center">
                <span className="text-blue-600 font-semibold text-sm mb-3 block">Process Workflow</span>
                <h2 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-4">{tProcess('title')}</h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-5 gap-6">
              {[
                  { title: tProcess('step1'), icon: <FileSearchOutlined /> },
                  { title: tProcess('step2'), icon: <ExperimentOutlined /> },
                  { title: tProcess('step3'), icon: <SettingOutlined /> },
                  { title: tProcess('step4'), icon: <CheckSquareOutlined /> },
                  { title: tProcess('step5'), icon: <RocketOutlined /> },
              ].map((step, index) => (
                <div key={index} className="relative group">
                   {/* Card */}
                   <div className="bg-white border border-gray-200 hover:border-blue-300 rounded-lg p-6 h-full flex flex-col items-center text-center transition-all hover:shadow-md">
                      {/* Number Badge */}
                      <div className="w-10 h-10 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center font-bold text-sm mb-4">
                        {index + 1}
                      </div>

                      {/* Icon */}
                      <div className="w-14 h-14 rounded-full bg-gray-100 group-hover:bg-blue-600 flex items-center justify-center mb-4 transition-colors">
                        <span className="text-2xl text-gray-600 group-hover:text-white transition-colors">{step.icon}</span>
                      </div>

                      {/* Title */}
                      <h3 className="font-semibold text-gray-900 text-sm group-hover:text-blue-600 transition-colors">
                        {step.title}
                      </h3>
                   </div>

                   {/* Mobile Connector Line */}
                   {index < 4 && (
                     <div className="md:hidden w-0.5 h-6 bg-gray-200 mx-auto my-2"></div>
                   )}
                </div>
              ))}
            </div>
        </div>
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
      <div className="relative overflow-hidden bg-gradient-to-br from-blue-600 to-blue-700">
        <div className="max-w-5xl mx-auto px-4 text-center py-20 md:py-24 relative z-10">
          {/* Title */}
          <h2 className="text-4xl md:text-5xl font-bold text-white mb-6">
            {ctaTitle}
          </h2>

          {/* Description */}
          <p className="text-xl text-blue-50 mb-10 max-w-2xl mx-auto">
            {ctaDesc}
          </p>

          {/* CTA Button */}
          <Link href="/contact">
            <Button
              size="large"
              icon={<ArrowRightOutlined />}
              className="group !h-14 !px-10 !text-lg !font-semibold !bg-white !text-blue-600 hover:!bg-blue-50 !border-none !rounded-lg !shadow-lg hover:!shadow-xl !transition-all"
            >
              {t('getQuote')}
            </Button>
          </Link>

          {/* Bottom Features */}
          <div className="mt-12 flex flex-wrap items-center justify-center gap-8 text-blue-100 text-sm">
            <div className="flex items-center gap-2">
              <CheckCircleOutlined />
              <span>Quality Assured</span>
            </div>
            <div className="flex items-center gap-2">
              <RocketOutlined />
              <span>Fast Delivery</span>
            </div>
            <div className="flex items-center gap-2">
              <SafetyCertificateOutlined />
              <span>Certified Process</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
