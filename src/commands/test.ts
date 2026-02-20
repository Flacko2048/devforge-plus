import chalk from 'chalk';
import fs from 'fs-extra';
import path from 'path';
import { loadConfig } from '../utils/config.js';
import { writeGeneratedFile } from '../utils/file.js';
import { toPascalCase, toCamelCase } from '../utils/strings.js';

interface TestOptions {
  hook?: boolean;
  store?: boolean;
  api?: boolean;
  e2e?: boolean;
  coverage?: boolean;
  dir?: string;
  force?: boolean;
}

export async function generateTest(name: string, options: TestOptions): Promise<void> {
  const config = await loadConfig();
  
  // Determine test type and paths
  const componentName = toPascalCase(name);
  const varName = toCamelCase(name);
  const testSuffix = config.testSuffix || '.test.tsx';
  
  let content: string;
  let filePath: string;
  let importPath: string;

  if (options.hook) {
    const hookName = name.startsWith('use') ? name : `use${componentName}`;
    filePath = path.join(config.hookPath || 'src/hooks', `${toCamelCase(hookName)}${testSuffix.replace('.tsx', '.ts')}`);
    importPath = `./${toCamelCase(hookName)}`;
    content = generateHookTest(hookName);
  } else if (options.store) {
    const storeName = `${varName}.store`;
    filePath = path.join(config.storePath || 'src/stores', `${storeName}${testSuffix.replace('.tsx', '.ts')}`);
    importPath = `./${storeName}`;
    content = generateStoreTest(componentName, varName);
  } else if (options.api) {
    filePath = path.join(config.apiPath || 'src/app/api', name, `route${testSuffix.replace('.tsx', '.ts')}`);
    importPath = './route';
    content = generateApiTest(componentName, name);
  } else if (options.e2e) {
    filePath = path.join('e2e', `${varName}.spec.ts`);
    content = generateE2ETest(componentName, varName);
  } else {
    // Component test - colocate with component
    const componentDir = options.dir || config.componentPath || 'src/components';
    filePath = path.join(componentDir, `${componentName}${testSuffix}`);
    importPath = `./${componentName}`;
    content = generateComponentTest(componentName);
  }

  const written = await writeGeneratedFile(filePath, content, { overwrite: options.force });

  if (written) {
    console.log(chalk.dim(`\nRun tests:`));
    console.log(chalk.cyan(`npm test ${filePath}`));
    
    if (options.coverage) {
      console.log(chalk.cyan(`npm run test:coverage`));
    }
  }
}

function generateComponentTest(componentName: string): string {
  return `import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ${componentName} } from './${componentName}';

describe('${componentName}', () => {
  it('renders without crashing', () => {
    render(<${componentName} />);
    expect(screen.getByRole('generic')).toBeInTheDocument();
  });

  it('renders children correctly', () => {
    render(<${componentName}>Test Content</${componentName}>);
    expect(screen.getByText('Test Content')).toBeInTheDocument();
  });

  it('applies custom className', () => {
    render(<${componentName} className="custom-class" />);
    expect(screen.getByRole('generic')).toHaveClass('custom-class');
  });

  it('handles click events', async () => {
    const user = userEvent.setup();
    const handleClick = vi.fn();
    
    render(<${componentName} onClick={handleClick} />);
    await user.click(screen.getByRole('generic'));
    
    expect(handleClick).toHaveBeenCalledTimes(1);
  });

  describe('accessibility', () => {
    it('has no accessibility violations', async () => {
      // Requires @axe-core/react or jest-axe
      // const { container } = render(<${componentName} />);
      // expect(await axe(container)).toHaveNoViolations();
    });
  });
});
`;
}

function generateHookTest(hookName: string): string {
  return `import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act, waitFor } from '@testing-library/react';
import { ${hookName} } from './${toCamelCase(hookName)}';

describe('${hookName}', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('initializes with default values', () => {
    const { result } = renderHook(() => ${hookName}());
    
    expect(result.current.value).toBeDefined();
  });

  it('updates value correctly', () => {
    const { result } = renderHook(() => ${hookName}());
    
    act(() => {
      result.current.setValue('new value');
    });
    
    expect(result.current.value).toBe('new value');
  });

  it('resets to initial value', () => {
    const { result } = renderHook(() => ${hookName}({ initialValue: 'initial' }));
    
    act(() => {
      result.current.setValue('changed');
    });
    
    expect(result.current.value).toBe('changed');
    
    act(() => {
      result.current.reset();
    });
    
    expect(result.current.value).toBe('initial');
  });

  it('accepts custom initial value', () => {
    const { result } = renderHook(() => ${hookName}({ initialValue: 'custom' }));
    
    expect(result.current.value).toBe('custom');
  });

  it('handles options correctly', () => {
    const { result, rerender } = renderHook(
      ({ options }) => ${hookName}(options),
      { initialProps: { options: { initialValue: 'test' } } }
    );
    
    expect(result.current.value).toBe('test');
  });
});
`;
}

function generateStoreTest(StoreName: string, varName: string): string {
  return `import { describe, it, expect, beforeEach } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import { use${StoreName}Store } from './${varName}.store';

describe('${StoreName}Store', () => {
  beforeEach(() => {
    // Reset store state before each test
    const { result } = renderHook(() => use${StoreName}Store());
    act(() => {
      result.current.reset();
    });
  });

  describe('initial state', () => {
    it('starts with empty items', () => {
      const { result } = renderHook(() => use${StoreName}Store());
      expect(result.current.items).toEqual([]);
    });

    it('starts with no selection', () => {
      const { result } = renderHook(() => use${StoreName}Store());
      expect(result.current.selectedId).toBeNull();
    });
  });

  describe('addItem', () => {
    it('adds item to the store', () => {
      const { result } = renderHook(() => use${StoreName}Store());
      
      act(() => {
        result.current.addItem({ name: 'Test Item' });
      });
      
      expect(result.current.items).toHaveLength(1);
      expect(result.current.items[0].name).toBe('Test Item');
    });

    it('generates unique id for each item', () => {
      const { result } = renderHook(() => use${StoreName}Store());
      
      act(() => {
        result.current.addItem({ name: 'Item 1' });
        result.current.addItem({ name: 'Item 2' });
      });
      
      expect(result.current.items[0].id).not.toBe(result.current.items[1].id);
    });
  });

  describe('removeItem', () => {
    it('removes item by id', () => {
      const { result } = renderHook(() => use${StoreName}Store());
      
      act(() => {
        result.current.addItem({ name: 'Test' });
      });
      
      const itemId = result.current.items[0].id;
      
      act(() => {
        result.current.removeItem(itemId);
      });
      
      expect(result.current.items).toHaveLength(0);
    });

    it('clears selection if selected item is removed', () => {
      const { result } = renderHook(() => use${StoreName}Store());
      
      act(() => {
        result.current.addItem({ name: 'Test' });
      });
      
      const itemId = result.current.items[0].id;
      
      act(() => {
        result.current.selectItem(itemId);
        result.current.removeItem(itemId);
      });
      
      expect(result.current.selectedId).toBeNull();
    });
  });

  describe('updateItem', () => {
    it('updates item properties', () => {
      const { result } = renderHook(() => use${StoreName}Store());
      
      act(() => {
        result.current.addItem({ name: 'Original' });
      });
      
      const itemId = result.current.items[0].id;
      
      act(() => {
        result.current.updateItem(itemId, { name: 'Updated' });
      });
      
      expect(result.current.items[0].name).toBe('Updated');
    });
  });

  describe('selectItem', () => {
    it('sets selected id', () => {
      const { result } = renderHook(() => use${StoreName}Store());
      
      act(() => {
        result.current.addItem({ name: 'Test' });
      });
      
      const itemId = result.current.items[0].id;
      
      act(() => {
        result.current.selectItem(itemId);
      });
      
      expect(result.current.selectedId).toBe(itemId);
    });

    it('clears selection when null is passed', () => {
      const { result } = renderHook(() => use${StoreName}Store());
      
      act(() => {
        result.current.selectItem('some-id');
        result.current.selectItem(null);
      });
      
      expect(result.current.selectedId).toBeNull();
    });
  });

  describe('reset', () => {
    it('resets store to initial state', () => {
      const { result } = renderHook(() => use${StoreName}Store());
      
      act(() => {
        result.current.addItem({ name: 'Test' });
        result.current.setLoading(true);
        result.current.setError('Error');
        result.current.reset();
      });
      
      expect(result.current.items).toEqual([]);
      expect(result.current.loading).toBe(false);
      expect(result.current.error).toBeNull();
    });
  });
});
`;
}

function generateApiTest(EndpointName: string, routeName: string): string {
  return `import { describe, it, expect, vi, beforeEach } from 'vitest';
import { NextRequest } from 'next/server';
import { GET, POST } from './route';

// Helper to create mock NextRequest
function createMockRequest(
  method: string,
  options: { body?: unknown; searchParams?: Record<string, string> } = {}
): NextRequest {
  const url = new URL('http://localhost/api/${routeName}');
  
  if (options.searchParams) {
    Object.entries(options.searchParams).forEach(([key, value]) => {
      url.searchParams.set(key, value);
    });
  }
  
  return new NextRequest(url, {
    method,
    body: options.body ? JSON.stringify(options.body) : undefined,
    headers: options.body ? { 'Content-Type': 'application/json' } : undefined,
  });
}

describe('/api/${routeName}', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('GET', () => {
    it('returns success response', async () => {
      const request = createMockRequest('GET');
      const response = await GET(request);
      const data = await response.json();
      
      expect(response.status).toBe(200);
      expect(data.success).toBe(true);
    });

    it('handles pagination params', async () => {
      const request = createMockRequest('GET', {
        searchParams: { page: '2', limit: '20' },
      });
      const response = await GET(request);
      const data = await response.json();
      
      expect(data.meta).toBeDefined();
      expect(data.meta.page).toBe(2);
      expect(data.meta.limit).toBe(20);
    });
  });

  describe('POST', () => {
    it('creates item with valid data', async () => {
      const request = createMockRequest('POST', {
        body: { name: 'Test Item' },
      });
      const response = await POST(request);
      const data = await response.json();
      
      expect(response.status).toBe(201);
      expect(data.success).toBe(true);
      expect(data.data.name).toBe('Test Item');
      expect(data.data.id).toBeDefined();
    });

    it('returns 400 for invalid data', async () => {
      const request = createMockRequest('POST', {
        body: { name: '' },
      });
      const response = await POST(request);
      const data = await response.json();
      
      expect(response.status).toBe(400);
      expect(data.success).toBe(false);
      expect(data.error).toBeDefined();
    });
  });
});
`;
}

function generateE2ETest(componentName: string, varName: string): string {
  return `import { test, expect } from '@playwright/test';

test.describe('${componentName}', () => {
  test.beforeEach(async ({ page }) => {
    // Navigate to the page containing the component
    await page.goto('/');
  });

  test('renders correctly', async ({ page }) => {
    // Wait for the component to be visible
    await expect(page.getByTestId('${varName}')).toBeVisible();
  });

  test('handles user interaction', async ({ page }) => {
    // Click on the component
    await page.getByTestId('${varName}').click();
    
    // Assert expected behavior
    await expect(page.getByText('Expected Text')).toBeVisible();
  });

  test('keyboard navigation works', async ({ page }) => {
    // Focus the component
    await page.getByTestId('${varName}').focus();
    
    // Press Enter
    await page.keyboard.press('Enter');
    
    // Assert expected behavior
    await expect(page.getByTestId('${varName}')).toHaveAttribute('aria-selected', 'true');
  });

  test('responsive behavior', async ({ page }) => {
    // Test mobile viewport
    await page.setViewportSize({ width: 375, height: 667 });
    
    await expect(page.getByTestId('${varName}')).toBeVisible();
    
    // Test desktop viewport
    await page.setViewportSize({ width: 1920, height: 1080 });
    
    await expect(page.getByTestId('${varName}')).toBeVisible();
  });

  test('accessibility', async ({ page }) => {
    // Check for ARIA attributes
    const element = page.getByTestId('${varName}');
    
    await expect(element).toHaveAttribute('role');
    await expect(element).toHaveAccessibleName();
  });
});
`;
}
