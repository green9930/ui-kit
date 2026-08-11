/// <reference types="vitest/config" />

import { extname, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import dts from 'vite-plugin-dts'
import { libInjectCss } from 'vite-plugin-lib-inject-css'
import { globSync } from 'glob'

const entries = Object.fromEntries(
  globSync('src/**/*.{ts,tsx}', {
    ignore: ['src/**/*.test.*', 'src/**/*.stories.*', 'src/**/*.d.ts'],
  })
    .map((file) => [
      relative('src', file.slice(0, file.length - extname(file).length)),
      fileURLToPath(new URL(file, import.meta.url)),
    ]),
)

export default defineConfig({
  plugins: [
    react(),
    libInjectCss(),
    dts({
      include: ['src'],
      exclude: ['src/**/*.test.*', 'src/**/*.stories.*'],
    }),
  ],
  build: {
    lib: {
      entry: resolve('src/index.ts'),
      formats: ['es'],
    },
    rollupOptions: {
      external: ['react', 'react-dom', 'react/jsx-runtime'],
      input: entries,
      output: {
        // Rollup은 여러 진입점이 같은 모듈을 import하면 그 모듈을 공유 청크로
        // 뽑아내는데, 최상단 지시문('use client')은 "진입점의 파사드" 청크에만
        // 남고 실제 구현이 담긴 공유 청크(해시 파일명)에는 남지 않는다 — 실측
        // 확인. `dist/index.js`(패키지가 노출하는 유일한 진입점)는 그 해시
        // 청크를 직접 import하므로, preserveModules 없이는 지시문이 소비자
        // 코드에 전혀 도달하지 않는다. preserveModules: true로 모듈:출력파일을
        // 1:1로 유지해 이 문제를 근본적으로 없앤다.
        preserveModules: true,
        preserveModulesRoot: 'src',
        entryFileNames: '[name].js',
        assetFileNames: 'assets/[name][extname]',
      },
    },
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./vitest.setup.ts'],
    css: true,
  },
})
