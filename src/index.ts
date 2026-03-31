import { createMinifier, type MinifyOptions } from 'dts-minify'

const declarationFilePattern = /\.d\.(?:cts|mts|ts)$/u
const declarationMapFilePattern = /\.d\.(?:cts|mts|ts)\.map$/u
const sourceMappingUrlPattern = /\r?\n\/\/# sourceMappingURL=.*$/u
const textDecoder = new TextDecoder()
const textEncoder = new TextEncoder()

type DtsMinifyTypeScript = Parameters<typeof createMinifier>[0]
type DeclarationAssetSource = ArrayBuffer | ArrayBufferView | string

interface BundleOutputBase {
    fileName: string
    type: string
}

interface BundleOutputAsset extends BundleOutputBase {
    source: DeclarationAssetSource
    type: 'asset'
}

interface BundleOutputChunk extends BundleOutputBase {
    code: string
    type: 'chunk'
}

type BundleOutput = BundleOutputAsset | BundleOutputBase | BundleOutputChunk
type OutputBundle = Record<string, BundleOutput>

export interface RolldownDtsMinifyPlugin {
    generateBundle: {
        handler(outputOptions: unknown, bundle: OutputBundle): void
        order?: 'post' | 'pre' | null
    }
    name: string
}

export function rolldownDtsMinifyPlugin(
    typescript: DtsMinifyTypeScript,
    options?: MinifyOptions
): RolldownDtsMinifyPlugin {
    const minifier = createMinifier(typescript)

    return {
        name: 'rolldown-dts-minify',
        generateBundle: {
            order: 'post',
            handler(_, bundle) {
                for (const output of Object.values(bundle)) {
                    if (isDeclarationChunk(output)) {
                        output.code = minifyDeclaration(output.code, minifier, options)
                        continue
                    }

                    if (isDeclarationAsset(output)) {
                        output.source = minifyDeclarationAsset(output.source, minifier, options)
                    }
                }

                for (const fileName of Object.keys(bundle)) {
                    if (declarationMapFilePattern.test(fileName)) {
                        delete bundle[fileName]
                    }
                }
            },
        },
    }
}

function isDeclarationAsset(output: BundleOutput): output is BundleOutputAsset {
    return output.type === 'asset' && declarationFilePattern.test(output.fileName)
}

function isDeclarationChunk(output: BundleOutput): output is BundleOutputChunk {
    return output.type === 'chunk' && declarationFilePattern.test(output.fileName)
}

function minifyDeclaration(
    code: string,
    minifier: ReturnType<typeof createMinifier>,
    options?: MinifyOptions
) {
    return minifier.minify(code, options).replace(sourceMappingUrlPattern, '')
}

function minifyDeclarationAsset(
    source: DeclarationAssetSource,
    minifier: ReturnType<typeof createMinifier>,
    options?: MinifyOptions
) {
    if (typeof source === 'string') {
        return minifyDeclaration(source, minifier, options)
    }

    return textEncoder.encode(minifyDeclaration(textDecoder.decode(source), minifier, options))
}
