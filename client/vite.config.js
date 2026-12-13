import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

function attachProxyErrorHandler(proxy, isWs = false) {
  proxy.on('error', (err, _req, res) => {
    const code = err?.code || '';
    if (isWs || !res || typeof res.writeHead !== 'function') {
      if (res && typeof res.destroy === 'function' && !res.destroyed) {
        res.destroy();
      }
      return;
    }
    if (!res.headersSent) {
      res.writeHead(503, { 'Content-Type': 'application/json' });
      res.end(
        JSON.stringify({
          message:
            code === 'ECONNREFUSED'
              ? 'Backend API server (port 5000) is starting or offline. Ensure `npm --prefix server run dev` is running.'
              : `Backend proxy error (${code || err.message})`,
        })
      );
    }
  });
}

export default defineConfig({
  plugins: [react()],
  server: {
    host: true,
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:5000',
        changeOrigin: true,
        configure: (proxy) => attachProxyErrorHandler(proxy, false),
      },
      '/socket.io': {
        target: 'http://127.0.0.1:5000',
        ws: true,
        changeOrigin: true,
        configure: (proxy) => attachProxyErrorHandler(proxy, true),
      },
    },
  },
});
