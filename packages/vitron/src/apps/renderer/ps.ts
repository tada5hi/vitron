/*
 * Copyright (c) 2021-2023.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

import { spawn as spawnShell } from 'node:child_process';
import type { ChildProcess, SpawnOptions } from 'node:child_process';
import process from 'node:process';
import { spawn } from 'cross-spawn';
import semver from 'semver';
import type { Config } from '../../config';
import { Framework, isPackageInfo } from '../../utils';
import type { PackageInfo } from '../../utils';

export function spawnRendererProcess(
    config: Config,
) : ChildProcess | undefined {
    const execOptions: SpawnOptions = {
        cwd: config.get('rootPath'),
        stdio: 'inherit',
        detached: process.platform !== 'win32',
    };

    const command = config.get('rendererDevCommand');

    if (command) {
        // cross-spawn reads a shell run without a resolved file as a missing command and turns exit status 1 into ENOENT on Windows.
        return spawnShell(command(config.get()), {
            shell: true,
            cwd: config.get('rootPath'),
            stdio: 'inherit',
            detached: process.platform !== 'win32',
        });
    }

    const framework = config.get('framework') as PackageInfo;

    if (isPackageInfo(framework)) {
        switch (framework.name) {
            case Framework.NUXT: {
                if (semver.gte(framework.version, '3.0.0')) {
                    return spawn('nuxi', ['dev', config.get('rendererDirectory'), '-p', config.get('port').toString()], execOptions);
                }

                return spawn('nuxt', ['-p', config.get('port').toString(), config.get('rendererDirectory')], execOptions);
            }
            case Framework.NEXT: {
                return spawn('next', ['-p', config.get('port').toString(), config.get('rendererDirectory')], execOptions);
            }
        }
    }

    return undefined;
}
