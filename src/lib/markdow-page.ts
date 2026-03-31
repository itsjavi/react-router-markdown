import { raw } from 'hast-util-raw'
import ReactMarkdown from 'react-markdown'
import { jsx } from 'react/jsx-runtime'

type HastNodes = Parameters<typeof raw>[0]
type HastOptions = NonNullable<Parameters<typeof raw>[1]>
type MarkdownPageProps = {
  parseHtml: boolean
  rawContent: string
  frontmatter: Record<string, unknown>
  Wrapper: React.ComponentType<{
    children: React.ReactNode
    frontmatter: Record<string, unknown>
  }> | null
}

function rehypeRaw(options: HastOptions) {
  return (tree: HastNodes, file: HastOptions['file']) => raw(tree, { ...options, file })
}

export function MarkdownPage({
  parseHtml,
  rawContent,
  frontmatter,
  Wrapper,
}: MarkdownPageProps): React.ReactElement {
  const rehypePlugins = parseHtml ? [rehypeRaw] : []
  const mdElement = jsx(ReactMarkdown, { children: rawContent, rehypePlugins: rehypePlugins })

  if (!Wrapper) {
    return mdElement
  }

  return jsx(Wrapper, {
    children: mdElement,
    frontmatter: frontmatter,
  })
}
