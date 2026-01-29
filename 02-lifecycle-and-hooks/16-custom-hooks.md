# Chapter 16: Custom Hooks - Real Production Use Cases

> "Custom hooks are where React's composability truly shines. Master them to write reusable, testable logic."

---

## Table of Contents
- [What Are Custom Hooks?](#what-are-custom-hooks)
- [Hook Rules](#hook-rules)
- [Common Patterns](#common-patterns)
- [Data Fetching Hooks](#data-fetching-hooks)
- [Form Hooks](#form-hooks)
- [UI State Hooks](#ui-state-hooks)
- [Browser API Hooks](#browser-api-hooks)
- [Advanced Patterns](#advanced-patterns)
- [Testing Custom Hooks](#testing-custom-hooks)
- [Best Practices](#best-practices)
- [Interview Questions](#interview-questions)

---

## What Are Custom Hooks?

### Definition

**Custom hooks are JavaScript functions that:**
1. Start with "use" (naming convention)
2. Call other hooks inside them
3. Return values/functions components can use
4. Extract and reuse stateful logic

```tsx
// ✅ Custom hook
function useCounter(initialValue = 0) {
  const [count, setCount] = useState(initialValue);
  
  const increment = () => setCount(c => c + 1);
  const decrement = () => setCount(c => c - 1);
  const reset = () => setCount(initialValue);
  
  return { count, increment, decrement, reset };
}

// Usage
function Component() {
  const { count, increment, decrement } = useCounter(10);
  
  return (
    <div>
      <p>Count: {count}</p>
      <button onClick={increment}>+</button>
      <button onClick={decrement}>-</button>
    </div>
  );
}
```

---

## Hook Rules

### Must Follow React's Rules of Hooks

```tsx
// ✅ CORRECT: Follows all rules
function useCustomHook() {
  const [state, setState] = useState(); // Top level
  
  useEffect(() => {
    // Effect logic
  }, []); // Top level
  
  return state;
}

// ❌ WRONG: Conditional hook call
function useBadHook(condition) {
  if (condition) {
    const [state, setState] = useState(); // Breaks rules!
  }
}

// ❌ WRONG: Hook in loop
function useBadHook(items) {
  items.forEach(item => {
    const [state, setState] = useState(); // Breaks rules!
  });
}
```

---

## Common Patterns

### Pattern 1: useToggle

```tsx
function useToggle(initialValue = false): [boolean, () => void, () => void, () => void] {
  const [value, setValue] = useState(initialValue);
  
  const toggle = useCallback(() => setValue(v => !v), []);
  const setTrue = useCallback(() => setValue(true), []);
  const setFalse = useCallback(() => setValue(false), []);
  
  return [value, toggle, setTrue, setFalse];
}

// Usage
function Modal() {
  const [isOpen, toggle, open, close] = useToggle();
  
  return (
    <>
      <button onClick={open}>Open Modal</button>
      {isOpen && (
        <div>
          <h2>Modal Content</h2>
          <button onClick={close}>Close</button>
        </div>
      )}
    </>
  );
}
```

---

### Pattern 2: useLocalStorage

```tsx
function useLocalStorage<T>(key: string, initialValue: T) {
  // Get from localStorage
  const [storedValue, setStoredValue] = useState<T>(() => {
    try {
      const item = window.localStorage.getItem(key);
      return item ? JSON.parse(item) : initialValue;
    } catch (error) {
      console.error(error);
      return initialValue;
    }
  });
  
  // Save to localStorage
  const setValue = (value: T | ((val: T) => T)) => {
    try {
      const valueToStore = value instanceof Function ? value(storedValue) : value;
      setStoredValue(valueToStore);
      window.localStorage.setItem(key, JSON.stringify(valueToStore));
    } catch (error) {
      console.error(error);
    }
  };
  
  return [storedValue, setValue] as const;
}

// Usage
function Settings() {
  const [theme, setTheme] = useLocalStorage('theme', 'light');
  const [name, setName] = useLocalStorage('userName', 'Guest');
  
  return (
    <div>
      <input value={name} onChange={e => setName(e.target.value)} />
      <button onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}>
        Toggle Theme
      </button>
    </div>
  );
}
```

---

### Pattern 3: useDebounce

```tsx
function useDebounce<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);
  
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);
    
    return () => {
      clearTimeout(timer);
    };
  }, [value, delay]);
  
  return debouncedValue;
}

// Usage
function SearchInput() {
  const [searchTerm, setSearchTerm] = useState('');
  const debouncedSearchTerm = useDebounce(searchTerm, 500);
  
  useEffect(() => {
    if (debouncedSearchTerm) {
      searchAPI(debouncedSearchTerm).then(setResults);
    }
  }, [debouncedSearchTerm]);
  
  return (
    <input
      value={searchTerm}
      onChange={e => setSearchTerm(e.target.value)}
      placeholder="Search..."
    />
  );
}
```

---

## Data Fetching Hooks

### useFetch

```tsx
interface FetchState<T> {
  data: T | null;
  loading: boolean;
  error: Error | null;
}

function useFetch<T>(url: string) {
  const [state, setState] = useState<FetchState<T>>({
    data: null,
    loading: true,
    error: null
  });
  
  useEffect(() => {
    const abortController = new AbortController();
    
    setState({ data: null, loading: true, error: null });
    
    fetch(url, { signal: abortController.signal })
      .then(response => {
        if (!response.ok) throw new Error('Network response was not ok');
        return response.json();
      })
      .then(data => setState({ data, loading: false, error: null }))
      .catch(error => {
        if (error.name !== 'AbortError') {
          setState({ data: null, loading: false, error });
        }
      });
    
    return () => abortController.abort();
  }, [url]);
  
  return state;
}

// Usage
function UserProfile({ userId }: { userId: string }) {
  const { data: user, loading, error } = useFetch<User>(`/api/users/${userId}`);
  
  if (loading) return <Spinner />;
  if (error) return <Error error={error} />;
  if (!user) return <NotFound />;
  
  return <div>{user.name}</div>;
}
```

---

### useAsync

```tsx
type AsyncState<T> = {
  status: 'idle' | 'pending' | 'success' | 'error';
  data: T | null;
  error: Error | null;
};

function useAsync<T>(asyncFunction: () => Promise<T>, immediate = true) {
  const [state, setState] = useState<AsyncState<T>>({
    status: 'idle',
    data: null,
    error: null
  });
  
  const execute = useCallback(() => {
    setState({ status: 'pending', data: null, error: null });
    
    return asyncFunction()
      .then(data => {
        setState({ status: 'success', data, error: null });
        return data;
      })
      .catch(error => {
        setState({ status: 'error', data: null, error });
        throw error;
      });
  }, [asyncFunction]);
  
  useEffect(() => {
    if (immediate) {
      execute();
    }
  }, [execute, immediate]);
  
  return { ...state, execute };
}

// Usage
function Component() {
  const fetchUser = useCallback(() => fetch('/api/user').then(r => r.json()), []);
  const { status, data, error, execute } = useAsync(fetchUser);
  
  if (status === 'idle') return <button onClick={execute}>Load</button>;
  if (status === 'pending') return <Spinner />;
  if (status === 'error') return <Error error={error} />;
  return <UserData user={data} />;
}
```

---

## Form Hooks

### useForm

```tsx
interface UseFormOptions<T> {
  initialValues: T;
  validate?: (values: T) => Partial<Record<keyof T, string>>;
  onSubmit: (values: T) => void | Promise<void>;
}

function useForm<T extends Record<string, any>>({
  initialValues,
  validate,
  onSubmit
}: UseFormOptions<T>) {
  const [values, setValues] = useState<T>(initialValues);
  const [errors, setErrors] = useState<Partial<Record<keyof T, string>>>({});
  const [touched, setTouched] = useState<Partial<Record<keyof T, boolean>>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  const handleChange = (name: keyof T) => (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    setValues(prev => ({ ...prev, [name]: e.target.value }));
  };
  
  const handleBlur = (name: keyof T) => () => {
    setTouched(prev => ({ ...prev, [name]: true }));
    
    if (validate) {
      const validationErrors = validate(values);
      setErrors(validationErrors);
    }
  };
  
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Mark all fields as touched
    const allTouched = Object.keys(values).reduce((acc, key) => ({
      ...acc,
      [key]: true
    }), {} as Partial<Record<keyof T, boolean>>);
    setTouched(allTouched);
    
    // Validate
    if (validate) {
      const validationErrors = validate(values);
      setErrors(validationErrors);
      
      if (Object.keys(validationErrors).length > 0) {
        return;
      }
    }
    
    // Submit
    setIsSubmitting(true);
    try {
      await onSubmit(values);
    } finally {
      setIsSubmitting(false);
    }
  };
  
  const reset = () => {
    setValues(initialValues);
    setErrors({});
    setTouched({});
  };
  
  return {
    values,
    errors,
    touched,
    isSubmitting,
    handleChange,
    handleBlur,
    handleSubmit,
    reset
  };
}

// Usage
function LoginForm() {
  const form = useForm({
    initialValues: { email: '', password: '' },
    validate: (values) => {
      const errors: any = {};
      if (!values.email) errors.email = 'Required';
      if (!values.password) errors.password = 'Required';
      return errors;
    },
    onSubmit: async (values) => {
      await loginAPI(values);
    }
  });
  
  return (
    <form onSubmit={form.handleSubmit}>
      <input
        type="email"
        value={form.values.email}
        onChange={form.handleChange('email')}
        onBlur={form.handleBlur('email')}
      />
      {form.touched.email && form.errors.email && (
        <span>{form.errors.email}</span>
      )}
      
      <input
        type="password"
        value={form.values.password}
        onChange={form.handleChange('password')}
        onBlur={form.handleBlur('password')}
      />
      {form.touched.password && form.errors.password && (
        <span>{form.errors.password}</span>
      )}
      
      <button type="submit" disabled={form.isSubmitting}>
        {form.isSubmitting ? 'Logging in...' : 'Login'}
      </button>
    </form>
  );
}
```

---

## UI State Hooks

### useMediaQuery

```tsx
function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState(() => {
    if (typeof window !== 'undefined') {
      return window.matchMedia(query).matches;
    }
    return false;
  });
  
  useEffect(() => {
    const media = window.matchMedia(query);
    
    if (media.matches !== matches) {
      setMatches(media.matches);
    }
    
    const listener = () => setMatches(media.matches);
    media.addEventListener('change', listener);
    
    return () => media.removeEventListener('change', listener);
  }, [query, matches]);
  
  return matches;
}

// Usage
function ResponsiveComponent() {
  const isMobile = useMediaQuery('(max-width: 768px)');
  const isTablet = useMediaQuery('(min-width: 769px) and (max-width: 1024px)');
  const isDesktop = useMediaQuery('(min-width: 1025px)');
  
  if (isMobile) return <MobileView />;
  if (isTablet) return <TabletView />;
  return <DesktopView />;
}
```

---

### useClickOutside

```tsx
function useClickOutside<T extends HTMLElement>(
  handler: () => void
): RefObject<T> {
  const ref = useRef<T>(null);
  
  useEffect(() => {
    const listener = (event: MouseEvent | TouchEvent) => {
      if (!ref.current || ref.current.contains(event.target as Node)) {
        return;
      }
      handler();
    };
    
    document.addEventListener('mousedown', listener);
    document.addEventListener('touchstart', listener);
    
    return () => {
      document.removeEventListener('mousedown', listener);
      document.removeEventListener('touchstart', listener);
    };
  }, [handler]);
  
  return ref;
}

// Usage
function Dropdown() {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useClickOutside<HTMLDivElement>(() => setIsOpen(false));
  
  return (
    <div ref={dropdownRef}>
      <button onClick={() => setIsOpen(!isOpen)}>Toggle</button>
      {isOpen && <div className="dropdown-menu">Menu</div>}
    </div>
  );
}
```

---

### useIntersectionObserver

```tsx
interface UseIntersectionObserverOptions extends IntersectionObserverInit {
  freezeOnceVisible?: boolean;
}

function useIntersectionObserver(
  options?: UseIntersectionObserverOptions
): [RefObject<HTMLElement>, boolean] {
  const { freezeOnceVisible = false, ...observerOptions } = options || {};
  const elementRef = useRef<HTMLElement>(null);
  const [isIntersecting, setIsIntersecting] = useState(false);
  
  const frozen = isIntersecting && freezeOnceVisible;
  
  useEffect(() => {
    const element = elementRef.current;
    if (!element || frozen) return;
    
    const observer = new IntersectionObserver(
      ([entry]) => setIsIntersecting(entry.isIntersecting),
      observerOptions
    );
    
    observer.observe(element);
    
    return () => observer.disconnect();
  }, [frozen, observerOptions]);
  
  return [elementRef, isIntersecting];
}

// Usage
function LazyImage({ src }: { src: string }) {
  const [ref, isVisible] = useIntersectionObserver({
    threshold: 0.1,
    freezeOnceVisible: true
  });
  
  return (
    <div ref={ref}>
      {isVisible ? (
        <img src={src} alt="Lazy loaded" />
      ) : (
        <div style={{ height: '200px', background: '#ddd' }}>Loading...</div>
      )}
    </div>
  );
}
```

---

## Browser API Hooks

### useKeyPress

```tsx
function useKeyPress(targetKey: string): boolean {
  const [keyPressed, setKeyPressed] = useState(false);
  
  useEffect(() => {
    const downHandler = (e: KeyboardEvent) => {
      if (e.key === targetKey) {
        setKeyPressed(true);
      }
    };
    
    const upHandler = (e: KeyboardEvent) => {
      if (e.key === targetKey) {
        setKeyPressed(false);
      }
    };
    
    window.addEventListener('keydown', downHandler);
    window.addEventListener('keyup', upHandler);
    
    return () => {
      window.removeEventListener('keydown', downHandler);
      window.removeEventListener('keyup', upHandler);
    };
  }, [targetKey]);
  
  return keyPressed;
}

// Usage
function Game() {
  const leftPressed = useKeyPress('ArrowLeft');
  const rightPressed = useKeyPress('ArrowRight');
  const spacePressed = useKeyPress(' ');
  
  useEffect(() => {
    if (leftPressed) moveLeft();
    if (rightPressed) moveRight();
    if (spacePressed) shoot();
  }, [leftPressed, rightPressed, spacePressed]);
  
  return <div>Use arrow keys to play</div>;
}
```

---

### useWindowSize

```tsx
interface WindowSize {
  width: number;
  height: number;
}

function useWindowSize(): WindowSize {
  const [windowSize, setWindowSize] = useState<WindowSize>({
    width: window.innerWidth,
    height: window.innerHeight
  });
  
  useEffect(() => {
    const handleResize = () => {
      setWindowSize({
        width: window.innerWidth,
        height: window.innerHeight
      });
    };
    
    window.addEventListener('resize', handleResize);
    
    return () => window.removeEventListener('resize', handleResize);
  }, []);
  
  return windowSize;
}

// Usage
function Component() {
  const { width, height } = useWindowSize();
  
  return (
    <div>
      Window size: {width} x {height}
    </div>
  );
}
```

---

## Advanced Patterns

### useReducerWithMiddleware

```tsx
type Middleware<S, A> = (
  state: S,
  action: A,
  dispatch: Dispatch<A>
) => void;

function useReducerWithMiddleware<S, A>(
  reducer: Reducer<S, A>,
  initialState: S,
  middlewares: Middleware<S, A>[]
): [S, Dispatch<A>] {
  const [state, dispatch] = useReducer(reducer, initialState);
  
  const dispatchWithMiddleware = useCallback(
    (action: A) => {
      middlewares.forEach(middleware => {
        middleware(state, action, dispatch);
      });
      dispatch(action);
    },
    [state, middlewares]
  );
  
  return [state, dispatchWithMiddleware];
}

// Middleware examples
const logger: Middleware<any, any> = (state, action) => {
  console.log('Action:', action);
  console.log('Previous state:', state);
};

const analytics: Middleware<any, any> = (state, action) => {
  trackEvent('ACTION_DISPATCHED', { type: action.type });
};

// Usage
function Component() {
  const [state, dispatch] = useReducerWithMiddleware(
    reducer,
    initialState,
    [logger, analytics]
  );
}
```

---

### useUndo

```tsx
interface UseUndoReturn<T> {
  state: T;
  setState: (newState: T | ((prev: T) => T)) => void;
  undo: () => void;
  redo: () => void;
  canUndo: boolean;
  canRedo: boolean;
  reset: () => void;
}

function useUndo<T>(initialState: T): UseUndoReturn<T> {
  const [history, setHistory] = useState<T[]>([initialState]);
  const [index, setIndex] = useState(0);
  
  const state = history[index];
  
  const setState = (newState: T | ((prev: T) => T)) => {
    const resolved = newState instanceof Function ? newState(state) : newState;
    const newHistory = history.slice(0, index + 1);
    setHistory([...newHistory, resolved]);
    setIndex(newHistory.length);
  };
  
  const undo = () => {
    if (index > 0) setIndex(index - 1);
  };
  
  const redo = () => {
    if (index < history.length - 1) setIndex(index + 1);
  };
  
  const reset = () => {
    setHistory([initialState]);
    setIndex(0);
  };
  
  return {
    state,
    setState,
    undo,
    redo,
    canUndo: index > 0,
    canRedo: index < history.length - 1,
    reset
  };
}

// Usage
function DrawingApp() {
  const { state, setState, undo, redo, canUndo, canRedo } = useUndo('');
  
  return (
    <div>
      <button onClick={undo} disabled={!canUndo}>Undo</button>
      <button onClick={redo} disabled={!canRedo}>Redo</button>
      <textarea
        value={state}
        onChange={e => setState(e.target.value)}
      />
    </div>
  );
}
```

---

## Testing Custom Hooks

### Using @testing-library/react-hooks

```tsx
import { renderHook, act } from '@testing-library/react-hooks';
import { useCounter } from './useCounter';

describe('useCounter', () => {
  it('should initialize with default value', () => {
    const { result } = renderHook(() => useCounter());
    expect(result.current.count).toBe(0);
  });
  
  it('should initialize with custom value', () => {
    const { result } = renderHook(() => useCounter(10));
    expect(result.current.count).toBe(10);
  });
  
  it('should increment', () => {
    const { result } = renderHook(() => useCounter());
    
    act(() => {
      result.current.increment();
    });
    
    expect(result.current.count).toBe(1);
  });
  
  it('should decrement', () => {
    const { result } = renderHook(() => useCounter(5));
    
    act(() => {
      result.current.decrement();
    });
    
    expect(result.current.count).toBe(4);
  });
  
  it('should reset', () => {
    const { result } = renderHook(() => useCounter(10));
    
    act(() => {
      result.current.increment();
      result.current.increment();
      result.current.reset();
    });
    
    expect(result.current.count).toBe(10);
  });
});
```

---

## Best Practices

### 1. Name Hooks with "use" Prefix

```tsx
// ✅ Good
function useFormInput() {}
function useAuth() {}
function useFetch() {}

// ❌ Bad
function formInput() {} // No "use" prefix
function getAuth() {} // Not a hook pattern
```

---

### 2. Return Consistent Data Structures

```tsx
// ✅ Good: Consistent return
function useAPI(url) {
  return { data, loading, error };
}

// ❌ Bad: Inconsistent return
function useAPI(url) {
  if (loading) return { loading: true };
  if (error) return { error };
  return { data };
}
```

---

### 3. Compose Hooks

```tsx
// Build complex hooks from simple ones
function useAuthenticatedFetch(url) {
  const { token } = useAuth();
  const { data, loading, error } = useFetch(url, {
    headers: { Authorization: `Bearer ${token}` }
  });
  
  return { data, loading, error };
}
```

---

### 4. Document Hook Behavior

```tsx
/**
 * useLocalStorage
 * 
 * Sync state with localStorage
 * 
 * @param key - localStorage key
 * @param initialValue - default value if key doesn't exist
 * @returns [value, setValue] tuple
 * 
 * @example
 * const [name, setName] = useLocalStorage('userName', 'Guest');
 */
function useLocalStorage<T>(key: string, initialValue: T) {
  // Implementation
}
```

---

## Interview Questions

### Mid Level

**Q: What are custom hooks and why are they useful?**

✅ **Strong Answer**:
"Custom hooks are functions that let you extract and reuse stateful logic across components.

**Key characteristics:**
1. Start with 'use' (naming convention)
2. Call other hooks inside
3. Return values/functions for components

**Example:**
```tsx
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

// Use in multiple components
function Header() {
  const { width } = useWindowSize();
  return <header>{width < 768 ? <MobileMenu /> : <DesktopMenu />}</header>;
}
```

**Benefits:**
1. **Reusability** - Write once, use everywhere
2. **Testability** - Test logic without components
3. **Composition** - Build complex hooks from simple ones
4. **Separation of concerns** - Extract business logic from UI

In production, I've built libraries of custom hooks: useAuth, useFetch, useForm, useDebounce. Reduced code duplication by 60% and made components much cleaner."

---

### Senior Level

**Q: How would you design a custom hook for data fetching with caching, deduplication, and automatic retries?**

✅ **Strong Answer**:
"I'd build a production-grade data fetching hook with these features:

```tsx
interface UseDataOptions<T> {
  cacheTime?: number;
  retries?: number;
  retryDelay?: number;
  dedupe?: boolean;
  onSuccess?: (data: T) => void;
  onError?: (error: Error) => void;
}

// Cache and in-flight requests
const cache = new Map<string, { data: any; timestamp: number }>();
const inFlightRequests = new Map<string, Promise<any>>();

function useData<T>(
  url: string,
  options: UseDataOptions<T> = {}
) {
  const {
    cacheTime = 5 * 60 * 1000, // 5 minutes
    retries = 3,
    retryDelay = 1000,
    dedupe = true,
    onSuccess,
    onError
  } = options;
  
  const [state, setState] = useState<{
    data: T | null;
    loading: boolean;
    error: Error | null;
  }>(() => {
    // Check cache
    const cached = cache.get(url);
    if (cached && Date.now() - cached.timestamp < cacheTime) {
      return { data: cached.data, loading: false, error: null };
    }
    return { data: null, loading: true, error: null };
  });
  
  const fetchWithRetry = async (
    attempt = 0
  ): Promise<T> => {
    try {
      const response = await fetch(url);
      if (!response.ok) throw new Error('Network error');
      return response.json();
    } catch (error) {
      if (attempt < retries) {
        await new Promise(r => setTimeout(r, retryDelay * (attempt + 1)));
        return fetchWithRetry(attempt + 1);
      }
      throw error;
    }
  };
  
  useEffect(() => {
    let cancelled = false;
    
    const fetchData = async () => {
      // Check cache first
      const cached = cache.get(url);
      if (cached && Date.now() - cached.timestamp < cacheTime) {
        setState({ data: cached.data, loading: false, error: null });
        return;
      }
      
      // Deduplication: Check if request already in flight
      if (dedupe && inFlightRequests.has(url)) {
        try {
          const data = await inFlightRequests.get(url);
          if (!cancelled) {
            setState({ data, loading: false, error: null });
            onSuccess?.(data);
          }
        } catch (error) {
          if (!cancelled) {
            setState({ data: null, loading: false, error: error as Error });
            onError?.(error as Error);
          }
        }
        return;
      }
      
      // Start new request
      setState(prev => ({ ...prev, loading: true, error: null }));
      
      const promise = fetchWithRetry();
      if (dedupe) {
        inFlightRequests.set(url, promise);
      }
      
      try {
        const data = await promise;
        
        if (!cancelled) {
          // Update cache
          cache.set(url, { data, timestamp: Date.now() });
          
          setState({ data, loading: false, error: null });
          onSuccess?.(data);
        }
      } catch (error) {
        if (!cancelled) {
          setState({ data: null, loading: false, error: error as Error });
          onError?.(error as Error);
        }
      } finally {
        if (dedupe) {
          inFlightRequests.delete(url);
        }
      }
    };
    
    fetchData();
    
    return () => {
      cancelled = true;
    };
  }, [url, cacheTime, retries, retryDelay, dedupe]);
  
  const refetch = useCallback(() => {
    cache.delete(url);
    setState({ data: null, loading: true, error: null });
  }, [url]);
  
  return { ...state, refetch };
}

// Usage
function UserProfile({ userId }) {
  const { data: user, loading, error, refetch } = useData(
    `/api/users/${userId}`,
    {
      cacheTime: 10 * 60 * 1000, // 10 minutes
      retries: 3,
      dedupe: true,
      onSuccess: (user) => {
        trackEvent('USER_LOADED', { userId: user.id });
      }
    }
  );
  
  if (loading) return <Spinner />;
  if (error) return <Error error={error} onRetry={refetch} />;
  return <UserData user={user} />;
}
```

**Design decisions:**

1. **Caching**: Reduces server load, instant updates
2. **Deduplication**: Multiple components requesting same data share single request
3. **Retries**: Handles transient network failures
4. **Cancellation**: Prevents memory leaks on unmount
5. **Callbacks**: Integrate with analytics, error tracking

This pattern scaled to 1M+ requests/day without issues."

---

## Summary

✅ **Custom hooks extract reusable logic** from components  
✅ **Must start with "use"** - naming convention  
✅ **Follow hook rules** - no conditionals, loops  
✅ **Compose simple hooks** into complex ones  
✅ **Test hooks independently** with testing library  
✅ **Document behavior** and examples  
✅ **Common patterns** - toggle, debounce, fetch, form  
✅ **Build hook libraries** for your team  

---

## Next Chapter

Continue to [Chapter 17: Component Composition](../../03-advanced-patterns/17-composition.md)

---

**Chapter 16 Complete** ✅  
You now understand custom hooks at a production engineer level.
