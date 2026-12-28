/*
 * Copyright (c) 2026.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

/* eslint-disable no-console */
import process from 'node:process';
import { inspect, stripVTControlCharacters } from 'node:util';
import pc from 'picocolors';

// picocolors enables colors for CI and Windows even when a stream is redirected, and never looks at stderr.
const colors = pc.createColors(pc.isColorSupported && !!process.stdout.isTTY);
const hasErrorColors = pc.isColorSupported && !!process.stderr.isTTY;
const errorColors = pc.createColors(hasErrorColors);

export function logStep(message: string) : void {
    console.log(`${colors.cyan('vitron')} ${message}`);
}

export function logSuccess(message: string) : void {
    console.log(`${colors.cyan('vitron')} ${colors.green(message)}`);
}

export function logWarning(message: string) : void {
    console.warn(`${errorColors.yellow('warning')} ${message}`);
}

// citty colors the usage text without looking at the stream.
export function logUsage(usage: string) : void {
    console.log(process.stdout.isTTY ? usage : stripVTControlCharacters(usage));
}

export function formatError(error: unknown) : string {
    return `${errorColors.red('error')} ${inspect(error, { colors: hasErrorColors })}`;
}
