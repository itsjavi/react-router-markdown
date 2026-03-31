import * as fsp from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it, vi } from 'vitest'
import { build } from 'vite'

import { reactRouterMarkdown } from './vite-plugin'

function getExportJson(code: string, exportName: string): unknown {
  const escapedName = exportName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const match = code.match(new RegExp(`export const ${escapedName} = (.+);`))
  if (!match?.[1]) {
    throw new Error(`Could not find export "${exportName}"`)
  }

  return JSON.parse(match[1])
}

function getResultCode(result: unknown): string {
  if (!result) return ''
  if (typeof result === 'string') return result
  if (typeof result === 'object' && 'code' in result) {
    const code = (result as { code?: unknown }).code
    if (typeof code === 'string') return code
    if (code && typeof (code as { toString: () => string }).toString === 'function') {
      return code.toString()
    }
  }

  return ''
}

async function runTransform(code: string, id: string, options = reactRouterMarkdown()) {
  const transformHook = options.transform
  if (!transformHook) {
    throw new Error('Plugin transform hook is not defined')
  }

  const transform = typeof transformHook === 'function' ? transformHook : transformHook.handler
  return await transform.call(options as any, code, id, undefined)
}

describe('reactRouterMarkdown plugin - unit', () => {
  it('exposes expected plugin metadata', () => {
    const plugin = reactRouterMarkdown()

    expect(plugin.name).toBe('react-router-markdown')
    expect(plugin.enforce).toBe('pre')
  })

  it('returns null for non-markdown files', async () => {
    const result = await runTransform('const x = 1', '/src/file.ts')

    expect(result).toBeNull()
  })

  it('transforms markdown files with default options', async () => {
    const result = await runTransform('---\nmeta: []\n---\n# Hello', '/docs/page.md')
    const code = getResultCode(result)

    expect(code).toContain(`import { MarkdownPage } from 'react-router-markdown';`)
    expect(code).toContain('const Wrapper = null;')
    expect(code).toContain('parseHtml: false')
    expect(code).toContain('export const meta = () => frontmatter.meta || [];')
    expect(code).toContain('export default Page;')
    expect(getExportJson(code, 'frontmatter')).toEqual({ meta: [] })
    expect(getExportJson(code, 'rawContent')).toBe('# Hello')
    expect(getExportJson(code, 'handle')).toEqual({})
  })

  it('treats markdown ids with query strings as markdown files', async () => {
    const result = await runTransform('# Hello', '/docs/page.md?raw')
    const code = getResultCode(result)

    expect(result).not.toBeNull()
    expect(code).toContain('export const rawContent = "# Hello";')
  })

  it('supports wrapperModule, parseHtml and transform hooks', async () => {
    const beforeTransform = vi.fn((content: string) => content.replace('__TOKEN__', '# Replaced'))
    const afterTransform = vi.fn(
      (content: string, frontmatter: Record<string, unknown>) =>
        [`${content}\n\n_Post processed_`, { ...frontmatter, transformed: true }] as [
          string,
          Record<string, unknown>,
        ],
    )
    const handleData = vi.fn((content: string, frontmatter: Record<string, unknown>) => ({
      title: String(frontmatter.title ?? ''),
      contentLength: content.length,
      transformed: true,
    }))

    const pluginOptions = reactRouterMarkdown({
      wrapperModule: '#/components/markdown/wrapper',
      parseHtml: true,
      beforeTransform,
      afterTransform,
      handleData,
    })
    const source = '---\ntitle: Hello\n---\n__TOKEN__'

    const result = await runTransform(source, '/docs/with-options.md', pluginOptions)
    const code = getResultCode(result)

    expect(beforeTransform).toHaveBeenCalledWith(source)
    expect(afterTransform).toHaveBeenCalledWith('# Replaced', { title: 'Hello' })
    expect(handleData).toHaveBeenCalledWith('# Replaced\n\n_Post processed_', {
      title: 'Hello',
      transformed: true,
    })

    expect(code).toContain('import Wrapper from "#/components/markdown/wrapper";')
    expect(code).toContain('parseHtml: true')
    expect(getExportJson(code, 'frontmatter')).toEqual({
      title: 'Hello',
      transformed: true,
    })
    expect(getExportJson(code, 'rawContent')).toBe('# Replaced\n\n_Post processed_')
    expect(getExportJson(code, 'handle')).toEqual({
      title: 'Hello',
      contentLength: '# Replaced\n\n_Post processed_'.length,
      transformed: true,
    })
  })
})

describe('reactRouterMarkdown plugin - integration (vite build)', () => {
  it('transforms markdown in a real vite build pipeline', async () => {
    const tempRoot = await fsp.mkdtemp(join(tmpdir(), 'react-router-markdown-test-'))

    try {
      await fsp.writeFile(
        join(tempRoot, 'entry.ts'),
        [
          "import Page, { frontmatter, rawContent, handle } from './page.md'",
          'console.log(Page, frontmatter, rawContent, handle)',
        ].join('\n'),
      )
      await fsp.writeFile(
        join(tempRoot, 'page.md'),
        '---\ntitle: Container Test\n---\n# From container',
      )

      const buildResult = (await build({
        root: tempRoot,
        configFile: false,
        logLevel: 'silent',
        plugins: [
          reactRouterMarkdown({
            parseHtml: true,
            wrapperModule: '#/wrapper',
            handleData(content, frontmatter) {
              return {
                contentLength: content.length,
                hasTitle: Boolean(frontmatter.title),
              }
            },
          }),
        ],
        build: {
          write: false,
          minify: false,
          rollupOptions: {
            input: join(tempRoot, 'entry.ts'),
            external: ['react-router-markdown', '#/wrapper'],
          },
        },
      })) as any

      const outputs = Array.isArray(buildResult) ? buildResult : [buildResult]
      const code = outputs
        .flatMap((output) => output.output ?? [])
        .filter((chunk) => chunk.type === 'chunk')
        .map((chunk) => chunk.code)
        .join('\n')

      expect(code).toContain('import Wrapper from "#/wrapper";')
      expect(code).toContain('parseHtml: true')
      expect(code).toContain('"title": "Container Test"')
      expect(code).toContain('var rawContent = "# From container";')
      expect(code).toContain('"contentLength": 16')
      expect(code).toContain('"hasTitle": true')
    } finally {
      await fsp.rm(tempRoot, { recursive: true, force: true })
    }
  })
})
