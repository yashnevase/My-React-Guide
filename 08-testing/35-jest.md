# Chapter 35: Jest - Unit Testing

> "Jest makes testing JavaScript delightful. Master it for fast, reliable unit tests."

---

## Table of Contents
- [Jest Basics](#jest-basics)
- [Matchers](#matchers)
- [Mocking](#mocking)
- [Async Testing](#async-testing)
- [Setup and Teardown](#setup-and-teardown)
- [Snapshot Testing](#snapshot-testing)
- [Code Coverage](#code-coverage)
- [Production Patterns](#production-patterns)
- [Interview Questions](#interview-questions)

---

## Jest Basics

### Installation

```bash
npm install --save-dev jest @types/jest
```

---

### Configuration

```js
// jest.config.js
module.exports = {
  testEnvironment: 'jsdom',
  setupFilesAfterEnv: ['<rootDir>/src/setupTests.ts'],
  moduleNameMapper: {
    '\\.(css|less|scss)$': 'identity-obj-proxy',
    '^@/(.*)$': '<rootDir>/src/$1'
  },
  collectCoverageFrom: [
    'src/**/*.{ts,tsx}',
    '!src/**/*.d.ts',
    '!src/**/*.stories.tsx'
  ],
  coverageThresholds: {
    global: {
      branches: 80,
      functions: 80,
      lines: 80,
      statements: 80
    }
  }
};
```

---

### Basic Test

```tsx
// sum.ts
export function sum(a: number, b: number): number {
  return a + b;
}

// sum.test.ts
import { sum } from './sum';

describe('sum', () => {
  it('adds two numbers', () => {
    expect(sum(1, 2)).toBe(3);
  });
  
  it('handles negative numbers', () => {
    expect(sum(-1, -2)).toBe(-3);
  });
  
  it('handles zero', () => {
    expect(sum(0, 0)).toBe(0);
  });
});
```

---

### Test Structure

```tsx
describe('Calculator', () => {
  // Nested describe for organization
  describe('add', () => {
    it('adds positive numbers', () => {
      expect(add(1, 2)).toBe(3);
    });
    
    it('adds negative numbers', () => {
      expect(add(-1, -2)).toBe(-3);
    });
  });
  
  describe('subtract', () => {
    it('subtracts numbers', () => {
      expect(subtract(5, 3)).toBe(2);
    });
  });
});
```

---

## Matchers

### Equality Matchers

```tsx
// Primitive values
expect(2 + 2).toBe(4);
expect('hello').toBe('hello');
expect(true).toBe(true);

// Objects and arrays (deep equality)
expect({ name: 'John' }).toEqual({ name: 'John' });
expect([1, 2, 3]).toEqual([1, 2, 3]);

// Not equal
expect(2 + 2).not.toBe(5);
```

---

### Truthiness Matchers

```tsx
// Null/undefined
expect(null).toBeNull();
expect(undefined).toBeUndefined();
expect('hello').toBeDefined();

// Truthy/falsy
expect(1).toBeTruthy();
expect(0).toBeFalsy();
expect('').toBeFalsy();
expect('hello').toBeTruthy();
```

---

### Number Matchers

```tsx
// Comparison
expect(10).toBeGreaterThan(5);
expect(10).toBeGreaterThanOrEqual(10);
expect(5).toBeLessThan(10);
expect(5).toBeLessThanOrEqual(5);

// Floating point
expect(0.1 + 0.2).toBeCloseTo(0.3);
```

---

### String Matchers

```tsx
// Substring
expect('Hello World').toContain('World');

// Regex
expect('Hello World').toMatch(/World/);
expect('test@example.com').toMatch(/^[\w-\.]+@([\w-]+\.)+[\w-]{2,4}$/);
```

---

### Array Matchers

```tsx
const fruits = ['apple', 'banana', 'orange'];

// Contains
expect(fruits).toContain('banana');

// Length
expect(fruits).toHaveLength(3);

// Contains object
const users = [
  { id: 1, name: 'John' },
  { id: 2, name: 'Jane' }
];

expect(users).toContainEqual({ id: 1, name: 'John' });
```

---

### Object Matchers

```tsx
const user = {
  id: 1,
  name: 'John',
  email: 'john@example.com'
};

// Exact match
expect(user).toEqual({
  id: 1,
  name: 'John',
  email: 'john@example.com'
});

// Partial match
expect(user).toMatchObject({
  name: 'John'
});

// Has property
expect(user).toHaveProperty('email');
expect(user).toHaveProperty('email', 'john@example.com');
```

---

### Exception Matchers

```tsx
function throwError() {
  throw new Error('Something went wrong');
}

// Function throws
expect(() => throwError()).toThrow();
expect(() => throwError()).toThrow('Something went wrong');
expect(() => throwError()).toThrow(/went wrong/);
expect(() => throwError()).toThrow(Error);
```

---

## Mocking

### Mock Functions

```tsx
// Create mock
const mockFn = jest.fn();

// Call mock
mockFn('hello');
mockFn('world');

// Assertions
expect(mockFn).toHaveBeenCalled();
expect(mockFn).toHaveBeenCalledTimes(2);
expect(mockFn).toHaveBeenCalledWith('hello');
expect(mockFn).toHaveBeenLastCalledWith('world');
```

---

### Mock Return Values

```tsx
const mockFn = jest.fn();

// Return value
mockFn.mockReturnValue(42);
expect(mockFn()).toBe(42);

// Return value once
mockFn.mockReturnValueOnce(1).mockReturnValueOnce(2);
expect(mockFn()).toBe(1);
expect(mockFn()).toBe(2);
expect(mockFn()).toBeUndefined();

// Return promise
mockFn.mockResolvedValue('success');
await expect(mockFn()).resolves.toBe('success');

// Reject promise
mockFn.mockRejectedValue(new Error('failed'));
await expect(mockFn()).rejects.toThrow('failed');
```

---

### Mock Implementation

```tsx
const mockFn = jest.fn((x, y) => x + y);

expect(mockFn(1, 2)).toBe(3);
expect(mockFn).toHaveBeenCalledWith(1, 2);

// Change implementation
mockFn.mockImplementation((x, y) => x * y);
expect(mockFn(2, 3)).toBe(6);

// Implementation once
mockFn.mockImplementationOnce(() => 'first')
      .mockImplementationOnce(() => 'second');

expect(mockFn()).toBe('first');
expect(mockFn()).toBe('second');
```

---

### Mock Modules

```tsx
// api.ts
export async function fetchUser(id: string) {
  const response = await fetch(`/api/users/${id}`);
  return response.json();
}

// component.test.ts
import { fetchUser } from './api';

jest.mock('./api');

const mockFetchUser = fetchUser as jest.MockedFunction<typeof fetchUser>;

describe('UserProfile', () => {
  it('displays user data', async () => {
    mockFetchUser.mockResolvedValue({
      id: '1',
      name: 'John Doe'
    });
    
    render(<UserProfile userId="1" />);
    
    expect(await screen.findByText('John Doe')).toBeInTheDocument();
  });
});
```

---

### Partial Mocks

```tsx
// utils.ts
export function add(a: number, b: number) {
  return a + b;
}

export function multiply(a: number, b: number) {
  return a * b;
}

// test.ts
jest.mock('./utils', () => ({
  ...jest.requireActual('./utils'),
  multiply: jest.fn()
}));

import { add, multiply } from './utils';

// add is real, multiply is mocked
expect(add(1, 2)).toBe(3);

(multiply as jest.Mock).mockReturnValue(10);
expect(multiply(2, 3)).toBe(10);
```

---

### Spy on Methods

```tsx
const user = {
  getName() {
    return 'John';
  }
};

const spy = jest.spyOn(user, 'getName');

user.getName();

expect(spy).toHaveBeenCalled();

// Restore original
spy.mockRestore();
```

---

## Async Testing

### Promises

```tsx
// Return promise
it('fetches user', () => {
  return fetchUser('1').then(user => {
    expect(user.name).toBe('John');
  });
});

// Async/await
it('fetches user', async () => {
  const user = await fetchUser('1');
  expect(user.name).toBe('John');
});

// Resolves/rejects
it('fetches user', async () => {
  await expect(fetchUser('1')).resolves.toEqual({
    id: '1',
    name: 'John'
  });
});

it('handles error', async () => {
  await expect(fetchUser('invalid')).rejects.toThrow('Not found');
});
```

---

### Callbacks

```tsx
function fetchData(callback: (data: string) => void) {
  setTimeout(() => {
    callback('data');
  }, 100);
}

it('fetches data', (done) => {
  fetchData((data) => {
    expect(data).toBe('data');
    done();
  });
});
```

---

### Timers

```tsx
jest.useFakeTimers();

it('calls callback after timeout', () => {
  const callback = jest.fn();
  
  setTimeout(callback, 1000);
  
  // Fast-forward time
  jest.advanceTimersByTime(1000);
  
  expect(callback).toHaveBeenCalled();
});

it('calls callback on interval', () => {
  const callback = jest.fn();
  
  setInterval(callback, 1000);
  
  // Fast-forward 3 seconds
  jest.advanceTimersByTime(3000);
  
  expect(callback).toHaveBeenCalledTimes(3);
});

// Run all timers
jest.runAllTimers();

// Run only pending timers
jest.runOnlyPendingTimers();

// Restore real timers
jest.useRealTimers();
```

---

## Setup and Teardown

### Before/After Each

```tsx
describe('Database', () => {
  let db: Database;
  
  beforeEach(() => {
    // Runs before each test
    db = new Database();
    db.connect();
  });
  
  afterEach(() => {
    // Runs after each test
    db.disconnect();
  });
  
  it('inserts data', () => {
    db.insert({ name: 'John' });
    expect(db.count()).toBe(1);
  });
  
  it('deletes data', () => {
    db.insert({ name: 'John' });
    db.delete('John');
    expect(db.count()).toBe(0);
  });
});
```

---

### Before/After All

```tsx
describe('API', () => {
  beforeAll(() => {
    // Runs once before all tests
    server.listen();
  });
  
  afterAll(() => {
    // Runs once after all tests
    server.close();
  });
  
  it('fetches users', async () => {
    const users = await fetchUsers();
    expect(users).toHaveLength(2);
  });
});
```

---

### Scoped Setup

```tsx
describe('Calculator', () => {
  let calculator: Calculator;
  
  beforeEach(() => {
    calculator = new Calculator();
  });
  
  describe('add', () => {
    beforeEach(() => {
      // Additional setup for add tests
      calculator.setMode('add');
    });
    
    it('adds numbers', () => {
      expect(calculator.calculate(1, 2)).toBe(3);
    });
  });
});
```

---

## Snapshot Testing

### Component Snapshots

```tsx
import renderer from 'react-test-renderer';

it('renders correctly', () => {
  const tree = renderer.create(<Button>Click me</Button>).toJSON();
  expect(tree).toMatchSnapshot();
});

// First run: creates snapshot file
// Subsequent runs: compares to snapshot
// Update snapshots: jest -u
```

---

### Inline Snapshots

```tsx
it('formats price', () => {
  expect(formatPrice(10)).toMatchInlineSnapshot(`"$10.00"`);
});
```

---

### Property Matchers

```tsx
it('creates user', () => {
  const user = createUser();
  
  expect(user).toMatchSnapshot({
    id: expect.any(String),
    createdAt: expect.any(Date)
  });
});
```

---

### When to Use Snapshots

```tsx
// ✅ Good: UI components
it('renders button', () => {
  const tree = renderer.create(<Button>Click</Button>).toJSON();
  expect(tree).toMatchSnapshot();
});

// ✅ Good: Complex objects
it('generates config', () => {
  const config = generateConfig();
  expect(config).toMatchSnapshot();
});

// ❌ Bad: Dynamic data
it('gets current time', () => {
  expect(getCurrentTime()).toMatchSnapshot(); // Changes every run
});

// ❌ Bad: Large outputs
it('fetches all users', () => {
  const users = fetchAllUsers(); // 1000+ users
  expect(users).toMatchSnapshot(); // Hard to review
});
```

---

## Code Coverage

### Running Coverage

```bash
# Run tests with coverage
jest --coverage

# Coverage for specific files
jest --coverage --collectCoverageFrom="src/utils/**/*.ts"

# Watch mode with coverage
jest --watch --coverage
```

---

### Coverage Report

```
--------------------|---------|----------|---------|---------|
File                | % Stmts | % Branch | % Funcs | % Lines |
--------------------|---------|----------|---------|---------|
All files           |   85.71 |    83.33 |   88.89 |   85.71 |
 utils              |   90.00 |    85.00 |   92.00 |   90.00 |
  formatPrice.ts    |   95.00 |    90.00 |   95.00 |   95.00 |
  validation.ts     |   85.00 |    80.00 |   89.00 |   85.00 |
 components         |   80.00 |    80.00 |   85.00 |   80.00 |
  Button.tsx        |   85.00 |    85.00 |   90.00 |   85.00 |
  Input.tsx         |   75.00 |    75.00 |   80.00 |   75.00 |
--------------------|---------|----------|---------|---------|
```

---

### Coverage Thresholds

```js
// jest.config.js
module.exports = {
  coverageThresholds: {
    global: {
      branches: 80,
      functions: 80,
      lines: 80,
      statements: 80
    },
    './src/utils/': {
      branches: 90,
      functions: 90,
      lines: 90,
      statements: 90
    }
  }
};
```

---

### Ignore Coverage

```tsx
// Ignore next line
/* istanbul ignore next */
if (process.env.NODE_ENV === 'development') {
  console.log('Debug mode');
}

// Ignore function
/* istanbul ignore next */
function debugOnly() {
  console.log('Debug');
}

// Ignore file
/* istanbul ignore file */
```

---

## Production Patterns

### Test Utilities

```tsx
// test-utils.ts
export function createMockUser(overrides = {}) {
  return {
    id: '1',
    name: 'John Doe',
    email: 'john@example.com',
    ...overrides
  };
}

export function createMockPost(overrides = {}) {
  return {
    id: '1',
    title: 'Test Post',
    content: 'Content',
    authorId: '1',
    ...overrides
  };
}

// Usage
it('displays user', () => {
  const user = createMockUser({ name: 'Jane' });
  render(<UserProfile user={user} />);
  
  expect(screen.getByText('Jane')).toBeInTheDocument();
});
```

---

### Custom Matchers

```tsx
// custom-matchers.ts
expect.extend({
  toBeWithinRange(received: number, floor: number, ceiling: number) {
    const pass = received >= floor && received <= ceiling;
    
    return {
      pass,
      message: () =>
        pass
          ? `expected ${received} not to be within range ${floor} - ${ceiling}`
          : `expected ${received} to be within range ${floor} - ${ceiling}`
    };
  }
});

// Usage
expect(100).toBeWithinRange(90, 110);
```

---

### Test Data Builders

```tsx
class UserBuilder {
  private user: Partial<User> = {
    id: '1',
    name: 'John Doe',
    email: 'john@example.com',
    role: 'user'
  };
  
  withId(id: string) {
    this.user.id = id;
    return this;
  }
  
  withName(name: string) {
    this.user.name = name;
    return this;
  }
  
  withRole(role: 'user' | 'admin') {
    this.user.role = role;
    return this;
  }
  
  build(): User {
    return this.user as User;
  }
}

// Usage
const admin = new UserBuilder()
  .withName('Admin User')
  .withRole('admin')
  .build();

const user = new UserBuilder()
  .withId('2')
  .withName('Regular User')
  .build();
```

---

### Parameterized Tests

```tsx
describe.each([
  [1, 2, 3],
  [2, 3, 5],
  [5, 5, 10]
])('add(%i, %i)', (a, b, expected) => {
  it(`returns ${expected}`, () => {
    expect(add(a, b)).toBe(expected);
  });
});

// Or with objects
describe.each([
  { input: 'hello', expected: 'HELLO' },
  { input: 'world', expected: 'WORLD' },
  { input: '', expected: '' }
])('toUpperCase($input)', ({ input, expected }) => {
  it(`returns ${expected}`, () => {
    expect(input.toUpperCase()).toBe(expected);
  });
});
```

---

## Interview Questions

### Mid Level

**Q: How do you mock functions and modules in Jest? When would you use each approach?**

✅ **Strong Answer**:
"Jest provides several mocking approaches:

**1. Mock Functions (jest.fn()):**
For callbacks and simple functions.

```tsx
const mockCallback = jest.fn();

// Call it
mockCallback('hello');

// Assert
expect(mockCallback).toHaveBeenCalledWith('hello');

// Mock return value
mockCallback.mockReturnValue(42);
expect(mockCallback()).toBe(42);

// Mock implementation
mockCallback.mockImplementation((x) => x * 2);
expect(mockCallback(5)).toBe(10);
```

**When to use:**
- Testing callbacks
- Testing event handlers
- Simple function mocking

**2. Mock Modules (jest.mock()):**
For entire modules.

```tsx
// api.ts
export async function fetchUser(id: string) {
  const res = await fetch(`/api/users/${id}`);
  return res.json();
}

// test.ts
jest.mock('./api');

import { fetchUser } from './api';

const mockFetchUser = fetchUser as jest.MockedFunction<typeof fetchUser>;

mockFetchUser.mockResolvedValue({ id: '1', name: 'John' });

// Test uses mocked version
const user = await fetchUser('1');
expect(user.name).toBe('John');
```

**When to use:**
- Mocking API calls
- Mocking external dependencies
- Isolating unit tests

**3. Partial Mocks:**
Mock some exports, keep others real.

```tsx
jest.mock('./utils', () => ({
  ...jest.requireActual('./utils'),
  fetchData: jest.fn() // Only mock this one
}));
```

**When to use:**
- Need some real functions
- Only mock specific exports

**4. Spy (jest.spyOn()):**
Mock while keeping original.

```tsx
const user = {
  getName() { return 'John'; }
};

const spy = jest.spyOn(user, 'getName');

// Still calls original
expect(user.getName()).toBe('John');

// But can assert
expect(spy).toHaveBeenCalled();

// Can mock return
spy.mockReturnValue('Jane');
expect(user.getName()).toBe('Jane');

// Restore
spy.mockRestore();
```

**When to use:**
- Need to track calls
- Want to keep original behavior
- Testing method calls

**Real example:**

```tsx
// Component
function UserProfile({ userId }) {
  const [user, setUser] = useState(null);
  
  useEffect(() => {
    fetchUser(userId).then(setUser);
  }, [userId]);
  
  return <div>{user?.name}</div>;
}

// Test
jest.mock('./api');

it('displays user', async () => {
  mockFetchUser.mockResolvedValue({ id: '1', name: 'John' });
  
  render(<UserProfile userId="1" />);
  
  expect(await screen.findByText('John')).toBeInTheDocument();
});
```

**Best practices:**
- Clear mocks between tests: `jest.clearAllMocks()`
- Mock at module level for consistency
- Use TypeScript for type-safe mocks
- Restore spies after use"

---

### Senior Level

**Q: Design a comprehensive testing setup for a large React application using Jest. Include test utilities, custom matchers, mock strategies, and performance optimization.**

✅ **Strong Answer**:
"I'd build a complete Jest testing infrastructure:

**1. Jest Configuration:**

```js
// jest.config.js
module.exports = {
  // Environment
  testEnvironment: 'jsdom',
  
  // Setup
  setupFilesAfterEnv: ['<rootDir>/src/setupTests.ts'],
  
  // Module resolution
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1',
    '\\.(css|less|scss)$': 'identity-obj-proxy',
    '\\.(jpg|jpeg|png|gif|svg)$': '<rootDir>/__mocks__/fileMock.js'
  },
  
  // Transform
  transform: {
    '^.+\\.(ts|tsx)$': ['ts-jest', {
      tsconfig: {
        jsx: 'react'
      }
    }]
  },
  
  // Coverage
  collectCoverageFrom: [
    'src/**/*.{ts,tsx}',
    '!src/**/*.d.ts',
    '!src/**/*.stories.tsx',
    '!src/index.tsx'
  ],
  
  coverageThresholds: {
    global: {
      branches: 80,
      functions: 80,
      lines: 80,
      statements: 80
    },
    './src/utils/': {
      branches: 90,
      functions: 90,
      lines: 90,
      statements: 90
    }
  },
  
  // Performance
  maxWorkers: '50%',
  testTimeout: 10000,
  
  // Cache
  cacheDirectory: '<rootDir>/.jest-cache'
};
```

**2. Test Setup:**

```tsx
// setupTests.ts
import '@testing-library/jest-dom';
import { server } from './mocks/server';
import { cleanup } from '@testing-library/react';

// MSW server
beforeAll(() => server.listen());
afterEach(() => {
  server.resetHandlers();
  cleanup();
  jest.clearAllMocks();
});
afterAll(() => server.close());

// Custom matchers
expect.extend({
  toBeWithinRange(received: number, floor: number, ceiling: number) {
    const pass = received >= floor && received <= ceiling;
    return {
      pass,
      message: () =>
        pass
          ? `expected ${received} not to be within range ${floor} - ${ceiling}`
          : `expected ${received} to be within range ${floor} - ${ceiling}`
    };
  },
  
  toHaveBeenCalledWithMatch(received: jest.Mock, expected: any) {
    const calls = received.mock.calls;
    const pass = calls.some(call =>
      JSON.stringify(call[0]) === JSON.stringify(expected)
    );
    
    return {
      pass,
      message: () =>
        pass
          ? `expected mock not to have been called with ${JSON.stringify(expected)}`
          : `expected mock to have been called with ${JSON.stringify(expected)}`
    };
  }
});

// Global mocks
global.matchMedia = jest.fn().mockImplementation(query => ({
  matches: false,
  media: query,
  onchange: null,
  addListener: jest.fn(),
  removeListener: jest.fn(),
  addEventListener: jest.fn(),
  removeEventListener: jest.fn(),
  dispatchEvent: jest.fn()
}));

// Suppress console errors in tests
const originalError = console.error;
beforeAll(() => {
  console.error = (...args: any[]) => {
    if (
      typeof args[0] === 'string' &&
      args[0].includes('Warning: ReactDOM.render')
    ) {
      return;
    }
    originalError.call(console, ...args);
  };
});

afterAll(() => {
  console.error = originalError;
});
```

**3. Test Utilities:**

```tsx
// test-utils.tsx
import { render, RenderOptions } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter } from 'react-router-dom';
import { AuthProvider } from '@/contexts/AuthContext';

// Create query client for tests
function createTestQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
        cacheTime: 0
      }
    }
  });
}

// Custom render with providers
interface CustomRenderOptions extends Omit<RenderOptions, 'wrapper'> {
  initialRoute?: string;
  user?: User | null;
}

export function renderWithProviders(
  ui: React.ReactElement,
  {
    initialRoute = '/',
    user = null,
    ...renderOptions
  }: CustomRenderOptions = {}
) {
  const queryClient = createTestQueryClient();
  
  window.history.pushState({}, 'Test page', initialRoute);
  
  function Wrapper({ children }: { children: React.ReactNode }) {
    return (
      <QueryClientProvider client={queryClient}>
        <BrowserRouter>
          <AuthProvider initialUser={user}>
            {children}
          </AuthProvider>
        </BrowserRouter>
      </QueryClientProvider>
    );
  }
  
  return {
    ...render(ui, { wrapper: Wrapper, ...renderOptions }),
    queryClient
  };
}

// Re-export everything
export * from '@testing-library/react';
export { renderWithProviders as render };
```

**4. Test Data Factories:**

```tsx
// factories.ts
import { faker } from '@faker-js/faker';

export class UserFactory {
  private user: Partial<User> = {};
  
  static create(overrides: Partial<User> = {}): User {
    return new UserFactory().build(overrides);
  }
  
  static createMany(count: number, overrides: Partial<User> = {}): User[] {
    return Array.from({ length: count }, () => this.create(overrides));
  }
  
  withId(id: string) {
    this.user.id = id;
    return this;
  }
  
  withName(name: string) {
    this.user.name = name;
    return this;
  }
  
  withEmail(email: string) {
    this.user.email = email;
    return this;
  }
  
  asAdmin() {
    this.user.role = 'admin';
    return this;
  }
  
  build(overrides: Partial<User> = {}): User {
    return {
      id: faker.string.uuid(),
      name: faker.person.fullName(),
      email: faker.internet.email(),
      role: 'user',
      createdAt: faker.date.past().toISOString(),
      ...this.user,
      ...overrides
    };
  }
}

// Usage
const user = UserFactory.create();
const admin = UserFactory.create().asAdmin().build();
const users = UserFactory.createMany(10);
```

**5. Mock Strategies:**

```tsx
// mocks/handlers.ts
import { rest } from 'msw';

export const handlers = [
  rest.get('/api/users', (req, res, ctx) => {
    return res(
      ctx.json([
        { id: '1', name: 'John Doe' },
        { id: '2', name: 'Jane Doe' }
      ])
    );
  }),
  
  rest.get('/api/users/:id', (req, res, ctx) => {
    const { id } = req.params;
    return res(
      ctx.json({ id, name: 'John Doe' })
    );
  }),
  
  rest.post('/api/users', async (req, res, ctx) => {
    const body = await req.json();
    return res(
      ctx.json({ id: '3', ...body })
    );
  })
];

// mocks/server.ts
import { setupServer } from 'msw/node';
import { handlers } from './handlers';

export const server = setupServer(...handlers);
```

**6. Performance Optimization:**

```tsx
// Parallel execution
// package.json
{
  "scripts": {
    "test": "jest --maxWorkers=50%",
    "test:ci": "jest --maxWorkers=2"
  }
}

// Test sharding for CI
// .github/workflows/test.yml
strategy:
  matrix:
    shard: [1, 2, 3, 4]
steps:
  - run: jest --shard=${{ matrix.shard }}/4
```

**7. Usage Example:**

```tsx
// UserProfile.test.tsx
import { render, screen, waitFor } from '@/test-utils';
import { UserFactory } from '@/factories';
import { server } from '@/mocks/server';
import { rest } from 'msw';

describe('UserProfile', () => {
  it('displays user information', async () => {
    const user = UserFactory.create({ name: 'John Doe' });
    
    server.use(
      rest.get('/api/users/:id', (req, res, ctx) => {
        return res(ctx.json(user));
      })
    );
    
    render(<UserProfile userId={user.id} />);
    
    expect(await screen.findByText('John Doe')).toBeInTheDocument();
  });
  
  it('handles error state', async () => {
    server.use(
      rest.get('/api/users/:id', (req, res, ctx) => {
        return res(ctx.status(500));
      })
    );
    
    render(<UserProfile userId="1" />);
    
    expect(await screen.findByText(/failed to load/i)).toBeInTheDocument();
  });
});
```

**Benefits:**
- Type-safe mocks with TypeScript
- Realistic API mocking with MSW
- Reusable test utilities
- Fast test execution (parallel)
- Comprehensive coverage tracking
- Easy to maintain

**Real metrics:**
- Test suite: 1,500 tests
- Execution time: 2 minutes (parallel)
- Coverage: 85%
- CI time: 5 minutes (sharded)

This setup scales to large applications while maintaining speed and reliability."

---

## Summary

✅ **Jest basics** - describe, it, expect  
✅ **Matchers** - toBe, toEqual, toContain, toThrow  
✅ **Mocking** - jest.fn(), jest.mock(), jest.spyOn()  
✅ **Async testing** - Promises, async/await, timers  
✅ **Setup/teardown** - beforeEach, afterEach, beforeAll, afterAll  
✅ **Snapshots** - Component snapshots, inline snapshots  
✅ **Coverage** - Thresholds, reports, ignore patterns  
✅ **Production patterns** - Test utilities, factories, custom matchers  

---

## Next Chapter

Continue to [Chapter 36: React Testing Library](./36-react-testing-library.md)

---

**Chapter 35 Complete** ✅  
You now understand Jest unit testing at a production engineer level.
