import {
    mkdir,
    mkdtemp,
    readdir,
    rm,
    symlink,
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
import {
    clearBuildDirectory,
    createBuildDirectory,
    getAppDestinationDirectoryPath,
} from '../../../src/apps/utils';
import { buildConfig } from '../../../src/config';

let parent: string;
let root: string;

beforeEach(async () => {
    parent = await mkdtemp(path.join(tmpdir(), 'vitron-build-directory-'));
    root = path.join(parent, 'app');

    for (const directory of ['app/src/main', 'app/src/renderer', 'app/.vitron/main', 'sibling']) {
        await mkdir(path.join(parent, directory), { recursive: true });
        await writeFile(path.join(parent, directory, 'file.txt'), 'content');
    }
});

afterEach(() => rm(parent, { recursive: true, force: true }));

async function listFiles() {
    return (await readdir(parent, { recursive: true })).sort();
}

it('removes output of an earlier build', async () => {
    const config = buildConfig({ rootPath: root });

    await clearBuildDirectory(config);
    await createBuildDirectory(config);

    expect(await readdir(path.join(root, '.vitron'))).toEqual([]);
    expect(await readdir(path.join(root, 'src/main'))).toEqual(['file.txt']);
});

it('keeps files Vitron did not generate, such as electron-builder icons', async () => {
    await writeFile(path.join(root, '.vitron/icon.png'), 'icon');

    await clearBuildDirectory(buildConfig({ rootPath: root }));

    expect(await readdir(path.join(root, '.vitron'))).toEqual(['icon.png']);
});

it('accepts a build directory that does not exist yet', async () => {
    await expect(clearBuildDirectory(buildConfig({ rootPath: root, buildDirectory: 'out/desktop' }))).resolves.toBeUndefined();
});

it.each(['', '.', '..', '../sibling', 'src', 'src/main', '.vitron/../src'])('refuses to clear %j', async (buildDirectory) => {
    const before = await listFiles();

    await expect(clearBuildDirectory(buildConfig({ rootPath: root, buildDirectory }))).rejects.toThrow('buildDirectory');
    expect(await listFiles()).toEqual(before);
});

it('refuses a build directory inside a source directory', async () => {
    await mkdir(path.join(root, 'src/app/main'), { recursive: true });
    await writeFile(path.join(root, 'src/app/main/page.ts'), 'source');

    const before = await listFiles();

    await expect(clearBuildDirectory(buildConfig({
        rootPath: root, 
        rendererDirectory: 'src', 
        buildDirectory: 'src/app', 
    }))).rejects.toThrow('buildDirectory');
    expect(await listFiles()).toEqual(before);
});

it('accepts the project root as a source directory', async () => {
    await clearBuildDirectory(buildConfig({ rootPath: root, rendererDirectory: '.' }));

    expect(await readdir(path.join(root, '.vitron'))).toEqual([]);
});

it('refuses to clear a link to the source directory', async () => {
    await symlink(path.join(root, 'src'), path.join(root, 'linked'), 'junction');

    const before = await listFiles();

    await expect(clearBuildDirectory(buildConfig({ rootPath: root, buildDirectory: 'linked' }))).rejects.toThrow('buildDirectory');
    expect(await listFiles()).toEqual(before);
});

it('uses an absolute build directory inside a linked project as given', async () => {
    const linkedRoot = path.join(parent, 'linked-app');

    await symlink(root, linkedRoot, 'junction');

    const buildDirectory = path.join(root, 'out');
    const config = buildConfig({ rootPath: linkedRoot, buildDirectory });

    await clearBuildDirectory(config);

    expect(getAppDestinationDirectoryPath(config, 'main')).toBe(path.join(buildDirectory, 'main'));
});
