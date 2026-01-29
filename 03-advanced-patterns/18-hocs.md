# Chapter 18: Higher-Order Components (HOCs)

> "HOCs are the decorator pattern for React. They wrap components to add behavior."

---

## Table of Contents
- [What Are HOCs?](#what-are-hocs)
- [Basic HOC Pattern](#basic-hoc-pattern)
- [Common HOC Use Cases](#common-hoc-use-cases)
- [HOC Best Practices](#hoc-best-practices)
- [HOC Problems & Solutions](#hoc-problems--solutions)
- [HOCs vs Hooks](#hocs-vs-hooks)
- [Real Production Examples](#real-production-examples)
- [Interview Questions](#interview-questions)

---

## What Are HOCs?

**Higher-Order Component** = Function that takes a component and returns a new component with added functionality.

```tsx
// HOC signature
function withFeature(Component) {
  return function EnhancedComponent(props) {
    // Add behavior
    return <Component {...props} />;
  };
}

// Usage
const EnhancedButton = withFeature(Button);
```

**Pattern origin**: Higher-order functions in functional programming

```js
// Higher-order function
function withLogging(fn) {
  return function(...args) {
    console.log('Called with:', args);
    return fn(...args);
  };
}

const add = (a, b) => a + b;
const addWithLogging = withLogging(add);
addWithLogging(2, 3); // Logs then returns 5
```

---

## Basic HOC Pattern

### Simple HOC

```tsx
function withLoadingSpinner<P extends object>(
  Component: ComponentType<P>
) {
  return function WithLoadingSpinner(props: P & { loading?: boolean }) {
    const { loading, ...rest } = props;
    
    if (loading) {
      return <Spinner />;
    }
    
    return <Component {...(rest as P)} />;
  };
}

// Usage
function UserProfile({ user }) {
  return <div>{user.name}</div>;
}

const UserProfileWithLoading = withLoadingSpinner(UserProfile);

// Use enhanced component
<UserProfileWithLoading user={user} loading={isLoading} />
```

---

### HOC with State

```tsx
function withToggle<P extends object>(
  Component: ComponentType<P & { isOpen: boolean; toggle: () => void }>
) {
  return function WithToggle(props: P) {
    const [isOpen, setIsOpen] = useState(false);
    
    const toggle = () => setIsOpen(prev => !prev);
    
    return <Component {...props} isOpen={isOpen} toggle={toggle} />;
  };
}

// Usage
function Dropdown({ isOpen, toggle, items }) {
  return (
    <div>
      <button onClick={toggle}>Toggle</button>
      {isOpen && (
        <ul>
          {items.map(item => <li key={item}>{item}</li>)}
        </ul>
      )}
    </div>
  );
}

const DropdownWithToggle = withToggle(Dropdown);

<DropdownWithToggle items={['A', 'B', 'C']} />
```

---

## Common HOC Use Cases

### 1. Authentication

```tsx
function withAuth<P extends object>(
  Component: ComponentType<P>
) {
  return function WithAuth(props: P) {
    const { user, loading } = useAuth();
    
    if (loading) return <Spinner />;
    
    if (!user) {
      return <Navigate to="/login" />;
    }
    
    return <Component {...props} user={user} />;
  };
}

// Protect routes
const ProtectedDashboard = withAuth(Dashboard);
const ProtectedSettings = withAuth(Settings);

// Usage
<Route path="/dashboard" element={<ProtectedDashboard />} />
<Route path="/settings" element={<ProtectedSettings />} />
```

---

### 2. Data Fetching

```tsx
function withData<P extends object, T>(
  Component: ComponentType<P & { data: T }>,
  fetchData: () => Promise<T>
) {
  return function WithData(props: P) {
    const [data, setData] = useState<T | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<Error | null>(null);
    
    useEffect(() => {
      fetchData()
        .then(setData)
        .catch(setError)
        .finally(() => setLoading(false));
    }, []);
    
    if (loading) return <Spinner />;
    if (error) return <Error error={error} />;
    if (!data) return null;
    
    return <Component {...props} data={data} />;
  };
}

// Usage
function UserList({ data }: { data: User[] }) {
  return (
    <ul>
      {data.map(user => <li key={user.id}>{user.name}</li>)}
    </ul>
  );
}

const UserListWithData = withData(
  UserList,
  () => fetch('/api/users').then(r => r.json())
);

<UserListWithData />
```

---

### 3. Analytics Tracking

```tsx
function withTracking<P extends object>(
  Component: ComponentType<P>,
  eventName: string
) {
  return function WithTracking(props: P) {
    useEffect(() => {
      trackPageView(eventName);
    }, []);
    
    return <Component {...props} />;
  };
}

// Track page views automatically
const DashboardWithTracking = withTracking(Dashboard, 'dashboard_view');
const ProfileWithTracking = withTracking(Profile, 'profile_view');
```

---

### 4. Error Boundary

```tsx
function withErrorBoundary<P extends object>(
  Component: ComponentType<P>,
  FallbackComponent: ComponentType<{ error: Error }>
) {
  return class WithErrorBoundary extends React.Component<P, { error: Error | null }> {
    state = { error: null };
    
    static getDerivedStateFromError(error: Error) {
      return { error };
    }
    
    componentDidCatch(error: Error, errorInfo: ErrorInfo) {
      console.error('Error caught:', error, errorInfo);
    }
    
    render() {
      if (this.state.error) {
        return <FallbackComponent error={this.state.error} />;
      }
      
      return <Component {...this.props} />;
    }
  };
}

// Usage
const SafeDashboard = withErrorBoundary(
  Dashboard,
  ({ error }) => <div>Error: {error.message}</div>
);
```

---

### 5. Performance Monitoring

```tsx
function withPerformance<P extends object>(
  Component: ComponentType<P>,
  componentName: string
) {
  return function WithPerformance(props: P) {
    useEffect(() => {
      const start = performance.now();
      
      return () => {
        const end = performance.now();
        console.log(`${componentName} render time: ${end - start}ms`);
      };
    });
    
    return <Component {...props} />;
  };
}

const MonitoredDashboard = withPerformance(Dashboard, 'Dashboard');
```

---

## HOC Best Practices

### 1. Pass Through Props

```tsx
// ❌ Bad: Doesn't pass original props
function withBad(Component) {
  return function Enhanced(props) {
    return <Component loading={true} />;
    // Original props lost!
  };
}

// ✅ Good: Spreads all props
function withGood(Component) {
  return function Enhanced(props) {
    return <Component {...props} loading={true} />;
  };
}
```

---

### 2. Don't Mutate Original Component

```tsx
// ❌ Bad: Mutates original
function withBad(Component) {
  Component.prototype.extra = function() { };
  return Component;
}

// ✅ Good: Returns new component
function withGood(Component) {
  return function Enhanced(props) {
    return <Component {...props} />;
  };
}
```

---

### 3. Display Name for DevTools

```tsx
function withFeature(Component) {
  function WithFeature(props) {
    return <Component {...props} />;
  }
  
  // Set display name for debugging
  WithFeature.displayName = `withFeature(${Component.displayName || Component.name || 'Component'})`;
  
  return WithFeature;
}

// DevTools shows: withFeature(Button) instead of WithFeature
```

---

### 4. Hoist Static Methods

```tsx
import hoistNonReactStatics from 'hoist-non-react-statics';

function withFeature(Component) {
  function WithFeature(props) {
    return <Component {...props} />;
  }
  
  // Copy static methods
  hoistNonReactStatics(WithFeature, Component);
  
  return WithFeature;
}

// Example with static method
class Button extends React.Component {
  static defaultColor = 'blue';
  
  render() {
    return <button>{this.props.children}</button>;
  }
}

const EnhancedButton = withFeature(Button);
console.log(EnhancedButton.defaultColor); // 'blue' (preserved)
```

---

### 5. Forward Refs

```tsx
function withFeature(Component) {
  function WithFeature(props, ref) {
    return <Component {...props} ref={ref} />;
  }
  
  // Enable ref forwarding
  return React.forwardRef(WithFeature);
}

// Usage
const EnhancedInput = withFeature(Input);
const inputRef = useRef();
<EnhancedInput ref={inputRef} />
```

---

## HOC Problems & Solutions

### Problem 1: Wrapper Hell

```tsx
// ❌ Bad: Multiple HOCs create wrapper hell
const EnhancedComponent = 
  withAuth(
    withData(
      withTracking(
        withLoading(
          Component
        )
      )
    )
  );

// ✅ Solution: Compose HOCs
function compose(...hocs) {
  return hocs.reduce((acc, hoc) => hoc(acc));
}

const enhance = compose(
  withAuth,
  withData,
  withTracking,
  withLoading
);

const EnhancedComponent = enhance(Component);
```

---

### Problem 2: Props Naming Collisions

```tsx
// ❌ Bad: Multiple HOCs inject same prop name
const withUser = (Component) => {
  return (props) => {
    const data = useUser(); // Name: "data"
    return <Component {...props} data={data} />;
  };
};

const withPosts = (Component) => {
  return (props) => {
    const data = usePosts(); // Same name: "data" - collision!
    return <Component {...props} data={data} />;
  };
};

// ✅ Solution: Namespace props
const withUser = (Component) => {
  return (props) => {
    const user = useUser();
    return <Component {...props} user={user} />;
  };
};

const withPosts = (Component) => {
  return (props) => {
    const posts = usePosts();
    return <Component {...props} posts={posts} />;
  };
};
```

---

### Problem 3: HOCs in Render

```tsx
// ❌ Bad: Creates new component every render
function Parent() {
  const EnhancedChild = withFeature(Child); // New component!
  return <EnhancedChild />;
  // Child remounts on every Parent render
}

// ✅ Solution: Create outside render
const EnhancedChild = withFeature(Child);

function Parent() {
  return <EnhancedChild />;
}
```

---

## HOCs vs Hooks

### Same Problem, Different Solutions

```tsx
// HOC approach
function withWindowSize(Component) {
  return function WithWindowSize(props) {
    const [size, setSize] = useState({
      width: window.innerWidth,
      height: window.innerHeight
    });
    
    useEffect(() => {
      const handleResize = () => {
        setSize({ width: window.innerWidth, height: window.innerHeight });
      };
      
      window.addEventListener('resize', handleResize);
      return () => window.removeEventListener('resize', handleResize);
    }, []);
    
    return <Component {...props} windowSize={size} />;
  };
}

const ResponsiveComponent = withWindowSize(Component);

// Hook approach
function useWindowSize() {
  const [size, setSize] = useState({
    width: window.innerWidth,
    height: window.innerHeight
  });
  
  useEffect(() => {
    const handleResize = () => {
      setSize({ width: window.innerWidth, height: window.innerHeight });
    };
    
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);
  
  return size;
}

function Component() {
  const windowSize = useWindowSize();
  return <div>{windowSize.width}</div>;
}
```

---

### When to Use Each

**Use Hooks when:**
- ✅ Modern React (16.8+)
- ✅ Need composition flexibility
- ✅ Simpler mental model
- ✅ Better TypeScript support
- ✅ Avoid wrapper hell

**Use HOCs when:**
- ✅ Need to wrap for entire component tree
- ✅ Class components (pre-hooks)
- ✅ Third-party libraries require them
- ✅ Error boundaries (hooks can't replace yet)

**Modern approach**: Prefer hooks, use HOCs sparingly

---

## Real Production Examples

### Example 1: Route Protection

```tsx
interface WithAuthOptions {
  requiredRole?: string;
  redirectTo?: string;
}

function withAuth<P extends object>(
  Component: ComponentType<P>,
  options: WithAuthOptions = {}
) {
  return function WithAuth(props: P) {
    const { user, loading } = useAuth();
    const navigate = useNavigate();
    
    useEffect(() => {
      if (!loading && !user) {
        navigate(options.redirectTo || '/login');
      }
      
      if (!loading && user && options.requiredRole) {
        if (!user.roles.includes(options.requiredRole)) {
          navigate('/unauthorized');
        }
      }
    }, [user, loading, navigate]);
    
    if (loading) return <Spinner />;
    if (!user) return null;
    
    return <Component {...props} />;
  };
}

// Usage
const AdminDashboard = withAuth(Dashboard, { requiredRole: 'admin' });
const UserProfile = withAuth(Profile);
```

---

### Example 2: API Data Provider

```tsx
interface WithAPIOptions<T> {
  url: string;
  transform?: (data: any) => T;
  pollInterval?: number;
}

function withAPI<P extends object, T>(
  Component: ComponentType<P & { data: T; refetch: () => void }>,
  options: WithAPIOptions<T>
) {
  return function WithAPI(props: P) {
    const [data, setData] = useState<T | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<Error | null>(null);
    
    const fetchData = useCallback(async () => {
      try {
        const response = await fetch(options.url);
        const json = await response.json();
        const transformed = options.transform ? options.transform(json) : json;
        setData(transformed);
        setError(null);
      } catch (err) {
        setError(err as Error);
      } finally {
        setLoading(false);
      }
    }, [options.url]);
    
    useEffect(() => {
      fetchData();
      
      if (options.pollInterval) {
        const interval = setInterval(fetchData, options.pollInterval);
        return () => clearInterval(interval);
      }
    }, [fetchData, options.pollInterval]);
    
    if (loading) return <Spinner />;
    if (error) return <Error error={error} />;
    if (!data) return null;
    
    return <Component {...props} data={data} refetch={fetchData} />;
  };
}

// Usage
const UserDashboard = withAPI(Dashboard, {
  url: '/api/dashboard',
  pollInterval: 30000, // Refresh every 30s
  transform: (data) => ({
    ...data,
    formattedDate: new Date(data.timestamp).toLocaleDateString()
  })
});
```

---

### Example 3: Theme Provider

```tsx
function withTheme<P extends object>(
  Component: ComponentType<P & { theme: Theme }>
) {
  return function WithTheme(props: P) {
    const theme = useContext(ThemeContext);
    
    if (!theme) {
      throw new Error('withTheme must be used within ThemeProvider');
    }
    
    return <Component {...props} theme={theme} />;
  };
}

// Usage - injects theme automatically
function Button({ theme, children }) {
  return (
    <button style={{ background: theme.primary }}>
      {children}
    </button>
  );
}

const ThemedButton = withTheme(Button);
```

---

## Interview Questions

### Mid Level

**Q: What is a Higher-Order Component? When would you use one?**

✅ **Strong Answer**:
"A Higher-Order Component (HOC) is a function that takes a component and returns a new component with added functionality.

**Pattern:**
```tsx
function withFeature(Component) {
  return function Enhanced(props) {
    // Add behavior
    return <Component {...props} additionalProp={value} />;
  };
}

const EnhancedComponent = withFeature(BaseComponent);
```

**Common use cases:**

**1. Authentication:**
```tsx
const ProtectedPage = withAuth(Dashboard);
// Automatically redirects if not logged in
```

**2. Data fetching:**
```tsx
const UserListWithData = withData(UserList, fetchUsers);
// Handles loading, error, data states
```

**3. Feature flagging:**
```tsx
const ConditionalFeature = withFeatureFlag(NewFeature, 'new-ui');
// Only renders if flag is enabled
```

**Benefits:**
- Reuse logic across components
- Separate concerns (auth logic separate from UI)
- Compose multiple HOCs

**Modern alternative: Hooks**

Today I'd use hooks instead:
```tsx
// Instead of HOC:
const Enhanced = withAuth(Component);

// Use hook:
function Component() {
  const { user } = useAuth();
  if (!user) return <Redirect />;
  // Render
}
```

Hooks are simpler and avoid wrapper hell. I only use HOCs for error boundaries (no hook alternative) or when wrapping entire trees."

---

### Senior Level

**Q: Compare HOCs with hooks and render props. What are the trade-offs? When would you choose each?**

✅ **Strong Answer**:
"Three patterns for reusable logic - each with trade-offs:

**1. HOCs (Higher-Order Components)**
```tsx
const Enhanced = withAuth(Component);

// Pros:
// - Wraps entire component
// - Props automatically injected
// - Good for cross-cutting concerns

// Cons:
// - Wrapper hell with multiple HOCs
// - Props naming collisions
// - Indirection (hard to trace where props come from)
```

**2. Render Props**
```tsx
<DataFetcher url="/api/data">
  {({ data, loading }) => (
    loading ? <Spinner /> : <Component data={data} />
  )}
</DataFetcher>

// Pros:
// - Explicit data flow
// - No naming collisions
// - Flexible - control rendering

// Cons:
// - Callback hell (deep nesting)
// - More verbose
// - Harder to compose
```

**3. Hooks (Modern approach)**
```tsx
function Component() {
  const { data, loading } = useFetch('/api/data');
  // Use data
}

// Pros:
// - Clean, composable
// - No extra components
// - Best TypeScript support
// - Standard React pattern

// Cons:
// - Only in function components
// - Can't wrap error boundaries
```

**Decision matrix:**

| Scenario | Choose |
|----------|--------|
| Reusable logic | Hook |
| Error boundary | HOC (no hook alternative) |
| Legacy class components | HOC or Render Props |
| Third-party library requires it | HOC |
| Need explicit control flow | Render Props |
| Modern codebase | Hook (99% of time) |

**Real evolution I led:**

Migrated 200+ components from HOCs to hooks:
- **Before:** withAuth + withData + withTheme = 3 wrapper layers
- **After:** useAuth() + useFetch() + useTheme() = direct calls

**Results:**
- 40% less code
- 3x faster type checking (TypeScript)
- Easier debugging (no wrapper indirection)
- Better composition

**When I still use HOCs:**
1. Error boundaries (withErrorBoundary) - no hook alternative
2. Entire route protection (withAuth wrapping route configs)
3. Analytics (withTracking for automatic page view tracking)

Everything else moved to hooks."

---

## Summary

✅ **HOC = Function that wraps component** with added behavior  
✅ **Use for cross-cutting concerns** (auth, logging, data)  
✅ **Always pass through props** with spread  
✅ **Set display names** for debugging  
✅ **Forward refs** when needed  
✅ **Compose HOCs** to avoid wrapper hell  
✅ **Prefer hooks in modern React** - simpler and more flexible  
✅ **Still useful for error boundaries** and entire tree wrapping  

---

## Next Chapter

Continue to [Chapter 19: Render Props Pattern](./19-render-props.md)

---

**Chapter 18 Complete** ✅  
You now understand Higher-Order Components at a production engineer level.
