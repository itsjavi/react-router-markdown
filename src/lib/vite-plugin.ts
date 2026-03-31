import matter from 'gray-matter'
import { type Plugin } from 'vite'

export type ReactRouterMarkdownOptions<D = Record<string, any>> = {
  /**
   * Module specifier to import a wrapper component from.
   * Must default-export a React component.
   *
   * Example: '#/components/markdown/wrapper'
   * @default undefined
   */
  wrapperModule?: string
  /**
   * If true, any HTML tags in the markdown content will be parsed as HTML instead of escaped.
   * @default false
   */
  parseHtml?: boolean
  /**
   * A function to return the handle data to be used for each page.
   * It accepts the post-processed content and frontmatter as arguments.
   * @default undefined
   */
  handleData?: (content: string, frontmatter: Record<string, any>) => Partial<D>

  /**
   * A function to transform the raw MD file content before it is parsed.
   * @default undefined
   */
  beforeTransform?: (content: string) => string

  /**
   * A function to transform the parsed MD content and/or frontmatter after they are parsed.
   * It should return back the transformed content and frontmatter.
   * @default undefined
   */
  afterTransform?: (
    content: string,
    frontmatter: Record<string, any>,
  ) => [string, Record<string, any>]
}

export function reactRouterMarkdown<D = Record<string, any>>(
  options: ReactRouterMarkdownOptions<D> = {},
): Plugin {
  const {
    wrapperModule,
    parseHtml = false,
    handleData: handleDataFn = () => ({}) as Partial<D>,
    beforeTransform = (content) => content,
    afterTransform = (content, frontmatter) => [content, frontmatter],
  }: ReactRouterMarkdownOptions<D> = options

  return {
    name: 'react-router-markdown',
    enforce: 'pre',

    transform(code, id) {
      const filePath = id.split('?', 1)[0] ?? id
      if (!filePath.endsWith('.md')) return null

      const transformedCode = beforeTransform(code)
      const { data, content } = matter(transformedCode)
      const [transformedContent, transformedFrontmatter] = afterTransform(content, data || {})
      const handleData = handleDataFn(transformedContent, transformedFrontmatter)

      return {
        code: [
          "import { MarkdownPage } from 'react-router-markdown';",
          "import { jsx } from 'react/jsx-runtime';",
          wrapperModule
            ? `import Wrapper from ${JSON.stringify(wrapperModule)};`
            : 'const Wrapper = null;',
          '',
          `export const frontmatter = ${JSON.stringify(transformedFrontmatter || {})};`,
          `export const rawContent = ${JSON.stringify(transformedContent || '')};`,
          '',
          'export const meta = () => frontmatter.meta || [];',
          `export const handle = ${JSON.stringify(handleData)};`,
          '',
          `function Page() {
            return jsx(MarkdownPage, {
              Wrapper,
              parseHtml: ${parseHtml ? 'true' : 'false'},
              rawContent: rawContent,
              frontmatter: frontmatter,
            })
          }
          export default Page;
          `,
        ].join('\n'),
        map: null,
      }
    },
  }
}
