# Chapter 25: Context API - Production Patterns

> "Context is React's built-in state management. Master production patterns to avoid common pitfalls."

---

## Table of Contents
- [Context API Fundamentals](#context-api-fundamentals)
- [Performance Optimization](#performance-optimization)
- [Context Composition](#context-composition)
- [Provider Patterns](#provider-patterns)
- [Context with Reducers](#context-with-reducers)
- [TypeScript Best Practices](#typescript-best-practices)
- [Testing Context](#testing-context)
- [Common Pitfalls](#common-pitfalls)
- [Production Patterns](#production-patterns)
- [Interview Questions](#interview-questions)

---

## Context API Fundamentals

### Basic Context Setup

```tsx
import { createContext, useContext, useState, ReactNode } from 'react';

// 1. Create context with type
interface ThemeContextType {
  theme: 'light' | 'dark';
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

// 2. Create provider
function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  
  const toggleTheme = () => {
    setTheme(prev => prev === 'light' ? 'dark' : 'light');
  };
  
  const value = { theme, toggleTheme };
  
  return (
    <ThemeContext.Provider value={value}>
      {children}
    </ThemeContext.Provider>
  );
}

// 3. Create custom hook
function useTheme() {
  const context = useContext(ThemeContext);
  
  if (context === undefined) {
    throw new Error('useTheme must be used within ThemeProvider');
  }
  
  return context;
}

// 4. Usage
function App() {
  return (
    <ThemeProvider>
      <Header />
      <Main />
    </ThemeProvider>
  );
}

function Header() {
  const { theme, toggleTheme } = useTheme();
  
  return (
    <header className={theme}>
      <button onClick={toggleTheme}>Toggle Theme</button>
    </header>
  );
}
```

---

## Performance Optimization

### Problem: Unnecessary Re-renders

```tsx
// ❌ Bad: All consumers re-render when any value changes
function BadProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState(null);
  const [settings, setSettings] = useState({});
  
  // New object every render!
  const value = { user, setUser, settings, setSettings };
  
  return (
    <AppContext.Provider value={value}>
      {children}
    </AppContext.Provider>
  );
}

// Every component using context re-renders when user OR settings change
```

---

### Solution 1: useMemo

```tsx
// ✅ Good: Memoize context value
function GoodProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState(null);
  const [settings, setSettings] = useState({});
  
  // Only create new object when dependencies change
  const value = useMemo(
    () => ({ user, setUser, settings, setSettings }),
    [user, settings]
  );
  
  return (
    <AppContext.Provider value={value}>
      {children}
    </AppContext.Provider>
  );
}
```

---

### Solution 2: Split Contexts

```tsx
// ✅ Better: Separate contexts for different concerns
const UserContext = createContext<UserContextType | undefined>(undefined);
const SettingsContext = createContext<SettingsContextType | undefined>(undefined);

function UserProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState(null);
  
  const value = useMemo(() => ({ user, setUser }), [user]);
  
  return (
    <UserContext.Provider value={value}>
      {children}
    </UserContext.Provider>
  );
}

function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState({});
  
  const value = useMemo(() => ({ settings, setSettings }), [settings]);
  
  return (
    <SettingsContext.Provider value={value}>
      {children}
    </SettingsContext.Provider>
  );
}

// Compose providers
function App() {
  return (
    <UserProvider>
      <SettingsProvider>
        <Main />
      </SettingsProvider>
    </UserProvider>
  );
}

// Components only re-render when their context changes
function UserProfile() {
  const { user } = useUser(); // Only re-renders when user changes
  return <div>{user.name}</div>;
}

function SettingsPanel() {
  const { settings } = useSettings(); // Only re-renders when settings change
  return <div>{settings.theme}</div>;
}
```

---

### Solution 3: Separate State and Dispatch

```tsx
// ✅ Best: Separate state and dispatch contexts
const StateContext = createContext<State | undefined>(undefined);
const DispatchContext = createContext<Dispatch<Action> | undefined>(undefined);

function AppProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, initialState);
  
  return (
    <StateContext.Provider value={state}>
      <DispatchContext.Provider value={dispatch}>
        {children}
      </DispatchContext.Provider>
    </StateContext.Provider>
  );
}

function useAppState() {
  const context = useContext(StateContext);
  if (!context) throw new Error('useAppState must be used within AppProvider');
  return context;
}

function useAppDispatch() {
  const context = useContext(DispatchContext);
  if (!context) throw new Error('useAppDispatch must be used within AppProvider');
  return context;
}

// Components using only dispatch don't re-render on state changes
function AddButton() {
  const dispatch = useAppDispatch(); // Never re-renders!
  
  return (
    <button onClick={() => dispatch({ type: 'ADD_ITEM' })}>
      Add Item
    </button>
  );
}
```

---

## Context Composition

### Composing Multiple Providers

```tsx
// Individual providers
function AuthProvider({ children }: { children: ReactNode }) {
  // Auth logic
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

function ThemeProvider({ children }: { children: ReactNode }) {
  // Theme logic
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

function I18nProvider({ children }: { children: ReactNode }) {
  // i18n logic
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

// Compose all providers
function AppProviders({ children }: { children: ReactNode }) {
  return (
    <AuthProvider>
      <ThemeProvider>
        <I18nProvider>
          {children}
        </I18nProvider>
      </ThemeProvider>
    </AuthProvider>
  );
}

// Clean app setup
function App() {
  return (
    <AppProviders>
      <Router>
        <Routes />
      </Router>
    </AppProviders>
  );
}
```

---

### Provider Composition Helper

```tsx
type Provider = React.ComponentType<{ children: ReactNode }>;

function composeProviders(...providers: Provider[]): Provider {
  return ({ children }) => {
    return providers.reduceRight(
      (child, Provider) => <Provider>{child}</Provider>,
      children
    );
  };
}

// Usage
const AppProviders = composeProviders(
  AuthProvider,
  ThemeProvider,
  I18nProvider,
  NotificationProvider
);

function App() {
  return (
    <AppProviders>
      <Main />
    </AppProviders>
  );
}
```

---

## Provider Patterns

### Lazy Initialization

```tsx
function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(() => {
    // Expensive initialization only runs once
    const stored = localStorage.getItem('user');
    return stored ? JSON.parse(stored) : null;
  });
  
  const value = useMemo(() => ({ user, setUser }), [user]);
  
  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}
```

---

### Async Initialization

```tsx
function DataProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<Data | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  
  useEffect(() => {
    fetchData()
      .then(setData)
      .catch(setError)
      .finally(() => setLoading(false));
  }, []);
  
  const value = useMemo(
    () => ({ data, loading, error }),
    [data, loading, error]
  );
  
  if (loading) return <Spinner />;
  if (error) return <Error error={error} />;
  
  return (
    <DataContext.Provider value={value}>
      {children}
    </DataContext.Provider>
  );
}
```

---

### Provider with Persistence

```tsx
function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<Settings>(() => {
    const stored = localStorage.getItem('settings');
    return stored ? JSON.parse(stored) : defaultSettings;
  });
  
  // Persist to localStorage on change
  useEffect(() => {
    localStorage.setItem('settings', JSON.stringify(settings));
  }, [settings]);
  
  const updateSettings = useCallback((updates: Partial<Settings>) => {
    setSettings(prev => ({ ...prev, ...updates }));
  }, []);
  
  const value = useMemo(
    () => ({ settings, updateSettings }),
    [settings, updateSettings]
  );
  
  return (
    <SettingsContext.Provider value={value}>
      {children}
    </SettingsContext.Provider>
  );
}
```

---

## Context with Reducers

### Complex State Management

```tsx
type State = {
  user: User | null;
  posts: Post[];
  loading: boolean;
  error: Error | null;
};

type Action =
  | { type: 'SET_USER'; payload: User }
  | { type: 'LOGOUT' }
  | { type: 'ADD_POST'; payload: Post }
  | { type: 'UPDATE_POST'; payload: { id: string; updates: Partial<Post> } }
  | { type: 'DELETE_POST'; payload: string }
  | { type: 'SET_LOADING'; payload: boolean }
  | { type: 'SET_ERROR'; payload: Error };

function appReducer(state: State, action: Action): State {
  switch (action.type) {
    case 'SET_USER':
      return { ...state, user: action.payload };
    
    case 'LOGOUT':
      return { ...state, user: null, posts: [] };
    
    case 'ADD_POST':
      return { ...state, posts: [...state.posts, action.payload] };
    
    case 'UPDATE_POST':
      return {
        ...state,
        posts: state.posts.map(post =>
          post.id === action.payload.id
            ? { ...post, ...action.payload.updates }
            : post
        )
      };
    
    case 'DELETE_POST':
      return {
        ...state,
        posts: state.posts.filter(post => post.id !== action.payload)
      };
    
    case 'SET_LOADING':
      return { ...state, loading: action.payload };
    
    case 'SET_ERROR':
      return { ...state, error: action.payload };
    
    default:
      return state;
  }
}

const StateContext = createContext<State | undefined>(undefined);
const DispatchContext = createContext<Dispatch<Action> | undefined>(undefined);

function AppProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(appReducer, {
    user: null,
    posts: [],
    loading: false,
    error: null
  });
  
  return (
    <StateContext.Provider value={state}>
      <DispatchContext.Provider value={dispatch}>
        {children}
      </DispatchContext.Provider>
    </StateContext.Provider>
  );
}

export function useAppState() {
  const context = useContext(StateContext);
  if (!context) throw new Error('useAppState must be used within AppProvider');
  return context;
}

export function useAppDispatch() {
  const context = useContext(DispatchContext);
  if (!context) throw new Error('useAppDispatch must be used within AppProvider');
  return context;
}

// Usage
function PostList() {
  const { posts } = useAppState();
  const dispatch = useAppDispatch();
  
  const handleDelete = (id: string) => {
    dispatch({ type: 'DELETE_POST', payload: id });
  };
  
  return (
    <ul>
      {posts.map(post => (
        <li key={post.id}>
          {post.title}
          <button onClick={() => handleDelete(post.id)}>Delete</button>
        </li>
      ))}
    </ul>
  );
}
```

---

## TypeScript Best Practices

### Strict Type Safety

```tsx
// Define types
interface User {
  id: string;
  name: string;
  email: string;
}

interface AuthContextType {
  user: User | null;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  isAuthenticated: boolean;
}

// Create context with undefined default
const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Provider with full type safety
function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  
  const login = async (email: string, password: string): Promise<void> => {
    const user = await loginAPI(email, password);
    setUser(user);
  };
  
  const logout = async (): Promise<void> => {
    await logoutAPI();
    setUser(null);
  };
  
  const value: AuthContextType = useMemo(
    () => ({
      user,
      login,
      logout,
      isAuthenticated: user !== null
    }),
    [user]
  );
  
  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

// Type-safe hook
function useAuth(): AuthContextType {
  const context = useContext(AuthContext);
  
  if (context === undefined) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  
  return context;
}

// Usage - fully typed
function Component() {
  const { user, login, logout, isAuthenticated } = useAuth();
  
  // TypeScript knows all types
  if (isAuthenticated) {
    console.log(user.name); // user is User, not null
  }
  
  return <button onClick={logout}>Logout</button>;
}
```

---

## Testing Context

### Testing Provider

```tsx
import { render, screen } from '@testing-library/react';
import { ThemeProvider, useTheme } from './ThemeContext';

function TestComponent() {
  const { theme, toggleTheme } = useTheme();
  
  return (
    <div>
      <span data-testid="theme">{theme}</span>
      <button onClick={toggleTheme}>Toggle</button>
    </div>
  );
}

describe('ThemeProvider', () => {
  it('provides theme context', () => {
    render(
      <ThemeProvider>
        <TestComponent />
      </ThemeProvider>
    );
    
    expect(screen.getByTestId('theme')).toHaveTextContent('light');
  });
  
  it('toggles theme', () => {
    render(
      <ThemeProvider>
        <TestComponent />
      </ThemeProvider>
    );
    
    const button = screen.getByText('Toggle');
    fireEvent.click(button);
    
    expect(screen.getByTestId('theme')).toHaveTextContent('dark');
  });
  
  it('throws error when used outside provider', () => {
    // Suppress console.error for this test
    const spy = jest.spyOn(console, 'error').mockImplementation();
    
    expect(() => {
      render(<TestComponent />);
    }).toThrow('useTheme must be used within ThemeProvider');
    
    spy.mockRestore();
  });
});
```

---

### Test Wrapper

```tsx
// Test utilities
function createWrapper(providers: Provider[]) {
  return ({ children }: { children: ReactNode }) => {
    return providers.reduceRight(
      (child, Provider) => <Provider>{child}</Provider>,
      children
    );
  };
}

// Usage in tests
const wrapper = createWrapper([AuthProvider, ThemeProvider]);

render(<Component />, { wrapper });
```

---

## Common Pitfalls

### Pitfall 1: Not Memoizing Value

```tsx
// ❌ Bad: New object every render
function BadProvider({ children }) {
  const [state, setState] = useState(initialState);
  
  return (
    <Context.Provider value={{ state, setState }}>
      {children}
    </Context.Provider>
  );
}

// ✅ Good: Memoized value
function GoodProvider({ children }) {
  const [state, setState] = useState(initialState);
  
  const value = useMemo(() => ({ state, setState }), [state]);
  
  return (
    <Context.Provider value={value}>
      {children}
    </Context.Provider>
  );
}
```

---

### Pitfall 2: Using Context for Everything

```tsx
// ❌ Bad: Context for local state
function Form() {
  return (
    <FormProvider> {/* Overkill for local form state */}
      <FormFields />
    </FormProvider>
  );
}

// ✅ Good: useState for local state
function Form() {
  const [formData, setFormData] = useState({});
  
  return <FormFields data={formData} onChange={setFormData} />;
}
```

---

### Pitfall 3: Large Context Values

```tsx
// ❌ Bad: Huge context with everything
const AppContext = createContext({
  user: null,
  posts: [],
  comments: [],
  settings: {},
  notifications: [],
  // ... 20 more properties
});

// All consumers re-render when ANY property changes!

// ✅ Good: Split into focused contexts
const UserContext = createContext(null);
const PostsContext = createContext([]);
const SettingsContext = createContext({});
```

---

## Production Patterns

### Pattern 1: Feature Flags

```tsx
interface FeatureFlags {
  newDashboard: boolean;
  betaFeatures: boolean;
  experimentalUI: boolean;
}

const FeatureFlagsContext = createContext<FeatureFlags | undefined>(undefined);

function FeatureFlagsProvider({ children }: { children: ReactNode }) {
  const [flags, setFlags] = useState<FeatureFlags>(() => {
    // Load from API or config
    return {
      newDashboard: false,
      betaFeatures: false,
      experimentalUI: false
    };
  });
  
  useEffect(() => {
    // Fetch flags from server
    fetchFeatureFlags().then(setFlags);
  }, []);
  
  return (
    <FeatureFlagsContext.Provider value={flags}>
      {children}
    </FeatureFlagsContext.Provider>
  );
}

function useFeatureFlags() {
  const context = useContext(FeatureFlagsContext);
  if (!context) throw new Error('useFeatureFlags must be used within FeatureFlagsProvider');
  return context;
}

// Usage
function Dashboard() {
  const { newDashboard } = useFeatureFlags();
  
  return newDashboard ? <NewDashboard /> : <OldDashboard />;
}
```

---

### Pattern 2: Toast Notifications

```tsx
interface Toast {
  id: string;
  message: string;
  type: 'success' | 'error' | 'info';
}

interface ToastContextType {
  toasts: Toast[];
  addToast: (message: string, type: Toast['type']) => void;
  removeToast: (id: string) => void;
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  
  const addToast = useCallback((message: string, type: Toast['type']) => {
    const id = nanoid();
    setToasts(prev => [...prev, { id, message, type }]);
    
    // Auto-remove after 3 seconds
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 3000);
  }, []);
  
  const removeToast = useCallback((id: string) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  }, []);
  
  const value = useMemo(
    () => ({ toasts, addToast, removeToast }),
    [toasts, addToast, removeToast]
  );
  
  return (
    <ToastContext.Provider value={value}>
      {children}
      <ToastContainer toasts={toasts} onRemove={removeToast} />
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) throw new Error('useToast must be used within ToastProvider');
  return context;
}

// Usage
function Component() {
  const { addToast } = useToast();
  
  const handleSave = async () => {
    try {
      await saveData();
      addToast('Saved successfully!', 'success');
    } catch (error) {
      addToast('Failed to save', 'error');
    }
  };
  
  return <button onClick={handleSave}>Save</button>;
}
```

---

### Pattern 3: Modal Manager

```tsx
interface Modal {
  id: string;
  component: ComponentType<any>;
  props?: any;
}

interface ModalContextType {
  openModal: (component: ComponentType<any>, props?: any) => string;
  closeModal: (id: string) => void;
  closeAll: () => void;
}

const ModalContext = createContext<ModalContextType | undefined>(undefined);

function ModalProvider({ children }: { children: ReactNode }) {
  const [modals, setModals] = useState<Modal[]>([]);
  
  const openModal = useCallback((component: ComponentType<any>, props?: any) => {
    const id = nanoid();
    setModals(prev => [...prev, { id, component, props }]);
    return id;
  }, []);
  
  const closeModal = useCallback((id: string) => {
    setModals(prev => prev.filter(m => m.id !== id));
  }, []);
  
  const closeAll = useCallback(() => {
    setModals([]);
  }, []);
  
  const value = useMemo(
    () => ({ openModal, closeModal, closeAll }),
    [openModal, closeModal, closeAll]
  );
  
  return (
    <ModalContext.Provider value={value}>
      {children}
      {modals.map(modal => {
        const Component = modal.component;
        return (
          <Component
            key={modal.id}
            {...modal.props}
            onClose={() => closeModal(modal.id)}
          />
        );
      })}
    </ModalContext.Provider>
  );
}

export function useModal() {
  const context = useContext(ModalContext);
  if (!context) throw new Error('useModal must be used within ModalProvider');
  return context;
}

// Usage
function Component() {
  const { openModal } = useModal();
  
  const handleOpenSettings = () => {
    openModal(SettingsModal, { userId: '123' });
  };
  
  return <button onClick={handleOpenSettings}>Settings</button>;
}
```

---

## Interview Questions

### Mid Level

**Q: What are the performance implications of using Context? How do you optimize it?**

✅ **Strong Answer**:
"Context can cause performance issues if not used carefully. Main problem: all consumers re-render when context value changes.

**Problem:**
```tsx
// ❌ Bad: New object every render
function Provider({ children }) {
  const [user, setUser] = useState(null);
  const [settings, setSettings] = useState({});
  
  // New object reference every render!
  const value = { user, setUser, settings, setSettings };
  
  return <Context.Provider value={value}>{children}</Context.Provider>;
}

// Every component using context re-renders on ANY change
```

**Optimizations:**

**1. Memoize context value:**
```tsx
const value = useMemo(
  () => ({ user, setUser, settings, setSettings }),
  [user, settings]
);
```

**2. Split contexts:**
```tsx
// Separate concerns
<UserContext.Provider value={user}>
  <SettingsContext.Provider value={settings}>
    {children}
  </SettingsContext.Provider>
</UserContext.Provider>

// Components only re-render when their context changes
```

**3. Separate state and dispatch:**
```tsx
<StateContext.Provider value={state}>
  <DispatchContext.Provider value={dispatch}>
    {children}
  </DispatchContext.Provider>
</StateContext.Provider>

// Components using only dispatch never re-render
```

**Real impact:**
App with 50 components using context:
- Before optimization: All 50 re-render on any change
- After splitting: Only 5-10 re-render per change
- 80% reduction in re-renders

**When to use Context:**
- Theme, i18n, auth (infrequent changes)
- Feature flags (read-only)
- Toast notifications (isolated updates)

**When NOT to use:**
- Frequently changing data
- Large lists/tables
- Real-time updates (use state management library instead)"

---

### Senior Level

**Q: Design a scalable Context architecture for a large application with multiple feature domains. How would you structure it for performance and maintainability?**

✅ **Strong Answer**:
"I'd build a domain-driven context architecture with performance optimization:

```tsx
// 1. Domain-specific contexts
// auth/context.tsx
interface AuthState {
  user: User | null;
  loading: boolean;
}

type AuthAction =
  | { type: 'LOGIN'; payload: User }
  | { type: 'LOGOUT' }
  | { type: 'SET_LOADING'; payload: boolean };

const AuthStateContext = createContext<AuthState | undefined>(undefined);
const AuthDispatchContext = createContext<Dispatch<AuthAction> | undefined>(undefined);

function authReducer(state: AuthState, action: AuthAction): AuthState {
  switch (action.type) {
    case 'LOGIN':
      return { user: action.payload, loading: false };
    case 'LOGOUT':
      return { user: null, loading: false };
    case 'SET_LOADING':
      return { ...state, loading: action.payload };
    default:
      return state;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(authReducer, {
    user: null,
    loading: true
  });
  
  // Initialize auth on mount
  useEffect(() => {
    initAuth().then(user => {
      dispatch({ type: user ? 'LOGIN' : 'LOGOUT', payload: user });
    });
  }, []);
  
  return (
    <AuthStateContext.Provider value={state}>
      <AuthDispatchContext.Provider value={dispatch}>
        {children}
      </AuthDispatchContext.Provider>
    </AuthStateContext.Provider>
  );
}

export function useAuthState() {
  const context = useContext(AuthStateContext);
  if (!context) throw new Error('useAuthState must be used within AuthProvider');
  return context;
}

export function useAuthDispatch() {
  const context = useContext(AuthDispatchContext);
  if (!context) throw new Error('useAuthDispatch must be used within AuthProvider');
  return context;
}

// 2. Feature-specific contexts
// notifications/context.tsx
export function NotificationsProvider({ children }) {
  // Isolated notification state
}

// theme/context.tsx
export function ThemeProvider({ children }) {
  // Theme state with persistence
}

// 3. Root provider composition
// providers/index.tsx
const providers = [
  AuthProvider,
  ThemeProvider,
  NotificationsProvider,
  FeatureFlagsProvider,
  I18nProvider
];

export function AppProviders({ children }: { children: ReactNode }) {
  return providers.reduceRight(
    (child, Provider) => <Provider>{child}</Provider>,
    children
  );
}

// 4. Selective context consumption
// hooks/useAuth.ts
export function useAuth() {
  const state = useAuthState();
  const dispatch = useAuthDispatch();
  
  // Memoized actions
  const login = useCallback(async (email: string, password: string) => {
    dispatch({ type: 'SET_LOADING', payload: true });
    try {
      const user = await loginAPI(email, password);
      dispatch({ type: 'LOGIN', payload: user });
    } catch (error) {
      dispatch({ type: 'SET_LOADING', payload: false });
      throw error;
    }
  }, [dispatch]);
  
  const logout = useCallback(async () => {
    await logoutAPI();
    dispatch({ type: 'LOGOUT' });
  }, [dispatch]);
  
  return {
    ...state,
    login,
    logout,
    isAuthenticated: state.user !== null
  };
}

// 5. Performance monitoring
function ContextPerformanceMonitor({ name, children }) {
  const renderCount = useRef(0);
  
  useEffect(() => {
    renderCount.current += 1;
    console.log(`${name} rendered ${renderCount.current} times`);
  });
  
  return <>{children}</>;
}

// Wrap providers in development
if (process.env.NODE_ENV === 'development') {
  <ContextPerformanceMonitor name="Auth">
    <AuthProvider>{children}</AuthProvider>
  </ContextPerformanceMonitor>
}
```

**Architecture benefits:**

1. **Domain isolation**: Each feature has own context
2. **Performance**: State/dispatch separation prevents re-renders
3. **Scalability**: Easy to add new domains
4. **Type safety**: Full TypeScript support
5. **Testability**: Each context tested independently
6. **Maintainability**: Clear boundaries

**Real implementation:**
SaaS with 15 feature domains:
- Auth, Theme, I18n, Notifications, Feature Flags
- User Preferences, Analytics, Permissions
- Shopping Cart, Checkout, Orders
- Admin Tools, Reports, Settings

**Performance metrics:**
- Average re-renders per action: 3-5 components
- Context overhead: <5ms per update
- Memory footprint: ~50KB for all contexts

**Trade-offs:**
- More providers (solved with composition helper)
- More hooks (but clearer API)
- Slightly more boilerplate (worth it for large apps)

This scales to 100+ components while maintaining performance."

---

## Summary

✅ **Context for global state** - Theme, auth, i18n  
✅ **Memoize context values** - Prevent unnecessary re-renders  
✅ **Split contexts** - Separate concerns for performance  
✅ **Separate state and dispatch** - Optimize re-renders  
✅ **Custom hooks** - Clean API for consumers  
✅ **TypeScript** - Full type safety  
✅ **Test providers** - Ensure correct behavior  
✅ **Avoid overuse** - Not for frequently changing data  

---

## Next Chapter

Continue to [Chapter 27: Forms - Controlled vs Uncontrolled](./27-forms.md)

---

**Chapter 25 Complete** ✅  
You now understand Context API production patterns at a senior engineer level.
