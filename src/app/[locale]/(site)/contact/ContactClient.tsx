'use client';

import { useRef, useState, type FormEvent } from 'react';
import { CheckCircle2, LockKeyhole, ArrowRight, LoaderCircle } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import OssUpload from '@/components/OssUpload';
import Captcha, { type CaptchaRef } from '@/components/Captcha';

type Drawing = { url: string; name: string; type: string; receipt?: string };
type Field = 'name' | 'email' | 'message' | 'captcha';
type Errors = Partial<Record<Field | 'form', string>>;
const domains = ['gmail.com', 'outlook.com', 'hotmail.com', 'yahoo.com', '163.com', 'qq.com'];

export default function ContactClient({ initialMessage }: { initialMessage: string }) {
  const t = useTranslations('Contact');
  const locale = useLocale();
  const [files, setFiles] = useState<Drawing[]>([]);
  const [uploading, setUploading] = useState(false);
  const [captchaToken, setCaptchaToken] = useState('');
  const [captchaInput, setCaptchaInput] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState(initialMessage);
  const [errors, setErrors] = useState<Errors>({});
  const [pending, setPending] = useState(false);
  const [sent, setSent] = useState(false);
  const [uploadKey, setUploadKey] = useState(0);
  const captcha = useRef<CaptchaRef>(null);
  const captchaBox = useRef<HTMLFieldSetElement>(null);
  const rateLimit = locale === 'zh' ? '发送次数过多，请稍后再试。' : locale === 'ja' ? 'しばらく待ってから再度お試しください。' : 'Too many messages. Try again in a minute.';

  function error(field: Field) {
    return errors[field] && <p className="mt-1.5 text-sm text-destructive" role="alert" id={field + '-error'}>{errors[field]}</p>;
  }

  function clearError(field: Field) {
    if (errors[field]) setErrors(previous => ({ ...previous, [field]: undefined }));
  }

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending || uploading) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    const read = (key: string) => String(data.get(key) || '').trim();
    const values = {
      name: read('name'), company: read('company'), email: read('email'),
      wechat: read('wechat'), message: read('message'),
    };
    const invalid: Errors = {};
    if (!values.name) invalid.name = t('nameRequired');
    if (!values.email && !values.wechat) invalid.email = t('contactMethodRequired');
    if (values.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)) invalid.email = t('emailInvalid');
    if (!values.message) invalid.message = t('messageRequired');
    if (!captchaToken || !captchaInput.trim()) invalid.captcha = t('captchaRequired');
    setSent(false);
    setErrors(invalid);
    const first = Object.keys(invalid)[0];
    if (first) {
      const field = first === 'captcha' ? captchaBox.current?.querySelector('input') : form.elements.namedItem(first);
      if (field instanceof HTMLElement) field.focus();
      return;
    }

    setPending(true);
    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...values, attachments: files.map(file => file.receipt), captchaInput, captchaToken }),
      });
      const result = await response.json();
      if (!response.ok || !result.success) {
        if (response.status === 400 && /captcha/i.test(result.error || '')) {
          setErrors({ captcha: t('captchaError') });
          captcha.current?.refresh();
        } else if (result.error === 'Invalid attachment') {
          setErrors({ form: t('attachmentExpired') });
        } else {
          setErrors({ form: response.status === 429 ? rateLimit : t('failed') });
        }
        return;
      }
      form.reset();
      setEmail('');
      setMessage('');
      setFiles([]);
      setUploadKey(previous => previous + 1);
      setSent(true);
      captcha.current?.refresh();
    } catch {
      setErrors({ form: t('failed') });
    } finally {
      setPending(false);
    }
  }

  const field = 'min-h-12 rounded-xl border-input/80 bg-background px-3.5 shadow-none';
  const columns = 'grid gap-5 sm:grid-cols-2';
  return (
    <section id="inquiry" aria-labelledby="contact-form-title" className="min-w-0 rounded-[1.625rem] border border-border/70 bg-muted p-5 sm:p-8 lg:p-10">
      <h2 id="contact-form-title" className="text-[1.625rem] font-semibold tracking-tight sm:text-[1.875rem]">{t('formTitle')}</h2>
      <p className="mb-7 mt-2 text-muted-foreground">{t('formDesc')}</p>
      <form noValidate onSubmit={send} onInput={() => setSent(false)} aria-busy={pending}>
        <fieldset disabled={pending} className="min-w-0 space-y-6">
          <div className={columns}>
            <div>
              <Label className="mb-2" htmlFor="name">{t('name')} *</Label>
              <Input id="name" name="name" maxLength={100} autoComplete="name" placeholder={t('namePlaceholder')} required className={field}
                aria-invalid={!!errors.name} aria-describedby={errors.name ? 'name-error' : undefined}
                onChange={() => clearError('name')} />
              {error('name')}
            </div>
            <div>
              <Label className="mb-2" htmlFor="company">{t('company')}</Label>
              <Input id="company" name="company" maxLength={200} autoComplete="organization" placeholder={t('companyPlaceholder')} className={field} />
            </div>
          </div>
          <fieldset className="min-w-0">
            <legend className="mb-3 text-sm text-muted-foreground">{t('contactMethodTip')}</legend>
            <div className={columns}>
              <div>
                <Label className="mb-2" htmlFor="email">{t('emailLabel')}</Label>
                <Input type="email" id="email" name="email" maxLength={254} autoComplete="email" placeholder={t('emailPlaceholder')} list="addresses" className={field}
                  aria-invalid={!!errors.email} aria-describedby={errors.email ? 'email-error' : undefined}
                  value={email} onChange={event => { setEmail(event.target.value); clearError('email'); }} />
                <datalist id="addresses">
                  {email && !email.includes('@') && domains.map(domain => <option key={domain} value={email + '@' + domain} />)}
                </datalist>
              </div>
              <div>
                <Label className="mb-2" htmlFor="wechat">{t('wechat')}</Label>
                <Input id="wechat" name="wechat" maxLength={100} autoCapitalize="none" placeholder={t('wechatPlaceholder')} className={field}
                  onChange={() => { if (!email) clearError('email'); }} />
              </div>
            </div>
            {error('email')}
          </fieldset>
          <div>
            <Label className="mb-2" htmlFor="message">{t('message')} *</Label>
            <Textarea id="message" name="message" maxLength={10000} rows={Math.max(4, initialMessage.split('\n').length + 1)} required placeholder={t('messagePlaceholder')} value={message}
              className={field + ' min-h-28 max-h-80 resize-y'} aria-invalid={!!errors.message} aria-describedby={errors.message ? 'message-error' : undefined}
              onChange={event => { setMessage(event.target.value); clearError('message'); }} />
            {error('message')}
          </div>
          <fieldset className="min-w-0">
            <legend className="mb-2 text-sm font-medium">{t('drawing')}</legend>
            <OssUpload
              locale={locale}
              key={uploadKey}
              maxCount={10}
              listType="text"
              scope="public"
              accept=".jpg,.jpeg,.png,.webp,.gif,.bmp,.avif,.dwg,.dxf,.step,.stp,.igs,.iges,.stl,.obj"
              allowedExtensions={['dwg', 'dxf', 'step', 'stp', 'igs', 'iges', 'stl', 'obj']}
              allowedMimePrefixes={['image/']}
              onFilesChange={setFiles}
              onUploadingChange={setUploading}
            />
            <p className="mt-2 text-sm leading-6 text-muted-foreground">{t('drawingHint')}</p>
            <p className="mt-2 flex items-start gap-2 text-sm text-muted-foreground">
              <LockKeyhole aria-hidden className="mt-0.5 size-4 shrink-0" />{t('secure')}
            </p>
          </fieldset>
          <fieldset ref={captchaBox} className="min-w-0" onInput={() => clearError('captcha')}>
            <legend className="mb-2 text-sm font-medium">{t('captcha')} *</legend>
            <Captcha ref={captcha} locale={locale} onTokenChange={setCaptchaToken} onInputChange={setCaptchaInput} />
            {error('captcha')}
          </fieldset>
          {errors.form && <p role="alert" className="text-destructive">{errors.form}</p>}
          {sent && <p role="status" className="flex items-center gap-2 font-medium"><CheckCircle2 className="size-5 text-primary" aria-hidden />{t('success')}</p>}
          <Button type="submit" disabled={pending || uploading} className="min-h-12 w-full rounded-full text-base">
            {t('send')}
            {pending || uploading ? <LoaderCircle className="motion-safe:animate-spin" aria-hidden /> : <ArrowRight aria-hidden />}
          </Button>
        </fieldset>
      </form>
    </section>
  );
}
