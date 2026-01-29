# Chapter 36: React Testing Library

> "Test your components the way users interact with them. React Testing Library encourages best practices."

---

## Table of Contents
- [Philosophy](#philosophy)
- [Queries](#queries)
- [User Interactions](#user-interactions)
- [Async Utilities](#async-utilities)
- [Custom Render](#custom-render)
- [Testing Hooks](#testing-hooks)
- [Common Patterns](#common-patterns)
- [Production Patterns](#production-patterns)
- [Interview Questions](#interview-questions)

---

## Philosophy

### Guiding Principles

**"The more your tests resemble the way your software is used, the more confidence they can give you."**

```tsx
// ❌ Testing implementation details
it('sets loading state', () => {
  const { result } = renderHook(() => useUsers());
  expect(result.current.loading).toBe(true);
});

// ✅ Testing user-visible behavior
it('shows loading spinner', () => {
  render(<UserList />);
  expect(screen.getByRole('status')).toBeInTheDocument();
});
```

---

### Test Accessibility

```tsx
// ✅ Tests also verify accessibility
it('has accessible form', () => {
  render(<LoginForm />);
  
  // These queries ensure proper accessibility
  expect(screen.getByLabelText(/email/i)).toBeInTheDocument();
  expect(screen.getByLabelText(/password/i)).toBeInTheDocument();
  expect(screen.getByRole('button', { name: /log in/i })).toBeInTheDocument();
});
```

---

## Queries

### Query Priority

**1. Accessible to everyone:**
- `getByRole`
- `getByLabelText`
- `getByPlaceholderText`
- `getByText`

**2. Semantic queries:**
- `getByAltText`
- `getByTitle`

**3. Test IDs (last resort):**
- `getByTestId`

---

### getByRole

```tsx
// Most preferred query
it('finds elements by role', () => {
  render(
    <div>
      <button>Click me</button>
      <input type="text" />
      <img src="logo.png" alt="Logo" />
    </div>
  );
  
  expect(screen.getByRole('button')).toBeInTheDocument();
  expect(screen.getByRole('textbox')).toBeInTheDocument();
  expect(screen.getByRole('img')).toBeInTheDocument();
});

// With accessible name
it('finds button by name', () => {
  render(<button>Submit</button>);
  
  expect(screen.getByRole('button', { name: /submit/i })).toBeInTheDocument();
});

// Common roles
screen.getByRole('button');
screen.getByRole('link');
screen.getByRole('textbox');
screen.getByRole('checkbox');
screen.getByRole('radio');
screen.getByRole('heading');
screen.getByRole('list');
screen.getByRole('listitem');
screen.getByRole('img');
screen.getByRole('alert');
screen.getByRole('status');
```

---

### getByLabelText

```tsx
it('finds form inputs by label', () => {
  render(
    <form>
      <label htmlFor="email">Email</label>
      <input id="email" type="email" />
      
      <label>
        Password
        <input type="password" />
      </label>
    </form>
  );
  
  expect(screen.getByLabelText(/email/i)).toBeInTheDocument();
  expect(screen.getByLabelText(/password/i)).toBeInTheDocument();
});
```

---

### getByText

```tsx
it('finds elements by text content', () => {
  render(<div>Hello World</div>);
  
  // Exact match
  expect(screen.getByText('Hello World')).toBeInTheDocument();
  
  // Substring match
  expect(screen.getByText(/hello/i)).toBeInTheDocument();
  
  // Function matcher
  expect(screen.getByText((content, element) => {
    return element?.tagName.toLowerCase() === 'div' && content.includes('Hello');
  })).toBeInTheDocument();
});
```

---

### getByPlaceholderText

```tsx
it('finds input by placeholder', () => {
  render(<input placeholder="Enter email" />);
  
  expect(screen.getByPlaceholderText(/enter email/i)).toBeInTheDocument();
});
```

---

### getByTestId

```tsx
// ❌ Last resort - use only when no other query works
it('finds element by test id', () => {
  render(<div data-testid="custom-element">Content</div>);
  
  expect(screen.getByTestId('custom-element')).toBeInTheDocument();
});
```

---

### Query Variants

```tsx
// getBy - throws error if not found
const button = screen.getByRole('button'); // Throws if not found

// queryBy - returns null if not found
const button = screen.queryByRole('button'); // Returns null if not found
expect(button).not.toBeInTheDocument();

// findBy - async, waits for element
const button = await screen.findByRole('button'); // Waits up to 1000ms

// getAllBy - returns array
const buttons = screen.getAllByRole('button'); // Throws if none found
expect(buttons).toHaveLength(3);

// queryAllBy - returns empty array if not found
const buttons = screen.queryAllByRole('button'); // Returns [] if none found

// findAllBy - async, returns array
const buttons = await screen.findAllByRole('button');
```

---

### When to Use Each

```tsx
// getBy: Element should be there
expect(screen.getByRole('button')).toBeInTheDocument();

// queryBy: Element should NOT be there
expect(screen.queryByRole('button')).not.toBeInTheDocument();

// findBy: Element appears asynchronously
expect(await screen.findByText('Loaded')).toBeInTheDocument();

// getAllBy: Multiple elements should be there
expect(screen.getAllByRole('listitem')).toHaveLength(5);

// queryAllBy: Check if multiple elements are NOT there
expect(screen.queryAllByRole('listitem')).toHaveLength(0);

// findAllBy: Multiple elements appear asynchronously
const items = await screen.findAllByRole('listitem');
expect(items).toHaveLength(5);
```

---

## User Interactions

### userEvent vs fireEvent

```tsx
import userEvent from '@testing-library/user-event';

// ✅ Preferred: userEvent (more realistic)
it('types in input', async () => {
  const user = userEvent.setup();
  render(<input />);
  
  await user.type(screen.getByRole('textbox'), 'Hello');
  
  expect(screen.getByRole('textbox')).toHaveValue('Hello');
});

// ⚠️ Less preferred: fireEvent (lower level)
it('types in input', () => {
  render(<input />);
  
  fireEvent.change(screen.getByRole('textbox'), {
    target: { value: 'Hello' }
  });
  
  expect(screen.getByRole('textbox')).toHaveValue('Hello');
});
```

---

### Click

```tsx
it('clicks button', async () => {
  const user = userEvent.setup();
  const onClick = jest.fn();
  
  render(<button onClick={onClick}>Click me</button>);
  
  await user.click(screen.getByRole('button'));
  
  expect(onClick).toHaveBeenCalledTimes(1);
});

// Double click
await user.dblClick(screen.getByRole('button'));

// Right click
await user.pointer({ keys: '[MouseRight]', target: element });
```

---

### Type

```tsx
it('types in input', async () => {
  const user = userEvent.setup();
  render(<input />);
  
  await user.type(screen.getByRole('textbox'), 'Hello World');
  
  expect(screen.getByRole('textbox')).toHaveValue('Hello World');
});

// Clear and type
await user.clear(screen.getByRole('textbox'));
await user.type(screen.getByRole('textbox'), 'New text');

// Type with delay
await user.type(screen.getByRole('textbox'), 'Slow', { delay: 100 });
```

---

### Keyboard

```tsx
it('handles keyboard events', async () => {
  const user = userEvent.setup();
  render(<input />);
  
  const input = screen.getByRole('textbox');
  
  // Tab
  await user.tab();
  expect(input).toHaveFocus();
  
  // Type
  await user.keyboard('Hello');
  expect(input).toHaveValue('Hello');
  
  // Special keys
  await user.keyboard('{Enter}');
  await user.keyboard('{Escape}');
  await user.keyboard('{Backspace}');
  await user.keyboard('{Delete}');
  
  // Modifiers
  await user.keyboard('{Control>}a{/Control}'); // Ctrl+A
  await user.keyboard('{Shift>}hello{/Shift}'); // HELLO
});
```

---

### Select

```tsx
it('selects option', async () => {
  const user = userEvent.setup();
  
  render(
    <select>
      <option value="">Select...</option>
      <option value="1">Option 1</option>
      <option value="2">Option 2</option>
    </select>
  );
  
  await user.selectOptions(screen.getByRole('combobox'), '1');
  
  expect(screen.getByRole('combobox')).toHaveValue('1');
});

// Multiple select
await user.selectOptions(screen.getByRole('listbox'), ['1', '2']);
```

---

### Checkbox and Radio

```tsx
it('checks checkbox', async () => {
  const user = userEvent.setup();
  
  render(<input type="checkbox" />);
  
  const checkbox = screen.getByRole('checkbox');
  
  await user.click(checkbox);
  expect(checkbox).toBeChecked();
  
  await user.click(checkbox);
  expect(checkbox).not.toBeChecked();
});

it('selects radio', async () => {
  const user = userEvent.setup();
  
  render(
    <div>
      <input type="radio" name="option" value="1" />
      <input type="radio" name="option" value="2" />
    </div>
  );
  
  const radios = screen.getAllByRole('radio');
  
  await user.click(radios[0]);
  expect(radios[0]).toBeChecked();
  expect(radios[1]).not.toBeChecked();
});
```

---

### Upload File

```tsx
it('uploads file', async () => {
  const user = userEvent.setup();
  
  render(<input type="file" />);
  
  const file = new File(['hello'], 'hello.png', { type: 'image/png' });
  const input = screen.getByRole('textbox', { hidden: true });
  
  await user.upload(input, file);
  
  expect(input.files[0]).toBe(file);
  expect(input.files).toHaveLength(1);
});

// Multiple files
const files = [
  new File(['file1'], 'file1.png', { type: 'image/png' }),
  new File(['file2'], 'file2.png', { type: 'image/png' })
];

await user.upload(input, files);
expect(input.files).toHaveLength(2);
```

---

## Async Utilities

### waitFor

```tsx
it('waits for element to appear', async () => {
  render(<AsyncComponent />);
  
  await waitFor(() => {
    expect(screen.getByText('Loaded')).toBeInTheDocument();
  });
});

// With timeout
await waitFor(
  () => {
    expect(screen.getByText('Loaded')).toBeInTheDocument();
  },
  { timeout: 3000 }
);

// With interval
await waitFor(
  () => {
    expect(screen.getByText('Loaded')).toBeInTheDocument();
  },
  { interval: 100 }
);
```

---

### waitForElementToBeRemoved

```tsx
it('waits for element to be removed', async () => {
  render(<Component />);
  
  const spinner = screen.getByRole('status');
  
  await waitForElementToBeRemoved(spinner);
  
  expect(screen.queryByRole('status')).not.toBeInTheDocument();
});

// With query
await waitForElementToBeRemoved(() => screen.queryByRole('status'));
```

---

### findBy Queries

```tsx
// findBy is shorthand for waitFor + getBy
it('finds async element', async () => {
  render(<AsyncComponent />);
  
  // These are equivalent:
  
  // Using findBy
  expect(await screen.findByText('Loaded')).toBeInTheDocument();
  
  // Using waitFor + getBy
  await waitFor(() => {
    expect(screen.getByText('Loaded')).toBeInTheDocument();
  });
});
```

---

## Custom Render

### Render with Providers

```tsx
// test-utils.tsx
import { render, RenderOptions } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter } from 'react-router-dom';

function createTestQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false }
    }
  });
}

interface CustomRenderOptions extends Omit<RenderOptions, 'wrapper'> {
  initialRoute?: string;
}

export function renderWithProviders(
  ui: React.ReactElement,
  { initialRoute = '/', ...options }: CustomRenderOptions = {}
) {
  const queryClient = createTestQueryClient();
  
  window.history.pushState({}, 'Test', initialRoute);
  
  function Wrapper({ children }: { children: React.ReactNode }) {
    return (
      <QueryClientProvider client={queryClient}>
        <BrowserRouter>
          {children}
        </BrowserRouter>
      </QueryClientProvider>
    );
  }
  
  return {
    ...render(ui, { wrapper: Wrapper, ...options }),
    queryClient
  };
}

// Re-export everything
export * from '@testing-library/react';
export { renderWithProviders as render };
```

---

### Usage

```tsx
import { render, screen } from '@/test-utils';

it('renders with providers', () => {
  render(<UserProfile userId="1" />, {
    initialRoute: '/users/1'
  });
  
  expect(screen.getByText('User Profile')).toBeInTheDocument();
});
```

---

## Testing Hooks

### renderHook

```tsx
import { renderHook } from '@testing-library/react';

it('returns count', () => {
  const { result } = renderHook(() => useCounter());
  
  expect(result.current.count).toBe(0);
});

// With initial props
const { result } = renderHook(() => useCounter(10));
expect(result.current.count).toBe(10);
```

---

### Updating Hook

```tsx
it('increments count', () => {
  const { result } = renderHook(() => useCounter());
  
  act(() => {
    result.current.increment();
  });
  
  expect(result.current.count).toBe(1);
});
```

---

### Rerendering Hook

```tsx
it('updates when props change', () => {
  const { result, rerender } = renderHook(
    ({ count }) => useCounter(count),
    { initialProps: { count: 0 } }
  );
  
  expect(result.current.count).toBe(0);
  
  rerender({ count: 10 });
  
  expect(result.current.count).toBe(10);
});
```

---

### Hook with Wrapper

```tsx
it('uses context', () => {
  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <ThemeProvider>
      {children}
    </ThemeProvider>
  );
  
  const { result } = renderHook(() => useTheme(), { wrapper });
  
  expect(result.current.theme).toBe('light');
});
```

---

## Common Patterns

### Testing Forms

```tsx
it('submits form', async () => {
  const user = userEvent.setup();
  const onSubmit = jest.fn();
  
  render(<LoginForm onSubmit={onSubmit} />);
  
  // Fill form
  await user.type(screen.getByLabelText(/email/i), 'user@example.com');
  await user.type(screen.getByLabelText(/password/i), 'password123');
  
  // Submit
  await user.click(screen.getByRole('button', { name: /log in/i }));
  
  // Verify
  expect(onSubmit).toHaveBeenCalledWith({
    email: 'user@example.com',
    password: 'password123'
  });
});
```

---

### Testing Validation

```tsx
it('shows validation error', async () => {
  const user = userEvent.setup();
  
  render(<LoginForm />);
  
  // Submit without filling
  await user.click(screen.getByRole('button', { name: /log in/i }));
  
  // Verify error
  expect(await screen.findByText(/email is required/i)).toBeInTheDocument();
});
```

---

### Testing API Calls

```tsx
import { rest } from 'msw';
import { server } from '@/mocks/server';

it('displays users', async () => {
  server.use(
    rest.get('/api/users', (req, res, ctx) => {
      return res(
        ctx.json([
          { id: '1', name: 'John' },
          { id: '2', name: 'Jane' }
        ])
      );
    })
  );
  
  render(<UserList />);
  
  expect(await screen.findByText('John')).toBeInTheDocument();
  expect(screen.getByText('Jane')).toBeInTheDocument();
});
```

---

### Testing Error States

```tsx
it('shows error message', async () => {
  server.use(
    rest.get('/api/users', (req, res, ctx) => {
      return res(ctx.status(500));
    })
  );
  
  render(<UserList />);
  
  expect(await screen.findByText(/failed to load/i)).toBeInTheDocument();
});
```

---

### Testing Loading States

```tsx
it('shows loading spinner', () => {
  render(<UserList />);
  
  expect(screen.getByRole('status')).toBeInTheDocument();
});

it('hides loading after data loads', async () => {
  render(<UserList />);
  
  await waitForElementToBeRemoved(() => screen.queryByRole('status'));
  
  expect(screen.getByRole('list')).toBeInTheDocument();
});
```

---

### Testing Conditional Rendering

```tsx
it('shows login button when logged out', () => {
  render(<Header user={null} />);
  
  expect(screen.getByRole('button', { name: /log in/i })).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: /log out/i })).not.toBeInTheDocument();
});

it('shows logout button when logged in', () => {
  const user = { id: '1', name: 'John' };
  
  render(<Header user={user} />);
  
  expect(screen.getByRole('button', { name: /log out/i })).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: /log in/i })).not.toBeInTheDocument();
});
```

---

## Production Patterns

### Page Object Pattern

```tsx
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
  
  get errorMessage() {
    return screen.queryByRole('alert');
  }
  
  async login(email: string, password: string) {
    const user = userEvent.setup();
    
    await user.type(this.emailInput, email);
    await user.type(this.passwordInput, password);
    await user.click(this.submitButton);
  }
}

// Usage
it('logs in user', async () => {
  const loginPage = new LoginPage();
  
  render(<LoginForm />);
  
  await loginPage.login('user@example.com', 'password');
  
  expect(await screen.findByText(/welcome/i)).toBeInTheDocument();
});
```

---

### Custom Queries

```tsx
// custom-queries.ts
import { screen } from '@testing-library/react';

export const customScreen = {
  ...screen,
  
  getByDataCy(dataCy: string) {
    return screen.getByTestId(dataCy);
  },
  
  queryByDataCy(dataCy: string) {
    return screen.queryByTestId(dataCy);
  },
  
  async findByDataCy(dataCy: string) {
    return screen.findByTestId(dataCy);
  }
};
```

---

### Test Helpers

```tsx
// test-helpers.ts
export async function fillLoginForm(email: string, password: string) {
  const user = userEvent.setup();
  
  await user.type(screen.getByLabelText(/email/i), email);
  await user.type(screen.getByLabelText(/password/i), password);
}

export async function submitForm() {
  const user = userEvent.setup();
  await user.click(screen.getByRole('button', { type: 'submit' }));
}

// Usage
it('logs in user', async () => {
  render(<LoginForm />);
  
  await fillLoginForm('user@example.com', 'password');
  await submitForm();
  
  expect(await screen.findByText(/welcome/i)).toBeInTheDocument();
});
```

---

## Interview Questions

### Mid Level

**Q: What's the difference between getBy, queryBy, and findBy queries in React Testing Library? When would you use each?**

✅ **Strong Answer**:
"The query variants differ in behavior and use cases:

**getBy - Synchronous, throws if not found:**
```tsx
// Use when element should be there immediately
const button = screen.getByRole('button');
expect(button).toBeInTheDocument();

// Throws error if not found - test fails
```

**When to use:**
- Element is rendered immediately
- Element should always be present
- Want test to fail if element missing

**queryBy - Synchronous, returns null if not found:**
```tsx
// Use to assert element is NOT there
const button = screen.queryByRole('button');
expect(button).not.toBeInTheDocument();

// Returns null if not found - no error
```

**When to use:**
- Checking element doesn't exist
- Conditional rendering
- Element may or may not be present

**findBy - Async, waits for element:**
```tsx
// Use when element appears after async operation
const button = await screen.findByRole('button');
expect(button).toBeInTheDocument();

// Waits up to 1000ms, throws if not found
```

**When to use:**
- Element appears after API call
- Element appears after state update
- Any async rendering

**Real examples:**

```tsx
// Initial render - getBy
it('renders header', () => {
  render(<App />);
  expect(screen.getByRole('heading')).toBeInTheDocument();
});

// Element NOT present - queryBy
it('hides error initially', () => {
  render(<Form />);
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
});

// Async data - findBy
it('displays users after loading', async () => {
  render(<UserList />);
  expect(await screen.findByText('John')).toBeInTheDocument();
});

// Loading state removed - findBy with removal
it('hides spinner after load', async () => {
  render(<UserList />);
  
  await waitForElementToBeRemoved(() => screen.queryByRole('status'));
  
  expect(screen.getByRole('list')).toBeInTheDocument();
});
```

**Multiple elements:**
- `getAllBy` - Array, throws if none
- `queryAllBy` - Array, empty if none
- `findAllBy` - Async array

**Summary:**
- `getBy`: Element should be there now
- `queryBy`: Check element is NOT there
- `findBy`: Element appears async

This ensures tests match user experience."

---

### Senior Level

**Q: Design a comprehensive testing strategy for a complex React form with validation, async submission, error handling, and file uploads. How would you structure the tests?**

✅ **Strong Answer**:
"I'd create a complete test suite covering all scenarios:

```tsx
// 1. Page Object for maintainability
class RegistrationFormPage {
  private user = userEvent.setup();
  
  // Getters for elements
  get nameInput() {
    return screen.getByLabelText(/name/i);
  }
  
  get emailInput() {
    return screen.getByLabelText(/email/i);
  }
  
  get passwordInput() {
    return screen.getByLabelText(/^password$/i);
  }
  
  get confirmPasswordInput() {
    return screen.getByLabelText(/confirm password/i);
  }
  
  get avatarInput() {
    return screen.getByLabelText(/avatar/i);
  }
  
  get submitButton() {
    return screen.getByRole('button', { name: /register/i });
  }
  
  get successMessage() {
    return screen.queryByRole('alert', { name: /success/i });
  }
  
  get errorMessage() {
    return screen.queryByRole('alert', { name: /error/i });
  }
  
  // Actions
  async fillForm(data: {
    name: string;
    email: string;
    password: string;
    confirmPassword: string;
  }) {
    await this.user.type(this.nameInput, data.name);
    await this.user.type(this.emailInput, data.email);
    await this.user.type(this.passwordInput, data.password);
    await this.user.type(this.confirmPasswordInput, data.confirmPassword);
  }
  
  async uploadAvatar(file: File) {
    await this.user.upload(this.avatarInput, file);
  }
  
  async submit() {
    await this.user.click(this.submitButton);
  }
  
  getFieldError(fieldName: string) {
    const field = screen.getByLabelText(new RegExp(fieldName, 'i'));
    const errorId = field.getAttribute('aria-describedby');
    return errorId ? screen.queryByText(errorId) : null;
  }
}

// 2. Test data factory
function createValidFormData(overrides = {}) {
  return {
    name: 'John Doe',
    email: 'john@example.com',
    password: 'Password123!',
    confirmPassword: 'Password123!',
    ...overrides
  };
}

function createAvatarFile() {
  return new File(['avatar'], 'avatar.png', { type: 'image/png' });
}

// 3. Test suite
describe('RegistrationForm', () => {
  let page: RegistrationFormPage;
  
  beforeEach(() => {
    page = new RegistrationFormPage();
    render(<RegistrationForm />);
  });
  
  // Happy path
  describe('Successful Registration', () => {
    it('registers user with valid data', async () => {
      const formData = createValidFormData();
      
      await page.fillForm(formData);
      await page.submit();
      
      expect(await screen.findByText(/registration successful/i))
        .toBeInTheDocument();
    });
    
    it('registers user with avatar', async () => {
      const formData = createValidFormData();
      const avatar = createAvatarFile();
      
      await page.fillForm(formData);
      await page.uploadAvatar(avatar);
      await page.submit();
      
      expect(await screen.findByText(/registration successful/i))
        .toBeInTheDocument();
    });
  });
  
  // Validation
  describe('Validation', () => {
    it('shows error for empty name', async () => {
      await page.submit();
      
      expect(await screen.findByText(/name is required/i))
        .toBeInTheDocument();
    });
    
    it('shows error for invalid email', async () => {
      const formData = createValidFormData({ email: 'invalid' });
      
      await page.fillForm(formData);
      await page.submit();
      
      expect(await screen.findByText(/invalid email/i))
        .toBeInTheDocument();
    });
    
    it('shows error for weak password', async () => {
      const formData = createValidFormData({ password: '123', confirmPassword: '123' });
      
      await page.fillForm(formData);
      await page.submit();
      
      expect(await screen.findByText(/password must be at least 8 characters/i))
        .toBeInTheDocument();
    });
    
    it('shows error when passwords do not match', async () => {
      const formData = createValidFormData({
        password: 'Password123!',
        confirmPassword: 'Different123!'
      });
      
      await page.fillForm(formData);
      await page.submit();
      
      expect(await screen.findByText(/passwords do not match/i))
        .toBeInTheDocument();
    });
    
    it('validates on blur', async () => {
      const user = userEvent.setup();
      
      await user.type(page.emailInput, 'invalid');
      await user.tab(); // Blur
      
      expect(await screen.findByText(/invalid email/i))
        .toBeInTheDocument();
    });
    
    it('clears error when field is corrected', async () => {
      const user = userEvent.setup();
      
      // Trigger error
      await user.type(page.emailInput, 'invalid');
      await user.tab();
      expect(await screen.findByText(/invalid email/i)).toBeInTheDocument();
      
      // Fix error
      await user.clear(page.emailInput);
      await user.type(page.emailInput, 'valid@example.com');
      
      await waitFor(() => {
        expect(screen.queryByText(/invalid email/i)).not.toBeInTheDocument();
      });
    });
  });
  
  // Error handling
  describe('Error Handling', () => {
    it('shows error when email already exists', async () => {
      server.use(
        rest.post('/api/register', (req, res, ctx) => {
          return res(
            ctx.status(400),
            ctx.json({ error: 'Email already exists' })
          );
        })
      );
      
      const formData = createValidFormData();
      
      await page.fillForm(formData);
      await page.submit();
      
      expect(await screen.findByText(/email already exists/i))
        .toBeInTheDocument();
    });
    
    it('shows error when server fails', async () => {
      server.use(
        rest.post('/api/register', (req, res, ctx) => {
          return res(ctx.status(500));
        })
      );
      
      const formData = createValidFormData();
      
      await page.fillForm(formData);
      await page.submit();
      
      expect(await screen.findByText(/something went wrong/i))
        .toBeInTheDocument();
    });
    
    it('allows retry after error', async () => {
      server.use(
        rest.post('/api/register', (req, res, ctx) => {
          return res(ctx.status(500));
        })
      );
      
      const formData = createValidFormData();
      
      await page.fillForm(formData);
      await page.submit();
      
      expect(await screen.findByText(/something went wrong/i))
        .toBeInTheDocument();
      
      // Fix server
      server.use(
        rest.post('/api/register', (req, res, ctx) => {
          return res(ctx.json({ success: true }));
        })
      );
      
      // Retry
      await page.submit();
      
      expect(await screen.findByText(/registration successful/i))
        .toBeInTheDocument();
    });
  });
  
  // Loading states
  describe('Loading States', () => {
    it('disables submit button while submitting', async () => {
      const formData = createValidFormData();
      
      await page.fillForm(formData);
      
      const submitButton = page.submitButton;
      expect(submitButton).toBeEnabled();
      
      await page.submit();
      
      // Check disabled state during submission
      await waitFor(() => {
        expect(submitButton).toBeDisabled();
      });
    });
    
    it('shows loading indicator while submitting', async () => {
      const formData = createValidFormData();
      
      await page.fillForm(formData);
      await page.submit();
      
      expect(screen.getByRole('status')).toBeInTheDocument();
      
      await waitForElementToBeRemoved(() => screen.queryByRole('status'));
    });
  });
  
  // File upload
  describe('File Upload', () => {
    it('previews uploaded avatar', async () => {
      const avatar = createAvatarFile();
      
      await page.uploadAvatar(avatar);
      
      expect(await screen.findByAltText(/avatar preview/i))
        .toBeInTheDocument();
    });
    
    it('shows error for invalid file type', async () => {
      const invalidFile = new File(['test'], 'test.txt', { type: 'text/plain' });
      
      await page.uploadAvatar(invalidFile);
      
      expect(await screen.findByText(/only images are allowed/i))
        .toBeInTheDocument();
    });
    
    it('shows error for file too large', async () => {
      const largeFile = new File(
        [new ArrayBuffer(6 * 1024 * 1024)],
        'large.png',
        { type: 'image/png' }
      );
      
      await page.uploadAvatar(largeFile);
      
      expect(await screen.findByText(/file must be less than 5mb/i))
        .toBeInTheDocument();
    });
  });
  
  // Accessibility
  describe('Accessibility', () => {
    it('has accessible form fields', () => {
      expect(page.nameInput).toHaveAccessibleName(/name/i);
      expect(page.emailInput).toHaveAccessibleName(/email/i);
      expect(page.passwordInput).toHaveAccessibleName(/^password$/i);
    });
    
    it('associates errors with fields', async () => {
      await page.submit();
      
      const nameInput = page.nameInput;
      const errorId = nameInput.getAttribute('aria-describedby');
      
      expect(errorId).toBeTruthy();
      expect(screen.getByText(/name is required/i)).toHaveAttribute('id', errorId);
    });
    
    it('sets aria-invalid on invalid fields', async () => {
      await page.submit();
      
      await waitFor(() => {
        expect(page.nameInput).toHaveAttribute('aria-invalid', 'true');
      });
    });
  });
});
```

**Architecture benefits:**

1. **Page Object**: Maintainable, reusable selectors
2. **Test data factories**: Consistent, flexible test data
3. **Comprehensive coverage**: Happy path, validation, errors, loading, files, a11y
4. **Realistic interactions**: userEvent for real user behavior
5. **Async handling**: Proper waiting for async operations
6. **Error scenarios**: Network errors, validation errors, server errors

**Real metrics:**
- Test count: 25 tests
- Execution time: 15 seconds
- Coverage: 95%
- Maintainability: High (page object pattern)

This strategy ensures robust, maintainable tests that catch real bugs."

---

## Summary

✅ **Query priority** - getByRole > getByLabelText > getByTestId  
✅ **userEvent** - Realistic user interactions  
✅ **Async utilities** - waitFor, findBy, waitForElementToBeRemoved  
✅ **Custom render** - Wrap with providers  
✅ **Testing hooks** - renderHook for custom hooks  
✅ **Page objects** - Maintainable test structure  
✅ **Accessibility** - Tests verify a11y  

---

## Next Chapter

Continue to [Chapter 37: Integration & E2E Testing](./37-integration-e2e.md)

---

**Chapter 36 Complete** ✅  
You now understand React Testing Library at a production engineer level.
