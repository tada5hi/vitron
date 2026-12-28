/*
 * Copyright (c) 2026.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

import { execFile } from 'node:child_process';
import process from 'node:process';
import { setTimeout as delay } from 'node:timers/promises';

type ExitedLauncher = {
    pid: number,
    startedAt: number,
    exitedAt: number,
};

type ProcessInfo = {
    pid: number,
    parentPid: number,
    createdAt: number,
};

const SNAPSHOT_COMMAND = `
$ErrorActionPreference = 'Stop'
Get-CimInstance Win32_Process -Property ProcessId, ParentProcessId, CreationDate |
    Where-Object { $_.CreationDate } |
    ForEach-Object {
        [pscustomobject]@{
            pid = $_.ProcessId
            parentPid = $_.ParentProcessId
            createdAt = ([DateTimeOffset] $_.CreationDate).ToUnixTimeMilliseconds()
        }
    } |
    ConvertTo-Json -Compress
`;

function listProcesses() : Promise<ProcessInfo[]> {
    return new Promise((resolve, reject) => {
        execFile('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', SNAPSHOT_COMMAND], {
            timeout: 15_000,
            maxBuffer: 16 * 1024 * 1024,
            windowsHide: true,
        }, (error, stdout) => {
            if (error) {
                reject(error);

                return;
            }

            try {
                resolve(JSON.parse(stdout));
            } catch (parseError) {
                reject(parseError);
            }
        });
    });
}

// Windows reuses pids, so a parent pid alone does not prove ancestry: the creation time must fit the parent's lifetime.
function findDescendants(processes: ProcessInfo[], launcher: ExitedLauncher) : number[] {
    const descendants = new Set(processes.filter(({ parentPid, createdAt }) => parentPid === launcher.pid &&
        createdAt >= launcher.startedAt &&
        createdAt <= launcher.exitedAt));

    // A set also iterates the entries added on the way, which walks the tree from parents to children.
    for (const parent of descendants) {
        for (const child of processes) {
            if (child.parentPid === parent.pid && child.createdAt >= parent.createdAt) {
                descendants.add(child);
            }
        }
    }

    return [...descendants].map(({ pid }) => pid);
}

function signalProcess(pid: number, signal: NodeJS.Signals | 0) : boolean {
    try {
        return process.kill(pid, signal);
    } catch (error) {
        if ((error as NodeJS.ErrnoException).code === 'ESRCH') {
            return false;
        }

        throw error;
    }
}

async function endProcess(pid: number) : Promise<void> {
    signalProcess(pid, 'SIGKILL');

    const deadline = Date.now() + 5000;

    while (signalProcess(pid, 0)) {
        if (Date.now() >= deadline) {
            throw new Error(`The renderer process ${pid} did not end.`);
        }

        await delay(50);
    }
}

/**
 * End the processes that an exited launcher left behind on Windows, which has no process group to signal.
 * Windows keeps the parent pid of an orphan, so its descendants stay attributable while every process between them lives.
 */
export async function terminateOrphans(launcher: ExitedLauncher) : Promise<void> {
    const processes = await listProcesses().catch((cause) => {
        throw new Error(`Could not look for renderer processes left by launcher ${launcher.pid}.`, { cause });
    });

    const results = await Promise.allSettled(findDescendants(processes, launcher).map(endProcess));
    const errors = results.flatMap((result) => (result.status === 'rejected' ? [result.reason] : []));

    if (errors.length > 0) {
        throw new AggregateError(errors, `Could not end every renderer process left by launcher ${launcher.pid}: ${errors.map((error) => error.message).join(' ')}`);
    }
}
