import fs from 'fs-extra';
import path from 'path';

export interface DevForgePlusConfig {
  // Paths
  componentPath?: string;
  pagePath?: string;
  uiPath?: string;
  hookPath?: string;
  storePath?: string;
  apiPath?: string;
  contextPath?: string;
  layoutPath?: string;
  modelPath?: string;
  testPath?: string;
  
  // Test settings
  testSuffix?: string; // .test.tsx or .spec.tsx
  
  // Supabase settings
  supabase?: {
    url?: string;
    key?: string;
  };
}

const CONFIG_FILES = [
  'devforge.config.js',
  'devforge.config.cjs', 
  'devforge.config.mjs',
  'devforge-plus.config.js',
  'devforge-plus.config.cjs',
  'devforge-plus.config.mjs'
];

const DEFAULT_CONFIG: DevForgePlusConfig = {
  componentPath: 'src/components',
  pagePath: 'src/pages',
  uiPath: 'src/components/ui',
  hookPath: 'src/hooks',
  storePath: 'src/stores',
  apiPath: 'src/app/api', // Next.js app router
  contextPath: 'src/contexts',
  layoutPath: 'src/layouts',
  modelPath: 'src/models',
  testPath: '__tests__',
  testSuffix: '.test.tsx',
};

export async function loadConfig(): Promise<DevForgePlusConfig> {
  const cwd = process.cwd();

  for (const configFile of CONFIG_FILES) {
    const configPath = path.join(cwd, configFile);
    if (await fs.pathExists(configPath)) {
      try {
        const config = await import(configPath);
        return { ...DEFAULT_CONFIG, ...(config.default || config) };
      } catch (error) {
        console.warn(`Warning: Could not load ${configFile}`);
      }
    }
  }

  return DEFAULT_CONFIG;
}

export async function hasConfig(): Promise<boolean> {
  const cwd = process.cwd();
  for (const configFile of CONFIG_FILES) {
    if (await fs.pathExists(path.join(cwd, configFile))) {
      return true;
    }
  }
  return false;
}

export async function detectProjectType(): Promise<'nextjs' | 'vite' | 'cra' | 'unknown'> {
  const cwd = process.cwd();
  
  // Check for Next.js
  const nextConfig = await fs.pathExists(path.join(cwd, 'next.config.js')) ||
                     await fs.pathExists(path.join(cwd, 'next.config.mjs')) ||
                     await fs.pathExists(path.join(cwd, 'next.config.ts'));
  if (nextConfig) return 'nextjs';
  
  // Check for Vite
  const viteConfig = await fs.pathExists(path.join(cwd, 'vite.config.ts')) ||
                     await fs.pathExists(path.join(cwd, 'vite.config.js'));
  if (viteConfig) return 'vite';
  
  // Check for Create React App
  try {
    const pkg = await fs.readJson(path.join(cwd, 'package.json'));
    if (pkg.dependencies?.['react-scripts']) return 'cra';
  } catch {}
  
  return 'unknown';
}
