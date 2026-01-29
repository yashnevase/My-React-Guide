# Chapter 23: Route Guards & Protected Routes

> "Route guards are the gatekeepers of your application. Master them to build secure, user-friendly navigation."

---

## Table of Contents
- [Authentication Guards](#authentication-guards)
- [Authorization & Role-Based Access](#authorization--role-based-access)
- [Conditional Redirects](#conditional-redirects)
- [Loading States](#loading-states)
- [Permission-Based Rendering](#permission-based-rendering)
- [Route Middleware Pattern](#route-middleware-pattern)
- [Real Production Examples](#real-production-examples)
- [Interview Questions](#interview-questions)

---

## Authentication Guards

### Basic Protected Route

```tsx
import { Navigate, useLocation } from 'react-router-dom';

function ProtectedRoute({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  
  if (loading) {
    return <Spinner />;
  }
  
  if (!user) {
    // Redirect to login, save attempted location
    return <Navigate to="/login" state={{ from: location }} replace />;
  }
  
  return <>{children}</>;
}

// Usage
<Route
  path="/dashboard"
  element={
    <ProtectedRoute>
      <Dashboard />
    </ProtectedRoute>
  }
/>
```

---

### Login Redirect with Return Path

```tsx
function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAuth();
  
  // Get the page user tried to access
  const from = location.state?.from?.pathname || '/dashboard';
  
  const handleLogin = async (credentials: Credentials) => {
    await login(credentials);
    
    // Redirect to original destination
    navigate(from, { replace: true });
  };
  
  return (
    <form onSubmit={handleLogin}>
      <input type="email" name="email" />
      <input type="password" name="password" />
      <button type="submit">Login</button>
    </form>
  );
}
```

---

### Token Validation Guard

```tsx
function TokenGuard({ children }: { children: ReactNode }) {
  const { token, validateToken, logout } = useAuth();
  const [isValidating, setIsValidating] = useState(true);
  const navigate = useNavigate();
  
  useEffect(() => {
    const validate = async () => {
      if (!token) {
        navigate('/login');
        return;
      }
      
      const isValid = await validateToken(token);
      
      if (!isValid) {
        logout();
        navigate('/login', {
          state: { message: 'Session expired. Please login again.' }
        });
      }
      
      setIsValidating(false);
    };
    
    validate();
  }, [token, validateToken, logout, navigate]);
  
  if (isValidating) {
    return <Spinner />;
  }
  
  return <>{children}</>;
}
```

---

## Authorization & Role-Based Access

### Role-Based Route Guard

```tsx
interface RequireRoleProps {
  children: ReactNode;
  roles: string[];
  fallback?: ReactNode;
}

function RequireRole({ children, roles, fallback }: RequireRoleProps) {
  const { user } = useAuth();
  
  if (!user) {
    return <Navigate to="/login" />;
  }
  
  const hasRequiredRole = roles.some(role => user.roles.includes(role));
  
  if (!hasRequiredRole) {
    return fallback || <Navigate to="/unauthorized" />;
  }
  
  return <>{children}</>;
}

// Usage
<Route
  path="/admin"
  element={
    <RequireRole roles={['admin', 'superadmin']}>
      <AdminPanel />
    </RequireRole>
  }
/>
```

---

### Permission-Based Guard

```tsx
interface Permission {
  resource: string;
  action: 'create' | 'read' | 'update' | 'delete';
}

function RequirePermission({
  children,
  permission
}: {
  children: ReactNode;
  permission: Permission;
}) {
  const { user } = useAuth();
  const { checkPermission } = usePermissions();
  
  if (!user) {
    return <Navigate to="/login" />;
  }
  
  const hasPermission = checkPermission(user, permission);
  
  if (!hasPermission) {
    return (
      <div className="error-page">
        <h1>Access Denied</h1>
        <p>You don't have permission to {permission.action} {permission.resource}.</p>
        <Link to="/">Go Home</Link>
      </div>
    );
  }
  
  return <>{children}</>;
}

// Usage
<Route
  path="/users/create"
  element={
    <RequirePermission permission={{ resource: 'users', action: 'create' }}>
      <CreateUser />
    </RequirePermission>
  }
/>
```

---

### Multi-Level Authorization

```tsx
interface AuthGuardProps {
  children: ReactNode;
  requireAuth?: boolean;
  requireRoles?: string[];
  requirePermissions?: Permission[];
  requireAll?: boolean; // true = AND, false = OR
}

function AuthGuard({
  children,
  requireAuth = true,
  requireRoles = [],
  requirePermissions = [],
  requireAll = true
}: AuthGuardProps) {
  const { user, loading } = useAuth();
  const { checkPermission } = usePermissions();
  const location = useLocation();
  
  if (loading) {
    return <Spinner />;
  }
  
  // Check authentication
  if (requireAuth && !user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }
  
  // Check roles
  if (requireRoles.length > 0 && user) {
    const hasRole = requireAll
      ? requireRoles.every(role => user.roles.includes(role))
      : requireRoles.some(role => user.roles.includes(role));
    
    if (!hasRole) {
      return <Navigate to="/unauthorized" />;
    }
  }
  
  // Check permissions
  if (requirePermissions.length > 0 && user) {
    const hasPermission = requireAll
      ? requirePermissions.every(perm => checkPermission(user, perm))
      : requirePermissions.some(perm => checkPermission(user, perm));
    
    if (!hasPermission) {
      return <Navigate to="/forbidden" />;
    }
  }
  
  return <>{children}</>;
}

// Usage - complex authorization
<Route
  path="/admin/users/edit/:id"
  element={
    <AuthGuard
      requireRoles={['admin', 'moderator']}
      requirePermissions={[
        { resource: 'users', action: 'update' }
      ]}
      requireAll={false} // Either admin/moderator OR has permission
    >
      <EditUser />
    </AuthGuard>
  }
/>
```

---

## Conditional Redirects

### Onboarding Flow

```tsx
function OnboardingGuard({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const location = useLocation();
  
  // Skip onboarding check for onboarding routes
  if (location.pathname.startsWith('/onboarding')) {
    return <>{children}</>;
  }
  
  // Redirect to onboarding if not completed
  if (user && !user.onboardingCompleted) {
    return <Navigate to="/onboarding" replace />;
  }
  
  return <>{children}</>;
}

// Wrap entire app
function App() {
  return (
    <OnboardingGuard>
      <Routes>
        <Route path="/onboarding" element={<Onboarding />} />
        <Route path="/dashboard" element={<Dashboard />} />
      </Routes>
    </OnboardingGuard>
  );
}
```

---

### Subscription Guard

```tsx
function SubscriptionGuard({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const { subscription } = useSubscription();
  
  if (!user) {
    return <Navigate to="/login" />;
  }
  
  // Free tier users can't access
  if (!subscription || subscription.tier === 'free') {
    return <Navigate to="/upgrade" state={{ feature: 'premium-content' }} />;
  }
  
  // Expired subscription
  if (subscription.status === 'expired') {
    return <Navigate to="/renew" />;
  }
  
  return <>{children}</>;
}

// Usage
<Route
  path="/premium"
  element={
    <SubscriptionGuard>
      <PremiumContent />
    </SubscriptionGuard>
  }
/>
```

---

### Feature Flag Guard

```tsx
function FeatureFlagGuard({
  children,
  flag,
  fallback
}: {
  children: ReactNode;
  flag: string;
  fallback?: ReactNode;
}) {
  const { isEnabled } = useFeatureFlags();
  
  if (!isEnabled(flag)) {
    return fallback || <Navigate to="/404" />;
  }
  
  return <>{children}</>;
}

// Usage
<Route
  path="/beta-feature"
  element={
    <FeatureFlagGuard
      flag="new-dashboard"
      fallback={<ComingSoon />}
    >
      <NewDashboard />
    </FeatureFlagGuard>
  }
/>
```

---

## Loading States

### Suspense with Route Guards

```tsx
function ProtectedRoute({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  
  if (loading) {
    return (
      <div className="route-loading">
        <Spinner />
        <p>Checking authentication...</p>
      </div>
    );
  }
  
  if (!user) {
    return <Navigate to="/login" />;
  }
  
  return (
    <Suspense fallback={<PageLoader />}>
      {children}
    </Suspense>
  );
}
```

---

### Progressive Loading

```tsx
function ProgressiveGuard({ children }: { children: ReactNode }) {
  const { user, loading: authLoading } = useAuth();
  const { permissions, loading: permLoading } = usePermissions();
  const [stage, setStage] = useState<'auth' | 'permissions' | 'ready'>('auth');
  
  useEffect(() => {
    if (!authLoading && user) {
      setStage('permissions');
    }
    if (!authLoading && !permLoading) {
      setStage('ready');
    }
  }, [authLoading, permLoading, user]);
  
  if (stage === 'auth') {
    return <LoadingScreen message="Authenticating..." />;
  }
  
  if (stage === 'permissions') {
    return <LoadingScreen message="Loading permissions..." />;
  }
  
  if (!user) {
    return <Navigate to="/login" />;
  }
  
  return <>{children}</>;
}
```

---

## Permission-Based Rendering

### Conditional Component Rendering

```tsx
function Can({
  perform,
  on,
  children,
  fallback
}: {
  perform: string;
  on: string;
  children: ReactNode;
  fallback?: ReactNode;
}) {
  const { user } = useAuth();
  const { checkPermission } = usePermissions();
  
  const hasPermission = checkPermission(user, {
    resource: on,
    action: perform as any
  });
  
  if (!hasPermission) {
    return <>{fallback}</>;
  }
  
  return <>{children}</>;
}

// Usage in components
function UserList() {
  return (
    <div>
      <h1>Users</h1>
      
      <Can perform="create" on="users">
        <button>Create User</button>
      </Can>
      
      <table>
        {users.map(user => (
          <tr key={user.id}>
            <td>{user.name}</td>
            <td>
              <Can perform="update" on="users">
                <button>Edit</button>
              </Can>
              
              <Can perform="delete" on="users" fallback={<span>No access</span>}>
                <button>Delete</button>
              </Can>
            </td>
          </tr>
        ))}
      </table>
    </div>
  );
}
```

---

### Hook-Based Permission Check

```tsx
function useCan(action: string, resource: string): boolean {
  const { user } = useAuth();
  const { checkPermission } = usePermissions();
  
  if (!user) return false;
  
  return checkPermission(user, { resource, action: action as any });
}

// Usage
function UserProfile() {
  const canEdit = useCan('update', 'profile');
  const canDelete = useCan('delete', 'profile');
  
  return (
    <div>
      <h1>Profile</h1>
      {canEdit && <button>Edit Profile</button>}
      {canDelete && <button>Delete Account</button>}
    </div>
  );
}
```

---

## Route Middleware Pattern

### Composable Guards

```tsx
type RouteGuard = (props: { children: ReactNode }) => ReactElement | null;

function composeGuards(...guards: RouteGuard[]): RouteGuard {
  return ({ children }) => {
    return guards.reduceRight(
      (child, Guard) => <Guard>{child}</Guard>,
      <>{children}</>
    );
  };
}

// Define individual guards
const AuthGuard: RouteGuard = ({ children }) => {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" />;
  return <>{children}</>;
};

const AdminGuard: RouteGuard = ({ children }) => {
  const { user } = useAuth();
  if (!user?.roles.includes('admin')) return <Navigate to="/unauthorized" />;
  return <>{children}</>;
};

const SubscriptionGuard: RouteGuard = ({ children }) => {
  const { subscription } = useSubscription();
  if (!subscription?.active) return <Navigate to="/upgrade" />;
  return <>{children}</>;
};

// Compose guards
const AdminRoute = composeGuards(AuthGuard, AdminGuard);
const PremiumRoute = composeGuards(AuthGuard, SubscriptionGuard);
const PremiumAdminRoute = composeGuards(AuthGuard, AdminGuard, SubscriptionGuard);

// Usage
<Route
  path="/admin"
  element={
    <AdminRoute>
      <AdminPanel />
    </AdminRoute>
  }
/>
```

---

### Route Configuration with Guards

```tsx
interface RouteConfig {
  path: string;
  element: ReactElement;
  guards?: RouteGuard[];
}

function createGuardedRoute(config: RouteConfig) {
  const { path, element, guards = [] } = config;
  
  const GuardedElement = guards.reduceRight(
    (child, Guard) => <Guard>{child}</Guard>,
    element
  );
  
  return <Route path={path} element={GuardedElement} />;
}

// Route definitions
const routes: RouteConfig[] = [
  {
    path: '/',
    element: <Home />
  },
  {
    path: '/dashboard',
    element: <Dashboard />,
    guards: [AuthGuard]
  },
  {
    path: '/admin',
    element: <AdminPanel />,
    guards: [AuthGuard, AdminGuard]
  },
  {
    path: '/premium',
    element: <PremiumContent />,
    guards: [AuthGuard, SubscriptionGuard]
  }
];

// Generate routes
function App() {
  return (
    <Routes>
      {routes.map(config => createGuardedRoute(config))}
    </Routes>
  );
}
```

---

## Real Production Examples

### Complete Auth Flow

```tsx
// 1. Auth Context
interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (credentials: Credentials) => Promise<void>;
  logout: () => Promise<void>;
  refreshToken: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  
  // Initialize auth on mount
  useEffect(() => {
    const initAuth = async () => {
      const token = localStorage.getItem('token');
      
      if (token) {
        try {
          const user = await validateToken(token);
          setUser(user);
        } catch {
          localStorage.removeItem('token');
        }
      }
      
      setLoading(false);
    };
    
    initAuth();
  }, []);
  
  // Refresh token periodically
  useEffect(() => {
    if (!user) return;
    
    const interval = setInterval(async () => {
      try {
        await refreshToken();
      } catch {
        logout();
      }
    }, 15 * 60 * 1000); // Every 15 minutes
    
    return () => clearInterval(interval);
  }, [user]);
  
  const login = async (credentials: Credentials) => {
    const { user, token } = await loginAPI(credentials);
    localStorage.setItem('token', token);
    setUser(user);
  };
  
  const logout = async () => {
    await logoutAPI();
    localStorage.removeItem('token');
    setUser(null);
  };
  
  const refreshToken = async () => {
    const { token } = await refreshTokenAPI();
    localStorage.setItem('token', token);
  };
  
  return (
    <AuthContext.Provider value={{ user, loading, login, logout, refreshToken }}>
      {children}
    </AuthContext.Provider>
  );
}

// 2. Protected Route Component
function ProtectedRoute({
  children,
  requireRoles = [],
  requirePermissions = []
}: {
  children: ReactNode;
  requireRoles?: string[];
  requirePermissions?: Permission[];
}) {
  const { user, loading } = useAuth();
  const location = useLocation();
  
  if (loading) {
    return <FullPageSpinner />;
  }
  
  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }
  
  // Check roles
  if (requireRoles.length > 0) {
    const hasRole = requireRoles.some(role => user.roles.includes(role));
    if (!hasRole) {
      return <UnauthorizedPage requiredRoles={requireRoles} />;
    }
  }
  
  // Check permissions
  if (requirePermissions.length > 0) {
    const hasPermission = requirePermissions.every(perm =>
      user.permissions.includes(`${perm.resource}:${perm.action}`)
    );
    if (!hasPermission) {
      return <ForbiddenPage requiredPermissions={requirePermissions} />;
    }
  }
  
  return <>{children}</>;
}

// 3. Route Configuration
function App() {
  return (
    <AuthProvider>
      <Routes>
        {/* Public routes */}
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        
        {/* Protected routes */}
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          }
        />
        
        {/* Admin routes */}
        <Route
          path="/admin/*"
          element={
            <ProtectedRoute requireRoles={['admin']}>
              <AdminLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<AdminDashboard />} />
          <Route path="users" element={<UserManagement />} />
          <Route path="settings" element={<AdminSettings />} />
        </Route>
        
        {/* Permission-based routes */}
        <Route
          path="/reports"
          element={
            <ProtectedRoute
              requirePermissions={[
                { resource: 'reports', action: 'read' }
              ]}
            >
              <Reports />
            </ProtectedRoute>
          }
        />
      </Routes>
    </AuthProvider>
  );
}
```

---

## Interview Questions

### Mid Level

**Q: How would you implement a protected route that redirects to login and then returns the user to their original destination?**

✅ **Strong Answer**:
"I'd use location state to save the attempted path:

```tsx
// 1. Protected Route - saves attempted location
function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  
  if (loading) return <Spinner />;
  
  if (!user) {
    // Save current location in state
    return <Navigate to="/login" state={{ from: location }} replace />;
  }
  
  return <>{children}</>;
}

// 2. Login Page - redirects to saved location
function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAuth();
  
  // Get saved location or default to dashboard
  const from = location.state?.from?.pathname || '/dashboard';
  
  const handleLogin = async (credentials) => {
    await login(credentials);
    
    // Navigate to original destination
    navigate(from, { replace: true });
  };
  
  return <LoginForm onSubmit={handleLogin} />;
}

// 3. Usage
<Route
  path="/profile"
  element={
    <ProtectedRoute>
      <Profile />
    </ProtectedRoute>
  }
/>
```

**Flow:**
1. User visits `/profile` (not logged in)
2. ProtectedRoute redirects to `/login` with `state={{ from: location }}`
3. User logs in
4. Login redirects to `/profile` (from saved state)

**Why `replace: true`:**
- Prevents login page in history
- Back button goes to page before login attempt
- Better UX

**Edge case handling:**
```tsx
// Prevent redirect loops
const from = location.state?.from?.pathname;

if (from === '/login' || from === '/register') {
  navigate('/dashboard', { replace: true });
} else {
  navigate(from || '/dashboard', { replace: true });
}
```

This pattern works for any protected resource - forms, modals, deep links, etc."

---

### Senior Level

**Q: Design a comprehensive authorization system with roles, permissions, feature flags, and subscription tiers. How would you structure it for scalability and performance?**

✅ **Strong Answer**:
"I'd build a layered authorization system with caching and lazy evaluation:

```tsx
// 1. Authorization Types
interface User {
  id: string;
  roles: string[];
  permissions: string[];
  subscription: {
    tier: 'free' | 'pro' | 'enterprise';
    features: string[];
  };
}

interface AuthRule {
  type: 'role' | 'permission' | 'subscription' | 'feature';
  value: string | string[];
  operator?: 'AND' | 'OR';
}

// 2. Authorization Engine
class AuthEngine {
  private cache = new Map<string, boolean>();
  
  check(user: User, rules: AuthRule[]): boolean {
    const cacheKey = this.getCacheKey(user.id, rules);
    
    if (this.cache.has(cacheKey)) {
      return this.cache.get(cacheKey)!;
    }
    
    const result = this.evaluate(user, rules);
    this.cache.set(cacheKey, result);
    
    return result;
  }
  
  private evaluate(user: User, rules: AuthRule[]): boolean {
    return rules.every(rule => {
      switch (rule.type) {
        case 'role':
          return this.checkRole(user, rule);
        case 'permission':
          return this.checkPermission(user, rule);
        case 'subscription':
          return this.checkSubscription(user, rule);
        case 'feature':
          return this.checkFeature(user, rule);
        default:
          return false;
      }
    });
  }
  
  private checkRole(user: User, rule: AuthRule): boolean {
    const roles = Array.isArray(rule.value) ? rule.value : [rule.value];
    return rule.operator === 'AND'
      ? roles.every(role => user.roles.includes(role))
      : roles.some(role => user.roles.includes(role));
  }
  
  private checkPermission(user: User, rule: AuthRule): boolean {
    const perms = Array.isArray(rule.value) ? rule.value : [rule.value];
    return perms.every(perm => user.permissions.includes(perm));
  }
  
  private checkSubscription(user: User, rule: AuthRule): boolean {
    const tiers = ['free', 'pro', 'enterprise'];
    const requiredTier = rule.value as string;
    const userTierIndex = tiers.indexOf(user.subscription.tier);
    const requiredTierIndex = tiers.indexOf(requiredTier);
    
    return userTierIndex >= requiredTierIndex;
  }
  
  private checkFeature(user: User, rule: AuthRule): boolean {
    return user.subscription.features.includes(rule.value as string);
  }
  
  private getCacheKey(userId: string, rules: AuthRule[]): string {
    return `${userId}:${JSON.stringify(rules)}`;
  }
  
  clearCache() {
    this.cache.clear();
  }
}

// 3. React Integration
const AuthEngineContext = createContext<AuthEngine | null>(null);

function AuthProvider({ children }) {
  const engine = useMemo(() => new AuthEngine(), []);
  
  return (
    <AuthEngineContext.Provider value={engine}>
      {children}
    </AuthEngineContext.Provider>
  );
}

function useAuthorization() {
  const engine = useContext(AuthEngineContext);
  const { user } = useAuth();
  
  const can = useCallback((rules: AuthRule[]) => {
    if (!user || !engine) return false;
    return engine.check(user, rules);
  }, [user, engine]);
  
  return { can };
}

// 4. Route Guard Component
function AuthorizedRoute({
  children,
  rules,
  fallback
}: {
  children: ReactNode;
  rules: AuthRule[];
  fallback?: ReactNode;
}) {
  const { can } = useAuthorization();
  const { user, loading } = useAuth();
  
  if (loading) return <Spinner />;
  
  if (!user) return <Navigate to="/login" />;
  
  if (!can(rules)) {
    return fallback || <UnauthorizedPage />;
  }
  
  return <>{children}</>;
}

// 5. Usage Examples
function App() {
  return (
    <Routes>
      {/* Admin only */}
      <Route
        path="/admin"
        element={
          <AuthorizedRoute
            rules={[
              { type: 'role', value: 'admin' }
            ]}
          >
            <AdminPanel />
          </AuthorizedRoute>
        }
      />
      
      {/* Pro subscription required */}
      <Route
        path="/analytics"
        element={
          <AuthorizedRoute
            rules={[
              { type: 'subscription', value: 'pro' },
              { type: 'feature', value: 'advanced-analytics' }
            ]}
          >
            <Analytics />
          </AuthorizedRoute>
        }
      />
      
      {/* Complex: Admin OR has specific permission */}
      <Route
        path="/reports"
        element={
          <AuthorizedRoute
            rules={[
              {
                type: 'role',
                value: ['admin', 'manager'],
                operator: 'OR'
              },
              { type: 'permission', value: 'reports:read' }
            ]}
          >
            <Reports />
          </AuthorizedRoute>
        }
      />
    </Routes>
  );
}

// 6. Component-level authorization
function UserActions({ userId }) {
  const { can } = useAuthorization();
  
  return (
    <div>
      {can([{ type: 'permission', value: 'users:update' }]) && (
        <button>Edit User</button>
      )}
      
      {can([
        { type: 'role', value: 'admin' },
        { type: 'permission', value: 'users:delete' }
      ]) && (
        <button>Delete User</button>
      )}
    </div>
  );
}
```

**Architecture benefits:**

1. **Centralized Logic**: All auth rules in one engine
2. **Performance**: Caching prevents re-evaluation
3. **Composable**: Combine multiple rule types
4. **Type-Safe**: Full TypeScript support
5. **Testable**: Engine is pure, easy to test
6. **Scalable**: Add new rule types easily

**Real implementation:**
SaaS with 10k+ users, 50+ roles, 200+ permissions:
- Cache hit rate: 95%
- Auth check: <1ms
- Route protection: Declarative
- Feature flags: Instant toggle
- Subscription tiers: Automatic enforcement

**Performance optimizations:**
- Memoized engine instance
- LRU cache with size limit
- Lazy rule evaluation (short-circuit)
- Batch permission checks

This scales to enterprise complexity while staying performant."

---

## Summary

✅ **ProtectedRoute pattern** - Auth guard for routes  
✅ **Role-based access** - Check user roles  
✅ **Permission-based access** - Fine-grained control  
✅ **Conditional redirects** - Onboarding, subscriptions  
✅ **Loading states** - Handle async auth checks  
✅ **Composable guards** - Combine multiple checks  
✅ **Route middleware** - Reusable guard patterns  
✅ **Performance** - Cache authorization checks  

---

## Next Chapter

Continue to [Chapter 24: Code Splitting & Lazy Loading](./24-code-splitting.md)

---

**Chapter 23 Complete** ✅  
You now understand route guards at a production engineer level.
