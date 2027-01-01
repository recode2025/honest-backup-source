export const tr = (zh: string, en: string, ja: string) => ({ zh, en, ja })
type Label = ReturnType<typeof tr>
export const media = (key: string) => '/media/' + key + '.webp'
export const photo = (id: number) => media('photo-' + id)
const part = (id: number) => media('part-' + id)
const guide = (id: number) => media('guide-' + id)

type Group = { slug: string; name: Label; image: string; description: Label; parent?: string }
export const groups: Group[] = [
  {
    slug: 'machining', name: tr('精密机加工', 'Precision machining', '精密機械加工'), image: part(36),
    description: tr('按图加工轴套、阀体、精密盘件与异形支座。', 'Custom sleeves, valve bodies, discs and brackets machined to drawing.', '図面に合わせてスリーブ、バルブボディ、円盤、異形ブラケットを加工します。'),
  },
  {
    slug: 'automation', name: tr('自动化设备', 'Automation', '自動化設備'), image: guide(69),
    description: tr('按装配工序和生产节拍配置工作站与装配线。', 'Assembly stations and lines designed around your process and cycle time.', '組立工程と生産タクトに合わせて作業ステーションや組立ラインを構成します。'),
  },
  {
    slug: 'electrical', name: tr('电气工程', 'Electrical systems', '電気設備'), image: guide(74),
    description: tr('为工业设备配套高低压配电柜、计量箱和控制柜。', 'Switchgear, metering boxes and control panels for industrial equipment.', '工業設備向けの高低圧配電盤、計器箱、制御盤を製作します。'),
  },
  {
    slug: 'structures', name: tr('结构工程', 'Fabrication', '構造部品'), image: guide(108),
    description: tr('加工电机风道、钣金壳体和工业过滤设备。', 'Motor ducts, sheet metal enclosures and industrial filtration equipment.', 'モーター風路、板金筐体、産業用ろ過設備を製作します。'),
  },
  {
    slug: 'rotary', parent: 'machining', name: tr('轴套与盘件', 'Shafts and discs', '軸・円盤部品'), image: photo(9485),
    description: tr('按图纸核对配合直径、端面和孔位。', 'Specify mating diameters, end faces and hole positions on the drawing.', '図面で嵌合径、端面、穴位置をご指定ください。'),
  },
  {
    slug: 'milled', parent: 'machining', name: tr('铣削与异形件', 'Milled parts', 'フライス加工品'), image: photo(9524),
    description: tr('可随图标注安装基准和关键尺寸。', 'Please identify mounting datums and critical dimensions on your drawing.', '取付基準と重要寸法を図面にご記入ください。'),
  },
  {
    slug: 'hydraulics', parent: 'machining', name: tr('液压阀件', 'Hydraulic valves', '油圧バルブ部品'), image: guide(53),
    description: tr('包括插装阀体、阀套、阀座与阀芯。', 'Cartridge bodies, sleeves, seats and spools for hydraulic valves.', '油圧バルブのボディ、スリーブ、シート、スプールを取り扱います。'),
  },
  {
    slug: 'automotive', parent: 'machining', name: tr('汽车零部件', 'Automotive', '自動車部品'), image: guide(44),
    description: tr('汽车附件与安装零件的来图加工。', 'Custom automotive accessories and mounting components.', '自動車用の付属部品や取付部品を図面に基づいて加工します。'),
  },
  {
    slug: 'semiconductor', parent: 'machining', name: tr('半导体设备零件', 'Semiconductor equipment', '半導体装置部品'), image: guide(58),
    description: tr('面向半导体设备的安装件、框架和连接件。', 'Mounts, frames and connectors for semiconductor equipment.', '半導体装置向けの取付部品、フレーム、接続部品です。'),
  },
  {
    slug: 'instruments', parent: 'machining', name: tr('仪器仪表零件', 'Instrumentation', '計測機器部品'), image: guide(67),
    description: tr('用于精密测量及光学实验仪器的机械零件。', 'Components for precision measurement and optical laboratory instruments.', '精密測定器や光学実験機器の機械部品です。'),
  },
]

type Item = { slug: string; category: string; name: Label; summary: Label; images: string[]; details?: Label }
const item = (slug: string, category: string, name: Label, summary: Label, images: string[], details?: Label): Item =>
  ({ slug, category, name, summary, images, details })

// The first entries are the default featured products. Their order is editable in the CMS.
export const catalogue: Item[] = [
  item('flange-sleeve', 'rotary', tr('精密法兰套', 'Flanged sleeve', 'フランジ付きスリーブ'),
    tr('圆柱套筒与安装法兰一体成形，端面沿圆周分布安装孔。', 'A cylindrical sleeve with an integral mounting flange and a circular bolt pattern.', '円筒部と取付フランジが一体になり、端面の円周上に取付穴が並びます。'),
    [part(36), part(35)]),
  item('angle-mount', 'milled', tr('直角定位座', 'Right-angle mount', '直角位置決め座'),
    tr('底板两侧设有长孔，立面带有阶梯孔，可从两个方向装配。', 'Slots in the base and a stepped bore in the upright provide two mounting faces.', '底板の両側に長穴、垂直面に段付き穴を設け、二方向から取り付けられます。'),
    [part(51), photo(9535)]),
  item('sleeve', 'rotary', tr('多槽精密套筒', 'Grooved sleeve', '多溝スリーブ'),
    tr('筒身带有多道环槽和径向孔，内孔与两端面按图加工。', 'Circumferential grooves and radial holes surround a central bore machined to drawing.', '外周に複数の溝と径方向の穴を設け、内径と両端面を図面に合わせて加工します。'),
    [part(27)]),
  item('slotted-disc', 'rotary', tr('径向开槽圆盘', 'Radially slotted disc', '放射状溝付き円盤'),
    tr('圆盘外缘均匀排列径向槽，内圈设有定位孔和安装孔。', 'Equally spaced radial slots surround a pattern of locating and mounting holes.', '外周に放射状の溝が等間隔に並び、内側に位置決め穴と取付穴があります。'),
    [part(31), photo(9485)]),
  item('flange-ring', 'rotary', tr('台阶法兰环', 'Stepped flange ring', '段付きフランジリング'),
    tr('环件带有阶梯内孔，端面可见沿圆周分布的螺孔。', 'A stepped bore is surrounded by threaded holes on the ring face.', '段付き内径の周囲にねじ穴を配置したリングです。'), [photo(9507)]),
  item('stepped-shaft', 'rotary', tr('阶梯轴', 'Stepped shaft', '段付きシャフト'),
    tr('外圆分为多段，轴身开有横孔和螺纹孔。', 'A multi-diameter shaft with cross holes and tapped features.', '外径に複数の段があり、横穴とねじ穴が設けられています。'), [part(8), photo(9516)]),
  item('perforated-disc', 'rotary', tr('微孔圆盘', 'Perforated disc', '多孔円盤'),
    tr('盘面设有密集的微孔阵列和独立安装孔。', 'A dense array of small holes with separate mounting points.', '多数の小穴と取付穴を分けて配置した円盤です。'), [part(30)]),
  item('shaft-components', 'rotary', tr('轴类连接件', 'Shaft connectors', '軸接続部品'),
    tr('带台肩、螺纹端或定位销的轴件，可按装配图分别加工。', 'Shafts with shoulders, threaded ends or locating pins, made to the assembly drawing.', '肩部、ねじ端、位置決めピンを備えた軸部品を組立図に合わせて加工します。'), [photo(9508), photo(9511), photo(9515), part(26)]),
  item('profile-ring', 'rotary', tr('异形环件', 'Profiled rings', '異形リング'),
    tr('内缘开槽、外缘齿形与分瓣结构的环件样品。', 'Samples with internal slots, external teeth and segmented profiles.', '内周溝、外歯、分割構造を持つリングの加工例です。'), [part(17), part(19), part(32), part(47)]),
  item('stepped-block', 'milled', tr('阶梯定位块', 'Stepped locating block', '段付き位置決めブロック'),
    tr('安装底面设有沉孔，上方台阶设有多组定位孔。', 'The base has counterbores, with locating holes on the raised surface.', '底面の座ぐり穴と上段の位置決め穴が特徴です。'), [photo(9524), photo(9523)]),
  item('manifold-block', 'milled', tr('多孔连接块', 'Multi-port block', '多孔接続ブロック'),
    tr('多个表面分布不同孔径的通孔和螺纹孔。', 'Through holes and tapped holes of different sizes on multiple faces.', '複数の面に異なる径の貫通穴とねじ穴があります。'), [part(16), photo(9541)]),
  item('guide-plate', 'milled', tr('开槽导板', 'Slotted guide plate', '溝付きガイド板'),
    tr('长槽与安装孔沿板件长度方向加工，有单件和成对结构。', 'Longitudinal slots and mounting holes in individual or paired plates.', '板の長手方向に溝と取付穴を加工した単品および対の部品です。'), [part(1), part(3), part(4), part(5), part(6)]),
  item('mounting-plate', 'milled', tr('多槽定位板', 'Locating plates', '位置決めプレート'),
    tr('板面分布平行槽与成排孔位，按安装面确定孔距。', 'Parallel grooves and rows of holes laid out to match the mounting face.', '平行溝と整列した穴を持ち、取付面に合わせてピッチを決めます。'), [part(43), part(44), part(40)]),
  item('bracket', 'milled', tr('异形安装支架', 'Machined brackets', '異形取付ブラケット'),
    tr('支架在不同方向设有装配面，局部开窗或避让。', 'Multi-face mounting brackets with clearance cutouts.', '複数方向の取付面と逃げ加工を備えたブラケットです。'), [part(37), part(25), photo(9539), photo(9543)]),
  item('jigs', 'milled', tr('定位与夹持件', 'Locating and clamping parts', '位置決め・クランプ部品'),
    tr('针对工件外形加工夹持面、定位槽和紧固孔。', 'Clamping faces, locating slots and fastening holes shaped around the workpiece.', 'ワークの形状に合わせて固定面、位置決め溝、締結穴を加工します。'), [part(20), part(10), part(12), part(13), part(41)]),
  item('linkage', 'milled', tr('异形连杆', 'Link arms', '異形リンク'),
    tr('连杆两端加工不同的连接面，配有直臂和折弯结构。', 'Straight and offset link profiles with different end features.', '両端に異なる接続面を設けた直線型と曲げ型のリンクです。'), [part(23), photo(9544), part(2), part(14), part(15)]),
  item('cartridge', 'hydraulics', tr('插装阀体', 'Cartridge valve body', 'カートリッジバルブ本体'),
    tr('插装阀的筒形阀体，设有外螺纹和阶梯连接段。', 'A cylindrical cartridge housing with an external thread and stepped connections.', '外ねじと段付き接続部を備えた円筒形のバルブボディです。'), [guide(47), guide(46)]),
  item('valve-block', 'hydraulics', tr('液压阀体', 'Hydraulic valve body', '油圧バルブボディ'),
    tr('阀块上分布多个孔口，孔路布局和接口按液压图纸确认。', 'A multi-port valve body with passage and connection layouts defined by your hydraulic drawing.', '複数のポートを持ち、流路と接続位置は油圧図面で確認します。'), [part(46), guide(52)]),
  item('valve-sleeve', 'hydraulics', tr('液压阀套', 'Valve sleeve', 'バルブスリーブ'),
    tr('套筒外圆带环形槽和径向孔，内孔尺寸与配套阀芯匹配。', 'A sleeve with annular grooves, radial ports and a bore matched to the spool.', '外周の環状溝と径方向の穴を持ち、内径をスプールに合わせます。'), [part(9), photo(9533), guide(53)]),
  item('valve-trim', 'hydraulics', tr('阀座、阀芯与螺塞', 'Valve seats, spools and plugs', '弁座・スプール・プラグ'),
    tr('液压阀配套小件，可按阀体装配图提供单件或配套需求。', 'Individual or matching parts for hydraulic valve assemblies.', '油圧バルブ組立図に合わせた単品または組合せ部品です。'), [guide(48), guide(49), guide(51), guide(50)]),
  item('ev-mounts', 'automotive', tr('新能源汽车附件', 'EV mounting components', '電動車用取付部品'),
    tr('汽车附件中的支架和固定座，图中展示不同的安装方向。', 'Accessory brackets and mounting blocks shown in different orientations.', '車載アクセサリー用のブラケットと固定座を複数の角度からご覧いただけます。'), [guide(44), guide(42), guide(43), guide(45), guide(39), guide(40), guide(41)]),
  item('auto-components', 'automotive', tr('汽车连接与安装件', 'Automotive connectors and mounts', '自動車用接続・取付部品'),
    tr('汽车用法兰、连接座和支架的加工实例。', 'Machined flanges, connectors and brackets for automotive applications.', '自動車向けフランジ、接続座、ブラケットの加工例です。'), [guide(55), guide(54), guide(56), guide(57)]),
  item('process-frame', 'semiconductor', tr('半导体设备框架', 'Equipment frames', '半導体装置フレーム'),
    tr('框架带有大面积开窗，边缘分布多组安装孔。', 'An open frame with multiple mounting points along its perimeter.', '大きな開口部を設け、外周に複数の取付穴を配置しています。'), [guide(61), guide(62)]),
  item('process-fixtures', 'semiconductor', tr('半导体设备安装件', 'Semiconductor equipment mounts', '半導体装置取付部品'),
    tr('用于设备组装的法兰、支座与连接块。', 'Flanges, mounts and connecting blocks for equipment assembly.', '機器の組立に用いるフランジ、支持台、接続ブロックです。'), [guide(58), guide(59), guide(60)]),
  item('instrument-parts', 'instruments', tr('仪表壳体与接头', 'Instrument housings and fittings', '計測器筐体と継手'),
    tr('仪器仪表用圆筒壳体、法兰和小型连接件。', 'Cylindrical housings, flanges and small connectors for instrumentation.', '計測器向けの円筒筐体、フランジ、小型接続部品です。'), [guide(67), guide(64), guide(65), guide(66)]),
]

catalogue.push(
  item('manual-station', 'automation', tr('手动装配工作站', 'Manual assembly station', '手動組立ステーション'),
    tr('适合工序经常变动、批量较小或需要人工操作的装配任务。', 'A flexible station for short runs, changing tasks or operations requiring manual handling.', '少量生産、工程の変更が多い組立、手作業が必要な工程に適しています。'), [guide(68)]),
  item('standalone-station', 'automation', tr('独立自动工作站', 'Standalone assembly station', '独立型自動組立機'),
    tr('在单台设备中集成供料、装配、检测和下料，适合大批量小型零件。', 'One machine combines feeding, assembly, inspection and unloading for high-volume small parts.', '小型部品の量産向けに、供給から組立、検査、排出までを一台にまとめます。'), [guide(69)]),
  item('semi-automatic-line', 'automation', tr('半自动装配线', 'Semi-automatic assembly line', '半自動組立ライン'),
    tr('人工装配与自动工位配合，通过监控单元检查装配步骤，减少漏装和错装。', 'Manual assembly and automatic stations share monitored steps to catch missing or incorrectly fitted parts.', '手作業と自動工程を組み合わせ、監視ユニットで組付け漏れや間違いを確認します。'), [guide(70)]),
  item('automatic-line', 'automation', tr('全自动装配线', 'Automatic assembly line', '全自動組立ライン'),
    tr('面向多工序、大批量生产，根据目标节拍安排各工位的装配与检测。', 'Assembly and inspection stations are sequenced around the target cycle time for high-volume production.', '多工程の量産向けに、目標タクトに応じて組立・検査ステーションを配置します。'), [guide(71), guide(72), guide(73)]),
  item('low-voltage', 'electrical', tr('低压配电柜', 'Low-voltage switchgear', '低圧配電盤'),
    tr('GGD 型交流低压配电柜，用于动力和照明配电系统中的电能分配与控制。', 'GGD low-voltage AC switchgear distributes and controls power for machinery and lighting.', 'GGD 型交流低圧配電盤は動力・照明用の電力分配と制御に用います。'), [guide(74), guide(76)],
    tr('GGD 系列的额定工作电压为 380 V，交流频率为 50 Hz，额定电流最高为 3150 A。', 'GGD series ratings are 380 V AC at 50 Hz, up to 3,150 A.', 'GGD シリーズの定格は交流 380 V、50 Hz、最大 3,150 A です。')),
  item('high-voltage', 'electrical', tr('高压配电柜', 'High-voltage switchgear', '高圧配電盤'),
    tr('KYN28A-12 型户内金属铠装移开式开关设备，适用于工矿配电及变电所受电、送电。', 'KYN28A-12 indoor metal-clad withdrawable switchgear for industrial distribution and substations.', '工場や変電所の受配電に用いる KYN28A-12 型屋内金属閉鎖形引出式開閉装置です。'), [guide(77), guide(79)],
    tr('该系列适用于 50 Hz、3.6 至 12 kV 的单母线及单母线分段系统。', 'For 50 Hz, 3.6 to 12 kV single-bus and sectionalized single-bus systems.', '50 Hz、3.6～12 kV の単母線および区分単母線方式に対応します。')),
  item('power-distribution', 'electrical', tr('动力配电柜', 'Power distribution cabinet', '動力配電盤'),
    tr('用于工业动力设备的供电分配，柜体可配置多路出线。', 'Multi-circuit distribution for industrial machinery.', '産業機器の動力電源を複数の回路に分配する配電盤です。'), [guide(80), guide(83)]),
  item('metering-box', 'electrical', tr('电表计量箱', 'Metering enclosure', '電力量計ボックス'),
    tr('柜门设有观察窗，便于查看内部电表读数。', 'Viewing windows allow meter readings without opening the door.', '扉に設けた窓から電力量計の表示を確認できます。'), [guide(86), guide(87)]),
  item('lighting', 'electrical', tr('照明配电柜', 'Lighting distribution cabinet', '照明分電盤'),
    tr('用于照明支路的配电和集中管理。', 'Distribution and centralized control of lighting circuits.', '照明回路の配電と集中管理に使用します。'), [guide(89)]),
  item('substation', 'electrical', tr('YB 预装式变电站', 'YB prefabricated substation', 'YB 型パッケージ変電所'),
    tr('将变配电设备布置在组合式箱体内，按场地条件确定进出线方式。', 'A modular enclosure for distribution equipment with cable entry tailored to the site.', '変配電機器を組合せ筐体に収め、設置環境に応じて配線方法を決めます。'), [guide(91), guide(92)]),
  item('plc-cabinet', 'electrical', tr('PLC 控制柜', 'PLC control cabinet', 'PLC 制御盤'),
    tr('柜门可布置操作按钮和指示灯，内部配置控制模块及接线端子。', 'Operator buttons and indicators on the door with control modules and terminal blocks inside.', '扉に操作ボタンと表示灯、内部に制御モジュールと端子台を配置します。'), [guide(93), guide(94), guide(95)]),
  item('distribution-box', 'electrical', tr('防爆配电箱', 'Explosion-proof distribution box', '防爆配電箱'),
    tr('箱体面板集成按钮与指示灯，具体型号和使用环境需在选型时核对。', 'Integrated push buttons and indicators. Confirm the model and installation environment during selection.', '押しボタンと表示灯を一体化しています。選定時に型式と設置環境をご確認ください。'), [guide(96), guide(97)]),
  item('motor-duct', 'structures', tr('回转电机风道与散热罩', 'Motor ducts and cooling covers', '回転機用風路と冷却カバー'),
    tr('为中大型回转电机配套风道、散热罩及过滤组件。', 'Air ducts, cooling covers and filter components for medium and large rotating machines.', '中大型回転機向けの風路、冷却カバー、フィルター部品です。'), [guide(103), guide(105), guide(98), guide(99), guide(100), guide(101), guide(104), guide(102)]),
  item('steel-enclosure', 'structures', tr('不锈钢壳体', 'Stainless steel enclosure', 'ステンレス筐体'),
    tr('采用 304 或 316 不锈钢，按安装位置布置开孔和接口。', '304 or 316 stainless steel enclosures with openings and connections to suit the installation.', '304 または 316 ステンレス鋼を使用し、取付位置に合わせて開口部と接続口を設けます。'), [guide(106), guide(107)]),
  item('impeller', 'structures', tr('碳钢叶轮', 'Carbon steel impeller', '炭素鋼製羽根車'),
    tr('根据风道和设备要求确定叶片数量、安装角度及型面。', 'Blade count, mounting angles and profiles are matched to the duct and equipment requirements.', '風路や機器の仕様に合わせて羽根の枚数、取付角度、形状を決めます。'), [guide(108), guide(109)]),
  item('server-rack', 'structures', tr('19 英寸网络机柜', '19-inch network cabinet', '19 インチネットワークラック'),
    tr('移动式机柜采用冷轧钢板，表面经脱脂和静电喷塑，可安装服务器及交换机。', 'A mobile rack made from degreased, powder-coated cold-rolled steel for servers and switches.', '脱脂・静電粉体塗装を施した冷延鋼板製の可動式ラックで、サーバーやスイッチを収納できます。'), [guide(110)]),
  item('container', 'structures', tr('集装箱活动房', 'Modular container room', 'コンテナハウス'),
    tr('采用岩棉保温层，内部空间可按仓储、展览或无土种植需求布置。', 'Rock wool insulation and a configurable interior for storage, exhibitions or hydroponic cultivation.', 'ロックウール断熱材を使用し、倉庫や展示室、水耕栽培向けに内部を構成できます。'), [guide(111)]),
  item('filter-tank', 'structures', tr('环保过滤罐', 'Industrial filter tank', '工業用ろ過タンク'),
    tr('立式罐体配有支腿与侧面接口，接口位置和尺寸按项目图纸确定。', 'Vertical vessel on support legs with side connections positioned to the project drawings.', '脚と側面接続口を備えた縦型タンクで、接続位置と寸法は図面で確認します。'), [guide(113), guide(112)]),
)
