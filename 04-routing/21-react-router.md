# Chapter 21: React Router v6 - Complete Guide

> "React Router is the standard routing library for React. Master it to build single-page applications."

---

## Table of Contents
- [What Is Client-Side Routing?](#what-is-client-side-routing)
- [Setup and Basic Usage](#setup-and-basic-usage)
- [Route Configuration](#route-configuration)
- [Navigation](#navigation)
- [URL Parameters](#url-parameters)
- [Nested Routes](#nested-routes)
- [Programmatic Navigation](#programmatic-navigation)
- [Route Hooks](#route-hooks)
- [Common Patterns](#common-patterns)
- [Interview Questions](#interview-questions)

---

## What Is Client-Side Routing?

**Traditional (Server-side) routing:**
```
User clicks link → Browser requests /about → Server sends HTML → Full page reload
```

**Client-side routing (SPA):**
```
User clicks link → JS updates URL → React renders new component → No page reload
```

**Benefits:**
- ✅ Faster (no full page reload)
- ✅ Smooth transitions
- ✅ Keeps app state
- ✅ Better UX

---

## Setup and Basic Usage

### Installation

```bash
npm install react-router-dom
```

---

### Basic Setup

```tsx
// main.tsx
import { BrowserRouter } from 'react-router-dom';
import ReactDOM from 'react-dom/client';
import App from './App';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <BrowserRouter>
    <App />
  </BrowserRouter>
);
```

---

### Simple Routes

```tsx
// App.tsx
import { Routes, Route } from 'react-router-dom';

function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/about" element={<About />} />
      <Route path="/contact" element={<Contact />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}

function Home() {
  return <h1>Home Page</h1>;
}

function About() {
  return <h1>About Page</h1>;
}

function Contact() {
  return <h1>Contact Page</h1>;
}

function NotFound() {
  return <h1>404 - Page Not Found</h1>;
}
```

---

## Route Configuration

### Route Props

```tsx
<Route
  path="/users"           // URL path
  element={<Users />}     // Component to render
  index                   // Default child route
  caseSensitive          // Match case exactly
/>
```

---

### Index Routes

```tsx
function App() {
  return (
    <Routes>
      <Route path="/" element={<Layout />}>
        {/* Default route - renders when parent matches exactly */}
        <Route index element={<Home />} />
        <Route path="about" element={<About />} />
      </Route>
    </Routes>
  );
}

// Layout.tsx
import { Outlet } from 'react-router-dom';

function Layout() {
  return (
    <div>
      <nav>Navigation</nav>
      <Outlet /> {/* Child routes render here */}
    </div>
  );
}
```

---

### Dynamic Segments

```tsx
<Routes>
  <Route path="/users/:userId" element={<UserProfile />} />
  <Route path="/posts/:postId/comments/:commentId" element={<Comment />} />
  <Route path="/files/*" element={<Files />} /> {/* Catch all */}
</Routes>

// Access params
import { useParams } from 'react-router-dom';

function UserProfile() {
  const { userId } = useParams();
  return <div>User ID: {userId}</div>;
}
```

---

## Navigation

### Link Component

```tsx
import { Link } from 'react-router-dom';

function Navigation() {
  return (
    <nav>
      <Link to="/">Home</Link>
      <Link to="/about">About</Link>
      <Link to="/users/123">User 123</Link>
      
      {/* Relative links */}
      <Link to="../">Up one level</Link>
      <Link to="./details">To details</Link>
      
      {/* With state */}
      <Link to="/checkout" state={{ from: 'cart' }}>
        Checkout
      </Link>
    </nav>
  );
}
```

---

### NavLink (Active Styling)

```tsx
import { NavLink } from 'react-router-dom';

function Navigation() {
  return (
    <nav>
      <NavLink
        to="/"
        className={({ isActive }) => isActive ? 'active' : ''}
      >
        Home
      </NavLink>
      
      <NavLink
        to="/about"
        style={({ isActive }) => ({
          color: isActive ? 'red' : 'black'
        })}
      >
        About
      </NavLink>
      
      {/* End prop - only active when exact match */}
      <NavLink to="/" end>
        Home (exact)
      </NavLink>
    </nav>
  );
}

// CSS
.active {
  color: blue;
  font-weight: bold;
}
```

---

## URL Parameters

### Path Parameters

```tsx
// Route definition
<Route path="/users/:userId" element={<UserProfile />} />

// Component
import { useParams } from 'react-router-dom';

function UserProfile() {
  const { userId } = useParams<{ userId: string }>();
  
  return <div>Viewing user: {userId}</div>;
}

// Navigate
<Link to="/users/123">View User</Link>
```

---

### Query Parameters

```tsx
// URL: /search?q=react&sort=date
import { useSearchParams } from 'react-router-dom';

function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  
  const query = searchParams.get('q');     // 'react'
  const sort = searchParams.get('sort');   // 'date'
  
  const handleSearch = (newQuery: string) => {
    setSearchParams({ q: newQuery, sort: sort || 'relevance' });
  };
  
  return (
    <div>
      <input
        value={query || ''}
        onChange={e => handleSearch(e.target.value)}
      />
      <p>Searching for: {query}</p>
      <p>Sort by: {sort}</p>
    </div>
  );
}

// Navigate with query params
<Link to="/search?q=react&sort=date">Search React</Link>
```

---

### Location State

```tsx
// Pass state through navigation
<Link to="/dashboard" state={{ from: 'login', message: 'Success' }}>
  Go to Dashboard
</Link>

// Receive state
import { useLocation } from 'react-router-dom';

function Dashboard() {
  const location = useLocation();
  const { from, message } = location.state || {};
  
  return (
    <div>
      {from && <p>Navigated from: {from}</p>}
      {message && <p>Message: {message}</p>}
    </div>
  );
}
```

---

## Nested Routes

### Basic Nesting

```tsx
function App() {
  return (
    <Routes>
      <Route path="/" element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="about" element={<About />} />
        
        {/* Nested routes */}
        <Route path="users" element={<UsersLayout />}>
          <Route index element={<UsersList />} />
          <Route path=":userId" element={<UserProfile />} />
          <Route path=":userId/posts" element={<UserPosts />} />
        </Route>
      </Route>
    </Routes>
  );
}

// Layout components use Outlet
import { Outlet } from 'react-router-dom';

function Layout() {
  return (
    <div>
      <header>Header</header>
      <main>
        <Outlet /> {/* Nested routes render here */}
      </main>
      <footer>Footer</footer>
    </div>
  );
}

function UsersLayout() {
  return (
    <div>
      <aside>Users Sidebar</aside>
      <div>
        <Outlet /> {/* User routes render here */}
      </div>
    </div>
  );
}
```

---

### Route Context

```tsx
import { Outlet, useOutletContext } from 'react-router-dom';

interface LayoutContext {
  user: User;
  theme: string;
}

function Layout() {
  const user = useAuth();
  const theme = useTheme();
  
  return (
    <div>
      <Outlet context={{ user, theme }} />
    </div>
  );
}

// Child component
function Dashboard() {
  const { user, theme } = useOutletContext<LayoutContext>();
  
  return (
    <div style={{ background: theme === 'dark' ? '#000' : '#fff' }}>
      Welcome, {user.name}
    </div>
  );
}
```

---

## Programmatic Navigation

### useNavigate Hook

```tsx
import { useNavigate } from 'react-router-dom';

function LoginForm() {
  const navigate = useNavigate();
  
  const handleSubmit = async (credentials) => {
    await login(credentials);
    
    // Navigate to dashboard
    navigate('/dashboard');
    
    // Navigate with replace (no history entry)
    navigate('/dashboard', { replace: true });
    
    // Navigate back
    navigate(-1);
    
    // Navigate forward
    navigate(1);
    
    // Navigate with state
    navigate('/dashboard', {
      state: { from: 'login', timestamp: Date.now() }
    });
  };
  
  return <form onSubmit={handleSubmit}>...</form>;
}
```

---

### Navigate Component

```tsx
import { Navigate } from 'react-router-dom';

function ProtectedRoute({ children }) {
  const { user } = useAuth();
  
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  
  return children;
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

## Route Hooks

### useLocation

```tsx
import { useLocation } from 'react-router-dom';

function Component() {
  const location = useLocation();
  
  console.log(location.pathname);  // '/users/123'
  console.log(location.search);    // '?sort=name'
  console.log(location.hash);      // '#section1'
  console.log(location.state);     // Passed state
  console.log(location.key);       // Unique location key
  
  return <div>Current path: {location.pathname}</div>;
}
```

---

### useParams

```tsx
import { useParams } from 'react-router-dom';

function UserProfile() {
  const params = useParams<{ userId: string; postId?: string }>();
  
  return (
    <div>
      User: {params.userId}
      {params.postId && <p>Post: {params.postId}</p>}
    </div>
  );
}
```

---

### useSearchParams

```tsx
import { useSearchParams } from 'react-router-dom';

function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  
  // Get param
  const query = searchParams.get('q');
  
  // Set param
  setSearchParams({ q: 'new query' });
  
  // Update param
  const updateQuery = (newQuery: string) => {
    setSearchParams(prev => {
      prev.set('q', newQuery);
      return prev;
    });
  };
  
  // Delete param
  const clearQuery = () => {
    setSearchParams(prev => {
      prev.delete('q');
      return prev;
    });
  };
  
  return <div>Query: {query}</div>;
}
```

---

### useMatch

```tsx
import { useMatch } from 'react-router-dom';

function Navigation() {
  const homeMatch = useMatch('/');
  const userMatch = useMatch('/users/:userId');
  
  return (
    <nav>
      <Link to="/" className={homeMatch ? 'active' : ''}>
        Home
      </Link>
      {userMatch && (
        <p>Viewing user: {userMatch.params.userId}</p>
      )}
    </nav>
  );
}
```

---

## Common Patterns

### Protected Routes

```tsx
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

// Login component
function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from?.pathname || '/';
  
  const handleLogin = async () => {
    await login();
    navigate(from, { replace: true });
  };
  
  return <button onClick={handleLogin}>Login</button>;
}
```

---

### Role-Based Routes

```tsx
function RequireRole({ role, children }: { role: string; children: ReactNode }) {
  const { user } = useAuth();
  
  if (!user) {
    return <Navigate to="/login" />;
  }
  
  if (!user.roles.includes(role)) {
    return <Navigate to="/unauthorized" />;
  }
  
  return <>{children}</>;
}

// Usage
<Route
  path="/admin"
  element={
    <RequireRole role="admin">
      <AdminPanel />
    </RequireRole>
  }
/>
```

---

### Scroll Restoration

```tsx
import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

function ScrollToTop() {
  const { pathname } = useLocation();
  
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  
  return null;
}

// In App
function App() {
  return (
    <>
      <ScrollToTop />
      <Routes>
        {/* routes */}
      </Routes>
    </>
  );
}
```

---

### Breadcrumbs

```tsx
import { useMatches, UIMatch } from 'react-router-dom';

interface RouteHandle {
  crumb: (data?: any) => ReactNode;
}

function Breadcrumbs() {
  const matches = useMatches() as UIMatch<any, RouteHandle>[];
  
  const crumbs = matches
    .filter(match => match.handle?.crumb)
    .map(match => match.handle.crumb(match.data));
  
  return (
    <nav>
      {crumbs.map((crumb, index) => (
        <span key={index}>
          {crumb}
          {index < crumbs.length - 1 && ' > '}
        </span>
      ))}
    </nav>
  );
}

// Route config
<Route
  path="/users/:userId"
  element={<UserProfile />}
  handle={{
    crumb: (data) => <Link to={`/users/${data.userId}`}>{data.user.name}</Link>
  }}
/>
```

---

### Lazy Loading Routes

```tsx
import { lazy, Suspense } from 'react';
import { Routes, Route } from 'react-router-dom';

const Dashboard = lazy(() => import('./pages/Dashboard'));
const Profile = lazy(() => import('./pages/Profile'));
const Settings = lazy(() => import('./pages/Settings'));

function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      
      <Route
        path="/dashboard"
        element={
          <Suspense fallback={<Spinner />}>
            <Dashboard />
          </Suspense>
        }
      />
      
      <Route
        path="/profile"
        element={
          <Suspense fallback={<Spinner />}>
            <Profile />
          </Suspense>
        }
      />
    </Routes>
  );
}
```

---

### Modal Routes

```tsx
function App() {
  const location = useLocation();
  const state = location.state as { backgroundLocation?: Location };
  
  return (
    <>
      <Routes location={state?.backgroundLocation || location}>
        <Route path="/" element={<Home />} />
        <Route path="/gallery" element={<Gallery />} />
      </Routes>
      
      {/* Modal routes */}
      {state?.backgroundLocation && (
        <Routes>
          <Route path="/gallery/:imageId" element={<ImageModal />} />
        </Routes>
      )}
    </>
  );
}

// Link that opens modal
<Link
  to={`/gallery/${image.id}`}
  state={{ backgroundLocation: location }}
>
  View Image
</Link>

// ImageModal
function ImageModal() {
  const navigate = useNavigate();
  const { imageId } = useParams();
  
  return (
    <div className="modal-overlay" onClick={() => navigate(-1)}>
      <div className="modal-content">
        <img src={`/images/${imageId}`} alt="Gallery" />
      </div>
    </div>
  );
}
```

---

## Interview Questions

### Mid Level

**Q: How does React Router prevent full page reloads?**

✅ **Strong Answer**:
"React Router uses the HTML5 History API to manipulate browser history without reloading the page.

**How it works:**

1. **Intercepts link clicks:**
```tsx
<Link to="/about">About</Link>
```
When clicked, React Router prevents default browser navigation.

2. **Updates URL with History API:**
```js
history.pushState(null, '', '/about');
```
Changes URL in address bar without reload.

3. **Re-renders matching components:**
React Router checks which route matches `/about` and renders that component.

4. **Listens to history changes:**
```js
window.addEventListener('popstate', handleBackButton);
```
Handles browser back/forward buttons.

**vs Traditional navigation:**
```
Traditional: Click link → HTTP request → Server response → Full page reload
React Router: Click link → Update URL → Re-render component → No reload
```

**Benefits:**
- Faster (no server round-trip)
- Keeps app state
- Smooth transitions
- Better UX

**Real example:**
Dashboard with filters. User changes filter, URL updates to `/dashboard?filter=active`, but page doesn't reload - only the filtered data re-renders."

---

**Q: What's the difference between `<Link>` and `<NavLink>`? When would you use each?**

✅ **Strong Answer**:
"`<Link>` is basic navigation, `<NavLink>` adds active state styling.

**Link - Basic navigation:**
```tsx
<Link to="/about">About</Link>
```
Just navigates, no special styling.

**NavLink - Active styling:**
```tsx
<NavLink
  to="/about"
  className={({ isActive }) => isActive ? 'active' : ''}
>
  About
</NavLink>
```

Gets `isActive` prop when route matches.

**Use cases:**

**Link:**
- Regular links
- Buttons
- Cards that navigate
- Anywhere you don't need active styling

**NavLink:**
- Navigation menus
- Tabs
- Sidebar links
- Anything that should show active state

**Example:**
```tsx
function Navigation() {
  return (
    <nav>
      {/* NavLink for menu - shows which page is active */}
      <NavLink to="/" className={({ isActive }) => isActive ? 'active' : ''}>
        Home
      </NavLink>
      <NavLink to="/about" className={({ isActive }) => isActive ? 'active' : ''}>
        About
      </NavLink>
      
      {/* Regular Link for buttons */}
      <Link to="/login">
        <button>Login</button>
      </Link>
    </nav>
  );
}
```

**Tip:** `end` prop on NavLink
```tsx
<NavLink to="/" end>Home</NavLink>
```
Without `end`, `/about` would also match `/` (both start with `/`). `end` makes it exact match only."

---

### Senior Level

**Q: Design a routing architecture for a large application with authentication, role-based access, lazy loading, and analytics. How would you structure it?**

✅ **Strong Answer**:
"I'd build a layered routing architecture:

```tsx
// 1. Route configuration with metadata
interface RouteConfig {
  path: string;
  element: LazyExoticComponent<ComponentType<any>>;
  auth?: boolean;
  roles?: string[];
  layout?: 'default' | 'auth' | 'admin';
  analytics?: string;
}

const routes: RouteConfig[] = [
  {
    path: '/',
    element: lazy(() => import('./pages/Home')),
    layout: 'default',
    analytics: 'home_view'
  },
  {
    path: '/dashboard',
    element: lazy(() => import('./pages/Dashboard')),
    auth: true,
    layout: 'default',
    analytics: 'dashboard_view'
  },
  {
    path: '/admin',
    element: lazy(() => import('./pages/Admin')),
    auth: true,
    roles: ['admin'],
    layout: 'admin',
    analytics: 'admin_view'
  }
];

// 2. Route wrapper with auth, roles, analytics
function ProtectedRoute({
  config,
  children
}: {
  config: RouteConfig;
  children: ReactNode;
}) {
  const { user, loading } = useAuth();
  const location = useLocation();
  
  // Analytics tracking
  useEffect(() => {
    if (config.analytics) {
      trackPageView(config.analytics);
    }
  }, [config.analytics]);
  
  // Loading state
  if (loading) return <Spinner />;
  
  // Auth check
  if (config.auth && !user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }
  
  // Role check
  if (config.roles && !config.roles.some(role => user?.roles.includes(role))) {
    return <Navigate to="/unauthorized" />;
  }
  
  return <>{children}</>;
}

// 3. Layout wrapper
function LayoutWrapper({
  layout,
  children
}: {
  layout: string;
  children: ReactNode;
}) {
  const layouts = {
    default: DefaultLayout,
    auth: AuthLayout,
    admin: AdminLayout
  };
  
  const Layout = layouts[layout] || layouts.default;
  return <Layout>{children}</Layout>;
}

// 4. Generate routes from config
function AppRoutes() {
  return (
    <Routes>
      {routes.map(route => (
        <Route
          key={route.path}
          path={route.path}
          element={
            <Suspense fallback={<PageLoader />}>
              <ProtectedRoute config={route}>
                <LayoutWrapper layout={route.layout || 'default'}>
                  <route.element />
                </LayoutWrapper>
              </ProtectedRoute>
            </Suspense>
          }
        />
      ))}
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}

// 5. Code splitting by route group
const routes = {
  public: [
    { path: '/', component: lazy(() => import('./pages/Home')) },
    { path: '/about', component: lazy(() => import('./pages/About')) }
  ],
  auth: [
    { path: '/dashboard', component: lazy(() => import('./pages/Dashboard')) },
    { path: '/profile', component: lazy(() => import('./pages/Profile')) }
  ],
  admin: [
    { path: '/admin', component: lazy(() => import('./pages/admin/Dashboard')) },
    { path: '/admin/users', component: lazy(() => import('./pages/admin/Users')) }
  ]
};

// 6. Prefetch on hover
function PrefetchLink({ to, children }: { to: string; children: ReactNode }) {
  const prefetch = () => {
    const route = routes.find(r => r.path === to);
    if (route?.element) {
      // Trigger lazy load
      route.element.preload?.();
    }
  };
  
  return (
    <Link to={to} onMouseEnter={prefetch}>
      {children}
    </Link>
  );
}
```

**Architecture benefits:**
1. **Centralized config** - All routes defined in one place
2. **Automatic protection** - Auth/roles enforced declaratively
3. **Built-in analytics** - Page views tracked automatically
4. **Code splitting** - Routes lazy-loaded by section
5. **Layout flexibility** - Different layouts per route group
6. **Type-safe** - Full TypeScript support
7. **Prefetching** - Fast navigation on hover

**Real implementation:**
Built this for SaaS with 100+ routes:
- Auth wall at route level
- Role-based admin section
- Automatic analytics tracking
- Layouts: marketing, app, admin
- Code split by feature (dashboard bundle, admin bundle, etc.)
- Initial bundle: 200KB → 50KB
- Time-to-interactive: 3s → 1s

**Key decisions:**
- Route config as data (easy to test, modify)
- Wrapper pattern for cross-cutting concerns
- Lazy loading + Suspense for code splitting
- Prefetch on hover for instant navigation"

---

## Summary

✅ **React Router enables client-side routing** - No full page reloads  
✅ **`<Link>` for navigation** - `<NavLink>` for active styling  
✅ **Dynamic segments** - `/users/:userId`  
✅ **Nested routes with `<Outlet>`** - Hierarchical layouts  
✅ **`useNavigate` for programmatic navigation** - After form submit, etc.  
✅ **Route hooks** - useParams, useSearchParams, useLocation  
✅ **Protected routes** - Wrap with auth checks  
✅ **Lazy loading** - Split code by route  

---

## Next Chapter

Continue to [Chapter 22: Navigation Hooks & Patterns](./22-navigation-patterns.md)

---

**Chapter 21 Complete** ✅  
You now understand React Router at a production engineer level.
