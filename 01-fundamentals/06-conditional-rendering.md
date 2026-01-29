# Chapter 6: Conditional Rendering

> "Conditional rendering is about showing the right thing at the right time. Mastering it means writing clean, readable code."

---

## Table of Contents
- [Conditional Rendering Basics](#conditional-rendering-basics)
- [All Conditional Patterns](#all-conditional-patterns)
- [Best Practices](#best-practices)
- [Anti-patterns](#anti-patterns)
- [Performance Considerations](#performance-considerations)
- [Complex Conditionals](#complex-conditionals)
- [Common Mistakes](#common-mistakes)
- [Production Patterns](#production-patterns)
- [Interview Questions](#interview-questions)
- [Practice Problems](#practice-problems)

---

## Conditional Rendering Basics

### The Concept

Conditional rendering means displaying different UI based on state, props, or other conditions.

```jsx
function Greeting({ isLoggedIn }) {
  if (isLoggedIn) {
    return <UserGreeting />;
  }
  return <GuestGreeting />;
}
```

**Key insight**: Components can return different JSX based on conditions, or return `null` to render nothing.

---

## All Conditional Patterns

### Pattern 1: If-Else Statements

```jsx
function Dashboard({ user }) {
  if (!user) {
    return <LoginPrompt />;
  }
  
  if (user.role === 'admin') {
    return <AdminDashboard user={user} />;
  }
  
  return <UserDashboard user={user} />;
}
```

**Best for**: Complex logic, multiple conditions, early returns

---

### Pattern 2: Ternary Operator

```jsx
function Status({ isOnline }) {
  return (
    <div>
      Status: {isOnline ? 'Online' : 'Offline'}
    </div>
  );
}

// Nested (use sparingly)
function UserStatus({ user }) {
  return (
    <div>
      {user ? (
        user.isPremium ? (
          <PremiumBadge />
        ) : (
          <FreeBadge />
        )
      ) : (
        <GuestBadge />
      )}
    </div>
  );
}
```

**Best for**: Simple if-else, inline rendering

**Avoid**: Deep nesting (hard to read)

---

### Pattern 3: Logical AND (&&)

```jsx
function Notification({ hasNotifications, count }) {
  return (
    <div>
      {hasNotifications && <NotificationBell />}
      {count > 0 && <Badge count={count} />}
    </div>
  );
}
```

**Best for**: Conditional rendering of single element

**⚠️ Warning**: Beware of falsy values!

```jsx
// ❌ Bad: Renders "0" when count is 0
{count && <div>Count: {count}</div>}

// ✅ Good: Explicit boolean check
{count > 0 && <div>Count: {count}</div>}
{Boolean(count) && <div>Count: {count}</div>}
```

---

### Pattern 4: Logical OR (||) for Fallback

```jsx
function UserName({ name }) {
  return <div>{name || 'Anonymous'}</div>;
}

function Avatar({ url }) {
  return <img src={url || '/default-avatar.png'} />;
}
```

**Best for**: Fallback values, default content

---

### Pattern 5: Nullish Coalescing (??)

```jsx
function Score({ score }) {
  // Shows 0 if score is 0, 'N/A' only for null/undefined
  return <div>Score: {score ?? 'N/A'}</div>;
}

// Compare with ||
function ScoreOr({ score }) {
  // Shows 'N/A' even for 0 (falsy)
  return <div>Score: {score || 'N/A'}</div>;
}
```

**Best for**: When 0, false, '' are valid values

---

### Pattern 6: Switch Statement

```jsx
function StatusIcon({ status }) {
  switch (status) {
    case 'loading':
      return <Spinner />;
    case 'success':
      return <CheckIcon />;
    case 'error':
      return <ErrorIcon />;
    case 'warning':
      return <WarningIcon />;
    default:
      return null;
  }
}
```

**Best for**: Multiple discrete states

---

### Pattern 7: Object Map

```jsx
const STATUS_COMPONENTS = {
  loading: Spinner,
  success: CheckIcon,
  error: ErrorIcon,
  warning: WarningIcon
};

function StatusIcon({ status }) {
  const Component = STATUS_COMPONENTS[status];
  return Component ? <Component /> : null;
}

// With props
function StatusIcon({ status, ...props }) {
  const Component = STATUS_COMPONENTS[status];
  return Component ? <Component {...props} /> : null;
}
```

**Best for**: Dynamic component selection, cleaner than switch

---

### Pattern 8: Immediately Invoked Function Expression (IIFE)

```jsx
function ComplexRender({ data }) {
  return (
    <div>
      {(() => {
        if (data.loading) return <Spinner />;
        if (data.error) return <Error error={data.error} />;
        if (data.isEmpty) return <Empty />;
        return <DataDisplay data={data.items} />;
      })()}
    </div>
  );
}
```

**Best for**: Complex inline logic

**Better alternative**: Extract to function

```jsx
function ComplexRender({ data }) {
  const renderContent = () => {
    if (data.loading) return <Spinner />;
    if (data.error) return <Error error={data.error} />;
    if (data.isEmpty) return <Empty />;
    return <DataDisplay data={data.items} />;
  };
  
  return <div>{renderContent()}</div>;
}
```

---

### Pattern 9: Early Return (Guard Clauses)

```jsx
function UserProfile({ user }) {
  // Guard clauses at top
  if (!user) {
    return <div>No user found</div>;
  }
  
  if (!user.isActive) {
    return <div>User account inactive</div>;
  }
  
  if (user.isBanned) {
    return <div>User is banned</div>;
  }
  
  // Main render
  return (
    <div>
      <h1>{user.name}</h1>
      <p>{user.email}</p>
    </div>
  );
}
```

**Best for**: Validation, error states, edge cases

---

### Pattern 10: Element Variables

```jsx
function LoginControl({ isLoggedIn }) {
  let button;
  
  if (isLoggedIn) {
    button = <LogoutButton />;
  } else {
    button = <LoginButton />;
  }
  
  return (
    <div>
      <Logo />
      {button}
    </div>
  );
}
```

**Best for**: Reusing computed elements, complex conditions

---

## Best Practices

### 1. Keep Conditions Simple and Readable

```jsx
// ❌ Complex nested ternaries
{user ? user.isPremium ? user.subscriptionActive ? <PremiumContent /> : <ExpiredContent /> : <FreeContent /> : <GuestContent />}

// ✅ Use if-else or extract function
function renderContent() {
  if (!user) return <GuestContent />;
  if (!user.isPremium) return <FreeContent />;
  if (!user.subscriptionActive) return <ExpiredContent />;
  return <PremiumContent />;
}

return <div>{renderContent()}</div>;
```

---

### 2. Explicit Boolean Checks

```jsx
// ❌ Implicit truthy checks with numbers
{items.length && <ItemList items={items} />}
// Renders "0" when items is empty array!

// ✅ Explicit boolean
{items.length > 0 && <ItemList items={items} />}
{Boolean(items.length) && <ItemList items={items} />}
```

---

### 3. Prefer Early Returns

```jsx
// ❌ Deeply nested conditions
function Component({ data, loading, error }) {
  return (
    <div>
      {!loading && (
        !error && (
          data && (
            <DataDisplay data={data} />
          )
        )
      )}
    </div>
  );
}

// ✅ Early returns
function Component({ data, loading, error }) {
  if (loading) return <Spinner />;
  if (error) return <Error error={error} />;
  if (!data) return <Empty />;
  
  return <DataDisplay data={data} />;
}
```

---

### 4. Null vs Empty Fragment

```jsx
// When to use null
function OptionalComponent({ show, children }) {
  if (!show) return null;  // Renders nothing
  return <div>{children}</div>;
}

// When to use empty fragment
function MultipleOptionals({ showA, showB }) {
  return (
    <>
      {showA && <ComponentA />}
      {showB && <ComponentB />}
    </>
  );
}
```

---

## Anti-patterns

### Anti-pattern 1: Rendering Undefined

```jsx
// ❌ Returns undefined (causes error)
function Component({ show }) {
  if (!show) {
    return; // undefined!
  }
  return <div>Content</div>;
}

// ✅ Return null explicitly
function Component({ show }) {
  if (!show) return null;
  return <div>Content</div>;
}
```

---

### Anti-pattern 2: Too Many Ternaries

```jsx
// ❌ Unreadable
<div className={isActive ? isPremium ? 'active-premium' : 'active-free' : isExpired ? 'expired' : 'inactive'}>

// ✅ Use function or variable
const getClassName = () => {
  if (!isActive) return isExpired ? 'expired' : 'inactive';
  return isPremium ? 'active-premium' : 'active-free';
};

<div className={getClassName()}>
```

---

### Anti-pattern 3: Boolean Attribute Strings

```jsx
// ❌ String "false" is truthy!
<input disabled="false" />
// Input is disabled!

// ✅ Use boolean
<input disabled={false} />
<input disabled={isDisabled} />
```

---

### Anti-pattern 4: Conditional Hooks

```jsx
// ❌ WRONG: Hooks must be called unconditionally
function Component({ showModal }) {
  if (showModal) {
    const [value, setValue] = useState(''); // Hook rule violation!
  }
  return <div>...</div>;
}

// ✅ Call hook unconditionally
function Component({ showModal }) {
  const [value, setValue] = useState('');
  
  if (!showModal) return null;
  
  return <input value={value} onChange={e => setValue(e.target.value)} />;
}
```

---

## Performance Considerations

### Problem: Re-creating Components

```jsx
// ⚠️ Creates new component every render
function Parent({ type }) {
  const Component = type === 'a' ? ComponentA : ComponentB;
  return <Component />; // OK, but...
}

// This is fine - same component references
```

---

### Problem: Conditional Mounting/Unmounting

```jsx
// Unmounts and remounts on every toggle
function App() {
  const [show, setShow] = useState(true);
  
  return (
    <div>
      {show ? <ExpensiveComponent /> : null}
    </div>
  );
}

// If ExpensiveComponent has expensive mount/unmount,
// consider hiding with CSS instead:
function App() {
  const [show, setShow] = useState(true);
  
  return (
    <div>
      <ExpensiveComponent style={{ display: show ? 'block' : 'none' }} />
    </div>
  );
}
```

**Trade-off**: CSS hiding keeps component mounted (uses memory), but avoids remount cost.

---

### Memoizing Conditional Components

```jsx
function Parent({ condition, data }) {
  const content = useMemo(() => {
    if (condition === 'a') return <ComponentA data={data} />;
    if (condition === 'b') return <ComponentB data={data} />;
    return <ComponentC data={data} />;
  }, [condition, data]);
  
  return <div>{content}</div>;
}
```

**Use when**: Conditional logic is expensive, data changes rarely

---

## Complex Conditionals

### Multi-State Rendering

```jsx
function DataFetcher() {
  const [state, setState] = useState({
    status: 'idle', // 'idle' | 'loading' | 'success' | 'error'
    data: null,
    error: null
  });
  
  // Status-based rendering
  switch (state.status) {
    case 'idle':
      return <button onClick={fetchData}>Load Data</button>;
    case 'loading':
      return <Spinner />;
    case 'error':
      return <Error error={state.error} retry={fetchData} />;
    case 'success':
      return <Data data={state.data} />;
    default:
      return null;
  }
}
```

---

### Feature Flags

```jsx
const FEATURES = {
  newUI: true,
  betaFeature: false,
  darkMode: true
};

function App() {
  return (
    <div>
      {FEATURES.newUI ? <NewUI /> : <OldUI />}
      {FEATURES.betaFeature && <BetaFeature />}
      <ThemeToggle enabled={FEATURES.darkMode} />
    </div>
  );
}
```

---

### Permission-Based Rendering

```jsx
function AdminPanel({ user }) {
  const canViewDashboard = user.permissions.includes('view_dashboard');
  const canEditUsers = user.permissions.includes('edit_users');
  const canDeleteUsers = user.permissions.includes('delete_users');
  
  return (
    <div>
      {canViewDashboard && <Dashboard />}
      {canEditUsers && <UserEditor />}
      {canDeleteUsers && <UserDeleter />}
    </div>
  );
}

// Or with HOC
function withPermission(Component, permission) {
  return function PermissionCheck({ user, ...props }) {
    if (!user.permissions.includes(permission)) {
      return <AccessDenied />;
    }
    return <Component {...props} />;
  };
}

const ProtectedDashboard = withPermission(Dashboard, 'view_dashboard');
```

---

## Common Mistakes

### Mistake 1: Forgetting to Return

```jsx
// ❌ Forgot return
function Component({ show }) {
  if (show) {
    <div>Content</div>  // Missing return!
  }
  return null;
}

// ✅ With return
function Component({ show }) {
  if (show) {
    return <div>Content</div>;
  }
  return null;
}
```

---

### Mistake 2: Using Array.map with Conditions

```jsx
// ❌ Creates array with undefined elements
{items.map(item => {
  if (!item.visible) return;  // undefined!
  return <Item key={item.id} item={item} />;
})}

// ✅ Filter first, then map
{items
  .filter(item => item.visible)
  .map(item => <Item key={item.id} item={item} />)
}

// ✅ Or return null
{items.map(item => {
  if (!item.visible) return null;
  return <Item key={item.id} item={item} />;
})}
```

---

### Mistake 3: Truthy Check on Numbers

```jsx
const count = 0;

// ❌ Renders "0"
{count && <div>Count: {count}</div>}

// ✅ Explicit check
{count > 0 && <div>Count: {count}</div>}
```

---

## Production Patterns

### Pattern 1: Loading States

```jsx
function AsyncContent() {
  const [state, setState] = useState({
    loading: true,
    error: null,
    data: null
  });
  
  if (state.loading) {
    return <Skeleton />;  // Skeleton UI instead of spinner
  }
  
  if (state.error) {
    return (
      <ErrorBoundary>
        <Error 
          message={state.error.message} 
          retry={() => fetchData()}
        />
      </ErrorBoundary>
    );
  }
  
  if (!state.data || state.data.length === 0) {
    return <EmptyState />;
  }
  
  return <DataDisplay data={state.data} />;
}
```

---

### Pattern 2: Progressive Enhancement

```jsx
function FeatureWithFallback() {
  const [supportsFeature, setSupportsFeature] = useState(false);
  
  useEffect(() => {
    // Check browser support
    setSupportsFeature('IntersectionObserver' in window);
  }, []);
  
  if (supportsFeature) {
    return <OptimizedComponent />;
  }
  
  return <FallbackComponent />;
}
```

---

### Pattern 3: Responsive Rendering

```jsx
function ResponsiveLayout() {
  const isMobile = useMediaQuery('(max-width: 768px)');
  
  if (isMobile) {
    return <MobileLayout />;
  }
  
  return <DesktopLayout />;
}

// Custom hook
function useMediaQuery(query) {
  const [matches, setMatches] = useState(false);
  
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

## Interview Questions

### Junior Level

**Q: What are the different ways to conditionally render in React?**

✅ **Strong Answer**:
"React offers several patterns for conditional rendering:

**1. If-else statements**
```jsx
if (isLoggedIn) {
  return <Dashboard />;
}
return <Login />;
```

**2. Ternary operator**
```jsx
{isLoggedIn ? <Dashboard /> : <Login />}
```

**3. Logical AND (&&)**
```jsx
{isLoggedIn && <Dashboard />}
```

**4. Element variables**
```jsx
let content;
if (isLoggedIn) content = <Dashboard />;
else content = <Login />;
return <div>{content}</div>;
```

**5. Switch statements**
```jsx
switch(status) {
  case 'loading': return <Spinner />;
  case 'error': return <Error />;
  default: return <Data />;
}
```

**When to use each:**
- If-else: Complex logic, early returns
- Ternary: Simple inline if-else
- &&: Single element conditional
- Switch: Multiple discrete states

In production, I prefer early returns for clarity and maintainability."

---

**Q: What's wrong with this code?**
```jsx
{count && <div>Count: {count}</div>}
```

✅ **Strong Answer**:
"The problem is when `count` is `0`, it renders the string '0' instead of nothing.

**Why:** The && operator returns the first falsy value or the last value. When count is 0:
- 0 is falsy
- Expression evaluates to 0
- React renders 0 as text

**Examples:**
```jsx
const count = 0;
{count && <div>Count</div>}  // Renders: 0

const count = 5;
{count && <div>Count</div>}  // Renders: <div>Count</div>
```

**Fixes:**
```jsx
// Explicit boolean check
{count > 0 && <div>Count: {count}</div>}

// Boolean coercion
{Boolean(count) && <div>Count: {count}</div>}

// Ternary with null
{count ? <div>Count: {count}</div> : null}
```

This is a common bug in production - I always use explicit checks for numbers."

---

### Mid Level

**Q: Explain different strategies for handling loading, error, and success states.**

✅ **Strong Answer**:
"For async operations, I use a state machine approach with explicit states:

**Pattern 1: Status string**
```jsx
const [state, setState] = useState({
  status: 'idle', // 'idle' | 'loading' | 'success' | 'error'
  data: null,
  error: null
});

switch (state.status) {
  case 'loading': return <Spinner />;
  case 'error': return <Error error={state.error} />;
  case 'success': return <Data data={state.data} />;
  default: return <LoadButton />;
}
```

**Benefits:**
- Impossible to be in invalid state (can't be loading AND error)
- Easy to reason about
- TypeScript-friendly

**Pattern 2: Boolean flags** (anti-pattern)
```jsx
// ❌ Can have invalid combinations
const [loading, setLoading] = useState(false);
const [error, setError] = useState(null);
const [data, setData] = useState(null);

// What if loading=true and error=true?
// What if data exists but loading=true?
```

**Pattern 3: React Query / SWR**
```jsx
const { data, isLoading, error } = useQuery('users', fetchUsers);

if (isLoading) return <Skeleton />;
if (error) return <Error error={error} />;
return <UserList users={data} />;
```

**Production UI considerations:**
- Use skeleton screens instead of spinners (better UX)
- Show stale data while refetching
- Provide retry mechanism on errors
- Handle empty states separately

**Real example:**
Dashboard showing user analytics. Used status-based state machine to handle:
- Initial load
- Background refresh
- Error recovery
- Empty data state

Reduced bugs by 80% compared to previous boolean flag approach."

---

### Senior Level

**Q: How do you handle complex conditional rendering in large applications? What patterns improve maintainability?**

✅ **Strong Answer**:
"In large apps, conditional logic becomes complex quickly. I use these strategies:

**1. Status-based rendering (State Machine)**
```jsx
// Define explicit states
type Status = 'idle' | 'loading' | 'success' | 'error' | 'empty';

function Component() {
  const [status, setStatus] = useState<Status>('idle');
  
  const RENDER_MAP = {
    idle: () => <InitialState />,
    loading: () => <Skeleton />,
    success: () => <Data data={data} />,
    error: () => <ErrorState retry={refetch} />,
    empty: () => <EmptyState />
  };
  
  return RENDER_MAP[status]();
}
```

**2. Render function extraction**
```jsx
// Instead of inline conditions, extract to named functions
function renderUserStatus() {
  if (!user) return <GuestView />;
  if (user.isBanned) return <BannedView />;
  if (!user.isVerified) return <VerifyEmailPrompt />;
  if (user.isPremium) return <PremiumDashboard />;
  return <StandardDashboard />;
}

return <div>{renderUserStatus()}</div>;
```

**3. Compound components for complex UIs**
```jsx
<DataFetcher url="/api/users">
  <DataFetcher.Loading>
    <Skeleton />
  </DataFetcher.Loading>
  <DataFetcher.Error>
    {(error) => <ErrorDisplay error={error} />}
  </DataFetcher.Error>
  <DataFetcher.Success>
    {(data) => <UserList users={data} />}
  </DataFetcher.Success>
</DataFetcher>
```

**4. Feature flag abstraction**
```jsx
function FeatureFlag({ feature, fallback, children }) {
  const isEnabled = useFeatureFlag(feature);
  return isEnabled ? children : fallback;
}

// Usage
<FeatureFlag feature="new-ui" fallback={<OldUI />}>
  <NewUI />
</FeatureFlag>
```

**5. Permission-based HOCs**
```jsx
function withPermission(Component, requiredPermission) {
  return function PermissionGate(props) {
    const { user } = useAuth();
    
    if (!user.permissions.includes(requiredPermission)) {
      return <AccessDenied />;
    }
    
    return <Component {...props} />;
  };
}

const ProtectedAdmin = withPermission(AdminPanel, 'admin');
```

**Real production example:**

E-commerce dashboard with:
- 5 user roles (guest, user, vendor, admin, super-admin)
- 15+ feature flags
- 20+ permission-based views

Started with inline conditionals - became unmaintainable mess. Refactored to:
1. Status machine for async states
2. Permission HOCs for access control
3. Feature flag provider for A/B testing
4. Render function extraction for complex logic

Result:
- Code reduced from 2000 lines to 800
- Bug rate dropped 60%
- New features 3x faster to add
- A/B testing became trivial

**Key lesson**: Conditional rendering isn't just about if-else. It's about making complex UI states predictable, testable, and maintainable."

---

## Practice Problems

### Problem 1: Refactor This Code

Improve readability:
```jsx
function UserCard({ user }) {
  return (
    <div>
      {user ? (
        user.isActive ? (
          user.isPremium ? (
            <PremiumCard user={user} />
          ) : (
            <StandardCard user={user} />
          )
        ) : (
          <InactiveCard user={user} />
        )
      ) : (
        <GuestCard />
      )}
    </div>
  );
}
```

### Problem 2: Fix the Bug

Why does this show "0"?
```jsx
function CartBadge({ items }) {
  return (
    <div>
      {items.length && <span className="badge">{items.length}</span>}
    </div>
  );
}
```

### Problem 3: Implement State Machine

Create a data fetcher with these states: idle, loading, success, error, refetching

---

## Summary

✅ **Multiple conditional patterns** - if-else, ternary, &&, switch, object map  
✅ **Early returns** for guard clauses  
✅ **Explicit boolean checks** - avoid falsy number rendering  
✅ **null for nothing** - not undefined  
✅ **Extract complex logic** to functions  
✅ **Status-based rendering** for async states  
✅ **Avoid nested ternaries** - hard to read  
✅ **Never conditionally call hooks** - violates rules  
✅ **Performance trade-offs** - mount/unmount vs CSS hiding  

---

## Next Chapter

Continue to [Chapter 8: Class Component Lifecycle](../02-lifecycle-and-hooks/08-lifecycle.md)

---

**Chapter 6 Complete** ✅  
You now understand conditional rendering at a production engineer level.
