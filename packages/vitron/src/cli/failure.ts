/*
 * Copyright (c) 2026.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

import process from 'node:process';
import type { ArgsDef, CommandDef } from 'citty';
import { formatError } from '../utils';

/**
 * Print a command's failure once and exit nonzero. citty would exit before a slow pipe took all of it.
 */
export function exitOnFailure<T extends ArgsDef>(command: CommandDef<T>) : CommandDef<T> {
    const { run } = command;

    command.run = async (context) => {
        try {
            await run?.(context);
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
