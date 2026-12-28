/*
 * Copyright (c) 2022.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

import path from 'node:path';
import { merge } from 'smob';
import { ValidupError } from 'validup';
import { detectFrameworkSync } from '../../utils';
import type { Config, OptionsInput } from '../types';
import { OptionsValidator } from '../validator';
import { extractConfigFromEnv } from './env';

const validator = new OptionsValidator();

function validate(input: Record<string, any>) : Config {
    try {
        return validator.runSync(input, {
            defaults: {
                port: 9000,
                rootPath: '.',
                buildDirectory: '.vitron',
                preloadDirectory: 'src/preload',
                rendererDirectory: 'src/renderer',
                rendererBuildDirectory: 'dist',
                mainDirectory: 'src/main',
            },
        });
    } catch (error) {
        if (error instanceof ValidupError) {
            const issues = error.issues.map((issue) => `- ${issue.path.join('.')}: ${issue.message}`);

            throw new Error(`The configuration is invalid.\n${issues.join('\n')}`, { cause: error });
        }

        throw error;
    }
}

export function buildConfig(input: OptionsInput) : Config {
    const config = validate(merge(extractConfigFromEnv(), input));

    config.rootPath = path.resolve(config.rootPath);
    config.framework ??= detectFrameworkSync(config.rootPath);

    return config;
}
