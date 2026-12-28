import { spawn, spawnSync } from 'node:child_process';
import { once } from 'node:events';
import {
    access,
    mkdir,
    mkdtemp,
    readFile,
    rm,
    writeFile,
} from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { stripVTControlCharacters } from 'node:util';
import { expect, it } from 'vitest';

const packageRoot = fileURLToPath(new URL('../../../', import.meta.url));
const manifest = JSON.parse(await readFile(path.join(packageRoot, 'package.json'), 'utf8'));
const cliPath = path.join(packageRoot, manifest.bin.vitron);

// Windows can keep the working directory of an exited process locked for a moment.
function removeRoot(root: string) {
    return rm(root, {
        recursive: true, 
        force: true, 
        maxRetries: 10, 
    });
}

it('starts the built command line entry point', () => {
    const result = spawnSync(process.execPath, [cliPath, '--help'], {
        encoding: 'utf8',
        timeout: 10_000,
    });

    expect(result.status, result.stderr).toBe(0);
    expect(result.stdout).toContain('Usage: vitron <command> [options]');
});

it.each([
    [['--port'], 'Not enough arguments following: port'],
    [['--port='], 'Invalid port'],
    [['--port', 'abc'], "Invalid port 'abc'"],
    [['-p', '4001', '-p', '4002'], "Invalid port [ '4001', '4002' ]"],
])('rejects dev %s', async (args, message) => {
    const root = await mkdtemp(path.join(tmpdir(), 'vitron-port-'));

    try {
        const result = spawnSync(process.execPath, [cliPath, 'dev', '--root', root, ...args], { encoding: 'utf8', timeout: 10_000 });

        expect(result.status).toBe(1);
        expect(result.stderr).toContain(message);
    } finally {
        await removeRoot(root);
    }
});

it.each(['init', 'build', 'dev'])('prints a %s failure once, without the usage text', { timeout: 15_000 }, async (command) => {
    const root = await mkdtemp(path.join(tmpdir(), 'vitron-failure-'));

    try {
        await writeFile(path.join(root, 'vitron.config.json'), '{"port":0}');

        const result = spawnSync(process.execPath, [cliPath, command, '--root', root], { encoding: 'utf8', timeout: 10_000 });

        expect(result.status).toBe(1);
        expect(result.stderr.split('Invalid port 0').length - 1).toBe(1);
        expect(`${result.stdout}${result.stderr}`).not.toContain('Options:');
    } finally {
        await removeRoot(root);
    }
});

it('scaffolds into --root without escape codes in redirected output', async () => {
    const root = await mkdtemp(path.join(tmpdir(), 'vitron-colors-'));

    try {
        const result = spawnSync(process.execPath, [cliPath, 'init', '--root', root], {
            cwd: tmpdir(),
            encoding: 'utf8',
            timeout: 10_000,
            env: { ...process.env, CI: 'true' },
        });

        expect(result.status, result.stderr).toBe(0);
        expect(result.stdout).toContain('vitron Created package.json');
        expect(result.stdout).toContain('vitron Next steps: npm install, then npm run dev');

        const scaffold = JSON.parse(await readFile(path.join(root, 'package.json'), 'utf8'));

        expect(scaffold.name).toBe('vitron-app');
        expect(scaffold.devDependencies.vitron).toBe(`^${manifest.version}`);
        // electron-builder rejects .deb targets without these.
        expect(scaffold.homepage).toBeTruthy();
        expect(scaffold.author.email).toBeTruthy();
        expect(await readFile(path.join(root, '.gitignore'), 'utf8')).toContain('.vitron');
        await expect(access(path.join(root, 'gitignore'))).rejects.toThrow();
        await expect(access(path.join(root, 'vitron.config.mjs'))).resolves.toBeUndefined();
        expect(stripVTControlCharacters(result.stdout)).toBe(result.stdout);
    } finally {
        await removeRoot(root);
    }
});

it('does not add a second config file to an existing project', async () => {
    const root = await mkdtemp(path.join(tmpdir(), 'vitron-existing-config-'));

    try {
        await writeFile(path.join(root, 'vitron.config.js'), 'module.exports = { port: 4321 };');

        const result = spawnSync(process.execPath, [cliPath, 'init', '--root', root], { encoding: 'utf8', timeout: 10_000 });

        expect(result.status, result.stderr).toBe(0);
        expect(result.stdout).toContain('Kept the existing vitron.config file');
        await expect(access(path.join(root, 'vitron.config.mjs'))).rejects.toThrow();
    } finally {
        await removeRoot(root);
    }
});

it('prints a development failure once, without the usage text', { timeout: 15_000 }, async () => {
    const root = await mkdtemp(path.join(tmpdir(), 'vitron-missing-main-'));

    try {
        await writeFile(path.join(root, 'package.json'), '{"name":"missing-main"}');

        const result = spawnSync(process.execPath, [cliPath, 'dev', '--root', root], {
            cwd: root,
            encoding: 'utf8',
            timeout: 10_000,
        });
        const output = result.stderr;

        expect(result.status).toBe(1);
        expect(output.split('The main entrypoint file could not be located').length - 1).toBe(1);
        expect(output).not.toContain('Options:');
    } finally {
        await removeRoot(root);
    }
});

it('writes a whole development failure to a slow pipe before exiting', { timeout: 15_000 }, async () => {
    const root = await mkdtemp(path.join(tmpdir(), 'vitron-large-failure-'));

    try {
        await writeFile(path.join(root, 'package.json'), '{"name":"large-failure","type":"module"}');
        await writeFile(path.join(root, 'vitron.config.mjs'), "throw new Error('x'.repeat(200000) + 'END-OF-FAILURE');");

        const child = spawn(process.execPath, [cliPath, 'dev', '--root', root], {
            cwd: root,
            stdio: ['ignore', 'ignore', 'pipe'],
        });
        const chunks: Buffer[] = [];

        child.stderr.on('data', (chunk: Buffer) => {
            chunks.push(chunk);
        });
        // Leaving the pipe full when the CLI reaches its exit is what would lose the remainder.
        child.stderr.pause();
        setTimeout(() => child.stderr.resume(), 2000);

        const [status] = await once(child, 'close');

        expect(status).toBe(1);
        expect(Buffer.concat(chunks).includes('END-OF-FAILURE')).toBe(true);
    } finally {
        await removeRoot(root);
    }
});

// Rolldown reports this failure as an unhandled rejection, so the process crash is what users can rely on.
it.each(['main', 'preload'])('exits nonzero when a %s plugin options hook throws', { timeout: 15_000 }, async (target) => {
    const root = await mkdtemp(path.join(tmpdir(), 'vitron-options-hook-'));

    try {
        await mkdir(path.join(root, 'src/main'), { recursive: true });
        await mkdir(path.join(root, 'src/preload'), { recursive: true });
        await writeFile(path.join(root, 'package.json'), '{"name":"options-hook","type":"module"}');
        await writeFile(path.join(root, 'src/main/index.ts'), 'export const value = 1;');
        await writeFile(path.join(root, 'src/preload/index.ts'), 'export const value = 1;');
        await writeFile(
            path.join(root, 'vitron.config.mjs'),
            `export default { ${target}Config: () => ({ plugins: [{ name: 'throwing', options() { throw new Error('options failed'); } }] }) };`,
        );

        const result = spawnSync(process.execPath, [cliPath, 'dev', '--root', root], {
            cwd: root,
            encoding: 'utf8',
            timeout: 10_000,
        });

        expect(result.error).toBeUndefined();
        expect(result.signal).toBeNull();
        expect(result.status).toBe(1);
        expect(`${result.stdout}${result.stderr}`).toContain('options failed');
    } finally {
        await removeRoot(root);
    }
});

it('exits nonzero after initial main compilation fails without launching Electron', { timeout: 15_000 }, async () => {
    const root = await mkdtemp(path.join(tmpdir(), 'vitron-invalid-main-'));

    try {
        await mkdir(path.join(root, 'src/main'), { recursive: true });
        await writeFile(path.join(root, 'package.json'), '{"name":"invalid-main"}');
        await writeFile(path.join(root, 'src/main/index.ts'), 'export const value = ;');

        const result = spawnSync(process.execPath, [cliPath, 'dev', '--root', root], {
            cwd: root,
            encoding: 'utf8',
            timeout: 10_000,
        });

        expect(result.error).toBeUndefined();
        expect(result.signal).toBeNull();
        expect(result.status).toBe(1);
        expect(result.stderr).toContain('src/main/index.ts');
        expect(stripVTControlCharacters(result.stderr)).toContain('export const value = ;');
    } finally {
        await removeRoot(root);
    }
});

it('exits after Electron quits although a plugin left a timer running', { timeout: 15_000 }, async ({ skip }) => {
    skip(process.platform === 'win32', 'The Electron stand-in is a shell script.');

    const root = await mkdtemp(path.join(tmpdir(), 'vitron-open-handle-'));

    try {
        await mkdir(path.join(root, 'src/main'), { recursive: true });
        await mkdir(path.join(root, 'src/renderer'), { recursive: true });
        await mkdir(path.join(root, 'bin'));
        await writeFile(path.join(root, 'bin/electron'), '#!/bin/sh\nexit 0\n', { mode: 0o755 });
        await writeFile(path.join(root, 'package.json'), '{"name":"open-handle","type":"module"}');
        await writeFile(path.join(root, 'src/main/index.ts'), 'export const value = 1;');
        await writeFile(path.join(root, 'src/renderer/index.html'), '<h1>renderer</h1>');
        await writeFile(
            path.join(root, 'vitron.config.mjs'),
            "export default { rendererConfig: () => ({ plugins: [{ name: 'timer', configureServer() { setInterval(() => {}, 1000); } }] }) };",
        );

        const result = spawnSync(process.execPath, [cliPath, 'dev', '--root', root], {
            cwd: root,
            encoding: 'utf8',
            timeout: 10_000,
            env: { ...process.env, PATH: `${path.join(root, 'bin')}${path.delimiter}${process.env.PATH}` },
        });

        expect(result.error).toBeUndefined();
        expect(result.status, result.stderr).toBe(0);
    } finally {
        await removeRoot(root);
    }
});
