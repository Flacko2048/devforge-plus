import chalk from 'chalk';
import path from 'path';
import { loadConfig } from '../utils/config.js';
import { writeGeneratedFile, resolveOutputPath } from '../utils/file.js';
import { toCamelCase, toPascalCase, toKebabCase } from '../utils/strings.js';

interface StoreOptions {
  persist?: boolean;
  devtools?: boolean;
  immer?: boolean;
  slice?: boolean;
  dir?: string;
  force?: boolean;
}

export async function generateStore(name: string, options: StoreOptions): Promise<void> {
  const config = await loadConfig();
  const outputDir = options.dir || config.storePath || 'src/stores';
  
  const storeName = toCamelCase(name);
  const StoreType = toPascalCase(name);
  const fileName = toKebabCase(name);
  const filePath = resolveOutputPath(outputDir, fileName + '.store', '.ts');

  let content: string;

  if (options.slice) {
    content = generateSliceStore(storeName, StoreType, options);
  } else if (options.persist) {
    content = generatePersistStore(storeName, StoreType, options);
  } else {
    content = generateBasicStore(storeName, StoreType, options);
  }

  const written = await writeGeneratedFile(filePath, content, { overwrite: options.force });

  if (written) {
    console.log(chalk.dim(`\nUsage:`));
    console.log(chalk.cyan(`import { use${StoreType}Store } from '@/stores/${fileName}.store';`));
    console.log(chalk.dim(`\nconst { items, addItem, removeItem } = use${StoreType}Store();`));
    
    if (options.persist) {
      console.log(chalk.dim(`\n⚠️  Requires: npm install zustand`));
    }
    if (options.immer) {
      console.log(chalk.dim(`⚠️  Requires: npm install immer`));
    }
  }
}

function generateBasicStore(storeName: string, StoreType: string, options: StoreOptions): string {
  const devtoolsWrapper = options.devtools 
    ? `devtools(\n      ` 
    : '';
  const devtoolsClose = options.devtools 
    ? `,\n      { name: '${StoreType}Store' }\n    )` 
    : '';
  
  const imports = options.devtools
    ? `import { create } from 'zustand';
import { devtools } from 'zustand/middleware';`
    : `import { create } from 'zustand';`;

  return `${imports}

// Types
export interface ${StoreType}Item {
  id: string;
  name: string;
  createdAt: Date;
}

export interface ${StoreType}State {
  items: ${StoreType}Item[];
  selectedId: string | null;
  loading: boolean;
  error: string | null;
}

export interface ${StoreType}Actions {
  // CRUD
  addItem: (item: Omit<${StoreType}Item, 'id' | 'createdAt'>) => void;
  updateItem: (id: string, updates: Partial<${StoreType}Item>) => void;
  removeItem: (id: string) => void;
  
  // Selection
  selectItem: (id: string | null) => void;
  
  // State
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  reset: () => void;
}

export type ${StoreType}Store = ${StoreType}State & ${StoreType}Actions;

// Initial state
const initialState: ${StoreType}State = {
  items: [],
  selectedId: null,
  loading: false,
  error: null,
};

// Store
export const use${StoreType}Store = create<${StoreType}Store>()(
  ${devtoolsWrapper}(set, get) => ({
    ...initialState,

    addItem: (item) => {
      const newItem: ${StoreType}Item = {
        ...item,
        id: crypto.randomUUID(),
        createdAt: new Date(),
      };
      set((state) => ({
        items: [...state.items, newItem],
      }));
    },

    updateItem: (id, updates) => {
      set((state) => ({
        items: state.items.map((item) =>
          item.id === id ? { ...item, ...updates } : item
        ),
      }));
    },

    removeItem: (id) => {
      set((state) => ({
        items: state.items.filter((item) => item.id !== id),
        selectedId: state.selectedId === id ? null : state.selectedId,
      }));
    },

    selectItem: (id) => {
      set({ selectedId: id });
    },

    setLoading: (loading) => {
      set({ loading });
    },

    setError: (error) => {
      set({ error });
    },

    reset: () => {
      set(initialState);
    },
  })${devtoolsClose}
);

// Selectors (for performance optimization)
export const select${StoreType}Items = (state: ${StoreType}Store) => state.items;
export const select${StoreType}Selected = (state: ${StoreType}Store) => 
  state.items.find((item) => item.id === state.selectedId);
export const select${StoreType}Loading = (state: ${StoreType}Store) => state.loading;
`;
}

function generatePersistStore(storeName: string, StoreType: string, options: StoreOptions): string {
  const devtoolsImport = options.devtools ? `, devtools` : '';
  const devtoolsWrapper = options.devtools ? `devtools(\n        ` : '';
  const devtoolsClose = options.devtools ? `,\n        { name: '${StoreType}Store' }\n      )` : '';

  return `import { create } from 'zustand';
import { persist${devtoolsImport} } from 'zustand/middleware';

// Types
export interface ${StoreType}Item {
  id: string;
  name: string;
  createdAt: string; // ISO string for serialization
}

export interface ${StoreType}State {
  items: ${StoreType}Item[];
  selectedId: string | null;
}

export interface ${StoreType}Actions {
  addItem: (item: Omit<${StoreType}Item, 'id' | 'createdAt'>) => void;
  updateItem: (id: string, updates: Partial<${StoreType}Item>) => void;
  removeItem: (id: string) => void;
  selectItem: (id: string | null) => void;
  clearAll: () => void;
}

export type ${StoreType}Store = ${StoreType}State & ${StoreType}Actions;

const initialState: ${StoreType}State = {
  items: [],
  selectedId: null,
};

export const use${StoreType}Store = create<${StoreType}Store>()(
  ${devtoolsWrapper}persist(
    (set) => ({
      ...initialState,

      addItem: (item) => {
        const newItem: ${StoreType}Item = {
          ...item,
          id: crypto.randomUUID(),
          createdAt: new Date().toISOString(),
        };
        set((state) => ({
          items: [...state.items, newItem],
        }));
      },

      updateItem: (id, updates) => {
        set((state) => ({
          items: state.items.map((item) =>
            item.id === id ? { ...item, ...updates } : item
          ),
        }));
      },

      removeItem: (id) => {
        set((state) => ({
          items: state.items.filter((item) => item.id !== id),
          selectedId: state.selectedId === id ? null : state.selectedId,
        }));
      },

      selectItem: (id) => set({ selectedId: id }),

      clearAll: () => set(initialState),
    }),
    {
      name: '${storeName}-storage',
      // Only persist specific fields
      partialize: (state) => ({
        items: state.items,
        selectedId: state.selectedId,
      }),
    }
  )${devtoolsClose}
);

// Selectors
export const select${StoreType}Items = (state: ${StoreType}Store) => state.items;
export const select${StoreType}Count = (state: ${StoreType}Store) => state.items.length;
`;
}

function generateSliceStore(storeName: string, StoreType: string, options: StoreOptions): string {
  return `import { StateCreator } from 'zustand';

/**
 * ${StoreType} Slice - Composable store slice for Zustand
 * 
 * Usage with other slices:
 * 
 * const useStore = create<AllSlices>()((...a) => ({
 *   ...create${StoreType}Slice(...a),
 *   ...createOtherSlice(...a),
 * }));
 */

export interface ${StoreType}Item {
  id: string;
  name: string;
}

export interface ${StoreType}Slice {
  ${storeName}Items: ${StoreType}Item[];
  ${storeName}Loading: boolean;
  add${StoreType}: (item: Omit<${StoreType}Item, 'id'>) => void;
  remove${StoreType}: (id: string) => void;
  set${StoreType}Loading: (loading: boolean) => void;
}

export const create${StoreType}Slice: StateCreator<
  ${StoreType}Slice,
  [],
  [],
  ${StoreType}Slice
> = (set) => ({
  ${storeName}Items: [],
  ${storeName}Loading: false,

  add${StoreType}: (item) => {
    set((state) => ({
      ${storeName}Items: [
        ...state.${storeName}Items,
        { ...item, id: crypto.randomUUID() },
      ],
    }));
  },

  remove${StoreType}: (id) => {
    set((state) => ({
      ${storeName}Items: state.${storeName}Items.filter((item) => item.id !== id),
    }));
  },

  set${StoreType}Loading: (loading) => {
    set({ ${storeName}Loading: loading });
  },
});

// Example of combining slices:
/*
import { create } from 'zustand';
import { create${StoreType}Slice, ${StoreType}Slice } from './${toKebabCase(storeName)}.store';
import { createOtherSlice, OtherSlice } from './other.store';

type AllSlices = ${StoreType}Slice & OtherSlice;

export const useStore = create<AllSlices>()((...a) => ({
  ...create${StoreType}Slice(...a),
  ...createOtherSlice(...a),
}));
*/
`;
}
