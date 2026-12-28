/*
 * Copyright (c) 2022.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

import { inspect } from 'node:util';

export function parsePort(input: unknown) : number {
    if (typeof input !== 'number' || !Number.isSafeInteger(input) || input < 1 || input > 65535) {
        throw new Error(`Invalid port ${inspect(input)}. Use an integer between 1 and 65535.`);
    }

    return input;
}
