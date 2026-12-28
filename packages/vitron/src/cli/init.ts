/*
 * Copyright (c) 2021-2023.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

import path from 'node:path';
import fs from 'node:fs';
import { defineCommand } from 'citty';
import { createConfig, findConfigFiles } from '../config';
import { ASSETS_PATH } from '../constants';
import { ensureDirectoryExists, logStep, logSuccess } from '../utils';
import { assertArgs } from './args';

const CONFIG_TEMPLATE = 'vitron.config.mjs';

// npm leaves .gitignore files out of published packages, so the template is stored without the dot.
const TARGET_NAMES: Record<string, string> = { gitignore: '.gitignore' };

/**
 * Let the scaffolded project depend on the release that created it.
 */
async function pinVitronVersion(content: string) : Promise<string> {
    const manifest = JSON.parse(await fs.promises.readFile(path.join(ASSETS_PATH, '..', 'package.json'), 'utf-8'));
    const template = JSON.parse(content);

    template.devDependencies.vitron = `^${manifest.version}`;

    return `${JSON.stringify(template, null, 4)}\n`;
}

async function getFiles(dir: string, relativePath = '') : Promise<string[]> {
    const direntMany = await fs.promises.readdir(dir, { withFileTypes: true });

    let files : string[] = [];


    for (const dirent of direntMany) {
        if (dirent.isDirectory()) {
            files = [
                ...files,
                ...(await getFiles(path.resolve(dir, dirent.name), path.join(relativePath, dirent.name))),
            ];
        } else {
            files.push(path.join(relativePath, dirent.name));
        }
    }

    return files;
}

const ARGS = {
    root: {
        type: 'string',
        alias: 'r',
        default: process.cwd(),
        description: 'Path to your project root directory.',
    },
} as const;

export function defineInitCommand() {
    return defineCommand({
        meta: {
            name: 'init',
            description: 'Init the application file structure.',
        },
        args: ARGS,
        async run({ args, rawArgs }) {
            assertArgs(rawArgs, ARGS);

            // Project directory
            let baseDirectoryPath = args.root || process.cwd();

            if (!path.isAbsolute(baseDirectoryPath)) {
                baseDirectoryPath = path.join(process.cwd(), args.root);
            }

            // Config
            const config = await createConfig(baseDirectoryPath);

            const tplPath: string = path.join(ASSETS_PATH, 'templates');

            const templateFiles = await getFiles(tplPath);

            // All config files are merged, so a second one would override the settings of the project.
            const hasConfigFile = (await findConfigFiles(baseDirectoryPath)).length > 0;

            for (const templateFile of templateFiles) {
                if (templateFile === CONFIG_TEMPLATE && hasConfigFile) {
                    logStep('Kept the existing vitron.config file');

                    continue;
                }

                const sourceFilePath = path.join(tplPath, templateFile);
                const targetFile = TARGET_NAMES[templateFile] ?? templateFile;

                const destinationFilePath = path.join(
                    config.rootPath,
                    targetFile,
                );

                const destinationDirectoryPath = path.dirname(destinationFilePath);

                await ensureDirectoryExists(destinationDirectoryPath);

                try {
                    await fs.promises.access(destinationFilePath, fs.constants.F_OK | fs.constants.R_OK);
                    logStep(`Kept ${targetFile}`);
                } catch {
                    const content = await fs.promises.readFile(
                        path.join(sourceFilePath),
                        { encoding: 'utf-8' },
                    );

                    await fs.promises.writeFile(
                        destinationFilePath,
                        templateFile === 'package.json' ? await pinVitronVersion(content) : content,
                        { encoding: 'utf-8' },
                    );
                    logSuccess(`Created ${targetFile}`);
                }
            }

            logStep('Next steps: npm install, then npm run dev');
        },
    });
}
