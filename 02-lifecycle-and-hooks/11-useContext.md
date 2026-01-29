# Chapter 11: useContext - Beyond Props

> "Context is not just global state. It's React's dependency injection system."

---

## Table of Contents
- [What Is Context Really?](#what-is-context-really)
- [Creating and Using Context](#creating-and-using-context)
- [Context Best Practices](#context-best-practices)
- [Context Anti-patterns](#context-anti-patterns)
- [Performance Problems](#performance-problems)
- [Multiple Contexts](#multiple-contexts)
- [Context Composition](#context-composition)
- [Context vs Redux](#context-vs-redux)
- [Production Patterns](#production-patterns)
- [Interview Questions](#interview-questions)
- [Practice Problems](#practice-problems)

---

## What Is Context Really?

### Academic Answer (Junior)
"Context lets you pass data without props drilling."

### Production Answer (Senior)

**Context is:**
1. **Dependency injection** for React components
2. **Not state management** - just a delivery mechanism
3. **For truly global/shared data** (theme, auth, locale)
4. **Has performance trade-offs** - all consumers re-render when value changes
5. **Complements state**, doesn't replace it

**Critical Insight**: Context solves props drilling, but creates different problems. Understanding when to use it vs alternatives is key.

---

## Creating and Using Context

### Basic Example

```tsx
import { createContext, useContext, useState } from 'react';

// 1. Create context
const ThemeContext = createContext<'light' | 'dark'>('light');

// 2. Provider component
function App() {
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  
  return (
    <ThemeContext.Provider value={theme}>
      <Toolbar />
      <button onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}>
        Toggle Theme
      </button>
    </ThemeContext.Provider>
  );
}

// 3. Consuming components
function Toolbar() {
  return <ThemedButton />;
}

function ThemedButton() {
  const theme = useContext(ThemeContext);
  return <button className={theme}>Themed Button</button>;
}
```

**No props drilling** - ThemedButton accesses theme directly, Toolbar doesn't need to pass it.

---

### Complete Context Pattern

```tsx
// UserContext.tsx
import { createContext, useContext, useState, ReactNode } from 'react';

interface User {
  id: number;
  name: string;
  email: string;
}

interface UserContextType {
  user: User | null;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  loading: boolean;
}

// 1. Create context with undefined default
const UserContext = createContext<UserContextType | undefined>(undefined);

// 2. Provider component
export function UserProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(false);
  
  const login = async (email: string, password: string) => {
    setLoading(true);
    try {
      const response = await fetch('/api/login', {
        method: 'POST',
        body: JSON.stringify({ email, password })
      });
      const userData = await response.json();
      setUser(userData);
    } finally {
      setLoading(false);
    }
  };
  
  const logout = () => {
    setUser(null);
  };
  
  const value = { user, login, logout, loading };
  
  return (
    <UserContext.Provider value={value}>
      {children}
    </UserContext.Provider>
  );
}

// 3. Custom hook with error checking
export function useUser() {
  const context = useContext(UserContext);
  if (context === undefined) {
    throw new Error('useUser must be used within UserProvider');
  }
  return context;
}

// Usage in App:
function App() {
  return (
    <UserProvider>
      <Dashboard />
    </UserProvider>
  );
}

// Usage in components:
function UserProfile() {
  const { user, logout } = useUser();
  
  if (!user) return <div>Not logged in</div>;
  
  return (
    <div>
      <h2>{user.name}</h2>
      <button onClick={logout}>Logout</button>
    </div>
  );
}
```

---

## Context Best Practices

### Practice 1: Always Use Custom Hook

```tsx
// ❌ Bad: Consumers must remember to check undefined
const context = useContext(ThemeContext);
if (!context) throw new Error('...');

// ✅ Good: Custom hook handles error
function useTheme() {
  const context = useContext(ThemeContext);
  if (context === undefined) {
    throw new Error('useTheme must be used within ThemeProvider');
  }
  return context;
}

// Clean usage:
const theme = useTheme();
```

---

### Practice 2: Separate Context Value from State

```tsx
// ❌ Bad: Value changes on every render
function Provider({ children }) {
  const [user, setUser] = useState(null);
  
  return (
    <UserContext.Provider value={{ user, setUser }}>
      {children}
    </UserContext.Provider>
  );
  // New object every render → all consumers re-render!
}

// ✅ Good: Memoize context value
function Provider({ children }) {
  const [user, setUser] = useState(null);
  
  const value = useMemo(
    () => ({ user, setUser }),
    [user]
  );
  
  return (
    <UserContext.Provider value={value}>
      {children}
    </UserContext.Provider>
  );
}
```

---

### Practice 3: Split Context by Update Frequency

```tsx
// ❌ Bad: Single context with different update rates
const AppContext = createContext({
  user: null,        // Changes rarely
  theme: 'light',    // Changes rarely
  notifications: []  // Changes frequently
});
// Every notification update re-renders ALL consumers!

// ✅ Good: Separate contexts
const UserContext = createContext(null);
const ThemeContext = createContext('light');
const NotificationsContext = createContext([]);

function App() {
  return (
    <UserProvider>
      <ThemeProvider>
        <NotificationsProvider>
          <AppContent />
        </NotificationsProvider>
      </ThemeProvider>
    </UserProvider>
  );
}
```

---

### Practice 4: Provide Default Values

```tsx
// ✅ Good: Meaningful defaults
const ThemeContext = createContext({
  theme: 'light' as const,
  toggleTheme: () => {
    console.warn('ThemeProvider not found');
  }
});

// Can use outside Provider (with defaults)
function Component() {
  const { theme } = useContext(ThemeContext);
  // theme = 'light' even without Provider
}
```

---

## Context Anti-patterns

### Anti-pattern 1: Context for Everything

```tsx
// ❌ Bad: Context for local state
const CountContext = createContext(0);

function Parent() {
  const [count, setCount] = useState(0);
  
  return (
    <CountContext.Provider value={count}>
      <Child />
    </CountContext.Provider>
  );
}

function Child() {
  const count = useContext(CountContext);
  return <div>{count}</div>;
}

// ✅ Good: Just pass props
function Parent() {
  const [count, setCount] = useState(0);
  return <Child count={count} />;
}

function Child({ count }) {
  return <div>{count}</div>;
}
```

**Use context only for truly global/widely-shared data.**

---

### Anti-pattern 2: Not Memoizing Context Value

```tsx
// ❌ Bad: New object every render
function Provider({ children }) {
  const [state, setState] = useState(initialState);
  
  return (
    <MyContext.Provider value={{ state, setState }}>
      {children}
    </MyContext.Provider>
  );
  // EVERY Provider re-render creates new value object
  // → ALL consumers re-render (even if state didn't change)
}

// ✅ Good: Memoized value
function Provider({ children }) {
  const [state, setState] = useState(initialState);
  
  const value = useMemo(
    () => ({ state, setState }),
    [state]
  );
  
  return (
    <MyContext.Provider value={value}>
      {children}
    </MyContext.Provider>
  );
}
```

---

### Anti-pattern 3: Context as State Manager

```tsx
// ❌ Bad: Complex state logic in context
function AppProvider({ children }) {
  const [users, setUsers] = useState([]);
  const [posts, setPosts] = useState([]);
  const [comments, setComments] = useState([]);
  const [filters, setFilters] = useState({});
  
  const addUser = (user) => { /* complex logic */ };
  const updatePost = (id, data) => { /* complex logic */ };
  const deleteComment = (id) => { /* complex logic */ };
  
  const value = {
    users, posts, comments, filters,
    addUser, updatePost, deleteComment,
    setFilters
    // 20+ more functions...
  };
  
  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

// ✅ Good: Use Redux/Zustand for complex state
import { create } from 'zustand';

const useStore = create((set) => ({
  users: [],
  posts: [],
  comments: [],
  addUser: (user) => set((state) => ({ users: [...state.users, user] })),
  // ... proper state management
}));
```

---

## Performance Problems

### Problem: All Consumers Re-render

```tsx
const AppContext = createContext();

function Provider({ children }) {
  const [user, setUser] = useState(null);
  const [theme, setTheme] = useState('light');
  
  const value = { user, theme, setUser, setTheme };
  
  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

function UserDisplay() {
  const { user } = useContext(AppContext);
  return <div>{user?.name}</div>;
}

function ThemeButton() {
  const { theme, setTheme } = useContext(AppContext);
  return <button onClick={() => setTheme('dark')}>Toggle</button>;
}

// Problem: setTheme('dark') updates context
// → UserDisplay re-renders even though it only uses user!
```

---

### Solution 1: Split Contexts

```tsx
const UserContext = createContext();
const ThemeContext = createContext();

function Provider({ children }) {
  const [user, setUser] = useState(null);
  const [theme, setTheme] = useState('light');
  
  const userValue = useMemo(() => ({ user, setUser }), [user]);
  const themeValue = useMemo(() => ({ theme, setTheme }), [theme]);
  
  return (
    <UserContext.Provider value={userValue}>
      <ThemeContext.Provider value={themeValue}>
        {children}
      </ThemeContext.Provider>
    </UserContext.Provider>
  );
}

function UserDisplay() {
  const { user } = useContext(UserContext);
  return <div>{user?.name}</div>;
  // Only re-renders when user changes
}

function ThemeButton() {
  const { theme, setTheme } = useContext(ThemeContext);
  return <button onClick={() => setTheme('dark')}>Toggle</button>;
  // Only re-renders when theme changes
}
```

---

### Solution 2: Selector Pattern

```tsx
// Custom hook with selector
function useAppContext<T>(selector: (value: AppContextType) => T): T {
  const context = useContext(AppContext);
  const [selectedValue, setSelectedValue] = useState(() => selector(context));
  
  useEffect(() => {
    setSelectedValue(selector(context));
  }, [context, selector]);
  
  return selectedValue;
}

// Usage: only re-renders when selected value changes
function UserDisplay() {
  const user = useAppContext(ctx => ctx.user);
  return <div>{user?.name}</div>;
}
```

**Note**: This is complex. Usually better to split contexts or use Redux/Zustand.

---

### Solution 3: React.memo with Context

```tsx
const ThemeContext = createContext('light');

// Component re-renders when theme changes
function ThemedButton() {
  const theme = useContext(ThemeContext);
  console.log('Rendered with theme:', theme);
  return <button className={theme}>Button</button>;
}

// Memoized - but still re-renders when theme changes!
// React.memo doesn't prevent context re-renders
const MemoizedButton = React.memo(ThemedButton);

// To avoid re-render, must not use context
const PlainButton = React.memo(({ theme }) => {
  console.log('Rendered with theme:', theme);
  return <button className={theme}>Button</button>;
});

function Parent() {
  const theme = useContext(ThemeContext);
  // Pass as prop instead of context
  return <PlainButton theme={theme} />;
}
```

**Key insight**: React.memo doesn't prevent context re-renders. Components using context always re-render when context changes.

---

## Multiple Contexts

### Composing Providers

```tsx
// providers.tsx
export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider>
      <AuthProvider>
        <NotificationsProvider>
          <SettingsProvider>
            {children}
          </SettingsProvider>
        </NotificationsProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}

// App.tsx
function App() {
  return (
    <AppProviders>
      <Router />
    </AppProviders>
  );
}
```

---

### Accessing Multiple Contexts

```tsx
function Dashboard() {
  const { user } = useAuth();
  const { theme } = useTheme();
  const { settings } = useSettings();
  
  return (
    <div className={theme}>
      <h1>Welcome, {user.name}</h1>
      <p>Language: {settings.language}</p>
    </div>
  );
}
```

---

## Context Composition

### Pattern: Context with Reducer

```tsx
// Types
type State = {
  count: number;
  loading: boolean;
};

type Action =
  | { type: 'increment' }
  | { type: 'decrement' }
  | { type: 'setLoading'; payload: boolean };

// Reducer
function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'increment':
      return { ...state, count: state.count + 1 };
    case 'decrement':
      return { ...state, count: state.count - 1 };
    case 'setLoading':
      return { ...state, loading: action.payload };
    default:
      return state;
  }
}

// Context
const StateContext = createContext<State | undefined>(undefined);
const DispatchContext = createContext<Dispatch<Action> | undefined>(undefined);

// Provider
function CounterProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, { count: 0, loading: false });
  
  return (
    <StateContext.Provider value={state}>
      <DispatchContext.Provider value={dispatch}>
        {children}
      </DispatchContext.Provider>
    </StateContext.Provider>
  );
}

// Hooks
function useState() {
  const context = useContext(StateContext);
  if (!context) throw new Error('useState must be used within CounterProvider');
  return context;
}

function useDispatch() {
  const context = useContext(DispatchContext);
  if (!context) throw new Error('useDispatch must be used within CounterProvider');
  return context;
}

// Usage
function Counter() {
  const { count, loading } = useState();
  const dispatch = useDispatch();
  
  return (
    <div>
      <p>Count: {count}</p>
      <button onClick={() => dispatch({ type: 'increment' })}>+</button>
      <button onClick={() => dispatch({ type: 'decrement' })}>-</button>
    </div>
  );
}
```

**Benefits:**
- Separate state and dispatch contexts
- Components using only dispatch don't re-render when state changes
- Clean separation of concerns

---

## Context vs Redux

### When to Use Context

✅ **Use Context when:**
- Truly global data (theme, auth, locale)
- Data doesn't change often
- Simple state (no complex updates)
- Small to medium apps
- Dependency injection patterns

Examples:
```tsx
<ThemeProvider>
<AuthProvider>
<LocaleProvider>
<FeatureFlagsProvider>
```

---

### When to Use Redux

✅ **Use Redux when:**
- Complex state updates
- Need time-travel debugging
- Many interconnected state slices
- Middleware needed (logging, persistence)
- Large team needs predictable patterns

Examples:
```tsx
// E-commerce app
store: {
  cart: { items, total },
  products: { byId, filters },
  user: { data, preferences },
  orders: { pending, history }
}
```

---

### Comparison

| Feature | Context | Redux |
|---------|---------|-------|
| **Setup** | Simple | More boilerplate |
| **Performance** | Re-renders all consumers | Selector-based (fine-grained) |
| **DevTools** | Basic | Excellent (time-travel) |
| **Middleware** | No | Yes |
| **Learning curve** | Low | Medium |
| **Best for** | Global config | Complex state |

**In production**: I use both. Context for theme/auth/locale, Redux for app state.

---

## Production Patterns

### Pattern 1: Auth Context

```tsx
// auth-context.tsx
interface AuthContextType {
  user: User | null;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  loading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(() => {
    // Initialize from localStorage
    const saved = localStorage.getItem('user');
    return saved ? JSON.parse(saved) : null;
  });
  const [loading, setLoading] = useState(false);
  
  const login = async (email: string, password: string) => {
    setLoading(true);
    try {
      const response = await fetch('/api/login', {
        method: 'POST',
        body: JSON.stringify({ email, password })
      });
      const userData = await response.json();
      setUser(userData);
      localStorage.setItem('user', JSON.stringify(userData));
    } finally {
      setLoading(false);
    }
  };
  
  const logout = () => {
    setUser(null);
    localStorage.removeItem('user');
  };
  
  const value = useMemo(
    () => ({ user, login, logout, loading }),
    [user, loading]
  );
  
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
}

// Protected Route
function ProtectedRoute({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  
  if (loading) return <Spinner />;
  if (!user) return <Navigate to="/login" />;
  
  return <>{children}</>;
}
```

---

### Pattern 2: Theme Context with System Preference

```tsx
type Theme = 'light' | 'dark' | 'system';

const ThemeContext = createContext<{
  theme: Theme;
  actualTheme: 'light' | 'dark';
  setTheme: (theme: Theme) => void;
} | undefined>(undefined);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<Theme>(() => {
    return (localStorage.getItem('theme') as Theme) || 'system';
  });
  
  // Get system preference
  const systemTheme = useMediaQuery('(prefers-color-scheme: dark)') ? 'dark' : 'light';
  
  // Actual theme to use
  const actualTheme = theme === 'system' ? systemTheme : theme;
  
  const setTheme = (newTheme: Theme) => {
    setThemeState(newTheme);
    localStorage.setItem('theme', newTheme);
  };
  
  // Apply theme to document
  useEffect(() => {
    document.documentElement.classList.toggle('dark', actualTheme === 'dark');
  }, [actualTheme]);
  
  const value = useMemo(
    () => ({ theme, actualTheme, setTheme }),
    [theme, actualTheme]
  );
  
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState(() => window.matchMedia(query).matches);
  
  useEffect(() => {
    const media = window.matchMedia(query);
    setMatches(media.matches);
    
    const listener = () => setMatches(media.matches);
    media.addEventListener('change', listener);
    return () => media.removeEventListener('change', listener);
  }, [query]);
  
  return matches;
}
```

---

### Pattern 3: Feature Flags Context

```tsx
interface FeatureFlags {
  newUI: boolean;
  darkMode: boolean;
  betaFeatures: boolean;
}

const FeatureFlagsContext = createContext<FeatureFlags>({
  newUI: false,
  darkMode: false,
  betaFeatures: false
});

export function FeatureFlagsProvider({ children }: { children: ReactNode }) {
  const [flags, setFlags] = useState<FeatureFlags>({
    newUI: false,
    darkMode: false,
    betaFeatures: false
  });
  
  useEffect(() => {
    // Fetch flags from API
    fetch('/api/feature-flags')
      .then(r => r.json())
      .then(setFlags);
  }, []);
  
  return (
    <FeatureFlagsContext.Provider value={flags}>
      {children}
    </FeatureFlagsContext.Provider>
  );
}

export function useFeatureFlag(flag: keyof FeatureFlags): boolean {
  const flags = useContext(FeatureFlagsContext);
  return flags[flag];
}

// Usage
function Dashboard() {
  const newUIEnabled = useFeatureFlag('newUI');
  
  return newUIEnabled ? <NewDashboard /> : <OldDashboard />;
}
```

---

## Interview Questions

### Junior Level

**Q: What is React Context and when should you use it?**

✅ **Strong Answer**:
"Context is React's way to pass data through the component tree without manually passing props at every level.

**Use Context for:**
- Global data that many components need (theme, auth, locale)
- Data that doesn't change frequently
- Avoiding props drilling through many layers

**Example:**
```tsx
// Without Context: Props drilling
<App user={user}>
  <Dashboard user={user}>
    <Sidebar user={user}>
      <UserMenu user={user} />
    </Sidebar>
  </Dashboard>
</App>

// With Context: Direct access
<UserProvider user={user}>
  <App />
</UserProvider>

function UserMenu() {
  const user = useContext(UserContext); // Direct access
}
```

**When NOT to use:**
- Local component state
- Frequently changing data (performance issues)
- As primary state management (use Redux/Zustand instead)

In production, I use Context for theme, authentication, and feature flags - things that are truly global and don't change often."

---

**Q: How do you create and use a Context?**

✅ **Strong Answer**:
"Three steps: Create, Provide, Consume.

**1. Create Context:**
```tsx
const ThemeContext = createContext('light');
```

**2. Provide value:**
```tsx
function App() {
  const [theme, setTheme] = useState('light');
  
  return (
    <ThemeContext.Provider value={theme}>
      <Dashboard />
    </ThemeContext.Provider>
  );
}
```

**3. Consume with useContext:**
```tsx
function ThemedButton() {
  const theme = useContext(ThemeContext);
  return <button className={theme}>Button</button>;
}
```

**Best practice: Custom hook**
```tsx
function useTheme() {
  const context = useContext(ThemeContext);
  if (context === undefined) {
    throw new Error('useTheme must be used within ThemeProvider');
  }
  return context;
}

// Usage
const theme = useTheme(); // Cleaner, with error checking
```

This pattern prevents using context outside Provider and gives better error messages."

---

### Mid Level

**Q: What are the performance implications of Context? How do you optimize it?**

✅ **Strong Answer**:
"Context has a critical performance issue: **all consumers re-render when context value changes**, regardless of what part of the value they use.

**Problem:**
```tsx
const AppContext = createContext();

function Provider({ children }) {
  const [user, setUser] = useState(null);
  const [theme, setTheme] = useState('light');
  
  const value = { user, theme, setUser, setTheme };
  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

function UserDisplay() {
  const { user } = useContext(AppContext);
  return <div>{user?.name}</div>;
}

function ThemeButton() {
  const { setTheme } = useContext(AppContext);
  return <button onClick={() => setTheme('dark')}>Toggle</button>;
}

// Clicking ThemeButton re-renders UserDisplay!
// Even though UserDisplay doesn't use theme
```

**Optimizations:**

**1. Split Contexts:**
```tsx
const UserContext = createContext();
const ThemeContext = createContext();

// Separate providers - UserDisplay only subscribes to UserContext
```

**2. Memoize Context Value:**
```tsx
function Provider({ children }) {
  const [user, setUser] = useState(null);
  
  const value = useMemo(
    () => ({ user, setUser }),
    [user]
  );
  // Stable reference unless user actually changes
  
  return <UserContext.Provider value={value}>{children}</UserContext.Provider>;
}
```

**3. Split State and Dispatch:**
```tsx
const StateContext = createContext();
const DispatchContext = createContext();

// Components using only dispatch don't re-render when state changes
```

**4. Use Redux/Zustand for complex state:**
These have built-in selector optimizations that Context lacks.

In production, I've seen apps where every keystroke in one input re-rendered 50+ components because they all used the same context. Splitting contexts reduced renders by 90%."

---

### Senior Level

**Q: Compare Context API with Redux. When would you choose each?**

✅ **Strong Answer**:
"Context and Redux solve different problems, though they overlap.

**Context API:**
- **Purpose**: Dependency injection, avoid props drilling
- **Best for**: Truly global, rarely-changing data
- **Performance**: Re-renders all consumers on any change
- **Complexity**: Low - built into React
- **DevTools**: Basic
- **Use cases**: Theme, auth status, locale, feature flags

**Redux:**
- **Purpose**: Predictable state management
- **Best for**: Complex, frequently-updating app state
- **Performance**: Selector-based (fine-grained subscriptions)
- **Complexity**: Medium - separate library
- **DevTools**: Excellent (time-travel, action history)
- **Use cases**: E-commerce cart, form data, normalized data

**Real architecture I use:**

```tsx
// Context for global config
<ThemeProvider>
  <AuthProvider>
    <LocaleProvider>
      {/* Redux for app state */}
      <ReduxProvider store={store}>
        <App />
      </ReduxProvider>
    </LocaleProvider>
  </AuthProvider>
</ThemeProvider>

// Context: theme, auth, locale (change rarely)
// Redux: products, cart, filters (change often, complex logic)
```

**When Context fails:**

I worked on dashboard where Context held entire app state (users, posts, analytics). Performance died:
- Every API update re-rendered entire app
- No way to subscribe to specific data slices
- DevTools couldn't help debug

Migrated to Redux Toolkit:
- Selective subscriptions (users component only re-renders when users change)
- DevTools showed exactly which action caused issues
- Middleware for API calls, logging, persistence
- Performance improved 10x

**Decision matrix:**

| Requirement | Solution |
|-------------|----------|
| Global config (theme, locale) | Context |
| Auth state | Context (simple) or Redux (with refresh tokens) |
| Form state | Local state or React Hook Form |
| Server data | React Query/SWR |
| Complex app state | Redux Toolkit |
| Simple app state | Zustand |

**Key insight**: Context is not a state management library. It's a dependency injection mechanism. For true state management with performance, DevTools, middleware - use Redux or modern alternatives."

---

## Practice Problems

### Problem 1: Create Auth Context

Build a complete authentication context with login, logout, and protected routes.

### Problem 2: Optimize This Context

Fix performance issues:
```tsx
function AppProvider({ children }) {
  const [user, setUser] = useState(null);
  const [settings, setSettings] = useState({});
  const [notifications, setNotifications] = useState([]);
  
  return (
    <AppContext.Provider value={{ user, settings, notifications, setUser, setSettings, setNotifications }}>
      {children}
    </AppContext.Provider>
  );
}
```

### Problem 3: Multi-Language Support

Implement i18n context with language switching and translation function.

---

## Summary

✅ **Context avoids props drilling** - direct access to data  
✅ **Not state management** - just delivery mechanism  
✅ **All consumers re-render** when value changes  
✅ **Memoize context value** to prevent unnecessary re-renders  
✅ **Split contexts** by concern and update frequency  
✅ **Custom hooks** for cleaner API and error checking  
✅ **Use for global config** (theme, auth, locale)  
✅ **Use Redux for complex state** with many updates  

---

## Next Chapter

Continue to [Chapter 12: useReducer - Complex State Logic](./12-useReducer.md)

---

**Chapter 11 Complete** ✅  
You now understand useContext at a production engineer level.
