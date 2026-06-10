import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', '')
  const proxyTarget = env.VITE_API_PROXY_TARGET || 'http://192.168.1.7:8080'

  return {
    plugins: [react()],
    server: {
      port: 5173,
      allowedHosts: [
        '.trycloudflare.com',
        '.ngrok-free.dev',
        '.ngrok-free.app',
      ],
      proxy: {
        '/api': {
          target: proxyTarget,
          changeOrigin: true,
          secure: true,
        },
      },
    },
  }
})
