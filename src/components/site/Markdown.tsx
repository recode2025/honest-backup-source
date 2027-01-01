import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import Image from 'next/image'

export default function Markdown({ text }: { text: string }) {
  return <div className="editorial">
    <ReactMarkdown remarkPlugins={[remarkGfm]} skipHtml components={{
      img: ({ src, alt }) => typeof src === 'string' && /^(https?:\/\/|\/(?!\/))/.test(src) ?
        <Image width={1240} height={830} sizes="(max-width: 800px) 95vw, 780px" unoptimized={!src.startsWith('/media/')}
          src={src} alt={alt || ''} /> : null,
    }}>{text}</ReactMarkdown>
  </div>
}
