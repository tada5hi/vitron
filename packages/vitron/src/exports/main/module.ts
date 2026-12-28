/*
 * Copyright (c) 2023.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

import path from 'node:path';
import { app } from 'electron';
import { createHandler } from '@routup/assets';
import { App } from 'routup';
import type { BrowserWindow, Session } from 'electron';
import type { ServeOptions } from './types';

// Bounds preparing a response, not streaming its body.
const REQUEST_TIMEOUT = 30_000;

const HOST = 'vitron.localhost';

type Renderer = {
    directory: string,
    router: App
};

const sessions = new WeakMap<Session, Map<string, Renderer>>();

function getRenderers(session: Session) : Map<string, Renderer> {
    let renderers = sessions.get(session);

    if (!renderers) {
        const hosts = new Map<string, Renderer>();

        // Electron hands over a whole scheme, so requests to other servers have to be passed on.
        // `http` rather than a scheme of our own, because Chromium keeps cookies only for web origins.
        session.protocol.handle('http', (request) => {
            const renderer = hosts.get(new URL(request.url).host);

            return renderer ?
                renderer.router.fetch(request) :
                session.fetch(request, { bypassCustomProtocolHandlers: true });
        });

        sessions.set(session, hosts);
        renderers = hosts;
    }

    return renderers;
}

/**
 * Browser storage belongs to the origin, so a directory must get the same host on every launch.
 * Chromium trusts `.localhost` like https, and no request for it leaves the application.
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

    const defaultDirectory = path.resolve(app.getAppPath(), '.vitron', 'renderer');
    const directory = path.resolve(options.directory || defaultDirectory);
    const host = buildHost(directory, defaultDirectory);
    const url = `http://${host}/`;

    const renderers = getRenderers(mainWindow.webContents.session);
    const existing = renderers.get(host);

    if (!existing) {
        const router = new App({ options: { timeout: REQUEST_TIMEOUT } });

        router.use('/', createHandler(directory));
        renderers.set(host, { directory, router });
    } else if (existing.directory !== directory) {
        throw new Error(`The renderer directories ${existing.directory} and ${directory} would share the origin ${url}. Rename one of them.`);
    }

    await mainWindow.loadURL(url);
}
