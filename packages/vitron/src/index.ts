#!/usr/bin/env node

import fs from 'node:fs';
import path from 'node:path';
import { defineCommand, renderUsage, runMain } from 'citty';
import {
    defineBuildCommand,
    defineDevCommand,
    defineInitCommand,
    exitOnFailure,
} from './cli';
import { ASSETS_PATH } from './constants';
import { logUsage } from './utils';

const manifest = JSON.parse(await fs.promises.readFile(path.join(ASSETS_PATH, '..', 'package.json'), 'utf-8'));

runMain(defineCommand({
    meta: {
        name: 'vitron',
        version: manifest.version,
        description: 'Develop and build Electron applications with Vite.',
    },
    subCommands: {
        build: exitOnFailure(defineBuildCommand()),
        dev: exitOnFailure(defineDevCommand()),
        init: exitOnFailure(defineInitCommand()),
    },
}), { showUsage: async (command, parent) => logUsage(await renderUsage(command, parent)) });
