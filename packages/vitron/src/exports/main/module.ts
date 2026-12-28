/*
 * Copyright (c) 2023.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

import { createServer } from 'node:http';
import type { RequestListener, Server } from 'node:http';
import { connect } from 'node:net';
import type { AddressInfo } from 'node:net';
import { once } from 'node:events';
import path from 'node:path';
import { app } from 'electron';
import { createHandler } from '@routup/assets';
import { App } from 'routup';
import { toNodeHandler } from 'routup/node';
import type { BrowserWindow } from 'electron';
import { PREFERRED_PORT } from './constants';
import type { ServeOptions } from './types';

// Bounds preparing a response, not streaming its body.
const REQUEST_TIMEOUT = 30_000;

async function listen(handler: RequestListener, port: number, host: string) : Promise<Server> {
    const server = createServer(handler);

    server.listen(port, host);
    await once(server, 'listening');

    return server;
}

async function isAnswering(port: number, host: string) : Promise<boolean> {
    const socket = connect({ port, host });

    try {
        // Windows takes seconds to refuse a connection, while a loopback listener accepts one at once.
        await once(socket, 'connect', { signal: AbortSignal.timeout(200) });

        return true;
    } catch {
        return false;
    } finally {
        socket.destroy();
    }
}

async function closeServers(servers: Server[]) : Promise<void> {
    await Promise.all(servers.splice(0).map((server) => new Promise<void>((resolve, reject) => {
        server.close((error) => (error ? reject(error) : resolve()));
        server.closeAllConnections();
    })));
}

/**
 * Browser storage belongs to an origin, so the preferred port comes first; a random one starts with empty storage.
 */
async function listenOnLoopback(handler: RequestListener, servers: Server[]) : Promise<string> {
    const answering = await Promise.all(['127.0.0.1', '::1'].map((host) => isAnswering(PREFERRED_PORT, host)));

    try {
        // A program listening on all interfaces does not stop the binds below on every platform, but would lose `localhost` to them.
        if (answering.includes(true)) {
            throw new Error(`Port ${PREFERRED_PORT} is in use.`);
        }

        // `localhost` can reach either address, so owning just one would let another program answer on the other.
        servers.push(await listen(handler, PREFERRED_PORT, '127.0.0.1'));

        try {
            servers.push(await listen(handler, PREFERRED_PORT, '::1'));
        } catch (error) {
            const { code } = error as NodeJS.ErrnoException;

            // Without IPv6 nothing else can answer there either.
            if (code !== 'EADDRNOTAVAIL' && code !== 'EAFNOSUPPORT') {
                throw error;
            }
        }

        return `http://localhost:${PREFERRED_PORT}`;
    } catch {
        await closeServers(servers);
    }

    const server = await listen(handler, 0, '127.0.0.1');

    servers.push(server);

    return `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
}

export async function serve(
    mainWindow: BrowserWindow,
    options: ServeOptions,
) : Promise<void> {
    if (!app.isPackaged) {
        await mainWindow.loadURL(`http://localhost:${options.port || 9000}`);

        return;
    }

    const router = new App({ options: { timeout: REQUEST_TIMEOUT } });

    router.use('/', createHandler(options.directory || path.join(app.getAppPath(), '.vitron', 'renderer')));

    const servers: Server[] = [];
    const stop = () => closeServers(servers);

    mainWindow.on('closed', stop);

    const url = await listenOnLoopback(toNodeHandler(router), servers);

    try {
        await mainWindow.loadURL(url);
    } catch (error) {
        await stop();

        throw error;
    }
}
