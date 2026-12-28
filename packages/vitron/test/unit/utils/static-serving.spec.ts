import {
    mkdir,
    mkdtemp,
    rm,
    writeFile,
} from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import type { BrowserWindow } from 'electron';
import {
    afterEach,
    beforeEach,
    expect,
    it,
    vi,
} from 'vitest';
import { serve } from '../../../src/exports/main/module';

const { app } = vi.hoisted(() => ({ app: { isPackaged: true, getAppPath: () => '' } }));

vi.mock('electron', () => ({ app }));

type Handler = (request: Request) => Promise<Response>;

let root: string;

beforeEach(async () => {
    root = await mkdtemp(path.join(tmpdir(), 'vitron-renderer-'));
    vi.spyOn(app, 'getAppPath').mockReturnValue(root);
});

afterEach(async () => {
    vi.restoreAllMocks();
    await rm(root, { recursive: true, force: true });
});

async function write(files: Record<string, string>) {
    for (const [name, content] of Object.entries(files)) {
        await mkdir(path.dirname(path.join(root, name)), { recursive: true });
        await writeFile(path.join(root, name), content);
    }
}

function createSession() {
    const handlers = new Map<string, Handler>();
    // Requests that leave the application.
    const network = vi.fn<(request: Request, init?: object) => Promise<Response>>(async () => new Response('network'));

    return {
        network,
        // The session's own fetch(), as opposed to the page's request().
        fetch: network,
        protocol: {
            handle: (scheme: string, handler: Handler) => {
                // Electron throws as well.
                if (handlers.has(scheme)) {
                    throw new Error(`Failed to register protocol: ${scheme}`);
                }

                handlers.set(scheme, handler);
            },
        },
        request: (url: string, init?: RequestInit) => handlers.get('http')!(new Request(url, init)),
    };
}

function createWindow(session = createSession()) {
    const loadURL = vi.fn<(url: string) => Promise<void>>(async () => {});

    return {
        window: { loadURL, webContents: { session } } as unknown as BrowserWindow, 
        loadURL, 
        session, 
    };
}

async function open(directory?: string, session = createSession()) {
    const { window, loadURL } = createWindow(session);

    await serve(window, { directory: directory && path.join(root, directory) });

    const url = loadURL.mock.calls[0][0];

    return { url, get: (file: string, init?: RequestInit) => session.request(new URL(file, url).href, init) };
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
    expect(await page.text()).toBe('<h1>renderer</h1>');
    expect(page.headers.get('content-type')).toContain('text/html');
    expect(await (await get('/index.html')).text()).toBe('<h1>renderer</h1>');
    expect(await (await get('/about')).text()).toBe('about');

    const script = await get('/app.js');

    expect(script.status).toBe(200);
    expect(script.headers.get('content-type')).toMatch(/(text|application)\/javascript/);
    expect(await script.text()).toBe('window.ready = true;');

    const head = await get('/app.js', { method: 'HEAD' });

    expect(head.status).toBe(200);
    expect(head.headers.get('content-length')).toBe('20');

    const range = await get('/app.js', { headers: { Range: 'bytes=7-11' } });

    expect(range.status).toBe(206);
    expect(range.headers.get('content-range')).toBe('bytes 7-11/20');
    expect(await range.text()).toBe('ready');

    const several = await get('/app.js', { headers: { Range: 'bytes=0-1,8-9' } });

    expect(several.status).toBe(200);
    expect(await several.text()).toBe('window.ready = true;');
    expect((await get('/missing.js')).status).toBe(404);
});

it('serves .vitron/renderer of the application by default', async () => {
    await write({ '.vitron/renderer/index.html': 'default directory' });

    const { url, get } = await open();

    expect(url).toBe('http://vitron.localhost/');
    expect(await (await get('/')).text()).toBe('default directory');
});

it('shares one origin between windows of the same directory', async () => {
    await write({ '.vitron/renderer/index.html': 'shared' });

    const session = createSession();
    const first = await open('.vitron/renderer', session);
    const second = await open('.vitron/renderer/', session);

    expect(second.url).toBe(first.url);
    expect(await (await second.get('/')).text()).toBe('shared');
});

it('gives every directory its own origin, whatever the order', async () => {
    await write({
        '.vitron/renderer/index.html': 'main',
        'windows/Settings Page/index.html': 'settings',
    });

    const session = createSession();
    const settings = await open('windows/Settings Page', session);
    const main = await open('.vitron/renderer', session);

    expect(settings.url).toBe('http://windows-settings-page.vitron.localhost/');
    expect(main.url).toBe('http://vitron.localhost/');
    expect(await (await settings.get('/')).text()).toBe('settings');
    expect(await (await main.get('/')).text()).toBe('main');
});

it('passes requests to other servers on to the network', async () => {
    await write({ '.vitron/renderer/index.html': 'renderer' });

    const session = createSession();

    await open('.vitron/renderer', session);

    for (const url of ['http://example.com/api', 'http://localhost:8080/', 'http://vitron.localhost:8080/']) {
        expect(await (await session.request(url)).text()).toBe('network');

        const [request, options] = session.network.mock.lastCall!;

        expect(request.url).toBe(url);
        // Without this the request would come straight back to the handler.
        expect(options).toEqual({ bypassCustomProtocolHandlers: true });
    }
});

it('rejects two directories that would share an origin', async () => {
    await write({ 'a/b/index.html': 'first', 'a-b/index.html': 'second' });

    const session = createSession();

    await open('a/b', session);
    await expect(open('a-b', session)).rejects.toThrow('http://a-b.vitron.localhost/');
});

it('serves each session on its own', async () => {
    await write({ '.vitron/renderer/index.html': 'renderer' });

    for (const session of [createSession(), createSession()]) {
        const { get } = await open('.vitron/renderer', session);

        expect(await (await get('/')).text()).toBe('renderer');
    }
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
        expect((await get(file)).status, file).toBe(404);
    }

    expect((await get('/index.html')).status).toBe(200);
    expect((await get('/.well-known/asset')).status).toBe(200);
});

it('answers with a server error when the renderer directory is missing', async () => {
    const { get } = await open('missing');

    expect((await get('/index.html')).status).toBe(500);
});

it('rejects when the page fails to load', async () => {
    const { window, loadURL } = createWindow();

    loadURL.mockRejectedValueOnce(new Error('load failed'));

    await expect(serve(window, { directory: root })).rejects.toThrow('load failed');
});

it('loads the development server while the app is not packaged', async () => {
    const { window, loadURL } = createWindow();

    app.isPackaged = false;

    try {
        await serve(window, { port: 4000 });

        expect(loadURL).toHaveBeenCalledExactlyOnceWith('http://localhost:4000');
    } finally {
        app.isPackaged = true;
    }
});
