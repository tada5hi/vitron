/*
 * Copyright (c) 2023.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

import process from 'node:process';
import { createLogger } from 'vite';
import { defineCommand } from 'citty';
import { runDevelopmentSession } from '../apps/dev';
import { createConfig, parsePort } from '../config';
import { EnvironmentName } from '../constants';

export function defineDevCommand() {
    return defineCommand({
        meta: {
            name: 'dev',
            description: 'Run application in dev mode.',
        },
        args: {
            root: {
                type: 'string',
                alias: 'r',
                default: process.cwd(),
                description: 'Path to your project root directory.',
            },
            port: {
                type: 'string',
                alias: 'p',
                description: 'Port of the application server in dev mode.',
            },
        },
        async run({ args }) {
            const logger = createLogger();

            // Project directory
            const baseDirectoryPath = args.root || process.cwd();

            // Config
            const config = await createConfig(baseDirectoryPath);

            // Port
            if (args.port !== undefined) {
                // Anything but digits is passed on as typed, so the error names it.
                config.port = parsePort(/^\d+$/.test(args.port) ? Number(args.port) : args.port);
            }

            config.env = EnvironmentName.DEVELOPMENT;

            const controller = new AbortController();
            const stop = () => controller.abort();

            process.on('SIGINT', stop);
            process.on('SIGTERM', stop);
            // The renderer leads its own session, so terminal-generated signals miss it and it must be stopped explicitly.
            process.on('SIGHUP', stop);
            process.on('SIGQUIT', stop);

            try {
                await runDevelopmentSession(config, logger, controller.signal);
            } finally {
                process.removeListener('SIGINT', stop);
                process.removeListener('SIGTERM', stop);
                process.removeListener('SIGHUP', stop);
                process.removeListener('SIGQUIT', stop);
            }

            // process.exit() drops whatever a full pipe has not taken yet.
            await Promise.all([process.stdout, process.stderr]
                .filter((stream) => stream.writableLength > 0)
                .map((stream) => new Promise<void>((resolve) => {
                    stream.write('', () => resolve());
                })));

            // Handles a Vite plugin left open, such as a timer, would keep the finished command running.
            process.exit();
        },
    });
}
