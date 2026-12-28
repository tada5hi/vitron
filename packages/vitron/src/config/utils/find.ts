/*
 * Copyright (c) 2022.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

import { locateMany, readAsModule } from 'locter';
import { merge } from 'smob';
import type { OptionsInput } from '../types';

export async function findConfigFiles(path?: string) {
    return locateMany('vitron.config.{ts,cts,mts,cjs,mjs,js,json}', { cwd: path });
}

export async function loadOptions(path?: string) : Promise<OptionsInput> {
    const items : OptionsInput[] = [];

    const fileInfos = await findConfigFiles(path);

    for (const fileInfo of fileInfos) {
        const { default: options } = await readAsModule(fileInfo);

        // smob stops at the first empty source, so one would discard the remaining files.
        if (options) {
            items.push(options);
        }
    }

    return merge({}, ...items);
}
