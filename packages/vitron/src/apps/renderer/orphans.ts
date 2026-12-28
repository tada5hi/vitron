/*
 * Copyright (c) 2026.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

import { execFile } from 'node:child_process';
import process from 'node:process';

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

function runPowerShell(command: string) : Promise<string> {
    return new Promise((resolve, reject) => {
        execFile('powershell.exe', [
            '-NoProfile',
            '-NonInteractive',
            '-Command',
            `$ErrorActionPreference = 'Stop'\n${command}`,
        ], {
            timeout: 15_000,
            maxBuffer: 16 * 1024 * 1024,
            windowsHide: true,
        }, (error, stdout) => (error ? reject(error) : resolve(stdout)));
    });
}

async function listProcesses() : Promise<ProcessInfo[]> {
    return JSON.parse(await runPowerShell(SNAPSHOT_COMMAND));
}

// A terminated process has an exit code before Windows closes its sockets, so `process.kill(pid, 0)` reports the end too early.
async function waitForEnd(pids: number[]) : Promise<void> {
    await runPowerShell(`Get-Process -Id ${pids.join(',')} -ErrorAction SilentlyContinue | Wait-Process -Timeout 5\nexit 0`);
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

function killPid(pid: number) : void {
    try {
        process.kill(pid, 'SIGKILL');
    } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== 'ESRCH') {
            throw error;
        }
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

    const descendants = findDescendants(processes, launcher);

    if (descendants.length === 0) {
        return;
    }

    const errors: Error[] = [];

    for (const pid of descendants) {
        try {
            killPid(pid);
        } catch (error) {
            errors.push(error as Error);
        }
    }

    try {
        await waitForEnd(descendants);
    } catch (error) {
        errors.push(error as Error);
    }

    if (errors.length > 0) {
        throw new AggregateError(errors, `Could not end every renderer process left by launcher ${launcher.pid}: ${errors.map((error) => error.message).join(' ')}`);
    }
}
