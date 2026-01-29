# Chapter 19: Render Props Pattern

> "Render props: Pass a function as a child and let the consumer control what gets rendered."

---

## Table of Contents
- [What Are Render Props?](#what-are-render-props)
- [Function as Child Pattern](#function-as-child-pattern)
- [Render Prop Variations](#render-prop-variations)
- [Common Use Cases](#common-use-cases)
- [Render Props vs HOCs vs Hooks](#render-props-vs-hocs-vs-hooks)
- [Performance Considerations](#performance-considerations)
- [Real Production Examples](#real-production-examples)
- [Interview Questions](#interview-questions)

---

## What Are Render Props?

**Render prop** = Component takes a function prop that returns React elements.

```tsx
<DataProvider>
  {(data) => (
    <div>{data.name}</div>
  )}
</DataProvider>
```

The component calls this function with data, letting the consumer control rendering.

---

## Function as Child Pattern

### Basic Pattern

```tsx
interface MouseTrackerProps {
  children: (position: { x: number; y: number }) => ReactNode;
}

function MouseTracker({ children }: MouseTrackerProps) {
  const [position, setPosition] = useState({ x: 0, y: 0 });
  
  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      setPosition({ x: e.clientX, y: e.clientY });
    };
    
    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);
  
  return <>{children(position)}</>;
}

// Usage - consumer controls rendering
<MouseTracker>
  {({ x, y }) => (
    <div>
      Mouse position: {x}, {y}
    </div>
  )}
</MouseTracker>

<MouseTracker>
  {({ x, y }) => (
    <h1>X: {x}</h1>
  )}
</MouseTracker>
```

---

### Multiple Render Props

```tsx
interface DataFetcherProps<T> {
  url: string;
  loading: (loading: boolean) => ReactNode;
  error: (error: Error) => ReactNode;
  success: (data: T) => ReactNode;
}

function DataFetcher<T>({ url, loading, error, success }: DataFetcherProps<T>) {
  const [state, setState] = useState({
    data: null as T | null,
    loading: true,
    error: null as Error | null
  });
  
  useEffect(() => {
    fetch(url)
      .then(r => r.json())
      .then(data => setState({ data, loading: false, error: null }))
      .catch(err => setState({ data: null, loading: false, error: err }));
  }, [url]);
  
  if (state.loading) return <>{loading(true)}</>;
  if (state.error) return <>{error(state.error)}</>;
  return <>{success(state.data!)}</>;
}

// Usage
<DataFetcher
  url="/api/user"
  loading={() => <Spinner />}
  error={(err) => <div>Error: {err.message}</div>}
  success={(user) => <div>Hello, {user.name}</div>}
/>
```

---

## Render Prop Variations

### Named Render Prop

```tsx
interface ListProps<T> {
  items: T[];
  renderItem: (item: T, index: number) => ReactNode;
}

function List<T>({ items, renderItem }: ListProps<T>) {
  return (
    <ul>
      {items.map((item, index) => (
        <li key={index}>{renderItem(item, index)}</li>
      ))}
    </ul>
  );
}

// Usage
<List
  items={users}
  renderItem={(user, index) => (
    <div>
      {index + 1}. {user.name}
    </div>
  )}
/>
```

---

### Render Prop with Default

```tsx
interface ToggleProps {
  children?: (state: boolean, toggle: () => void) => ReactNode;
  render?: (state: boolean, toggle: () => void) => ReactNode;
  defaultOpen?: boolean;
}

function Toggle({ children, render, defaultOpen = false }: ToggleProps) {
  const [isOpen, setIsOpen] = useState(defaultOpen);
  const toggle = () => setIsOpen(prev => !prev);
  
  // Try render prop, fall back to children
  const renderFn = render || children;
  
  if (!renderFn) {
    return null;
  }
  
  return <>{renderFn(isOpen, toggle)}</>;
}

// Usage - both syntaxes work
<Toggle>
  {(isOpen, toggle) => (
    <button onClick={toggle}>
      {isOpen ? 'Open' : 'Closed'}
    </button>
  )}
</Toggle>

<Toggle render={(isOpen, toggle) => (
  <button onClick={toggle}>
    {isOpen ? 'Open' : 'Closed'}
  </button>
)} />
```

---

## Common Use Cases

### 1. Mouse Tracking

```tsx
function MouseTracker({ children }: { children: (pos: { x: number; y: number }) => ReactNode }) {
  const [position, setPosition] = useState({ x: 0, y: 0 });
  
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      setPosition({ x: e.clientX, y: e.clientY });
    };
    
    document.addEventListener('mousemove', handler);
    return () => document.removeEventListener('mousemove', handler);
  }, []);
  
  return <>{children(position)}</>;
}

// Usage - custom cursor
<MouseTracker>
  {({ x, y }) => (
    <div
      style={{
        position: 'fixed',
        left: x,
        top: y,
        pointerEvents: 'none'
      }}
    >
      🎯
    </div>
  )}
</MouseTracker>
```

---

### 2. Viewport Detection

```tsx
function ViewportTracker({
  children
}: {
  children: (viewport: { width: number; height: number }) => ReactNode;
}) {
  const [viewport, setViewport] = useState({
    width: window.innerWidth,
    height: window.innerHeight
  });
  
  useEffect(() => {
    const handler = () => {
      setViewport({
        width: window.innerWidth,
        height: window.innerHeight
      });
    };
    
    window.addEventListener('resize', handler);
    return () => window.removeEventListener('resize', handler);
  }, []);
  
  return <>{children(viewport)}</>;
}

// Usage - responsive rendering
<ViewportTracker>
  {({ width }) => (
    width < 768 ? <MobileLayout /> : <DesktopLayout />
  )}
</ViewportTracker>
```

---

### 3. Data Fetching

```tsx
interface FetchRenderProps<T> {
  data: T | null;
  loading: boolean;
  error: Error | null;
  refetch: () => void;
}

function Fetch<T>({
  url,
  children
}: {
  url: string;
  children: (props: FetchRenderProps<T>) => ReactNode;
}) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  
  const fetchData = useCallback(() => {
    setLoading(true);
    fetch(url)
      .then(r => r.json())
      .then(data => {
        setData(data);
        setLoading(false);
      })
      .catch(err => {
        setError(err);
        setLoading(false);
      });
  }, [url]);
  
  useEffect(() => {
    fetchData();
  }, [fetchData]);
  
  return <>{children({ data, loading, error, refetch: fetchData })}</>;
}

// Usage
<Fetch url="/api/users">
  {({ data, loading, error, refetch }) => {
    if (loading) return <Spinner />;
    if (error) return <Error error={error} onRetry={refetch} />;
    return <UserList users={data} />;
  }}
</Fetch>
```

---

### 4. Form State Management

```tsx
interface FormProps<T> {
  initialValues: T;
  onSubmit: (values: T) => void;
  children: (props: {
    values: T;
    handleChange: (field: keyof T) => (e: React.ChangeEvent<HTMLInputElement>) => void;
    handleSubmit: (e: React.FormEvent) => void;
    reset: () => void;
  }) => ReactNode;
}

function Form<T extends Record<string, any>>({
  initialValues,
  onSubmit,
  children
}: FormProps<T>) {
  const [values, setValues] = useState<T>(initialValues);
  
  const handleChange = (field: keyof T) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setValues(prev => ({ ...prev, [field]: e.target.value }));
  };
  
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(values);
  };
  
  const reset = () => setValues(initialValues);
  
  return <>{children({ values, handleChange, handleSubmit, reset })}</>;
}

// Usage
<Form
  initialValues={{ email: '', password: '' }}
  onSubmit={(values) => console.log(values)}
>
  {({ values, handleChange, handleSubmit }) => (
    <form onSubmit={handleSubmit}>
      <input
        type="email"
        value={values.email}
        onChange={handleChange('email')}
      />
      <input
        type="password"
        value={values.password}
        onChange={handleChange('password')}
      />
      <button type="submit">Login</button>
    </form>
  )}
</Form>
```

---

### 5. Pagination

```tsx
interface PaginationProps {
  totalItems: number;
  itemsPerPage: number;
  children: (props: {
    currentPage: number;
    totalPages: number;
    goToPage: (page: number) => void;
    nextPage: () => void;
    prevPage: () => void;
    startIndex: number;
    endIndex: number;
  }) => ReactNode;
}

function Pagination({ totalItems, itemsPerPage, children }: PaginationProps) {
  const [currentPage, setCurrentPage] = useState(1);
  const totalPages = Math.ceil(totalItems / itemsPerPage);
  
  const goToPage = (page: number) => {
    setCurrentPage(Math.max(1, Math.min(page, totalPages)));
  };
  
  const nextPage = () => goToPage(currentPage + 1);
  const prevPage = () => goToPage(currentPage - 1);
  
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = Math.min(startIndex + itemsPerPage, totalItems);
  
  return <>{children({
    currentPage,
    totalPages,
    goToPage,
    nextPage,
    prevPage,
    startIndex,
    endIndex
  })}</>;
}

// Usage
<Pagination totalItems={100} itemsPerPage={10}>
  {({ currentPage, totalPages, nextPage, prevPage, startIndex, endIndex }) => (
    <div>
      <div>
        Items {startIndex + 1} - {endIndex} of {totalItems}
      </div>
      <button onClick={prevPage} disabled={currentPage === 1}>
        Previous
      </button>
      <span>Page {currentPage} of {totalPages}</span>
      <button onClick={nextPage} disabled={currentPage === totalPages}>
        Next
      </button>
    </div>
  )}
</Pagination>
```

---

## Render Props vs HOCs vs Hooks

### Same Problem, Three Solutions

**Problem:** Share mouse position logic

**Solution 1: HOC**
```tsx
function withMousePosition(Component) {
  return function WithMousePosition(props) {
    const [position, setPosition] = useState({ x: 0, y: 0 });
    
    useEffect(() => {
      const handler = (e) => setPosition({ x: e.clientX, y: e.clientY });
      document.addEventListener('mousemove', handler);
      return () => document.removeEventListener('mousemove', handler);
    }, []);
    
    return <Component {...props} mousePosition={position} />;
  };
}

const ComponentWithMouse = withMousePosition(Component);
```

**Solution 2: Render Props**
```tsx
<MouseTracker>
  {(position) => <Component mousePosition={position} />}
</MouseTracker>
```

**Solution 3: Hooks (Modern)**
```tsx
function Component() {
  const position = useMousePosition();
  return <div>{position.x}, {position.y}</div>;
}
```

---

### Comparison

| Feature | HOC | Render Props | Hooks |
|---------|-----|--------------|-------|
| **Indirection** | High | Medium | Low |
| **Wrapper components** | Yes | Yes | No |
| **Naming collisions** | Possible | No | No |
| **Flexibility** | Low | High | High |
| **Composability** | Hard | Medium | Easy |
| **TypeScript** | Medium | Good | Excellent |
| **Modern standard** | No | No | Yes |

**Modern choice:** Use hooks. They're cleaner and more composable.

---

## Performance Considerations

### Problem: Inline Functions Create New References

```tsx
// ❌ Bad: New function every render
<DataFetcher>
  {(data) => <Component data={data} />}
</DataFetcher>

// If Component is memoized, it still re-renders because children prop changes
```

**Solution: useCallback**

```tsx
const renderData = useCallback((data) => (
  <Component data={data} />
), []);

<DataFetcher>
  {renderData}
</DataFetcher>
```

---

### Problem: Callback Hell

```tsx
// ❌ Bad: Deeply nested
<Auth>
  {(user) => (
    <Fetch url={`/api/users/${user.id}/posts`}>
      {(posts) => (
        <Fetch url={`/api/posts/${posts[0].id}/comments`}>
          {(comments) => (
            <div>
              {comments.map(c => <div key={c.id}>{c.text}</div>)}
            </div>
          )}
        </Fetch>
      )}
    </Fetch>
  )}
</Auth>
```

**Solution: Extract components or use hooks**

```tsx
function PostsWithComments({ userId }) {
  const posts = useFetch(`/api/users/${userId}/posts`);
  const comments = useFetch(`/api/posts/${posts[0]?.id}/comments`);
  
  return (
    <div>
      {comments?.map(c => <div key={c.id}>{c.text}</div>)}
    </div>
  );
}

<Auth>
  {(user) => <PostsWithComments userId={user.id} />}
</Auth>
```

---

## Real Production Examples

### Example 1: Infinite Scroll

```tsx
interface InfiniteScrollProps {
  loadMore: () => void;
  hasMore: boolean;
  loading: boolean;
  children: ReactNode;
}

function InfiniteScroll({ loadMore, hasMore, loading, children }: InfiniteScrollProps) {
  const loaderRef = useRef<HTMLDivElement>(null);
  
  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && hasMore && !loading) {
          loadMore();
        }
      },
      { threshold: 0.1 }
    );
    
    if (loaderRef.current) {
      observer.observe(loaderRef.current);
    }
    
    return () => observer.disconnect();
  }, [loadMore, hasMore, loading]);
  
  return (
    <>
      {children}
      <div ref={loaderRef} style={{ height: '20px' }}>
        {loading && <Spinner />}
      </div>
    </>
  );
}

// Usage
function FeedList() {
  const [items, setItems] = useState([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [loading, setLoading] = useState(false);
  
  const loadMore = async () => {
    setLoading(true);
    const newItems = await fetchPage(page);
    setItems(prev => [...prev, ...newItems]);
    setPage(p => p + 1);
    setHasMore(newItems.length > 0);
    setLoading(false);
  };
  
  return (
    <InfiniteScroll loadMore={loadMore} hasMore={hasMore} loading={loading}>
      {items.map(item => <FeedItem key={item.id} item={item} />)}
    </InfiniteScroll>
  );
}
```

---

### Example 2: Virtual List

```tsx
interface VirtualListProps<T> {
  items: T[];
  itemHeight: number;
  containerHeight: number;
  renderItem: (item: T, index: number) => ReactNode;
}

function VirtualList<T>({ items, itemHeight, containerHeight, renderItem }: VirtualListProps<T>) {
  const [scrollTop, setScrollTop] = useState(0);
  
  const startIndex = Math.floor(scrollTop / itemHeight);
  const endIndex = Math.ceil((scrollTop + containerHeight) / itemHeight);
  
  const visibleItems = items.slice(
    Math.max(0, startIndex - 5),
    Math.min(items.length, endIndex + 5)
  );
  
  const offsetY = Math.max(0, startIndex - 5) * itemHeight;
  
  return (
    <div
      style={{ height: containerHeight, overflow: 'auto' }}
      onScroll={(e) => setScrollTop(e.currentTarget.scrollTop)}
    >
      <div style={{ height: items.length * itemHeight, position: 'relative' }}>
        <div style={{ transform: `translateY(${offsetY}px)` }}>
          {visibleItems.map((item, index) => (
            <div key={startIndex + index} style={{ height: itemHeight }}>
              {renderItem(item, startIndex + index)}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// Usage
<VirtualList
  items={largeArray}
  itemHeight={50}
  containerHeight={500}
  renderItem={(item, index) => (
    <div>
      {index}. {item.name}
    </div>
  )}
/>
```

---

## Interview Questions

### Mid Level

**Q: What is the render props pattern? Why would you use it?**

✅ **Strong Answer**:
"Render props is a pattern where a component takes a function as a prop (usually `children`) and calls it with data, letting the consumer control what gets rendered.

**Example:**
```tsx
<MouseTracker>
  {({ x, y }) => (
    <div>Position: {x}, {y}</div>
  )}
</MouseTracker>

function MouseTracker({ children }) {
  const [position, setPosition] = useState({ x: 0, y: 0 });
  
  useEffect(() => {
    const handler = (e) => setPosition({ x: e.clientX, y: e.clientY });
    document.addEventListener('mousemove', handler);
    return () => document.removeEventListener('mousemove', handler);
  }, []);
  
  return children(position);
}
```

**Why use it:**

1. **Flexibility** - Consumer controls rendering completely
2. **No naming collisions** - Unlike HOCs where props might conflict
3. **Explicit data flow** - Clear what data is being passed
4. **Reusable logic** - Share stateful logic without JSX assumptions

**Benefits over HOCs:**
- More flexible
- Clearer data flow
- No wrapper hell
- No prop naming issues

**Modern alternative: Hooks**

Today I'd use a custom hook instead:
```tsx
function useMousePosition() {
  const [position, setPosition] = useState({ x: 0, y: 0 });
  
  useEffect(() => {
    const handler = (e) => setPosition({ x: e.clientX, y: e.clientY });
    document.addEventListener('mousemove', handler);
    return () => document.removeEventListener('mousemove', handler);
  }, []);
  
  return position;
}

// Usage
function Component() {
  const { x, y } = useMousePosition();
  return <div>Position: {x}, {y}</div>;
}
```

Hooks are simpler - no extra components, no nesting."

---

### Senior Level

**Q: You're building a data table component with sorting, filtering, and pagination. How would you design the API using render props? What are the trade-offs?**

✅ **Strong Answer**:
"I'd design a composable API with render props for maximum flexibility:

```tsx
interface DataTableProps<T> {
  data: T[];
  children: (api: {
    // Data
    items: T[];
    totalItems: number;
    
    // Sorting
    sortBy: string | null;
    sortOrder: 'asc' | 'desc';
    sort: (field: string) => void;
    
    // Filtering
    filters: Record<string, any>;
    setFilter: (field: string, value: any) => void;
    clearFilters: () => void;
    
    // Pagination
    page: number;
    pageSize: number;
    totalPages: number;
    goToPage: (page: number) => void;
    setPageSize: (size: number) => void;
  }) => ReactNode;
}

function DataTable<T>({ data, children }: DataTableProps<T>) {
  // State management
  const [sortBy, setSortBy] = useState<string | null>(null);
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');
  const [filters, setFilters] = useState<Record<string, any>>({});
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  
  // Compute filtered/sorted data
  const processedData = useMemo(() => {
    let result = [...data];
    
    // Apply filters
    Object.entries(filters).forEach(([field, value]) => {
      if (value) {
        result = result.filter(item => 
          String(item[field]).toLowerCase().includes(String(value).toLowerCase())
        );
      }
    });
    
    // Apply sorting
    if (sortBy) {
      result.sort((a, b) => {
        const aVal = a[sortBy];
        const bVal = b[sortBy];
        const compare = aVal < bVal ? -1 : aVal > bVal ? 1 : 0;
        return sortOrder === 'asc' ? compare : -compare;
      });
    }
    
    return result;
  }, [data, filters, sortBy, sortOrder]);
  
  // Pagination
  const totalPages = Math.ceil(processedData.length / pageSize);
  const startIndex = (page - 1) * pageSize;
  const paginatedData = processedData.slice(startIndex, startIndex + pageSize);
  
  // API
  const sort = (field: string) => {
    if (sortBy === field) {
      setSortOrder(order => order === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setSortOrder('asc');
    }
  };
  
  const setFilter = (field: string, value: any) => {
    setFilters(prev => ({ ...prev, [field]: value }));
    setPage(1); // Reset to first page
  };
  
  return <>{children({
    items: paginatedData,
    totalItems: processedData.length,
    sortBy,
    sortOrder,
    sort,
    filters,
    setFilter,
    clearFilters: () => setFilters({}),
    page,
    pageSize,
    totalPages,
    goToPage: setPage,
    setPageSize
  })}</>;
}

// Usage - complete control over UI
<DataTable data={users}>
  {({ items, sort, sortBy, sortOrder, setFilter, page, totalPages, goToPage }) => (
    <div>
      {/* Search */}
      <input
        placeholder="Search name..."
        onChange={e => setFilter('name', e.target.value)}
      />
      
      {/* Table */}
      <table>
        <thead>
          <tr>
            <th onClick={() => sort('name')}>
              Name {sortBy === 'name' && (sortOrder === 'asc' ? '↑' : '↓')}
            </th>
            <th onClick={() => sort('email')}>
              Email {sortBy === 'email' && (sortOrder === 'asc' ? '↑' : '↓')}
            </th>
          </tr>
        </thead>
        <tbody>
          {items.map(user => (
            <tr key={user.id}>
              <td>{user.name}</td>
              <td>{user.email}</td>
            </tr>
          ))}
        </tbody>
      </table>
      
      {/* Pagination */}
      <div>
        {Array.from({ length: totalPages }, (_, i) => (
          <button key={i} onClick={() => goToPage(i + 1)}>
            {i + 1}
          </button>
        ))}
      </div>
    </div>
  )}
</DataTable>
```

**Trade-offs:**

**Pros:**
✅ Maximum flexibility - consumer controls all UI
✅ No assumptions about styling
✅ Easy to test (logic separate from UI)
✅ Composable - can wrap in other components

**Cons:**
❌ More verbose for consumers
❌ Inline functions can hurt performance
❌ Callback hell if deeply nested
❌ No default UI (must build everything)

**Alternative: Compound components**

```tsx
<DataTable data={users}>
  <DataTable.Search field="name" />
  <DataTable.Header>
    <DataTable.Column field="name" sortable>Name</DataTable.Column>
    <DataTable.Column field="email" sortable>Email</DataTable.Column>
  </DataTable.Header>
  <DataTable.Body />
  <DataTable.Pagination />
</DataTable>
```

This provides default UI but less flexibility.

**Real decision:**
Built both versions:
- **Render props** for internal tools (devs need full control)
- **Compound components** for marketing pages (quick to use, consistent look)

Each serves different use cases."

---

## Summary

✅ **Render props = function that returns JSX**  
✅ **Consumer controls rendering** - maximum flexibility  
✅ **Explicit data flow** - clear what's passed  
✅ **No naming collisions** unlike HOCs  
✅ **Modern alternative: hooks** - simpler, no nesting  
✅ **Use for** reusable logic with flexible UI  
✅ **Avoid callback hell** - extract components  
✅ **Performance: useCallback** to memoize render functions  

---

## Next Chapter

Continue to [Chapter 20: Compound Components](./20-compound-components.md)

---

**Chapter 19 Complete** ✅  
You now understand render props at a production engineer level.
