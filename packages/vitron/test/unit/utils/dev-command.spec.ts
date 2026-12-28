import { runCommand } from 'citty';
import {
    afterEach,
    beforeEach,
    expect,
    it,
    vi,
} from 'vitest';
import { defineDevCommand } from '../../../src/cli/dev';
import { createConfig } from '../../../src/config';
import type * as configModule from '../../../src/config';

const { runDevelopmentSession } = vi.hoisted(() => ({ runDevelopmentSession: vi.fn() }));

vi.mock('../../../src/apps/dev', () => ({ runDevelopmentSession }));
vi.mock('../../../src/config', async (importOriginal) => ({
    ...await importOriginal<typeof configModule>(),
    createConfig: vi.fn(async () => ({})),
}));

beforeEach(() => {
    vi.spyOn(process, 'exit').mockImplementation((() => undefined) as any);
});

afterEach(() => {
    runDevelopmentSession.mockReset();
    vi.restoreAllMocks();
});

it.each(['SIGINT', 'SIGTERM', 'SIGHUP', 'SIGQUIT'] as const)('aborts the session on %s and removes its handler afterwards', async (signal) => {
    const before = process.listenerCount(signal);
    let release!: () => void;

    runDevelopmentSession.mockImplementationOnce(() => new Promise<void>((resolve) => {
        release = resolve;
    }));

    const running = runCommand(defineDevCommand(), { rawArgs: ['--root', '/project'] });

    await vi.waitFor(() => expect(runDevelopmentSession).toHaveBeenCalled());

    const session: AbortSignal = runDevelopmentSession.mock.calls[0][2];

    expect(process.listenerCount(signal)).toBe(before + 1);

    // Calling the handler directly keeps the signal away from anything else listening in this worker.
    (process.listeners(signal).at(-1) as () => void)();
    expect(session.aborted).toBe(true);

    release();
    await running;

    expect(process.listenerCount(signal)).toBe(before);
});

it('uses --port', async () => {
    const config = {};

    vi.mocked(createConfig).mockResolvedValueOnce(config as any);
    runDevelopmentSession.mockResolvedValueOnce(undefined);

    await runCommand(defineDevCommand(), { rawArgs: ['--root', '/project', '--port', '4000'] });

    expect(config).toMatchObject({ port: 4000 });
});

it.each(['abc', '4000.5', '0x1F90', '0', '65536'])('rejects --port %s without starting a session', async (port) => {
    await expect(runCommand(defineDevCommand(), { rawArgs: ['--root', '/project', '--port', port] })).rejects.toThrow('Invalid port');
    expect(runDevelopmentSession).not.toHaveBeenCalled();
    expect(process.exit).not.toHaveBeenCalled();
});
