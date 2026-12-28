/*
 * Copyright (c) 2026.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

import type { ParseArgsOptionsConfig } from 'node:util';
import { parseArgs } from 'node:util';
import type { StringArgDef } from 'citty';

/**
 * Refuse what citty ignores: unknown options, missing values, repeated options and stray arguments.
 *
 * citty has no list options either, so the values of the one named by `list` are returned.
 * It takes several values at once (`--flags mac x64`) and may be repeated.
 */
export function assertArgs(
    rawArgs: string[],
    argsDef: Record<string, StringArgDef & { alias: string }>,
    list?: string,
) : string[] {
    const options: ParseArgsOptionsConfig = {};

    for (const [name, { alias }] of Object.entries(argsDef)) {
        options[name] = {
            type: 'string', 
            short: alias, 
            multiple: true, 
        };
    }

    const { values, positionals } = parseArgs({
        args: rawArgs,
        options,
        allowPositionals: true,
    });

    for (const [name, value] of Object.entries(values)) {
        if (name !== list && Array.isArray(value) && value.length > 1) {
            throw new Error(`Option --${name} was given more than once.`);
        }
    }

    const items = list ? values[list] as string[] | undefined : undefined;

    if (!items && positionals.length > 0) {
        throw new Error(`Unexpected argument '${positionals[0]}'.`);
    }

    return [...(items ?? []), ...positionals];
}
