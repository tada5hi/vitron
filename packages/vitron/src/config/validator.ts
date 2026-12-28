/*
 * Copyright (c) 2022.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

import path from 'node:path';
import { findPackageJSON } from 'node:module';
import { inspect } from 'node:util';
import { readSync } from 'locter';
import { Container } from 'validup';
import type { ValidatorContext, ValidatorFn } from 'validup';
import { EnvironmentName } from '../constants';
import {
    Framework,
    isPackageInfo,
    isPackageNameWithVersion,
    parsePackageNameWithVersion,
    removePackageVersionCaret,
} from '../utils';
import type { PackageInfo } from '../utils';
import type { Options } from './types';
import { parsePort } from './utils/port';

function typeOf(type: 'string' | 'function') : ValidatorFn {
    return ({ value }) => {
        if (typeof value !== type) {
            throw new Error(`Expected a ${type}, received ${inspect(value)}.`);
        }

        return value;
    };
}

function validateEnv({ value }: ValidatorContext) {
    const names : unknown[] = Object.values(EnvironmentName);

    if (!names.includes(value)) {
        throw new Error(`Expected one of ${names.join(', ')}, received ${inspect(value)}.`);
    }

    return value;
}

function resolveFramework(input: unknown, rootPath: string) : unknown {
    if (typeof input !== 'string') {
        return input;
    }

    if (isPackageNameWithVersion(input)) {
        return parsePackageNameWithVersion(input);
    }

    const packageJsonPath = findPackageJSON(input, path.resolve(rootPath, 'package.json'));

    if (!packageJsonPath) {
        throw new Error(`Could not locate the framework manifest for ${input}.`);
    }

    return {
        name: input,
        version: removePackageVersionCaret(`${readSync(packageJsonPath).version}`),
    };
}

function validateFramework({ value, data }: ValidatorContext) : PackageInfo {
    const framework = resolveFramework(value, typeof data.rootPath === 'string' ? data.rootPath : '.');
    const names : string[] = Object.values(Framework);

    if (!isPackageInfo(framework) || !names.includes(framework.name)) {
        throw new Error(`Expected ${names.join(' or ')} with a version, received ${inspect(value)}.`);
    }

    return framework;
}

export class OptionsValidator extends Container<Options> {
    override initialize() {
        super.initialize();

        const optional = { optional: true };

        this.mount('env', optional, validateEnv);
        this.mount('port', optional, ({ value }) => parsePort(value));
        this.mount('rootPath', optional, typeOf('string'));
        this.mount('framework', optional, validateFramework);

        this.mount('buildDirectory', optional, typeOf('string'));
        this.mount('mainDirectory', optional, typeOf('string'));
        this.mount('preloadDirectory', optional, typeOf('string'));
        this.mount('rendererDirectory', optional, typeOf('string'));
        this.mount('rendererBuildDirectory', optional, typeOf('string'));

        this.mount('mainConfig', optional, typeOf('function'));
        this.mount('preloadConfig', optional, typeOf('function'));
        this.mount('rendererConfig', optional, typeOf('function'));
        this.mount('rendererBuildCommand', optional, typeOf('function'));
        this.mount('rendererDevCommand', optional, typeOf('function'));
    }
}
