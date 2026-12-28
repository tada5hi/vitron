import { ChildProcess, spawn } from 'node:child_process';
import { once } from 'node:events';
import fs from 'node:fs/promises';
import { createServer } from 'node:http';
import { connect, createServer as createNetServer } from 'node:net';
import type { AddressInfo } from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { getRandomPort } from 'get-port-please';
import type { Plugin } from 'vite';
import {
    afterEach,
    expect,
    it,
    vi,
} from 'vitest';
import { createRenderer } from '../../../src/apps/renderer/dev';
import * as rendererConfig from '../../../src/apps/renderer/config';
import * as processes from '../../../src/apps/renderer/ps';
import { buildConfig } from '../../../src/config/utils/build';

const HOST = '127.0.0.1';
const isWindows = process.platform === 'win32';

let projects: string[] = [];
const externalRenderers: ChildProcess[] = [];
const workerGroups: number[] = [];

function killGroup(pid: number | undefined) {
    if (!pid || process.platform === 'win32') {
        return;
    }

    try {
        process.kill(-pid, 'SIGKILL');
    } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== 'ESRCH') {
            throw error;
        }
    }
}

afterEach(async () => {
    vi.restoreAllMocks();

    for (const child of externalRenderers.splice(0)) {
        killGroup(child.pid);
        child.kill('SIGKILL');
    }

    for (const pid of workerGroups.splice(0)) {
        killGroup(pid);
    }

    await Promise.all(projects.map((project) => fs.rm(project, {
        recursive: true,
        force: true,
        maxRetries: 10,
    })));
    projects = [];
});

async function createViteRenderer(plugins: Plugin[] = []) {
    const root = await fs.mkdtemp(path.join(os.tmpdir(), 'vitron-renderer-'));

    projects.push(root);

    vi.spyOn(processes, 'spawnRendererProcess').mockReturnValue(undefined);
    vi.spyOn(rendererConfig, 'buildRendererConfig').mockResolvedValue({
        root,
        configFile: false,
        logLevel: 'silent',
        optimizeDeps: { noDiscovery: true },
        server: { host: HOST, strictPort: true },
        plugins,
    });

    const port = await getRandomPort(HOST);

    return { renderer: createRenderer(buildConfig({ rootPath: root, port })), port };
}

function spawnExternalRenderer(port: number, body: string, onTerminate = 'process.exit(0)') {
    const child = spawn(process.execPath, ['-e', `
        process.on('SIGTERM', () => { ${onTerminate} });
        require('node:http')
            .createServer((_request, response) => response.end(${JSON.stringify(body)}))
            .listen(${port}, ${JSON.stringify(HOST)});
    `], { stdio: 'ignore', detached: process.platform !== 'win32' });

    externalRenderers.push(child);

    return child;
}

function spawnLauncher(port: number, options: { exit?: boolean, ignoreSigterm?: boolean } = {}) {
    const worker = `
        ${options.ignoreSigterm ? "process.on('SIGTERM', () => {});" : ''}
        require('node:http').createServer((_request, response) => response.end('worker')).listen(${port}, ${JSON.stringify(HOST)});
    `;
    const child = spawn(process.execPath, ['-e', `
        require('node:child_process').spawn(process.execPath, ['-e', ${JSON.stringify(worker)}], { stdio: 'ignore' });
        ${options.exit ? 'setTimeout(() => process.exit(0), 200);' : 'setInterval(() => {}, 1000);'}
    `], { stdio: 'ignore', detached: process.platform !== 'win32' });

    externalRenderers.push(child);
    workerGroups.push(child.pid!);

    return child;
}

// Probing with bindPort could hold the port just as the worker binds it, which would crash the worker.
async function waitForPort(port: number) {
    await vi.waitFor(async () => {
        const socket = connect({ host: HOST, port });

        try {
            await once(socket, 'connect');
        } finally {
            socket.destroy();
        }
    }, { timeout: 10_000 });
}

async function bindPort(port: number) {
    const server = createNetServer();

    await new Promise<void>((resolve, reject) => {
        server.once('error', reject);
        server.listen(port, HOST, resolve);
    });

    await new Promise((resolve) => {
        server.close(resolve);
    });
}

it.each(['127.0.0.1', '::1'])('waits for an external renderer on %s to return a successful response', async (host) => {
    const port = await getRandomPort(host);
    const renderer = createRenderer(buildConfig({ rootPath: process.cwd(), port }));
    let ready = false;
    let requests = 0;
    const server = createServer((_request, response) => {
        requests++;
        response.statusCode = ready ? 200 : 503;
        response.end(ready ? 'renderer ready' : 'renderer starting');
    });

    vi.spyOn(processes, 'spawnRendererProcess').mockReturnValue(new ChildProcess());

    let started = false;
    const startup = renderer.start().then(() => {
        started = true;
    });

    try {
        await new Promise(setImmediate);
        expect(started).toBe(false);

        server.listen(port, host);
        await once(server, 'listening');
        await vi.waitFor(() => expect(requests).toBeGreaterThan(1));
        expect(started).toBe(false);

        ready = true;
        await startup;

        expect(started).toBe(true);
        expect(await (await fetch(`http://localhost:${port}`)).text()).toBe('renderer ready');
    } finally {
        await renderer.stop();

        if (server.listening) {
            await new Promise<void>((resolve, reject) => {
                server.close((error) => (error ? reject(error) : resolve()));
            });
        }
    }
});

it.each([200, 302, 401, 404, 500])('accepts an external renderer that answers %s', async (status) => {
    const renderer = createRenderer(buildConfig({ rootPath: process.cwd(), port: 9000 }));

    vi.spyOn(processes, 'spawnRendererProcess').mockReturnValue(new ChildProcess());

    const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation(async () => new Response('', { status }));

    try {
        await renderer.start(AbortSignal.timeout(1000));

        expect(renderer.up()).toBe(true);
        expect(fetchMock).toHaveBeenCalledOnce();
    } finally {
        await renderer.stop();
    }
});

it('does not follow a redirect of an external renderer', async () => {
    const port = await getRandomPort(HOST);
    const unreachable = await getRandomPort(HOST);
    const renderer = createRenderer(buildConfig({ rootPath: process.cwd(), port }));
    const server = createServer((_request, response) => {
        response.writeHead(302, { location: `http://${HOST}:${unreachable}/login` }).end();
    });

    vi.spyOn(processes, 'spawnRendererProcess').mockImplementation(() => {
        server.listen(port, HOST);

        return new ChildProcess();
    });

    try {
        await renderer.start(AbortSignal.timeout(2000));

        expect(renderer.up()).toBe(true);
    } finally {
        await renderer.stop();
        server.closeAllConnections();
        await new Promise((resolve) => {
            server.close(resolve);
        });
    }
});

it('names the last status when an external renderer never becomes ready', async () => {
    const renderer = createRenderer(buildConfig({ rootPath: process.cwd(), port: 9000 }));

    vi.spyOn(processes, 'spawnRendererProcess').mockReturnValue(new ChildProcess());
    vi.spyOn(globalThis, 'fetch').mockImplementation(async () => new Response('', { status: 503 }));

    const timeout = AbortSignal.timeout(250);

    vi.spyOn(AbortSignal, 'timeout').mockReturnValue(timeout);

    await expect(renderer.start()).rejects.toThrow('It last answered with status 503.');
});

it('ends an external renderer when the CLI exits without cleanup', async () => {
    const port = await getRandomPort(HOST);
    const renderer = createRenderer(buildConfig({ rootPath: process.cwd(), port }));
    const before = process.listeners('exit');

    // The server is a grandchild that ignores SIGTERM, as behind a shell or a Windows `.cmd` shim.
    vi.spyOn(processes, 'spawnRendererProcess').mockReturnValue(spawnLauncher(port, { ignoreSigterm: true }));

    try {
        await renderer.start();

        const added = process.listeners('exit').filter((listener) => !before.includes(listener));

        expect(added).toHaveLength(1);

        // An exit handler may only do synchronous work.
        added[0].call(process, 1);
        await vi.waitFor(() => bindPort(port));
    } finally {
        await renderer.stop();
    }

    expect(process.listeners('exit')).toEqual(before);
});

it('drops the exit handler once a running external renderer has ended', async () => {
    const port = await getRandomPort(HOST);
    const before = process.listenerCount('exit');
    const renderer = createRenderer(buildConfig({ rootPath: process.cwd(), port }));
    const child = spawnExternalRenderer(port, 'short-lived');

    vi.spyOn(processes, 'spawnRendererProcess').mockReturnValue(child);

    try {
        await renderer.start();
        expect(process.listenerCount('exit')).toBe(before + 1);

        child.kill('SIGKILL');
        await once(child, 'close');

        // The system may give the process id to another program from here on.
        expect(process.listenerCount('exit')).toBe(before);
    } finally {
        await renderer.stop();
    }
});

it('drops the exit handler when an external renderer fails to start', async () => {
    const before = process.listenerCount('exit');
    const renderer = createRenderer(buildConfig({ rootPath: process.cwd(), port: await getRandomPort(HOST) }));

    vi.spyOn(processes, 'spawnRendererProcess').mockImplementation(() => spawn(process.execPath, ['-e', 'process.exit(3)'], { stdio: 'ignore' }));

    await expect(renderer.start()).rejects.toThrow('exit code 3');
    expect(process.listenerCount('exit')).toBe(before);
});

it('cleans up an external renderer when readiness fails so startup can retry', async () => {
    const failure = new Error('Renderer startup timed out');
    const renderer = createRenderer(buildConfig({ rootPath: process.cwd(), port: 9000 }));
    const child = new ChildProcess();
    const kill = vi.spyOn(child, 'kill');
    const controller = new AbortController();

    controller.abort(failure);

    vi.spyOn(processes, 'spawnRendererProcess').mockReturnValueOnce(child).mockImplementation(() => new ChildProcess());
    vi.spyOn(AbortSignal, 'timeout').mockReturnValueOnce(controller.signal).mockReturnValue(new AbortController().signal);

    try {
        await expect(renderer.start()).rejects.toThrow('Timed out waiting for the renderer');
        expect(renderer.up()).toBe(false);
        expect(kill).toHaveBeenCalledOnce();

        vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(new Response('renderer ready'));
        await renderer.start();
        expect(renderer.up()).toBe(true);
    } finally {
        await renderer.stop();
    }
});

it('abort during external readiness rejects, kills the child and permits a retry', async () => {
    const renderer = createRenderer(buildConfig({ rootPath: process.cwd(), port: 9000 }));
    const child = new ChildProcess();
    const kill = vi.spyOn(child, 'kill');
    const controller = new AbortController();
    const reason = new Error('cancelled');

    vi.spyOn(processes, 'spawnRendererProcess').mockReturnValueOnce(child).mockImplementation(() => new ChildProcess());

    const fetchMock = vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('connection refused'));

    try {
        const startup = renderer.start(controller.signal);

        await vi.waitFor(() => expect(fetchMock).toHaveBeenCalled());
        controller.abort(reason);

        await expect(startup).rejects.toBe(reason);
        expect(kill).toHaveBeenCalledOnce();
        expect(renderer.up()).toBe(false);

        fetchMock.mockResolvedValueOnce(new Response('renderer ready'));
        await renderer.start();
        expect(renderer.up()).toBe(true);
    } finally {
        await renderer.stop();
    }
});

it('rejects on an external child launch error and permits a retry', async () => {
    const renderer = createRenderer(buildConfig({ rootPath: process.cwd(), port: 9000 }));
    const child = new ChildProcess();
    const kill = vi.spyOn(child, 'kill');
    const launchError = new Error('spawn nuxi ENOENT');

    vi.spyOn(processes, 'spawnRendererProcess').mockReturnValueOnce(child).mockImplementation(() => new ChildProcess());

    const fetchMock = vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('connection refused'));

    try {
        const startup = renderer.start();

        await vi.waitFor(() => expect(fetchMock).toHaveBeenCalled());
        child.emit('error', launchError);

        await expect(startup).rejects.toBe(launchError);
        expect(kill).toHaveBeenCalledOnce();
        expect(renderer.up()).toBe(false);

        fetchMock.mockResolvedValueOnce(new Response('renderer ready'));
        await renderer.start();
        expect(renderer.up()).toBe(true);
    } finally {
        await renderer.stop();
    }
});

it('reports an external renderer that exits before readiness', async () => {
    const port = await getRandomPort(HOST);
    const renderer = createRenderer(buildConfig({ rootPath: process.cwd(), port }));

    vi.spyOn(processes, 'spawnRendererProcess').mockImplementation(() => spawn(process.execPath, ['-e', 'process.exit(3)'], { stdio: 'ignore' }));

    await expect(renderer.start()).rejects.toThrow('exit code 3');
    expect(renderer.up()).toBe(false);
});

it('starts a replacement external renderer only after the old one has closed', async () => {
    const port = await getRandomPort(HOST);
    const renderer = createRenderer(buildConfig({ rootPath: process.cwd(), port }));
    const previous = spawnExternalRenderer(port, 'previous', 'setTimeout(() => process.exit(0), 300)');
    let closed = false;
    let closedAtReplacement: boolean | undefined;

    previous.once('close', () => {
        closed = true;
    });

    vi.spyOn(processes, 'spawnRendererProcess').mockReturnValueOnce(previous).mockImplementationOnce(() => {
        closedAtReplacement = closed;

        return spawnExternalRenderer(port, 'replacement');
    });

    try {
        await renderer.start();
        await renderer.restart();

        expect(closedAtReplacement).toBe(true);
        expect(renderer.up()).toBe(true);
        expect(await (await fetch(`http://localhost:${port}`)).text()).toBe('replacement');
    } finally {
        await renderer.stop();
    }
});

it('kills an external renderer that ignores SIGTERM and stops once', async () => {
    const port = await getRandomPort(HOST);
    const renderer = createRenderer(buildConfig({ rootPath: process.cwd(), port }));
    const child = spawnExternalRenderer(port, 'stubborn', 'undefined');
    const kill = vi.spyOn(process, 'kill');

    vi.spyOn(processes, 'spawnRendererProcess').mockReturnValue(child);

    await renderer.start();
    await Promise.all([renderer.stop(), renderer.stop()]);

    // Windows has no signals: taskkill ends the process with an exit code.
    if (isWindows) {
        expect(child.exitCode).toBe(1);
    } else {
        expect(child.signalCode).toBe('SIGKILL');
        expect(kill.mock.calls.filter(([, signal]) => signal === 'SIGTERM')).toHaveLength(1);
    }

    expect(renderer.up()).toBe(false);
    await expect(bindPort(port)).resolves.toBeUndefined();

    const calls = kill.mock.calls.length;

    await renderer.stop();
    expect(kill.mock.calls).toHaveLength(calls);
}, 15_000);

it('kills an external renderer that ignores SIGTERM when startup is cancelled', async () => {
    const renderer = createRenderer(buildConfig({ rootPath: process.cwd(), port: await getRandomPort(HOST) }));
    const child = spawn(process.execPath, [
        '-e',
        'process.on("SIGTERM", () => {}); setInterval(() => {}, 1000); console.log("ready");',
    ], { stdio: ['ignore', 'pipe', 'ignore'], detached: process.platform !== 'win32' });

    externalRenderers.push(child);
    await once(child.stdout!, 'data');

    vi.spyOn(processes, 'spawnRendererProcess').mockReturnValue(child);

    const controller = new AbortController();
    const startup = renderer.start(controller.signal);

    controller.abort();

    await expect(startup).rejects.toBe(controller.signal.reason);

    if (isWindows) {
        expect(child.exitCode).toBe(1);
    } else {
        expect(child.signalCode).toBe('SIGKILL');
    }

    expect(renderer.up()).toBe(false);
}, 15_000);

it('stop frees a port held by a worker of the launcher', async () => {
    const port = await getRandomPort(HOST);
    const renderer = createRenderer(buildConfig({ rootPath: process.cwd(), port }));

    vi.spyOn(processes, 'spawnRendererProcess').mockReturnValue(spawnLauncher(port));

    await renderer.start();
    await renderer.stop();

    await expect(bindPort(port)).resolves.toBeUndefined();
});

it('stop frees the port when the launcher already exited', async ({ skip }) => {
    skip(isWindows, 'On Windows, a worker outlives a launcher that exits first.');

    const port = await getRandomPort(HOST);
    const renderer = createRenderer(buildConfig({ rootPath: process.cwd(), port }));
    const launcher = spawnLauncher(port, { exit: true });

    vi.spyOn(processes, 'spawnRendererProcess').mockReturnValue(launcher);

    await renderer.start();
    await once(launcher, 'close');
    await waitForPort(port);

    await renderer.stop();
    await expect(bindPort(port)).resolves.toBeUndefined();
});

it('kills a worker that ignores SIGTERM after the launcher exits', async ({ skip }) => {
    skip(isWindows, 'On Windows, a worker outlives a launcher that exits first.');

    const port = await getRandomPort(HOST);
    const renderer = createRenderer(buildConfig({ rootPath: process.cwd(), port }));
    const launcher = spawnLauncher(port, { exit: true, ignoreSigterm: true });

    vi.spyOn(processes, 'spawnRendererProcess').mockReturnValue(launcher);

    await renderer.start();
    await once(launcher, 'close');
    await waitForPort(port);

    const startedAt = Date.now();

    await renderer.stop();
    expect(Date.now() - startedAt).toBeLessThan(7000);
    await expect(bindPort(port)).resolves.toBeUndefined();
}, 15_000);

async function startFakeGroup() {
    const renderer = createRenderer(buildConfig({ rootPath: process.cwd(), port: 9000 }));

    vi.spyOn(processes, 'spawnRendererProcess').mockReturnValue(Object.assign(new ChildProcess(), { pid: 999_999 }));
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('renderer ready'));
    await renderer.start();

    return renderer;
}

it('stop resolves when a process group stays visible after SIGKILL', async ({ skip }) => {
    skip(isWindows, 'Windows has no process groups to signal.');

    const renderer = await startFakeGroup();
    const kill = vi.spyOn(process, 'kill').mockReturnValue(true);
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);

    await renderer.stop();

    expect(kill).toHaveBeenCalledWith(-999_999, 'SIGKILL');
    expect(warn).toHaveBeenCalledOnce();
    expect(renderer.up()).toBe(false);
}, 15_000);

it('stop warns when a process group cannot be signalled', async ({ skip }) => {
    skip(isWindows, 'Windows has no process groups to signal.');

    const renderer = await startFakeGroup();
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);

    vi.spyOn(process, 'kill').mockImplementation(() => {
        throw Object.assign(new Error('denied'), { code: 'EPERM' });
    });

    await renderer.stop();

    expect(warn).toHaveBeenCalledOnce();
    expect(renderer.up()).toBe(false);
}, 15_000);

it('cancelled startup terminates the launcher\'s worker', async () => {
    const port = await getRandomPort(HOST);
    const renderer = createRenderer(buildConfig({ rootPath: process.cwd(), port }));
    const controller = new AbortController();

    vi.spyOn(processes, 'spawnRendererProcess').mockReturnValue(spawnLauncher(port));
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('connection refused'));

    const startup = renderer.start(controller.signal);

    await waitForPort(port);
    controller.abort();

    await expect(startup).rejects.toBe(controller.signal.reason);
    await expect(bindPort(port)).resolves.toBeUndefined();
});

it('stop resolves for an external renderer that already exited', async () => {
    const port = await getRandomPort(HOST);
    const renderer = createRenderer(buildConfig({ rootPath: process.cwd(), port }));
    const child = spawnExternalRenderer(port, 'short-lived');

    vi.spyOn(processes, 'spawnRendererProcess').mockReturnValue(child);

    await renderer.start();
    child.kill('SIGKILL');
    await once(child, 'close');

    await renderer.stop();
    expect(renderer.up()).toBe(false);
});

it('up is false until external readiness completes', async () => {
    const renderer = createRenderer(buildConfig({ rootPath: process.cwd(), port: 9000 }));

    vi.spyOn(processes, 'spawnRendererProcess').mockReturnValue(new ChildProcess());

    const fetchMock = vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('connection refused'));

    try {
        const startup = renderer.start();

        await vi.waitFor(() => expect(fetchMock).toHaveBeenCalled());
        expect(renderer.up()).toBe(false);

        fetchMock.mockResolvedValue(new Response('renderer ready'));
        await startup;
        expect(renderer.up()).toBe(true);
    } finally {
        await renderer.stop();
    }
});

it('abort after listen closes the Vite server and frees the port', async () => {
    const { renderer, port } = await createViteRenderer();
    const controller = new AbortController();

    try {
        await renderer.start(controller.signal);
        expect(renderer.up()).toBe(true);
        await expect(bindPort(port)).rejects.toMatchObject({ code: 'EADDRINUSE' });

        controller.abort();
        await renderer.stop();

        expect(renderer.up()).toBe(false);
        await expect(bindPort(port)).resolves.toBeUndefined();
    } finally {
        await renderer.stop();
    }
});

it('abort during listen rejects and frees the port', async () => {
    const controller = new AbortController();
    const reason = new Error('cancelled');
    const { renderer, port } = await createViteRenderer([{
        name: 'abort-during-listen',
        buildStart() {
            controller.abort(reason);
        },
    }]);

    try {
        await expect(renderer.start(controller.signal)).rejects.toBe(reason);

        expect(renderer.up()).toBe(false);
        await expect(bindPort(port)).resolves.toBeUndefined();
    } finally {
        await renderer.stop();
    }
});

it('abort releases Vite\'s SIGTERM handler synchronously', async () => {
    const before = process.listenerCount('SIGTERM');
    const { renderer } = await createViteRenderer();
    const controller = new AbortController();

    try {
        await renderer.start(controller.signal);
        expect(process.listenerCount('SIGTERM')).toBe(before + 1);

        controller.abort();
        expect(process.listenerCount('SIGTERM')).toBe(before);
    } finally {
        await renderer.stop();
    }
});

it('abort between external reload stop and start does not restart', async () => {
    const renderer = createRenderer(buildConfig({ rootPath: process.cwd(), port: 9000 }));
    const child = new ChildProcess();
    const controller = new AbortController();
    const reason = new Error('cancelled');
    const spawnMock = vi.spyOn(processes, 'spawnRendererProcess').mockReturnValue(child);

    vi.spyOn(globalThis, 'fetch').mockImplementation(async () => new Response('renderer ready'));
    vi.spyOn(child, 'kill').mockImplementation(() => {
        controller.abort(reason);

        return true;
    });

    try {
        await renderer.start();

        await expect(renderer.reload(controller.signal)).rejects.toBe(reason);
        expect(spawnMock).toHaveBeenCalledOnce();
        expect(renderer.up()).toBe(false);
    } finally {
        await renderer.stop();
    }
});

it('stop is idempotent', async () => {
    const { renderer, port } = await createViteRenderer();

    try {
        await renderer.start();

        await Promise.all([renderer.stop(), renderer.stop()]);
        await renderer.stop();

        expect(renderer.up()).toBe(false);
        await expect(bindPort(port)).resolves.toBeUndefined();
    } finally {
        await renderer.stop();
    }
});

describe('port of an external renderer', () => {
    it.each(['127.0.0.1', '::1'])('refuses to start while another process listens on %s', async (host) => {
        const occupant = createServer((_request, response) => response.end('foreign'));

        occupant.listen(0, host);
        await once(occupant, 'listening');

        const { port } = occupant.address() as AddressInfo;
        const spawnProcess = vi.spyOn(processes, 'spawnRendererProcess');
        const renderer = createRenderer(buildConfig({
            rootPath: process.cwd(),
            port,
            rendererDevCommand: () => 'exit 1',
        }));

        try {
            await expect(renderer.start()).rejects.toThrow(`Port ${port} is already in use.`);
            expect(spawnProcess).not.toHaveBeenCalled();
            expect(renderer.up()).toBe(false);
        } finally {
            await new Promise((resolve) => {
                occupant.close(resolve);
            });
        }
    });

    it('restarts on the port its own renderer released', async () => {
        const port = await getRandomPort(HOST);
        const renderer = createRenderer(buildConfig({
            rootPath: process.cwd(),
            port,
            framework: { name: 'nuxt', version: '4.0.0' },
        }));

        vi.spyOn(processes, 'spawnRendererProcess')
            .mockImplementationOnce(() => spawnExternalRenderer(port, 'previous'))
            .mockImplementationOnce(() => spawnExternalRenderer(port, 'replacement'));

        try {
            await renderer.start();
            await renderer.restart();

            expect(await (await fetch(`http://localhost:${port}`)).text()).toBe('replacement');
        } finally {
            await renderer.stop();
        }
    });
});
