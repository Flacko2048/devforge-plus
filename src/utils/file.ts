import chalk from 'chalk';
import fs from 'fs-extra';
import path from 'path';

export interface WriteFileOptions {
  overwrite?: boolean;
  silent?: boolean;
}

export async function writeGeneratedFile(
  filePath: string,
  content: string,
  options: WriteFileOptions = {}
): Promise<boolean> {
  const { overwrite = false, silent = false } = options;
  
  if (await fs.pathExists(filePath)) {
    if (!overwrite) {
      if (!silent) {
        console.error(chalk.red(`✗ File already exists: ${filePath}`));
        console.log(chalk.dim('  Use --force to overwrite'));
      }
      return false;
    }
  }

  await fs.ensureDir(path.dirname(filePath));
  await fs.writeFile(filePath, content);
  
  if (!silent) {
    console.log(chalk.green(`✨ Created ${chalk.cyan(filePath)}`));
  }
  
  return true;
}

export async function findClosestPackageJson(startDir: string = process.cwd()): Promise<string | null> {
  let dir = startDir;
  
  while (dir !== path.parse(dir).root) {
    const pkgPath = path.join(dir, 'package.json');
    if (await fs.pathExists(pkgPath)) {
      return pkgPath;
    }
    dir = path.dirname(dir);
  }
  
  return null;
}

export async function getProjectRoot(): Promise<string> {
  const pkgPath = await findClosestPackageJson();
  return pkgPath ? path.dirname(pkgPath) : process.cwd();
}

export function resolveOutputPath(
  basePath: string,
  name: string,
  extension: string = '.tsx'
): string {
  // If name contains path separators, use as subdirectory
  if (name.includes('/')) {
    const parts = name.split('/');
    const fileName = parts.pop()!;
    return path.join(basePath, ...parts, fileName + extension);
  }
  
  return path.join(basePath, name + extension);
}
