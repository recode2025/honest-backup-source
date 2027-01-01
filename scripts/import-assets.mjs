/**
 * Generate web renditions without modifying the supplied photo archive.
 * Run with npm run assets:import -- /path/to/网站素材. No network or database access.
 */
import { execFileSync } from 'node:child_process'
import { chmodSync, copyFileSync, existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import sharp from 'sharp'

const root = resolve(process.argv[2] || '../【开发】[honest]网站素材')
const target = resolve('public/media')
const profile = join(root, '奥内斯特介绍2024第一版')
if (!existsSync(profile + '.pptx')) throw new Error('Supply the directory containing the 2024 company profile.')
mkdirSync(target, { recursive: true })
const manifest = []
async function add(input, key, folder, name, source, width = 1350, trim = false) {
  const filename = key + '.webp'
  const pipeline = sharp(input, { failOn: 'error' }).autoOrient()
  if (trim) pipeline.trim({ threshold: 8 })
  const output = await pipeline.resize({ width, height: Math.round(width * 1.12), fit: 'inside', withoutEnlargement: true })
    .webp({ quality: width > 1900 ? 88 : 84, alphaQuality: 95 }).toFile(join(target, filename))
  manifest.push({ name, source, folder, url: '/media/' + filename, width: output.width, height: output.height, size: output.size })
}

const ppt = profile + '.pptx'
const embedded = execFileSync('unzip', ['-Z1', ppt], { encoding: 'utf8' }).split('\n')
function original(n) {
  const path = embedded.find(path => new RegExp('^ppt/media/image' + n + '\\.(png|jpeg|jpg)$').test(path))
  if (!path) throw new Error('Missing profile image ' + n)
  return execFileSync('unzip', ['-p', ppt, path], { maxBuffer: 30 * 1024 * 1024 })
}

await add(original(7), 'logo', 'brand', '奥内斯特横版标志', '企业介绍 · image7', 1024)
await add(original(6), 'logo-light', 'brand', '奥内斯特竖版标志', '企业介绍 · image6', 540)
const plant = '35c311fdec1261d6aa1bced2c66ce2be.jpg'
await add(join(root, plant), 'plant', 'brand', '大连厂区外景', plant, 2200)
await add(join(root, 'd03425b9a297631dd16a40b0f112ff4d.jpg'), 'location', 'brand', '大连金普新区位置', '大连区位图', 1400)
copyFileSync(profile + '.pdf', join(target, 'honest-2024.pdf'))
chmodSync(join(target, 'honest-2024.pdf'), 0o644)

const parts = {
  1: '开槽导板', 2: '异形连接杆', 3: '带槽滑块', 4: '成对安装板', 5: '多孔导轨', 6: '双槽导板',
  8: '阶梯轴', 9: '环槽阀套', 10: '定位座', 11: '直角安装座', 12: '精密夹块', 13: '异形夹具',
  14: '连杆组件', 15: '异形拨杆', 16: '多孔连接块', 17: '内槽环件', 18: '螺纹接头', 19: '分瓣环',
  20: '组合夹块', 21: '偏心安装环', 22: '开口套件', 23: '长臂连杆', 24: '仪表接头', 25: '安装支架',
  26: '传动轴', 27: '精密套筒', 28: '轴套支座', 29: '锥形套筒', 30: '微孔圆盘', 31: '径向开槽圆盘',
  32: '齿形环件', 33: '阶梯安装块', 34: '框架底板', 35: '法兰套筒', 36: '法兰套筒正面',
  37: '异形支架', 38: '双孔支座', 40: '长槽面板', 41: '弧形槽座', 42: '内螺纹套', 43: '多槽定位板',
  44: '多孔底板', 45: '带座轴', 46: '多孔阀块', 47: '异形孔法兰', 48: '网格托盘',
  49: '环形壳体', 50: '成组杆件', 51: '直角孔座',
}
const special = { '35.png': 35, '4db0d40a3fc0c612775f5382626d6ecf.png': 49, '95018599730588ed2b80a687b199be36(1).png': 50, 'eee05ac7bcaf372505482fb5c30d31a8.png': 51 }
const partsRoot = join(root, '零部件图片')
const inputParts = readdirSync(partsRoot).filter(name => name.endsWith('.png'))
for (const name of inputParts.sort()) {
  const n = special[name] ?? Number(name.match(/^图(?:片)?(\d+)\.png$/)?.[1])
  if (!parts[n]) throw new Error('Unknown part ' + name)
  await add(join(partsRoot, name), 'part-' + n, 'parts', parts[n], name, 1200, true)
}

const scenes = {
  9265: '测量平台', 9267: '高度测量仪', 9269: '高度测量', 9273: '尺寸检验', 9283: '检测设备',
  9289: '测量数据采集', 9291: '检验工位', 9293: '零件检查', 9295: '质量检查', 9296: '对照图纸测量',
  9297: '轴件外径测量', 9300: '零件复检', 9301: '部件包装', 9304: '机台尺寸测量', 9305: '数控设备操作',
  9307: '加工件清洗', 9309: '数控机床', 9311: '工程设计', 9316: '刀具准备', 9318: '手工修整', 9319: '数控设备操作',
  9325: '工件找正', 9327: '铣削工位', 9331: '铣床操作', 9336: '平面磨床', 9337: '磨削加工', 9348: '焊接工位',
  9350: '车间设备', 9351: '铣床', 9355: '加工中心', 9359: '工件细节', 9360: '抛光工位', 9369: '数控机床',
  9370: '机加工车间', 9372: '加工车间全景', 9379: '机床生产线', 9389: '钣金修整', 9392: '数控冲床',
  9394: '钣金折弯', 9398: '板材切割', 9401: '图纸沟通', 9406: '焊接作业', 9407: '结构件加工',
  9410: '板件细节', 9414: '板材处理', 9416: '钣金件表面', 9418: '板件孔位', 9420: '厂区', 9424: '奥内斯特公司铭牌',
  9441: '电气装配现场', 9445: '控制线路装配', 9446: '线路板装配', 9454: '柜体装配', 9455: '配电柜装配',
  9485: '径向开槽圆盘', 9492: '开槽轴套', 9494: '带轴圆盘', 9496: '方槽接头', 9497: '多孔安装板',
  9500: '圆柱多孔件', 9503: '定位块', 9504: '方头定位件', 9507: '法兰环', 9508: '轴类零件',
  9510: '阶梯套件', 9511: '带螺纹轴', 9515: '定位销', 9516: '阶梯轴', 9517: '三辐环件', 9518: '小齿轮轴',
  9521: '锥面轴套', 9522: '安装支座', 9523: '阶梯定位座', 9524: '阶梯定位座侧面', 9527: '槽形环件', 9528: '开孔板',
  9529: '定位块', 9530: '双耳螺母', 9533: '环槽阀套', 9535: '直角孔座', 9536: '异形卡座',
  9537: '精密套件', 9538: '沉孔板', 9539: '折角支架', 9541: '多孔连接块', 9543: '折角支架侧面',
  9544: '长臂连杆', 9547: '沉孔座', 9551: '方形法兰座', 9552: '轮廓板', 9557: '直角座细节',
  9560: '包装检查', 9561: '显微检验', 9563: '加工中心操作', 9564: '数控车间', 9567: '零件清理',
  9568: '工件调校', 9570: '机床装夹', 9571: '数控铣削', 9575: '加工参数设置', 9580: '工件定位',
  9583: '现场复核', 9584: '机床加工中', 9586: '成品检测',
}
for (const [id, label] of Object.entries(scenes)) {
  const filename = 'IMGL' + id + '.jpg'
  const source = join(root, Number(id) < 9410 ? '20251014工厂照片1' : '20251014工厂照片1-2', filename)
  const part = +id >= 9485 && +id <= 9557
  const big = [9485, 9507, 9571, 9524, 9557, 9297, 9379, 9416, 9370, 9304, 9586, 9500].includes(+id)
  await add(source, 'photo-' + id, part ? 'samples' : 'factory', label, filename, big ? 2400 : 1380)
}

const photos = {
  39: '汽车附件侧视', 40: '汽车附件底板', 41: '汽车附件正视', 42: '汽车附件连接件', 43: '汽车附件底座', 44: '汽车附件壳体', 45: '汽车附件夹具',
  46: '插装阀体', 47: '插装阀体侧面', 48: '阀座', 49: '阀座正视', 50: '螺塞', 51: '阀芯', 52: '阀体', 53: '阀套',
  54: '汽车零部件', 55: '汽车配件总成', 56: '汽车配件侧面', 57: '汽车配件组图', 58: '半导体设备零件',
  59: '半导体设备法兰', 60: '半导体设备安装件', 61: '半导体设备框架', 62: '半导体设备长板',
  64: '仪表精密零件', 65: '仪表法兰', 66: '仪表连接件', 67: '仪器仪表壳体',
  68: '手动装配工作站', 69: '独立工作站', 70: '半自动装配线', 71: '全自动装配线', 72: '自动上料工位', 73: '装配工位',
  74: '低压配电柜', 76: '低压柜内部', 77: '高压配电柜', 79: '高压柜内部', 80: '动力配电柜', 83: '动力柜外观',
  86: '电表计量箱', 87: '计量箱侧面', 89: '照明配电柜', 91: '预装式变电站', 92: '变电站外观',
  93: 'PLC 控制柜', 94: '控制柜内部', 95: '控制柜侧面', 96: '防爆配电箱', 97: '防爆配电箱侧面',
  98: '电机风道', 99: '电机风道侧面', 100: '电机过滤组件', 101: '过滤组件侧面', 102: '回转电机', 103: '电机散热罩',
  104: '风道结构件', 105: '散热罩内部', 106: '不锈钢壳体', 107: '带接头壳体', 108: '碳钢叶轮', 109: '叶轮正视',
  110: '网络机柜', 111: '集装箱活动房', 112: '环保过滤罐', 113: '过滤罐侧面', 135: '电气试验', 136: '控制柜检测', 137: '装配现场',
}
for (const [id, label] of Object.entries(photos)) {
  await add(original(id), 'guide-' + id, +id < 68 ? 'parts' : 'systems', label, '企业介绍 · image' + id, 1200, true)
}
if (manifest.length !== new Set(manifest.map(entry => entry.url)).size) throw new Error('Duplicate media URLs.')
writeFileSync('data/media.json', JSON.stringify(manifest, null, 2) + '\n')
console.log('Prepared ' + manifest.length + ' media files and the original company profile.')
