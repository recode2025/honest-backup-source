import {getRequestConfig} from 'next-intl/server';
// 找不到模块“./routing”或其相应的类型声明，需确保 routing.ts 文件存在并导出 routing
// 若文件存在，可尝试改为显式 .ts 扩展名导入（如适用）：
// import {routing} from './routing.ts';
// 若仍报错，请检查文件路径、文件名大小写及是否已正确导出 routing 对象
import {routing} from './routing';
 
export default getRequestConfig(async ({requestLocale}) => {
  // This typically corresponds to the `[locale]` segment
  let locale = await requestLocale;
 
  // Ensure that a valid locale is used
  if (!locale || !routing.locales.includes(locale as (typeof routing.locales)[number])) {
    locale = routing.defaultLocale;
  }
 
  return {
    locale: locale as string,
    messages: (await import(`../../messages/${locale}.json`)).default
  };
});
