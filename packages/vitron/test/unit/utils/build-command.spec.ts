import path from 'node:path';
import { runCommand } from 'citty';
import { expect, it, vi } from 'vitest';
import { buildMainApp } from '../../../src/apps/main';
import { buildPreloadApp } from '../../../src/apps/preload';
import { buildRendererApp } from '../../../src/apps/renderer';
import { defineBuildCommand } from '../../../src/cli/build';

const { sync } = vi.hoisted(() => ({ sync: vi.fn() }));

vi.mock('cross-spawn', () => ({ spawnSync: sync }));
vi.mock('../../../src/config', () => ({ createConfig: async () => ({}) }));
vi.mock('../../../src/apps/main', () => ({ buildMainApp: vi.fn() }));
vi.mock('../../../src/apps/preload', () => ({ buildPreloadApp: vi.fn() }));
vi.mock('../../../src/apps/renderer', () => ({ buildRendererApp: vi.fn() }));
vi.mock('../../../src/apps/utils', () => ({ clearBuildDirectory: vi.fn(), createBuildDirectory: vi.fn() }));

it('packages a relative --root from its absolute path', async () => {
    sync.mockReturnValueOnce({ status: 0 });

    await runCommand(defineBuildCommand(), { rawArgs: ['--root', 'app'] });

    const [, args, options] = sync.mock.lastCall!;

    expect(args.slice(0, 2)).toEqual(['--project', path.resolve('app')]);
    expect(options.cwd).toBe(path.resolve('app'));
});

it('propagates packaging failure instead of reporting a successful build', async () => {
    sync.mockReturnValueOnce({ status: 1 });

    await expect(runCommand(defineBuildCommand(), { rawArgs: ['--root', '.'] }))
        .rejects.toThrow('electron-builder exited with status 1.');
});

it('propagates a missing packaging executable', async () => {
    const error = new Error('electron-builder not found');

    sync.mockReturnValueOnce({ error, status: null });

    await expect(runCommand(defineBuildCommand(), { rawArgs: ['--root', '.'] })).rejects.toBe(error);
});

it('does not build main, preload or package after a renderer failure', async () => {
    const error = new Error('renderer failed');

    vi.clearAllMocks();
    vi.mocked(buildRendererApp).mockRejectedValueOnce(error);

    await expect(runCommand(defineBuildCommand(), { rawArgs: ['--root', '.'] })).rejects.toBe(error);

    expect(buildMainApp).not.toHaveBeenCalled();
    expect(buildPreloadApp).not.toHaveBeenCalled();
    expect(sync).not.toHaveBeenCalled();
});

it('passes every --flags value to the packager', async () => {
    sync.mockReturnValueOnce({ status: 0 });

    await runCommand(defineBuildCommand(), { rawArgs: ['--root', '.', '--flags', 'mac,x64'] });

    expect(sync.mock.lastCall?.[1].slice(-2)).toEqual(['--mac', '--x64']);
});
