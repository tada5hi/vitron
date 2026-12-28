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

    const { tokens } = parseArgs({
        args: rawArgs,
        options,
        allowPositionals: true,
        tokens: true,
    });

    const items: string[] = [];
    const seen = new Set<string>();
    let current: string | undefined;

    for (const token of tokens) {
        if (token.kind === 'option') {
            current = token.name;

            if (current === list) {
                items.push(token.value as string);
            } else if (seen.has(current)) {
                throw new Error(`Option --${current} was given more than once.`);
            }

            seen.add(current);
        } else if (token.kind === 'positional') {
            // Only a value right after the list option belongs to it.
            if (!list || current !== list) {
                throw new Error(`Unexpected argument '${token.value}'.`);
            }

            items.push(token.value);
        } else {
            current = undefined;
        }
    }

    return items;
}
