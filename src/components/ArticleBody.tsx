import Markdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

// Render only Markdown on the server. Raw HTML from the editor is never injected.
export default function ArticleBody({ children }: { children: string }) {
  return (
    <div className="space-y-5 text-[1.0625rem] leading-[1.85] wrap-anywhere
      [&_a]:text-primary [&_a]:underline [&_a]:underline-offset-4
      [&_blockquote]:border-l-2 [&_blockquote]:pl-5 [&_blockquote]:text-muted-foreground
      [&_h2]:text-2xl [&_h3]:text-xl [&_h4]:text-lg [&_:is(h2,h3,h4,h5,h6)]:font-semibold
      [&_img]:mx-auto [&_img]:h-auto [&_img]:max-w-full [&_img]:rounded-2xl
      [&_ul]:list-disc [&_ul]:pl-6 [&_ol]:list-decimal [&_ol]:pl-6
      [&_pre]:overflow-x-auto [&_pre]:rounded-xl [&_pre]:bg-muted [&_pre]:p-4
      [&_table]:w-full [&_table]:text-left [&_th]:bg-muted [&_:is(td,th)]:border-b [&_:is(td,th)]:p-3">
      <Markdown
        skipHtml
        remarkPlugins={[remarkGfm]}
        components={{
          h1: ({ children }) => <h2>{children}</h2>,
          table: ({ children }) => <div className="overflow-x-auto"><table>{children}</table></div>,
        }}
      >
        {children}
      </Markdown>
    </div>
  );
}
