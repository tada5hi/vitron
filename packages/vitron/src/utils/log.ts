/*
 * Copyright (c) 2026.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

/* eslint-disable no-console */
import process from 'node:process';
import { inspect } from 'node:util';
import pc from 'picocolors';

// picocolors only looks at stdout, so a redirected stderr would otherwise receive escape codes.
const hasErrorColors = pc.isColorSupported && !!process.stderr.isTTY;
const errorColors = pc.createColors(hasErrorColors);

export function logStep(message: string) : void {
    console.log(`${pc.cyan('vitron')} ${message}`);
}

export function logSuccess(message: string) : void {
    console.log(`${pc.cyan('vitron')} ${pc.green(message)}`);
}

export function logWarning(message: string) : void {
    console.warn(`${errorColors.yellow('warning')} ${message}`);
}

export function formatError(error: unknown) : string {
    return `${errorColors.red('error')} ${inspect(error, { colors: hasErrorColors })}`;
}
