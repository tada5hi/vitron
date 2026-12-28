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

vi.mock('electron', () => ({ app: { isPackaged: true, getAppPath: () => '.' } }));
vi.mock('@routup/assets', () => ({ createHandler: () => defineCoreHandler(() => lookup()) }));

afterEach(() => {
    vi.useRealTimers();
});

it('answers 408 when an asset lookup never resolves', async () => {
    const handle = vi.fn();

    await serve({
        loadURL: async () => {},
        webContents: { session: { protocol: { handle } } },
    } as unknown as BrowserWindow, {});

    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });

    const response: Promise<Response> = handle.mock.calls[0][1](new Request('http://vitron.localhost/'));

    await vi.waitFor(() => expect(lookup).toHaveBeenCalled());
    await vi.advanceTimersByTimeAsync(30_000);

    expect((await response).status).toBe(408);
});
