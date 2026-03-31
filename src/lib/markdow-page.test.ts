import ReactMarkdown from 'react-markdown'
import { describe, expect, it } from 'vitest'

import { MarkdownPage } from './markdow-page'

describe('MarkdownPage', () => {
  it('returns a markdown element when Wrapper is null', () => {
    const frontmatter = { title: 'Intro' }
    const element = MarkdownPage({
      parseHtml: false,
      rawContent: '# Hello',
      frontmatter,
      Wrapper: null,
    }) as React.ReactElement<{
      children: string
      rehypePlugins: unknown[]
    }>

    expect(element.type).toBe(ReactMarkdown)
    expect(element.props.children).toBe('# Hello')
    expect(element.props.rehypePlugins).toEqual([])
  })

  it('wraps markdown with Wrapper and forwards frontmatter', () => {
    function Wrapper({
      children,
      frontmatter,
    }: {
      children: React.ReactNode
      frontmatter: Record<string, unknown>
    }) {
      return { children, frontmatter } as unknown as React.ReactElement
    }

    const frontmatter = { title: 'Wrapped' }
    const element = MarkdownPage({
      parseHtml: false,
      rawContent: '**Bold**',
      frontmatter,
      Wrapper,
    }) as React.ReactElement<{
      frontmatter: Record<string, unknown>
      children: React.ReactElement<{ children: string }>
    }>

    expect(element.type).toBe(Wrapper)
    expect(element.props.frontmatter).toEqual(frontmatter)
    expect(element.props.children.type).toBe(ReactMarkdown)
    expect(element.props.children.props.children).toBe('**Bold**')
  })

  it('enables rehypeRaw plugin only when parseHtml is true', () => {
    const withHtml = MarkdownPage({
      parseHtml: true,
      rawContent: '<strong>Hi</strong>',
      frontmatter: {},
      Wrapper: null,
    }) as React.ReactElement<{ rehypePlugins: unknown[] }>
    const withoutHtml = MarkdownPage({
      parseHtml: false,
      rawContent: '<strong>Hi</strong>',
      frontmatter: {},
      Wrapper: null,
    }) as React.ReactElement<{ rehypePlugins: unknown[] }>

    expect(withHtml.props.rehypePlugins).toHaveLength(1)
    expect(typeof withHtml.props.rehypePlugins[0]).toBe('function')
    expect(withoutHtml.props.rehypePlugins).toEqual([])
  })
})
