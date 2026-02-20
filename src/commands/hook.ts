import chalk from 'chalk';
import path from 'path';
import { loadConfig } from '../utils/config.js';
import { writeGeneratedFile, resolveOutputPath } from '../utils/file.js';
import { toCamelCase, toPascalCase } from '../utils/strings.js';

interface HookOptions {
  state?: boolean;
  effect?: boolean;
  callback?: boolean;
  memo?: boolean;
  reducer?: boolean;
  async?: boolean;
  dir?: string;
  force?: boolean;
}

export async function generateHook(name: string, options: HookOptions): Promise<void> {
  const config = await loadConfig();
  const outputDir = options.dir || config.hookPath || 'src/hooks';
  
  // Ensure hook name starts with 'use'
  const hookName = name.startsWith('use') ? name : `use${toPascalCase(name)}`;
  const fileName = toCamelCase(hookName);
  const filePath = resolveOutputPath(outputDir, fileName, '.ts');

  let content: string;
  
  if (options.reducer) {
    content = generateReducerHook(hookName);
  } else if (options.async) {
    content = generateAsyncHook(hookName);
  } else if (options.effect) {
    content = generateEffectHook(hookName);
  } else if (options.callback) {
    content = generateCallbackHook(hookName);
  } else if (options.memo) {
    content = generateMemoHook(hookName);
  } else {
    content = generateStateHook(hookName, options.state);
  }

  const written = await writeGeneratedFile(filePath, content, { overwrite: options.force });
  
  if (written) {
    // Show usage hint
    console.log(chalk.dim(`\nUsage:`));
    console.log(chalk.cyan(`import { ${hookName} } from '@/hooks/${fileName}';`));
    
    if (options.reducer) {
      console.log(chalk.dim(`\nconst [state, dispatch] = ${hookName}(initialState);`));
    } else if (options.async) {
      console.log(chalk.dim(`\nconst { data, loading, error, execute } = ${hookName}();`));
    }
  }
}

function generateStateHook(name: string, includeState = true): string {
  return `import { useState, useCallback } from 'react';

export interface ${name}Options {
  initialValue?: string;
}

export interface ${name}Return {
  value: string;
  setValue: (value: string) => void;
  reset: () => void;
}

/**
 * ${name} - Custom React hook
 * 
 * @example
 * const { value, setValue, reset } = ${name}({ initialValue: 'hello' });
 */
export function ${name}(options: ${name}Options = {}): ${name}Return {
  const { initialValue = '' } = options;
  
  const [value, setValue] = useState<string>(initialValue);

  const reset = useCallback(() => {
    setValue(initialValue);
  }, [initialValue]);

  return {
    value,
    setValue,
    reset,
  };
}

export default ${name};
`;
}

function generateEffectHook(name: string): string {
  return `import { useEffect, useRef } from 'react';

export interface ${name}Options {
  enabled?: boolean;
}

/**
 * ${name} - Effect-based custom hook
 * 
 * @example
 * ${name}({ enabled: isActive });
 */
export function ${name}(options: ${name}Options = {}): void {
  const { enabled = true } = options;
  const mountedRef = useRef(false);

  useEffect(() => {
    if (!enabled) return;

    // Setup
    mountedRef.current = true;

    // Your effect logic here
    const cleanup = () => {
      // Cleanup logic
    };

    return () => {
      mountedRef.current = false;
      cleanup();
    };
  }, [enabled]);
}

export default ${name};
`;
}

function generateCallbackHook(name: string): string {
  return `import { useCallback, useState } from 'react';

export interface ${name}Options<T> {
  onSuccess?: (result: T) => void;
  onError?: (error: Error) => void;
}

/**
 * ${name} - Callback-based custom hook
 * 
 * @example
 * const { execute, isLoading } = ${name}({
 *   onSuccess: (result) => console.log(result),
 * });
 */
export function ${name}<T = void>(options: ${name}Options<T> = {}) {
  const { onSuccess, onError } = options;
  const [isLoading, setIsLoading] = useState(false);

  const execute = useCallback(async (...args: unknown[]): Promise<T | undefined> => {
    setIsLoading(true);
    try {
      // Your callback logic here
      const result = {} as T;
      onSuccess?.(result);
      return result;
    } catch (error) {
      onError?.(error as Error);
      return undefined;
    } finally {
      setIsLoading(false);
    }
  }, [onSuccess, onError]);

  return {
    execute,
    isLoading,
  };
}

export default ${name};
`;
}

function generateMemoHook(name: string): string {
  return `import { useMemo, useRef } from 'react';

export interface ${name}Options<T> {
  compute: () => T;
  deps: React.DependencyList;
  compare?: (prev: T, next: T) => boolean;
}

/**
 * ${name} - Memoization hook with custom comparison
 * 
 * @example
 * const value = ${name}({
 *   compute: () => expensiveCalculation(data),
 *   deps: [data],
 *   compare: (prev, next) => prev.id === next.id,
 * });
 */
export function ${name}<T>(options: ${name}Options<T>): T {
  const { compute, deps, compare } = options;
  const prevRef = useRef<T>();

  return useMemo(() => {
    const nextValue = compute();
    
    if (compare && prevRef.current !== undefined) {
      if (compare(prevRef.current, nextValue)) {
        return prevRef.current;
      }
    }
    
    prevRef.current = nextValue;
    return nextValue;
  }, deps);
}

export default ${name};
`;
}

function generateReducerHook(name: string): string {
  const stateName = name.replace(/^use/, '');
  return `import { useReducer, useCallback, useMemo } from 'react';

// State type
export interface ${stateName}State {
  count: number;
  loading: boolean;
  error: string | null;
}

// Action types
type ${stateName}Action =
  | { type: 'INCREMENT' }
  | { type: 'DECREMENT' }
  | { type: 'SET_LOADING'; payload: boolean }
  | { type: 'SET_ERROR'; payload: string | null }
  | { type: 'RESET' };

// Initial state
const initialState: ${stateName}State = {
  count: 0,
  loading: false,
  error: null,
};

// Reducer
function ${toCamelCase(stateName)}Reducer(
  state: ${stateName}State,
  action: ${stateName}Action
): ${stateName}State {
  switch (action.type) {
    case 'INCREMENT':
      return { ...state, count: state.count + 1 };
    case 'DECREMENT':
      return { ...state, count: state.count - 1 };
    case 'SET_LOADING':
      return { ...state, loading: action.payload };
    case 'SET_ERROR':
      return { ...state, error: action.payload };
    case 'RESET':
      return initialState;
    default:
      return state;
  }
}

/**
 * ${name} - useReducer-based state management hook
 * 
 * @example
 * const { state, actions } = ${name}();
 * actions.increment();
 */
export function ${name}(initial: Partial<${stateName}State> = {}) {
  const [state, dispatch] = useReducer(
    ${toCamelCase(stateName)}Reducer,
    { ...initialState, ...initial }
  );

  const actions = useMemo(() => ({
    increment: () => dispatch({ type: 'INCREMENT' }),
    decrement: () => dispatch({ type: 'DECREMENT' }),
    setLoading: (loading: boolean) => dispatch({ type: 'SET_LOADING', payload: loading }),
    setError: (error: string | null) => dispatch({ type: 'SET_ERROR', payload: error }),
    reset: () => dispatch({ type: 'RESET' }),
  }), []);

  return { state, actions, dispatch };
}

export default ${name};
`;
}

function generateAsyncHook(name: string): string {
  return `import { useState, useCallback, useRef, useEffect } from 'react';

export interface ${name}State<T> {
  data: T | null;
  loading: boolean;
  error: Error | null;
}

export interface ${name}Options {
  immediate?: boolean;
}

/**
 * ${name} - Async data fetching hook
 * 
 * @example
 * const { data, loading, error, execute, reset } = ${name}();
 * 
 * useEffect(() => {
 *   execute('https://api.example.com/data');
 * }, []);
 */
export function ${name}<T = unknown>(options: ${name}Options = {}) {
  const { immediate = false } = options;
  
  const [state, setState] = useState<${name}State<T>>({
    data: null,
    loading: false,
    error: null,
  });
  
  const mountedRef = useRef(true);
  const abortControllerRef = useRef<AbortController>();

  const execute = useCallback(async (url: string, fetchOptions?: RequestInit): Promise<T | null> => {
    // Cancel any pending request
    abortControllerRef.current?.abort();
    abortControllerRef.current = new AbortController();

    setState(prev => ({ ...prev, loading: true, error: null }));

    try {
      const response = await fetch(url, {
        ...fetchOptions,
        signal: abortControllerRef.current.signal,
      });

      if (!response.ok) {
        throw new Error(\`HTTP error! status: \${response.status}\`);
      }

      const data = await response.json() as T;

      if (mountedRef.current) {
        setState({ data, loading: false, error: null });
      }

      return data;
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') {
        return null;
      }

      if (mountedRef.current) {
        setState(prev => ({
          ...prev,
          loading: false,
          error: error as Error,
        }));
      }

      return null;
    }
  }, []);

  const reset = useCallback(() => {
    abortControllerRef.current?.abort();
    setState({ data: null, loading: false, error: null });
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      abortControllerRef.current?.abort();
    };
  }, []);

  return {
    ...state,
    execute,
    reset,
  };
}

export default ${name};
`;
}
