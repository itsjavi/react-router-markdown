import { defineConfig } from 'tsdown'
import * as fsp from 'fs/promises'

export default defineConfig([
  {
    clean: true,
    entry: ['src/index.ts', 'src/vite.ts'],
    format: ['esm'],
    outDir: 'dist',
    dts: true,
    sourcemap: true,
    // deps: {
    //   neverBundle: [],
    // },
    plugins: [
      {
        name: 'copy-references',
        async buildEnd() {
          await fsp.mkdir('dist', { recursive: true })
          await fsp.copyFile('src/references.d.ts', 'dist/references.d.ts')
        },
      },
    ],
  },
])
