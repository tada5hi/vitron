/*
 * Copyright (c) 2023.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

import { once } from 'node:events';
import { createServer } from 'node:http';
import type { RequestListener } from 'node:http';
import type { AddressInfo } from 'node:net';
import path from 'node:path';
import { app } from 'electron';
import { createHandler } from '@routup/assets';
import { App } from 'routup';
import { toNodeHandler } from 'routup/node';
import type { BrowserWindow } from 'electron';
import type { ServeOptions } from './types';

// Bounds preparing a response, not streaming its body.
const REQUEST_TIMEOUT = 30_000;

const HOST = 'vitron.localhost';
const RESOLVER_SWITCH = 'host-resolver-rules';

type Renderer = {
    directory: string,
    handler: RequestListener
};

const renderers = new Map<string, Renderer>();

/**
 * Browser storage belongs to the origin, which includes the port. Chromium therefore resolves a fixed
 * address to whichever port is free, and it reads that rule only once, when the app gets ready.
 */
async function listen() : Promise<void> {
    if (app.isReady()) {
        throw new Error('The renderer address must be set before the app is ready. Import vitron/main at the top of your main entry.');
    }

    const server = createServer((request, response) => {
        // Any page in a browser can reach the port, but only this app resolves the address without one.
        const renderer = renderers.get(request.headers.host || '');

        if (renderer) {
            renderer.handler(request, response);
        } else {
            response.writeHead(404).end();
        }
    });

    server.listen(0, '127.0.0.1');
    await once(server, 'listening');

    const target = `127.0.0.1:${(server.address() as AddressInfo).port}`;

    app.commandLine.appendSwitch(RESOLVER_SWITCH, [
        // Chromium uses the first match, so a wildcard of the application must not come first.
        `MAP ${HOST} ${target}`,
        `MAP *.${HOST} ${target}`,
        app.commandLine.getSwitchValue(RESOLVER_SWITCH),
    ].filter(Boolean).join(','));
}

const listening = app.isPackaged ? listen() : undefined;

// serve() reports the failure.
listening?.catch(() => {});

/**
 * The host must be the same on every launch. Chromium trusts `.localhost` like https.
 */
function buildHost(directory: string, defaultDirectory: string) : string {
    if (directory === defaultDirectory) {
        return HOST;
    }

    const name = path.relative(app.getAppPath(), directory)
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');

    return name ? `${name}.${HOST}` : HOST;
}

export async function serve(
    mainWindow: BrowserWindow,
    options: ServeOptions,
) : Promise<void> {
    if (!app.isPackaged) {
        await mainWindow.loadURL(`http://localhost:${options.port || 9000}`);

        return;
    }

    await listening;

    const defaultDirectory = path.resolve(app.getAppPath(), '.vitron', 'renderer');
    const directory = path.resolve(options.directory || defaultDirectory);
    const host = buildHost(directory, defaultDirectory);
    const url = `http://${host}/`;

    const existing = renderers.get(host);

    if (!existing) {
        const router = new App({ options: { timeout: REQUEST_TIMEOUT } });

        router.use('/', createHandler(directory));
        renderers.set(host, { directory, handler: toNodeHandler(router) });
    } else if (existing.directory !== directory) {
        throw new Error(`The renderer directories ${existing.directory} and ${directory} would share the origin ${url}. Rename one of them.`);
    }

    await mainWindow.loadURL(url);
}
