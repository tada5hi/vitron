import { once } from 'node:events';
import {
    mkdir,
    mkdtemp,
    rm,
    writeFile,
} from 'node:fs/promises';
import { networkInterfaces, tmpdir } from 'node:os';
import { request } from 'node:http';
import type { IncomingHttpHeaders } from 'node:http';
import path from 'node:path';
import { buffer } from 'node:stream/consumers';
import type { BrowserWindow } from 'electron';
import {
    afterEach,
    beforeEach,
    expect,
    it,
    vi,
} from 'vitest';

const { app, switches } = vi.hoisted(() => {
    const values = new Map<string, string>();

    return {
        switches: values,
        app: {
            isPackaged: true,
            isReady: () => false,
            getAppPath: () => '',
            commandLine: {
                appendSwitch: (name: string, value: string) => values.set(name, value),
                getSwitchValue: (name: string) => values.get(name) ?? '',
            },
        },
    };
});

vi.mock('electron', () => ({ app }));

let root: string;

beforeEach(async () => {
    root = await mkdtemp(path.join(tmpdir(), 'vitron-renderer-'));
    vi.spyOn(app, 'getAppPath').mockReturnValue(root);
    // The module starts its server while it loads, as an application does once per launch.
    vi.resetModules();
    switches.clear();
});

afterEach(async () => {
    vi.restoreAllMocks();
    app.isPackaged = true;
    await rm(root, { recursive: true, force: true });
});

async function write(files: Record<string, string>) {
    for (const [name, content] of Object.entries(files)) {
        await mkdir(path.dirname(path.join(root, name)), { recursive: true });
        await writeFile(path.join(root, name), content);
    }
}

function createWindow() {
    const loadURL = vi.fn<(url: string) => Promise<void>>(async () => {});

    return { window: { loadURL } as unknown as BrowserWindow, loadURL };
}

function getPort() {
    return Number(/^MAP vitron\.localhost 127\.0\.0\.1:(\d+)/.exec(switches.get('host-resolver-rules') ?? '')?.[1]);
}

type Init = { method?: string, headers?: Record<string, string> };

// Reaches the server the way Chromium does. Unlike fetch(), it sends the path as given.
async function send(url: string, file: string, { method = 'GET', headers = {} }: Init = {}) {
    const outgoing = request({
        host: '127.0.0.1',
        port: getPort(),
        path: file,
        method,
        headers: { host: new URL(url).host, ...headers },
        agent: false,
    }).end();
    const [response] = await once(outgoing, 'response');

    return {
        status: response.statusCode as number,
        headers: response.headers as IncomingHttpHeaders,
        text: (await buffer(response)).toString(),
    };
}

async function open(directory?: string) {
    const { serve } = await import('../../../src/exports/main/module');
    const { window, loadURL } = createWindow();

    await serve(window, { directory: directory && path.join(root, directory) });

    const url = loadURL.mock.calls[0][0];

    return { url, get: (file: string, init?: Init) => send(url, file, init) };
}

it('serves the renderer index, assets, MIME, HEAD and byte ranges', async () => {
    await write({
        '.vitron/renderer/index.html': '<h1>renderer</h1>',
        '.vitron/renderer/app.js': 'window.ready = true;',
        '.vitron/renderer/about/index.htm': 'about',
    });

    const { url, get } = await open('.vitron/renderer');

    expect(url).toBe('http://vitron.localhost/');

    const page = await get('/');

    expect(page.status).toBe(200);
    expect(page.text).toBe('<h1>renderer</h1>');
    expect(page.headers['content-type']).toContain('text/html');
    expect((await get('/index.html')).text).toBe('<h1>renderer</h1>');
    expect((await get('/about')).text).toBe('about');

    const script = await get('/app.js');

    expect(script.status).toBe(200);
    expect(script.headers['content-type']).toMatch(/(text|application)\/javascript/);
    expect(script.text).toBe('window.ready = true;');

    const head = await get('/app.js', { method: 'HEAD' });

    expect(head.status).toBe(200);
    expect(head.headers['content-length']).toBe('20');

    const range = await get('/app.js', { headers: { Range: 'bytes=7-11' } });

    expect(range.status).toBe(206);
    expect(range.headers['content-range']).toBe('bytes 7-11/20');
    expect(range.text).toBe('ready');

    const several = await get('/app.js', { headers: { Range: 'bytes=0-1,8-9' } });

    expect(several.status).toBe(200);
    expect(several.text).toBe('window.ready = true;');
    expect((await get('/missing.js')).status).toBe(404);
});

it('serves .vitron/renderer of the application by default', async () => {
    await write({ '.vitron/renderer/index.html': 'default directory' });

    const { url, get } = await open();

    expect(url).toBe('http://vitron.localhost/');
    expect((await get('/')).text).toBe('default directory');
});

it('shares one origin between windows of the same directory', async () => {
    await write({ '.vitron/renderer/index.html': 'shared' });

    const first = await open('.vitron/renderer');
    const second = await open('.vitron/renderer/');

    expect(second.url).toBe(first.url);
    expect((await second.get('/')).text).toBe('shared');
});

it('gives every directory its own origin, whatever the order', async () => {
    await write({
        '.vitron/renderer/index.html': 'main',
        'windows/Settings Page/index.html': 'settings',
    });

    const settings = await open('windows/Settings Page');
    const main = await open('.vitron/renderer');

    expect(settings.url).toBe('http://windows-settings-page.vitron.localhost/');
    expect(main.url).toBe('http://vitron.localhost/');
    expect((await settings.get('/')).text).toBe('settings');
    expect((await main.get('/')).text).toBe('main');
});

it('rejects two directories that would share an origin', async () => {
    await write({ 'a/b/index.html': 'first', 'a-b/index.html': 'second' });

    await open('a/b');
    await expect(open('a-b')).rejects.toThrow('http://a-b.vitron.localhost/');
});

it('confines requests to visible files inside the renderer directory', async () => {
    await write({
        'secret.txt': 'outside',
        'renderer-private/secret.txt': 'sibling',
        'renderer/index.html': 'safe',
        'renderer/.secret': 'hidden',
        'renderer/.hidden/token': 'hidden',
        'renderer/.well-known/asset': 'public',
    });

    const { get } = await open('renderer');

    for (const file of [
        '/../secret.txt',
        '/%2e%2e/secret.txt',
        '/%2e%2e%2fsecret.txt',
        '/..%5csecret.txt',
        '/%2e%2e%2frenderer-private%2fsecret.txt',
        '/.secret',
        '/%2ehidden/token',
        '/%00',
        '/%zz',
    ]) {
        expect([400, 404], file).toContain((await get(file)).status);
    }

    expect((await get('/index.html')).status).toBe(200);
    expect((await get('/.well-known/asset')).status).toBe(200);
});

it('answers with a server error when the renderer directory is missing', async () => {
    const { get } = await open('missing');

    expect((await get('/index.html')).status).toBe(500);
});

it('answers only for its own address', async () => {
    await write({ '.vitron/renderer/index.html': 'renderer' });

    const { get } = await open();

    // A page in a browser can reach the port, but not with the address of the renderer.
    for (const host of [`127.0.0.1:${getPort()}`, `vitron.localhost:${getPort()}`, 'example.com']) {
        expect((await get('/', { headers: { host } })).status, host).toBe(404);
    }
});

it('listens on the loopback address alone', async () => {
    await open();

    const external = Object.values(networkInterfaces()).flat().find((address) => address?.family === 'IPv4' && !address.internal);

    if (!external) {
        return;
    }

    const outgoing = request({
        host: external.address, 
        port: getPort(), 
        timeout: 1000, 
    });

    outgoing.on('timeout', () => outgoing.destroy(new Error('timeout')));
    await expect(once(outgoing.end(), 'response')).rejects.toThrow();
});

it('makes Chromium check for a new version of every file', async () => {
    await write({ '.vitron/renderer/index.html': 'renderer' });

    const { get } = await open();

    // The origin outlives an update of the application, and so does Chromium's cache.
    expect((await get('/')).headers['cache-control']).toBe('public,max-age=0,must-revalidate');
});

it('puts its resolver rules before those of the application', async () => {
    // Chromium uses the first match, and this one would send the renderer to port 80.
    switches.set('host-resolver-rules', 'MAP *.localhost 127.0.0.1');
    await open();

    expect(switches.get('host-resolver-rules')).toMatch(/^MAP vitron\.localhost 127\.0\.0\.1:\d+,MAP \*\.vitron\.localhost 127\.0\.0\.1:\d+,MAP \*\.localhost 127\.0\.0\.1$/);
});

it('rejects when it was imported after the app is ready', async () => {
    vi.spyOn(app, 'isReady').mockReturnValue(true);

    await expect(open()).rejects.toThrow('Import vitron/main at the top of your main entry');
    expect(switches.size).toBe(0);
});

it('rejects when the page fails to load', async () => {
    const { serve } = await import('../../../src/exports/main/module');
    const { window, loadURL } = createWindow();

    loadURL.mockRejectedValueOnce(new Error('load failed'));

    await expect(serve(window, { directory: root })).rejects.toThrow('load failed');
});

it('loads the development server while the app is not packaged', async () => {
    app.isPackaged = false;

    const { serve } = await import('../../../src/exports/main/module');
    const { window, loadURL } = createWindow();

    await serve(window, { port: 4000 });

    expect(loadURL).toHaveBeenCalledExactlyOnceWith('http://localhost:4000');
    expect(switches.size).toBe(0);
});
