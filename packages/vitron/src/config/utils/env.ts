/*
 * Copyright (c) 2022.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

import { EnvironmentName } from '../../constants';
import { hasEnv, requireFromEnv } from '../../utils';
import type { Options } from '../types';

export function extractConfigFromEnv() : Partial<Options> {
    if (!hasEnv('NODE_ENV')) {
        return {};
    }

    // Other tools define their own names, so an unknown one is not a mistake in the Vitron configuration.
    const env = Object.values(EnvironmentName).find((name) => name === requireFromEnv('NODE_ENV'));

    return env ? { env } : {};
}
