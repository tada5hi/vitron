/*
 * Copyright (c) 2023.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

import process from 'node:process';
import { createLogger } from 'vite';
import type { Arguments, Argv, CommandModule } from 'yargs';
import { runDevelopmentSession } from '../apps/dev';
import { createConfig, parsePort } from '../config';
import { EnvironmentName } from '../constants';

import type { IDevArguments } from './types';



export class DevCommand implements CommandModule {
    command = 'dev';

    describe = 'Run application in dev mode.';

    builder(args: Argv) {
        return args
            .option('root', {
                alias: 'r',
                default: process.cwd(),
                describe: 'Path to your project root directory.',
            })
            .option('port', {
                alias: 'p',
                type: 'string',
                requiresArg: true,
                default: null,
                describe: 'Port of the application server in dev mode.',
            });
    }

    async handler(raw: Arguments) {
        const args = raw as IDevArguments;

        const logger = createLogger();

        // Project directory
        const baseDirectoryPath = args.root || process.cwd();

        // Config
        const config = await createConfig(baseDirectoryPath);

        // Port
        if (args.port !== null) {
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

        // Handles a Vite plugin left open, such as a timer, would keep the finished command running.
        process.exit();
    }
}
