import assert from 'node:assert/strict'
import test from 'node:test'
import ts from 'typescript'
import { rolldownDtsMinifyPlugin } from '../src/index.ts'

test('minifies declaration chunks and removes stale declaration maps', () => {
    const plugin = rolldownDtsMinifyPlugin(ts)
    const bundle = {
        'index.d.ts': {
            code: '/** docs */\nexport interface Example {\n  value: string\n}\n//# sourceMappingURL=index.d.ts.map',
            fileName: 'index.d.ts',
            type: 'chunk' as const,
        },
        'index.d.ts.map': {
            fileName: 'index.d.ts.map',
            source: '{"version":3}',
            type: 'asset' as const,
        },
        'index.js': {
            code: 'export {}',
            fileName: 'index.js',
            type: 'chunk' as const,
        },
    }

    plugin.generateBundle.handler({}, bundle)

    assert.equal(bundle['index.d.ts'].code.includes('/**'), false)
    assert.equal(bundle['index.d.ts'].code.includes('sourceMappingURL'), false)
    assert.equal(bundle['index.js'].code, 'export {}')
    assert.equal('index.d.ts.map' in bundle, false)
})

test('preserves triple-slash directives', () => {
    const plugin = rolldownDtsMinifyPlugin(ts)
    const bundle = {
        'index.d.ts': {
            code: '/// <reference types="node" />\n/** docs */\nexport interface Example {}',
            fileName: 'index.d.ts',
            type: 'chunk' as const,
        },
    }

    plugin.generateBundle.handler({}, bundle)

    assert.equal(bundle['index.d.ts'].code.startsWith('/// <reference types="node" />'), true)
})

test('passes dts-minify options through for simple declaration output', () => {
    const plugin = rolldownDtsMinifyPlugin(ts, { keepJsDocs: true })
    const bundle = {
        'index.d.ts': {
            fileName: 'index.d.ts',
            source: '/** docs */\nexport interface Example {}',
            type: 'asset' as const,
        },
    }

    plugin.generateBundle.handler({}, bundle)

    assert.equal(typeof bundle['index.d.ts'].source, 'string')
    assert.equal(String(bundle['index.d.ts'].source).includes('/** docs */'), true)
})

test('supports binary declaration assets', () => {
    const plugin = rolldownDtsMinifyPlugin(ts)
    const bundle = {
        'index.d.ts': {
            fileName: 'index.d.ts',
            source: new TextEncoder().encode('/** docs */\nexport interface Example {}'),
            type: 'asset' as const,
        },
    }

    plugin.generateBundle.handler({}, bundle)

    assert.equal(bundle['index.d.ts'].source instanceof Uint8Array, true)
    assert.equal(new TextDecoder().decode(bundle['index.d.ts'].source).includes('/**'), false)
})
