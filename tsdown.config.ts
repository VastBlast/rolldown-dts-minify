import { defineConfig } from 'tsdown'

export default defineConfig({
    checks: {
        pluginTimings: false,
    },
    clean: true,
    dts: true,
    entry: ['./src/index.ts'],
    format: ['esm', 'cjs'],
    platform: 'neutral',
    sourcemap: true,
})
