#!/usr/bin/env node
import { Command } from 'commander';
import chalk from 'chalk';
import { generateHook } from './commands/hook.js';
import { generateStore } from './commands/store.js';
import { generateApi } from './commands/api.js';
import { generateTest } from './commands/test.js';
import { generateContext } from './commands/context.js';
import { generateLayout } from './commands/layout.js';
import { generateModel } from './commands/model.js';
const program = new Command();
program
    .name('devforge-plus')
    .description('Extension pack for DevForge CLI - adds hook, api, test, store, model, layout, and context generators')
    .version('1.0.0');
// Hook generator
program
    .command('hook <name>')
    .alias('h')
    .description('Generate a custom React hook')
    .option('--state', 'Include useState pattern (default)')
    .option('--effect', 'Include useEffect pattern')
    .option('--callback', 'Include useCallback pattern')
    .option('--memo', 'Include useMemo pattern')
    .option('--reducer', 'Include useReducer pattern')
    .option('--async', 'Generate async data fetching hook')
    .option('--dir <path>', 'Custom output directory')
    .option('--force', 'Overwrite existing files')
    .action(generateHook);
// Store generator (Zustand)
program
    .command('store <name>')
    .alias('s')
    .description('Generate a Zustand store')
    .option('--persist', 'Include localStorage persistence')
    .option('--devtools', 'Include Redux DevTools integration')
    .option('--immer', 'Use immer for immutable updates')
    .option('--slice', 'Generate as composable slice')
    .option('--dir <path>', 'Custom output directory')
    .option('--force', 'Overwrite existing files')
    .action(generateStore);
// API route generator
program
    .command('api <name>')
    .alias('a')
    .description('Generate an API route')
    .option('--method <method>', 'HTTP method (GET, POST, etc.)', 'GET')
    .option('--crud', 'Generate full CRUD endpoints')
    .option('--trpc', 'Generate tRPC router instead')
    .option('--express', 'Generate Express router')
    .option('--dir <path>', 'Custom output directory')
    .option('--force', 'Overwrite existing files')
    .action(generateApi);
// Test generator
program
    .command('test <name>')
    .alias('t')
    .description('Generate test file')
    .option('--hook', 'Generate hook test')
    .option('--store', 'Generate store test')
    .option('--api', 'Generate API test')
    .option('--e2e', 'Generate Playwright E2E test')
    .option('--coverage', 'Show coverage command')
    .option('--dir <path>', 'Custom output directory')
    .option('--force', 'Overwrite existing files')
    .action(generateTest);
// Context generator
program
    .command('context <name>')
    .alias('ctx')
    .description('Generate React context with provider')
    .option('--reducer', 'Use useReducer pattern')
    .option('--dir <path>', 'Custom output directory')
    .option('--force', 'Overwrite existing files')
    .action(generateContext);
// Layout generator
program
    .command('layout <name>')
    .alias('l')
    .description('Generate layout component')
    .option('--sidebar', 'Include collapsible sidebar')
    .option('--header', 'Include header (default: true)')
    .option('--no-header', 'Exclude header')
    .option('--footer', 'Include footer (default: true)')
    .option('--no-footer', 'Exclude footer')
    .option('--auth', 'Generate auth layout (login/signup)')
    .option('--dashboard', 'Generate dashboard layout')
    .option('--dir <path>', 'Custom output directory')
    .option('--force', 'Overwrite existing files')
    .action(generateLayout);
// Model generator
program
    .command('model <name>')
    .alias('m')
    .description('Generate TypeScript model/schema')
    .option('--supabase', 'Generate Supabase-compatible model (default)')
    .option('--prisma', 'Generate Prisma model helpers')
    .option('--drizzle', 'Generate Drizzle ORM schema')
    .option('--validation', 'Include Zod validation schemas')
    .option('--dir <path>', 'Custom output directory')
    .option('--force', 'Overwrite existing files')
    .action(generateModel);
// List command
program
    .command('list')
    .alias('ls')
    .description('List all available generators')
    .action(() => {
    console.log(chalk.bold('\n⚡ DevForge Plus - Available Generators\n'));
    console.log(chalk.cyan('  hook <name>    ') + chalk.dim('(h)') + '   Generate custom React hook');
    console.log(chalk.dim('                       --state, --effect, --callback, --memo, --reducer, --async'));
    console.log(chalk.cyan('  store <name>   ') + chalk.dim('(s)') + '   Generate Zustand store');
    console.log(chalk.dim('                       --persist, --devtools, --immer, --slice'));
    console.log(chalk.cyan('  api <name>     ') + chalk.dim('(a)') + '   Generate API route');
    console.log(chalk.dim('                       --method, --crud, --trpc, --express'));
    console.log(chalk.cyan('  test <name>    ') + chalk.dim('(t)') + '   Generate test file');
    console.log(chalk.dim('                       --hook, --store, --api, --e2e'));
    console.log(chalk.cyan('  context <name> ') + chalk.dim('(ctx)') + ' Generate React context');
    console.log(chalk.dim('                       --reducer'));
    console.log(chalk.cyan('  layout <name>  ') + chalk.dim('(l)') + '   Generate layout component');
    console.log(chalk.dim('                       --sidebar, --auth, --dashboard'));
    console.log(chalk.cyan('  model <name>   ') + chalk.dim('(m)') + '   Generate TypeScript model');
    console.log(chalk.dim('                       --supabase, --prisma, --drizzle, --validation'));
    console.log('\n' + chalk.dim('Use --help with any command for more options.'));
    console.log(chalk.dim('All commands support --dir <path> and --force options.\n'));
});
// Examples command
program
    .command('examples')
    .description('Show usage examples')
    .action(() => {
    console.log(chalk.bold('\n📚 DevForge Plus - Examples\n'));
    console.log(chalk.yellow('# Generate a custom hook with async data fetching:'));
    console.log(chalk.cyan('devforge-plus hook useProducts --async\n'));
    console.log(chalk.yellow('# Generate a Zustand store with persistence:'));
    console.log(chalk.cyan('devforge-plus store cart --persist --devtools\n'));
    console.log(chalk.yellow('# Generate full CRUD API routes:'));
    console.log(chalk.cyan('devforge-plus api products --crud\n'));
    console.log(chalk.yellow('# Generate tests for a component:'));
    console.log(chalk.cyan('devforge-plus test Button\n'));
    console.log(chalk.yellow('# Generate a dashboard layout:'));
    console.log(chalk.cyan('devforge-plus layout admin --dashboard\n'));
    console.log(chalk.yellow('# Generate a Supabase model with validation:'));
    console.log(chalk.cyan('devforge-plus model Product --validation\n'));
    console.log(chalk.yellow('# Generate React context with reducer pattern:'));
    console.log(chalk.cyan('devforge-plus context Theme --reducer\n'));
});
program.parse();
//# sourceMappingURL=cli.js.map