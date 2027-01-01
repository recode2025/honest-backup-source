import zh from '../messages/zh.json'
import en from '../messages/en.json'
import ja from '../messages/ja.json'
import { tr, media, photo } from './catalog'

export const nav = [
  ['/', tr('首页', 'Home', 'ホーム')],
  ['/products', tr('产品中心', 'Products', '製品情報')],
  ['/capabilities', tr('制造能力', 'Capabilities', '製造技術')],
  ['/about', tr('关于我们', 'About us', '会社概要')],
  ['/news', tr('企业动态', 'News', 'お知らせ')],
  ['/contact', tr('联系我们', 'Contact us', 'お問い合わせ')],
] as const

const translated = (key: keyof typeof zh.Site) => tr(zh.Site[key], en.Site[key], ja.Site[key])
export const settings = {
  home_factory_title: translated('production'), home_factory_desc: translated('factoryNote'),
  about_stat_1: '2010', about_stat_2: '1,000+', about_stat_3: '15', about_stat_4: '4',
  about_stat_1_label: translated('foundation'), about_stat_2_label: translated('area'),
  about_stat_3_label: translated('patents'), about_stat_4_label: translated('divisions'),
  about_stat_source: translated('sourceYear'),
  capItem1: translated('machining'), capDesc1: translated('machiningDetails'),
  capItem2: translated('sheetMetal'), capDesc2: translated('sheetMetalDetails'),
  capItem3: translated('assembly'), capDesc3: translated('assemblyDetails'),
  capItem4: translated('inspection'), capDesc4: translated('inspectionDetails'),
  title: tr('奥内斯特', 'Honest Industries', 'オネスト'),
  companyName: tr('奥内斯特（大连）精密零部件有限公司', 'Honest Industries Inc.', '奥内斯特（大連）精密零部件有限公司'),
  description: tr('奥内斯特在大连生产精密机械零部件，为汽车、半导体设备及仪器仪表行业提供来图加工、自动化装配和电气配套服务。', 'Based in Dalian, Honest Industries makes precision components and assembly systems for the automotive, semiconductor equipment and instrumentation industries.', '大連を拠点に、自動車、半導体装置、計測機器向けの精密部品加工、組立自動化、電気設備の製作を行っています。'),
  siteUrl: process.env.NEXT_PUBLIC_SITE_URL || 'https://www.honest.ln.cn',
  logo: media('logo'),
  phone: '0411-6666-7799',
  email: 'honest_dlpc@163.com',
  contactAddress: tr('辽宁省大连市金普新区振鹏中二路 27 号-1', '27-1 Zhenpeng Middle 2nd Road, Jinpu New Area, Dalian, Liaoning, China', '中国遼寧省大連市金普新区振鵬中二路 27 号-1'),
  storage_provider: 'local',
  theme_primary_color: '#0071e3',
  hero_about_bg: media('plant'),
  hero_products_bg: photo(9507),
  hero_news_bg: photo(9379),
  hero_contact_bg: photo(9424),
  hero_capabilities_bg: photo(9370),
  home_factory_image: photo(9379),
  about_intro_title: tr('在大连，制造精密零部件', 'Precision manufacturing in Dalian', '大連で精密部品をつくる'),
  about_intro_desc_1: tr('2010 年，奥内斯特在大连金普新区成立。我们从机械零部件做起，也为客户设计装配工位，制作配电柜和设备结构件。', 'Honest Industries was founded in 2010 in Jinpu New Area, Dalian. Alongside mechanical components, we build assembly stations, electrical cabinets and structural parts.', 'オネストは 2010 年に大連市金普新区で設立されました。機械部品のほか、組立ステーション、配電盤、設備用構造部品を製作しています。'),
  about_intro_desc_2: tr('2020 年，公司扩充机加工生产线。如今，车间里的数控机床加工汽车配件、液压阀件，也加工精密测量仪器和光学实验设备里的零件。', 'In 2020 we expanded our machining line. Our CNC machines produce automotive and hydraulic parts as well as components for precision measuring instruments and optical laboratory equipment.', '2020 年に機械加工ラインを拡充しました。自動車部品や油圧バルブ部品に加え、精密測定器や光学実験装置の部品も加工しています。'),
  profileUrl: '/media/honest-2024.pdf',
  home_capability_image_1: photo(9571),
  home_capability_image_2: photo(9394),
  home_capability_image_3: photo(9445),
  home_capability_image_4: photo(9297),
}

export const slides = [
  {
    slug: 'precision',
    eyebrow: 'HONEST INDUSTRIES',
    title: tr('精密零部件制造', 'Precision machining', '精密部品の製造'),
    description: tr('专注 CNC 精密加工与自动化装配，为汽车、半导体设备及仪器仪表行业提供定制服务。', 'Custom CNC machining and automated assembly for automotive, semiconductor and instrumentation applications.', '自動車、半導体装置、計測機器向けに、CNC 精密加工と組立の自動化を手がけています。'),
    action: tr('探索产品', 'Explore products', '製品を見る'), href: '/products', image: photo(9571),
  },
  {
    slug: 'components',
    eyebrow: 'CUSTOM COMPONENTS',
    title: tr('从图纸到零件', 'From print to part', '図面から部品へ'),
    description: tr('从阶梯轴上的横孔到法兰端面的环形槽，按装配图确认每一处配合尺寸。', 'From cross holes in stepped shafts to grooves on flange faces, we work to the dimensions on your assembly drawing.', '段付き軸の横穴からフランジ端面の溝まで、組立図に沿って嵌合寸法を確認します。'),
    action: tr('查看机加工件', 'View machined parts', '加工事例を見る'), href: '/products?category=machining', image: photo(9507),
  },
  {
    slug: 'inspection',
    eyebrow: 'QUALITY INSPECTION',
    title: tr('走进检测现场', 'Inside inspection', '検査の現場へ'),
    description: tr('在检测工位，检验员对照图纸测量轴径和孔位，复核零件的关键尺寸。', 'See how inspectors verify shaft diameters, hole positions and critical dimensions against the drawing.', '検査工程で図面を参照しながら、軸径、穴位置、重要寸法を確認します。'),
    action: tr('了解制造能力', 'Our capabilities', '製造技術を見る'), href: '/capabilities#inspection', image: photo(9297),
  },
]

export const news = [
  {
    slug: 'inspection-floor', image: photo(9586), date: '2025-10-14',
    title: tr('车间实拍｜一根轴的尺寸怎么量', 'On the shop floor: measuring a shaft', '工場から　シャフトの寸法測定'),
    summary: tr('在检验台前，看检验员怎样对照图纸，用千分尺复核轴的外径。', 'A closer look at how inspectors use a micrometer to check a shaft against its drawing.', '検査台で図面と照らし合わせ、マイクロメータで軸の外径を確認する様子をご紹介します。'),
    content: tr(
      '检验台上，一排加工好的轴件垫在气泡膜上。检验员拿起其中一根，把要测的那一段放到千分尺的两个测量面之间。\n\n![检验员用千分尺测量轴件外径](/media/photo-9297.webp)\n\n一根阶梯轴上有几段不同的直径。核对读数时，还要看图纸上的标注指向哪一段轴身。图纸里如果有与其他零件配合的部位，可以在询价时一并标出来。\n\n![对照图纸核对读数](/media/photo-9296.webp)',
      'Finished shafts lie side by side on bubble wrap at the inspection bench. The inspector picks one up and places the section to be measured between the faces of a micrometer.\n\n![Measuring the outside diameter](/media/photo-9297.webp)\n\nA stepped shaft has several different diameters. Each reading corresponds to a particular section on the drawing. Mark any mating surfaces when sending a drawing for a quotation.\n\n![Checking the drawing](/media/photo-9296.webp)',
      '検査台の上には、加工を終えたシャフトが緩衝材の上に並んでいます。検査員が一本を手に取り、測定する箇所をマイクロメータの測定面で挟みます。\n\n![軸の外径を測定](/media/photo-9297.webp)\n\n段付き軸には複数の外径があります。測定値を確認するときは、図面の寸法がどの部分を指すのかも確認します。見積依頼の際は、相手部品との嵌合部をご明記ください。\n\n![図面の確認](/media/photo-9296.webp)'
    ),
  },
  {
    slug: 'sheet-metal', image: photo(9416), date: '2025-10-14',
    title: tr('从平板到柜体，走进钣金车间', 'From flat sheet to cabinet', '一枚の板から筐体へ'),
    summary: tr('从板材上的第一排孔，到配电柜上的一道折边，看看钣金件如何成形。', 'A tour of cutting, hole making and bending on the sheet metal floor.', '切断から穴加工、折り曲げまで、板金工場をご紹介します。'),
    content: tr(
      '在钣金车间，柜体还是摊开的一张板。门板上要装的按钮、仪表和接线口，都需要在板上留出对应的位置。\n\n![板件上的孔位](/media/photo-9418.webp)\n\n板材切割、开孔后，操作员将它送到折弯机前。随着压刀落下，板边折起，平板有了侧面。组装后的柜体再进入电气装配工位。\n\n![板件折弯](/media/photo-9394.webp)',
      'An electrical enclosure starts as a flat sheet. The panel needs openings for its buttons, meters and cable connections.\n\n![Openings on the sheet](/media/photo-9418.webp)\n\nAfter cutting and punching, the operator takes the sheet to the press brake. The edges bend up to form the sides. The assembled cabinet then goes to electrical assembly.\n\n![Press brake in operation](/media/photo-9394.webp)',
      '制御盤は一枚の金属板から始まります。扉に取り付けるボタンや計器、配線の位置に合わせて穴を加工します。\n\n![板材の穴加工](/media/photo-9418.webp)\n\n切断と穴加工を終えた板をプレスブレーキに送り、縁を曲げて側面を作ります。組み上がった筐体は電気組立工程に移ります。\n\n![プレスブレーキによる曲げ加工](/media/photo-9394.webp)'
    ),
  },
  {
    slug: 'company-profile', image: media('plant'), date: '2024-04-15',
    title: tr('奥内斯特 2024 年版公司介绍', 'Honest Industries company profile 2024', '2024 年版会社案内'),
    summary: tr('查阅各事业部的产品图例、加工设备与装配现场照片。', 'Explore products, machining equipment and assembly facilities across our four divisions.', '各事業部の製品例、加工設備、組立現場の写真をご覧いただけます。'),
    content: tr(
      '新版公司介绍收录了四个事业部的产品和车间照片。第 9 页起介绍汽车、液压、半导体设备和仪器仪表零部件，第 14 页起介绍手动与自动装配工位。电气柜和结构件的图例分别从第 18 页和第 26 页开始。\n\n[下载公司介绍（PDF，2024 年版）](/media/honest-2024.pdf)',
      'The company profile presents products and workshops from four divisions. Machined parts start on page 9 and assembly stations on page 14. Electrical cabinets and structural parts are shown from pages 18 and 26 respectively.\n\n[Download the 2024 company profile (PDF)](/media/honest-2024.pdf)',
      '四つの事業部の製品例と工場写真をまとめました。機械加工部品は 9 ページ、組立設備は 14 ページ、電気設備は 18 ページ、構造部品は 26 ページから掲載しています。\n\n[2024 年版会社案内をダウンロード（PDF）](/media/honest-2024.pdf)'
    ),
  },
]
