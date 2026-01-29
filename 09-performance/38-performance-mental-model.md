# Chapter 38: React Performance - Mental Model

> "Understanding how React renders is the foundation of performance optimization. Master the mental model before optimizing."

---

## Table of Contents
- [How React Renders](#how-react-renders)
- [Render vs Commit](#render-vs-commit)
- [Reconciliation](#reconciliation)
- [When Components Re-render](#when-components-re-render)
- [Performance Bottlenecks](#performance-bottlenecks)
- [Measuring Performance](#measuring-performance)
- [Common Misconceptions](#common-misconceptions)
- [Production Patterns](#production-patterns)
- [Interview Questions](#interview-questions)

---

## How React Renders

### The Rendering Process

```tsx
// 1. Trigger: State change
function Counter() {
  const [count, setCount] = useState(0);
  
  // 2. Render: React calls component function
  console.log('Rendering Counter');
  
  return (
    <div>
      <p>Count: {count}</p>
      <button onClick={() => setCount(count + 1)}>Increment</button>
    </div>
  );
  
  // 3. Commit: React updates DOM
}
```

**Three phases:**
1. **Trigger** - Something causes a re-render (state, props, parent)
2. **Render** - React calls component functions
3. **Commit** - React updates the DOM

---

### Render Phase

```tsx
function App() {
  const [count, setCount] = useState(0);
  
  // Render phase: React calls this function
  console.log('Render phase: Creating virtual DOM');
  
  return (
    <div>
      <h1>Count: {count}</h1>
      <Child />
    </div>
  );
}

function Child() {
  // Child also renders when parent renders
  console.log('Child rendering');
  return <p>Child component</p>;
}
```

**What happens:**
- React calls component functions
- Creates new virtual DOM tree
- Compares with previous tree (reconciliation)
- **No DOM updates yet**

---

### Commit Phase

```tsx
// After render phase, React commits changes
function App() {
  const [count, setCount] = useState(0);
  
  useEffect(() => {
    // Runs AFTER commit phase
    console.log('DOM updated, count is:', count);
  });
  
  return <div>Count: {count}</div>;
}
```

**What happens:**
- React applies changes to real DOM
- Runs layout effects (`useLayoutEffect`)
- Browser paints screen
- Runs effects (`useEffect`)

---

## Render vs Commit

### Render ≠ DOM Update

```tsx
function Parent() {
  const [count, setCount] = useState(0);
  
  return (
    <div>
      <button onClick={() => setCount(count + 1)}>Increment</button>
      <Child value={count} />
    </div>
  );
}

function Child({ value }: { value: number }) {
  console.log('Child rendered'); // Runs every time
  
  // But DOM only updates if value changed
  return <p>Value: {value}</p>;
}
```

**Key insight:**
- **Render** = Calling component function
- **Commit** = Updating DOM
- Render happens more often than commit

---

### Example: Render Without Commit

```tsx
function App() {
  const [count, setCount] = useState(0);
  const [name, setName] = useState('John');
  
  return (
    <div>
      <button onClick={() => setCount(count + 1)}>Increment</button>
      <button onClick={() => setName('Jane')}>Change Name</button>
      
      {/* This always shows same value */}
      <p>Static text</p>
      
      {/* These change */}
      <p>Count: {count}</p>
      <p>Name: {name}</p>
    </div>
  );
}

// When count changes:
// - App renders (function called)
// - Virtual DOM created
// - React sees <p>Static text</p> unchanged
// - Only <p>Count: {count}</p> updated in DOM
```

---

## Reconciliation

### Virtual DOM Diffing

```tsx
// Before: count = 0
<div>
  <p>Count: 0</p>
  <button>Increment</button>
</div>

// After: count = 1
<div>
  <p>Count: 1</p>
  <button>Increment</button>
</div>

// React compares:
// - <div> same ✓
// - <p> same element, different text → UPDATE
// - <button> same ✓
```

**Reconciliation algorithm:**
1. Compare element types
2. If same type, update props
3. If different type, unmount and remount
4. Recurse on children

---

### Keys in Lists

```tsx
// ❌ Without keys: React can't track items
function List({ items }: { items: string[] }) {
  return (
    <ul>
      {items.map(item => (
        <li>{item}</li> // No key!
      ))}
    </ul>
  );
}

// When items reorder, React re-renders all items

// ✅ With keys: React tracks items
function List({ items }: { items: Item[] }) {
  return (
    <ul>
      {items.map(item => (
        <li key={item.id}>{item.name}</li>
      ))}
    </ul>
  );
}

// When items reorder, React only moves DOM nodes
```

---

### Why Keys Matter

```tsx
// Without keys
const items = ['A', 'B', 'C'];

// User deletes 'A'
const newItems = ['B', 'C'];

// React sees:
// Position 0: 'A' → 'B' (UPDATE)
// Position 1: 'B' → 'C' (UPDATE)
// Position 2: 'C' → removed (DELETE)
// Result: 2 updates + 1 delete

// With keys
const items = [
  { id: 1, name: 'A' },
  { id: 2, name: 'B' },
  { id: 3, name: 'C' }
];

// User deletes 'A'
const newItems = [
  { id: 2, name: 'B' },
  { id: 3, name: 'C' }
];

// React sees:
// id: 1 removed (DELETE)
// id: 2 same (NO CHANGE)
// id: 3 same (NO CHANGE)
// Result: 1 delete
```

---

## When Components Re-render

### 1. State Changes

```tsx
function Counter() {
  const [count, setCount] = useState(0);
  
  // Re-renders when count changes
  return <button onClick={() => setCount(count + 1)}>{count}</button>;
}
```

---

### 2. Props Change

```tsx
function Parent() {
  const [count, setCount] = useState(0);
  
  return <Child value={count} />;
}

function Child({ value }: { value: number }) {
  // Re-renders when value prop changes
  return <p>{value}</p>;
}
```

---

### 3. Parent Re-renders

```tsx
function Parent() {
  const [count, setCount] = useState(0);
  
  return (
    <div>
      <button onClick={() => setCount(count + 1)}>Increment</button>
      <Child /> {/* Re-renders even though no props! */}
    </div>
  );
}

function Child() {
  console.log('Child rendered'); // Logs every time parent renders
  return <p>I am a child</p>;
}
```

**Key insight:** Children re-render when parent re-renders, even if props don't change.

---

### 4. Context Changes

```tsx
const ThemeContext = createContext('light');

function Parent() {
  const [theme, setTheme] = useState('light');
  
  return (
    <ThemeContext.Provider value={theme}>
      <Child />
    </ThemeContext.Provider>
  );
}

function Child() {
  const theme = useContext(ThemeContext);
  
  // Re-renders when theme context changes
  return <p>Theme: {theme}</p>;
}
```

---

## Performance Bottlenecks

### 1. Unnecessary Re-renders

```tsx
// ❌ Problem: Child re-renders unnecessarily
function Parent() {
  const [count, setCount] = useState(0);
  
  return (
    <div>
      <button onClick={() => setCount(count + 1)}>Increment</button>
      <ExpensiveChild /> {/* Re-renders every time! */}
    </div>
  );
}

function ExpensiveChild() {
  // Expensive calculation
  const result = Array.from({ length: 10000 }, (_, i) => i * 2);
  
  return <p>Result: {result[0]}</p>;
}
```

---

### 2. Expensive Calculations

```tsx
// ❌ Problem: Recalculates on every render
function ProductList({ products }: { products: Product[] }) {
  // Runs on EVERY render, even if products unchanged
  const sortedProducts = products.sort((a, b) => b.price - a.price);
  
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

### 3. Creating Functions/Objects in Render

```tsx
// ❌ Problem: New function on every render
function Parent() {
  const [count, setCount] = useState(0);
  
  return (
    <div>
      <button onClick={() => setCount(count + 1)}>Increment</button>
      
      {/* New function every render */}
      <Child onClick={() => console.log('clicked')} />
    </div>
  );
}

function Child({ onClick }: { onClick: () => void }) {
  // Re-renders because onClick is new reference
  return <button onClick={onClick}>Click</button>;
}
```

---

### 4. Large Component Trees

```tsx
// ❌ Problem: Deep tree re-renders
function App() {
  const [count, setCount] = useState(0);
  
  return (
    <div>
      <button onClick={() => setCount(count + 1)}>Increment</button>
      <Level1>
        <Level2>
          <Level3>
            <Level4>
              <Level5>
                {/* All re-render when App re-renders */}
              </Level5>
            </Level4>
          </Level3>
        </Level2>
      </Level1>
    </div>
  );
}
```

---

## Measuring Performance

### React DevTools Profiler

```tsx
// 1. Wrap component with Profiler
import { Profiler } from 'react';

function App() {
  return (
    <Profiler id="App" onRender={onRenderCallback}>
      <YourApp />
    </Profiler>
  );
}

function onRenderCallback(
  id: string,
  phase: 'mount' | 'update',
  actualDuration: number,
  baseDuration: number,
  startTime: number,
  commitTime: number
) {
  console.log(`${id} took ${actualDuration}ms to render`);
}
```

---

### Performance.measure

```tsx
function ExpensiveComponent() {
  performance.mark('render-start');
  
  // Expensive work
  const result = expensiveCalculation();
  
  performance.mark('render-end');
  performance.measure('render', 'render-start', 'render-end');
  
  const measure = performance.getEntriesByName('render')[0];
  console.log(`Render took ${measure.duration}ms`);
  
  return <div>{result}</div>;
}
```

---

### Chrome DevTools Performance Tab

```tsx
// 1. Open Chrome DevTools
// 2. Go to Performance tab
// 3. Click Record
// 4. Interact with app
// 5. Stop recording
// 6. Analyze flame graph

// Look for:
// - Long tasks (> 50ms)
// - Frequent re-renders
// - Expensive calculations
```

---

## Common Misconceptions

### Misconception 1: "Render = Slow"

```tsx
// ❌ Wrong thinking
"This component renders 100 times per second, it must be slow!"

// ✅ Correct thinking
"Renders are cheap. Only optimize if profiling shows actual slowness."

// Example: Fast renders
function FastComponent() {
  // Renders 1000 times/sec, still fast
  return <p>Hello</p>;
}
```

**Truth:** Renders are usually fast. Only optimize when profiling shows problems.

---

### Misconception 2: "Always Use React.memo"

```tsx
// ❌ Wrong: Memoize everything
const Button = React.memo(({ onClick, children }) => (
  <button onClick={onClick}>{children}</button>
));

// ✅ Right: Only memoize expensive components
function ExpensiveList({ items }) {
  // Expensive calculation
  const processed = items.map(item => expensiveTransform(item));
  
  return <ul>{processed.map(item => <li key={item.id}>{item.name}</li>)}</ul>;
}

const MemoizedExpensiveList = React.memo(ExpensiveList);
```

**Truth:** Memoization has overhead. Only use when profiling shows benefit.

---

### Misconception 3: "Virtual DOM is Always Faster"

```tsx
// ❌ Wrong thinking
"Virtual DOM is magic, always faster than direct DOM manipulation"

// ✅ Correct thinking
"Virtual DOM is a tradeoff: easier to use, usually fast enough"

// Example: Direct DOM can be faster for simple updates
// Virtual DOM: Create tree, diff, update
// Direct DOM: document.getElementById('count').textContent = '1'
```

**Truth:** Virtual DOM trades some performance for developer experience.

---

## Production Patterns

### Performance Checklist

```tsx
// 1. Measure first
// Use React DevTools Profiler
// Use Chrome Performance tab
// Identify actual bottlenecks

// 2. Optimize renders
// - Use React.memo for expensive components
// - Use useMemo for expensive calculations
// - Use useCallback for stable function references

// 3. Optimize lists
// - Always use keys
// - Use stable keys (not index)
// - Virtualize long lists

// 4. Code splitting
// - Lazy load routes
// - Lazy load heavy components
// - Prefetch on hover/viewport

// 5. Optimize context
// - Split contexts by update frequency
// - Memoize context values
// - Use context selectors

// 6. Optimize images
// - Use appropriate formats (WebP)
// - Lazy load images
// - Use responsive images

// 7. Bundle optimization
// - Tree shaking
// - Code splitting
// - Minification
```

---

### Performance Budget

```tsx
// Set performance budgets
const PERFORMANCE_BUDGET = {
  // Time to Interactive
  tti: 3000, // 3 seconds
  
  // First Contentful Paint
  fcp: 1000, // 1 second
  
  // Largest Contentful Paint
  lcp: 2500, // 2.5 seconds
  
  // Component render time
  componentRender: 16, // 16ms (60fps)
  
  // Bundle size
  bundleSize: 200 * 1024, // 200KB
};

// Monitor in production
if (performance.now() > PERFORMANCE_BUDGET.tti) {
  logger.warn('TTI budget exceeded');
}
```

---

## Interview Questions

### Mid Level

**Q: Explain the difference between the render phase and commit phase in React. Why is this distinction important for performance?**

✅ **Strong Answer**:
"React's rendering process has two distinct phases:

**Render Phase:**
- React calls component functions
- Creates virtual DOM tree
- Compares with previous tree (reconciliation)
- Determines what needs to change
- **Can be interrupted** (in Concurrent React)
- **No side effects** (no DOM updates)

```tsx
function Counter() {
  const [count, setCount] = useState(0);
  
  // Render phase: This runs
  console.log('Rendering'); // ✓ Safe
  
  // ❌ Don't do this in render phase
  // document.title = count; // Side effect!
  
  return <p>Count: {count}</p>;
}
```

**Commit Phase:**
- React applies changes to real DOM
- Runs layout effects (`useLayoutEffect`)
- Browser paints
- Runs effects (`useEffect`)
- **Cannot be interrupted**
- **Side effects allowed**

```tsx
function Counter() {
  const [count, setCount] = useState(0);
  
  useEffect(() => {
    // Commit phase: Side effects safe here
    document.title = `Count: ${count}`;
  }, [count]);
  
  return <p>Count: {count}</p>;
}
```

**Why it matters for performance:**

1. **Render is cheap, commit is expensive:**
```tsx
// Render phase: Fast (just JavaScript)
function App() {
  return <div>Hello</div>;
}

// Commit phase: Slower (DOM manipulation)
// React updates actual DOM
```

2. **Multiple renders, one commit:**
```tsx
function App() {
  const [count, setCount] = useState(0);
  
  const handleClick = () => {
    setCount(1); // Render scheduled
    setCount(2); // Batched with above
    setCount(3); // Batched with above
  };
  
  // Only 1 render + 1 commit, not 3
}
```

3. **Optimization targets:**
- Reduce renders: `React.memo`, `useMemo`
- Reduce commits: Batch updates, avoid unnecessary DOM changes

**Real example:**
```tsx
// Problem: Expensive render phase
function ExpensiveList({ items }) {
  // Expensive calculation in render phase
  const sorted = items.sort((a, b) => a.price - b.price);
  
  return <ul>{sorted.map(item => <li key={item.id}>{item.name}</li>)}</ul>;
}

// Solution: Memoize expensive render work
function ExpensiveList({ items }) {
  const sorted = useMemo(
    () => items.sort((a, b) => a.price - b.price),
    [items]
  );
  
  return <ul>{sorted.map(item => <li key={item.id}>{item.name}</li>)}</ul>;
}
```

Understanding this distinction helps you:
- Know where to optimize
- Understand why renders are usually fast
- Know when to use `useMemo` vs `useEffect`"

---

### Senior Level

**Q: A component tree is re-rendering too frequently, causing performance issues. Walk me through your debugging process, from identifying the problem to implementing the solution.**

✅ **Strong Answer**:
"I'd follow a systematic debugging process:

**1. Measure and Identify:**

```tsx
// First, confirm there IS a problem
import { Profiler } from 'react';

function App() {
  return (
    <Profiler id="App" onRender={onRenderCallback}>
      <ProblemComponent />
    </Profiler>
  );
}

function onRenderCallback(
  id: string,
  phase: 'mount' | 'update',
  actualDuration: number
) {
  if (actualDuration > 16) { // > 16ms = < 60fps
    console.warn(`${id} slow render: ${actualDuration}ms`);
  }
}
```

**2. Use React DevTools Profiler:**
- Record interaction
- Look for components that render frequently
- Check 'Ranked' view for slowest components
- Check 'Flamegraph' for render cascades

**3. Add Render Logging:**

```tsx
function useWhyDidYouUpdate(name: string, props: any) {
  const previousProps = useRef<any>();
  
  useEffect(() => {
    if (previousProps.current) {
      const allKeys = Object.keys({ ...previousProps.current, ...props });
      const changedProps: any = {};
      
      allKeys.forEach(key => {
        if (previousProps.current[key] !== props[key]) {
          changedProps[key] = {
            from: previousProps.current[key],
            to: props[key]
          };
        }
      });
      
      if (Object.keys(changedProps).length > 0) {
        console.log('[why-did-you-update]', name, changedProps);
      }
    }
    
    previousProps.current = props;
  });
}

// Usage
function ProblemComponent(props) {
  useWhyDidYouUpdate('ProblemComponent', props);
  return <div>...</div>;
}
```

**4. Common Causes and Solutions:**

**Cause 1: Parent re-renders unnecessarily**
```tsx
// Problem
function Parent() {
  const [count, setCount] = useState(0);
  
  return (
    <div>
      <button onClick={() => setCount(count + 1)}>Increment</button>
      <ExpensiveChild /> {/* Re-renders every time! */}
    </div>
  );
}

// Solution: Memoize child
const MemoizedChild = React.memo(ExpensiveChild);

function Parent() {
  const [count, setCount] = useState(0);
  
  return (
    <div>
      <button onClick={() => setCount(count + 1)}>Increment</button>
      <MemoizedChild />
    </div>
  );
}
```

**Cause 2: New object/function references**
```tsx
// Problem
function Parent() {
  const [count, setCount] = useState(0);
  
  return (
    <Child
      config={{ theme: 'dark' }} // New object every render!
      onClick={() => console.log('clicked')} // New function every render!
    />
  );
}

// Solution: Memoize references
function Parent() {
  const [count, setCount] = useState(0);
  
  const config = useMemo(() => ({ theme: 'dark' }), []);
  const handleClick = useCallback(() => console.log('clicked'), []);
  
  return <Child config={config} onClick={handleClick} />;
}
```

**Cause 3: Context causing re-renders**
```tsx
// Problem
const AppContext = createContext(null);

function App() {
  const [user, setUser] = useState(null);
  const [theme, setTheme] = useState('light');
  
  // New object every render!
  const value = { user, setUser, theme, setTheme };
  
  return (
    <AppContext.Provider value={value}>
      <Child /> {/* Re-renders when user OR theme changes */}
    </AppContext.Provider>
  );
}

// Solution: Split contexts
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
        <Child /> {/* Only re-renders when needed context changes */}
      </ThemeContext.Provider>
    </UserContext.Provider>
  );
}
```

**Cause 4: Expensive calculations**
```tsx
// Problem
function ProductList({ products }) {
  // Recalculates every render!
  const sorted = products.sort((a, b) => b.price - a.price);
  const filtered = sorted.filter(p => p.inStock);
  
  return <ul>{filtered.map(p => <li key={p.id}>{p.name}</li>)}</ul>;
}

// Solution: Memoize calculations
function ProductList({ products }) {
  const filtered = useMemo(() => {
    const sorted = [...products].sort((a, b) => b.price - a.price);
    return sorted.filter(p => p.inStock);
  }, [products]);
  
  return <ul>{filtered.map(p => <li key={p.id}>{p.name}</li>)}</ul>;
}
```

**5. Verify Fix:**

```tsx
// Before optimization
// Profiler shows: 50ms render time, 10 renders/sec

// After optimization
// Profiler shows: 5ms render time, 1 render/sec

// Measure improvement
const before = { renderTime: 50, rendersPerSec: 10 };
const after = { renderTime: 5, rendersPerSec: 1 };

const improvement = {
  renderTime: ((before.renderTime - after.renderTime) / before.renderTime) * 100,
  frequency: ((before.rendersPerSec - after.rendersPerSec) / before.rendersPerSec) * 100
};

console.log(`Render time improved by ${improvement.renderTime}%`);
console.log(`Render frequency reduced by ${improvement.frequency}%`);
```

**6. Document and Monitor:**

```tsx
// Add performance monitoring
useEffect(() => {
  const start = performance.now();
  
  return () => {
    const duration = performance.now() - start;
    
    if (duration > 100) {
      analytics.track('slow_component', {
        component: 'ProductList',
        duration
      });
    }
  };
});
```

**Real results:**
- Identified: 50ms renders, 10x/sec
- Optimized: 5ms renders, 1x/sec
- Impact: 90% faster, 90% fewer renders
- User experience: Smooth 60fps

This systematic approach ensures you fix the right problems with measurable results."

---

## Summary

✅ **Render phases** - Render (virtual DOM) vs Commit (real DOM)  
✅ **Reconciliation** - How React diffs virtual DOM  
✅ **Re-render triggers** - State, props, parent, context  
✅ **Performance bottlenecks** - Unnecessary renders, expensive calculations  
✅ **Measuring** - React DevTools Profiler, Performance API  
✅ **Misconceptions** - Render ≠ slow, don't over-optimize  
✅ **Production patterns** - Measure first, optimize strategically  

---

## Next Chapter

Continue to [Chapter 39: Re-render Optimization](./39-rerender-optimization.md)

---

**Chapter 38 Complete** ✅  
You now understand React's performance mental model at a production engineer level.
