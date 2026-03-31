# react-router-markdown

Vite plugin to parse Markdown files as React Router pages. It supports defining React Router's meta
function returned data, as frontmatter.

## Setup

```bash
pnpm add react-router-markdown
```

## Usage

### Vite config

```tsx
// vite.config.ts

import { defineConfig } from 'vite'
import markdown from 'react-router-markdown/vite'

export default defineConfig({
  // Example configuration and order with other plugins:
  plugins: [
    // tailwindcss(),
    markdown({
      // when false, HTML tags will be escaped. default: false
      parseHtml: true,
      // module to import to wrap the markdown content with. optional.
      wrapperModule: '@/components/markdown-wrapper',
      // React Router's handle data exported from your MD pages. optional.
      handleData: {
        layoutClass: 'mx-auto max-w-5xl lg:p-4',
      },
      // optional pre-processing function.
      beforeTransform: (rawFileContent) =>
        rawFileContent.replaceAll('%YEAR%', new Date().getFullYear().toString()),
      // optional post-processing function. should return back the transformed content and frontmatter.
      afterTransform: (mdContent, frontmatter) => [mdContent, frontmatter],
    }),
    // svgr(),
    // reactRouter(),
    // reactCompiler(),
  ],
})
```

### Imports and TypeScript support

In order to TypeScript import `.md` files with type hints, add the following to your `vite.d.ts`
file:

```tsx
/// <reference types="react-router-markdown/references" />
```

Optionally, you can also add the following to your `tsconfig.json` file:

```json
{
  "compilerOptions": {
    "types": ["react-router-markdown/references"]
  }
}
```

Now you can use any `.md` file as a React Router page.
