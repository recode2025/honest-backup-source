// Shared by the manager form and the server's settings allowlist.
export type SettingField = {
  key: string;
  label: string;
  kind?: 'translated' | 'paragraph' | 'image' | 'banner' | 'password' | 'email' | 'tel' | 'url' | 'number';
  placeholder?: string;
  hint?: string;
  options?: { value: string; label: string }[];
};

export type ItemList = {
  key: string;
  label: string;
  fields: SettingField[];
};

type Group = {
  title: string;
  fields: SettingField[];
  lists?: ItemList[];
};

const title = (key: string, label = '板块标题'): SettingField => ({ key, label, kind: 'translated' });
const paragraph = (key: string, label = '描述'): SettingField => ({ key, label, kind: 'paragraph' });
const banner = (key: string, label: string): SettingField => ({ key, label, kind: 'banner' });

export const sections: { key: string; title: string; translated?: boolean; groups: Group[] }[] = [
  {
    key: 'basic', title: '基本设置', translated: true,
    groups: [
      { title: '网站信息', fields: [
        title('title', '网站名称'),
        { key: 'siteUrl', label: '站点地址', placeholder: 'https://www.example.com', kind: 'url' },
        paragraph('description', '网站描述'),
        { key: 'logo', label: '网站标志', kind: 'image' },
        title('copyright', '页脚版权'),
        { key: 'icp', label: 'ICP备案号' },
      ] },
      { title: '联系信息', fields: [
        { key: 'email', label: '联系邮箱', kind: 'email', placeholder: 'contact@example.com' },
        { key: 'phone', label: '联系电话', kind: 'tel' },
        { key: 'wechat', label: '微信号' },
        { key: 'wechatQr', label: '微信二维码图片地址', placeholder: 'https:// 或 /uploads/' },
        title('contactAddress', '公司地址'),
      ] },
      { title: '各页面头图', fields: [
        banner('hero_about_bg', '关于我们'), banner('hero_products_bg', '产品展示'),
        banner('hero_news_bg', '公司动态'), banner('hero_contact_bg', '联系我们'),
      ] },
    ],
  },
  {
    key: 'home', title: '首页', translated: true,
    groups: [
      { title: '首页首屏', fields: [
        title('heroTitle', '主标题'), paragraph('heroDesc'), banner('heroImage', '主图'),
      ] },
      { title: '询价引导', fields: [title('ctaTitle', '询价标题'), paragraph('ctaDesc', '询价介绍')] },
      { title: '核心竞争力', fields: [
        title('home_core_title'), paragraph('home_core_desc', '板块描述'),
        ...[1, 2, 3].flatMap(i => [
          title(`home_feature_${i}_title`, `特性 ${i} 标题`),
          paragraph(`home_feature_${i}_desc`, `特性 ${i} 描述`),
        ]),
      ] },
      { title: '制造能力', fields: [
        title('capTitle'), paragraph('capDesc', '板块描述'),
        ...[1, 2, 3, 4].flatMap(i => [
          title(`capItem${i}`, `能力 ${i}`),
          { key: `home_capability_image_${i}`, label: `图片 ${i}`, kind: 'image' as const },
        ]),
      ] },
    ],
  },
  {
    key: 'about', title: '关于我们', translated: true,
    groups: [
      { title: '公司简介', fields: [
        title('about_page_title', '页面标题'), title('about_page_subtitle', '页面副标题'),
        title('about_intro_title', '简介标题'),
        paragraph('about_intro_desc_1', '简介第一段'), paragraph('about_intro_desc_2', '简介第二段'),
      ] },
      { title: '关键数据', fields: [1, 2, 3, 4].flatMap(i => [
        { key: `about_stat_${i}_val`, label: `数据 ${i}` },
        title(`about_stat_${i}_label`, `数据 ${i} 标签`),
      ]) },
      { title: '核心价值', fields: [title('about_values_title')], lists: [
        { key: 'about_values', label: '核心价值', fields: [title('title', '标题'), paragraph('desc')] },
      ] },
      { title: '发展里程碑', fields: [title('about_milestones_title')], lists: [
        { key: 'about_milestones', label: '里程碑', fields: [{ key: 'year', label: '年份' }, paragraph('content', '内容')] },
      ] },
      { title: '能力与资质', fields: [title('about_cap_title')], lists: [
        { key: 'about_capabilities', label: '能力', fields: [title('text', '描述')] },
        { key: 'about_cap_tags', label: '标签', fields: [title('text', '标签文本')] },
      ] },
      { title: '团队与全球服务', fields: [
        title('about_team_title', '团队标题'), title('about_global_title', '全球服务标题'),
        paragraph('about_team_desc_1', '团队介绍第一段'), paragraph('about_team_desc_2', '团队介绍第二段'),
        paragraph('about_global_desc', '全球服务介绍'),
        title('about_global_item1_title', '服务特色一'), paragraph('about_global_item1_desc', '特色一介绍'),
        title('about_global_item2_title', '服务特色二'), paragraph('about_global_item2_desc', '特色二介绍'),
        title('about_wechat_title', '微信标题'),
      ] },
    ],
  },
  {
    key: 'storage', title: '存储设置',
    groups: [
      { title: '文件存储', fields: [
        { key: 'storage_provider', label: '存储方式', options: [
          { value: 'oss', label: '阿里云 OSS' }, { value: 'local', label: '服务器本地存储' },
        ] },
        { key: 'oss_access_mode', label: 'OSS 访问模式', options: [
          { value: 'direct', label: '直接访问（公开读取）' }, { value: 'proxy', label: '代理访问（服务器中转）' },
        ] },
      ] },
      { title: '阿里云 OSS', fields: [
        { key: 'oss_access_key_id', label: 'Access Key ID', kind: 'password' },
        { key: 'oss_access_key_secret', label: 'Access Key Secret', kind: 'password' },
        { key: 'oss_bucket', label: '存储空间名称' },
        { key: 'oss_region', label: '地域', placeholder: 'oss-cn-shanghai' },
        { key: 'oss_domain', label: '自定义域名', kind: 'url', placeholder: 'https://cdn.example.com' },
      ] },
    ],
  },
  {
    key: 'email', title: '邮件通知',
    groups: [
      { title: '询盘通知', fields: [
        { key: 'smtp_to', label: '收件邮箱', kind: 'email', placeholder: '接收新询盘的邮箱',
          hint: '仅用于接收通知，不在前台展示。留空时使用基本设置中保存的联系邮箱。' },
        { key: 'smtp_enabled', label: '发送方式', options: [
          { value: 'on', label: '配置完成后自动发送' }, { value: 'off', label: '暂停发送，保留配置' },
        ] },
      ] },
      { title: '发信服务', fields: [
        { key: 'smtp_host', label: 'SMTP 服务器', placeholder: '邮箱服务商提供的服务器地址' },
        { key: 'smtp_port', label: 'SMTP 端口', kind: 'number', placeholder: '默认 465',
          hint: '465 使用 TLS 加密，587 及其他端口使用 STARTTLS。' },
        { key: 'smtp_user', label: '登录账号', placeholder: '通常是完整的邮箱地址' },
        { key: 'smtp_pass', label: '授权码或密码', kind: 'password', hint: '更换发信服务器时，请重新填写授权码。' },
        { key: 'smtp_from', label: '发件邮箱', kind: 'email', placeholder: '默认使用登录账号' },
      ] },
    ],
  },
  { key: 'database', title: '数据库', groups: [] },
];
