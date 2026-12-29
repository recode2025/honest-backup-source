'use client';

import { useId } from 'react';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Field } from './ManagerUI';
import type { MultiLangValue } from '@/utils/locale';

export type { MultiLangValue };
const languages = { zh: '中文', en: 'English', ja: '日本語' };
export type Language = keyof typeof languages;

// Earlier versions persisted both JSON strings and plain text in multilingual fields.
export function translations(value?: unknown): MultiLangValue {
  let parsed = value;
  for (let i = 0; i < 2 && typeof parsed === 'string' && /^[{"]/.test(parsed.trim()); i++) {
    try {
      parsed = JSON.parse(parsed);
    } catch {
      break;
    }
  }
  if (!parsed || typeof parsed !== 'object') {
    return { zh: typeof parsed === 'string' ? parsed : '', en: '', ja: '' };
  }
  const entries = Object.entries(parsed).filter(([, text]) => typeof text === 'string');
  return { zh: '', en: '', ja: '', ...Object.fromEntries(entries) };
}

export function hasTranslation(value: MultiLangValue) {
  return Object.keys(languages).some(lang => value[lang]?.trim());
}

export function displayText(value: unknown) {
  const { zh, en, ja } = translations(value);
  return zh || en || ja || '未命名';
}

export function LanguagePicker({ value, onChange }: {
  value: Language;
  onChange: (lang: Language) => void;
}) {
  const group = useId();
  return (
    <fieldset className="inline-flex w-fit max-w-full rounded-xl bg-muted p-1 text-sm font-medium">
      <legend className="sr-only">编辑语言</legend>
      {(Object.keys(languages) as Language[]).map(lang => (
        <label key={lang} className="min-w-0 cursor-pointer">
          <input type="radio" name={group} value={lang} checked={value === lang}
            onChange={() => onChange(lang)} className="peer sr-only" />
          <span lang={lang} className="flex min-h-11 items-center justify-center rounded-lg px-2 text-muted-foreground peer-checked:bg-card peer-checked:text-foreground peer-checked:shadow-sm peer-focus-visible:outline-2 peer-focus-visible:outline-primary sm:px-4 lg:min-h-8">
            {languages[lang]}
          </span>
        </label>
      ))}
    </fieldset>
  );
}

export default function MultiLangInput({ label, language, value, onChange, isTextArea, placeholder }: {
  label: string;
  language: Language;
  value?: unknown;
  onChange: (next: MultiLangValue) => void;
  isTextArea?: boolean;
  placeholder?: string;
}) {
  const id = useId();
  const localized = translations(value);
  const Control = isTextArea ? Textarea : Input;
  return (
    <Field label={label} htmlFor={id}>
      <Control id={id} lang={language} value={localized[language]}
        placeholder={placeholder || `${label}（${languages[language]}）`}
        onChange={event => onChange({ ...localized, [language]: event.target.value })} />
    </Field>
  );
}
