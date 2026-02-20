import chalk from 'chalk';
import path from 'path';
import { loadConfig } from '../utils/config.js';
import { writeGeneratedFile, resolveOutputPath } from '../utils/file.js';
import { toPascalCase, toCamelCase, toKebabCase } from '../utils/strings.js';

interface ContextOptions {
  reducer?: boolean;
  provider?: boolean;
  useContext?: boolean;
  dir?: string;
  force?: boolean;
}

export async function generateContext(name: string, options: ContextOptions): Promise<void> {
  const config = await loadConfig();
  const outputDir = options.dir || config.contextPath || 'src/contexts';
  
  const contextName = toPascalCase(name);
  const varName = toCamelCase(name);
  const fileName = toKebabCase(name);
  const filePath = resolveOutputPath(outputDir, fileName + '.context', '.tsx');

  let content: string;

  if (options.reducer) {
    content = generateReducerContext(contextName, varName);
  } else {
    content = generateBasicContext(contextName, varName);
  }

  const written = await writeGeneratedFile(filePath, content, { overwrite: options.force });

  if (written) {
    console.log(chalk.dim(`\nUsage in _app.tsx or layout.tsx:`));
    console.log(chalk.cyan(`import { ${contextName}Provider } from '@/contexts/${fileName}.context';`));
    console.log(chalk.dim(`
<${contextName}Provider>
  <App />
</${contextName}Provider>`));
    
    console.log(chalk.dim(`\nIn components:`));
    console.log(chalk.cyan(`import { use${contextName} } from '@/contexts/${fileName}.context';`));
    console.log(chalk.dim(`const { state, actions } = use${contextName}();`));
  }
}

function generateBasicContext(ContextName: string, varName: string): string {
  return `'use client';

import React, { createContext, useContext, useState, useCallback, useMemo } from 'react';

// Types
export interface ${ContextName}State {
  value: string;
  isActive: boolean;
  items: string[];
}

export interface ${ContextName}Actions {
  setValue: (value: string) => void;
  setActive: (active: boolean) => void;
  addItem: (item: string) => void;
  removeItem: (item: string) => void;
  reset: () => void;
}

export interface ${ContextName}ContextValue {
  state: ${ContextName}State;
  actions: ${ContextName}Actions;
}

// Initial state
const initialState: ${ContextName}State = {
  value: '',
  isActive: false,
  items: [],
};

// Context
const ${ContextName}Context = createContext<${ContextName}ContextValue | null>(null);
${ContextName}Context.displayName = '${ContextName}Context';

// Provider
export interface ${ContextName}ProviderProps {
  children: React.ReactNode;
  initialValue?: Partial<${ContextName}State>;
}

export function ${ContextName}Provider({ children, initialValue }: ${ContextName}ProviderProps) {
  const [state, setState] = useState<${ContextName}State>({
    ...initialState,
    ...initialValue,
  });

  const setValue = useCallback((value: string) => {
    setState(prev => ({ ...prev, value }));
  }, []);

  const setActive = useCallback((isActive: boolean) => {
    setState(prev => ({ ...prev, isActive }));
  }, []);

  const addItem = useCallback((item: string) => {
    setState(prev => ({
      ...prev,
      items: [...prev.items, item],
    }));
  }, []);

  const removeItem = useCallback((item: string) => {
    setState(prev => ({
      ...prev,
      items: prev.items.filter(i => i !== item),
    }));
  }, []);

  const reset = useCallback(() => {
    setState(initialState);
  }, []);

  const actions = useMemo<${ContextName}Actions>(() => ({
    setValue,
    setActive,
    addItem,
    removeItem,
    reset,
  }), [setValue, setActive, addItem, removeItem, reset]);

  const value = useMemo<${ContextName}ContextValue>(() => ({
    state,
    actions,
  }), [state, actions]);

  return (
    <${ContextName}Context.Provider value={value}>
      {children}
    </${ContextName}Context.Provider>
  );
}

// Hook
export function use${ContextName}(): ${ContextName}ContextValue {
  const context = useContext(${ContextName}Context);
  
  if (!context) {
    throw new Error(
      'use${ContextName} must be used within a ${ContextName}Provider. ' +
      'Wrap your component tree with <${ContextName}Provider>.'
    );
  }
  
  return context;
}

// Optional: Selector hook for better performance
export function use${ContextName}Selector<T>(
  selector: (state: ${ContextName}State) => T
): T {
  const { state } = use${ContextName}();
  return selector(state);
}

// Export context for testing/advanced use cases
export { ${ContextName}Context };
`;
}

function generateReducerContext(ContextName: string, varName: string): string {
  return `'use client';

import React, { createContext, useContext, useReducer, useMemo } from 'react';

// Types
export interface ${ContextName}State {
  value: string;
  count: number;
  loading: boolean;
  error: string | null;
}

// Action types
export type ${ContextName}Action =
  | { type: 'SET_VALUE'; payload: string }
  | { type: 'INCREMENT' }
  | { type: 'DECREMENT' }
  | { type: 'SET_LOADING'; payload: boolean }
  | { type: 'SET_ERROR'; payload: string | null }
  | { type: 'RESET' };

// Action creators
export const ${varName}Actions = {
  setValue: (value: string): ${ContextName}Action => ({ type: 'SET_VALUE', payload: value }),
  increment: (): ${ContextName}Action => ({ type: 'INCREMENT' }),
  decrement: (): ${ContextName}Action => ({ type: 'DECREMENT' }),
  setLoading: (loading: boolean): ${ContextName}Action => ({ type: 'SET_LOADING', payload: loading }),
  setError: (error: string | null): ${ContextName}Action => ({ type: 'SET_ERROR', payload: error }),
  reset: (): ${ContextName}Action => ({ type: 'RESET' }),
};

// Initial state
const initialState: ${ContextName}State = {
  value: '',
  count: 0,
  loading: false,
  error: null,
};

// Reducer
function ${varName}Reducer(state: ${ContextName}State, action: ${ContextName}Action): ${ContextName}State {
  switch (action.type) {
    case 'SET_VALUE':
      return { ...state, value: action.payload };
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

// Context types
export interface ${ContextName}ContextValue {
  state: ${ContextName}State;
  dispatch: React.Dispatch<${ContextName}Action>;
}

// Context
const ${ContextName}Context = createContext<${ContextName}ContextValue | null>(null);
${ContextName}Context.displayName = '${ContextName}Context';

// Provider
export interface ${ContextName}ProviderProps {
  children: React.ReactNode;
  initialValue?: Partial<${ContextName}State>;
}

export function ${ContextName}Provider({ children, initialValue }: ${ContextName}ProviderProps) {
  const [state, dispatch] = useReducer(${varName}Reducer, {
    ...initialState,
    ...initialValue,
  });

  const value = useMemo<${ContextName}ContextValue>(() => ({
    state,
    dispatch,
  }), [state]);

  return (
    <${ContextName}Context.Provider value={value}>
      {children}
    </${ContextName}Context.Provider>
  );
}

// Hook
export function use${ContextName}(): ${ContextName}ContextValue {
  const context = useContext(${ContextName}Context);
  
  if (!context) {
    throw new Error(
      'use${ContextName} must be used within a ${ContextName}Provider.'
    );
  }
  
  return context;
}

// Convenience hooks with bound actions
export function use${ContextName}Actions() {
  const { dispatch } = use${ContextName}();
  
  return useMemo(() => ({
    setValue: (value: string) => dispatch(${varName}Actions.setValue(value)),
    increment: () => dispatch(${varName}Actions.increment()),
    decrement: () => dispatch(${varName}Actions.decrement()),
    setLoading: (loading: boolean) => dispatch(${varName}Actions.setLoading(loading)),
    setError: (error: string | null) => dispatch(${varName}Actions.setError(error)),
    reset: () => dispatch(${varName}Actions.reset()),
  }), [dispatch]);
}

export function use${ContextName}State(): ${ContextName}State {
  const { state } = use${ContextName}();
  return state;
}

// Export for advanced use
export { ${ContextName}Context, ${varName}Reducer };
`;
}
