import { execFile } from 'node:child_process';
import {
    afterEach,
    beforeEach,
    expect,
    it,
    vi,
} from 'vitest';
import { terminateOrphans } from '../../../src/apps/renderer/orphans';

vi.mock('node:child_process', () => ({ execFile: vi.fn() }));

const LAUNCHER = {
    pid: 100, 
    startedAt: 1000, 
    exitedAt: 2000, 
};

let alive: Set<number>;

function snapshot(...processes: [pid: number, parentPid: number, createdAt: number][]) {
    alive = new Set(processes.map(([pid]) => pid));
    answer(null, JSON.stringify(processes.map(([pid, parentPid, createdAt]) => ({
        pid, 
        parentPid, 
        createdAt, 
    }))));
}

function answer(error: Error | null, stdout: string) {
    vi.mocked(execFile).mockImplementation((...args: any[]) => {
        args.at(-1)(error, stdout, '');

        return {} as any;
    });
}

function killed() {
    return vi.mocked(process.kill).mock.calls.filter(([, signal]) => signal === 'SIGKILL').map(([pid]) => pid);
}

beforeEach(() => {
    vi.spyOn(process, 'kill').mockImplementation((pid, signal) => {
        if (!alive.has(pid)) {
            throw Object.assign(new Error('gone'), { code: 'ESRCH' });
        }

        if (signal === 'SIGKILL') {
            alive.delete(pid);
        }

        return true;
    });
});

afterEach(() => {
    vi.restoreAllMocks();
    vi.mocked(execFile).mockReset();
});

it('ends every descendant of the exited launcher', async () => {
    snapshot([12, 11, 1700], [10, 100, 1500], [11, 10, 1600], [50, 1, 1500]);

    await terminateOrphans(LAUNCHER);

    expect(killed()).toEqual([10, 11, 12]);
});

it('spares children of another process that had the launcher pid before or after it', async () => {
    snapshot([10, 100, 999], [11, 100, 2001], [12, 10, 1500], [13, 11, 2500]);

    await terminateOrphans(LAUNCHER);

    expect(killed()).toEqual([]);
});

it('spares a process that is older than the parent its pid points to', async () => {
    snapshot([10, 100, 1500], [11, 10, 1400], [12, 11, 1600]);

    await terminateOrphans(LAUNCHER);

    expect(killed()).toEqual([10]);
});

it('spares the descendants of a process that reused the launcher pid', async () => {
    snapshot([100, 1, 3000], [10, 100, 3500], [11, 100, 1500]);

    await terminateOrphans(LAUNCHER);

    expect(killed()).toEqual([11]);
});

it('accepts a descendant that ended after the snapshot', async () => {
    snapshot([10, 100, 1500], [11, 10, 1600]);
    alive.delete(10);

    await terminateOrphans(LAUNCHER);

    expect(killed()).toEqual([10, 11]);
});

it('ends the remaining descendants before it reports a failed kill', async () => {
    snapshot([10, 100, 1500], [11, 100, 1600]);

    const denied = Object.assign(new Error('denied'), { code: 'EPERM' });
    const kill = vi.mocked(process.kill).getMockImplementation()!;

    vi.mocked(process.kill).mockImplementation((pid, signal) => {
        if (pid === 10) {
            throw denied;
        }

        return kill(pid, signal);
    });

    await expect(terminateOrphans(LAUNCHER)).rejects.toMatchObject({ errors: [denied] });
    expect(alive.has(11)).toBe(false);
});

it('resolves only after Windows reports the killed descendants as ended', async () => {
    snapshot([10, 100, 1500], [11, 10, 1600]);

    const callbacks: ((error: Error | null, stdout: string) => void)[] = [];
    const answerSnapshot = vi.mocked(execFile).getMockImplementation()!;

    vi.mocked(execFile).mockImplementationOnce(answerSnapshot).mockImplementationOnce((...args: any[]) => {
        callbacks.push(args.at(-1));

        return {} as any;
    });

    let ended = false;
    const termination = terminateOrphans(LAUNCHER).then(() => {
        ended = true;
    });

    await vi.waitFor(() => expect(callbacks).toHaveLength(1));
    expect(killed()).toEqual([10, 11]);
    expect(vi.mocked(execFile).mock.calls[1][1]!.at(-1)).toContain('Get-Process -Id 10,11 ');
    expect(ended).toBe(false);

    callbacks[0](null, '');
    await termination;
});

it('does not wait when nothing was left behind', async () => {
    snapshot([10, 1, 1500]);

    await terminateOrphans(LAUNCHER);

    expect(execFile).toHaveBeenCalledOnce();
});

it('rejects when a killed descendant does not end', async () => {
    snapshot([10, 100, 1500]);

    const timeout = new Error('did not stop in the specified time-out');
    const answerSnapshot = vi.mocked(execFile).getMockImplementation()!;

    vi.mocked(execFile).mockImplementationOnce(answerSnapshot);
    answer(timeout, '');

    await expect(terminateOrphans(LAUNCHER)).rejects.toMatchObject({ errors: [timeout] });
});

it('rejects when the process snapshot fails', async () => {
    const cause = new Error('powershell.exe ENOENT');

    answer(cause, '');

    await expect(terminateOrphans(LAUNCHER)).rejects.toMatchObject({
        message: expect.stringContaining('launcher 100'),
        cause,
    });
    expect(killed()).toEqual([]);
});

it('rejects an unreadable process snapshot', async () => {
    answer(null, '');

    await expect(terminateOrphans(LAUNCHER)).rejects.toThrow('launcher 100');
    expect(killed()).toEqual([]);
});
