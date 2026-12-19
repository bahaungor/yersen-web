import react, { reactCompilerPreset } from '@vitejs/plugin-react';
import babel from '@rolldown/plugin-babel';
import { defineConfig, loadEnv } from 'vite';
import { fileURLToPath, URL } from 'node:url';
import { tanstackRouter } from '@tanstack/router-plugin/vite';

const { API_TARGET } = loadEnv('development', process.cwd(), '');

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    tanstackRouter({
      // Defines  UI framework target
      target: 'react',

      // Puts each page in its own file, downloaded on first visit.
      autoCodeSplitting: true,

      // Error and 404 screens stay in main file so they work offline.
      codeSplittingOptions: { defaultBehavior: [['component']] },
    }),
    react(),
    // React Compiler: memoizes every component at build time
    babel({ presets: [reactCompilerPreset()] }), 
  ],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  build: {
    rollupOptions: {
      output: {
        // hash-only file names: the network tab no longer lists library names (useRouter-…, useMutation-…).
        // GlitchTip still shows real file names: it reads them from the uploaded source maps
        entryFileNames: 'assets/[hash].js',
        chunkFileNames: 'assets/[hash].js',
        assetFileNames: 'assets/[hash][extname]',
      },
    },
    // Source maps translate minified code
    // back to your code: error reports
    // then show real files and lines.
    // 'hidden' = made, but never sent to
    // browsers (they contain your code).
    // release-build.sh uploads them to
    // GlitchTip, then deletes them.
    sourcemap: 'hidden',
  },
  server: {
    // During Dev; Forward Requests Starting With '/xxx'. In Prod; Nginx, Gateway or CDN Handles
    proxy: {
      // Sending Requests Inside Cluster Through Minikube Tunnel While React Running Outside
      // If React Also Running Inside Cluster, Set API_TARGET To Appropriate K8s Service DNS Name
      '/api': {
        target: API_TARGET || 'https://127.0.0.1', // Fallback = Minikube Tunnel
        changeOrigin: false, // Keep the host header below (Already Default)
        secure: false,       // Trust the cluster's self-signed certificate.
        ws: true,            // If proxy WebSocket connections exist
        headers: {
          host: 'yersen.greenide.com',           // Gateway Routing + TLS Name
          origin: 'https://yersen.greenide.com', // Pass the CSRF check
        },
      },
    },
    host: true,                  // Expose Container Traffic Outside
    allowedHosts: ['yersen.greenide.com'], // Allow requests via Gateway (skaffold dev)
    watch: { usePolling: true }, // Detect file changes across Docker volume
  },
})
