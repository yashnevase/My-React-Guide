# Appendix C: Cheat Sheets

> "Quick reference guides for React concepts, hooks, patterns, and best practices."

---

## Table of Contents
- [React Hooks Cheat Sheet](#react-hooks-cheat-sheet)
- [Component Patterns Cheat Sheet](#component-patterns-cheat-sheet)
- [Performance Optimization Cheat Sheet](#performance-optimization-cheat-sheet)
- [State Management Cheat Sheet](#state-management-cheat-sheet)
- [Testing Cheat Sheet](#testing-cheat-sheet)
- [TypeScript React Cheat Sheet](#typescript-react-cheat-sheet)
- [Styling Cheat Sheet](#styling-cheat-sheet)
- [Common Patterns Cheat Sheet](#common-patterns-cheat-sheet)

---

## React Hooks Cheat Sheet

### Basic Hooks

```jsx
// useState - State management
const [state, setState] = useState(initialValue);
const [state, setState] = useState(() => computeInitialValue()); // Lazy init

// Functional updates
setState(prevState => prevState + 1);

// Object updates
setState(prevState => ({ ...prevState, key: newValue }));

// useEffect - Side effects
useEffect(() => {
  // Side effect
  return () => {
    // Cleanup
  };
}, [dependencies]); // Dependency array

// Empty array = run once
// No array = run every render
// Include deps = run when deps change

// useContext - Consume context
const value = useContext(MyContext);
```

### Advanced Hooks

```jsx
// useReducer - Complex state logic
const [state, dispatch] = useReducer(reducer, initialState);
const [state, dispatch] = useReducer(reducer, initialState, init);

// useCallback - Memoize functions
const memoizedCallback = useCallback(
  () => {
    doSomething(a, b);
  },
  [a, b]
);

// useMemo - Memoize values
const memoizedValue = useMemo(() => computeExpensiveValue(a, b), [a, b]);

// useRef - Mutable ref
const refContainer = useRef(initialValue);
const inputRef = useRef(null);

// Forward ref
const FancyInput = React.forwardRef((props, ref) => (
  <input ref={ref} {...props} />
));

// useImperativeHandle - Expose ref functions
useImperativeHandle(ref, () => ({
  focus: () => {
    inputRef.current.focus();
  }
}), []);

// useLayoutEffect - Sync effect
useLayoutEffect(() => {
  // Runs before paint
});

// useDebugValue - Debug custom hooks
useDebugValue(isOnline ? 'Online' : 'Offline');
```

### Custom Hooks Examples

```jsx
// useLocalStorage - Persist state
function useLocalStorage(key, initialValue) {
  const [storedValue, setStoredValue] = useState(() => {
    try {
      const item = window.localStorage.getItem(key);
      return item ? JSON.parse(item) : initialValue;
    } catch (error) {
      return initialValue;
    }
  });

  const setValue = (value) => {
    try {
      setStoredValue(value);
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch (error) {
      console.error(error);
    }
  };

  return [storedValue, setValue];
}

// useDebounce - Debounce values
function useDebounce(value, delay) {
  const [debouncedValue, setDebouncedValue] = useState(value);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    return () => {
      clearTimeout(handler);
    };
  }, [value, delay]);

  return debouncedValue;
}

// usePrevious - Get previous value
function usePrevious(value) {
  const ref = useRef();
  useEffect(() => {
    ref.current = value;
  });
  return ref.current;
}

// useToggle - Toggle boolean
function useToggle(initialValue = false) {
  const [value, setValue] = useState(initialValue);
  const toggle = useCallback(() => setValue(v => !v), []);
  return [value, toggle];
}

// useAsync - Async operations
function useAsync(asyncFunction, dependencies = []) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let isMounted = true;

    asyncFunction()
      .then(data => {
        if (isMounted) {
          setData(data);
          setError(null);
        }
      })
      .catch(error => {
        if (isMounted) {
          setError(error);
          setData(null);
        }
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, dependencies);

  return { data, loading, error };
}
```

---

## Component Patterns Cheat Sheet

### Functional Components

```jsx
// Basic component
function Welcome({ name }) {
  return <h1>Hello, {name}!</h1>;
}

// With props destructuring
function Card({ title, content, footer }) {
  return (
    <div className="card">
      <h2>{title}</h2>
      <p>{content}</p>
      {footer && <footer />}
    </div>
  );
}

// With default props
function Button({ 
  children, 
  variant = 'primary', 
  size = 'medium',
  onClick 
}) {
  return (
    <button 
      className={`btn btn-${variant} btn-${size}`}
      onClick={onClick}
    >
      {children}
    </button>
  );
}

// Arrow function component
const Header = ({ title, subtitle }) => (
  <header>
    <h1>{title}</h1>
    {subtitle && <p>{subtitle}</p>}
  </header>
);
```

### Higher-Order Components

```jsx
// Basic HOC
function withLoading(Component) {
  return function WithLoadingComponent({ isLoading, ...props }) {
    if (isLoading) {
      return <div>Loading...</div>;
    }
    return <Component {...props} />;
  };
}

// Usage
const UserProfileWithLoading = withLoading(UserProfile);

// HOC with props
function withAuth(Component) {
  return function WithAuthComponent(props) {
    const { user } = useAuth();
    
    if (!user) {
      return <LoginPrompt />;
    }
    
    return <Component {...props} user={user} />;
  };
}

// HOC with additional props
function withData(Component, fetchData) {
  return function WithDataComponent(props) {
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
      fetchData().then(setData).finally(() => setLoading(false));
    }, []);

    return (
      <Component 
        {...props} 
        data={data} 
        loading={loading} 
      />
    );
  };
}
```

### Render Props

```jsx
// Basic render prop
function DataProvider({ url, children }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(url)
      .then(res => res.json())
      .then(setData)
      .finally(() => setLoading(false));
  }, [url]);

  return children({ data, loading });
}

// Usage
<DataProvider url="/api/users">
  {({ data, loading }) => {
    if (loading) return <div>Loading...</div>;
    return <UserList users={data} />;
  }}
</DataProvider>

// Complex render prop
function MouseTracker({ render }) {
  const [position, setPosition] = useState({ x: 0, y: 0 });

  useEffect(() => {
    const handleMouseMove = (e) => {
      setPosition({ x: e.clientX, y: e.clientY });
    };

    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);

  return render(position);
}

// Usage
<MouseTracker
  render={({ x, y }) => (
    <div>
      Mouse position: {x}, {y}
    </div>
  )}
/>
```

### Compound Components

```jsx
// Parent component
function Tabs({ children, defaultTab = 0 }) {
  const [activeTab, setActiveTab] = useState(defaultTab);

  const contextValue = {
    activeTab,
    setActiveTab
  };

  return (
    <TabsContext.Provider value={contextValue}>
      <div className="tabs">{children}</div>
    </TabsContext.Provider>
  );
}

// Child components
function TabList({ children }) {
  return <div className="tab-list">{children}</div>;
}

function Tab({ children, index }) {
  const { activeTab, setActiveTab } = useContext(TabsContext);
  const isActive = activeTab === index;

  return (
    <button
      className={`tab ${isActive ? 'active' : ''}`}
      onClick={() => setActiveTab(index)}
    >
      {children}
    </button>
  );
}

function TabPanels({ children }) {
  return <div className="tab-panels">{children}</div>;
}

function TabPanel({ children, index }) {
  const { activeTab } = useContext(TabsContext);
  
  if (activeTab !== index) return null;
  
  return <div className="tab-panel">{children}</div>;
}

// Attach sub-components
Tabs.List = TabList;
Tabs.Tab = Tab;
Tabs.Panels = TabPanels;
Tabs.Panel = TabPanel;

// Usage
<Tabs>
  <Tabs.List>
    <Tabs.Tab index={0}>Tab 1</Tabs.Tab>
    <Tabs.Tab index={1}>Tab 2</Tabs.Tab>
  </Tabs.List>
  <Tabs.Panels>
    <Tabs.Panel index={0}>Content 1</Tabs.Panel>
    <Tabs.Panel index={1}>Content 2</Tabs.Panel>
  </Tabs.Panels>
</Tabs>
```

---

## Performance Optimization Cheat Sheet

### React.memo

```jsx
// Prevent unnecessary re-renders
const ExpensiveComponent = React.memo(function ExpensiveComponent({ data }) {
  return <div>{/* expensive rendering */}</div>;
});

// Custom comparison
const Component = React.memo(function Component({ prop1, prop2 }) {
  return <div>{prop1} {prop2}</div>;
}, (prevProps, nextProps) => {
  // Return true if props are equal (don't re-render)
  return prevProps.prop1 === nextProps.prop1 && 
         prevProps.prop2 === nextProps.prop2;
});
```

### useMemo & useCallback

```jsx
// Memoize expensive calculations
const ExpensiveList = ({ items, filter }) => {
  const filteredItems = useMemo(() => {
    return items.filter(item => item.type === filter);
  }, [items, filter]);

  return <List items={filteredItems} />;
};

// Memoize functions
const Parent = ({ items }) => {
  const [count, setCount] = useState(0);
  
  const handleClick = useCallback((id) => {
    // Handle click
  }, []); // Empty deps = function never changes

  return (
    <div>
      <button onClick={() => setCount(c => c + 1)}>
        Count: {count}
      </button>
      {items.map(item => (
        <Child 
          key={item.id} 
          item={item}
          onClick={handleClick}
        />
      ))}
    </div>
  );
};

// Memoize objects/arrays
const style = useMemo(() => ({
  color: 'red',
  fontSize: '16px'
}), []); // Only created once
```

### Virtual Scrolling

```jsx
// Using react-window
import { FixedSizeList as List } from 'react-window';

const Row = ({ index, style }) => (
  <div style={style}>
    Row {index}
  </div>
);

const VirtualList = ({ items }) => (
  <List
    height={600}
    itemCount={items.length}
    itemSize={50}
    width="100%"
  >
    {Row}
  </List>
);

// Using react-window with variable sizes
import { VariableSizeList as List } from 'react-window';

const getItemSize = (index) => {
  return items[index].height;
};

const VariableList = ({ items }) => (
  <List
    height={600}
    itemCount={items.length}
    itemSize={getItemSize}
    width="100%"
  >
    {Row}
  </List>
);
```

### Code Splitting

```jsx
// Route-based splitting
import { lazy, Suspense } from 'react';

const Home = lazy(() => import('./Home'));
const About = lazy(() => import('./About'));

function App() {
  return (
    <Router>
      <Suspense fallback={<div>Loading...</div>}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/about" element={<About />} />
        </Routes>
      </Suspense>
    </Router>
  );
}

// Component-based splitting
const HeavyComponent = lazy(() => import('./HeavyComponent'));

function App() {
  const [showHeavy, setShowHeavy] = useState(false);

  return (
    <div>
      <button onClick={() => setShowHeavy(true)}>
        Load Heavy Component
      </button>
      {showHeavy && (
        <Suspense fallback={<div>Loading heavy component...</div>}>
          <HeavyComponent />
        </Suspense>
      )}
    </div>
  );
}
```

---

## State Management Cheat Sheet

### useState Patterns

```jsx
// Primitive state
const [count, setCount] = useState(0);
const [name, setName] = useState('');

// Object state
const [user, setUser] = useState({
  name: '',
  email: '',
  age: 0
});

// Update object
setUser(prevUser => ({
  ...prevUser,
  name: 'John'
}));

// Update nested object
setUser(prevUser => ({
  ...prevUser,
  address: {
    ...prevUser.address,
    city: 'New York'
  }
}));

// Array state
const [items, setItems] = useState([]);

// Add to array
setItems(prev => [...prev, newItem]);

// Remove from array
setItems(prev => prev.filter(item => item.id !== id));

// Update array item
setItems(prev => prev.map(item =>
  item.id === id ? { ...item, ...updates } : item
));

// Multiple state variables
const [loading, setLoading] = useState(false);
const [error, setError] = useState(null);
const [data, setData] = useState(null);
```

### useReducer Patterns

```jsx
// Simple counter
const initialState = { count: 0 };

function reducer(state, action) {
  switch (action.type) {
    case 'increment':
      return { count: state.count + 1 };
    case 'decrement':
      return { count: state.count - 1 };
    default:
      throw new Error();
  }
}

function Counter() {
  const [state, dispatch] = useReducer(reducer, initialState);

  return (
    <>
      Count: {state.count}
      <button onClick={() => dispatch({ type: 'increment' })}>+</button>
      <button onClick={() => dispatch({ type: 'decrement' })}>-</button>
    </>
  );
}

// Complex state
const initialState = {
  loading: false,
  error: null,
  data: null
};

function reducer(state, action) {
  switch (action.type) {
    case 'fetch':
      return { ...state, loading: true, error: null };
    case 'success':
      return { ...state, loading: false, data: action.payload };
    case 'error':
      return { ...state, loading: false, error: action.payload };
    default:
      return state;
  }
}

// With action creators
const actions = {
  fetch: () => ({ type: 'fetch' }),
  success: data => ({ type: 'success', payload: data }),
  error: error => ({ type: 'error', payload: error })
};

// Usage
dispatch(actions.fetch());
```

### Context Patterns

```jsx
// Create context
const ThemeContext = createContext({
  theme: 'light',
  toggleTheme: () => {}
});

// Provider component
function ThemeProvider({ children }) {
  const [theme, setTheme] = useState('light');

  const toggleTheme = () => {
    setTheme(prevTheme => prevTheme === 'light' ? 'dark' : 'light');
  };

  const value = {
    theme,
    toggleTheme
  };

  return (
    <ThemeContext.Provider value={value}>
      {children}
    </ThemeContext.Provider>
  );
}

// Custom hook for consuming
function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within ThemeProvider');
  }
  return context;
}

// Multiple contexts
const AppContext = createContext();

function AppProvider({ children }) {
  const [user, setUser] = useState(null);
  const [theme, setTheme] = useState('light');
  const [notifications, setNotifications] = useState([]);

  const value = {
    user,
    setUser,
    theme,
    setTheme,
    notifications,
    setNotifications
  };

  return (
    <AppContext.Provider value={value}>
      {children}
    </AppContext.Provider>
  );
}

// Optimized context - split by update frequency
const UserContext = createContext();
const ThemeContext = createContext();
```

---

## Testing Cheat Sheet

### Rendering & Queries

```jsx
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

// Basic render
render(<MyComponent />);

// With props
render(<MyComponent prop1="value" prop2={123} />);

// With provider
render(
  <ThemeProvider theme="dark">
    <MyComponent />
  </ThemeProvider>
);

// Queries
screen.getByRole('button'); // Throws if not found
screen.queryByRole('button'); // Returns null if not found
screen.findByRole('button'); // Waits for element to appear
screen.getAllByRole('button'); // Returns array

// Common queries
screen.getByText('Hello');
screen.getByLabelText('Username');
screen.getByPlaceholderText('Enter email');
screen.getByAltText('Logo');
screen.getByTitle('Close');
screen.getByDisplayValue('John Doe');

// Custom queries
screen.getByTestId('custom-element');
```

### User Interactions

```jsx
// Click events
fireEvent.click(screen.getByRole('button'));
userEvent.click(screen.getByRole('button'));

// Form interactions
userEvent.type(screen.getByLabelText('Email'), 'test@example.com');
userEvent.clear(screen.getByLabelText('Name'));
userEvent.selectOptions(screen.getByLabelText('Country'), 'USA');

// Keyboard events
userEvent.keyboard('{Enter}');
userEvent.tab();

// Hover
userEvent.hover(screen.getByRole('button'));
userEvent.unhover(screen.getByRole('button'));
```

### Async Testing

```jsx
// Testing async state
test('loads data', async () => {
  render(<DataComponent />);
  
  // Initially shows loading
  expect(screen.getByText('Loading...')).toBeInTheDocument();
  
  // Wait for data to load
  await waitFor(() => {
    expect(screen.getByText('Data loaded')).toBeInTheDocument();
  });
});

// Testing API calls
test('submits form', async () => {
  const mockSubmit = jest.fn();
  render(<ContactForm onSubmit={mockSubmit} />);
  
  userEvent.type(screen.getByLabelText('Name'), 'John');
  userEvent.type(screen.getByLabelText('Email'), 'john@example.com');
  userEvent.click(screen.getByRole('button', { name: 'Submit' }));
  
  await waitFor(() => {
    expect(mockSubmit).toHaveBeenCalledWith({
      name: 'John',
      email: 'john@example.com'
    });
  });
});

// Finding elements that appear later
const button = await screen.findByRole('button', {}, { timeout: 5000 });
```

### Mocking

```jsx
// Mocking modules
jest.mock('axios');
import axios from 'axios';

test('fetches data', async () => {
  const mockData = { id: 1, name: 'Test' };
  axios.get.mockResolvedValue({ data: mockData });
  
  render(<DataComponent />);
  
  await waitFor(() => {
    expect(screen.getByText('Test')).toBeInTheDocument();
  });
  
  expect(axios.get).toHaveBeenCalledWith('/api/data');
});

// Mocking implementations
jest.mock('./api', () => ({
  fetchData: jest.fn(() => Promise.resolve({ data: 'mock' }))
}));

// Mocking part of a module
jest.mock('./utils', () => ({
  ...jest.requireActual('./utils'),
  expensiveFunction: jest.fn(() => 'mocked result')
}));

// Mocking hooks
jest.mock('./hooks', () => ({
  ...jest.requireActual('./hooks'),
  useAuth: () => ({
    user: { id: 1, name: 'Test User' },
    login: jest.fn(),
    logout: jest.fn()
  })
}));
```

### Custom Render

```jsx
// Custom render function
function customRender(ui, options = {}) {
  const Wrapper = ({ children }) => (
    <ThemeProvider theme="light">
      <AuthProvider>
        {children}
      </AuthProvider>
    </ThemeProvider>
  );

  return render(ui, { wrapper: Wrapper, ...options });
}

// Usage
customRender(<MyComponent />);

// Re-export testing library
export * from '@testing-library/react';
export { customRender as render };
```

---

## TypeScript React Cheat Sheet

### Component Types

```typescript
// Functional component with props
interface GreetingProps {
  name: string;
  age?: number; // Optional
}

const Greeting: React.FC<GreetingProps> = ({ name, age }) => {
  return <div>Hello, {name}! {age && `Age: ${age}`}</div>;
};

// Alternative syntax
function Greeting({ name, age }: GreetingProps) {
  return <div>Hello, {name}! {age && `Age: ${age}`}</div>;
}

// With children
interface CardProps {
  title: string;
  children: React.ReactNode;
}

const Card: React.FC<CardProps> = ({ title, children }) => (
  <div className="card">
    <h2>{title}</h2>
    {children}
  </div>
);

// Generic component
interface ListProps<T> {
  items: T[];
  renderItem: (item: T) => React.ReactNode;
}

function List<T>({ items, renderItem }: ListProps<T>) {
  return (
    <ul>
      {items.map((item, index) => (
        <li key={index}>{renderItem(item)}</li>
      ))}
    </ul>
  );
}
```

### Event Handlers

```typescript
// Basic event handler
const Button: React.FC = () => {
  const handleClick = (event: React.MouseEvent<HTMLButtonElement>) => {
    console.log('Button clicked');
  };

  return <button onClick={handleClick}>Click me</button>;
};

// Form events
interface FormProps {
  onSubmit: (data: { email: string; password: string }) => void;
}

const LoginForm: React.FC<FormProps> = ({ onSubmit }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSubmit({ email, password });
  };

  return (
    <form onSubmit={handleSubmit}>
      <input
        type="email"
        value={email}
        onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
          setEmail(e.target.value)
        }
      />
      <input
        type="password"
        value={password}
        onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
          setPassword(e.target.value)
        }
      />
      <button type="submit">Submit</button>
    </form>
  );
};
```

### Hooks with TypeScript

```typescript
// useState with type
const [user, setUser] = useState<User | null>(null);
const [data, setData] = useState<{ [key: string]: any }>({});

// useRef with type
const inputRef = useRef<HTMLInputElement>(null);
const timerRef = useRef<NodeJS.Timeout | null>(null);

// Custom hook with types
function useApi<T>(url: string): {
  data: T | null;
  loading: boolean;
  error: Error | null;
} {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    fetch(url)
      .then(res => res.json())
      .then((data: T) => {
        setData(data);
        setError(null);
      })
      .catch((err: Error) => {
        setError(err);
        setData(null);
      })
      .finally(() => setLoading(false));
  }, [url]);

  return { data, loading, error };
}
```

### Context with TypeScript

```typescript
// Create typed context
interface ThemeContextType {
  theme: 'light' | 'dark';
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

// Provider with types
interface ThemeProviderProps {
  children: React.ReactNode;
}

const ThemeProvider: React.FC<ThemeProviderProps> = ({ children }) => {
  const [theme, setTheme] = useState<'light' | 'dark'>('light');

  const toggleTheme = () => {
    setTheme(prev => prev === 'light' ? 'dark' : 'light');
  };

  const value: ThemeContextType = {
    theme,
    toggleTheme
  };

  return (
    <ThemeContext.Provider value={value}>
      {children}
    </ThemeContext.Provider>
  );
};

// Custom hook with type safety
function useTheme(): ThemeContextType {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within ThemeProvider');
  }
  return context;
}
```

---

## Styling Cheat Sheet

### CSS Modules

```jsx
// Button.module.css
.button {
  padding: 8px 16px;
  border: none;
  border-radius: 4px;
  font-size: 14px;
}

.primary {
  background-color: #007bff;
  color: white;
}

.secondary {
  background-color: #6c757d;
  color: white;
}

// Component
import styles from './Button.module.css';

function Button({ variant = 'primary', children, ...props }) {
  return (
    <button 
      className={`${styles.button} ${styles[variant]}`}
      {...props}
    >
      {children}
    </button>
  );
}
```

### Styled Components

```jsx
import styled from 'styled-components';

// Basic styled component
const Button = styled.button`
  padding: 8px 16px;
  border: none;
  border-radius: 4px;
  font-size: 14px;
  background-color: ${props => props.primary ? '#007bff' : '#6c757d'};
  color: white;
  
  &:hover {
    opacity: 0.9;
  }
`;

// With props
const Button = styled.button<{ variant?: 'primary' | 'secondary' }>`
  padding: 8px 16px;
  border: none;
  border-radius: 4px;
  font-size: 14px;
  background-color: ${props => 
    props.variant === 'primary' ? '#007bff' : '#6c757d'
  };
  color: white;
`;

// Extending styles
const PrimaryButton = styled(Button)`
  background-color: #007bff;
  font-weight: bold;
`;

// With theme
const Button = styled.button`
  background-color: ${props => props.theme.colors.primary};
  color: ${props => props.theme.colors.text};
`;
```

### Emotion

```jsx
/** @jsxImportSource @emotion/react */
import { css, styled } from '@emotion/react';

// CSS prop
const Button = ({ children, ...props }) => (
  <button
    css={css`
      padding: 8px 16px;
      border: none;
      border-radius: 4px;
      background-color: #007bff;
      color: white;
    `}
    {...props}
  >
    {children}
  </button>
);

// Styled components
const Button = styled.button`
  padding: 8px 16px;
  border: none;
  border-radius: 4px;
  background-color: #007bff;
  color: white;
`;

// With styles object
const styles = {
  button: css`
    padding: 8px 16px;
    border: none;
    border-radius: 4px;
  `,
  primary: css`
    background-color: #007bff;
    color: white;
  `
};

const Button = ({ children, className, ...props }) => (
  <button 
    css={[styles.button, styles.primary]}
    className={className}
    {...props}
  >
    {children}
  </button>
);
```

### Tailwind CSS

```jsx
// Utility classes
function Button({ variant = 'primary', children, ...props }) {
  const baseClasses = 'px-4 py-2 rounded-md font-medium';
  
  const variantClasses = {
    primary: 'bg-blue-500 text-white hover:bg-blue-600',
    secondary: 'bg-gray-500 text-white hover:bg-gray-600',
    danger: 'bg-red-500 text-white hover:bg-red-600'
  };

  return (
    <button 
      className={`${baseClasses} ${variantClasses[variant]}`}
      {...props}
    >
      {children}
    </button>
  );
}

// Conditional classes
function Alert({ type, children }) {
  const typeClasses = {
    success: 'bg-green-100 text-green-800 border-green-200',
    error: 'bg-red-100 text-red-800 border-red-200',
    warning: 'bg-yellow-100 text-yellow-800 border-yellow-200'
  };

  return (
    <div className={`p-4 border ${typeClasses[type]}`}>
      {children}
    </div>
  );
}

// With clsx utility
import clsx from 'clsx';

function Button({ variant = 'primary', size = 'md', children, ...props }) {
  return (
    <button
      className={clsx(
        'font-medium rounded-md',
        {
          'px-4 py-2': size === 'md',
          'px-3 py-1 text-sm': size === 'sm',
          'px-6 py-3 text-lg': size === 'lg',
          'bg-blue-500 text-white': variant === 'primary',
          'bg-gray-500 text-white': variant === 'secondary',
          'bg-red-500 text-white': variant === 'danger'
        }
      )}
      {...props}
    >
      {children}
    </button>
  );
}
```

---

## Common Patterns Cheat Sheet

### Conditional Rendering

```jsx
// Inline if
{isLoggedIn && <LogoutButton />}

// Ternary operator
{isLoading ? <Spinner /> : <Data />}

// Multiple conditions
function getStatusIcon(status) {
  switch (status) {
    case 'success':
      return <CheckIcon />;
    case 'error':
      return <ErrorIcon />;
    case 'warning':
      return <WarningIcon />;
    default:
      return <InfoIcon />;
  }
}

// Early returns
function UserList({ users }) {
  if (!users) {
    return <div>Loading...</div>;
  }
  
  if (users.length === 0) {
    return <div>No users found</div>;
  }
  
  return (
    <ul>
      {users.map(user => <li key={user.id}>{user.name}</li>)}
    </ul>
  );
}
```

### List Rendering

```jsx
// Basic list
function List({ items }) {
  return (
    <ul>
      {items.map(item => (
        <li key={item.id}>{item.name}</li>
      ))}
    </ul>
  );
}

// With index
function NumberedList({ items }) {
  return (
    <ol>
      {items.map((item, index) => (
        <li key={item.id}>
          {index + 1}. {item.name}
        </li>
      ))}
    </ol>
  );
}

// With conditional rendering
function List({ items, showDetails }) {
  return (
    <ul>
      {items.map(item => (
        <li key={item.id}>
          {item.name}
          {showDetails && <span> - {item.description}</span>}
        </li>
      ))}
    </ul>
  );
}

// Fragment for multiple elements
function List({ items }) {
  return (
    <ul>
      {items.map(item => (
        <Fragment key={item.id}>
          <li>{item.name}</li>
          <li>{item.description}</li>
        </Fragment>
      ))}
    </ul>
  );
}
```

### Form Handling

```jsx
// Controlled form
function ContactForm() {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    message: ''
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    console.log(formData);
  };

  return (
    <form onSubmit={handleSubmit}>
      <input
        type="text"
        name="name"
        value={formData.name}
        onChange={handleChange}
        placeholder="Name"
      />
      <input
        type="email"
        name="email"
        value={formData.email}
        onChange={handleChange}
        placeholder="Email"
      />
      <textarea
        name="message"
        value={formData.message}
        onChange={handleChange}
        placeholder="Message"
      />
      <button type="submit">Submit</button>
    </form>
  );
}

// Custom hook for forms
function useForm(initialValues) {
  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState({});

  const handleChange = (e) => {
    const { name, value } = e.target;
    setValues(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const setFieldValue = (name, value) => {
    setValues(prev => ({
      ...prev,
      [name]: value
    }));
  };

  return {
    values,
    errors,
    handleChange,
    setFieldValue
  };
}
```

### Portal Usage

```jsx
import { createPortal } from 'react-dom';

function Modal({ children, isOpen }) {
  if (!isOpen) return null;

  return createPortal(
    <div className="modal-overlay">
      <div className="modal">
        {children}
      </div>
    </div>,
    document.body
  );
}

// Usage
function App() {
  const [isModalOpen, setIsModalOpen] = useState(false);

  return (
    <div>
      <button onClick={() => setIsModalOpen(true)}>
        Open Modal
      </button>
      
      <Modal isOpen={isModalOpen}>
        <h2>Modal Content</h2>
        <button onClick={() => setIsModalOpen(false)}>
          Close
        </button>
      </Modal>
    </div>
  );
}
```

### Error Boundaries

```jsx
class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('Error caught by boundary:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="error-boundary">
          <h2>Something went wrong.</h2>
          <details>
            {this.state.error && this.state.error.toString()}
          </details>
        </div>
      );
    }

    return this.props.children;
  }
}

// Usage
function App() {
  return (
    <ErrorBoundary>
      <MyComponent />
    </ErrorBoundary>
  );
}
```

---

## Summary

✅ **React Hooks** - useState, useEffect, custom hooks  
✅ **Component Patterns** - HOC, render props, compound components  
✅ **Performance** - memoization, virtual scrolling, code splitting  
✅ **State Management** - useState, useReducer, context  
✅ **Testing** - queries, user events, mocking  
✅ **TypeScript** - component types, events, hooks  
✅ **Styling** - CSS modules, styled components, Tailwind  
✅ **Common Patterns** - conditional rendering, forms, portals  

---

**Appendix C Complete** ✅  
You now have comprehensive cheat sheets for React development.
