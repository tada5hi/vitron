/*
 * Copyright (c) 2023.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

import type { UserConfig } from 'vite';
import type { EnvironmentName } from '../constants';
import type { PackageInfo } from '../utils';

/**
 * Return an object to extend the generated Vite configuration (returned values win, arrays are concatenated),
 * or assign properties on the input to replace them.
 */
export type ConfigHook = (config: UserConfig) => UserConfig | void;

export type Options = {
    /** Set by the command: `development` for `vitron dev`, otherwise `production`. */
    env: `${EnvironmentName}`,
    port: number,
    rootPath: string,

    framework?: PackageInfo,

    buildDirectory: string,

    preloadDirectory: string,
    preloadConfig?: ConfigHook,

    mainDirectory: string,
    mainConfig?: ConfigHook,

    rendererDirectory: string,
    rendererBuildDirectory: string
    rendererBuildCommand?: (options: Options) => string,
    rendererDevCommand?: (options: Options) => string,
    rendererConfig?: ConfigHook
};

export type OptionsInput = Partial<Omit<Options, 'env' | 'framework'>> & {
    framework?: PackageInfo | string
};

export type Config = Options;
