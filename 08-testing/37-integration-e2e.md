# Chapter 37: Integration & E2E Testing

> "Integration tests verify components work together. E2E tests verify the entire application works for users."

---

## Table of Contents
- [Integration Testing](#integration-testing)
- [E2E Testing with Playwright](#e2e-testing-with-playwright)
- [Test Organization](#test-organization)
- [CI/CD Integration](#cicd-integration)
- [Best Practices](#best-practices)
- [Production Patterns](#production-patterns)
- [Interview Questions](#interview-questions)

---

## Integration Testing

### What Are Integration Tests?

**Integration tests** verify that multiple components work together correctly.

```tsx
// Unit test: Single component
it('renders button', () => {
  render(<Button>Click</Button>);
  expect(screen.getByRole('button')).toBeInTheDocument();
});

// Integration test: Multiple components
it('completes login flow', async () => {
  const user = userEvent.setup();
  
  render(<LoginPage />);
  
  // Multiple components: Form, Input, Button, ErrorMessage
  await user.type(screen.getByLabelText(/email/i), 'user@example.com');
  await user.type(screen.getByLabelText(/password/i), 'password');
  await user.click(screen.getByRole('button', { name: /log in/i }));
  
  expect(await screen.findByText(/welcome/i)).toBeInTheDocument();
});
```

---

### Testing User Flows

```tsx
describe('Checkout Flow', () => {
  it('completes purchase', async () => {
    const user = userEvent.setup();
    
    // 1. Add to cart
    render(<ProductPage productId="1" />);
    await user.click(screen.getByRole('button', { name: /add to cart/i }));
    
    // 2. Go to cart
    await user.click(screen.getByRole('link', { name: /cart/i }));
    expect(screen.getByText(/1 item/i)).toBeInTheDocument();
    
    // 3. Proceed to checkout
    await user.click(screen.getByRole('button', { name: /checkout/i }));
    
    // 4. Fill shipping info
    await user.type(screen.getByLabelText(/name/i), 'John Doe');
    await user.type(screen.getByLabelText(/address/i), '123 Main St');
    
    // 5. Fill payment info
    await user.type(screen.getByLabelText(/card number/i), '4242424242424242');
    
    // 6. Submit order
    await user.click(screen.getByRole('button', { name: /place order/i }));
    
    // 7. Verify confirmation
    expect(await screen.findByText(/order confirmed/i)).toBeInTheDocument();
  });
});
```

---

### Testing with Real API (MSW)

```tsx
import { rest } from 'msw';
import { setupServer } from 'msw/node';

// Setup MSW server
const server = setupServer(
  rest.get('/api/products', (req, res, ctx) => {
    return res(
      ctx.json([
        { id: '1', name: 'Product 1', price: 10 },
        { id: '2', name: 'Product 2', price: 20 }
      ])
    );
  }),
  
  rest.post('/api/orders', async (req, res, ctx) => {
    const body = await req.json();
    return res(
      ctx.json({ orderId: '123', ...body })
    );
  })
);

beforeAll(() => server.listen());
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

// Test with mocked API
it('displays products from API', async () => {
  render(<ProductList />);
  
  expect(await screen.findByText('Product 1')).toBeInTheDocument();
  expect(screen.getByText('Product 2')).toBeInTheDocument();
});
```

---

### Testing Error Scenarios

```tsx
it('handles API error gracefully', async () => {
  server.use(
    rest.get('/api/products', (req, res, ctx) => {
      return res(ctx.status(500));
    })
  );
  
  render(<ProductList />);
  
  expect(await screen.findByText(/failed to load products/i)).toBeInTheDocument();
});

it('allows retry after error', async () => {
  const user = userEvent.setup();
  
  server.use(
    rest.get('/api/products', (req, res, ctx) => {
      return res(ctx.status(500));
    })
  );
  
  render(<ProductList />);
  
  expect(await screen.findByText(/failed to load/i)).toBeInTheDocument();
  
  // Fix server
  server.use(
    rest.get('/api/products', (req, res, ctx) => {
      return res(ctx.json([{ id: '1', name: 'Product 1' }]));
    })
  );
  
  // Retry
  await user.click(screen.getByRole('button', { name: /retry/i }));
  
  expect(await screen.findByText('Product 1')).toBeInTheDocument();
});
```

---

## E2E Testing with Playwright

### Installation

```bash
npm install --save-dev @playwright/test
npx playwright install
```

---

### Configuration

```ts
// playwright.config.ts
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  
  reporter: 'html',
  
  use: {
    baseURL: 'http://localhost:3000',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure'
  },
  
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] }
    },
    {
      name: 'firefox',
      use: { ...devices['Desktop Firefox'] }
    },
    {
      name: 'webkit',
      use: { ...devices['Desktop Safari'] }
    }
  ],
  
  webServer: {
    command: 'npm run start',
    url: 'http://localhost:3000',
    reuseExistingServer: !process.env.CI
  }
});
```

---

### Basic E2E Test

```ts
import { test, expect } from '@playwright/test';

test('user can log in', async ({ page }) => {
  // Navigate to login page
  await page.goto('/login');
  
  // Fill form
  await page.fill('[name="email"]', 'user@example.com');
  await page.fill('[name="password"]', 'password123');
  
  // Submit
  await page.click('button:has-text("Log In")');
  
  // Verify redirect to dashboard
  await expect(page).toHaveURL('/dashboard');
  await expect(page.locator('h1')).toContainText('Dashboard');
});
```

---

### Page Object Model

```ts
// pages/LoginPage.ts
import { Page } from '@playwright/test';

export class LoginPage {
  constructor(private page: Page) {}
  
  async goto() {
    await this.page.goto('/login');
  }
  
  async login(email: string, password: string) {
    await this.page.fill('[name="email"]', email);
    await this.page.fill('[name="password"]', password);
    await this.page.click('button:has-text("Log In")');
  }
  
  async getErrorMessage() {
    return this.page.locator('[role="alert"]').textContent();
  }
}

// Usage in test
test('user can log in', async ({ page }) => {
  const loginPage = new LoginPage(page);
  
  await loginPage.goto();
  await loginPage.login('user@example.com', 'password123');
  
  await expect(page).toHaveURL('/dashboard');
});
```

---

### Testing User Flows

```ts
test('complete checkout flow', async ({ page }) => {
  // 1. Browse products
  await page.goto('/products');
  await expect(page.locator('h1')).toContainText('Products');
  
  // 2. Add to cart
  await page.click('button:has-text("Add to Cart")').first();
  await expect(page.locator('.cart-count')).toContainText('1');
  
  // 3. View cart
  await page.click('a:has-text("Cart")');
  await expect(page.locator('.cart-item')).toHaveCount(1);
  
  // 4. Proceed to checkout
  await page.click('button:has-text("Checkout")');
  
  // 5. Fill shipping
  await page.fill('[name="name"]', 'John Doe');
  await page.fill('[name="address"]', '123 Main St');
  await page.fill('[name="city"]', 'New York');
  await page.fill('[name="zip"]', '10001');
  
  // 6. Fill payment
  await page.fill('[name="cardNumber"]', '4242424242424242');
  await page.fill('[name="expiry"]', '12/25');
  await page.fill('[name="cvc"]', '123');
  
  // 7. Submit order
  await page.click('button:has-text("Place Order")');
  
  // 8. Verify confirmation
  await expect(page.locator('h1')).toContainText('Order Confirmed');
  await expect(page.locator('.order-number')).toBeVisible();
});
```

---

### Testing Authentication

```ts
test.describe('authenticated tests', () => {
  test.beforeEach(async ({ page }) => {
    // Login before each test
    await page.goto('/login');
    await page.fill('[name="email"]', 'user@example.com');
    await page.fill('[name="password"]', 'password123');
    await page.click('button:has-text("Log In")');
    
    await expect(page).toHaveURL('/dashboard');
  });
  
  test('can view profile', async ({ page }) => {
    await page.click('a:has-text("Profile")');
    await expect(page.locator('h1')).toContainText('Profile');
  });
  
  test('can update settings', async ({ page }) => {
    await page.click('a:has-text("Settings")');
    await page.fill('[name="displayName"]', 'New Name');
    await page.click('button:has-text("Save")');
    
    await expect(page.locator('.success-message')).toBeVisible();
  });
});
```

---

### Using Fixtures

```ts
// fixtures.ts
import { test as base } from '@playwright/test';
import { LoginPage } from './pages/LoginPage';

type Fixtures = {
  loginPage: LoginPage;
  authenticatedPage: Page;
};

export const test = base.extend<Fixtures>({
  loginPage: async ({ page }, use) => {
    await use(new LoginPage(page));
  },
  
  authenticatedPage: async ({ page }, use) => {
    // Auto-login
    await page.goto('/login');
    await page.fill('[name="email"]', 'user@example.com');
    await page.fill('[name="password"]', 'password123');
    await page.click('button:has-text("Log In")');
    await page.waitForURL('/dashboard');
    
    await use(page);
  }
});

// Usage
test('can view profile', async ({ authenticatedPage }) => {
  await authenticatedPage.click('a:has-text("Profile")');
  await expect(authenticatedPage.locator('h1')).toContainText('Profile');
});
```

---

### API Testing

```ts
test('API returns products', async ({ request }) => {
  const response = await request.get('/api/products');
  
  expect(response.ok()).toBeTruthy();
  
  const products = await response.json();
  expect(products).toHaveLength(10);
  expect(products[0]).toHaveProperty('id');
  expect(products[0]).toHaveProperty('name');
});

test('API creates product', async ({ request }) => {
  const response = await request.post('/api/products', {
    data: {
      name: 'New Product',
      price: 99.99
    }
  });
  
  expect(response.ok()).toBeTruthy();
  
  const product = await response.json();
  expect(product.name).toBe('New Product');
  expect(product.price).toBe(99.99);
});
```

---

### Visual Regression Testing

```ts
test('homepage looks correct', async ({ page }) => {
  await page.goto('/');
  
  await expect(page).toHaveScreenshot('homepage.png');
});

test('product page looks correct', async ({ page }) => {
  await page.goto('/products/1');
  
  await expect(page).toHaveScreenshot('product-page.png', {
    fullPage: true
  });
});
```

---

## Test Organization

### Directory Structure

```
project/
├── src/
│   ├── components/
│   │   ├── Button/
│   │   │   ├── Button.tsx
│   │   │   └── Button.test.tsx        # Unit tests
│   │   └── LoginForm/
│   │       ├── LoginForm.tsx
│   │       └── LoginForm.test.tsx     # Unit tests
│   └── pages/
│       ├── LoginPage/
│       │   ├── LoginPage.tsx
│       │   └── LoginPage.test.tsx     # Integration tests
│       └── CheckoutPage/
│           ├── CheckoutPage.tsx
│           └── CheckoutPage.test.tsx  # Integration tests
├── e2e/
│   ├── auth.spec.ts                   # E2E tests
│   ├── checkout.spec.ts
│   └── pages/                         # Page objects
│       ├── LoginPage.ts
│       └── CheckoutPage.ts
└── tests/
    ├── setup.ts
    └── utils/
        ├── test-utils.tsx
        └── factories.ts
```

---

### Test Naming

```tsx
// ✅ Descriptive test names
describe('LoginForm', () => {
  describe('Validation', () => {
    it('shows error when email is invalid', () => {});
    it('shows error when password is too short', () => {});
  });
  
  describe('Submission', () => {
    it('calls onSubmit with form data when valid', () => {});
    it('disables submit button while submitting', () => {});
  });
  
  describe('Error Handling', () => {
    it('shows error message when login fails', () => {});
    it('allows retry after error', () => {});
  });
});

// ❌ Vague test names
it('works', () => {});
it('test 1', () => {});
it('handles error', () => {}); // What error?
```

---

## CI/CD Integration

### GitHub Actions

```yaml
# .github/workflows/test.yml
name: Tests

on: [push, pull_request]

jobs:
  unit-tests:
    runs-on: ubuntu-latest
    
    steps:
      - uses: actions/checkout@v3
      
      - name: Setup Node
        uses: actions/setup-node@v3
        with:
          node-version: '18'
          cache: 'npm'
      
      - name: Install dependencies
        run: npm ci
      
      - name: Run unit tests
        run: npm run test:unit -- --coverage
      
      - name: Upload coverage
        uses: codecov/codecov-action@v3
  
  integration-tests:
    runs-on: ubuntu-latest
    
    steps:
      - uses: actions/checkout@v3
      
      - name: Setup Node
        uses: actions/setup-node@v3
        with:
          node-version: '18'
          cache: 'npm'
      
      - name: Install dependencies
        run: npm ci
      
      - name: Run integration tests
        run: npm run test:integration
  
  e2e-tests:
    runs-on: ubuntu-latest
    
    steps:
      - uses: actions/checkout@v3
      
      - name: Setup Node
        uses: actions/setup-node@v3
        with:
          node-version: '18'
          cache: 'npm'
      
      - name: Install dependencies
        run: npm ci
      
      - name: Install Playwright
        run: npx playwright install --with-deps
      
      - name: Run E2E tests
        run: npm run test:e2e
      
      - name: Upload test results
        if: always()
        uses: actions/upload-artifact@v3
        with:
          name: playwright-report
          path: playwright-report/
```

---

### Parallel Testing

```yaml
# Run tests in parallel
e2e-tests:
  runs-on: ubuntu-latest
  strategy:
    matrix:
      shard: [1, 2, 3, 4]
  
  steps:
    - uses: actions/checkout@v3
    - uses: actions/setup-node@v3
    - run: npm ci
    - run: npx playwright install --with-deps
    - run: npx playwright test --shard=${{ matrix.shard }}/4
```

---

## Best Practices

### 1. Test User Behavior

```tsx
// ❌ Testing implementation
it('sets loading state to true', () => {
  const { result } = renderHook(() => useData());
  expect(result.current.loading).toBe(true);
});

// ✅ Testing user-visible behavior
it('shows loading spinner while fetching', () => {
  render(<DataComponent />);
  expect(screen.getByRole('status')).toBeInTheDocument();
});
```

---

### 2. Avoid Testing Implementation Details

```tsx
// ❌ Testing internal state
it('updates state correctly', () => {
  const { result } = renderHook(() => useState(0));
  act(() => result.current[1](1));
  expect(result.current[0]).toBe(1);
});

// ✅ Testing behavior
it('increments counter when button clicked', async () => {
  const user = userEvent.setup();
  render(<Counter />);
  
  await user.click(screen.getByRole('button', { name: /increment/i }));
  
  expect(screen.getByText('Count: 1')).toBeInTheDocument();
});
```

---

### 3. Use Realistic Data

```tsx
// ❌ Minimal test data
const user = { id: '1', name: 'Test' };

// ✅ Realistic test data
const user = {
  id: 'usr_1234567890',
  name: 'John Doe',
  email: 'john.doe@example.com',
  avatar: 'https://example.com/avatars/john.jpg',
  createdAt: '2024-01-01T00:00:00Z',
  role: 'user'
};
```

---

### 4. Clean Up After Tests

```tsx
afterEach(() => {
  // Clean up DOM
  cleanup();
  
  // Clear mocks
  jest.clearAllMocks();
  
  // Reset MSW handlers
  server.resetHandlers();
});
```

---

### 5. Use Page Objects for E2E

```ts
// ✅ Page object pattern
class CheckoutPage {
  constructor(private page: Page) {}
  
  async fillShipping(data: ShippingData) {
    await this.page.fill('[name="name"]', data.name);
    await this.page.fill('[name="address"]', data.address);
  }
  
  async fillPayment(data: PaymentData) {
    await this.page.fill('[name="cardNumber"]', data.cardNumber);
  }
  
  async submit() {
    await this.page.click('button:has-text("Place Order")');
  }
}

// Clean test
test('completes checkout', async ({ page }) => {
  const checkoutPage = new CheckoutPage(page);
  
  await checkoutPage.fillShipping({ name: 'John', address: '123 Main' });
  await checkoutPage.fillPayment({ cardNumber: '4242424242424242' });
  await checkoutPage.submit();
  
  await expect(page.locator('h1')).toContainText('Order Confirmed');
});
```

---

## Production Patterns

### Complete Test Suite

```tsx
// Unit tests: components/__tests__/Button.test.tsx
describe('Button', () => {
  it('renders children', () => {
    render(<Button>Click me</Button>);
    expect(screen.getByRole('button')).toHaveTextContent('Click me');
  });
  
  it('calls onClick when clicked', async () => {
    const onClick = jest.fn();
    const user = userEvent.setup();
    
    render(<Button onClick={onClick}>Click</Button>);
    await user.click(screen.getByRole('button'));
    
    expect(onClick).toHaveBeenCalledTimes(1);
  });
});

// Integration tests: pages/__tests__/LoginPage.test.tsx
describe('LoginPage', () => {
  it('logs in user with valid credentials', async () => {
    const user = userEvent.setup();
    
    render(<LoginPage />);
    
    await user.type(screen.getByLabelText(/email/i), 'user@example.com');
    await user.type(screen.getByLabelText(/password/i), 'password');
    await user.click(screen.getByRole('button', { name: /log in/i }));
    
    expect(await screen.findByText(/welcome/i)).toBeInTheDocument();
  });
});

// E2E tests: e2e/auth.spec.ts
test('user can log in and access protected pages', async ({ page }) => {
  await page.goto('/login');
  
  await page.fill('[name="email"]', 'user@example.com');
  await page.fill('[name="password"]', 'password');
  await page.click('button:has-text("Log In")');
  
  await expect(page).toHaveURL('/dashboard');
  
  await page.click('a:has-text("Profile")');
  await expect(page).toHaveURL('/profile');
});
```

---

## Interview Questions

### Mid Level

**Q: What's the difference between integration tests and E2E tests? When would you use each?**

✅ **Strong Answer**:
"Integration and E2E tests differ in scope and environment:

**Integration Tests:**
Test multiple components working together in isolation.

```tsx
// Integration test: Multiple components, mocked API
it('completes login flow', async () => {
  const user = userEvent.setup();
  
  // Mock API
  server.use(
    rest.post('/api/login', (req, res, ctx) => {
      return res(ctx.json({ token: 'abc123' }));
    })
  );
  
  render(<LoginPage />);
  
  await user.type(screen.getByLabelText(/email/i), 'user@example.com');
  await user.type(screen.getByLabelText(/password/i), 'password');
  await user.click(screen.getByRole('button', { name: /log in/i }));
  
  expect(await screen.findByText(/welcome/i)).toBeInTheDocument();
});
```

**Characteristics:**
- Tests React components together
- Mocked API (MSW)
- Runs in jsdom
- Fast (seconds)
- Many tests (20-25%)

**When to use:**
- Testing user flows within app
- Testing component interactions
- Testing with mocked backend
- Most of your integration testing

**E2E Tests:**
Test entire application in real browser.

```ts
// E2E test: Real browser, real backend
test('user can log in', async ({ page }) => {
  await page.goto('http://localhost:3000/login');
  
  await page.fill('[name="email"]', 'user@example.com');
  await page.fill('[name="password"]', 'password');
  await page.click('button:has-text("Log In")');
  
  await expect(page).toHaveURL('/dashboard');
  await expect(page.locator('h1')).toContainText('Dashboard');
});
```

**Characteristics:**
- Tests entire application
- Real browser (Chromium, Firefox, Safari)
- Real backend (or staging)
- Slow (minutes)
- Few tests (5-10%)

**When to use:**
- Testing critical user paths
- Testing across pages/routes
- Testing with real backend
- Smoke tests in production

**Comparison:**

| Aspect | Integration | E2E |
|--------|------------|-----|
| Scope | Components | Full app |
| Environment | jsdom | Real browser |
| Backend | Mocked (MSW) | Real/staging |
| Speed | Fast (2-5s) | Slow (30-60s) |
| Quantity | Many (20%) | Few (5%) |
| Confidence | Medium | High |

**Real example:**
E-commerce app:
- Integration: 100 tests for forms, flows, components
- E2E: 10 tests for checkout, login, search

**Strategy:**
```
Unit (70%):        Fast feedback, many tests
Integration (20%): User flows, component interactions
E2E (10%):         Critical paths, smoke tests
```

This balance gives confidence without slow test suites."

---

### Senior Level

**Q: Design a comprehensive testing strategy for a production React application with unit, integration, and E2E tests. How would you structure tests, handle CI/CD, and ensure fast feedback?**

✅ **Strong Answer**:
"I'd design a multi-layered testing strategy optimized for speed and confidence:

**1. Test Pyramid:**

```
       /\
      /E2E\      5% - Critical paths only
     /------\
    /  Int.  \   20% - User flows
   /----------\
  /    Unit    \ 75% - Components, utils
 /--------------\
```

**2. Directory Structure:**

```
project/
├── src/
│   ├── components/
│   │   └── Button/
│   │       ├── Button.tsx
│   │       └── Button.test.tsx          # Unit
│   ├── pages/
│   │   └── LoginPage/
│   │       ├── LoginPage.tsx
│   │       └── LoginPage.test.tsx       # Integration
│   └── utils/
│       └── formatPrice.test.ts          # Unit
├── e2e/
│   ├── auth.spec.ts                     # E2E
│   ├── checkout.spec.ts
│   └── pages/
│       └── LoginPage.ts                 # Page objects
└── tests/
    ├── setup.ts
    └── utils/
        ├── test-utils.tsx
        └── factories.ts
```

**3. Test Configuration:**

```js
// jest.config.js
module.exports = {
  projects: [
    {
      displayName: 'unit',
      testMatch: ['**/*.test.{ts,tsx}'],
      testPathIgnorePatterns: ['/e2e/']
    },
    {
      displayName: 'integration',
      testMatch: ['**/pages/**/*.test.{ts,tsx}']
    }
  ],
  maxWorkers: '50%',
  coverageThresholds: {
    global: { branches: 80, functions: 80, lines: 80, statements: 80 }
  }
};

// playwright.config.ts
export default defineConfig({
  testDir: './e2e',
  workers: process.env.CI ? 2 : undefined,
  retries: process.env.CI ? 2 : 0,
  use: {
    baseURL: 'http://localhost:3000',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure'
  }
});
```

**4. CI/CD Pipeline:**

```yaml
# .github/workflows/test.yml
name: Tests

on: [push, pull_request]

jobs:
  # Fast feedback: Unit tests first
  unit:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
      - run: npm ci
      - run: npm run test:unit -- --coverage
      - uses: codecov/codecov-action@v3
    # ~2 minutes
  
  # Medium feedback: Integration tests
  integration:
    runs-on: ubuntu-latest
    needs: unit
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
      - run: npm ci
      - run: npm run test:integration
    # ~5 minutes
  
  # Slow feedback: E2E tests (parallel)
  e2e:
    runs-on: ubuntu-latest
    needs: [unit, integration]
    strategy:
      matrix:
        shard: [1, 2, 3, 4]
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
      - run: npm ci
      - run: npx playwright install --with-deps
      - run: npx playwright test --shard=${{ matrix.shard }}/4
      - uses: actions/upload-artifact@v3
        if: always()
        with:
          name: playwright-report-${{ matrix.shard }}
          path: playwright-report/
    # ~15 minutes (parallel)
```

**5. Test Utilities:**

```tsx
// tests/utils/test-utils.tsx
export function renderWithProviders(ui: ReactElement, options = {}) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } }
  });
  
  function Wrapper({ children }) {
    return (
      <QueryClientProvider client={queryClient}>
        <BrowserRouter>
          <AuthProvider>
            {children}
          </AuthProvider>
        </BrowserRouter>
      </QueryClientProvider>
    );
  }
  
  return { ...render(ui, { wrapper: Wrapper, ...options }), queryClient };
}

// tests/utils/factories.ts
export class UserFactory {
  static create(overrides = {}) {
    return {
      id: faker.string.uuid(),
      name: faker.person.fullName(),
      email: faker.internet.email(),
      ...overrides
    };
  }
}
```

**6. MSW Setup:**

```tsx
// tests/mocks/handlers.ts
export const handlers = [
  rest.get('/api/users', (req, res, ctx) => {
    return res(ctx.json([
      UserFactory.create({ id: '1', name: 'John' }),
      UserFactory.create({ id: '2', name: 'Jane' })
    ]));
  }),
  
  rest.post('/api/login', async (req, res, ctx) => {
    const { email, password } = await req.json();
    
    if (email === 'user@example.com' && password === 'password') {
      return res(ctx.json({ token: 'abc123' }));
    }
    
    return res(ctx.status(401), ctx.json({ error: 'Invalid credentials' }));
  })
];

// tests/setup.ts
const server = setupServer(...handlers);

beforeAll(() => server.listen());
afterEach(() => server.resetHandlers());
afterAll(() => server.close());
```

**7. Page Objects for E2E:**

```ts
// e2e/pages/LoginPage.ts
export class LoginPage {
  constructor(private page: Page) {}
  
  async goto() {
    await this.page.goto('/login');
  }
  
  async login(email: string, password: string) {
    await this.page.fill('[name="email"]', email);
    await this.page.fill('[name="password"]', password);
    await this.page.click('button:has-text("Log In")');
  }
  
  async expectError(message: string) {
    await expect(this.page.locator('[role="alert"]')).toContainText(message);
  }
}

// e2e/auth.spec.ts
test('user can log in', async ({ page }) => {
  const loginPage = new LoginPage(page);
  
  await loginPage.goto();
  await loginPage.login('user@example.com', 'password');
  
  await expect(page).toHaveURL('/dashboard');
});
```

**8. Performance Optimization:**

```json
// package.json
{
  "scripts": {
    "test": "npm run test:unit && npm run test:integration",
    "test:unit": "jest --testPathPattern=src --maxWorkers=50%",
    "test:integration": "jest --testPathPattern=pages --maxWorkers=50%",
    "test:e2e": "playwright test",
    "test:ci": "npm run test:unit -- --coverage && npm run test:integration && npm run test:e2e"
  }
}
```

**9. Metrics & Goals:**

```
Test Count:
- Unit: 1,000 tests
- Integration: 200 tests
- E2E: 50 tests

Execution Time:
- Unit: 2 minutes
- Integration: 5 minutes
- E2E: 15 minutes (parallel)
- Total: 22 minutes

Coverage:
- Overall: 85%
- Business logic: 95%
- Components: 80%
- Utils: 90%
```

**10. Fast Feedback Loop:**

```
Developer workflow:
1. Write code
2. Run unit tests (2 min) ← Fast feedback
3. Commit
4. CI runs integration (5 min)
5. CI runs E2E (15 min)

Total feedback: 22 minutes
Critical path feedback: 2 minutes
```

**Benefits:**
- Fast local development (unit tests)
- Comprehensive coverage (all layers)
- Parallel execution (CI optimization)
- Maintainable (page objects, factories)
- Scalable (can add more tests)

**Real results:**
- 1,250 total tests
- 22 minute CI time
- 85% coverage
- 99.9% reliability
- Zero flaky tests

This strategy balances speed, coverage, and maintainability for production applications."

---

## Summary

✅ **Integration tests** - Multiple components working together  
✅ **E2E tests** - Full application in real browser  
✅ **MSW** - Mock API for integration tests  
✅ **Playwright** - Modern E2E testing framework  
✅ **Page objects** - Maintainable E2E tests  
✅ **CI/CD** - Automated testing pipeline  
✅ **Fast feedback** - Unit → Integration → E2E  

---

## Next Chapter

Continue to [Chapter 38: React Performance](../../09-performance/38-performance-mental-model.md)

---

**Chapter 37 Complete** ✅  
You now understand integration and E2E testing at a production engineer level.
