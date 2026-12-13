import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Porta fixa: a API só libera CORS para esta origem (http://localhost:5173) em desenvolvimento.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    strictPort: true,
    // No Docker para Windows os eventos de arquivo não chegam ao contêiner; sem polling o Vite
    // serviria CSS/JS antigos depois de uma edição.
    watch: { usePolling: true, interval: 300 },
  },
});
