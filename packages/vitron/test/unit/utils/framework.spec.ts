import {
    mkdir,
    mkdtemp,
    rm,
    writeFile,
} from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import {
    afterEach,
    beforeEach,
    expect,
    it,
} from 'vitest';
import { detectFrameworkSync } from '../../../src/utils';

let root: string;

beforeEach(async () => {
    root = await mkdtemp(path.join(tmpdir(), 'vitron-framework-'));
});

afterEach(() => rm(root, { recursive: true, force: true }));

async function declareNuxt(range: string, installed?: string) {
    await writeFile(path.join(root, 'package.json'), JSON.stringify({ devDependencies: { nuxt: range } }));

    if (!installed) {
        return;
    }

    await mkdir(path.join(root, 'node_modules/nuxt'), { recursive: true });
    await writeFile(path.join(root, 'node_modules/nuxt/package.json'), JSON.stringify({ name: 'nuxt', version: installed }));
}

it.each(['latest', '^4', '~4.1.0', '4.x', '>=3', 'catalog:', '^4.1.0'])('detects the installed Nuxt version for the range %s', async (range) => {
    await declareNuxt(range, '4.2.1');

    expect(detectFrameworkSync(root)).toEqual({ name: 'nuxt', version: '4.2.1' });
});

it('falls back to the declared Nuxt version when it is not installed', async () => {
    await declareNuxt('^3.5.2');

    expect(detectFrameworkSync(root)).toEqual({ name: 'nuxt', version: '3.5.2' });
});
