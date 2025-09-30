import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [
    react({
      // Enable React Fast Refresh only in development
      fastRefresh: process.env.NODE_ENV === 'development',
      // Optimize JSX runtime
      jsxRuntime: 'automatic',
      // Enable React optimizations
      babel: {
        plugins: [
          // Add any additional babel plugins here
        ]
      }
    })
  ],
  root: './',
  publicDir: './public',
  server: {
    proxy: {
      '/api': {
        target: 'http://localhost:8002',
        changeOrigin: true,
        rewrite: path => path.replace(/^\/api/, ''),
        ws: true
      }
    },
    port: 5175,
    open: true
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    // Enable source maps for debugging in production
    sourcemap: false, // Set to true for debugging, false for production
    // Optimize bundle size
    minify: 'terser',
    terserOptions: {
      compress: {
        drop_console: true, // Remove console.log in production
        drop_debugger: true, // Remove debugger statements
        pure_funcs: ['console.log', 'console.info', 'console.debug', 'console.warn']
      }
    },
    // Chunk optimization
    rollupOptions: {
      input: {
        main: './index.html'
      },
      output: {
        // Split chunks for better caching
        manualChunks: {
          // Split vendor libraries
          vendor: ['react', 'react-dom'],
          // Split router
          router: ['react-router-dom'],
          // Split state management
          store: ['zustand'],
          // Split HTTP client
          http: ['axios']
        },
        // Optimize chunk naming
        chunkFileNames: (chunkInfo) => {
          const facadeModuleId = chunkInfo.facadeModuleId ? chunkInfo.facadeModuleId.split('/').pop() : 'chunk';
          return `js/${facadeModuleId}-[hash].js`;
        },
        assetFileNames: (assetInfo) => {
          const info = assetInfo.name.split('.');
          const ext = info[info.length - 1];
          if (/\.(mp4|webm|ogg|mp3|wav|flac|aac)(\?.*)?$/i.test(assetInfo.name)) {
            return `media/[name]-[hash][extname]`;
          }
          if (/\.(png|jpe?g|gif|svg)(\?.*)?$/i.test(assetInfo.name)) {
            return `img/[name]-[hash][extname]`;
          }
          if (/\.(woff2?|eot|ttf|otf)(\?.*)?$/i.test(assetInfo.name)) {
            return `fonts/[name]-[hash][extname]`;
          }
          return `${ext}/[name]-[hash][extname]`;
        }
      }
    },
    // Optimize dependencies
    optimizeDeps: {
      include: ['react', 'react-dom', 'react-router-dom', 'zustand', 'axios'],
      exclude: [] // Add any dependencies to exclude from optimization
    },
    // Set chunk size warning limit
    chunkSizeWarningLimit: 1000
  },
  // Define global constants
  define: {
    __APP_VERSION__: JSON.stringify(process.env.npm_package_version),
    __BUILD_TIME__: JSON.stringify(new Date().toISOString())
  },
  // CSS optimization
  css: {
    devSourcemap: false,
    preprocessorOptions: {
      // Add any CSS preprocessor options here
    }
  },
  // Experimental features
  experimental: {
    renderBuiltUrl(filename, { hostType }) {
      if (hostType === 'js') {
        return { js: `/${filename}` };
      } else {
        return { relative: true };
      }
    }
  }
})
