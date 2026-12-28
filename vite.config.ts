import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  // One page and no router: an unknown address is not found, here as on the server.
  appType: 'mpa',
  plugins: [react(), tailwindcss()],
})
