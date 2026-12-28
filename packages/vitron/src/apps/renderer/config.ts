/*
 * Copyright (c) 2022-2023.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

import path from 'node:path';
import { read } from 'locter';
import type { InlineConfig } from 'vite';
import type { Config } from '../../config';
import { EnvironmentName } from '../../constants';
import { getElectronDependencies, getElectronRendererDependencies } from '../../utils';
import { AppName } from '../constants';
import { getAppDestinationDirectoryPath, getAppDirectoryPath } from '../utils';
import { applyConfigHook } from '../utils/config-hook';

export async function buildRendererConfig(
    config: Config,
    env: `${EnvironmentName}`,
) : Promise<InlineConfig> {
    const packageJson = await read(path.join(config.get('rootPath'), 'package.json'));

    const dependencies : string[] = Object.keys(packageJson.dependencies || {});
    const peerDependencies : string[] = Object.keys(packageJson.peerDependencies || {});

    const inlineConfig : InlineConfig = {
        mode: env || config.get('env'),
        root: getAppDirectoryPath(config, AppName.RENDERER),
        build: {
            emptyOutDir: false,
            outDir: getAppDestinationDirectoryPath(config, AppName.RENDERER),
            rolldownOptions: {
                external: [
                    ...dependencies,
                    ...peerDependencies,

                    ...getElectronDependencies(),
                    ...getElectronRendererDependencies(),
                ],
            },
        },
    };

    if (inlineConfig.mode === EnvironmentName.DEVELOPMENT) {
        // Electron loads the configured port, so moving to another one would show it a foreign page.
        inlineConfig.server = { strictPort: true };
        // Vite enables this by itself only when it detects a coding agent. An inline value would override the renderer's own Vite config.
        inlineConfig.plugins = [{
            name: 'vitron:forward-console',
            config: ({ server }) => ({ server: { forwardConsole: server?.forwardConsole ?? true } }),
        }];
    }

    return applyConfigHook(inlineConfig, config.get('rendererConfig'));
}
