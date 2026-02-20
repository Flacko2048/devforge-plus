import chalk from 'chalk';
import path from 'path';
import { loadConfig, detectProjectType } from '../utils/config.js';
import { writeGeneratedFile, resolveOutputPath } from '../utils/file.js';
import { toCamelCase, toPascalCase, toKebabCase } from '../utils/strings.js';

interface ApiOptions {
  method?: string;
  crud?: boolean;
  trpc?: boolean;
  express?: boolean;
  dir?: string;
  force?: boolean;
}

export async function generateApi(name: string, options: ApiOptions): Promise<void> {
  const config = await loadConfig();
  const projectType = await detectProjectType();
  
  const outputDir = options.dir || config.apiPath || (
    projectType === 'nextjs' ? 'src/app/api' : 'src/api'
  );
  
  const routeName = toKebabCase(name);
  const TypeName = toPascalCase(name);
  
  let content: string;
  let filePath: string;
  let additionalFiles: Array<{ path: string; content: string }> = [];

  if (options.trpc) {
    filePath = path.join(outputDir, `${routeName}.router.ts`);
    content = generateTrpcRouter(routeName, TypeName, options.crud);
  } else if (options.express) {
    filePath = path.join(outputDir, `${routeName}.routes.ts`);
    content = generateExpressRouter(routeName, TypeName, options.crud);
  } else if (options.crud) {
    // Next.js App Router CRUD
    filePath = path.join(outputDir, routeName, 'route.ts');
    content = generateNextCrudRoute(routeName, TypeName);
    
    // Also generate [id] route
    additionalFiles.push({
      path: path.join(outputDir, routeName, '[id]', 'route.ts'),
      content: generateNextCrudIdRoute(routeName, TypeName),
    });
  } else {
    // Single Next.js route
    filePath = path.join(outputDir, routeName, 'route.ts');
    content = generateNextRoute(routeName, TypeName, options.method || 'GET');
  }

  const written = await writeGeneratedFile(filePath, content, { overwrite: options.force });
  
  for (const file of additionalFiles) {
    await writeGeneratedFile(file.path, file.content, { overwrite: options.force });
  }

  if (written) {
    console.log(chalk.dim(`\nEndpoint: /api/${routeName}`));
    if (options.crud) {
      console.log(chalk.dim(`  GET    /api/${routeName}      - List all`));
      console.log(chalk.dim(`  POST   /api/${routeName}      - Create`));
      console.log(chalk.dim(`  GET    /api/${routeName}/[id] - Get by ID`));
      console.log(chalk.dim(`  PATCH  /api/${routeName}/[id] - Update`));
      console.log(chalk.dim(`  DELETE /api/${routeName}/[id] - Delete`));
    }
  }
}

function generateNextRoute(routeName: string, TypeName: string, method: string): string {
  return `import { NextRequest, NextResponse } from 'next/server';

export interface ${TypeName}Response {
  success: boolean;
  data?: unknown;
  error?: string;
}

export async function ${method}(request: NextRequest): Promise<NextResponse<${TypeName}Response>> {
  try {
    // TODO: Implement ${method} handler
    
    return NextResponse.json({
      success: true,
      data: { message: '${TypeName} ${method} endpoint' },
    });
  } catch (error) {
    console.error('[${routeName}] ${method} error:', error);
    
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}
`;
}

function generateNextCrudRoute(routeName: string, TypeName: string): string {
  return `import { NextRequest, NextResponse } from 'next/server';

// Types
export interface ${TypeName} {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
}

export interface ${TypeName}CreateInput {
  name: string;
}

interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  meta?: {
    total?: number;
    page?: number;
    limit?: number;
  };
}

// GET /api/${routeName} - List all
export async function GET(
  request: NextRequest
): Promise<NextResponse<ApiResponse<${TypeName}[]>>> {
  try {
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1', 10);
    const limit = parseInt(searchParams.get('limit') || '10', 10);
    const search = searchParams.get('search') || '';

    // TODO: Fetch from database
    const items: ${TypeName}[] = [];
    const total = 0;

    return NextResponse.json({
      success: true,
      data: items,
      meta: { total, page, limit },
    });
  } catch (error) {
    console.error('[${routeName}] GET error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch items' },
      { status: 500 }
    );
  }
}

// POST /api/${routeName} - Create new
export async function POST(
  request: NextRequest
): Promise<NextResponse<ApiResponse<${TypeName}>>> {
  try {
    const body = (await request.json()) as ${TypeName}CreateInput;

    // Validation
    if (!body.name?.trim()) {
      return NextResponse.json(
        { success: false, error: 'Name is required' },
        { status: 400 }
      );
    }

    // TODO: Save to database
    const newItem: ${TypeName} = {
      id: crypto.randomUUID(),
      name: body.name,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    return NextResponse.json(
      { success: true, data: newItem },
      { status: 201 }
    );
  } catch (error) {
    console.error('[${routeName}] POST error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to create item' },
      { status: 500 }
    );
  }
}
`;
}

function generateNextCrudIdRoute(routeName: string, TypeName: string): string {
  return `import { NextRequest, NextResponse } from 'next/server';

export interface ${TypeName} {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
}

interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
}

interface RouteParams {
  params: Promise<{ id: string }>;
}

// GET /api/${routeName}/[id] - Get by ID
export async function GET(
  request: NextRequest,
  context: RouteParams
): Promise<NextResponse<ApiResponse<${TypeName}>>> {
  try {
    const { id } = await context.params;

    // TODO: Fetch from database
    const item: ${TypeName} | null = null;

    if (!item) {
      return NextResponse.json(
        { success: false, error: 'Not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, data: item });
  } catch (error) {
    console.error('[${routeName}] GET [id] error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch item' },
      { status: 500 }
    );
  }
}

// PATCH /api/${routeName}/[id] - Update
export async function PATCH(
  request: NextRequest,
  context: RouteParams
): Promise<NextResponse<ApiResponse<${TypeName}>>> {
  try {
    const { id } = await context.params;
    const body = await request.json();

    // TODO: Update in database
    const item: ${TypeName} | null = null;

    if (!item) {
      return NextResponse.json(
        { success: false, error: 'Not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, data: item });
  } catch (error) {
    console.error('[${routeName}] PATCH error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to update item' },
      { status: 500 }
    );
  }
}

// DELETE /api/${routeName}/[id] - Delete
export async function DELETE(
  request: NextRequest,
  context: RouteParams
): Promise<NextResponse<ApiResponse>> {
  try {
    const { id } = await context.params;

    // TODO: Delete from database

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('[${routeName}] DELETE error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to delete item' },
      { status: 500 }
    );
  }
}
`;
}

function generateTrpcRouter(routeName: string, TypeName: string, crud?: boolean): string {
  return `import { z } from 'zod';
import { router, publicProcedure, protectedProcedure } from '../trpc';

// Schemas
const ${TypeName}Schema = z.object({
  id: z.string(),
  name: z.string(),
  createdAt: z.date(),
  updatedAt: z.date(),
});

const Create${TypeName}Schema = z.object({
  name: z.string().min(1, 'Name is required'),
});

const Update${TypeName}Schema = Create${TypeName}Schema.partial();

export type ${TypeName} = z.infer<typeof ${TypeName}Schema>;

// Router
export const ${routeName}Router = router({
  // List all
  list: publicProcedure
    .input(z.object({
      limit: z.number().min(1).max(100).default(10),
      cursor: z.string().optional(),
    }))
    .query(async ({ input }) => {
      // TODO: Implement pagination
      return { items: [], nextCursor: null };
    }),

  // Get by ID
  byId: publicProcedure
    .input(z.string())
    .query(async ({ input: id }) => {
      // TODO: Fetch from database
      return null;
    }),

  // Create
  create: protectedProcedure
    .input(Create${TypeName}Schema)
    .mutation(async ({ input, ctx }) => {
      // TODO: Create in database
      return { id: crypto.randomUUID(), ...input };
    }),

  // Update
  update: protectedProcedure
    .input(z.object({
      id: z.string(),
      data: Update${TypeName}Schema,
    }))
    .mutation(async ({ input }) => {
      // TODO: Update in database
      return { id: input.id, ...input.data };
    }),

  // Delete
  delete: protectedProcedure
    .input(z.string())
    .mutation(async ({ input: id }) => {
      // TODO: Delete from database
      return { success: true };
    }),
});
`;
}

function generateExpressRouter(routeName: string, TypeName: string, crud?: boolean): string {
  return `import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';

const router = Router();

// Types
interface ${TypeName} {
  id: string;
  name: string;
  createdAt: Date;
  updatedAt: Date;
}

// Schemas
const Create${TypeName}Schema = z.object({
  name: z.string().min(1),
});

const Update${TypeName}Schema = Create${TypeName}Schema.partial();

// Middleware: Validate request body
const validate = (schema: z.ZodType) => (req: Request, res: Response, next: NextFunction) => {
  const result = schema.safeParse(req.body);
  if (!result.success) {
    return res.status(400).json({
      success: false,
      errors: result.error.flatten().fieldErrors,
    });
  }
  req.body = result.data;
  next();
};

// GET /${routeName} - List all
router.get('/', async (req: Request, res: Response) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 10;
    
    // TODO: Fetch from database
    const items: ${TypeName}[] = [];
    
    res.json({ success: true, data: items, meta: { page, limit } });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to fetch items' });
  }
});

// GET /${routeName}/:id - Get by ID
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    
    // TODO: Fetch from database
    const item: ${TypeName} | null = null;
    
    if (!item) {
      return res.status(404).json({ success: false, error: 'Not found' });
    }
    
    res.json({ success: true, data: item });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to fetch item' });
  }
});

// POST /${routeName} - Create
router.post('/', validate(Create${TypeName}Schema), async (req: Request, res: Response) => {
  try {
    const body = req.body;
    
    // TODO: Save to database
    const newItem: ${TypeName} = {
      id: crypto.randomUUID(),
      ...body,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    
    res.status(201).json({ success: true, data: newItem });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to create item' });
  }
});

// PATCH /${routeName}/:id - Update
router.patch('/:id', validate(Update${TypeName}Schema), async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const updates = req.body;
    
    // TODO: Update in database
    
    res.json({ success: true, data: { id, ...updates } });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to update item' });
  }
});

// DELETE /${routeName}/:id - Delete
router.delete('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    
    // TODO: Delete from database
    
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to delete item' });
  }
});

export default router;
`;
}
