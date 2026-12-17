import { defineConfig } from 'vite'
import { geaPlugin } from '@geajs/vite-plugin'

export default defineConfig({
    plugins: [geaPlugin()],
    server: {
        port: 8080
    }
})
