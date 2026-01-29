# Chapter 39: Re-render Optimization

> "Unnecessary re-renders are the #1 performance issue in React apps. Learn to prevent them strategically."

---

## Table of Contents
- [Understanding Re-renders](#understanding-re-renders)
- [React.memo](#reactmemo)
- [useMemo](#usememo)
- [useCallback](#usecallback)
- [Component Composition](#component-composition)
- [Context Optimization](#context-optimization)
- [When NOT to Optimize](#when-not-to-optimize)
- [Production Patterns](#production-patterns)
- [Interview Questions](#interview-questions)

---

## Understanding Re-renders

### Why Components Re-render

```tsx
function Parent() {
  const [count, setCount] = useState(0);
  
  console.log('Parent render');
  
  return (
    <div>
      <button onClick={() => setCount(count + 1)}>Increment</button>
      <Child />
    </div>
  );
}

function Child() {
  console.log('Child render'); // Logs every time parent renders!
  return <p>I am a child</p>;
}

// Click button:
// "Parent render"
// "Child render"  ← Unnecessary! Child has no props
```

**Default behavior:** When parent re-renders, all children re-render.

---

### Measuring Re-render Impact

```tsx
function ExpensiveChild() {
  const start = performance.now();
  
  // Expensive work
  let result = 0;
  for (let i = 0; i < 1000000; i++) {
    result += i;
  }
  
  const duration = performance.now() - start;
  console.log(`Render took ${duration}ms`);
  
  return <p>Result: {result}</p>;
}

// If this re-renders unnecessarily, you waste time
```

---

## React.memo

### Basic Usage

```tsx
// Without memo: Re-renders when parent re-renders
function Child({ name }: { name: string }) {
  console.log('Child render');
  return <p>Hello {name}</p>;
}

// With memo: Only re-renders when props change
const MemoizedChild = React.memo(Child);

function Parent() {
  const [count, setCount] = useState(0);
  
  return (
    <div>
      <button onClick={() => setCount(count + 1)}>Increment</button>
      <MemoizedChild name="John" /> {/* Doesn't re-render! */}
    </div>
  );
}
```

---

### Custom Comparison

```tsx
interface Props {
  user: User;
  onClick: () => void;
}

// Default: Shallow comparison of props
const MemoizedComponent = React.memo(Component);

// Custom: Deep comparison or specific logic
const MemoizedComponent = React.memo(
  Component,
  (prevProps, nextProps) => {
    // Return true if props are equal (skip re-render)
    // Return false if props changed (re-render)
    return prevProps.user.id === nextProps.user.id;
  }
);
```

---

### When React.memo Helps

```tsx
// ✅ Good: Expensive component
const ExpensiveList = React.memo(({ items }: { items: Item[] }) => {
  // Expensive rendering
  const processed = items.map(item => expensiveTransform(item));
  
  return (
    <ul>
      {processed.map(item => (
        <li key={item.id}>{item.name}</li>
      ))}
    </ul>
  );
});

// ✅ Good: Frequently re-rendering parent
function FrequentParent() {
  const [count, setCount] = useState(0);
  
  useEffect(() => {
    const interval = setInterval(() => setCount(c => c + 1), 100);
    return () => clearInterval(interval);
  }, []);
  
  return (
    <div>
      <p>Count: {count}</p>
      <ExpensiveChild /> {/* Would re-render 10x/sec without memo */}
    </div>
  );
}
```

---

### When React.memo Doesn't Help

```tsx
// ❌ Bad: Props always change
function Parent() {
  const [count, setCount] = useState(0);
  
  return (
    <div>
      <button onClick={() => setCount(count + 1)}>Increment</button>
      
      {/* New object every render - memo useless! */}
      <MemoizedChild config={{ theme: 'dark' }} />
      
      {/* New function every render - memo useless! */}
      <MemoizedChild onClick={() => console.log('click')} />
    </div>
  );
}

// Solution: Memoize props
function Parent() {
  const [count, setCount] = useState(0);
  
  const config = useMemo(() => ({ theme: 'dark' }), []);
  const handleClick = useCallback(() => console.log('click'), []);
  
  return (
    <div>
      <button onClick={() => setCount(count + 1)}>Increment</button>
      <MemoizedChild config={config} onClick={handleClick} />
    </div>
  );
}
```

---

## useMemo

### Basic Usage

```tsx
// Without useMemo: Recalculates every render
function ProductList({ products }: { products: Product[] }) {
  // Expensive calculation runs every render!
  const sortedProducts = products.sort((a, b) => b.price - a.price);
  
  return (
    <ul>
      {sortedProducts.map(p => (
        <li key={p.id}>{p.name}</li>
      ))}
    </ul>
  );
}

// With useMemo: Only recalculates when products change
function ProductList({ products }: { products: Product[] }) {
  const sortedProducts = useMemo(
    () => products.sort((a, b) => b.price - a.price),
    [products]
  );
  
  return (
    <ul>
      {sortedProducts.map(p => (
        <li key={p.id}>{p.name}</li>
      ))}
    </ul>
  );
}
```

---

### Expensive Calculations

```tsx
function DataVisualization({ data }: { data: number[] }) {
  // Expensive: Process 10,000 data points
  const processed = useMemo(() => {
    console.log('Processing data...');
    
    return data.map(value => ({
      value,
      normalized: value / Math.max(...data),
      percentile: calculatePercentile(value, data)
    }));
  }, [data]);
  
  return (
    <div>
      {processed.map((item, i) => (
        <div key={i}>
          Value: {item.value}, Percentile: {item.percentile}
        </div>
      ))}
    </div>
  );
}
```

---

### Referential Equality

```tsx
// Problem: New object every render
function Parent() {
  const [count, setCount] = useState(0);
  
  // New object reference every render
  const config = { theme: 'dark', count };
  
  return <Child config={config} />;
}

const Child = React.memo(({ config }) => {
  // Re-renders every time because config is new object
  return <p>Theme: {config.theme}</p>;
});

// Solution: useMemo for stable reference
function Parent() {
  const [count, setCount] = useState(0);
  
  const config = useMemo(
    () => ({ theme: 'dark', count }),
    [count]
  );
  
  return <Child config={config} />;
}
```

---

### When to Use useMemo

```tsx
// ✅ Good: Expensive calculation
const result = useMemo(() => {
  return expensiveCalculation(data);
}, [data]);

// ✅ Good: Referential equality for memo'd child
const config = useMemo(() => ({ theme: 'dark' }), []);

// ❌ Bad: Simple calculation
const doubled = useMemo(() => count * 2, [count]); // Overkill!

// ❌ Bad: Primitive value
const name = useMemo(() => 'John', []); // Useless!
```

---

## useCallback

### Basic Usage

```tsx
// Without useCallback: New function every render
function Parent() {
  const [count, setCount] = useState(0);
  
  // New function every render
  const handleClick = () => {
    console.log('Clicked');
  };
  
  return <Child onClick={handleClick} />;
}

const Child = React.memo(({ onClick }) => {
  // Re-renders every time because onClick is new function
  return <button onClick={onClick}>Click</button>;
});

// With useCallback: Stable function reference
function Parent() {
  const [count, setCount] = useState(0);
  
  const handleClick = useCallback(() => {
    console.log('Clicked');
  }, []);
  
  return <Child onClick={handleClick} />;
}
```

---

### With Dependencies

```tsx
function SearchBox() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  
  // Recreates when query changes
  const handleSearch = useCallback(async () => {
    const data = await searchAPI(query);
    setResults(data);
  }, [query]);
  
  return (
    <div>
      <input value={query} onChange={e => setQuery(e.target.value)} />
      <SearchButton onClick={handleSearch} />
    </div>
  );
}
```

---

### useCallback vs useMemo

```tsx
// These are equivalent:

// useCallback
const handleClick = useCallback(() => {
  console.log('clicked');
}, []);

// useMemo
const handleClick = useMemo(() => {
  return () => console.log('clicked');
}, []);

// useCallback is just syntactic sugar for useMemo
```

---

### When to Use useCallback

```tsx
// ✅ Good: Passed to memo'd child
const handleClick = useCallback(() => {
  doSomething();
}, []);

return <MemoizedChild onClick={handleClick} />;

// ✅ Good: Used in useEffect dependency
useEffect(() => {
  handleClick();
}, [handleClick]);

// ❌ Bad: Not passed to memo'd component
const handleClick = useCallback(() => {
  doSomething();
}, []);

return <button onClick={handleClick}>Click</button>; // Overkill!
```

---

## Component Composition

### Children Prop Pattern

```tsx
// ❌ Problem: Child re-renders when parent state changes
function Parent() {
  const [count, setCount] = useState(0);
  
  return (
    <div>
      <button onClick={() => setCount(count + 1)}>Increment</button>
      <ExpensiveChild /> {/* Re-renders! */}
    </div>
  );
}

// ✅ Solution: Pass as children
function Parent({ children }: { children: React.ReactNode }) {
  const [count, setCount] = useState(0);
  
  return (
    <div>
      <button onClick={() => setCount(count + 1)}>Increment</button>
      {children} {/* Doesn't re-render! */}
    </div>
  );
}

// Usage
<Parent>
  <ExpensiveChild />
</Parent>
```

**Why it works:** `children` is a prop, and it doesn't change when parent state changes.

---

### Component Splitting

```tsx
// ❌ Problem: Entire component re-renders
function Dashboard() {
  const [count, setCount] = useState(0);
  
  return (
    <div>
      <button onClick={() => setCount(count + 1)}>Increment</button>
      <p>Count: {count}</p>
      
      {/* These re-render unnecessarily */}
      <UserProfile />
      <RecentActivity />
      <Analytics />
    </div>
  );
}

// ✅ Solution: Split into smaller components
function Counter() {
  const [count, setCount] = useState(0);
  
  return (
    <div>
      <button onClick={() => setCount(count + 1)}>Increment</button>
      <p>Count: {count}</p>
    </div>
  );
}

function Dashboard() {
  return (
    <div>
      <Counter />
      
      {/* These don't re-render when counter changes */}
      <UserProfile />
      <RecentActivity />
      <Analytics />
    </div>
  );
}
```

---

### State Colocation

```tsx
// ❌ Problem: State too high in tree
function App() {
  const [modalOpen, setModalOpen] = useState(false);
  
  return (
    <div>
      {/* All re-render when modal state changes */}
      <Header />
      <Sidebar />
      <Content />
      <Footer />
      
      {modalOpen && <Modal onClose={() => setModalOpen(false)} />}
    </div>
  );
}

// ✅ Solution: Move state closer to where it's used
function App() {
  return (
    <div>
      <Header />
      <Sidebar />
      <Content />
      <Footer />
      <ModalContainer /> {/* State inside here */}
    </div>
  );
}

function ModalContainer() {
  const [modalOpen, setModalOpen] = useState(false);
  
  return (
    <>
      <button onClick={() => setModalOpen(true)}>Open Modal</button>
      {modalOpen && <Modal onClose={() => setModalOpen(false)} />}
    </>
  );
}
```

---

## Context Optimization

### Split Contexts

```tsx
// ❌ Problem: Single context causes unnecessary re-renders
const AppContext = createContext(null);

function App() {
  const [user, setUser] = useState(null);
  const [theme, setTheme] = useState('light');
  
  const value = { user, setUser, theme, setTheme };
  
  return (
    <AppContext.Provider value={value}>
      <UserProfile /> {/* Re-renders when theme changes */}
      <ThemeToggle /> {/* Re-renders when user changes */}
    </AppContext.Provider>
  );
}

// ✅ Solution: Split into separate contexts
const UserContext = createContext(null);
const ThemeContext = createContext(null);

function App() {
  const [user, setUser] = useState(null);
  const [theme, setTheme] = useState('light');
  
  const userValue = useMemo(() => ({ user, setUser }), [user]);
  const themeValue = useMemo(() => ({ theme, setTheme }), [theme]);
  
  return (
    <UserContext.Provider value={userValue}>
      <ThemeContext.Provider value={themeValue}>
        <UserProfile /> {/* Only re-renders when user changes */}
        <ThemeToggle /> {/* Only re-renders when theme changes */}
      </ThemeContext.Provider>
    </UserContext.Provider>
  );
}
```

---

### Memoize Context Value

```tsx
// ❌ Problem: New object every render
function App() {
  const [user, setUser] = useState(null);
  
  // New object every render!
  const value = { user, setUser };
  
  return (
    <UserContext.Provider value={value}>
      <Child />
    </UserContext.Provider>
  );
}

// ✅ Solution: Memoize context value
function App() {
  const [user, setUser] = useState(null);
  
  const value = useMemo(
    () => ({ user, setUser }),
    [user]
  );
  
  return (
    <UserContext.Provider value={value}>
      <Child />
    </UserContext.Provider>
  );
}
```

---

### Context Selectors

```tsx
// ❌ Problem: Component re-renders for any context change
function UserName() {
  const { user } = useContext(UserContext);
  
  // Re-renders when ANY user property changes
  return <p>{user.name}</p>;
}

// ✅ Solution: Use context selector library
import { createContext, useContextSelector } from 'use-context-selector';

const UserContext = createContext(null);

function UserName() {
  // Only re-renders when name changes
  const name = useContextSelector(UserContext, ctx => ctx.user.name);
  
  return <p>{name}</p>;
}
```

---

## When NOT to Optimize

### Premature Optimization

```tsx
// ❌ Don't optimize without measuring
const Button = React.memo(({ onClick, children }) => (
  <button onClick={onClick}>{children}</button>
));

// This is overkill for a simple button!
// Only optimize if profiling shows it's slow
```

---

### Over-optimization

```tsx
// ❌ Too much memoization
function Component({ a, b, c }) {
  const sum = useMemo(() => a + b, [a, b]); // Overkill!
  const product = useMemo(() => a * b, [a, b]); // Overkill!
  const result = useMemo(() => sum + product, [sum, product]); // Overkill!
  
  return <p>{result}</p>;
}

// ✅ Just calculate directly
function Component({ a, b, c }) {
  const sum = a + b;
  const product = a * b;
  const result = sum + product;
  
  return <p>{result}</p>;
}
```

---

### When Renders Are Fast

```tsx
// ✅ Don't optimize fast components
function SimpleComponent({ name }) {
  // Renders in < 1ms, no need to optimize
  return <p>Hello {name}</p>;
}

// Only optimize if profiling shows > 16ms (60fps threshold)
```

---

## Production Patterns

### Optimization Checklist

```tsx
// 1. Measure first
// Use React DevTools Profiler
// Identify slow components

// 2. Check if optimization needed
// Is component slow? (> 16ms)
// Does it re-render frequently?
// Does it have expensive calculations?

// 3. Choose optimization
// React.memo: Prevent re-renders
// useMemo: Cache expensive calculations
// useCallback: Stable function references
// Component composition: Avoid re-renders

// 4. Verify improvement
// Re-profile after optimization
// Measure actual performance gain
```

---

### Complete Example

```tsx
// Before optimization
function ProductList({ products, onProductClick }) {
  const [sortBy, setSortBy] = useState('price');
  
  // Expensive: Runs every render
  const sortedProducts = products.sort((a, b) => {
    return sortBy === 'price' ? b.price - a.price : a.name.localeCompare(b.name);
  });
  
  return (
    <div>
      <select value={sortBy} onChange={e => setSortBy(e.target.value)}>
        <option value="price">Price</option>
        <option value="name">Name</option>
      </select>
      
      <ul>
        {sortedProducts.map(product => (
          <ProductItem
            key={product.id}
            product={product}
            onClick={() => onProductClick(product)}
          />
        ))}
      </ul>
    </div>
  );
}

// After optimization
function ProductList({ products, onProductClick }) {
  const [sortBy, setSortBy] = useState('price');
  
  // 1. Memoize expensive calculation
  const sortedProducts = useMemo(() => {
    return [...products].sort((a, b) => {
      return sortBy === 'price' ? b.price - a.price : a.name.localeCompare(b.name);
    });
  }, [products, sortBy]);
  
  // 2. Memoize callback
  const handleProductClick = useCallback(
    (product) => {
      onProductClick(product);
    },
    [onProductClick]
  );
  
  return (
    <div>
      <select value={sortBy} onChange={e => setSortBy(e.target.value)}>
        <option value="price">Price</option>
        <option value="name">Name</option>
      </select>
      
      <ul>
        {sortedProducts.map(product => (
          <MemoizedProductItem
            key={product.id}
            product={product}
            onClick={handleProductClick}
          />
        ))}
      </ul>
    </div>
  );
}

// 3. Memoize child component
const MemoizedProductItem = React.memo(ProductItem);
```

---

## Interview Questions

### Mid Level

**Q: When should you use React.memo, useMemo, and useCallback? Give examples of when each is appropriate.**

✅ **Strong Answer**:
"Each optimization tool has specific use cases:

**React.memo - Prevent component re-renders:**

```tsx
// Use when: Component is expensive and props rarely change
const ExpensiveList = React.memo(({ items }) => {
  // Expensive rendering logic
  const processed = items.map(item => expensiveTransform(item));
  
  return <ul>{processed.map(item => <li key={item.id}>{item.name}</li>)}</ul>;
});

// Parent re-renders won't trigger ExpensiveList re-render
// unless items prop changes
```

**When to use React.memo:**
- Component renders slowly (> 16ms)
- Parent re-renders frequently
- Props change infrequently
- Component is pure (same props = same output)

**useMemo - Cache expensive calculations:**

```tsx
// Use when: Calculation is expensive
function DataAnalysis({ data }) {
  const analysis = useMemo(() => {
    // Expensive: Process 10,000 data points
    return data.map(point => ({
      value: point,
      percentile: calculatePercentile(point, data),
      zscore: calculateZScore(point, data)
    }));
  }, [data]);
  
  return <Chart data={analysis} />;
}
```

**When to use useMemo:**
- Calculation takes > 5ms
- Calculation runs on every render
- Result is used in render or passed to memo'd component
- Need referential equality for objects/arrays

**useCallback - Stable function references:**

```tsx
// Use when: Function passed to memo'd component
function Parent() {
  const [count, setCount] = useState(0);
  
  const handleClick = useCallback(() => {
    console.log('Clicked');
  }, []);
  
  return <MemoizedChild onClick={handleClick} />;
}

const MemoizedChild = React.memo(({ onClick }) => {
  return <button onClick={onClick}>Click</button>;
});
```

**When to use useCallback:**
- Function passed to React.memo'd component
- Function used in useEffect dependencies
- Function passed to child that uses it in useEffect

**When NOT to use:**

```tsx
// ❌ Don't use for simple calculations
const doubled = useMemo(() => count * 2, [count]); // Overkill!

// ❌ Don't use for non-memo'd components
const handleClick = useCallback(() => {}, []);
return <button onClick={handleClick}>Click</button>; // Unnecessary!

// ❌ Don't use for primitives
const name = useMemo(() => 'John', []); // Useless!
```

**Decision tree:**

1. Is component slow? → React.memo
2. Is calculation expensive? → useMemo
3. Need stable function for memo'd child? → useCallback
4. None of above? → Don't optimize

**Real example:**

```tsx
function ProductSearch() {
  const [query, setQuery] = useState('');
  const [products, setProducts] = useState([]);
  
  // useMemo: Expensive filtering
  const filtered = useMemo(() => {
    return products.filter(p =>
      p.name.toLowerCase().includes(query.toLowerCase())
    );
  }, [products, query]);
  
  // useCallback: Stable function for memo'd child
  const handleProductClick = useCallback((product) => {
    console.log('Clicked:', product.name);
  }, []);
  
  return (
    <div>
      <input value={query} onChange={e => setQuery(e.target.value)} />
      
      {/* React.memo: Expensive list */}
      <MemoizedProductList
        products={filtered}
        onProductClick={handleProductClick}
      />
    </div>
  );
}

const MemoizedProductList = React.memo(ProductList);
```

This ensures you optimize only when needed, avoiding premature optimization."

---

### Senior Level

**Q: A large React application is experiencing performance issues. Walk me through how you would identify and fix unnecessary re-renders across the entire application.**

✅ **Strong Answer**:
"I'd approach this systematically:

**1. Identify Problem Areas:**

```tsx
// Add global render tracking
if (process.env.NODE_ENV === 'development') {
  const originalConsoleLog = console.log;
  let renderCount = 0;
  
  console.log = (...args) => {
    if (args[0]?.includes?.('render')) {
      renderCount++;
      if (renderCount > 100) {
        console.warn('High render count detected!');
      }
    }
    originalConsoleLog(...args);
  };
}

// Use React DevTools Profiler
// Record interaction, identify components with:
// - High render count
// - Long render duration
// - Frequent renders
```

**2. Add Render Logging:**

```tsx
// Create debug hook
function useRenderCount(componentName: string) {
  const renderCount = useRef(0);
  
  useEffect(() => {
    renderCount.current++;
    console.log(`${componentName} rendered ${renderCount.current} times`);
  });
}

// Use in components
function ProductList() {
  useRenderCount('ProductList');
  // ...
}
```

**3. Identify Root Causes:**

**Cause 1: Context causing cascade re-renders**

```tsx
// Problem
const AppContext = createContext(null);

function App() {
  const [user, setUser] = useState(null);
  const [theme, setTheme] = useState('light');
  const [notifications, setNotifications] = useState([]);
  
  // New object every render!
  const value = { user, setUser, theme, setTheme, notifications, setNotifications };
  
  return (
    <AppContext.Provider value={value}>
      <Dashboard /> {/* Re-renders for ANY context change */}
    </AppContext.Provider>
  );
}

// Solution: Split contexts by update frequency
const UserContext = createContext(null);
const ThemeContext = createContext(null);
const NotificationsContext = createContext(null);

function App() {
  const [user, setUser] = useState(null);
  const [theme, setTheme] = useState('light');
  const [notifications, setNotifications] = useState([]);
  
  const userValue = useMemo(() => ({ user, setUser }), [user]);
  const themeValue = useMemo(() => ({ theme, setTheme }), [theme]);
  const notificationsValue = useMemo(
    () => ({ notifications, setNotifications }),
    [notifications]
  );
  
  return (
    <UserContext.Provider value={userValue}>
      <ThemeContext.Provider value={themeValue}>
        <NotificationsContext.Provider value={notificationsValue}>
          <Dashboard />
        </NotificationsContext.Provider>
      </ThemeContext.Provider>
    </UserContext.Provider>
  );
}
```

**Cause 2: Parent state causing child re-renders**

```tsx
// Problem
function Dashboard() {
  const [activeTab, setActiveTab] = useState('overview');
  
  return (
    <div>
      <Tabs activeTab={activeTab} onChange={setActiveTab} />
      
      {/* All re-render when tab changes */}
      <Sidebar />
      <UserProfile />
      <Analytics />
      <RecentActivity />
    </div>
  );
}

// Solution: Move state down
function Dashboard() {
  return (
    <div>
      <TabsContainer /> {/* State inside here */}
      
      {/* Don't re-render when tabs change */}
      <Sidebar />
      <UserProfile />
      <Analytics />
      <RecentActivity />
    </div>
  );
}

function TabsContainer() {
  const [activeTab, setActiveTab] = useState('overview');
  
  return <Tabs activeTab={activeTab} onChange={setActiveTab} />;
}
```

**Cause 3: New object/function props**

```tsx
// Problem
function ProductList() {
  const [products, setProducts] = useState([]);
  
  return (
    <div>
      {products.map(product => (
        <ProductCard
          key={product.id}
          product={product}
          // New function every render!
          onClick={() => handleClick(product)}
          // New object every render!
          config={{ showPrice: true, showRating: true }}
        />
      ))}
    </div>
  );
}

// Solution: Memoize props
function ProductList() {
  const [products, setProducts] = useState([]);
  
  const config = useMemo(() => ({
    showPrice: true,
    showRating: true
  }), []);
  
  const handleProductClick = useCallback((product) => {
    handleClick(product);
  }, []);
  
  return (
    <div>
      {products.map(product => (
        <MemoizedProductCard
          key={product.id}
          product={product}
          onClick={handleProductClick}
          config={config}
        />
      ))}
    </div>
  );
}

const MemoizedProductCard = React.memo(ProductCard);
```

**4. Implement Optimizations:**

```tsx
// Create optimization utilities
// utils/optimization.ts

export function useStableCallback<T extends (...args: any[]) => any>(
  callback: T
): T {
  const callbackRef = useRef(callback);
  
  useLayoutEffect(() => {
    callbackRef.current = callback;
  });
  
  return useCallback(((...args) => callbackRef.current(...args)) as T, []);
}

export function useDeepMemo<T>(factory: () => T, deps: any[]): T {
  const ref = useRef<{ deps: any[]; value: T }>();
  
  if (!ref.current || !deepEqual(ref.current.deps, deps)) {
    ref.current = { deps, value: factory() };
  }
  
  return ref.current.value;
}

// Usage
function Component({ data }) {
  const processed = useDeepMemo(
    () => expensiveTransform(data),
    [data]
  );
  
  const handleClick = useStableCallback(() => {
    console.log('clicked');
  });
  
  return <Child data={processed} onClick={handleClick} />;
}
```

**5. Measure Improvement:**

```tsx
// Before optimization
const before = {
  renders: 150,
  avgRenderTime: 45,
  totalTime: 6750
};

// After optimization
const after = {
  renders: 15,
  avgRenderTime: 8,
  totalTime: 120
};

const improvement = {
  renders: ((before.renders - after.renders) / before.renders) * 100,
  time: ((before.totalTime - after.totalTime) / before.totalTime) * 100
};

console.log(`Renders reduced by ${improvement.renders}%`);
console.log(`Time reduced by ${improvement.time}%`);
// Renders reduced by 90%
// Time reduced by 98%
```

**6. Create Performance Monitoring:**

```tsx
// Monitor in production
function PerformanceMonitor() {
  useEffect(() => {
    const observer = new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        if (entry.duration > 50) {
          analytics.track('slow_render', {
            component: entry.name,
            duration: entry.duration
          });
        }
      }
    });
    
    observer.observe({ entryTypes: ['measure'] });
    
    return () => observer.disconnect();
  }, []);
  
  return null;
}
```

**7. Document Patterns:**

```tsx
// Create team guidelines
/**
 * Performance Optimization Guidelines
 * 
 * 1. Measure before optimizing
 * 2. Use React.memo for expensive components
 * 3. Use useMemo for expensive calculations (> 5ms)
 * 4. Use useCallback for functions passed to memo'd components
 * 5. Split contexts by update frequency
 * 6. Move state down to reduce re-render scope
 * 7. Use component composition (children prop)
 * 8. Profile after optimization to verify improvement
 */
```

**Real results:**
- Renders: 150 → 15 (90% reduction)
- Render time: 45ms → 8ms (82% faster)
- Total time: 6.75s → 0.12s (98% faster)
- User experience: Smooth 60fps

This systematic approach ensures you fix the right problems with measurable results."

---

## Summary

✅ **React.memo** - Prevent component re-renders  
✅ **useMemo** - Cache expensive calculations  
✅ **useCallback** - Stable function references  
✅ **Component composition** - Children prop pattern  
✅ **Context optimization** - Split contexts, memoize values  
✅ **When NOT to optimize** - Premature optimization is evil  
✅ **Production patterns** - Measure first, optimize strategically  

---

## Next Chapter

Continue to [Chapter 40: React.memo & PureComponent](./40-memo-purecomponent.md)

---

**Chapter 39 Complete** ✅  
You now understand re-render optimization at a production engineer level.
