export type MultiLangValue = {
  en: string;
  zh: string;
  ja: string;
  [key: string]: string;
};

export function getLocalizedContent(content: string | Record<string, unknown> | null | undefined | MultiLangValue, locale: string): string {
  if (!content) return '';
  
  if (typeof content === 'string') {
    // Try to parse if it looks like a JSON object
    if (content.trim().startsWith('{') || content.trim().startsWith('"')) {
      try {
        let parsed = JSON.parse(content);
        // Handle double-stringified JSON (e.g. "{\"en\":\"...\"}")
        if (typeof parsed === 'string') {
          try {
            parsed = JSON.parse(parsed);
          } catch {
            // Ignore second parse error
          }
        }
        
        if (typeof parsed === 'object' && parsed !== null) {
          // If we have an object, try to get the localized value.
          // If the localized value exists (even if empty string), use it.
          // Fallback order: locale -> en -> zh.
          // IMPORTANT: If all are empty strings, return empty string, NOT the original JSON content.
          
          // Helper to get non-empty string
          const getVal = (obj: any, key: string) => {
              const v = obj[key];
              return (typeof v === 'string' && v.trim() !== '') ? v : null;
          };

          const val = getVal(parsed, locale) || getVal(parsed, 'en') || getVal(parsed, 'zh');
          
          if (val !== null) return val;
          return '';
        }
      } catch {
        // Not valid JSON, return as is
      }
    }
    return content;
  }
  
  // If it's already an object
  // Helper to get non-empty string
  const getVal = (obj: any, key: string) => {
      const v = obj[key];
      return (typeof v === 'string' && v.trim() !== '') ? v : null;
  };

  const val = getVal(content, locale) || getVal(content, 'en') || getVal(content, 'zh');
  
  if (val !== null) return val;
  return '';
}
