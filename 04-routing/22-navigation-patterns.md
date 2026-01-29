# Chapter 22: Navigation Hooks & Patterns

> "Master navigation patterns to build intuitive, user-friendly React applications."

---

## Table of Contents
- [Navigation Hooks Deep Dive](#navigation-hooks-deep-dive)
- [Programmatic Navigation Patterns](#programmatic-navigation-patterns)
- [Navigation Guards](#navigation-guards)
- [Confirmation Dialogs](#confirmation-dialogs)
- [Breadcrumb Navigation](#breadcrumb-navigation)
- [Tab Navigation](#tab-navigation)
- [Multi-Step Forms](#multi-step-forms)
- [Deep Linking](#deep-linking)
- [Interview Questions](#interview-questions)

---

## Navigation Hooks Deep Dive

### useNavigate Advanced Usage

```tsx
import { useNavigate } from 'react-router-dom';

function Component() {
  const navigate = useNavigate();
  
  // Basic navigation
  navigate('/dashboard');
  
  // With replace (no history entry)
  navigate('/login', { replace: true });
  
  // With state
  navigate('/profile', {
    state: { from: 'settings', timestamp: Date.now() }
  });
  
  // Relative navigation
  navigate('../'); // Up one level
  navigate('./details'); // Sibling route
  
  // Go back/forward
  navigate(-1); // Back
  navigate(-2); // Back 2 pages
  navigate(1);  // Forward
  
  // Conditional navigation
  const handleSave = async () => {
    const success = await saveData();
    if (success) {
      navigate('/success');
    } else {
      navigate('/error', { state: { error: 'Save failed' } });
    }
  };
}
```

---

### useLocation Patterns

```tsx
import { useLocation } from 'react-router-dom';

function Component() {
  const location = useLocation();
  
  // Track page views
  useEffect(() => {
    analytics.track('page_view', {
      path: location.pathname,
      search: location.search,
      hash: location.hash
    });
  }, [location]);
  
  // Access passed state
  const { from, message } = location.state || {};
  
  // Parse query params manually
  const searchParams = new URLSearchParams(location.search);
  const filter = searchParams.get('filter');
  
  // Detect route changes
  const prevLocation = usePrevious(location);
  useEffect(() => {
    if (prevLocation?.pathname !== location.pathname) {
      console.log('Route changed from', prevLocation.pathname, 'to', location.pathname);
    }
  }, [location, prevLocation]);
}
```

---

### useSearchParams Advanced

```tsx
import { useSearchParams } from 'react-router-dom';

function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  
  // Get multiple params
  const query = searchParams.get('q') || '';
  const page = parseInt(searchParams.get('page') || '1');
  const sort = searchParams.get('sort') || 'relevance';
  
  // Update single param
  const updateQuery = (newQuery: string) => {
    setSearchParams(prev => {
      prev.set('q', newQuery);
      prev.set('page', '1'); // Reset page
      return prev;
    });
  };
  
  // Update multiple params
  const updateFilters = (filters: Record<string, string>) => {
    setSearchParams(prev => {
      Object.entries(filters).forEach(([key, value]) => {
        if (value) {
          prev.set(key, value);
        } else {
          prev.delete(key);
        }
      });
      return prev;
    });
  };
  
  // Clear all params
  const clearFilters = () => {
    setSearchParams({});
  };
  
  // Preserve some params while updating others
  const updateSort = (newSort: string) => {
    setSearchParams(prev => {
      prev.set('sort', newSort);
      // Keep q and page params
      return prev;
    });
  };
  
  return (
    <div>
      <input value={query} onChange={e => updateQuery(e.target.value)} />
      <select value={sort} onChange={e => updateSort(e.target.value)}>
        <option value="relevance">Relevance</option>
        <option value="date">Date</option>
      </select>
      <button onClick={clearFilters}>Clear</button>
    </div>
  );
}
```

---

## Programmatic Navigation Patterns

### Post-Form Navigation

```tsx
function CreatePostForm() {
  const navigate = useNavigate();
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  const handleSubmit = async (data: PostData) => {
    setIsSubmitting(true);
    
    try {
      const post = await createPost(data);
      
      // Navigate to new post
      navigate(`/posts/${post.id}`, {
        state: { message: 'Post created successfully!' }
      });
    } catch (error) {
      // Stay on form, show error
      setError(error.message);
    } finally {
      setIsSubmitting(false);
    }
  };
  
  return <form onSubmit={handleSubmit}>...</form>;
}
```

---

### Conditional Redirect

```tsx
function Dashboard() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  
  useEffect(() => {
    if (!loading && !user) {
      // Save attempted location
      navigate('/login', {
        state: { from: location },
        replace: true
      });
    }
  }, [user, loading, navigate, location]);
  
  if (loading) return <Spinner />;
  if (!user) return null;
  
  return <DashboardContent />;
}
```

---

### Navigation After Async Operation

```tsx
function useAsyncNavigation() {
  const navigate = useNavigate();
  const [isNavigating, setIsNavigating] = useState(false);
  
  const navigateAsync = async (
    to: string,
    asyncFn: () => Promise<void>
  ) => {
    setIsNavigating(true);
    
    try {
      await asyncFn();
      navigate(to);
    } catch (error) {
      console.error('Navigation failed:', error);
    } finally {
      setIsNavigating(false);
    }
  };
  
  return { navigateAsync, isNavigating };
}

// Usage
function Component() {
  const { navigateAsync, isNavigating } = useAsyncNavigation();
  
  const handleLogout = () => {
    navigateAsync('/login', async () => {
      await logoutUser();
      await clearCache();
    });
  };
  
  return (
    <button onClick={handleLogout} disabled={isNavigating}>
      {isNavigating ? 'Logging out...' : 'Logout'}
    </button>
  );
}
```

---

## Navigation Guards

### Unsaved Changes Warning

```tsx
function useUnsavedChangesWarning(hasUnsavedChanges: boolean) {
  const navigate = useNavigate();
  const location = useLocation();
  const [showPrompt, setShowPrompt] = useState(false);
  const [nextLocation, setNextLocation] = useState<string | null>(null);
  
  // Block navigation if unsaved changes
  useEffect(() => {
    if (!hasUnsavedChanges) return;
    
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    
    window.addEventListener('beforeunload', handleBeforeUnload);
    
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [hasUnsavedChanges]);
  
  // Custom Link component that checks for unsaved changes
  const SafeLink = ({ to, children, ...props }: any) => {
    const handleClick = (e: React.MouseEvent) => {
      if (hasUnsavedChanges) {
        e.preventDefault();
        setNextLocation(to);
        setShowPrompt(true);
      }
    };
    
    return (
      <Link to={to} onClick={handleClick} {...props}>
        {children}
      </Link>
    );
  };
  
  const confirmNavigation = () => {
    if (nextLocation) {
      navigate(nextLocation);
    }
    setShowPrompt(false);
  };
  
  const cancelNavigation = () => {
    setShowPrompt(false);
    setNextLocation(null);
  };
  
  return {
    showPrompt,
    confirmNavigation,
    cancelNavigation,
    SafeLink
  };
}

// Usage
function EditForm() {
  const [formData, setFormData] = useState(initialData);
  const hasUnsavedChanges = !isEqual(formData, initialData);
  
  const {
    showPrompt,
    confirmNavigation,
    cancelNavigation,
    SafeLink
  } = useUnsavedChangesWarning(hasUnsavedChanges);
  
  return (
    <>
      <form>
        {/* Form fields */}
      </form>
      
      <SafeLink to="/dashboard">Back to Dashboard</SafeLink>
      
      {showPrompt && (
        <ConfirmDialog
          message="You have unsaved changes. Are you sure you want to leave?"
          onConfirm={confirmNavigation}
          onCancel={cancelNavigation}
        />
      )}
    </>
  );
}
```

---

### Role-Based Navigation

```tsx
function useRoleBasedNavigation() {
  const { user } = useAuth();
  const navigate = useNavigate();
  
  const navigateIfAllowed = (to: string, requiredRole?: string) => {
    if (requiredRole && !user?.roles.includes(requiredRole)) {
      navigate('/unauthorized', {
        state: { attempted: to, requiredRole }
      });
      return false;
    }
    
    navigate(to);
    return true;
  };
  
  return { navigateIfAllowed };
}

// Usage
function Component() {
  const { navigateIfAllowed } = useRoleBasedNavigation();
  
  const goToAdmin = () => {
    navigateIfAllowed('/admin', 'admin');
  };
  
  return <button onClick={goToAdmin}>Admin Panel</button>;
}
```

---

## Confirmation Dialogs

### Navigation Confirmation Pattern

```tsx
function useNavigationConfirmation() {
  const navigate = useNavigate();
  const [pendingNavigation, setPendingNavigation] = useState<string | null>(null);
  
  const confirmNavigate = (to: string, message?: string) => {
    const confirmed = window.confirm(
      message || 'Are you sure you want to leave this page?'
    );
    
    if (confirmed) {
      navigate(to);
    }
  };
  
  const promptNavigate = (to: string) => {
    setPendingNavigation(to);
  };
  
  const confirmPending = () => {
    if (pendingNavigation) {
      navigate(pendingNavigation);
      setPendingNavigation(null);
    }
  };
  
  const cancelPending = () => {
    setPendingNavigation(null);
  };
  
  return {
    confirmNavigate,
    promptNavigate,
    confirmPending,
    cancelPending,
    hasPending: !!pendingNavigation
  };
}

// Usage
function DeleteButton({ itemId }: { itemId: string }) {
  const { confirmNavigate } = useNavigationConfirmation();
  
  const handleDelete = async () => {
    await deleteItem(itemId);
    confirmNavigate('/items', 'Item deleted. Return to list?');
  };
  
  return <button onClick={handleDelete}>Delete</button>;
}
```

---

## Breadcrumb Navigation

### Dynamic Breadcrumbs

```tsx
interface BreadcrumbItem {
  label: string;
  path: string;
}

function useBreadcrumbs(): BreadcrumbItem[] {
  const location = useLocation();
  
  const breadcrumbs = useMemo(() => {
    const paths = location.pathname.split('/').filter(Boolean);
    
    return paths.map((path, index) => {
      const fullPath = '/' + paths.slice(0, index + 1).join('/');
      
      // Customize labels
      const label = path.charAt(0).toUpperCase() + path.slice(1);
      
      return {
        label,
        path: fullPath
      };
    });
  }, [location.pathname]);
  
  return [{ label: 'Home', path: '/' }, ...breadcrumbs];
}

// Component
function Breadcrumbs() {
  const breadcrumbs = useBreadcrumbs();
  
  return (
    <nav aria-label="Breadcrumb">
      <ol className="breadcrumb">
        {breadcrumbs.map((crumb, index) => (
          <li key={crumb.path}>
            {index < breadcrumbs.length - 1 ? (
              <Link to={crumb.path}>{crumb.label}</Link>
            ) : (
              <span>{crumb.label}</span>
            )}
            {index < breadcrumbs.length - 1 && ' / '}
          </li>
        ))}
      </ol>
    </nav>
  );
}
```

---

## Tab Navigation

### URL-Synced Tabs

```tsx
function TabNavigation() {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get('tab') || 'profile';
  
  const setActiveTab = (tab: string) => {
    setSearchParams({ tab });
  };
  
  return (
    <div>
      <div className="tabs">
        <button
          className={activeTab === 'profile' ? 'active' : ''}
          onClick={() => setActiveTab('profile')}
        >
          Profile
        </button>
        <button
          className={activeTab === 'settings' ? 'active' : ''}
          onClick={() => setActiveTab('settings')}
        >
          Settings
        </button>
        <button
          className={activeTab === 'billing' ? 'active' : ''}
          onClick={() => setActiveTab('billing')}
        >
          Billing
        </button>
      </div>
      
      <div className="tab-content">
        {activeTab === 'profile' && <ProfileTab />}
        {activeTab === 'settings' && <SettingsTab />}
        {activeTab === 'billing' && <BillingTab />}
      </div>
    </div>
  );
}
```

---

## Multi-Step Forms

### Wizard Navigation

```tsx
function useWizard(totalSteps: number) {
  const [searchParams, setSearchParams] = useSearchParams();
  const currentStep = parseInt(searchParams.get('step') || '1');
  
  const goToStep = (step: number) => {
    if (step >= 1 && step <= totalSteps) {
      setSearchParams({ step: step.toString() });
    }
  };
  
  const nextStep = () => goToStep(currentStep + 1);
  const prevStep = () => goToStep(currentStep - 1);
  
  const canGoNext = currentStep < totalSteps;
  const canGoPrev = currentStep > 1;
  
  return {
    currentStep,
    totalSteps,
    goToStep,
    nextStep,
    prevStep,
    canGoNext,
    canGoPrev,
    isFirstStep: currentStep === 1,
    isLastStep: currentStep === totalSteps
  };
}

// Usage
function RegistrationWizard() {
  const wizard = useWizard(3);
  const [formData, setFormData] = useState({});
  
  const handleNext = () => {
    // Validate current step
    if (validateStep(wizard.currentStep, formData)) {
      wizard.nextStep();
    }
  };
  
  const handleSubmit = async () => {
    await submitRegistration(formData);
    navigate('/success');
  };
  
  return (
    <div>
      <div className="wizard-progress">
        Step {wizard.currentStep} of {wizard.totalSteps}
      </div>
      
      <div className="wizard-content">
        {wizard.currentStep === 1 && <PersonalInfoStep data={formData} onChange={setFormData} />}
        {wizard.currentStep === 2 && <AddressStep data={formData} onChange={setFormData} />}
        {wizard.currentStep === 3 && <ReviewStep data={formData} />}
      </div>
      
      <div className="wizard-actions">
        {wizard.canGoPrev && (
          <button onClick={wizard.prevStep}>Previous</button>
        )}
        
        {wizard.canGoNext ? (
          <button onClick={handleNext}>Next</button>
        ) : (
          <button onClick={handleSubmit}>Submit</button>
        )}
      </div>
    </div>
  );
}
```

---

## Deep Linking

### Shareable URLs

```tsx
function ProductFilters() {
  const [searchParams, setSearchParams] = useSearchParams();
  
  // Read filters from URL
  const filters = {
    category: searchParams.get('category') || '',
    minPrice: searchParams.get('minPrice') || '',
    maxPrice: searchParams.get('maxPrice') || '',
    inStock: searchParams.get('inStock') === 'true'
  };
  
  // Update URL when filters change
  const updateFilters = (newFilters: Partial<typeof filters>) => {
    setSearchParams(prev => {
      Object.entries(newFilters).forEach(([key, value]) => {
        if (value) {
          prev.set(key, String(value));
        } else {
          prev.delete(key);
        }
      });
      return prev;
    });
  };
  
  // Generate shareable link
  const shareableLink = `${window.location.origin}${window.location.pathname}?${searchParams.toString()}`;
  
  const copyLink = () => {
    navigator.clipboard.writeText(shareableLink);
    toast.success('Link copied!');
  };
  
  return (
    <div>
      <select
        value={filters.category}
        onChange={e => updateFilters({ category: e.target.value })}
      >
        <option value="">All Categories</option>
        <option value="electronics">Electronics</option>
        <option value="clothing">Clothing</option>
      </select>
      
      <input
        type="number"
        placeholder="Min Price"
        value={filters.minPrice}
        onChange={e => updateFilters({ minPrice: e.target.value })}
      />
      
      <button onClick={copyLink}>Share Filters</button>
    </div>
  );
}
```

---

### State Restoration from URL

```tsx
function useURLState<T>(
  key: string,
  defaultValue: T
): [T, (value: T) => void] {
  const [searchParams, setSearchParams] = useSearchParams();
  
  const value = useMemo(() => {
    const param = searchParams.get(key);
    if (!param) return defaultValue;
    
    try {
      return JSON.parse(param) as T;
    } catch {
      return defaultValue;
    }
  }, [searchParams, key, defaultValue]);
  
  const setValue = useCallback((newValue: T) => {
    setSearchParams(prev => {
      prev.set(key, JSON.stringify(newValue));
      return prev;
    });
  }, [key, setSearchParams]);
  
  return [value, setValue];
}

// Usage
function Dashboard() {
  const [dateRange, setDateRange] = useURLState('dateRange', {
    start: '2024-01-01',
    end: '2024-12-31'
  });
  
  const [selectedMetrics, setSelectedMetrics] = useURLState('metrics', ['revenue', 'users']);
  
  // URL: /dashboard?dateRange={"start":"2024-01-01","end":"2024-12-31"}&metrics=["revenue","users"]
  
  return (
    <div>
      <DateRangePicker value={dateRange} onChange={setDateRange} />
      <MetricsSelector value={selectedMetrics} onChange={setSelectedMetrics} />
    </div>
  );
}
```

---

## Interview Questions

### Mid Level

**Q: How would you implement a "back to previous page" button that works correctly even if the user came from an external site?**

✅ **Strong Answer**:
"I'd use a combination of `useNavigate` and checking navigation history:

```tsx
function BackButton() {
  const navigate = useNavigate();
  const location = useLocation();
  
  const handleBack = () => {
    // Check if there's history in this session
    if (window.history.state && window.history.state.idx > 0) {
      // User navigated within app - go back
      navigate(-1);
    } else {
      // User came from external site or direct link - go to default
      navigate('/');
    }
  };
  
  return <button onClick={handleBack}>Back</button>;
}
```

**Better approach with fallback:**
```tsx
function useSmartBack(fallbackPath = '/') {
  const navigate = useNavigate();
  const location = useLocation();
  
  const goBack = () => {
    // Check if state has 'from' location
    if (location.state?.from) {
      navigate(location.state.from);
      return;
    }
    
    // Check history
    if (window.history.state?.idx > 0) {
      navigate(-1);
    } else {
      navigate(fallbackPath);
    }
  };
  
  return goBack;
}

// Usage
function ProductPage() {
  const goBack = useSmartBack('/products');
  
  return <button onClick={goBack}>Back</button>;
}
```

**Why this works:**
1. Checks for explicit 'from' state first
2. Falls back to browser history
3. Has safe default if no history

**Real scenario:**
User clicks email link → lands on product page → clicks back → goes to products list (not email)."

---

### Senior Level

**Q: Design a navigation system for a complex dashboard with persistent filters, tab state, and scroll position across route changes. How would you handle URL state, performance, and user experience?**

✅ **Strong Answer**:
"I'd build a comprehensive URL state management system:

```tsx
// 1. URL State Manager
interface DashboardState {
  filters: {
    dateRange: { start: string; end: string };
    categories: string[];
    status: string[];
  };
  activeTab: string;
  scrollPosition: number;
  sortBy: string;
  sortOrder: 'asc' | 'desc';
}

function useURLStateManager() {
  const [searchParams, setSearchParams] = useSearchParams();
  
  // Decode state from URL
  const state = useMemo((): DashboardState => {
    const encoded = searchParams.get('state');
    if (!encoded) return defaultState;
    
    try {
      return JSON.parse(atob(encoded));
    } catch {
      return defaultState;
    }
  }, [searchParams]);
  
  // Encode and update URL
  const setState = useCallback((updates: Partial<DashboardState>) => {
    const newState = { ...state, ...updates };
    const encoded = btoa(JSON.stringify(newState));
    
    setSearchParams({ state: encoded }, { replace: true });
  }, [state, setSearchParams]);
  
  return [state, setState] as const;
}

// 2. Scroll Position Restoration
function useScrollRestoration(key: string) {
  const location = useLocation();
  const scrollPositions = useRef<Map<string, number>>(new Map());
  
  useEffect(() => {
    // Save scroll position before leaving
    return () => {
      scrollPositions.current.set(
        location.pathname + location.search,
        window.scrollY
      );
    };
  }, [location]);
  
  useEffect(() => {
    // Restore scroll position
    const saved = scrollPositions.current.get(
      location.pathname + location.search
    );
    
    if (saved !== undefined) {
      window.scrollTo(0, saved);
    } else {
      window.scrollTo(0, 0);
    }
  }, [location]);
}

// 3. Performance: Debounced URL Updates
function useDebouncedURLState<T>(
  key: string,
  defaultValue: T,
  delay = 500
) {
  const [searchParams, setSearchParams] = useSearchParams();
  const [localValue, setLocalValue] = useState<T>(() => {
    const param = searchParams.get(key);
    return param ? JSON.parse(param) : defaultValue;
  });
  
  // Debounce URL updates
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearchParams(prev => {
        prev.set(key, JSON.stringify(localValue));
        return prev;
      }, { replace: true });
    }, delay);
    
    return () => clearTimeout(timer);
  }, [localValue, key, delay]);
  
  return [localValue, setLocalValue] as const;
}

// 4. Complete Dashboard Implementation
function Dashboard() {
  const [state, setState] = useURLStateManager();
  useScrollRestoration('dashboard');
  
  // Debounced filters for performance
  const [filters, setFilters] = useDebouncedURLState('filters', state.filters);
  
  // Immediate tab switching
  const setActiveTab = (tab: string) => {
    setState({ activeTab: tab });
  };
  
  // Shareable link generation
  const generateShareLink = () => {
    const url = new URL(window.location.href);
    // Clean URL for sharing
    const shareState = {
      filters: state.filters,
      activeTab: state.activeTab
    };
    url.searchParams.set('state', btoa(JSON.stringify(shareState)));
    
    return url.toString();
  };
  
  return (
    <div>
      <Filters value={filters} onChange={setFilters} />
      
      <Tabs activeTab={state.activeTab} onChange={setActiveTab}>
        <Tab id="overview">Overview</Tab>
        <Tab id="analytics">Analytics</Tab>
      </Tabs>
      
      <DataTable
        data={filteredData}
        sortBy={state.sortBy}
        sortOrder={state.sortOrder}
        onSort={(field, order) => setState({ sortBy: field, sortOrder: order })}
      />
      
      <button onClick={() => {
        const link = generateShareLink();
        navigator.clipboard.writeText(link);
      }}>
        Share Dashboard
      </button>
    </div>
  );
}
```

**Key features:**

1. **URL State Encoding**
   - Base64 encode complex state
   - Single URL param for all state
   - Shareable links work perfectly

2. **Performance Optimizations**
   - Debounce filter updates (avoid URL spam)
   - Replace history for filters (no back button spam)
   - Memoize state parsing

3. **Scroll Restoration**
   - Save position per route
   - Restore on back navigation
   - Reset on new navigation

4. **User Experience**
   - Filters persist across refresh
   - Shareable dashboard configurations
   - Browser back/forward works correctly
   - No flash of unstyled content

**Real implementation:**
Analytics dashboard with 20+ filters:
- URL state: 1KB compressed
- Filter updates: Debounced 500ms
- Scroll restoration: Instant
- Share links: 100% accurate state restoration

**Trade-offs:**
- URL length (solved with compression)
- History pollution (solved with replace)
- Performance (solved with debouncing)

This pattern scales to extremely complex dashboards while maintaining great UX."

---

## Summary

✅ **useNavigate for programmatic navigation** - After forms, auth, etc.  
✅ **useLocation for route tracking** - Analytics, state access  
✅ **useSearchParams for URL state** - Filters, tabs, pagination  
✅ **Navigation guards** - Unsaved changes, role checks  
✅ **Confirmation dialogs** - Prevent accidental navigation  
✅ **Breadcrumbs** - Show navigation hierarchy  
✅ **URL-synced tabs** - Shareable tab states  
✅ **Multi-step forms** - Wizard navigation with URL state  
✅ **Deep linking** - Shareable, bookmarkable URLs  

---

## Next Chapter

Continue to [Chapter 23: Route Guards & Protected Routes](./23-route-guards.md)

---

**Chapter 22 Complete** ✅  
You now understand navigation patterns at a production engineer level.
