/*
 * Copyright (c) 2023.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

import type { SpawnSyncOptions } from 'node:child_process';
import { defineCommand } from 'citty';
import { spawnSync } from 'cross-spawn';
import { buildMainApp } from '../apps/main';
import { buildPreloadApp } from '../apps/preload';
import { clearBuildDirectory, createBuildDirectory } from '../apps/utils';
import { createConfig } from '../config';
import { EnvironmentName } from '../constants';
import { buildRendererApp } from '../apps/renderer';
import { logStep, logSuccess } from '../utils';
import { assertArgs } from './args';

const FLAGS = ['all', 'mac', 'win', 'linux', 'ia32', 'x64', 'armv7l', 'arm64'];

const ARGS = {
    root: {
        type: 'string',
        alias: 'r',
        default: process.cwd(),
        description: 'Path to your project root directory.',
    },
    flags: {
        type: 'string',
        alias: 'f',
        valueHint: FLAGS.join('|'),
        description: 'Specify platform(s) and architecture(s) to build the application for.',
    },
    config: {
        type: 'string',
        alias: 'c',
        default: 'electron-builder.yml',
        description: 'Name of the electron-builder configuration file.',
    },
} as const;

export function defineBuildCommand() {
    return defineCommand({
        meta: {
            name: 'build',
            description: 'Build application for production.',
        },
        args: ARGS,
        async run({ args, rawArgs }) {
            const flags = assertArgs(rawArgs, ARGS, 'flags');
            const invalidFlag = flags.find((flag) => !FLAGS.includes(flag));

            if (invalidFlag !== undefined) {
                throw new Error(`Invalid flag '${invalidFlag}'. Expected one of: ${FLAGS.join(', ')}.`);
            }

            const builderArgs : string[] = [];

            // Project directory
            const rootPath = args.root || process.cwd();

            builderArgs.push(...['--project', rootPath]);

            // Config
            const config = await createConfig(rootPath);

            config.env = EnvironmentName.PRODUCTION;

            const configFileName = args.config || 'electron-builder.yml';

            builderArgs.push(...['--config', configFileName]);

            // Flags
            const flagsMapped = flags.map((flag) => `--${flag}`);

            builderArgs.push(...flagsMapped);

            // ----------------------------------------------------

            await clearBuildDirectory(config);
            await createBuildDirectory(config);

            // ----------------------------------------------------

            await buildRendererApp(config);

            // ----------------------------------------------------

            await buildMainApp(config);

            // ----------------------------------------------------

            await buildPreloadApp(config);

            // ----------------------------------------------------

            const spawnOptions: SpawnSyncOptions = {
                cwd: rootPath,
                stdio: 'inherit',
            };

            logStep('Packaging application');

            const result = spawnSync('electron-builder', builderArgs, spawnOptions);

            if (result.error) {
                throw result.error;
            }

            if (result.status !== 0) {
                throw new Error(`electron-builder exited with status ${result.status}.`);
            }

            logSuccess('Build complete');
        },
    });
}
