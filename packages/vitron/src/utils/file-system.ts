/*
 * Copyright (c) 2022.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

import fs from 'node:fs';
import path from 'node:path';

export async function ensureDirectoryExists(input: string) : Promise<void> {
    if (!path.isAbsolute(input)) {
        input = path.join(process.cwd(), input);
    }

    await fs.promises.mkdir(input, { recursive: true });
}

/**
 * Resolve links and, on case-insensitive file systems, the real spelling, also for a path that does not exist yet.
 */
export function resolveRealPath(input: string) : string {
    try {
        return fs.realpathSync.native(input);
    } catch {
        const parent = path.dirname(input);

        return parent === input ? input : path.join(resolveRealPath(parent), path.basename(input));
    }
}

export function isPathInside(parent: string, child: string) : boolean {
    const relative = path.relative(parent, child);

    return relative !== '' &&
        relative !== '..' &&
        !relative.startsWith(`..${path.sep}`) &&
        !path.isAbsolute(relative);
}
