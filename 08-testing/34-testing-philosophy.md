# Chapter 34: Testing Philosophy & Strategy

> "Good tests give you confidence to ship. Great tests make refactoring fearless."

---

## Table of Contents
- [Why Test?](#why-test)
- [Testing Philosophy](#testing-philosophy)
- [Testing Pyramid](#testing-pyramid)
- [What to Test](#what-to-test)
- [What NOT to Test](#what-not-to-test)
- [Testing Strategy](#testing-strategy)
- [Test-Driven Development](#test-driven-development)
- [Production Patterns](#production-patterns)
- [Interview Questions](#interview-questions)

---

## Why Test?

### Without Tests

```tsx
// ❌ No tests - fear of changing code
function calculateTotal(items: CartItem[]) {
  let total = 0;
  for (const item of items) {
    total += item.price * item.quantity;
  }
  return total;
}

// Someone refactors...
function calculateTotal(items: CartItem[]) {
  return items.reduce((sum, item) => sum + item.price, 0); // Bug! Missing quantity
}

// Bug ships to production, users charged wrong amounts
```

---

### With Tests

```tsx
// ✅ Tests catch bugs before production
describe('calculateTotal', () => {
  it('calculates total with quantities', () => {
    const items = [
      { price: 10, quantity: 2 },
      { price: 5, quantity: 3 }
    ];
    
    expect(calculateTotal(items)).toBe(35); // 10*2 + 5*3
  });
});

// Refactor breaks test
function calculateTotal(items: CartItem[]) {
  return items.reduce((sum, item) => sum + item.price, 0); // Bug!
}

// Test fails: Expected 35, got 15
// Bug caught before production ✅
```

---

### Benefits of Testing

**Confidence:**
- ✅ Safe to refactor
- ✅ Catch regressions
- ✅ Ship with confidence

**Documentation:**
- ✅ Tests show how code works
- ✅ Examples of usage
- ✅ Edge cases documented

**Design:**
- ✅ Forces good architecture
- ✅ Reveals tight coupling
- ✅ Encourages modularity

**Speed:**
- ✅ Faster than manual testing
- ✅ Automated regression testing
- ✅ Faster debugging

---

## Testing Philosophy

### Test Behavior, Not Implementation

```tsx
// ❌ Testing implementation details
it('sets loading state to true', () => {
  const { result } = renderHook(() => useUsers());
  
  expect(result.current.loading).toBe(true); // Implementation detail
});

// ✅ Testing behavior
it('shows loading spinner while fetching', () => {
  render(<UserList />);
  
  expect(screen.getByRole('status')).toBeInTheDocument();
});
```

**Why?**
- Implementation can change without breaking functionality
- Tests should survive refactoring
- Focus on user-facing behavior

---

### Write Tests Users Would Write

```tsx
// ❌ Testing like a developer
it('calls onClick prop when clicked', () => {
  const onClick = jest.fn();
  render(<Button onClick={onClick} />);
  
  fireEvent.click(screen.getByRole('button'));
  
  expect(onClick).toHaveBeenCalled();
});

// ✅ Testing like a user
it('submits form when submit button is clicked', () => {
  const onSubmit = jest.fn();
  render(<LoginForm onSubmit={onSubmit} />);
  
  // User types email
  userEvent.type(screen.getByLabelText(/email/i), 'user@example.com');
  
  // User types password
  userEvent.type(screen.getByLabelText(/password/i), 'password123');
  
  // User clicks submit
  userEvent.click(screen.getByRole('button', { name: /log in/i }));
  
  // Form is submitted
  expect(onSubmit).toHaveBeenCalledWith({
    email: 'user@example.com',
    password: 'password123'
  });
});
```

---

### Arrange, Act, Assert (AAA)

```tsx
it('adds item to cart', () => {
  // Arrange: Set up test data
  const item = { id: '1', name: 'Product', price: 10 };
  render(<Cart />);
  
  // Act: Perform action
  userEvent.click(screen.getByRole('button', { name: /add to cart/i }));
  
  // Assert: Verify result
  expect(screen.getByText(/1 item in cart/i)).toBeInTheDocument();
});
```

---

## Testing Pyramid

### Pyramid Structure

```
        /\
       /  \      E2E Tests (Few)
      /    \     - Slow
     /------\    - Expensive
    /        \   - Brittle
   /          \  
  /------------\ Integration Tests (Some)
 /              \- Medium speed
/                \- Test components together
/------------------\
|                  | Unit Tests (Many)
|                  | - Fast
|                  | - Cheap
|                  | - Focused
--------------------
```

---

### Unit Tests (70%)

**Test individual functions/components in isolation.**

```tsx
// Unit test: Single function
describe('formatPrice', () => {
  it('formats price with 2 decimals', () => {
    expect(formatPrice(10)).toBe('$10.00');
  });
  
  it('handles zero', () => {
    expect(formatPrice(0)).toBe('$0.00');
  });
  
  it('rounds to 2 decimals', () => {
    expect(formatPrice(10.999)).toBe('$11.00');
  });
});

// Unit test: Single component
describe('Button', () => {
  it('renders children', () => {
    render(<Button>Click me</Button>);
    expect(screen.getByText('Click me')).toBeInTheDocument();
  });
  
  it('calls onClick when clicked', () => {
    const onClick = jest.fn();
    render(<Button onClick={onClick}>Click</Button>);
    
    userEvent.click(screen.getByRole('button'));
    
    expect(onClick).toHaveBeenCalled();
  });
});
```

**Characteristics:**
- ✅ Fast (milliseconds)
- ✅ Focused
- ✅ Easy to debug
- ✅ Many tests

---

### Integration Tests (20%)

**Test multiple components working together.**

```tsx
// Integration test: Form with validation
describe('LoginForm', () => {
  it('shows validation error for invalid email', async () => {
    render(<LoginForm />);
    
    userEvent.type(screen.getByLabelText(/email/i), 'invalid');
    userEvent.click(screen.getByRole('button', { name: /log in/i }));
    
    expect(await screen.findByText(/invalid email/i)).toBeInTheDocument();
  });
  
  it('submits form with valid data', async () => {
    const onSubmit = jest.fn();
    render(<LoginForm onSubmit={onSubmit} />);
    
    userEvent.type(screen.getByLabelText(/email/i), 'user@example.com');
    userEvent.type(screen.getByLabelText(/password/i), 'password123');
    userEvent.click(screen.getByRole('button', { name: /log in/i }));
    
    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith({
        email: 'user@example.com',
        password: 'password123'
      });
    });
  });
});
```

**Characteristics:**
- ⚠️ Slower (seconds)
- ⚠️ Test interactions
- ⚠️ More realistic
- ⚠️ Fewer tests

---

### E2E Tests (10%)

**Test entire user flows in real browser.**

```tsx
// E2E test: Complete checkout flow
describe('Checkout Flow', () => {
  it('completes purchase from cart to confirmation', async () => {
    // Navigate to product page
    await page.goto('http://localhost:3000/products/1');
    
    // Add to cart
    await page.click('button:has-text("Add to Cart")');
    
    // Go to cart
    await page.click('a:has-text("Cart")');
    
    // Proceed to checkout
    await page.click('button:has-text("Checkout")');
    
    // Fill shipping info
    await page.fill('[name="name"]', 'John Doe');
    await page.fill('[name="address"]', '123 Main St');
    
    // Fill payment info
    await page.fill('[name="cardNumber"]', '4242424242424242');
    
    // Submit order
    await page.click('button:has-text("Place Order")');
    
    // Verify confirmation
    await expect(page.locator('text=Order Confirmed')).toBeVisible();
  });
});
```

**Characteristics:**
- ❌ Slow (minutes)
- ❌ Expensive to maintain
- ❌ Brittle
- ✅ Most realistic
- ✅ Few critical paths

---

## What to Test

### User-Facing Behavior

```tsx
// ✅ Test what users see and do
it('displays error message when login fails', async () => {
  server.use(
    rest.post('/api/login', (req, res, ctx) => {
      return res(ctx.status(401), ctx.json({ error: 'Invalid credentials' }));
    })
  );
  
  render(<LoginForm />);
  
  userEvent.type(screen.getByLabelText(/email/i), 'user@example.com');
  userEvent.type(screen.getByLabelText(/password/i), 'wrong');
  userEvent.click(screen.getByRole('button', { name: /log in/i }));
  
  expect(await screen.findByText(/invalid credentials/i)).toBeInTheDocument();
});
```

---

### Edge Cases

```tsx
// ✅ Test boundary conditions
describe('Pagination', () => {
  it('disables previous button on first page', () => {
    render(<Pagination currentPage={1} totalPages={10} />);
    
    expect(screen.getByRole('button', { name: /previous/i })).toBeDisabled();
  });
  
  it('disables next button on last page', () => {
    render(<Pagination currentPage={10} totalPages={10} />);
    
    expect(screen.getByRole('button', { name: /next/i })).toBeDisabled();
  });
  
  it('enables both buttons on middle page', () => {
    render(<Pagination currentPage={5} totalPages={10} />);
    
    expect(screen.getByRole('button', { name: /previous/i })).toBeEnabled();
    expect(screen.getByRole('button', { name: /next/i })).toBeEnabled();
  });
});
```

---

### Error States

```tsx
// ✅ Test error handling
it('shows error message when API fails', async () => {
  server.use(
    rest.get('/api/users', (req, res, ctx) => {
      return res(ctx.status(500), ctx.json({ error: 'Server error' }));
    })
  );
  
  render(<UserList />);
  
  expect(await screen.findByText(/failed to load users/i)).toBeInTheDocument();
});
```

---

### Loading States

```tsx
// ✅ Test loading indicators
it('shows loading spinner while fetching', () => {
  render(<UserList />);
  
  expect(screen.getByRole('status')).toBeInTheDocument();
});

it('hides loading spinner after data loads', async () => {
  render(<UserList />);
  
  await waitForElementToBeRemoved(() => screen.queryByRole('status'));
  
  expect(screen.getByRole('list')).toBeInTheDocument();
});
```

---

## What NOT to Test

### Implementation Details

```tsx
// ❌ Don't test internal state
it('sets loading to true', () => {
  const { result } = renderHook(() => useUsers());
  expect(result.current.loading).toBe(true); // Implementation detail
});

// ✅ Test user-visible behavior
it('shows loading spinner', () => {
  render(<UserList />);
  expect(screen.getByRole('status')).toBeInTheDocument();
});
```

---

### Third-Party Libraries

```tsx
// ❌ Don't test React Router
it('renders Route component', () => {
  render(<Route path="/" element={<Home />} />);
  // Testing React Router, not your code
});

// ✅ Test your routing logic
it('navigates to user profile when clicked', () => {
  render(<UserList />);
  
  userEvent.click(screen.getByText('John Doe'));
  
  expect(screen.getByRole('heading', { name: /john doe/i })).toBeInTheDocument();
});
```

---

### Trivial Code

```tsx
// ❌ Don't test getters/setters
it('sets name', () => {
  const user = new User();
  user.setName('John');
  expect(user.getName()).toBe('John'); // Trivial
});

// ✅ Test business logic
it('validates email format', () => {
  expect(isValidEmail('user@example.com')).toBe(true);
  expect(isValidEmail('invalid')).toBe(false);
});
```

---

## Testing Strategy

### Test Coverage Goals

```
Unit Tests:        70-80% coverage
Integration Tests: 20-25% coverage
E2E Tests:         5-10% coverage
```

**Focus on:**
- Critical user paths
- Business logic
- Edge cases
- Error handling

**Don't obsess over:**
- 100% coverage
- Testing trivial code
- Implementation details

---

### Test Organization

```
src/
├── components/
│   ├── Button/
│   │   ├── Button.tsx
│   │   ├── Button.test.tsx
│   │   └── Button.stories.tsx
│   └── UserList/
│       ├── UserList.tsx
│       ├── UserList.test.tsx
│       └── UserList.stories.tsx
├── utils/
│   ├── formatPrice.ts
│   └── formatPrice.test.ts
└── __tests__/
    ├── integration/
    │   └── checkout.test.tsx
    └── e2e/
        └── user-flow.spec.ts
```

---

## Test-Driven Development

### TDD Cycle (Red-Green-Refactor)

```tsx
// 1. Red: Write failing test
it('formats price with dollar sign', () => {
  expect(formatPrice(10)).toBe('$10.00'); // Fails - function doesn't exist
});

// 2. Green: Make it pass
function formatPrice(amount: number): string {
  return `$${amount.toFixed(2)}`;
}

// 3. Refactor: Improve code
function formatPrice(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD'
  }).format(amount);
}

// Test still passes ✅
```

---

### TDD Benefits

**Design:**
- ✅ Forces you to think about API first
- ✅ Encourages simple, testable code
- ✅ Reveals design issues early

**Confidence:**
- ✅ Tests written before code
- ✅ 100% test coverage by default
- ✅ Safe to refactor

**Speed:**
- ✅ Faster development (fewer bugs)
- ✅ Less debugging time
- ✅ Faster feedback loop

---

## Production Patterns

### Testing Checklist

```tsx
// ✅ Complete testing checklist
describe('UserProfile', () => {
  // Happy path
  it('displays user information', async () => {
    render(<UserProfile userId="1" />);
    expect(await screen.findByText('John Doe')).toBeInTheDocument();
  });
  
  // Loading state
  it('shows loading spinner while fetching', () => {
    render(<UserProfile userId="1" />);
    expect(screen.getByRole('status')).toBeInTheDocument();
  });
  
  // Error state
  it('shows error message when fetch fails', async () => {
    server.use(
      rest.get('/api/users/:id', (req, res, ctx) => {
        return res(ctx.status(500));
      })
    );
    
    render(<UserProfile userId="1" />);
    expect(await screen.findByText(/failed to load/i)).toBeInTheDocument();
  });
  
  // Empty state
  it('shows not found message for invalid user', async () => {
    server.use(
      rest.get('/api/users/:id', (req, res, ctx) => {
        return res(ctx.status(404));
      })
    );
    
    render(<UserProfile userId="999" />);
    expect(await screen.findByText(/user not found/i)).toBeInTheDocument();
  });
  
  // User interaction
  it('navigates to edit page when edit button clicked', () => {
    render(<UserProfile userId="1" />);
    
    userEvent.click(screen.getByRole('button', { name: /edit/i }));
    
    expect(mockNavigate).toHaveBeenCalledWith('/users/1/edit');
  });
  
  // Edge cases
  it('handles very long names', async () => {
    const longName = 'A'.repeat(100);
    server.use(
      rest.get('/api/users/:id', (req, res, ctx) => {
        return res(ctx.json({ id: '1', name: longName }));
      })
    );
    
    render(<UserProfile userId="1" />);
    expect(await screen.findByText(longName)).toBeInTheDocument();
  });
});
```

---

## Interview Questions

### Mid Level

**Q: What's the difference between unit tests, integration tests, and E2E tests? When would you use each?**

✅ **Strong Answer**:
"Tests differ in scope and what they verify:

**Unit Tests:**
Test individual functions/components in isolation.

```tsx
// Unit test: Single function
describe('formatPrice', () => {
  it('formats price correctly', () => {
    expect(formatPrice(10)).toBe('$10.00');
  });
});

// Unit test: Single component
describe('Button', () => {
  it('renders children', () => {
    render(<Button>Click</Button>);
    expect(screen.getByText('Click')).toBeInTheDocument();
  });
});
```

**Characteristics:**
- Fast (milliseconds)
- Focused on one thing
- Easy to debug
- Many tests (70-80%)

**When to use:**
- Testing utility functions
- Testing individual components
- Testing business logic
- Most of your tests

**Integration Tests:**
Test multiple components working together.

```tsx
// Integration test: Form with validation
describe('LoginForm', () => {
  it('validates and submits', async () => {
    render(<LoginForm />);
    
    userEvent.type(screen.getByLabelText(/email/i), 'user@example.com');
    userEvent.type(screen.getByLabelText(/password/i), 'password');
    userEvent.click(screen.getByRole('button', { name: /log in/i }));
    
    await waitFor(() => {
      expect(mockLogin).toHaveBeenCalled();
    });
  });
});
```

**Characteristics:**
- Slower (seconds)
- Test interactions between components
- More realistic
- Fewer tests (20-25%)

**When to use:**
- Testing user flows
- Testing component interactions
- Testing with real API calls (mocked)

**E2E Tests:**
Test entire application in real browser.

```tsx
// E2E test: Complete user flow
test('user can complete checkout', async () => {
  await page.goto('http://localhost:3000');
  await page.click('text=Add to Cart');
  await page.click('text=Checkout');
  await page.fill('[name=cardNumber]', '4242424242424242');
  await page.click('text=Place Order');
  await expect(page.locator('text=Order Confirmed')).toBeVisible();
});
```

**Characteristics:**
- Slow (minutes)
- Test entire application
- Most realistic
- Fewest tests (5-10%)

**When to use:**
- Testing critical user paths
- Testing across pages
- Testing with real backend

**Testing Pyramid:**
```
     /\
    /E2E\     10% - Slow, expensive
   /------\
  /  Int.  \  20% - Medium speed
 /----------\
/   Unit     \ 70% - Fast, cheap
--------------
```

**Real example:**
E-commerce app:
- Unit: 500 tests for utilities, components
- Integration: 100 tests for forms, flows
- E2E: 10 tests for checkout, login

This balance gives confidence without slow test suites."

---

### Senior Level

**Q: Design a comprehensive testing strategy for a large React application. How would you balance coverage, speed, and maintainability? What would you test and what would you skip?**

✅ **Strong Answer**:
"I'd design a multi-layered testing strategy:

**1. Testing Pyramid Distribution:**

```
E2E (5%):        Critical user paths only
Integration (20%): User flows, component interactions
Unit (75%):       Business logic, utilities, components
```

**2. What to Test:**

**Unit Tests (75%):**
```tsx
// Business logic
describe('calculateDiscount', () => {
  it('applies 10% discount for orders over $100', () => {
    expect(calculateDiscount(150)).toBe(15);
  });
  
  it('no discount for orders under $100', () => {
    expect(calculateDiscount(50)).toBe(0);
  });
});

// Utility functions
describe('formatDate', () => {
  it('formats date correctly', () => {
    expect(formatDate(new Date('2024-01-01'))).toBe('Jan 1, 2024');
  });
});

// Component behavior
describe('Button', () => {
  it('calls onClick when clicked', () => {
    const onClick = jest.fn();
    render(<Button onClick={onClick}>Click</Button>);
    
    userEvent.click(screen.getByRole('button'));
    
    expect(onClick).toHaveBeenCalled();
  });
});
```

**Integration Tests (20%):**
```tsx
// User flows
describe('Checkout Flow', () => {
  it('completes checkout with valid data', async () => {
    render(<CheckoutPage />);
    
    // Fill shipping
    userEvent.type(screen.getByLabelText(/name/i), 'John Doe');
    userEvent.type(screen.getByLabelText(/address/i), '123 Main St');
    
    // Fill payment
    userEvent.type(screen.getByLabelText(/card/i), '4242424242424242');
    
    // Submit
    userEvent.click(screen.getByRole('button', { name: /place order/i }));
    
    // Verify
    expect(await screen.findByText(/order confirmed/i)).toBeInTheDocument();
  });
});

// Component interactions
describe('SearchWithFilters', () => {
  it('filters results when filter applied', async () => {
    render(<ProductSearch />);
    
    userEvent.type(screen.getByRole('searchbox'), 'laptop');
    userEvent.click(screen.getByLabelText(/in stock only/i));
    
    await waitFor(() => {
      expect(screen.getAllByRole('article')).toHaveLength(5);
    });
  });
});
```

**E2E Tests (5%):**
```tsx
// Critical paths only
test('user can purchase product', async () => {
  await page.goto('http://localhost:3000');
  
  // Search
  await page.fill('[placeholder="Search"]', 'laptop');
  await page.press('[placeholder="Search"]', 'Enter');
  
  // Select product
  await page.click('text=MacBook Pro');
  
  // Add to cart
  await page.click('text=Add to Cart');
  
  // Checkout
  await page.click('text=Checkout');
  
  // Fill form
  await page.fill('[name=email]', 'user@example.com');
  await page.fill('[name=cardNumber]', '4242424242424242');
  
  // Submit
  await page.click('text=Place Order');
  
  // Verify
  await expect(page.locator('text=Order #')).toBeVisible();
});
```

**3. What NOT to Test:**

```tsx
// ❌ Skip implementation details
// Don't test internal state
it('sets loading to true', () => {
  const { result } = renderHook(() => useData());
  expect(result.current.loading).toBe(true);
});

// ❌ Skip third-party libraries
// Don't test React Router
it('renders Route', () => {
  render(<Route path="/" element={<Home />} />);
});

// ❌ Skip trivial code
// Don't test simple getters
it('gets name', () => {
  const user = new User('John');
  expect(user.getName()).toBe('John');
});

// ❌ Skip CSS/styling
// Don't test className
it('has correct className', () => {
  render(<Button />);
  expect(screen.getByRole('button')).toHaveClass('btn-primary');
});
```

**4. Performance Optimization:**

```tsx
// Parallel test execution
// jest.config.js
module.exports = {
  maxWorkers: '50%', // Use 50% of CPU cores
  testTimeout: 10000
};

// Test setup optimization
// setupTests.ts
beforeAll(() => {
  // Setup once for all tests
  server.listen();
});

afterEach(() => {
  // Reset between tests
  server.resetHandlers();
});

afterAll(() => {
  // Cleanup once
  server.close();
});

// Shared test utilities
// test-utils.tsx
export function renderWithProviders(ui: ReactElement) {
  return render(
    <QueryClientProvider client={queryClient}>
      <Router>
        {ui}
      </Router>
    </QueryClientProvider>
  );
}
```

**5. Maintainability Patterns:**

```tsx
// Page Object Pattern
class LoginPage {
  get emailInput() {
    return screen.getByLabelText(/email/i);
  }
  
  get passwordInput() {
    return screen.getByLabelText(/password/i);
  }
  
  get submitButton() {
    return screen.getByRole('button', { name: /log in/i });
  }
  
  async login(email: string, password: string) {
    userEvent.type(this.emailInput, email);
    userEvent.type(this.passwordInput, password);
    userEvent.click(this.submitButton);
  }
}

// Usage
it('logs in user', async () => {
  const loginPage = new LoginPage();
  await loginPage.login('user@example.com', 'password');
  
  expect(await screen.findByText(/welcome/i)).toBeInTheDocument();
});

// Test data factories
function createUser(overrides = {}) {
  return {
    id: '1',
    name: 'John Doe',
    email: 'john@example.com',
    ...overrides
  };
}

// Usage
it('displays user', () => {
  const user = createUser({ name: 'Jane' });
  render(<UserProfile user={user} />);
  
  expect(screen.getByText('Jane')).toBeInTheDocument();
});
```

**6. Coverage Goals:**

```
Overall:           80-90%
Business logic:    95%+
UI components:     70-80%
Utilities:         90%+
```

**7. CI/CD Integration:**

```yaml
# .github/workflows/test.yml
name: Tests

on: [push, pull_request]

jobs:
  test:
    runs-on: ubuntu-latest
    
    steps:
      - uses: actions/checkout@v2
      
      - name: Install dependencies
        run: npm ci
      
      - name: Run unit tests
        run: npm run test:unit
      
      - name: Run integration tests
        run: npm run test:integration
      
      - name: Run E2E tests
        run: npm run test:e2e
      
      - name: Upload coverage
        uses: codecov/codecov-action@v2
```

**Real metrics:**
- Test suite: 1,500 tests
- Unit: 1,125 tests (75%) - 2 minutes
- Integration: 300 tests (20%) - 5 minutes
- E2E: 75 tests (5%) - 15 minutes
- Total: 22 minutes
- Coverage: 85%

**Benefits:**
- Fast feedback (unit tests)
- Confidence (integration tests)
- Real-world validation (E2E tests)
- Maintainable (page objects, factories)
- Scalable (parallel execution)

This strategy balances speed, coverage, and maintainability for large applications."

---

## Summary

✅ **Test behavior, not implementation** - Focus on user-facing features  
✅ **Testing pyramid** - Many unit, some integration, few E2E  
✅ **Test edge cases** - Boundaries, errors, loading states  
✅ **Skip trivial code** - Don't test getters, third-party libs  
✅ **TDD** - Write tests first for better design  
✅ **Coverage goals** - 80-90% overall, focus on critical paths  
✅ **Maintainability** - Page objects, factories, shared utilities  

---

## Next Chapter

Continue to [Chapter 35: Jest - Unit Testing](./35-jest.md)

---

**Chapter 34 Complete** ✅  
You now understand testing philosophy and strategy at a production engineer level.
