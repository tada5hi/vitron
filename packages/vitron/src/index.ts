#!/usr/bin/env node

import yargs from 'yargs';
import {
    BuildCommand,
    DevCommand,
    InitCommand,
    exitOnFailure,
} from './cli';

// eslint-disable-next-line @typescript-eslint/no-unused-expressions
yargs(process.argv.slice(2))
    .scriptName('vitron')
    .usage('Usage: $0 <command> [options]')
    .demandCommand(1)
    .command(exitOnFailure(new BuildCommand()))
    .command(exitOnFailure(new DevCommand()))
    .command(exitOnFailure(new InitCommand()))
    .strict()
    .alias('v', 'version')
    .help('h')
    .alias('h', 'help')
    .argv;
