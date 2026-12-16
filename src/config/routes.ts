export const referenceOrigin='https://patensify.com';
export const locales=['en','pt','es'] as const;
export type Locale=typeof locales[number];
export function isLocale(value:string|undefined):value is Locale{return locales.some(locale=>locale===value)}
export const englishRoutes=['/en/','/en/pricing/','/en/blog/','/en/privacy/','/en/terms/','/en/data-deletion/','/en/instagram-vs-patensify/'] as const;