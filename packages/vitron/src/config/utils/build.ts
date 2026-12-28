/*
 * Copyright (c) 2022.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

import * as process from 'node:process';
import path from 'node:path';
import { findPackageJSON } from 'node:module';
import { Continu } from 'continu';
import { readSync } from 'locter';
import { merge } from 'smob';
import zod from 'zod';
import { EnvironmentName } from '../../constants';
import {
    Framework,
    detectFrameworkSync,
    isPackageInfo,
    isPackageNameWithVersion,
    parsePackageNameWithVersion,
    removePackageVersionCaret,
} from '../../utils';

import type { PackageInfo } from '../../utils';
import type { Config, Options, OptionsInput } from '../types';
import { extractConfigFromEnv } from './env';
import { parsePort, portSchema } from './port';

export function buildConfig(input: OptionsInput) : Config {
    const raw = merge(extractConfigFromEnv(), input);

    if (typeof raw.port !== 'undefined') {
        parsePort(raw.port);
    }

    const instance = new Continu<Options, OptionsInput>({
        defaults: {
            port: 9000,
            rootPath: process.cwd(),
            buildDirectory: '.vitron',
            preloadDirectory: 'src/preload',
            rendererDirectory: 'src/renderer',
            rendererBuildDirectory: 'dist',
            mainDirectory: 'src/main',
        },
        transformers: {
            rootPath: (input) => {
                if (typeof input !== 'string') {
                    return process.cwd();
                }

                return path.isAbsolute(input) ? `${input}` : path.join(process.cwd(), `${input}`);
            },
            framework: (input) => {
                if (isPackageInfo(input)) {
                    return input;
                }

                if (typeof input === 'string') {
                    if (isPackageNameWithVersion(input)) {
                        return parsePackageNameWithVersion(input);
                    }

                    const rootPath = typeof raw.rootPath === 'string' ? raw.rootPath : process.cwd();
                    const packageJsonPath = findPackageJSON(input, path.resolve(rootPath, 'package.json'));

                    if (!packageJsonPath) {
                        throw new Error(`Could not locate the framework manifest for ${input}.`);
                    }

                    const packageJson = readSync(packageJsonPath);

                    return {
                        name: input,
                        version: removePackageVersionCaret(`${packageJson.version}`),
                    } as PackageInfo;
                }

                return undefined;
            },
        },
        validators: {
            env: (value) => zod.nativeEnum(EnvironmentName).safeParse(value),
            port: (value) => portSchema.safeParse(value),
            rootPath: (value) => zod.string().safeParse(value),

            framework: (value) => zod.nativeEnum(Framework).or(zod.object({
                name: zod.nativeEnum(Framework),
                version: zod.string(),
            })).safeParse(value),

            buildDirectory: (value) => zod.string().safeParse(value),

            preloadDirectory: (value) => zod.string().safeParse(value),
            preloadConfig: (value) => zod.any().optional().safeParse(value),

            mainDirectory: (value) => zod.string().safeParse(value),
            mainConfig: (value) => zod.any().optional().safeParse(value),

            rendererDirectory: (value) => zod.string().safeParse(value),
            rendererBuildDirectory: (value) => zod.string().safeParse(value),
            rendererBuildCommand: (value) => zod.custom<(...args: unknown[]) => unknown>((value) => typeof value === 'function').optional().safeParse(value),
            rendererDevCommand: (value) => zod.custom<(...args: unknown[]) => unknown>((value) => typeof value === 'function').optional().safeParse(value),
            rendererConfig: (value) => zod.any().optional().safeParse(value),
        },
    });

    instance.setRaw(raw);

    if (!instance.has('framework')) {
        const framework = detectFrameworkSync(instance.get('rootPath'));

        if (framework) {
            instance.set('framework', framework);
        }
    }

    return instance;
}
