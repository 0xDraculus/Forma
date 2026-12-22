import { defineConfig } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'

export default defineConfig({
  base: './',
  plugins: [viteSingleFile()],
  envDir: false,
  build: { target: 'es2022', reportCompressedSize: true, cssCodeSplit: false },
})
