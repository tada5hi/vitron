/*
 * Copyright (c) 2023.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

import type { SpawnSyncOptions } from 'node:child_process';
import path from 'node:path';
import { defineCommand } from 'citty';
import { spawnSync } from 'cross-spawn';
import { buildMainApp } from '../apps/main';
import { buildPreloadApp } from '../apps/preload';
import { clearBuildDirectory, createBuildDirectory } from '../apps/utils';
import { createConfig } from '../config';
import { EnvironmentName } from '../constants';
import { buildRendererApp } from '../apps/renderer';
import { logStep, logSuccess } from '../utils';

export function defineBuildCommand() {
    return defineCommand({
        meta: {
            name: 'build',
            description: 'Build application for production.',
        },
        args: {
            root: {
                type: 'string',
                alias: 'r',
                default: process.cwd(),
                description: 'Path to your project root directory.',
            },
            flags: {
                type: 'string',
                alias: 'f',
                description: 'Comma-separated platforms and architectures to build for: all, mac, win, linux, ia32, x64, armv7l, arm64.',
            },
            config: {
                type: 'string',
                alias: 'c',
                default: 'electron-builder.yml',
                description: 'Name of the electron-builder configuration file.',
            },
        },
        async run({ args }) {
            const builderArgs : string[] = [];

            // Project directory
            const rootPath = path.resolve(args.root || process.cwd());

            builderArgs.push(...['--project', rootPath]);

            // Config
            const config = await createConfig(rootPath);

            config.env = EnvironmentName.PRODUCTION;

            const configFileName = args.config || 'electron-builder.yml';

            builderArgs.push(...['--config', configFileName]);

            // Flags
            const flagsMapped = args.flags ? args.flags.split(',').map((flag) => `--${flag.trim()}`) : [];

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
