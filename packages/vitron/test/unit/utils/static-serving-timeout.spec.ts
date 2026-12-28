import { once } from 'node:events';
import { request } from 'node:http';
import type { BrowserWindow } from 'electron';
import { defineCoreHandler } from 'routup';
import {
    afterEach,
    expect,
    it,
    vi,
} from 'vitest';
import { serve } from '../../../src/exports/main/module';

const { lookup } = vi.hoisted(() => ({ lookup: vi.fn(() => new Promise<Response>(() => {})) }));

const switches = vi.hoisted(() => new Map<string, string>());

vi.mock('electron', () => ({
    app: {
        isPackaged: true,
        isReady: () => false,
        getAppPath: () => '.',
        commandLine: { appendSwitch: (name: string, value: string) => switches.set(name, value), getSwitchValue: () => '' },
    },
}));
vi.mock('@routup/assets', () => ({ createHandler: () => defineCoreHandler(() => lookup()) }));

afterEach(() => {
    vi.useRealTimers();
});

it('answers 408 when an asset lookup never resolves', async () => {
    await serve({ loadURL: async () => {} } as unknown as BrowserWindow, {});

    const port = /127\.0\.0\.1:(\d+)/.exec(switches.get('host-resolver-rules')!)![1];

    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });

    const outgoing = request({
        host: '127.0.0.1', 
        port, 
        headers: { host: 'vitron.localhost' }, 
        agent: false, 
    }).end();
    const answered = once(outgoing, 'response');

    await vi.waitFor(() => expect(lookup).toHaveBeenCalled());
    await vi.advanceTimersByTimeAsync(30_000);

    const [response] = await answered;

    response.resume();
    expect(response.statusCode).toBe(408);
});
