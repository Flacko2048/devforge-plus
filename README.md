# ⚡ DevForge Plus

Extension pack for [DevForge CLI](https://github.com/Flacko2048/devforge) - adds 7 powerful generators for React + TypeScript development.

## 🚀 Features

| Generator | Description | Alias |
|-----------|-------------|-------|
| `hook` | Custom React hooks with multiple patterns | `h` |
| `store` | Zustand state stores | `s` |
| `api` | API routes (Next.js, tRPC, Express) | `a` |
| `test` | Test files (Vitest, Playwright) | `t` |
| `context` | React context with providers | `ctx` |
| `layout` | Layout components (dashboard, auth, sidebar) | `l` |
| `model` | TypeScript models (Supabase, Prisma, Drizzle) | `m` |

## 📦 Installation

```bash
# Install globally
npm install -g @devforge/plus

# Or as a dev dependency
npm install -D @devforge/plus
```

## 📖 Usage

### Hook Generator

Generate custom React hooks with various patterns:

```bash
# Basic state hook
devforge-plus hook useCounter

# Async data fetching hook
devforge-plus hook useProducts --async

# Reducer-based hook
devforge-plus hook useCart --reducer

# All patterns available:
# --state     useState pattern (default)
# --effect    useEffect pattern
# --callback  useCallback pattern
# --memo      useMemo pattern
# --reducer   useReducer pattern
# --async     Async fetch with loading/error states
```

### Store Generator (Zustand)

Generate Zustand stores:

```bash
# Basic store
devforge-plus store cart

# With localStorage persistence
devforge-plus store cart --persist

# With Redux DevTools
devforge-plus store cart --devtools

# Composable slice pattern
devforge-plus store user --slice
```

### API Generator

Generate API routes:

```bash
# Single Next.js route
devforge-plus api products

# Full CRUD endpoints
devforge-plus api products --crud
# Creates:
#   /api/products/route.ts      (GET list, POST create)
#   /api/products/[id]/route.ts (GET one, PATCH, DELETE)

# tRPC router
devforge-plus api products --trpc

# Express router
devforge-plus api products --express
```

### Test Generator

Generate test files:

```bash
# Component test
devforge-plus test Button

# Hook test
devforge-plus test useCounter --hook

# Store test
devforge-plus test cart --store

# API test
devforge-plus test products --api

# Playwright E2E test
devforge-plus test checkout --e2e
```

### Context Generator

Generate React context with provider:

```bash
# Basic context with useState
devforge-plus context Theme

# With useReducer pattern
devforge-plus context Auth --reducer
```

### Layout Generator

Generate layout components:

```bash
# Basic layout
devforge-plus layout Main

# Dashboard layout
devforge-plus layout Admin --dashboard

# Auth layout (login/signup)
devforge-plus layout Auth --auth

# Sidebar layout
devforge-plus layout App --sidebar
```

### Model Generator

Generate TypeScript models/schemas:

```bash
# Supabase-compatible model (default)
devforge-plus model Product

# With Zod validation
devforge-plus model Product --validation

# Prisma helpers
devforge-plus model Product --prisma

# Drizzle ORM schema
devforge-plus model Product --drizzle
```

## ⚙️ Configuration

Create `devforge-plus.config.js` (or use existing `devforge.config.js`):

```javascript
export default {
  // Custom paths
  hookPath: 'src/hooks',
  storePath: 'src/stores',
  apiPath: 'src/app/api',
  contextPath: 'src/contexts',
  layoutPath: 'src/layouts',
  modelPath: 'src/models',
  testPath: '__tests__',
  
  // Test settings
  testSuffix: '.test.tsx', // or '.spec.tsx'
};
```

## 🔧 Common Options

All generators support:

- `--dir <path>` - Custom output directory
- `--force` - Overwrite existing files

## 📚 Examples

```bash
# See all generators
devforge-plus list

# View examples
devforge-plus examples

# Get help for any command
devforge-plus hook --help
```

## 🏗️ Integration with DevForge

DevForge Plus is designed to complement the original DevForge CLI:

```bash
# Create project with DevForge
devforge create my-app

# Enhance with DevForge Plus generators
cd my-app
devforge-plus hook useAuth --async
devforge-plus store auth --persist
devforge-plus api auth --crud
devforge-plus test auth --api
```

## 📝 Generated Code Quality

All generated code follows best practices:

- ✅ TypeScript with strict types
- ✅ ESM modules
- ✅ React 18+ patterns
- ✅ Proper cleanup and error handling
- ✅ Accessibility considerations
- ✅ Performance optimizations (memoization)
- ✅ Testing patterns included

## 🤝 Contributing

Contributions welcome! This extension is designed to grow with the DevForge ecosystem.

## 📄 License

MIT © Samuel
