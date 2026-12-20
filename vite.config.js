import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api/chargers': 'http://localhost:3000',
      // run the user service with PORT=3001 (3000 is taken by the charger service)
      '/api/users': 'http://localhost:3001',
      '/api/live': 'http://localhost:3002',
    },
  },
})
