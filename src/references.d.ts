// allows importing md files
// Add this to your vite.d.ts file: /// <reference types="react-router-markdown/references" />
declare module '*.md' {
  export const frontmatter: Record<string, any>
  export const rawContent: string
  export const meta: () => any[]
  export const handle: any

  const Page: () => JSX.Element

  export default Page
}
