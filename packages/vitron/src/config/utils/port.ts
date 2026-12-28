/*
 * Copyright (c) 2026.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

import zod from 'zod';

const schema = zod.int().min(1).max(65535);

/**
 * Continu drops values its validators reject, which would silently select the default port,
 * so an invalid port has to throw before it gets there.
 */
export function parsePort(input: unknown) : number {
    const result = schema.safeParse(input);

    if (!result.success) {
        throw new Error(`Invalid port ${input}. Use an integer between 1 and 65535.`);
    }

    return result.data;
}
