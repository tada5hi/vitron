/*
 * Copyright (c) 2026.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

import { inspect } from 'node:util';
import zod from 'zod';

export const portSchema = zod.int().min(1).max(65535);

/**
 * Continu drops values its validators reject, which would silently select the default port,
 * so an invalid port has to throw before it gets there.
 */
export function parsePort(input: unknown) : number {
    const result = portSchema.safeParse(input);

    if (!result.success) {
        throw new Error(`Invalid port ${inspect(input)}. Use an integer between 1 and 65535.`);
    }

    return result.data;
}
