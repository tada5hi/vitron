import { get } from 'node:http';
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
    let close: (() => Promise<void>) | undefined;
    let url = '';

    await serve({
        loadURL: async (value: string) => {
            url = value;
        },
        on: (_event: string, listener: () => Promise<void>) => {
            close = listener;
        },
    } as unknown as BrowserWindow, {});

    try {
        vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });

        const status = new Promise<number | undefined>((resolve, reject) => {
            get(url, (response) => {
                response.resume();
                resolve(response.statusCode);
            }).once('error', reject);
        });

        while (lookup.mock.calls.length === 0) {
            await new Promise((resolve) => {
                setImmediate(resolve);
            });
        }

        await vi.advanceTimersByTimeAsync(30_000);

        expect(await status).toBe(408);
    } finally {
        await close?.();
    }
});
