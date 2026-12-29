import {
    mkdir,
    mkdtemp,
    readFile,
    rm,
    writeFile,
} from 'node:fs/promises';
import { once } from 'node:events';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { inspect } from 'node:util';
import { createRequire } from 'node:module';
import { createServer as createViteServer, resolveConfig } from 'vite';
import { expect, it, vi } from 'vitest';
import { buildConfig, loadOptions } from '../../../src/config';
import { buildMainConfig } from '../../../src/apps/main/config';
import { buildPreloadConfig } from '../../../src/apps/preload/config';
import { buildRendererConfig } from '../../../src/apps/renderer/config';
import { EnvironmentName } from '../../../src/constants';

it.each(['json', 'cjs', 'mjs', 'js', 'ts', 'cts', 'mts'])('discovers and loads a %s configuration from the requested directory', async (extension) => {
    const root = await mkdtemp(path.join(tmpdir(), 'vitron-config-'));

    try {
        const body = extension === 'json' ?
            '{"port":9123,"mainDirectory":"custom/main"}' :
            `${extension === 'cjs' || extension === 'cts' ? 'module.exports =' : 'export default'} { port: 9123, mainDirectory: 'custom/main', mainConfig: () => ({ marker: 'loaded' }) };`;

        await writeFile(path.join(root, 'package.json'), '{"type":"module"}');
        await writeFile(path.join(root, `vitron.config.${extension}`), body);

        const options = await loadOptions(root);

        expect(options.port).toBe(9123);
        expect(options.mainDirectory).toBe('custom/main');

        if (extension !== 'json') {
            expect(options.mainConfig!({})).toEqual({ marker: 'loaded' });
        }
    } finally {
        await rm(root, { recursive: true, force: true });
    }
});

it('keeps project dependencies external in the main and preload builds only', async () => {
    const root = await mkdtemp(path.join(tmpdir(), 'vitron-config-apps-'));

    try {
        await writeFile(path.join(root, 'package.json'), JSON.stringify({ dependencies: { example: '^1' }, peerDependencies: { peer: '^2' } }));

        for (const name of ['main', 'preload']) {
            await mkdir(path.join(root, 'src', name), { recursive: true });
            await writeFile(path.join(root, 'src', name, 'index.ts'), 'export {};');
        }

        const config = buildConfig({ rootPath: root });

        for (const appConfig of [await buildMainConfig(config), await buildPreloadConfig(config)]) {
            expect(appConfig!.build!.rolldownOptions!.external).toEqual(expect.arrayContaining(['example', 'peer']));
        }

        // A browser page cannot resolve a bare import, so the renderer has to bundle them.
        const { external } = (await buildRendererConfig(config, EnvironmentName.PRODUCTION)).build!.rolldownOptions!;

        expect(external).toContain('electron');
        expect(external).not.toContain('example');
        expect(external).not.toContain('peer');
    } finally {
        await rm(root, { recursive: true, force: true });
    }
});

it('resolves an explicitly selected installed framework package', async () => {
    const manifest = JSON.parse(await readFile(createRequire(import.meta.url).resolve('nuxt/package.json'), 'utf8'));
    const config = buildConfig({ framework: 'nuxt' });

    expect(config.framework).toEqual({ name: 'nuxt', version: manifest.version });
});

it.each([true, false])('resolves the project framework with its manifest export set to %s', async (exportManifest) => {
    const root = await mkdtemp(path.join(tmpdir(), 'vitron-project-framework-'));
    const installed = path.join(root, 'node_modules', 'nuxt');

    try {
        await mkdir(installed, { recursive: true });
        await writeFile(path.join(installed, 'index.mjs'), 'export {};');
        await writeFile(path.join(installed, 'package.json'), JSON.stringify({
            name: 'nuxt',
            version: '3.12.34',
            exports: {
                '.': { import: './index.mjs' },
                ...(exportManifest ? { './package.json': './package.json' } : {}),
            },
        }));

        // Put framework first so resolution cannot depend on option insertion order.
        const config = buildConfig({ framework: 'nuxt', rootPath: root });

        expect(config.framework).toEqual({ name: 'nuxt', version: '3.12.34' });
    } finally {
        await rm(root, { recursive: true, force: true });
    }
});

it('merges every discovered configuration file', async () => {
    const root = await mkdtemp(path.join(tmpdir(), 'vitron-config-merge-'));

    try {
        await writeFile(path.join(root, 'vitron.config.json'), '{"port":9123}');
        await writeFile(path.join(root, 'vitron.config.cjs'), "module.exports = { mainDirectory: 'custom/main' };");

        expect(await loadOptions(root)).toEqual({ port: 9123, mainDirectory: 'custom/main' });
    } finally {
        await rm(root, { recursive: true, force: true });
    }
});

it.each([
    ['cjs', 'json'],
    ['json', 'cjs'],
])('prefers the alphabetically first configuration file when created in the order %s, %s', async (...extensions) => {
    const root = await mkdtemp(path.join(tmpdir(), 'vitron-config-order-'));
    const bodies: Record<string, string> = {
        cjs: 'module.exports = { port: 9001 };',
        json: '{"port":9002}',
    };

    try {
        for (const extension of extensions) {
            await writeFile(path.join(root, `vitron.config.${extension}`), bodies[extension]!);
        }

        expect(await loadOptions(root)).toEqual({ port: 9001 });
    } finally {
        await rm(root, { recursive: true, force: true });
    }
});

it.each(['ts', 'mts', 'cts'])('loads a %s configuration with syntax Node.js cannot strip', async (extension) => {
    const root = await mkdtemp(path.join(tmpdir(), 'vitron-config-syntax-'));

    try {
        await writeFile(path.join(root, 'package.json'), '{"type":"module"}');
        await writeFile(path.join(root, `vitron.config.${extension}`), `
enum Port { Renderer = 9123 }
class Settings { constructor(public port: number) {} }
${extension === 'cts' ? 'module.exports =' : 'export default'} { port: new Settings(Port.Renderer).port };
`);

        expect((await loadOptions(root)).port).toBe(9123);
    } finally {
        await rm(root, { recursive: true, force: true });
    }
});

it.each(['ts', 'mts', 'cts'])('runs a %s configuration that throws a SyntaxError only once', async (extension) => {
    const root = await mkdtemp(path.join(tmpdir(), 'vitron-config-throw-'));
    const runs = path.join(root, 'runs.txt');

    try {
        await writeFile(path.join(root, 'package.json'), '{"type":"module"}');
        await writeFile(path.join(root, `vitron.config.${extension}`), `
process.getBuiltinModule('node:fs').appendFileSync(${JSON.stringify(runs)}, 'x');
throw new SyntaxError('broken configuration');
`);

        await expect(loadOptions(root)).rejects.toThrow('broken configuration');
        expect(await readFile(runs, 'utf8')).toBe('x');
    } finally {
        await rm(root, { recursive: true, force: true });
    }
});

it.each([
    ['named-only ESM', 'mjs', 'export const port = 9123;'],
    ['named-only TypeScript', 'ts', 'export const port: number = 9123;'],
    ['transpiled CommonJS', 'cjs', 'exports.__esModule = true; exports.default = { port: 9123 };'],
    ['transpiled CommonJS without a default', 'cjs', 'exports.__esModule = true; exports.port = 9123;'],
])('loads a %s configuration', async (_label, extension, body) => {
    const root = await mkdtemp(path.join(tmpdir(), 'vitron-config-shape-'));

    try {
        await writeFile(path.join(root, `vitron.config.${extension}`), body);

        expect((await loadOptions(root)).port).toBe(9123);
    } finally {
        await rm(root, { recursive: true, force: true });
    }
});

const unsafe = '{"port":9123,"__proto__":{"polluted":true},"constructor":{"polluted":true},"prototype":{"polluted":true}}';

function expectSafe(value: object) {
    expect(Object.getPrototypeOf(value)).toBe(Object.prototype);
    expect(Object.keys(value)).not.toEqual(expect.arrayContaining(['constructor']));
    expect(Object.keys(value)).not.toEqual(expect.arrayContaining(['prototype']));
    expect((value as any).polluted).toBeUndefined();
    expect(({} as any).polluted).toBeUndefined();
}

it('drops unsafe keys from loaded configuration files', async () => {
    const root = await mkdtemp(path.join(tmpdir(), 'vitron-config-unsafe-'));

    try {
        await writeFile(path.join(root, 'vitron.config.json'), unsafe);

        const options = await loadOptions(root);

        expectSafe(options);
        expect(options.port).toBe(9123);
    } finally {
        await rm(root, { recursive: true, force: true });
    }
});

it('drops unsafe keys when building the configuration', () => {
    const options = buildConfig(JSON.parse(unsafe));

    expectSafe(options);
    expect(options.port).toBe(9123);
});

it.each([1, 9000, 65535])('accepts port %s', (port) => {
    expect(buildConfig({ port }).port).toBe(port);
});

it.each([0, -1, 9000.5, 65536, NaN, '9000'])('rejects port %s instead of falling back to the default', (port) => {
    expect(() => buildConfig({ port: port as number })).toThrow(`Invalid port ${inspect(port)}.`);
});

it('reports every invalid option at once', () => {
    const input = {
        port: '9000',
        mainDirectory: 5,
        mainConfig: {},
        framework: 'react@19.0.0',
    };
    let message = '';

    try {
        buildConfig(input as any);
    } catch (error) {
        ({ message } = error as Error);
    }

    expect(message.split('\n')).toEqual([
        'The configuration is invalid.',
        "- port: Invalid port '9000'. Use an integer between 1 and 65535.",
        "- framework: Expected nuxt or next with a version, received 'react@19.0.0'.",
        '- mainDirectory: Expected a string, received 5.',
        '- mainConfig: Expected a function, received {}.',
    ]);
});

it('treats undefined options as unset', () => {
    expect(buildConfig({ port: undefined, mainDirectory: undefined })).toMatchObject({ port: 9000, mainDirectory: 'src/main' });
});

it('resolves a relative root path', () => {
    expect(buildConfig({ rootPath: 'app' }).rootPath).toBe(path.resolve('app'));
});

it('defaults to production whatever NODE_ENV or the configuration says', () => {
    vi.stubEnv('NODE_ENV', 'test');

    try {
        expect(buildConfig({ env: 'staging' } as any).env).toBe('production');
    } finally {
        vi.unstubAllEnvs();
    }
});

it.each(['export default undefined;', 'export default null;'])('keeps other files when one contains %s', async (body) => {
    const root = await mkdtemp(path.join(tmpdir(), 'vitron-config-empty-'));

    try {
        await writeFile(path.join(root, 'vitron.config.ts'), body);
        await writeFile(path.join(root, 'vitron.config.mjs'), body);
        await writeFile(path.join(root, 'vitron.config.json'), '{"port":9123}');

        expect(await loadOptions(root)).toEqual({ port: 9123 });
    } finally {
        await rm(root, { recursive: true, force: true });
    }
});

it.each([
    ['by default', {}, '{}', true],
    ['unless rendererConfig disables it', { rendererConfig: () => ({ server: { forwardConsole: false } }) }, '{}', false],
    ['unless the Vite config disables it', {}, '{ server: { forwardConsole: false } }', false],
])('forwards renderer console output in development %s', async (_label, options, viteConfig, enabled) => {
    const root = await mkdtemp(path.join(tmpdir(), 'vitron-config-console-'));

    try {
        await mkdir(path.join(root, 'src/renderer'), { recursive: true });
        await writeFile(path.join(root, 'package.json'), '{}');
        await writeFile(path.join(root, 'src/renderer/vite.config.mjs'), `export default ${viteConfig};`);

        const config = await buildRendererConfig(buildConfig({ rootPath: root, ...options }), EnvironmentName.DEVELOPMENT);

        expect((await resolveConfig(config, 'serve')).server.forwardConsole.enabled).toBe(enabled);
    } finally {
        await rm(root, { recursive: true, force: true });
    }
});

it('fails on an occupied development port instead of moving to another one', async () => {
    const root = await mkdtemp(path.join(tmpdir(), 'vitron-config-port-'));
    const occupant = createServer().listen(0, 'localhost');

    try {
        await once(occupant, 'listening');
        await writeFile(path.join(root, 'package.json'), '{}');

        const { port } = occupant.address() as AddressInfo;
        const server = await createViteServer(await buildRendererConfig(buildConfig({ rootPath: root }), EnvironmentName.DEVELOPMENT));

        try {
            await expect(server.listen(port)).rejects.toThrow(`Port ${port} is already in use`);
        } finally {
            await server.close();
        }
    } finally {
        occupant.close();
        await rm(root, { recursive: true, force: true });
    }
});
