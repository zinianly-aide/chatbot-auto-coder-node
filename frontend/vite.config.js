import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  root: './',
  publicDir: './public',
  server: {
    proxy: {
        '/api': {
      target: 'http://localhost:8000',
      changeOrigin: true,     // 修改 origin 为目标地址
      rewrite: path => path.replace(/^\/api/, '') // 去掉 /api 前缀
    }
    },
    port: 5173,
    open: true
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    rollupOptions: {
      input: {
        main: './index.html'
      }
    }
  }
})
