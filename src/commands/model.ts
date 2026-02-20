import chalk from 'chalk';
import path from 'path';
import { loadConfig } from '../utils/config.js';
import { writeGeneratedFile, resolveOutputPath } from '../utils/file.js';
import { toPascalCase, toCamelCase, toSnakeCase, toKebabCase, pluralize } from '../utils/strings.js';

interface ModelOptions {
  supabase?: boolean;
  prisma?: boolean;
  drizzle?: boolean;
  validation?: boolean;
  dir?: string;
  force?: boolean;
}

export async function generateModel(name: string, options: ModelOptions): Promise<void> {
  const config = await loadConfig();
  const outputDir = options.dir || config.modelPath || 'src/models';
  
  const modelName = toPascalCase(name);
  const varName = toCamelCase(name);
  const tableName = toSnakeCase(pluralize(name));
  const fileName = toKebabCase(name);
  const filePath = resolveOutputPath(outputDir, fileName + '.model', '.ts');

  let content: string;

  if (options.prisma) {
    content = generatePrismaModel(modelName, varName, tableName, options);
  } else if (options.drizzle) {
    content = generateDrizzleModel(modelName, varName, tableName, options);
  } else {
    // Default: Supabase-compatible TypeScript model
    content = generateSupabaseModel(modelName, varName, tableName, options);
  }

  const written = await writeGeneratedFile(filePath, content, { overwrite: options.force });

  if (written) {
    console.log(chalk.dim(`\nUsage:`));
    console.log(chalk.cyan(`import { ${modelName}, create${modelName}, update${modelName} } from '@/models/${fileName}.model';`));
    
    if (options.validation) {
      console.log(chalk.dim(`\n⚠️  Requires: npm install zod`));
    }
  }
}

function generateSupabaseModel(ModelName: string, varName: string, tableName: string, options: ModelOptions): string {
  const zodImport = options.validation ? `import { z } from 'zod';\n\n` : '';
  const zodSchemas = options.validation ? generateZodSchemas(ModelName, varName) : '';

  return `${zodImport}/**
 * ${ModelName} Model
 * 
 * Supabase table: ${tableName}
 * 
 * SQL:
 * CREATE TABLE ${tableName} (
 *   id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 *   name TEXT NOT NULL,
 *   description TEXT,
 *   status TEXT DEFAULT 'active',
 *   created_at TIMESTAMPTZ DEFAULT NOW(),
 *   updated_at TIMESTAMPTZ DEFAULT NOW()
 * );
 */

// Types from Supabase
export interface ${ModelName}Row {
  id: string;
  name: string;
  description: string | null;
  status: ${ModelName}Status;
  created_at: string;
  updated_at: string;
}

export type ${ModelName}Status = 'active' | 'inactive' | 'archived';

// Insert type (for creating new records)
export interface ${ModelName}Insert {
  id?: string;
  name: string;
  description?: string | null;
  status?: ${ModelName}Status;
  created_at?: string;
  updated_at?: string;
}

// Update type (all fields optional)
export interface ${ModelName}Update {
  name?: string;
  description?: string | null;
  status?: ${ModelName}Status;
  updated_at?: string;
}

// Application type (with parsed dates)
export interface ${ModelName} {
  id: string;
  name: string;
  description: string | null;
  status: ${ModelName}Status;
  createdAt: Date;
  updatedAt: Date;
}

// Transform from database row to application type
export function to${ModelName}(row: ${ModelName}Row): ${ModelName} {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    status: row.status,
    createdAt: new Date(row.created_at),
    updatedAt: new Date(row.updated_at),
  };
}

// Transform from application type to insert
export function from${ModelName}(model: Omit<${ModelName}, 'id' | 'createdAt' | 'updatedAt'>): ${ModelName}Insert {
  return {
    name: model.name,
    description: model.description,
    status: model.status,
  };
}

// Supabase helpers
export const ${varName}Table = '${tableName}' as const;

export function create${ModelName}(data: Omit<${ModelName}Insert, 'id' | 'created_at' | 'updated_at'>): ${ModelName}Insert {
  return {
    ...data,
    status: data.status ?? 'active',
  };
}

export function update${ModelName}(data: ${ModelName}Update): ${ModelName}Update {
  return {
    ...data,
    updated_at: new Date().toISOString(),
  };
}

${zodSchemas}// Type guard
export function is${ModelName}(value: unknown): value is ${ModelName} {
  return (
    typeof value === 'object' &&
    value !== null &&
    'id' in value &&
    'name' in value &&
    'status' in value
  );
}

// Default values
export const default${ModelName}: Omit<${ModelName}, 'id' | 'createdAt' | 'updatedAt'> = {
  name: '',
  description: null,
  status: 'active',
};
`;
}

function generateZodSchemas(ModelName: string, varName: string): string {
  return `// Zod Schemas
export const ${varName}StatusSchema = z.enum(['active', 'inactive', 'archived']);

export const ${varName}Schema = z.object({
  id: z.string().uuid(),
  name: z.string().min(1, 'Name is required'),
  description: z.string().nullable(),
  status: ${varName}StatusSchema,
  createdAt: z.date(),
  updatedAt: z.date(),
});

export const ${varName}InsertSchema = z.object({
  name: z.string().min(1, 'Name is required').max(255),
  description: z.string().max(1000).nullable().optional(),
  status: ${varName}StatusSchema.optional().default('active'),
});

export const ${varName}UpdateSchema = ${varName}InsertSchema.partial();

export type ${ModelName}Validated = z.infer<typeof ${varName}Schema>;
export type ${ModelName}InsertValidated = z.infer<typeof ${varName}InsertSchema>;
export type ${ModelName}UpdateValidated = z.infer<typeof ${varName}UpdateSchema>;

`;
}

function generatePrismaModel(ModelName: string, varName: string, tableName: string, options: ModelOptions): string {
  return `/**
 * ${ModelName} Model (Prisma)
 * 
 * Add to schema.prisma:
 * 
 * model ${ModelName} {
 *   id          String   @id @default(uuid())
 *   name        String
 *   description String?
 *   status      ${ModelName}Status @default(active)
 *   createdAt   DateTime @default(now()) @map("created_at")
 *   updatedAt   DateTime @updatedAt @map("updated_at")
 *   
 *   @@map("${tableName}")
 * }
 * 
 * enum ${ModelName}Status {
 *   active
 *   inactive
 *   archived
 * }
 */

import { Prisma, ${ModelName} as Prisma${ModelName}, ${ModelName}Status } from '@prisma/client';

// Re-export Prisma types
export type { Prisma${ModelName} as ${ModelName}, ${ModelName}Status };

// Type aliases for convenience
export type ${ModelName}CreateInput = Prisma.${ModelName}CreateInput;
export type ${ModelName}UpdateInput = Prisma.${ModelName}UpdateInput;
export type ${ModelName}WhereInput = Prisma.${ModelName}WhereInput;
export type ${ModelName}OrderByInput = Prisma.${ModelName}OrderByWithRelationInput;

// Query helpers
export const ${varName}Select = {
  id: true,
  name: true,
  description: true,
  status: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.${ModelName}Select;

export const ${varName}OrderBy = {
  createdAt: 'desc',
} satisfies ${ModelName}OrderByInput;

// Factory functions
export function create${ModelName}Input(
  data: Pick<${ModelName}CreateInput, 'name'> & Partial<${ModelName}CreateInput>
): ${ModelName}CreateInput {
  return {
    name: data.name,
    description: data.description ?? null,
    status: data.status ?? 'active',
  };
}

export function update${ModelName}Input(
  data: Partial<${ModelName}UpdateInput>
): ${ModelName}UpdateInput {
  return { ...data };
}

// Type guard
export function is${ModelName}(value: unknown): value is Prisma${ModelName} {
  return (
    typeof value === 'object' &&
    value !== null &&
    'id' in value &&
    'name' in value
  );
}
`;
}

function generateDrizzleModel(ModelName: string, varName: string, tableName: string, options: ModelOptions): string {
  return `/**
 * ${ModelName} Model (Drizzle ORM)
 */

import { pgTable, uuid, text, timestamp, pgEnum } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';
import { z } from 'zod';

// Status enum
export const ${varName}StatusEnum = pgEnum('${varName}_status', ['active', 'inactive', 'archived']);

// Table definition
export const ${varName}Table = pgTable('${tableName}', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: text('name').notNull(),
  description: text('description'),
  status: ${varName}StatusEnum('status').default('active').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

// Types
export type ${ModelName} = typeof ${varName}Table.$inferSelect;
export type ${ModelName}Insert = typeof ${varName}Table.$inferInsert;

// Zod schemas (generated from Drizzle schema)
export const ${varName}SelectSchema = createSelectSchema(${varName}Table);
export const ${varName}InsertSchema = createInsertSchema(${varName}Table, {
  name: z.string().min(1, 'Name is required').max(255),
  description: z.string().max(1000).optional(),
}).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const ${varName}UpdateSchema = ${varName}InsertSchema.partial();

// Type exports from schemas
export type ${ModelName}Validated = z.infer<typeof ${varName}SelectSchema>;
export type ${ModelName}InsertValidated = z.infer<typeof ${varName}InsertSchema>;
export type ${ModelName}UpdateValidated = z.infer<typeof ${varName}UpdateSchema>;

// Helper functions
export function create${ModelName}(data: ${ModelName}InsertValidated): ${ModelName}Insert {
  return {
    ...data,
    status: data.status ?? 'active',
  };
}

export function update${ModelName}(data: ${ModelName}UpdateValidated): Partial<${ModelName}Insert> {
  return {
    ...data,
    updatedAt: new Date(),
  };
}
`;
}
