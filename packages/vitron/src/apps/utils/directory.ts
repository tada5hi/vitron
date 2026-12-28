/*
 * Copyright (c) 2023.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

import fs from 'node:fs';
import path from 'node:path';
import type { Config } from '../../config';
import { ensureDirectoryExists, isPathInside, resolveRealPath } from '../../utils';
import { AppName } from '../constants';

export function getAppDirectoryPath(config: Config, app: `${AppName}`) {
    let directoryPath : string;

    switch (app) {
        case AppName.MAIN: {
            directoryPath = path.resolve(config.rootPath, config.mainDirectory);

            break;
        }
        case AppName.PRELOAD: {
            directoryPath = path.resolve(config.rootPath, config.preloadDirectory);

            break;
        }
        default: {
            directoryPath = path.resolve(config.rootPath, config.rendererDirectory);

            break;
        }
    }

    return directoryPath;
}

export function getAppDestinationDirectoryPath(config: Config, app: `${AppName}`) {
    return path.join(getBuildDirectoryPath(config), app);
}

export function getBuildDirectoryPath(config: Config) {
    return path.resolve(config.rootPath, config.buildDirectory);
}

export async function clearBuildDirectory(config: Config) {
    const directory = getBuildDirectoryPath(config);
    const root = resolveRealPath(config.rootPath);
    const target = resolveRealPath(directory);
    const sources = [config.mainDirectory, config.preloadDirectory, config.rendererDirectory]
        .map((source) => resolveRealPath(path.resolve(config.rootPath, source)));

    // The project root may itself be a source directory, and then always holds the build directory.
    const mixesSources = sources.some((source) => source === target ||
        isPathInside(target, source) ||
        (source !== root && isPathInside(source, target)));

    if (mixesSources || !isPathInside(root, target)) {
        throw new Error(`The buildDirectory ${directory} must be inside the project and apart from its source directories, because every build clears its output there.`);
    }

    // The directory may also hold files of the user, such as electron-builder's icons in `build`.
    for (const app of Object.values(AppName)) {
        await fs.promises.rm(path.join(directory, app), {
            recursive: true, 
            force: true, 
            maxRetries: 3, 
        });
    }
}

export async function createBuildDirectory(config: Config) {
    await ensureDirectoryExists(getBuildDirectoryPath(config));
}
