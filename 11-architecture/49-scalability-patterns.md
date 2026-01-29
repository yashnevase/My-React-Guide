# Chapter 49: Scalability Patterns

> "Build React applications that scale. Learn patterns for handling growth in users, data, and complexity."

---

## Table of Contents
- [Performance Scalability](#performance-scalability)
- [Data Scalability](#data-scalability)
- [Team Scalability](#team-scalability)
- [Code Scalability](#code-scalability)
- [Infrastructure Scalability](#infrastructure-scalability)
- [Monitoring & Analytics](#monitoring--analytics)
- [Scaling Strategies](#scaling-strategies)
- [Case Studies](#case-studies)
- [Interview Questions](#interview-questions)

---

## Performance Scalability

### Virtual Scrolling

```tsx
// Virtual scrolling for large lists
interface VirtualScrollProps<T> {
  items: T[];
  itemHeight: number;
  containerHeight: number;
  renderItem: (item: T, index: number) => React.ReactNode;
  overscan?: number;
}

function VirtualScroll<T>({
  items,
  itemHeight,
  containerHeight,
  renderItem,
  overscan = 5
}: VirtualScrollProps<T>) {
  const [scrollTop, setScrollTop] = useState(0);
  
  const visibleStart = Math.floor(scrollTop / itemHeight);
  const visibleEnd = Math.min(
    visibleStart + Math.ceil(containerHeight / itemHeight),
    items.length - 1
  );
  
  const startIndex = Math.max(0, visibleStart - overscan);
  const endIndex = Math.min(items.length - 1, visibleEnd + overscan);
  
  const visibleItems = items.slice(startIndex, endIndex + 1);
  
  const totalHeight = items.length * itemHeight;
  const offsetY = startIndex * itemHeight;
  
  return (
    <div
      style={{
        height: containerHeight,
        overflow: 'auto'
      }}
      onScroll={(e) => setScrollTop(e.currentTarget.scrollTop)}
    >
      <div style={{ height: totalHeight, position: 'relative' }}>
        <div style={{ transform: `translateY(${offsetY}px)` }}>
          {visibleItems.map((item, index) => (
            <div
              key={startIndex + index}
              style={{ height: itemHeight }}
            >
              {renderItem(item, startIndex + index)}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// Usage with 1M+ items
const MassiveList: React.FC = () => {
  const items = useMemo(() => 
    Array.from({ length: 1000000 }, (_, i) => ({
      id: i,
      name: `Item ${i}`,
      value: Math.random()
    }))
  , []);
  
  return (
    <VirtualScroll
      items={items}
      itemHeight={50}
      containerHeight={600}
      renderItem={(item) => (
        <div style={{ padding: '10px', borderBottom: '1px solid #eee' }}>
          {item.name} - {item.value.toFixed(2)}
        </div>
      )}
    />
  );
};
```

---

### Efficient State Management

```tsx
// Normalized state for scalability
interface NormalizedState<T> {
  byId: Record<string, T>;
  allIds: string[];
  loading: boolean;
  error: string | null;
}

// Reducer with normalized state
function createNormalizedReducer<T>(entityName: string) {
  const initialState: NormalizedState<T> = {
    byId: {},
    allIds: [],
    loading: false,
    error: null
  };
  
  return (state = initialState, action: any): NormalizedState<T> => {
    switch (action.type) {
      case `FETCH_${entityName.toUpperCase()}_REQUEST`:
        return { ...state, loading: true, error: null };
        
      case `FETCH_${entityName.toUpperCase()}_SUCCESS`:
        const byId = action.payload.reduce((acc: Record<string, T>, item: T & { id: string }) => {
          acc[item.id] = item;
          return acc;
        }, {});
        
        return {
          ...state,
          byId,
          allIds: Object.keys(byId),
          loading: false,
          error: null
        };
        
      case `CREATE_${entityName.toUpperCase()}_SUCCESS`:
        return {
          ...state,
          byId: {
            ...state.byId,
            [action.payload.id]: action.payload
          },
          allIds: [...state.allIds, action.payload.id]
        };
        
      case `UPDATE_${entityName.toUpperCase()}_SUCCESS`:
        return {
          ...state,
          byId: {
            ...state.byId,
            [action.payload.id]: action.payload
          }
        };
        
      case `DELETE_${entityName.toUpperCase()}_SUCCESS`:
        const { [action.payload]: removed, ...rest } = state.byId;
        return {
          ...state,
          byId: rest,
          allIds: state.allIds.filter(id => id !== action.payload)
        };
        
      default:
        return state;
    }
  };
}

// Selector for efficient data access
function createSelectors<T>(entityName: string) {
  const selectState = (state: any) => state[entityName];
  
  const selectById = (state: any, id: string) => 
    selectState(state).byId[id];
    
  const selectAll = (state: any) => 
    selectState(state).allIds.map(id => selectState(state).byId[id]);
    
  const selectByIds = (state: any, ids: string[]) =>
    ids.map(id => selectState(state).byId[id]).filter(Boolean);
    
  return {
    selectState,
    selectById,
    selectAll,
    selectByIds
  };
}
```

---

### Memoization at Scale

```tsx
// Advanced memoization strategies
import { createSelector } from 'reselect';
import { memoize, memoizeWith } from 'lodash';

// Memoized expensive calculations
const expensiveCalculation = memoize((data: number[]) => {
  console.log('Performing expensive calculation...');
  return data.reduce((sum, num) => sum + Math.sqrt(num), 0);
});

// Custom memoization with cache size limit
function createMemoizedFunction<T extends (...args: any[]) => any>(
  fn: T,
  maxSize = 100
): T {
  const cache = new Map();
  
  return ((...args: Parameters<T>) => {
    const key = JSON.stringify(args);
    
    if (cache.has(key)) {
      // Move to end (LRU)
      const value = cache.get(key);
      cache.delete(key);
      cache.set(key, value);
      return value;
    }
    
    const result = fn(...args);
    
    // Enforce cache size
    if (cache.size >= maxSize) {
      const firstKey = cache.keys().next().value;
      cache.delete(firstKey);
    }
    
    cache.set(key, result);
    return result;
  }) as T;
}

// React Query for server state caching
const useInfiniteData = <T>(
  queryKey: string[],
  fetchFn: (page: number) => Promise<T[]>
) => {
  const [pages, setPages] = useState<T[][]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  
  const loadMore = useCallback(async () => {
    if (isLoading || !hasMore) return;
    
    setIsLoading(true);
    
    try {
      const nextPage = pages.length;
      const newPage = await fetchFn(nextPage);
      
      if (newPage.length === 0) {
        setHasMore(false);
      } else {
        setPages(prev => [...prev, newPage]);
      }
    } finally {
      setIsLoading(false);
    }
  }, [fetchFn, pages.length, isLoading, hasMore]);
  
  const data = useMemo(() => pages.flat(), [pages]);
  
  return {
    data,
    loadMore,
    isLoading,
    hasMore,
    refetch: () => {
      setPages([]);
      setHasMore(true);
      loadMore();
    }
  };
};
```

---

## Data Scalability

### Pagination Strategies

```tsx
// Infinite scroll pagination
interface PaginatedResponse<T> {
  data: T[];
  hasMore: boolean;
  nextCursor?: string;
  total?: number;
}

function useInfinitePagination<T>(
  fetchFn: (cursor?: string) => Promise<PaginatedResponse<T>>
) {
  const [data, setData] = useState<T[]>([]);
  const [loading, setLoading] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [nextCursor, setNextCursor] = useState<string | undefined>();
  
  const loadMore = useCallback(async () => {
    if (loading || !hasMore) return;
    
    setLoading(true);
    
    try {
      const response = await fetchFn(nextCursor);
      
      setData(prev => [...prev, ...response.data]);
      setHasMore(response.hasMore);
      setNextCursor(response.nextCursor);
    } catch (error) {
      console.error('Failed to load more data:', error);
    } finally {
      setLoading(false);
    }
  }, [fetchFn, loading, hasMore, nextCursor]);
  
  const reset = useCallback(() => {
    setData([]);
    setHasMore(true);
    setNextCursor(undefined);
  }, []);
  
  return {
    data,
    loading,
    hasMore,
    loadMore,
    reset
  };
}

// Offset-based pagination
function useOffsetPagination<T>(
  fetchFn: (offset: number, limit: number) => Promise<{ data: T[]; total: number }>,
  pageSize = 20
) {
  const [data, setData] = useState<T[]>([]);
  const [loading, setLoading] = useState(false);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  
  const loadPage = useCallback(async (pageNum: number) => {
    setLoading(true);
    
    try {
      const offset = (pageNum - 1) * pageSize;
      const response = await fetchFn(offset, pageSize);
      
      setData(response.data);
      setTotal(response.total);
      setTotalPages(Math.ceil(response.total / pageSize));
      setPage(pageNum);
    } catch (error) {
      console.error('Failed to load page:', error);
    } finally {
      setLoading(false);
    }
  }, [fetchFn, pageSize]);
  
  useEffect(() => {
    loadPage(1);
  }, [loadPage]);
  
  const nextPage = () => loadPage(page + 1);
  const prevPage = () => loadPage(page - 1);
  const goToPage = loadPage;
  
  return {
    data,
    loading,
    page,
    total,
    totalPages,
    nextPage,
    prevPage,
    goToPage,
    hasNext: page < totalPages,
    hasPrev: page > 1
  };
}
```

---

### Data Caching

```tsx
// Multi-level caching strategy
class DataCache {
  private memoryCache = new Map<string, { data: any; expiry: number }>();
  private readonly MEMORY_TTL = 5 * 60 * 1000; // 5 minutes
  
  private readonly indexedDB = 'app_cache';
  private readonly DB_TTL = 24 * 60 * 60 * 1000; // 24 hours
  
  async get<T>(key: string): Promise<T | null> {
    // Check memory cache first
    const memoryItem = this.memoryCache.get(key);
    if (memoryItem && memoryItem.expiry > Date.now()) {
      return memoryItem.data;
    }
    
    // Check IndexedDB
    const dbItem = await this.getFromIndexedDB(key);
    if (dbItem && dbItem.expiry > Date.now()) {
      // Promote to memory cache
      this.memoryCache.set(key, {
        data: dbItem.data,
        expiry: Date.now() + this.MEMORY_TTL
      });
      return dbItem.data;
    }
    
    return null;
  }
  
  async set<T>(key: string, data: T, persist = false): Promise<void> {
    // Always store in memory
    this.memoryCache.set(key, {
      data,
      expiry: Date.now() + this.MEMORY_TTL
    });
    
    // Persist to IndexedDB if requested
    if (persist) {
      await this.setToIndexedDB(key, data, Date.now() + this.DB_TTL);
    }
  }
  
  async invalidate(pattern?: string): Promise<void> {
    if (pattern) {
      // Invalidate matching keys
      for (const key of this.memoryCache.keys()) {
        if (key.includes(pattern)) {
          this.memoryCache.delete(key);
        }
      }
      await this.invalidateIndexedDB(pattern);
    } else {
      // Clear all
      this.memoryCache.clear();
      await this.clearIndexedDB();
    }
  }
  
  private async getFromIndexedDB(key: string): Promise<any> {
    // Implementation for IndexedDB retrieval
    return null;
  }
  
  private async setToIndexedDB(key: string, data: any, expiry: number): Promise<void> {
    // Implementation for IndexedDB storage
  }
  
  private async invalidateIndexedDB(pattern: string): Promise<void> {
    // Implementation for IndexedDB invalidation
  }
  
  private async clearIndexedDB(): Promise<void> {
    // Implementation for clearing IndexedDB
  }
}

// React hook for cached data
function useCachedData<T>(
  key: string,
  fetchFn: () => Promise<T>,
  options: {
    staleTime?: number;
    cacheTime?: number;
    persist?: boolean;
    revalidateOnFocus?: boolean;
  } = {}
) {
  const cache = useMemo(() => new DataCache(), []);
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  
  const fetchData = useCallback(async (force = false) => {
    try {
      setLoading(true);
      setError(null);
      
      // Try cache first
      if (!force) {
        const cached = await cache.get<T>(key);
        if (cached) {
          setData(cached);
          setLoading(false);
          return;
        }
      }
      
      // Fetch fresh data
      const freshData = await fetchFn();
      await cache.set(key, freshData, options.persist);
      setData(freshData);
    } catch (err) {
      setError(err as Error);
    } finally {
      setLoading(false);
    }
  }, [key, fetchFn, cache, options.persist]);
  
  useEffect(() => {
    fetchData();
  }, [fetchData]);
  
  // Revalidate on window focus
  useEffect(() => {
    if (!options.revalidateOnFocus) return;
    
    const handleFocus = () => fetchData(true);
    window.addEventListener('focus', handleFocus);
    
    return () => window.removeEventListener('focus', handleFocus);
  }, [fetchData, options.revalidateOnFocus]);
  
  const mutate = useCallback(async (newData?: T) => {
    if (newData) {
      await cache.set(key, newData, options.persist);
      setData(newData);
    } else {
      await fetchData(true);
    }
  }, [key, cache, fetchData, options.persist]);
  
  return {
    data,
    loading,
    error,
    refetch: () => fetchData(true),
    mutate
  };
}
```

---

### Optimistic Updates

```tsx
// Optimistic update pattern
function useOptimisticMutation<T, P>(
  mutationFn: (params: P) => Promise<T>,
  options: {
    onSuccess?: (data: T) => void;
    onError?: (error: Error) => void;
    rollback?: boolean;
  } = {}
) {
  const [optimisticData, setOptimisticData] = useState<T | null>(null);
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  
  const mutate = useCallback(async (
    params: P,
    optimisticValue?: T
  ) => {
    setIsPending(true);
    setError(null);
    
    // Apply optimistic update
    if (optimisticValue !== undefined) {
      setOptimisticData(optimisticValue);
    }
    
    try {
      const result = await mutationFn(params);
      setOptimisticData(null);
      options.onSuccess?.(result);
      return result;
    } catch (err) {
      setError(err as Error);
      
      // Rollback on error
      if (options.rollback !== false) {
        setOptimisticData(null);
      }
      
      options.onError?.(err as Error);
      throw err;
    } finally {
      setIsPending(false);
    }
  }, [mutationFn, options]);
  
  const reset = useCallback(() => {
    setOptimisticData(null);
    setError(null);
    setIsPending(false);
  }, []);
  
  return {
    data: optimisticData,
    isPending,
    error,
    mutate,
    reset
  };
}

// Usage example
const TodoList: React.FC = () => {
  const { data: todos } = useCachedData<Todo[]>('todos', fetchTodos);
  const addTodo = useOptimisticMutation(
    (todo: CreateTodoDto) => createTodo(todo),
    {
      onSuccess: () => {
        // Invalidate cache
        cache.invalidate('todos');
      }
    }
  );
  
  const handleAddTodo = async (text: string) => {
    const optimisticTodo: Todo = {
      id: `temp-${Date.now()}`,
      text,
      completed: false,
      createdAt: new Date(),
      isOptimistic: true
    };
    
    await addTodo.mutate(
      { text },
      optimisticTodo
    );
  };
  
  const displayTodos = addTodo.data 
    ? [...(todos || []), addTodo.data]
    : todos || [];
  
  return (
    <div>
      {displayTodos.map(todo => (
        <TodoItem 
          key={todo.id} 
          todo={todo}
          isOptimistic={todo.isOptimistic}
        />
      ))}
    </div>
  );
};
```

---

## Team Scalability

### Module Federation

```tsx
// Module federation for team scalability
// webpack.config.js
const ModuleFederationPlugin = require('@module-federation/webpack');

module.exports = {
  plugins: [
    new ModuleFederationPlugin({
      name: 'shell',
      remotes: {
        // Team A's module
        userModule: 'userModule@https://team-a.example.com/remoteEntry.js',
        // Team B's module
        productModule: 'productModule@https://team-b.example.com/remoteEntry.js',
        // Team C's module
        analyticsModule: 'analyticsModule@https://team-c.example.com/remoteEntry.js'
      },
      shared: {
        react: { singleton: true, requiredVersion: deps.react },
        'react-dom': { singleton: true, requiredVersion: deps['react-dom'] },
        '@shared/ui-kit': { singleton: true },
        '@shared/utils': { singleton: true }
      }
    })
  ]
};

// Dynamic module loading
const ModuleLoader: React.FC<{ moduleName: string; module: string }> = ({
  moduleName,
  module
}) => {
  const [Component, setComponent] = useState<React.ComponentType | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  
  useEffect(() => {
    const loadModule = async () => {
      try {
        // Dynamically import remote module
        const remote = await import(`${moduleName}/${module}`);
        const LoadedComponent = remote.default;
        setComponent(() => LoadedComponent);
      } catch (err) {
        setError(err as Error);
      } finally {
        setLoading(false);
      }
    };
    
    loadModule();
  }, [moduleName, module]);
  
  if (loading) return <div>Loading module...</div>;
  if (error) return <div>Failed to load module: {error.message}</div>;
  if (!Component) return null;
  
  return <Component />;
};

// Plugin registry for team contributions
interface Plugin {
  name: string;
  version: string;
  team: string;
  module: string;
  component: string;
  permissions?: string[];
}

class PluginRegistry {
  private plugins = new Map<string, Plugin>();
  private loadedModules = new Map<string, any>();
  
  register(plugin: Plugin): void {
    this.plugins.set(plugin.name, plugin);
  }
  
  async loadPlugin(name: string): Promise<React.ComponentType | null> {
    const plugin = this.plugins.get(name);
    if (!plugin) return null;
    
    const moduleKey = `${plugin.module}/${plugin.component}`;
    
    if (this.loadedModules.has(moduleKey)) {
      return this.loadedModules.get(moduleKey);
    }
    
    try {
      const module = await import(moduleKey);
      const Component = module[plugin.component] || module.default;
      this.loadedModules.set(moduleKey, Component);
      return Component;
    } catch (error) {
      console.error(`Failed to load plugin ${name}:`, error);
      return null;
    }
  }
  
  getPluginsByTeam(team: string): Plugin[] {
    return Array.from(this.plugins.values()).filter(p => p.team === team);
  }
}
```

---

### Design System Versioning

```tsx
// Versioned design system
interface DesignSystemVersion {
  major: number;
  minor: number;
  patch: number;
}

interface ComponentVersion {
  component: string;
  version: DesignSystemVersion;
  props: Record<string, any>;
}

class DesignSystemRegistry {
  private components = new Map<string, Map<string, React.ComponentType>>();
  
  register(
    name: string,
    version: string,
    component: React.ComponentType
  ): void {
    if (!this.components.has(name)) {
      this.components.set(name, new Map());
    }
    this.components.get(name)!.set(version, component);
  }
  
  get(name: string, version?: string): React.ComponentType | null {
    const versions = this.components.get(name);
    if (!versions) return null;
    
    if (version) {
      return versions.get(version) || null;
    }
    
    // Return latest version
    const latestVersion = Array.from(versions.keys()).sort().pop();
    return latestVersion ? versions.get(latestVersion)! : null;
  }
  
  getVersions(name: string): string[] {
    return Array.from(this.components.get(name)?.keys() || []);
  }
}

// Component with version support
interface VersionedComponentProps {
  component: string;
  version?: string;
  props?: Record<string, any>;
  fallback?: React.ComponentType;
}

const VersionedComponent: React.FC<VersionedComponentProps> = ({
  component,
  version,
  props = {},
  fallback: Fallback = DefaultFallback
}) => {
  const registry = useContext(DesignSystemContext);
  const [Component, setComponent] = useState<React.ComponentType | null>(null);
  const [loading, setLoading] = useState(true);
  
  useEffect(() => {
    const loadComponent = () => {
      const LoadedComponent = registry.get(component, version);
      setComponent(LoadedComponent);
      setLoading(false);
    };
    
    loadComponent();
  }, [registry, component, version]);
  
  if (loading) return <div>Loading component...</div>;
  if (!Component) return <Fallback />;
  
  return <Component {...props} />;
};
```

---

## Code Scalability

### Micro-Frontend Architecture

```tsx
// Micro-frontend container
interface MicroFrontend {
  name: string;
  host: string;
  container: string;
  activeWhen: string[];
}

class MicroFrontendManager {
  private microFrontends: MicroFrontend[] = [];
  private loadedScripts = new Set<string>();
  
  register(mf: MicroFrontend): void {
    this.microFrontends.push(mf);
  }
  
  async load(name: string): Promise<void> {
    const mf = this.microFrontends.find(m => m.name === name);
    if (!mf) throw new Error(`Micro-frontend ${name} not found`);
    
    if (this.loadedScripts.has(mf.host)) return;
    
    return new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = mf.host;
      script.type = 'text/javascript';
      script.async = true;
      
      script.onload = () => {
        this.loadedScripts.add(mf.host);
        resolve();
      };
      
      script.onerror = reject;
      document.head.appendChild(script);
    });
  }
  
  mount(name: string, container: HTMLElement, props?: any): void {
    const mf = this.microFrontends.find(m => m.name === name);
    if (!mf) return;
    
    const windowRef = window as any;
    const mountFunction = windowRef[mf.container]?.mount;
    
    if (mountFunction) {
      mountFunction(container, props);
    }
  }
  
  unmount(name: string, container: HTMLElement): void {
    const mf = this.microFrontends.find(m => m.name === name);
    if (!mf) return;
    
    const windowRef = window as any;
    const unmountFunction = windowRef[mf.container]?.unmount;
    
    if (unmountFunction) {
      unmountFunction(container);
    }
  }
}

// React component for micro-frontends
const MicroFrontendWrapper: React.FC<{
  name: string;
  props?: any;
  className?: string;
}> = ({ name, props, className }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const manager = useMicroFrontendManager();
  
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    
    manager.load(name).then(() => {
      manager.mount(name, container, props);
    });
    
    return () => {
      manager.unmount(name, container);
    };
  }, [name, props, manager]);
  
  return <div ref={containerRef} className={className} />;
};
```

---

### Feature Flags

```tsx
// Feature flag system
interface FeatureFlag {
  name: string;
  enabled: boolean;
  conditions?: {
    users?: string[];
    groups?: string[];
    percentage?: number;
    startDate?: Date;
    endDate?: Date;
  };
}

class FeatureFlagService {
  private flags = new Map<string, FeatureFlag>();
  private userContext: UserContext | null = null;
  
  setUserContext(context: UserContext): void {
    this.userContext = context;
  }
  
  isEnabled(flagName: string): boolean {
    const flag = this.flags.get(flagName);
    if (!flag) return false;
    
    // Simple enabled check
    if (!flag.conditions) return flag.enabled;
    
    // Check user whitelist
    if (flag.conditions.users?.includes(this.userContext?.userId || '')) {
      return true;
    }
    
    // Check group membership
    if (flag.conditions.groups?.some(g => 
      this.userContext?.groups.includes(g)
    )) {
      return true;
    }
    
    // Check percentage rollout
    if (flag.conditions.percentage) {
      const hash = this.hashUser(flagName);
      return hash < flag.conditions.percentage;
    }
    
    // Check date range
    const now = new Date();
    if (flag.conditions.startDate && now < flag.conditions.startDate) {
      return false;
    }
    if (flag.conditions.endDate && now > flag.conditions.endDate) {
      return false;
    }
    
    return flag.enabled;
  }
  
  private hashUser(flagName: string): number {
    const userId = this.userContext?.userId || '';
    const hash = this.simpleHash(`${flagName}-${userId}`);
    return hash % 100;
  }
  
  private simpleHash(str: string): number {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash;
    }
    return Math.abs(hash);
  }
}

// React hook for feature flags
function useFeatureFlag(flagName: string): boolean {
  const [enabled, setEnabled] = useState(false);
  const service = useFeatureFlagService();
  
  useEffect(() => {
    const checkFlag = () => {
      setEnabled(service.isEnabled(flagName));
    };
    
    checkFlag();
    
    // Poll for changes (in real implementation, use WebSocket or SSE)
    const interval = setInterval(checkFlag, 30000);
    
    return () => clearInterval(interval);
  }, [flagName, service]);
  
  return enabled;
}

// Feature flag component
interface FeatureProps {
  flag: string;
  children: React.ReactNode;
  fallback?: React.ReactNode;
}

export const Feature: React.FC<FeatureProps> = ({ 
  flag, 
  children, 
  fallback = null 
}) => {
  const enabled = useFeatureFlag(flag);
  
  return <>{enabled ? children : fallback}</>;
};

// Usage
const NewDashboard: React.FC = () => {
  return (
    <div>
      <Feature flag="new-analytics">
        <AdvancedAnalyticsPanel />
      </Feature>
      
      <Feature flag="dark-mode" fallback={<LightModeLayout />}>
        <DarkModeLayout />
      </Feature>
      
      <Feature flag="beta-features">
        <BetaFeaturesPanel />
      </Feature>
    </div>
  );
};
```

---

## Infrastructure Scalability

### CDN and Asset Management

```tsx
// CDN-aware asset loader
class AssetManager {
  private cdnBaseUrls: string[] = [];
  private currentCdnIndex = 0;
  private assetCache = new Map<string, Promise<any>>();
  
  constructor(cdnBaseUrls: string[]) {
    this.cdnBaseUrls = cdnBaseUrls;
  }
  
  async loadAsset(path: string): Promise<any> {
    const cacheKey = path;
    
    if (this.assetCache.has(cacheKey)) {
      return this.assetCache.get(cacheKey);
    }
    
    const loadPromise = this.fetchFromCdn(path);
    this.assetCache.set(cacheKey, loadPromise);
    
    return loadPromise;
  }
  
  private async fetchFromCdn(path: string): Promise<any> {
    const maxRetries = this.cdnBaseUrls.length;
    let lastError: Error | null = null;
    
    for (let attempt = 0; attempt < maxRetries; attempt++) {
      const cdnUrl = this.cdnBaseUrls[this.currentCdnIndex] + path;
      
      try {
        const response = await fetch(cdnUrl);
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        
        // Update CDN preference on success
        this.currentCdnIndex = (this.currentCdnIndex + 1) % this.cdnBaseUrls.length;
        
        return await response.json();
      } catch (error) {
        lastError = error as Error;
        // Try next CDN
        this.currentCdnIndex = (this.currentCdnIndex + 1) % this.cdnBaseUrls.length;
      }
    }
    
    throw lastError;
  }
  
  preloadAssets(paths: string[]): Promise<any[]> {
    return Promise.all(paths.map(path => this.loadAsset(path)));
  }
}

// Image component with CDN and lazy loading
interface OptimizedImageProps {
  src: string;
  alt: string;
  width?: number;
  height?: number;
  priority?: boolean;
  placeholder?: 'blur' | 'empty';
  className?: string;
}

const OptimizedImage: React.FC<OptimizedImageProps> = ({
  src,
  alt,
  width,
  height,
  priority = false,
  placeholder = 'empty',
  className
}) => {
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState(false);
  const [imageSrc, setImageSrc] = useState<string>('');
  const imgRef = useRef<HTMLImageElement>(null);
  const assetManager = useAssetManager();
  
  // Generate responsive image URLs
  const generateSrcSet = useCallback((baseSrc: string) => {
    const sizes = [1, 2, 3];
    return sizes
      .map(size => {
        const url = new URL(baseSrc);
        url.searchParams.set('w', String((width || 400) * size));
        url.searchParams.set('q', String(size === 1 ? 75 : 50));
        return `${url.toString()} ${size}x`;
      })
      .join(', ');
  }, [width]);
  
  useEffect(() => {
    if (priority) {
      // Load immediately
      assetManager.loadAsset(src).then(setImageSrc);
    } else {
      // Lazy load with Intersection Observer
      const observer = new IntersectionObserver(
        ([entry]) => {
          if (entry.isIntersecting) {
            assetManager.loadAsset(src).then(setImageSrc);
            observer.disconnect();
          }
        },
        { threshold: 0.1 }
      );
      
      if (imgRef.current) {
        observer.observe(imgRef.current);
      }
      
      return () => observer.disconnect();
    }
  }, [src, priority, assetManager]);
  
  return (
    <div ref={imgRef} className={className}>
      {placeholder === 'blur' && !loaded && !error && (
        <div 
          className="image-blur-placeholder"
          style={{ width, height }}
        />
      )}
      
      {imageSrc && (
        <img
          src={imageSrc}
          srcSet={generateSrcSet(imageSrc)}
          alt={alt}
          width={width}
          height={height}
          loading={priority ? 'eager' : 'lazy'}
          onLoad={() => setLoaded(true)}
          onError={() => setError(true)}
          style={{ opacity: loaded ? 1 : 0 }}
        />
      )}
      
      {error && (
        <div className="image-error-placeholder">
          Failed to load image
        </div>
      )}
    </div>
  );
};
```

---

### Service Worker for Offline Support

```tsx
// Service worker registration and management
class ServiceWorkerManager {
  private registration: ServiceWorkerRegistration | null = null;
  private updateAvailable = false;
  
  async register(): Promise<void> {
    if ('serviceWorker' in navigator) {
      try {
        this.registration = await navigator.serviceWorker.register('/sw.js');
        
        // Check for updates
        this.registration.addEventListener('updatefound', () => {
          const newWorker = this.registration!.installing;
          
          newWorker?.addEventListener('statechange', () => {
            if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
              this.updateAvailable = true;
              this.notifyUpdateAvailable();
            }
          });
        });
      } catch (error) {
        console.error('Service worker registration failed:', error);
      }
    }
  }
  
  async applyUpdate(): Promise<void> {
    if (this.updateAvailable && this.registration) {
      this.registration.waiting?.postMessage({ type: 'SKIP_WAITING' });
      window.location.reload();
    }
  }
  
  private notifyUpdateAvailable(): void {
    // Custom event or state management update
    window.dispatchEvent(new CustomEvent('app:update-available'));
  }
}

// Caching strategies
class CacheManager {
  private cacheName = 'app-cache-v1';
  
  async cacheRequest(request: Request): Promise<Response> {
    const cache = await caches.open(this.cacheName);
    const cached = await cache.match(request);
    
    if (cached) {
      // Return cached version, update in background
      this.updateCache(request);
      return cached;
    }
    
    // Network first, then cache
    try {
      const response = await fetch(request);
      await cache.put(request, response.clone());
      return response;
    } catch (error) {
      // Return stale if available
      const stale = await cache.match(request);
      return stale || new Response('Offline', { status: 503 });
    }
  }
  
  private async updateCache(request: Request): Promise<void> {
    try {
      const response = await fetch(request);
      const cache = await caches.open(this.cacheName);
      await cache.put(request, response);
    } catch (error) {
      // Silent fail for background update
    }
  }
  
  async prefetch(urls: string[]): Promise<void> {
    const cache = await caches.open(this.cacheName);
    const requests = urls.map(url => new Request(url));
    
    await Promise.all(
      requests.map(async request => {
        try {
          const response = await fetch(request);
          await cache.put(request, response);
        } catch (error) {
          console.warn(`Failed to prefetch ${request.url}:`, error);
        }
      })
    );
  }
}

// React hook for offline status
function useOfflineStatus(): {
  isOnline: boolean;
  isOffline: boolean;
  updateAvailable: boolean;
  applyUpdate: () => Promise<void>;
} {
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [updateAvailable, setUpdateAvailable] = useState(false);
  const swManager = useMemo(() => new ServiceWorkerManager(), []);
  
  useEffect(() => {
    swManager.register();
    
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    const handleUpdateAvailable = () => setUpdateAvailable(true);
    
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    window.addEventListener('app:update-available', handleUpdateAvailable);
    
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('app:update-available', handleUpdateAvailable);
    };
  }, [swManager]);
  
  return {
    isOnline,
    isOffline: !isOnline,
    updateAvailable,
    applyUpdate: () => swManager.applyUpdate()
  };
}
```

---

## Monitoring & Analytics

### Performance Monitoring

```tsx
// Performance monitoring system
class PerformanceMonitor {
  private metrics = new Map<string, number[]>();
  private observers: PerformanceObserver[] = [];
  
  startMonitoring(): void {
    // Monitor Core Web Vitals
    this.observeWebVitals();
    
    // Monitor React render performance
    this.observeReactPerformance();
    
    // Monitor API calls
    this.observeApiCalls();
  }
  
  private observeWebVitals(): void {
    // Largest Contentful Paint
    new PerformanceObserver((list) => {
      const entries = list.getEntries();
      const lastEntry = entries[entries.length - 1];
      this.recordMetric('lcp', lastEntry.startTime);
    }).observe({ entryTypes: ['largest-contentful-paint'] });
    
    // First Input Delay
    new PerformanceObserver((list) => {
      const entries = list.getEntries();
      entries.forEach(entry => {
        if (entry.name === 'first-input') {
          this.recordMetric('fid', (entry as any).processingStart - entry.startTime);
        }
      });
    }).observe({ entryTypes: ['first-input'] });
    
    // Cumulative Layout Shift
    let clsValue = 0;
    new PerformanceObserver((list) => {
      const entries = list.getEntries();
      entries.forEach(entry => {
        if (!(entry as any).hadRecentInput) {
          clsValue += (entry as any).value;
        }
      });
      this.recordMetric('cls', clsValue);
    }).observe({ entryTypes: ['layout-shift'] });
  }
  
  recordMetric(name: string, value: number): void {
    if (!this.metrics.has(name)) {
      this.metrics.set(name, []);
    }
    this.metrics.get(name)!.push(value);
    
    // Send to analytics
    this.sendMetric(name, value);
  }
  
  private sendMetric(name: string, value: number): void {
    // Send to monitoring service
    if (Math.random() < 0.1) { // Sample 10%
      fetch('/api/metrics', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, value, timestamp: Date.now() })
      }).catch(() => {}); // Silent fail
    }
  }
  
  getMetricsSummary(): Record<string, { avg: number; p95: number; p99: number }> {
    const summary: Record<string, { avg: number; p95: number; p99: number }> = {};
    
    this.metrics.forEach((values, name) => {
      const sorted = values.sort((a, b) => a - b);
      const avg = sorted.reduce((a, b) => a + b, 0) / sorted.length;
      const p95 = sorted[Math.floor(sorted.length * 0.95)];
      const p99 = sorted[Math.floor(sorted.length * 0.99)];
      
      summary[name] = { avg, p95, p99 };
    });
    
    return summary;
  }
}

// React component for performance metrics
const PerformanceMetrics: React.FC = () => {
  const monitor = useMemo(() => new PerformanceMonitor(), []);
  const [metrics, setMetrics] = useState<Record<string, any>>({});
  
  useEffect(() => {
    monitor.startMonitoring();
    
    const interval = setInterval(() => {
      setMetrics(monitor.getMetricsSummary());
    }, 5000);
    
    return () => clearInterval(interval);
  }, [monitor]);
  
  return (
    <div className="performance-metrics">
      <h3>Performance Metrics</h3>
      {Object.entries(metrics).map(([name, data]) => (
        <div key={name}>
          <strong>{name}:</strong>
          <span>Avg: {data.avg.toFixed(2)}ms</span>
          <span>P95: {data.p95.toFixed(2)}ms</span>
          <span>P99: {data.p99.toFixed(2)}ms</span>
        </div>
      ))}
    </div>
  );
};
```

---

### Error Tracking

```tsx
// Error tracking system
class ErrorTracker {
  private errors: ErrorReport[] = [];
  private maxErrors = 100;
  
  trackError(error: Error, context?: any): void {
    const report: ErrorReport = {
      message: error.message,
      stack: error.stack,
      timestamp: new Date(),
      userAgent: navigator.userAgent,
      url: window.location.href,
      context
    };
    
    this.errors.push(report);
    
    // Keep only recent errors
    if (this.errors.length > this.maxErrors) {
      this.errors.shift();
    }
    
    // Send to monitoring service
    this.sendErrorReport(report);
  }
  
  trackUserAction(action: string, properties?: any): void {
    const report: UserActionReport = {
      action,
      properties,
      timestamp: new Date(),
      sessionId: this.getSessionId()
    };
    
    this.sendActionReport(report);
  }
  
  private getSessionId(): string {
    let sessionId = sessionStorage.getItem('sessionId');
    if (!sessionId) {
      sessionId = Math.random().toString(36).substr(2, 9);
      sessionStorage.setItem('sessionId', sessionId);
    }
    return sessionId;
  }
  
  private async sendErrorReport(report: ErrorReport): Promise<void> {
    try {
      await fetch('/api/errors', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(report)
      });
    } catch (error) {
      console.error('Failed to send error report:', error);
    }
  }
  
  private async sendActionReport(report: UserActionReport): Promise<void> {
    try {
      await fetch('/api/actions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(report)
      });
    } catch (error) {
      // Silent fail for user actions
    }
  }
  
  getErrorSummary(): ErrorSummary {
    const grouped = this.errors.reduce((acc, error) => {
      const key = error.message;
      if (!acc[key]) {
        acc[key] = { count: 0, errors: [] };
      }
      acc[key].count++;
      acc[key].errors.push(error);
      return acc;
    }, {} as Record<string, { count: number; errors: ErrorReport[] }>);
    
    return {
      totalErrors: this.errors.length,
      errorsByMessage: grouped,
      recentErrors: this.errors.slice(-10)
    };
  }
}

// Error boundary with tracking
class TrackingErrorBoundary extends React.Component<
  { children: React.ReactNode; fallback?: React.ComponentType<{ error: Error }> },
  { hasError: boolean; error: Error | null }
> {
  private tracker = new ErrorTracker();
  
  constructor(props: any) {
    super(props);
    this.state = { hasError: false, error: null };
  }
  
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }
  
  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    this.tracker.trackError(error, {
      componentStack: errorInfo.componentStack,
      errorBoundary: true
    });
  }
  
  render() {
    if (this.state.hasError) {
      const Fallback = this.props.fallback || DefaultErrorFallback;
      return <Fallback error={this.state.error!} />;
    }
    
    return this.props.children;
  }
}
```

---

## Scaling Strategies

### Horizontal Scaling

```tsx
// Load balancer aware component
const LoadBalancedComponent: React.FC = () => {
  const [serverInfo, setServerInfo] = useState<any>(null);
  
  useEffect(() => {
    // Get server info for debugging
    fetch('/api/server-info')
      .then(res => res.json())
      .then(setServerInfo)
      .catch(() => {});
  }, []);
  
  return (
    <div>
      {process.env.NODE_ENV === 'development' && serverInfo && (
        <div className="server-info">
          Server: {serverInfo.instanceId}
          Region: {serverInfo.region}
        </div>
      )}
      
      {/* Component content */}
    </div>
  );
};

// Session affinity for WebSocket connections
function useWebSocketWithAffinity(url: string) {
  const [socket, setSocket] = useState<WebSocket | null>(null);
  const [connected, setConnected] = useState(false);
  
  useEffect(() => {
    // Add session ID to URL for affinity
    const sessionId = sessionStorage.getItem('sessionId') || Math.random().toString(36);
    sessionStorage.setItem('sessionId', sessionId);
    
    const wsUrl = `${url}?sessionId=${sessionId}`;
    const ws = new WebSocket(wsUrl);
    
    ws.onopen = () => {
      setConnected(true);
      setSocket(ws);
    };
    
    ws.onclose = () => {
      setConnected(false);
      setSocket(null);
    };
    
    return () => {
      ws.close();
    };
  }, [url]);
  
  return { socket, connected };
}
```

### Database Scaling

```tsx
// Read replica routing
class DatabaseRouter {
  private readReplicas: string[] = [];
  private primaryDb: string;
  private currentReplica = 0;
  
  constructor(primaryDb: string, readReplicas: string[]) {
    this.primaryDb = primaryDb;
    this.readReplicas = readReplicas;
  }
  
  getReadConnection(): string {
    if (this.readReplicas.length === 0) {
      return this.primaryDb;
    }
    
    // Round-robin through replicas
    const replica = this.readReplicas[this.currentReplica];
    this.currentReplica = (this.currentReplica + 1) % this.readReplicas.length;
    
    return replica;
  }
  
  getWriteConnection(): string {
    return this.primaryDb;
  }
  
  async executeRead<T>(query: string): Promise<T> {
    const connection = this.getReadConnection();
    return this.execute<T>(connection, query);
  }
  
  async executeWrite<T>(query: string): Promise<T> {
    const connection = this.getWriteConnection();
    return this.execute<T>(connection, query);
  }
  
  private async execute<T>(connection: string, query: string): Promise<T> {
    // Execute query on specified connection
    return fetch(`${connection}/query`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query })
    }).then(res => res.json());
  }
}

// Sharding strategy
class ShardedDataManager {
  private shards: Map<string, string> = new Map();
  private shardCount: number;
  
  constructor(shardUrls: string[]) {
    this.shardCount = shardUrls.length;
    shardUrls.forEach((url, index) => {
      this.shards.set(`shard-${index}`, url);
    });
  }
  
  getShard(key: string): string {
    const hash = this.hash(key);
    const shardIndex = hash % this.shardCount;
    return this.shards.get(`shard-${shardIndex})!;
  }
  
  private hash(key: string): number {
    let hash = 0;
    for (let i = 0; i < key.length; i++) {
      const char = key.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash;
    }
    return Math.abs(hash);
  }
  
  async get<T>(key: string): Promise<T | null> {
    const shard = this.getShard(key);
    return fetch(`${shard}/get/${key}`)
      .then(res => res.json())
      .catch(() => null);
  }
  
  async set<T>(key: string, value: T): Promise<void> {
    const shard = this.getShard(key);
    await fetch(`${shard}/set/${key}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(value)
    });
  }
}
```

---

## Case Studies

### Case Study 1: Scaling to 1M Users

```tsx
// Architecture decisions for 1M users
const MillionUserArchitecture = {
  // Frontend: Micro-frontends with module federation
  frontend: {
    shell: 'Main application container',
    modules: [
      'user-management',
      'content-delivery',
      'real-time-chat',
      'analytics-dashboard'
    ],
    cdn: 'CloudFront with edge locations',
    caching: 'Service worker + HTTP cache'
  },
  
  // Backend: Microservices
  backend: {
    services: [
      'auth-service',
      'user-service',
      'content-service',
      'notification-service',
      'analytics-service'
    ],
    database: 'PostgreSQL with read replicas',
    cache: 'Redis cluster',
    messageQueue: 'Apache Kafka'
  },
  
  // Key optimizations
  optimizations: {
    virtualScrolling: 'For large lists',
    codeSplitting: 'Route and component based',
    lazyLoading: 'Images and components',
    optimisticUpdates: 'For better UX',
    webSockets: 'Real-time features'
  }
};

// Implementation example
const ScalableApp: React.FC = () => {
  return (
    <ErrorBoundary>
      <FeatureFlagProvider>
        <CacheProvider>
          <Router>
            <Suspense fallback={<GlobalLoader />}>
              <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/users/*" element={
                  <MicroFrontendWrapper name="user-management" />
                } />
                <Route path="/content/*" element={
                  <MicroFrontendWrapper name="content-delivery" />
                } />
              </Routes>
            </Suspense>
          </Router>
        </CacheProvider>
      </FeatureFlagProvider>
    </ErrorBoundary>
  );
};
```

---

## Interview Questions

### Mid Level

**Q: What strategies would you implement to optimize a React application that's loading slowly with thousands of items?**

✅ **Strong Answer**:
"I would implement several optimization strategies:

**1. Virtual Scrolling:**

```tsx
// Only render visible items
const VirtualList = ({ items, itemHeight, containerHeight }) => {
  const [scrollTop, setScrollTop] = useState(0);
  
  const visibleStart = Math.floor(scrollTop / itemHeight);
  const visibleEnd = Math.min(
    visibleStart + Math.ceil(containerHeight / itemHeight),
    items.length - 1
  );
  
  const visibleItems = items.slice(visibleStart, visibleEnd + 1);
  
  return (
    <div 
      style={{ height: containerHeight, overflow: 'auto' }}
      onScroll={(e) => setScrollTop(e.currentTarget.scrollTop)}
    >
      <div style={{ height: items.length * itemHeight }}>
        {visibleItems.map((item, i) => (
          <div key={visibleStart + i} style={{ height: itemHeight }}>
            {renderItem(item, visibleStart + i)}
          </div>
        ))}
      </div>
    </div>
  );
};
```

**2. Memoization:**

```tsx
// Prevent unnecessary re-renders
const MemoizedItem = React.memo(({ item, onClick }) => {
  return <div onClick={() => onClick(item)}>{item.name}</div>;
});

// Memoize expensive calculations
const expensiveValue = useMemo(() => {
  return items.reduce((sum, item) => sum + item.value, 0);
}, [items]);
```

**3. Code Splitting:**

```tsx
// Load components on demand
const HeavyComponent = React.lazy(() => import('./HeavyComponent'));

// Route-based splitting
const routes = [
  { path: '/', component: lazy(() => import('./Home')) },
  { path: '/analytics', component: lazy(() => import('./Analytics')) }
];
```

**4. State Optimization:**

```tsx
// Use normalized state
const [state, setState] = useState({
  byId: {},
  allIds: []
});

// Avoid state lifts
const useLocalState = () => {
  const [local, setLocal] = useState({});
  return [local, setLocal];
};
```

**5. Data Fetching Optimization:**

```tsx
// Pagination or infinite scroll
const { data, loadMore, hasMore } = useInfiniteFetch('/api/items');

// Debounced search
const debouncedSearch = useMemo(
  () => debounce(searchTerm, 300),
  [searchTerm]
);
```

**6. Performance Monitoring:**

```tsx
// Track render performance
const [renderTime, setRenderTime] = useState(0);

useEffect(() => {
  const start = performance.now();
  // Component logic
  setRenderTime(performance.now() - start);
});
```

These strategies combined can significantly improve performance for large datasets."

---

### Senior Level

**Q: Design a scalable architecture for a React application serving 10M+ users with real-time features, multi-region deployment, and 99.99% uptime requirement.**

✅ **Strong Answer**:
"I'll design a comprehensive architecture for massive scale:

**1. Frontend Architecture - Micro-Frontends:**

```typescript
// Module federation setup
const moduleFederationConfig = {
  name: 'shell',
  remotes: {
    // Region-specific deployments
    coreUs: 'core@https://us.app.example.com/remoteEntry.js',
    coreEu: 'core@https://eu.app.example.com/remoteEntry.js',
    coreAsia: 'core@https://asia.app.example.com/remoteEntry.js',
    
    // Feature modules
    auth: 'auth@https://auth.example.com/remoteEntry.js',
    social: 'social@https://social.example.com/remoteEntry.js',
    marketplace: 'marketplace@https://marketplace.example.com/remoteEntry.js'
  },
  shared: {
    react: { singleton: true, requiredVersion: deps.react },
    'react-dom': { singleton: true },
    '@shared/design-system': { singleton: true },
    '@shared/state-management': { singleton: true }
  }
};

// Smart region detection
const RegionAwareLoader: React.FC = () => {
  const [region, setRegion] = useState('us');
  const [moduleUrl, setModuleUrl] = useState('');
  
  useEffect(() => {
    // Detect closest region using latency test
    Promise.all([
      fetch('https://us.app.example.com/ping'),
      fetch('https://eu.app.example.com/ping'),
      fetch('https://asia.app.example.com/ping')
    ]).then(responses => {
      const latencies = responses.map(r => r.headers.get('x-latency'));
      const fastestRegion = ['us', 'eu', 'asia'][latencies.indexOf(Math.min(...latencies))];
      setRegion(fastestRegion);
      setModuleUrl(`core@https://${fastestRegion}.app.example.com/remoteEntry.js`);
    });
  }, []);
  
  return (
    <div>
      {moduleUrl && <ModuleLoader name="core" url={moduleUrl} />}
    </div>
  );
};
```

**2. State Management - Distributed State:**

```typescript
// Multi-region state synchronization
class DistributedStateManager {
  private localState = new Map<string, any>();
  private syncQueue: Array<{ key: string; value: any; timestamp: number }> = [];
  private conflictResolver: ConflictResolver;
  
  constructor(
    private region: string,
    private eventBus: EventBus,
    private storage: DistributedStorage
  ) {
    this.conflictResolver = new LastWriteWinsResolver();
    this.setupEventListeners();
  }
  
  async set(key: string, value: any): Promise<void> {
    // Update local state immediately
    this.localState.set(key, {
      value,
      timestamp: Date.now(),
      region: this.region,
      version: this.generateVersion()
    });
    
    // Add to sync queue
    this.syncQueue.push({ key, value, timestamp: Date.now() });
    
    // Batch sync to other regions
    this.debouncedSync();
    
    // Notify local subscribers
    this.notifySubscribers(key, value);
  }
  
  private async syncToRegions(): Promise<void> {
    if (this.syncQueue.length === 0) return;
    
    const batch = this.syncQueue.splice(0, 100); // Batch size
    
    // Send to all regions
    await Promise.allSettled([
      this.sendToRegion('us', batch),
      this.sendToRegion('eu', batch),
      this.sendToRegion('asia', batch)
    ]);
  }
  
  private handleRemoteUpdate = (event: RemoteUpdateEvent): void => {
    const { key, value, timestamp, region, version } = event.data;
    const local = this.localState.get(key);
    
    if (!local || timestamp > local.timestamp) {
      this.localState.set(key, { value, timestamp, region, version });
      this.notifySubscribers(key, value);
    } else if (timestamp === local.timestamp && region !== local.region) {
      // Conflict resolution
      const resolved = this.conflictResolver.resolve(local, event.data);
      this.localState.set(key, resolved);
      this.notifySubscribers(key, resolved.value);
    }
  };
}

// React hook for distributed state
function useDistributedState<T>(key: string, initialValue: T): [T, (value: T) => void] {
  const stateManager = useDistributedStateManager();
  const [value, setValue] = useState<T>(initialValue);
  
  useEffect(() => {
    // Subscribe to remote updates
    const unsubscribe = stateManager.subscribe(key, setValue);
    
    // Get initial value
    stateManager.get<T>(key).then(setValue);
    
    return unsubscribe;
  }, [key, stateManager]);
  
  const setDistributedValue = useCallback((newValue: T) => {
    stateManager.set(key, newValue);
  }, [key, stateManager]);
  
  return [value, setDistributedValue];
}
```

**3. Real-Time Features - Edge Computing:**

```typescript
// Edge-optimized WebSocket manager
class EdgeWebSocketManager {
  private connections: Map<string, WebSocket> = new Map();
  private edgeNodes: EdgeNode[] = [];
  private fallbackNode: string;
  
  constructor() {
    this.discoverEdgeNodes();
  }
  
  private async discoverEdgeNodes(): Promise<void> {
    // Find closest edge nodes
    const response = await fetch('/api/edge-nodes');
    this.edgeNodes = await response.json();
    
    // Sort by latency
    const latencies = await Promise.all(
      this.edgeNodes.map(node => this.pingNode(node.url))
    );
    
    this.edgeNodes.sort((a, b) => latencies[a.id] - latencies[b.id]);
    this.fallbackNode = this.edgeNodes[this.edgeNodes.length - 1].url;
  }
  
  connect(channel: string): WebSocket {
    if (this.connections.has(channel)) {
      return this.connections.get(channel)!;
    }
    
    // Try closest edge node first
    const primaryUrl = this.edgeNodes[0]?.url;
    const ws = new WebSocket(`${primaryUrl}/ws/${channel}`);
    
    ws.onopen = () => {
      console.log(`Connected to ${channel} via edge node`);
    };
    
    ws.onerror = async () => {
      // Failover to next edge node
      console.log('Primary edge node failed, failing over...');
      const fallbackWs = new WebSocket(`${this.fallbackNode}/ws/${channel}`);
      this.connections.set(channel, fallbackWs);
    };
    
    this.connections.set(channel, ws);
    return ws;
  }
  
  // Broadcast across all edge nodes
  async broadcast(channel: string, message: any): Promise<void> {
    await Promise.allSettled(
      this.edgeNodes.map(node =>
        fetch(`${node.url}/broadcast/${channel}`, {
          method: 'POST',
          body: JSON.stringify(message)
        })
      )
    );
  }
}

// Real-time collaborative features
const useRealtimeCollaboration = (documentId: string) => {
  const [operations, setOperations] = useState<Operation[]>([]);
  const [connectedUsers, setConnectedUsers] = useState<User[]>([]);
  const wsManager = useEdgeWebSocketManager();
  
  useEffect(() => {
    const ws = wsManager.connect(`doc-${documentId}`);
    
    ws.onmessage = (event) => {
      const data = JSON.parse(event.data);
      
      switch (data.type) {
        case 'operation':
          setOperations(prev => [...prev, data.operation]);
          break;
        case 'user-joined':
          setConnectedUsers(prev => [...prev, data.user]);
          break;
        case 'user-left':
          setConnectedUsers(prev => 
            prev.filter(u => u.id !== data.userId)
          );
          break;
      }
    };
    
    return () => ws.close();
  }, [documentId, wsManager]);
  
  const sendOperation = useCallback((op: Operation) => {
    wsManager.broadcast(`doc-${documentId}`, {
      type: 'operation',
      operation: op
    });
  }, [documentId, wsManager]);
  
  return {
    operations,
    connectedUsers,
    sendOperation
  };
};
```

**4. Performance - Global CDN + Edge Caching:**

```typescript
// Global asset manager with edge optimization
class GlobalAssetManager {
  private cdnEndpoints: CDNEndpoint[] = [];
  private edgeCache: EdgeCache;
  
  constructor() {
    this.edgeCache = new EdgeCache({
      ttl: 3600, // 1 hour
      strategy: 'LRU',
      maxSize: '100MB'
    });
  }
  
  async loadAsset(path: string, options: AssetOptions = {}): Promise<any> {
    // Check edge cache first
    if (!options.bypassCache) {
      const cached = await this.edgeCache.get(path);
      if (cached) return cached;
    }
    
    // Generate optimized URLs
    const optimizedUrls = this.generateOptimizedUrls(path, options);
    
    // Try nearest CDN first
    for (const url of optimizedUrls) {
      try {
        const response = await fetch(url, {
          headers: { 'Accept-Encoding': 'br,gzip' }
        });
        
        if (response.ok) {
          const data = await response.json();
          
          // Cache at edge
          await this.edgeCache.set(path, data, options.cacheTtl);
          
          return data;
        }
      } catch (error) {
        // Try next CDN
        continue;
      }
    }
    
    throw new Error(`Failed to load asset: ${path}`);
  }
  
  private generateOptimizedUrls(path: string, options: AssetOptions): string[] {
    const urls: string[] = [];
    
    // Add WebP/AVIF support for images
    if (path.match(/\.(jpg|jpeg|png)$/)) {
      urls.push(`${path}?format=webp&quality=${options.quality || 80}`);
      urls.push(`${path}?format=avif&quality=${options.quality || 80}`);
    }
    
    // Add responsive image sizes
    if (options.width) {
      urls.push(`${path}?w=${options.width}&auto=format`);
    }
    
    // Original as fallback
    urls.push(path);
    
    return urls;
  }
  
  // Preload critical assets
  async preloadCriticalAssets(): Promise<void> {
    const criticalAssets = [
      '/core-components.js',
      '/main-styles.css',
      '/vendor-libraries.js'
    ];
    
    await Promise.allSettled(
      criticalAssets.map(asset => this.loadAsset(asset, { priority: true }))
    );
  }
}
```

**5. Monitoring - Global Observability:**

```typescript
// Global monitoring system
class GlobalMonitoringSystem {
  private metrics: MetricsCollector;
  private alerts: AlertManager;
  private tracing: DistributedTracing;
  
  constructor() {
    this.metrics = new PrometheusMetrics();
    this.alerts = new PagerDutyAlerts();
    this.tracing = new JaegerTracing();
  }
  
  trackUserExperience(userId: string, event: UXEvent): void {
    // Track Core Web Vitals per user
    this.metrics.record('user_experience_vitals', {
      userId,
      lcp: event.lcp,
      fid: event.fid,
      cls: event.cls,
      region: event.region
    });
    
    // Alert on poor experience
    if (event.lcp > 4000 || event.cls > 0.25) {
      this.alerts.trigger('poor_user_experience', {
        userId,
        metrics: { lcp: event.lcp, cls: event.cls }
      });
    }
  }
  
  trackSystemHealth(): void {
    // Monitor error rates
    const errorRate = this.metrics.getRate('errors_total');
    if (errorRate > 0.01) { // 1% error rate
      this.alerts.trigger('high_error_rate', { rate: errorRate });
    }
    
    // Monitor latency
    const p95Latency = this.metrics.getPercentile('request_duration', 0.95);
    if (p95Latency > 1000) { // 1 second
      this.alerts.trigger('high_latency', { p95: p95Latency });
    }
    
    // Monitor availability
    const uptime = this.metrics.getUptime('service_availability');
    if (uptime < 0.9999) { // 99.99%
      this.alerts.trigger('availability_degraded', { uptime });
    }
  }
  
  createDistributedTrace(operationName: string): Span {
    return this.tracing.startSpan(operationName, {
      tags: {
        service: 'react-app',
        version: process.env.APP_VERSION,
        region: process.env.AWS_REGION
      }
    });
  }
}

// React integration
const ScalableApp: React.FC = () => {
  const monitoring = useGlobalMonitoring();
  
  useEffect(() => {
    // Start monitoring
    monitoring.trackSystemHealth();
    
    // Track user experience
    const observer = new PerformanceObserver((list) => {
      list.getEntries().forEach(entry => {
        if (entry.entryType === 'largest-contentful-paint') {
          monitoring.trackUserExperience(userId, {
            lcp: entry.startTime,
            region: detectRegion()
          });
        }
      });
    });
    
    observer.observe({ entryTypes: ['largest-contentful-paint'] });
    
    return () => observer.disconnect();
  }, [monitoring]);
  
  return (
    <ErrorBoundary onError={monitoring.trackError}>
      <Suspense fallback={<GlobalLoader />}>
        <RegionAwareRouter />
      </Suspense>
    </ErrorBoundary>
  );
};
```

**6. Disaster Recovery - Multi-Region Failover:**

```typescript
// Automated failover system
class DisasterRecoverySystem {
  private healthChecks: Map<string, HealthCheck> = new Map();
  private failoverStrategies: FailoverStrategy[] = [];
  
  constructor() {
    this.setupHealthChecks();
    this.setupFailoverStrategies();
  }
  
  private setupHealthChecks(): void {
    // Check all regions
    ['us', 'eu', 'asia'].forEach(region => {
      this.healthChecks.set(region, {
        endpoint: `https://${region}.app.example.com/health`,
        interval: 30000, // 30 seconds
        timeout: 5000,   // 5 seconds
        failureThreshold: 3
      });
    });
  }
  
  async handleRegionFailure(region: string): Promise<void> {
    console.log(`Region ${region} failure detected, initiating failover`);
    
    // Update DNS to redirect traffic
    await this.updateDNSRecords(region);
    
    // Activate read replicas in other regions
    await this.promoteReadReplicas(region);
    
    // Notify users
    await this.notifyUsersOfOutage(region);
    
    // Start recovery process
    this.startRecoveryProcess(region);
  }
  
  private async updateDNSRecords(failedRegion: string): Promise<void> {
    const route53 = new AWS.Route53();
    
    // Update failover routing
    await route53.changeResourceRecordSets({
      HostedZoneId: process.env.HOSTED_ZONE_ID,
      ChangeBatch: {
        Changes: [{
          Action: 'UPSERT',
          ResourceRecordSet: {
            Name: 'app.example.com',
            Type: 'A',
            SetIdentifier: `${failedRegion}-failover`,
            HealthCheckId: this.getHealthCheckId(failedRegion),
            Failover: 'SECONDARY',
            ResourceRecords: [{ Value: '0.0.0.0' }]
          }
        }]
      }
    });
  }
  
  private async promoteReadReplicas(failedRegion: string): Promise<void> {
    const rds = new AWS.RDS();
    
    // Promote read replica to primary
    await rds.promoteReadReplica({
      DBInstanceIdentifier: `${failedRegion}-replica-1`,
      BackupRetentionPeriod: 7,
      PreferredBackupWindow: '03:00-04:00'
    });
    
    // Update application configuration
    await this.updateDatabaseConfig(`${failedRegion}-replica-1`);
  }
}

This architecture ensures:
- **99.99% uptime** through multi-region deployment
- **Real-time features** with edge computing
- **Scalability** to 10M+ users
- **Global performance** with CDN optimization
- **Disaster recovery** with automated failover
- **Observability** with comprehensive monitoring"
```

---

## Summary

✅ **Performance Scalability** - Virtual scrolling, memoization, efficient state  
✅ **Data Scalability** - Pagination, caching, optimistic updates  
✅ **Team Scalability** - Module federation, design system versioning  
✅ **Code Scalability** - Micro-frontends, feature flags  
✅ **Infrastructure Scalability** - CDN, service workers, load balancing  
✅ **Monitoring** - Performance metrics, error tracking  
✅ **Scaling Strategies** - Horizontal scaling, database sharding  
✅ **Case Studies** - Real-world examples at scale  

---

## Next Chapter

Continue to [Interview Questions Bank](../appendices/50-interview-questions.md)

---

**Chapter 49 Complete** ✅  
You now understand scalability patterns at a production engineer level.
