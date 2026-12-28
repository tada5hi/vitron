/*
 * Copyright (c) 2026.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

import process from 'node:process';
import type { CommandModule } from 'yargs';
import { formatError } from '../utils';

/**
 * Print a command's failure once and exit nonzero. Yargs would print it together with the usage text.
 */
export function exitOnFailure(command: CommandModule) : CommandModule {
    const handler = command.handler.bind(command);

    command.handler = async (args) => {
        try {
            await handler(args);
        } catch (error) {
            // process.exit() drops whatever a full pipe has not taken yet.
            await new Promise((resolve) => {
                process.stderr.write(`${formatError(error)}\n`, resolve);
            });

            process.exit(1);
        }
    };

    return command;
}
