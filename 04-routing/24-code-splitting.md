# Chapter 24: Code Splitting & Lazy Loading

> "Code splitting is the key to fast initial load times. Master it to build performant React applications."

---

## Table of Contents
- [What Is Code Splitting?](#what-is-code-splitting)
- [React.lazy and Suspense](#reactlazy-and-suspense)
- [Route-Based Code Splitting](#route-based-code-splitting)
- [Component-Based Code Splitting](#component-based-code-splitting)
- [Dynamic Imports](#dynamic-imports)
- [Loading States](#loading-states)
- [Error Boundaries](#error-boundaries)
- [Prefetching Strategies](#prefetching-strategies)
- [Bundle Analysis](#bundle-analysis)
- [Production Patterns](#production-patterns)
- [Interview Questions](#interview-questions)

---

## What Is Code Splitting?

**Without code splitting:**
```
User visits site → Downloads entire app (500KB) → Waits → App loads
```

**With code splitting:**
```
User visits site → Downloads core (50KB) → App loads instantly
User navigates → Downloads route (30KB) → Route loads
```

**Benefits:**
- ✅ Faster initial load
- ✅ Better performance
- ✅ Reduced bandwidth usage
- ✅ Improved user experience

---

## React.lazy and Suspense

### Basic Lazy Loading

```tsx
import { lazy, Suspense } from 'react';

// ❌ Static import - included in main bundle
import Dashboard from './Dashboard';

// ✅ Dynamic import - separate bundle
const Dashboard = lazy(() => import('./Dashboard'));

function App() {
  return (
    <Suspense fallback={<Spinner />}>
      <Dashboard />
    </Suspense>
  );
}
```

---

### Multiple Lazy Components

```tsx
const Dashboard = lazy(() => import('./pages/Dashboard'));
const Profile = lazy(() => import('./pages/Profile'));
const Settings = lazy(() => import('./pages/Settings'));

function App() {
  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/settings" element={<Settings />} />
      </Routes>
    </Suspense>
  );
}
```

---

### Named Exports with Lazy

```tsx
// ❌ Won't work - lazy expects default export
const { Button } = lazy(() => import('./components'));

// ✅ Solution 1: Re-export as default
const Button = lazy(() =>
  import('./components').then(module => ({ default: module.Button }))
);

// ✅ Solution 2: Create wrapper file
// components/Button/index.tsx
export { Button as default } from './Button';

const Button = lazy(() => import('./components/Button'));
```

---

## Route-Based Code Splitting

### Basic Route Splitting

```tsx
import { lazy, Suspense } from 'react';
import { Routes, Route } from 'react-router-dom';

// Lazy load route components
const Home = lazy(() => import('./pages/Home'));
const About = lazy(() => import('./pages/About'));
const Contact = lazy(() => import('./pages/Contact'));
const Dashboard = lazy(() => import('./pages/Dashboard'));

function App() {
  return (
    <Suspense fallback={<FullPageLoader />}>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/about" element={<About />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="/dashboard" element={<Dashboard />} />
      </Routes>
    </Suspense>
  );
}
```

---

### Nested Route Splitting

```tsx
const AdminLayout = lazy(() => import('./layouts/AdminLayout'));
const AdminDashboard = lazy(() => import('./pages/admin/Dashboard'));
const AdminUsers = lazy(() => import('./pages/admin/Users'));
const AdminSettings = lazy(() => import('./pages/admin/Settings'));

function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      
      <Route
        path="/admin"
        element={
          <Suspense fallback={<LayoutLoader />}>
            <AdminLayout />
          </Suspense>
        }
      >
        <Route
          index
          element={
            <Suspense fallback={<PageLoader />}>
              <AdminDashboard />
            </Suspense>
          }
        />
        <Route
          path="users"
          element={
            <Suspense fallback={<PageLoader />}>
              <AdminUsers />
            </Suspense>
          }
        />
        <Route
          path="settings"
          element={
            <Suspense fallback={<PageLoader />}>
              <AdminSettings />
            </Suspense>
          }
        />
      </Route>
    </Routes>
  );
}
```

---

### Route Config with Lazy Loading

```tsx
interface RouteConfig {
  path: string;
  component: LazyExoticComponent<ComponentType<any>>;
  children?: RouteConfig[];
}

const routes: RouteConfig[] = [
  {
    path: '/',
    component: lazy(() => import('./pages/Home'))
  },
  {
    path: '/dashboard',
    component: lazy(() => import('./pages/Dashboard'))
  },
  {
    path: '/admin',
    component: lazy(() => import('./layouts/AdminLayout')),
    children: [
      {
        path: 'users',
        component: lazy(() => import('./pages/admin/Users'))
      },
      {
        path: 'settings',
        component: lazy(() => import('./pages/admin/Settings'))
      }
    ]
  }
];

function renderRoutes(routes: RouteConfig[]) {
  return routes.map(route => {
    const Component = route.component;
    
    return (
      <Route
        key={route.path}
        path={route.path}
        element={
          <Suspense fallback={<PageLoader />}>
            <Component />
          </Suspense>
        }
      >
        {route.children && renderRoutes(route.children)}
      </Route>
    );
  });
}

function App() {
  return <Routes>{renderRoutes(routes)}</Routes>;
}
```

---

## Component-Based Code Splitting

### Heavy Component Splitting

```tsx
function Dashboard() {
  const [showChart, setShowChart] = useState(false);
  
  // Only load chart when needed
  const Chart = lazy(() => import('./components/Chart'));
  
  return (
    <div>
      <h1>Dashboard</h1>
      
      <button onClick={() => setShowChart(true)}>
        Show Chart
      </button>
      
      {showChart && (
        <Suspense fallback={<ChartLoader />}>
          <Chart data={data} />
        </Suspense>
      )}
    </div>
  );
}
```

---

### Modal/Dialog Splitting

```tsx
function UserList() {
  const [showModal, setShowModal] = useState(false);
  
  const UserModal = lazy(() => import('./components/UserModal'));
  
  return (
    <div>
      <button onClick={() => setShowModal(true)}>
        Create User
      </button>
      
      {showModal && (
        <Suspense fallback={<ModalLoader />}>
          <UserModal onClose={() => setShowModal(false)} />
        </Suspense>
      )}
    </div>
  );
}
```

---

### Tab Content Splitting

```tsx
function Settings() {
  const [activeTab, setActiveTab] = useState('profile');
  
  const ProfileTab = lazy(() => import('./tabs/ProfileTab'));
  const SecurityTab = lazy(() => import('./tabs/SecurityTab'));
  const BillingTab = lazy(() => import('./tabs/BillingTab'));
  
  return (
    <div>
      <div className="tabs">
        <button onClick={() => setActiveTab('profile')}>Profile</button>
        <button onClick={() => setActiveTab('security')}>Security</button>
        <button onClick={() => setActiveTab('billing')}>Billing</button>
      </div>
      
      <Suspense fallback={<TabLoader />}>
        {activeTab === 'profile' && <ProfileTab />}
        {activeTab === 'security' && <SecurityTab />}
        {activeTab === 'billing' && <BillingTab />}
      </Suspense>
    </div>
  );
}
```

---

## Dynamic Imports

### Conditional Loading

```tsx
function AdminPanel() {
  const { user } = useAuth();
  const [AdminComponent, setAdminComponent] = useState<ComponentType | null>(null);
  
  useEffect(() => {
    if (user?.role === 'admin') {
      import('./components/AdminDashboard').then(module => {
        setAdminComponent(() => module.default);
      });
    } else if (user?.role === 'moderator') {
      import('./components/ModeratorDashboard').then(module => {
        setAdminComponent(() => module.default);
      });
    }
  }, [user]);
  
  if (!AdminComponent) {
    return <Spinner />;
  }
  
  return <AdminComponent />;
}
```

---

### Feature Flag Loading

```tsx
function FeatureComponent() {
  const { isEnabled } = useFeatureFlags();
  const [Component, setComponent] = useState<ComponentType | null>(null);
  
  useEffect(() => {
    if (isEnabled('new-feature')) {
      import('./components/NewFeature').then(module => {
        setComponent(() => module.default);
      });
    } else {
      import('./components/OldFeature').then(module => {
        setComponent(() => module.default);
      });
    }
  }, [isEnabled]);
  
  if (!Component) return <Spinner />;
  
  return <Component />;
}
```

---

### Library Splitting

```tsx
function ChartComponent({ data }: { data: number[] }) {
  const [chartLib, setChartLib] = useState<any>(null);
  
  useEffect(() => {
    // Only load heavy charting library when needed
    import('chart.js').then(module => {
      setChartLib(module);
    });
  }, []);
  
  if (!chartLib) {
    return <div>Loading chart...</div>;
  }
  
  return <canvas ref={ref => {
    if (ref && chartLib) {
      new chartLib.Chart(ref, {
        type: 'bar',
        data: { datasets: [{ data }] }
      });
    }
  }} />;
}
```

---

## Loading States

### Skeleton Screens

```tsx
function ProductCard() {
  return (
    <div className="product-card">
      <div className="skeleton skeleton-image" />
      <div className="skeleton skeleton-title" />
      <div className="skeleton skeleton-price" />
    </div>
  );
}

function ProductList() {
  const Products = lazy(() => import('./components/Products'));
  
  return (
    <Suspense fallback={
      <div className="product-grid">
        {Array.from({ length: 8 }).map((_, i) => (
          <ProductCard key={i} />
        ))}
      </div>
    }>
      <Products />
    </Suspense>
  );
}
```

---

### Progressive Loading

```tsx
function Dashboard() {
  const [loadedSections, setLoadedSections] = useState<Set<string>>(new Set());
  
  const Header = lazy(() => import('./sections/Header'));
  const Stats = lazy(() => import('./sections/Stats'));
  const Chart = lazy(() => import('./sections/Chart'));
  const Table = lazy(() => import('./sections/Table'));
  
  useEffect(() => {
    // Load sections progressively
    const loadSection = (name: string, delay: number) => {
      setTimeout(() => {
        setLoadedSections(prev => new Set(prev).add(name));
      }, delay);
    };
    
    loadSection('header', 0);
    loadSection('stats', 100);
    loadSection('chart', 200);
    loadSection('table', 300);
  }, []);
  
  return (
    <div>
      {loadedSections.has('header') && (
        <Suspense fallback={<HeaderSkeleton />}>
          <Header />
        </Suspense>
      )}
      
      {loadedSections.has('stats') && (
        <Suspense fallback={<StatsSkeleton />}>
          <Stats />
        </Suspense>
      )}
      
      {loadedSections.has('chart') && (
        <Suspense fallback={<ChartSkeleton />}>
          <Chart />
        </Suspense>
      )}
      
      {loadedSections.has('table') && (
        <Suspense fallback={<TableSkeleton />}>
          <Table />
        </Suspense>
      )}
    </div>
  );
}
```

---

## Error Boundaries

### Lazy Loading with Error Handling

```tsx
class LazyErrorBoundary extends React.Component<
  { children: ReactNode; fallback: ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };
  
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  
  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Lazy loading failed:', error, errorInfo);
  }
  
  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    
    return this.props.children;
  }
}

// Usage
function App() {
  const Dashboard = lazy(() => import('./pages/Dashboard'));
  
  return (
    <LazyErrorBoundary
      fallback={
        <div>
          <h1>Failed to load page</h1>
          <button onClick={() => window.location.reload()}>
            Retry
          </button>
        </div>
      }
    >
      <Suspense fallback={<Spinner />}>
        <Dashboard />
      </Suspense>
    </LazyErrorBoundary>
  );
}
```

---

### Retry Logic

```tsx
function lazyWithRetry<T extends ComponentType<any>>(
  componentImport: () => Promise<{ default: T }>,
  retries = 3
): LazyExoticComponent<T> {
  return lazy(() => {
    return new Promise((resolve, reject) => {
      const attemptLoad = (retriesLeft: number) => {
        componentImport()
          .then(resolve)
          .catch(error => {
            if (retriesLeft === 0) {
              reject(error);
              return;
            }
            
            console.log(`Retrying... (${retriesLeft} attempts left)`);
            setTimeout(() => attemptLoad(retriesLeft - 1), 1000);
          });
      };
      
      attemptLoad(retries);
    });
  });
}

// Usage
const Dashboard = lazyWithRetry(() => import('./pages/Dashboard'), 3);
```

---

## Prefetching Strategies

### Prefetch on Hover

```tsx
function PrefetchLink({
  to,
  children,
  prefetch
}: {
  to: string;
  children: ReactNode;
  prefetch: () => Promise<any>;
}) {
  const [isPrefetched, setIsPrefetched] = useState(false);
  
  const handleMouseEnter = () => {
    if (!isPrefetched) {
      prefetch().then(() => setIsPrefetched(true));
    }
  };
  
  return (
    <Link to={to} onMouseEnter={handleMouseEnter}>
      {children}
    </Link>
  );
}

// Usage
const Dashboard = lazy(() => import('./pages/Dashboard'));

<PrefetchLink
  to="/dashboard"
  prefetch={() => import('./pages/Dashboard')}
>
  Go to Dashboard
</PrefetchLink>
```

---

### Prefetch on Viewport

```tsx
function usePrefetchOnView(
  prefetch: () => Promise<any>
): RefObject<HTMLDivElement> {
  const ref = useRef<HTMLDivElement>(null);
  const [isPrefetched, setIsPrefetched] = useState(false);
  
  useEffect(() => {
    const element = ref.current;
    if (!element || isPrefetched) return;
    
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          prefetch().then(() => setIsPrefetched(true));
          observer.disconnect();
        }
      },
      { threshold: 0.1 }
    );
    
    observer.observe(element);
    
    return () => observer.disconnect();
  }, [prefetch, isPrefetched]);
  
  return ref;
}

// Usage
function HomePage() {
  const dashboardRef = usePrefetchOnView(() => import('./pages/Dashboard'));
  
  return (
    <div>
      <h1>Home</h1>
      
      <div ref={dashboardRef}>
        <Link to="/dashboard">Go to Dashboard</Link>
      </div>
    </div>
  );
}
```

---

### Prefetch on Idle

```tsx
function usePrefetchOnIdle(prefetch: () => Promise<any>) {
  useEffect(() => {
    if ('requestIdleCallback' in window) {
      const handle = requestIdleCallback(() => {
        prefetch();
      });
      
      return () => cancelIdleCallback(handle);
    } else {
      // Fallback for browsers without requestIdleCallback
      const timer = setTimeout(prefetch, 1000);
      return () => clearTimeout(timer);
    }
  }, [prefetch]);
}

// Usage
function App() {
  // Prefetch dashboard when browser is idle
  usePrefetchOnIdle(() => import('./pages/Dashboard'));
  
  return <Routes>...</Routes>;
}
```

---

## Bundle Analysis

### Webpack Bundle Analyzer

```bash
# Install
npm install --save-dev webpack-bundle-analyzer

# Add to webpack config
const BundleAnalyzerPlugin = require('webpack-bundle-analyzer').BundleAnalyzerPlugin;

module.exports = {
  plugins: [
    new BundleAnalyzerPlugin()
  ]
};

# Run build
npm run build

# Opens interactive treemap visualization
```

---

### Vite Bundle Analysis

```bash
# Install
npm install --save-dev rollup-plugin-visualizer

# vite.config.ts
import { visualizer } from 'rollup-plugin-visualizer';

export default {
  plugins: [
    visualizer({
      open: true,
      gzipSize: true,
      brotliSize: true
    })
  ]
};

# Run build
npm run build
```

---

### Source Map Explorer

```bash
# Install
npm install --save-dev source-map-explorer

# package.json
{
  "scripts": {
    "analyze": "source-map-explorer 'build/static/js/*.js'"
  }
}

# Run
npm run build
npm run analyze
```

---

## Production Patterns

### Route-Based Splitting Strategy

```tsx
// Group routes by feature/section
const publicRoutes = {
  Home: lazy(() => import('./pages/public/Home')),
  About: lazy(() => import('./pages/public/About')),
  Contact: lazy(() => import('./pages/public/Contact'))
};

const authRoutes = {
  Login: lazy(() => import('./pages/auth/Login')),
  Register: lazy(() => import('./pages/auth/Register')),
  ForgotPassword: lazy(() => import('./pages/auth/ForgotPassword'))
};

const dashboardRoutes = {
  Dashboard: lazy(() => import('./pages/dashboard/Overview')),
  Analytics: lazy(() => import('./pages/dashboard/Analytics')),
  Reports: lazy(() => import('./pages/dashboard/Reports'))
};

const adminRoutes = {
  AdminDashboard: lazy(() => import('./pages/admin/Dashboard')),
  Users: lazy(() => import('./pages/admin/Users')),
  Settings: lazy(() => import('./pages/admin/Settings'))
};

function App() {
  return (
    <Routes>
      {/* Public routes */}
      <Route path="/" element={
        <Suspense fallback={<PageLoader />}>
          <publicRoutes.Home />
        </Suspense>
      } />
      
      {/* Dashboard routes */}
      <Route path="/dashboard/*" element={
        <Suspense fallback={<DashboardLoader />}>
          <DashboardLayout />
        </Suspense>
      }>
        <Route index element={<dashboardRoutes.Dashboard />} />
        <Route path="analytics" element={<dashboardRoutes.Analytics />} />
      </Route>
      
      {/* Admin routes */}
      <Route path="/admin/*" element={
        <Suspense fallback={<AdminLoader />}>
          <AdminLayout />
        </Suspense>
      }>
        <Route index element={<adminRoutes.AdminDashboard />} />
        <Route path="users" element={<adminRoutes.Users />} />
      </Route>
    </Routes>
  );
}
```

---

### Chunk Naming

```tsx
// Webpack magic comments for chunk naming
const Dashboard = lazy(() =>
  import(/* webpackChunkName: "dashboard" */ './pages/Dashboard')
);

const AdminPanel = lazy(() =>
  import(/* webpackChunkName: "admin" */ './pages/AdminPanel')
);

// Results in: dashboard.chunk.js, admin.chunk.js
```

---

### Preload Critical Routes

```tsx
function App() {
  useEffect(() => {
    // Preload critical routes after initial render
    const preloadRoutes = [
      import('./pages/Dashboard'),
      import('./pages/Profile')
    ];
    
    Promise.all(preloadRoutes).catch(err => {
      console.error('Preload failed:', err);
    });
  }, []);
  
  return <Routes>...</Routes>;
}
```

---

## Interview Questions

### Mid Level

**Q: What is code splitting and why is it important? How do you implement it in React?**

✅ **Strong Answer**:
"Code splitting breaks your app into smaller chunks that load on demand, instead of one large bundle.

**Why it's important:**
1. **Faster initial load** - Users download less code upfront
2. **Better performance** - Smaller bundles parse faster
3. **Reduced bandwidth** - Users only download what they need

**Implementation in React:**

```tsx
// 1. Route-based splitting (most common)
import { lazy, Suspense } from 'react';

const Dashboard = lazy(() => import('./pages/Dashboard'));
const Profile = lazy(() => import('./pages/Profile'));

function App() {
  return (
    <Suspense fallback={<Spinner />}>
      <Routes>
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/profile" element={<Profile />} />
      </Routes>
    </Suspense>
  );
}

// 2. Component-based splitting
function ProductPage() {
  const [showReviews, setShowReviews] = useState(false);
  
  const Reviews = lazy(() => import('./components/Reviews'));
  
  return (
    <div>
      <ProductDetails />
      
      <button onClick={() => setShowReviews(true)}>
        Show Reviews
      </button>
      
      {showReviews && (
        <Suspense fallback={<Spinner />}>
          <Reviews />
        </Suspense>
      )}
    </div>
  );
}
```

**Real impact:**
E-commerce site I worked on:
- Before: 800KB initial bundle, 4s load time
- After: 150KB initial + lazy routes, 1.2s load time
- 70% faster!

**Best practices:**
- Split by route (most effective)
- Lazy load heavy components (charts, editors)
- Use Suspense for loading states
- Analyze bundles with webpack-bundle-analyzer"

---

### Senior Level

**Q: Design a code splitting strategy for a large application with 100+ routes. How would you optimize bundle sizes, handle prefetching, and ensure good user experience?**

✅ **Strong Answer**:
"I'd implement a multi-layered splitting strategy with intelligent prefetching:

```tsx
// 1. Route grouping by feature
interface RouteGroup {
  name: string;
  routes: Record<string, LazyExoticComponent<any>>;
  prefetchPriority: 'high' | 'medium' | 'low';
}

const routeGroups: RouteGroup[] = [
  {
    name: 'public',
    prefetchPriority: 'high',
    routes: {
      home: lazy(() => import(/* webpackChunkName: "public-home" */ './pages/Home')),
      about: lazy(() => import(/* webpackChunkName: "public-about" */ './pages/About'))
    }
  },
  {
    name: 'dashboard',
    prefetchPriority: 'high',
    routes: {
      overview: lazy(() => import(/* webpackChunkName: "dash-overview" */ './pages/dashboard/Overview')),
      analytics: lazy(() => import(/* webpackChunkName: "dash-analytics" */ './pages/dashboard/Analytics'))
    }
  },
  {
    name: 'admin',
    prefetchPriority: 'low',
    routes: {
      users: lazy(() => import(/* webpackChunkName: "admin-users" */ './pages/admin/Users')),
      settings: lazy(() => import(/* webpackChunkName: "admin-settings" */ './pages/admin/Settings'))
    }
  }
];

// 2. Intelligent prefetching
class PrefetchManager {
  private prefetched = new Set<string>();
  private loading = new Set<string>();
  
  async prefetch(importFn: () => Promise<any>, key: string) {
    if (this.prefetched.has(key) || this.loading.has(key)) {
      return;
    }
    
    this.loading.add(key);
    
    try {
      await importFn();
      this.prefetched.add(key);
    } catch (error) {
      console.error(`Prefetch failed for ${key}:`, error);
    } finally {
      this.loading.delete(key);
    }
  }
  
  prefetchGroup(group: RouteGroup) {
    Object.entries(group.routes).forEach(([key, component]) => {
      // Access the import function through component's internal property
      const importFn = (component as any)._payload?._result;
      if (importFn) {
        this.prefetch(importFn, `${group.name}-${key}`);
      }
    });
  }
}

const prefetchManager = new PrefetchManager();

// 3. Prefetch strategy based on user behavior
function usePrefetchStrategy() {
  const { user } = useAuth();
  const location = useLocation();
  
  useEffect(() => {
    // Prefetch based on user role
    if (user?.role === 'admin') {
      const adminGroup = routeGroups.find(g => g.name === 'admin');
      if (adminGroup) {
        prefetchManager.prefetchGroup(adminGroup);
      }
    }
    
    // Prefetch high-priority routes on idle
    if ('requestIdleCallback' in window) {
      requestIdleCallback(() => {
        routeGroups
          .filter(g => g.prefetchPriority === 'high')
          .forEach(group => prefetchManager.prefetchGroup(group));
      });
    }
  }, [user]);
  
  // Prefetch likely next routes based on current location
  useEffect(() => {
    const prefetchNext = () => {
      if (location.pathname === '/') {
        // From home, likely to go to dashboard
        prefetchManager.prefetch(
          () => import('./pages/dashboard/Overview'),
          'dash-overview'
        );
      } else if (location.pathname.startsWith('/dashboard')) {
        // In dashboard, prefetch analytics
        prefetchManager.prefetch(
          () => import('./pages/dashboard/Analytics'),
          'dash-analytics'
        );
      }
    };
    
    // Prefetch after 2 seconds on page
    const timer = setTimeout(prefetchNext, 2000);
    return () => clearTimeout(timer);
  }, [location]);
}

// 4. Smart loading boundaries
function SmartSuspense({
  children,
  fallback,
  minLoadTime = 300
}: {
  children: ReactNode;
  fallback: ReactNode;
  minLoadTime?: number;
}) {
  const [showFallback, setShowFallback] = useState(false);
  
  useEffect(() => {
    // Only show fallback if loading takes longer than threshold
    const timer = setTimeout(() => setShowFallback(true), minLoadTime);
    return () => clearTimeout(timer);
  }, [minLoadTime]);
  
  return (
    <Suspense fallback={showFallback ? fallback : null}>
      {children}
    </Suspense>
  );
}

// 5. Bundle size monitoring
function useBundleMonitoring() {
  useEffect(() => {
    if (process.env.NODE_ENV === 'production') {
      // Track bundle load times
      const observer = new PerformanceObserver((list) => {
        list.getEntries().forEach((entry) => {
          if (entry.name.includes('.chunk.js')) {
            analytics.track('bundle_loaded', {
              name: entry.name,
              duration: entry.duration,
              size: entry.transferSize
            });
          }
        });
      });
      
      observer.observe({ entryTypes: ['resource'] });
      
      return () => observer.disconnect();
    }
  }, []);
}

// 6. Complete app implementation
function App() {
  usePrefetchStrategy();
  useBundleMonitoring();
  
  return (
    <Routes>
      {routeGroups.map(group =>
        Object.entries(group.routes).map(([key, Component]) => (
          <Route
            key={`${group.name}-${key}`}
            path={`/${group.name}/${key}`}
            element={
              <SmartSuspense fallback={<PageLoader />}>
                <Component />
              </SmartSuspense>
            }
          />
        ))
      )}
    </Routes>
  );
}
```

**Strategy breakdown:**

1. **Route Grouping**: 100 routes → 10 groups of 10
2. **Chunk Naming**: Descriptive names for debugging
3. **Prefetch Priority**: High/medium/low based on usage
4. **Intelligent Prefetching**:
   - Role-based (admin sees admin routes)
   - Location-based (likely next page)
   - Idle-time (when browser free)
5. **Smart Loading**: Only show spinner after 300ms
6. **Monitoring**: Track bundle performance

**Real results:**
App with 150 routes:
- Initial bundle: 80KB (was 2MB)
- Average route: 30KB
- Time to interactive: 1.1s (was 5.2s)
- Prefetch hit rate: 85%

**Bundle optimization:**
- Shared dependencies in vendor chunk
- Route groups share common code
- Tree-shaking removes unused code
- Compression (gzip/brotli)

**Trade-offs:**
- More HTTP requests (solved with HTTP/2)
- Prefetch bandwidth (only on idle/WiFi)
- Complexity (worth it for large apps)

This scales to hundreds of routes while maintaining sub-2s load times."

---

## Summary

✅ **Code splitting reduces bundle size** - Faster initial load  
✅ **React.lazy for dynamic imports** - Lazy load components  
✅ **Suspense for loading states** - Handle async loading  
✅ **Route-based splitting** - Most effective strategy  
✅ **Component-based splitting** - Heavy components only  
✅ **Prefetching** - Load likely routes in advance  
✅ **Error boundaries** - Handle loading failures  
✅ **Bundle analysis** - Identify optimization opportunities  

---

## Next Chapter

Continue to [Chapter 25: Context API - Production Patterns](../../05-state-management/25-context-patterns.md)

---

**Chapter 24 Complete** ✅  
You now understand code splitting at a production engineer level.
