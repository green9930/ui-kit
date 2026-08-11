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
        // preserveModules 아래에서는 CSS 모듈 자산도 src 구조를 그대로 미러링해 방출되므로
        // 파일명이 원본 그대로 `*.module.css`로 끝난다. 소비자 쪽 번들러(webpack, Vite 등)는
        // 파일명이 `.module.css`로 끝나면 CSS Modules로 인식해 클래스명을 자기 규칙대로
        // 다시 스코프하는데, 이 dist의 JS는 이미 postcss-modules가 빌드 타임에 확정한 원래
        // 해시 클래스명을 문자열로 박아 놓았다 — 소비자가 또 스코프하면 JS의 클래스명과
        // CSS의 selector가 더는 대응하지 않아 스타일이 통째로 사라진다(실측: Next.js
        // 소비자에서 적용된 클래스 16개 중 CSS에 정의된 게 0개, 최소 재현은 packed
        // tarball + 순수 Vite 소비자에서도 5개 중 0개). `.module` 세그먼트만 벗겨내
        // `.uikitcss.css`로 내보내 그 오인식을 피한다 — scripts/verify-uikitcss.mjs가
        // 이 계약(소비자가 적용한 클래스가 실제로 emit된 CSS에 존재하는지)을 재검증한다.
        assetFileNames: (assetInfo) => {
          const name = assetInfo.name ?? assetInfo.names?.[0] ?? 'asset'
          const outName = name.endsWith('.module.css')
            ? `${name.slice(0, -'.module.css'.length)}.uikitcss.css`
            : name
          return `assets/${outName}`
        },
      },
    },
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./vitest.setup.ts'],
    css: true,
  },
})
