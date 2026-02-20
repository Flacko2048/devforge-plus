import chalk from 'chalk';
import path from 'path';
import { loadConfig, detectProjectType } from '../utils/config.js';
import { writeGeneratedFile, resolveOutputPath } from '../utils/file.js';
import { toPascalCase, toKebabCase } from '../utils/strings.js';

interface LayoutOptions {
  sidebar?: boolean;
  header?: boolean;
  footer?: boolean;
  auth?: boolean;
  dashboard?: boolean;
  dir?: string;
  force?: boolean;
}

export async function generateLayout(name: string, options: LayoutOptions): Promise<void> {
  const config = await loadConfig();
  const projectType = await detectProjectType();
  const outputDir = options.dir || config.layoutPath || 'src/layouts';
  
  const layoutName = toPascalCase(name);
  const fileName = toKebabCase(name);
  const filePath = resolveOutputPath(outputDir, fileName + '.layout', '.tsx');

  let content: string;

  if (options.dashboard) {
    content = generateDashboardLayout(layoutName);
  } else if (options.auth) {
    content = generateAuthLayout(layoutName);
  } else if (options.sidebar) {
    content = generateSidebarLayout(layoutName, options);
  } else {
    content = generateBasicLayout(layoutName, options);
  }

  const written = await writeGeneratedFile(filePath, content, { overwrite: options.force });

  if (written) {
    console.log(chalk.dim(`\nUsage:`));
    console.log(chalk.cyan(`import { ${layoutName}Layout } from '@/layouts/${fileName}.layout';`));
    console.log(chalk.dim(`
<${layoutName}Layout>
  <Page />
</${layoutName}Layout>`));
    
    if (projectType === 'nextjs') {
      console.log(chalk.dim(`\nFor Next.js App Router, rename to layout.tsx in the route folder.`));
    }
  }
}

function generateBasicLayout(LayoutName: string, options: LayoutOptions): string {
  const hasHeader = options.header !== false;
  const hasFooter = options.footer !== false;

  return `import { cn } from '@/utils/cn';

export interface ${LayoutName}LayoutProps {
  children: React.ReactNode;
  className?: string;
}

export function ${LayoutName}Layout({ children, className }: ${LayoutName}LayoutProps) {
  return (
    <div className={cn('min-h-screen flex flex-col', className)}>
      ${hasHeader ? `{/* Header */}
      <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur">
        <div className="container flex h-16 items-center">
          <nav className="flex items-center space-x-6">
            <a href="/" className="font-bold text-xl">Logo</a>
            <a href="/about" className="text-sm font-medium hover:text-primary">About</a>
            <a href="/contact" className="text-sm font-medium hover:text-primary">Contact</a>
          </nav>
          <div className="ml-auto flex items-center space-x-4">
            {/* User menu / Actions */}
          </div>
        </div>
      </header>

      ` : ''}{/* Main Content */}
      <main className="flex-1">
        {children}
      </main>

      ${hasFooter ? `{/* Footer */}
      <footer className="border-t py-6 md:py-0">
        <div className="container flex h-16 items-center justify-between">
          <p className="text-sm text-muted-foreground">
            © {new Date().getFullYear()} Company. All rights reserved.
          </p>
          <nav className="flex items-center space-x-4">
            <a href="/privacy" className="text-sm text-muted-foreground hover:text-foreground">
              Privacy
            </a>
            <a href="/terms" className="text-sm text-muted-foreground hover:text-foreground">
              Terms
            </a>
          </nav>
        </div>
      </footer>` : ''}
    </div>
  );
}

export default ${LayoutName}Layout;
`;
}

function generateSidebarLayout(LayoutName: string, options: LayoutOptions): string {
  return `'use client';

import { useState } from 'react';
import { cn } from '@/utils/cn';

export interface ${LayoutName}LayoutProps {
  children: React.ReactNode;
  className?: string;
}

interface NavItem {
  title: string;
  href: string;
  icon?: React.ReactNode;
}

const navItems: NavItem[] = [
  { title: 'Home', href: '/' },
  { title: 'Dashboard', href: '/dashboard' },
  { title: 'Settings', href: '/settings' },
];

export function ${LayoutName}Layout({ children, className }: ${LayoutName}LayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(true);

  return (
    <div className={cn('min-h-screen flex', className)}>
      {/* Sidebar */}
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-50 flex flex-col border-r bg-background transition-all duration-300',
          sidebarOpen ? 'w-64' : 'w-16'
        )}
      >
        {/* Sidebar Header */}
        <div className="flex h-16 items-center border-b px-4">
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="p-2 rounded-md hover:bg-accent"
            aria-label={sidebarOpen ? 'Collapse sidebar' : 'Expand sidebar'}
          >
            {sidebarOpen ? '←' : '→'}
          </button>
          {sidebarOpen && <span className="ml-2 font-bold">Menu</span>}
        </div>

        {/* Navigation */}
        <nav className="flex-1 space-y-1 p-4">
          {navItems.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className={cn(
                'flex items-center rounded-md px-3 py-2 text-sm font-medium',
                'hover:bg-accent hover:text-accent-foreground',
                'transition-colors'
              )}
            >
              {item.icon && <span className="mr-3">{item.icon}</span>}
              {sidebarOpen && <span>{item.title}</span>}
            </a>
          ))}
        </nav>

        {/* Sidebar Footer */}
        <div className="border-t p-4">
          {sidebarOpen && (
            <p className="text-xs text-muted-foreground">v1.0.0</p>
          )}
        </div>
      </aside>

      {/* Main Content */}
      <main
        className={cn(
          'flex-1 transition-all duration-300',
          sidebarOpen ? 'ml-64' : 'ml-16'
        )}
      >
        {/* Header */}
        <header className="sticky top-0 z-40 flex h-16 items-center border-b bg-background px-6">
          <h1 className="text-lg font-semibold">Page Title</h1>
          <div className="ml-auto flex items-center space-x-4">
            {/* User menu */}
          </div>
        </header>

        {/* Page Content */}
        <div className="p-6">
          {children}
        </div>
      </main>
    </div>
  );
}

export default ${LayoutName}Layout;
`;
}

function generateDashboardLayout(LayoutName: string): string {
  return `'use client';

import { useState } from 'react';
import { cn } from '@/utils/cn';

export interface ${LayoutName}LayoutProps {
  children: React.ReactNode;
  className?: string;
  title?: string;
}

// Navigation items - customize as needed
const sidebarNav = [
  { title: 'Dashboard', href: '/dashboard', icon: '📊' },
  { title: 'Projects', href: '/projects', icon: '📁' },
  { title: 'Team', href: '/team', icon: '👥' },
  { title: 'Analytics', href: '/analytics', icon: '📈' },
  { title: 'Settings', href: '/settings', icon: '⚙️' },
];

export function ${LayoutName}Layout({ children, className, title }: ${LayoutName}LayoutProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className={cn('min-h-screen bg-gray-50 dark:bg-gray-900', className)}>
      {/* Mobile Menu Overlay */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-50 flex flex-col bg-white dark:bg-gray-800 border-r transition-all duration-200',
          collapsed ? 'w-16' : 'w-64',
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        )}
      >
        {/* Logo */}
        <div className="flex h-16 items-center justify-between px-4 border-b">
          {!collapsed && <span className="text-xl font-bold">Dashboard</span>}
          <button
            onClick={() => setCollapsed(!collapsed)}
            className="hidden lg:flex p-2 rounded-md hover:bg-gray-100 dark:hover:bg-gray-700"
          >
            {collapsed ? '→' : '←'}
          </button>
        </div>

        {/* Nav */}
        <nav className="flex-1 overflow-y-auto py-4">
          <ul className="space-y-1 px-2">
            {sidebarNav.map((item) => (
              <li key={item.href}>
                <a
                  href={item.href}
                  className={cn(
                    'flex items-center gap-3 rounded-lg px-3 py-2',
                    'text-gray-700 dark:text-gray-200',
                    'hover:bg-gray-100 dark:hover:bg-gray-700',
                    'transition-colors'
                  )}
                >
                  <span className="text-lg">{item.icon}</span>
                  {!collapsed && <span>{item.title}</span>}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        {/* User section */}
        <div className="border-t p-4">
          <div className="flex items-center gap-3">
            <div className="h-8 w-8 rounded-full bg-gray-200 dark:bg-gray-600" />
            {!collapsed && (
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">User Name</p>
                <p className="text-xs text-gray-500 truncate">user@example.com</p>
              </div>
            )}
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div
        className={cn(
          'min-h-screen transition-all duration-200',
          collapsed ? 'lg:ml-16' : 'lg:ml-64'
        )}
      >
        {/* Top Bar */}
        <header className="sticky top-0 z-30 flex h-16 items-center gap-4 border-b bg-white dark:bg-gray-800 px-6">
          {/* Mobile menu button */}
          <button
            onClick={() => setMobileMenuOpen(true)}
            className="lg:hidden p-2 rounded-md hover:bg-gray-100 dark:hover:bg-gray-700"
          >
            ☰
          </button>

          {/* Page title */}
          {title && <h1 className="text-lg font-semibold">{title}</h1>}

          {/* Right side */}
          <div className="ml-auto flex items-center gap-4">
            <button className="p-2 rounded-md hover:bg-gray-100 dark:hover:bg-gray-700">
              🔔
            </button>
          </div>
        </header>

        {/* Page Content */}
        <main className="p-6">
          {children}
        </main>
      </div>
    </div>
  );
}

export default ${LayoutName}Layout;
`;
}

function generateAuthLayout(LayoutName: string): string {
  return `import { cn } from '@/utils/cn';

export interface ${LayoutName}LayoutProps {
  children: React.ReactNode;
  className?: string;
  title?: string;
  subtitle?: string;
}

export function ${LayoutName}Layout({
  children,
  className,
  title,
  subtitle,
}: ${LayoutName}LayoutProps) {
  return (
    <div className={cn('min-h-screen flex', className)}>
      {/* Left side - Form */}
      <div className="flex-1 flex items-center justify-center p-8">
        <div className="w-full max-w-md space-y-8">
          {/* Logo */}
          <div className="text-center">
            <a href="/" className="inline-block">
              <span className="text-2xl font-bold">Logo</span>
            </a>
          </div>

          {/* Header */}
          {(title || subtitle) && (
            <div className="text-center">
              {title && (
                <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
              )}
              {subtitle && (
                <p className="mt-2 text-sm text-muted-foreground">{subtitle}</p>
              )}
            </div>
          )}

          {/* Form Content */}
          <div className="bg-card rounded-lg border p-6 shadow-sm">
            {children}
          </div>

          {/* Footer Links */}
          <p className="text-center text-sm text-muted-foreground">
            <a href="/privacy" className="hover:text-foreground">Privacy Policy</a>
            {' • '}
            <a href="/terms" className="hover:text-foreground">Terms of Service</a>
          </p>
        </div>
      </div>

      {/* Right side - Hero/Image */}
      <div className="hidden lg:flex lg:flex-1 bg-muted items-center justify-center p-12">
        <div className="max-w-lg text-center">
          <div className="mb-8">
            {/* Placeholder for hero image/illustration */}
            <div className="w-64 h-64 mx-auto bg-gradient-to-br from-primary/20 to-primary/5 rounded-full flex items-center justify-center">
              <span className="text-6xl">🚀</span>
            </div>
          </div>
          <h2 className="text-2xl font-semibold mb-4">
            Welcome Back
          </h2>
          <p className="text-muted-foreground">
            Sign in to access your dashboard, manage your projects, and collaborate with your team.
          </p>
        </div>
      </div>
    </div>
  );
}

export default ${LayoutName}Layout;
`;
}
