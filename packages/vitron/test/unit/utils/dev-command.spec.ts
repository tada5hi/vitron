import {
    afterEach,
    expect,
    it,
    vi,
} from 'vitest';
import { DevCommand } from '../../../src/cli/dev';
import { createConfig } from '../../../src/config';
import type * as configModule from '../../../src/config';

const { runDevelopmentSession } = vi.hoisted(() => ({ runDevelopmentSession: vi.fn() }));

vi.mock('../../../src/apps/dev', () => ({ runDevelopmentSession }));
vi.mock('../../../src/config', async (importOriginal) => ({
    ...await importOriginal<typeof configModule>(),
    createConfig: vi.fn(async () => ({ get: vi.fn(), set: vi.fn() })),
}));

afterEach(() => {
    runDevelopmentSession.mockReset();
});

it.each(['SIGINT', 'SIGTERM', 'SIGHUP', 'SIGQUIT'] as const)('aborts the session on %s and removes its handler afterwards', async (signal) => {
    const before = process.listenerCount(signal);
    let release!: () => void;

    runDevelopmentSession.mockImplementationOnce(() => new Promise<void>((resolve) => {
        release = resolve;
    }));

    const running = new DevCommand().handler({ root: '/project', port: null } as any);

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

it.each([['4000', 4000], [4000, 4000]])('uses --port %s', async (port, expected) => {
    const set = vi.fn();

    vi.mocked(createConfig).mockResolvedValueOnce({ get: vi.fn(), set } as any);
    runDevelopmentSession.mockResolvedValueOnce(undefined);

    await new DevCommand().handler({ root: '/project', port } as any);

    expect(set).toHaveBeenCalledWith('port', expected);
});

it.each(['abc', '4000abc', '4000.5', 0, 65536])('rejects --port %s without starting a session', async (port) => {
    const exit = vi.spyOn(process, 'exit').mockImplementation(() => undefined as never);
    const write = vi.spyOn(process.stderr, 'write').mockImplementation(((_chunk: string, done: () => void) => {
        done();

        return true;
    }) as any);

    try {
        await new DevCommand().handler({ root: '/project', port } as any);

        expect(exit).toHaveBeenCalledWith(1);
        expect(write.mock.calls.join('')).toContain('Invalid port');
        expect(runDevelopmentSession).not.toHaveBeenCalled();
    } finally {
        exit.mockRestore();
        write.mockRestore();
    }
});
