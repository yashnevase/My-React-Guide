# Chapter 41: Profiling & Debugging Performance

> "You can't optimize what you can't measure. Master profiling tools to identify real bottlenecks."

---

## Table of Contents
- [React DevTools Profiler](#react-devtools-profiler)
- [Chrome Performance Tab](#chrome-performance-tab)
- [Performance API](#performance-api)
- [Custom Profiling](#custom-profiling)
- [Identifying Bottlenecks](#identifying-bottlenecks)
- [Debugging Techniques](#debugging-techniques)
- [Production Monitoring](#production-monitoring)
- [Interview Questions](#interview-questions)

---

## React DevTools Profiler

### Installing React DevTools

```bash
# Chrome/Edge
# Install from Chrome Web Store: "React Developer Tools"

# Firefox
# Install from Firefox Add-ons: "React Developer Tools"

# Standalone
npm install -g react-devtools
react-devtools
```

---

### Recording a Profile

```tsx
// 1. Open React DevTools
// 2. Click "Profiler" tab
// 3. Click record button (●)
// 4. Interact with your app
// 5. Click stop button (■)
// 6. Analyze results
```

---

### Flamegraph View

```tsx
// Flamegraph shows component hierarchy and render times

// Example reading:
// App (45ms)
//   ├─ Header (2ms)
//   ├─ Sidebar (3ms)
//   └─ Content (40ms)        ← Bottleneck!
//       ├─ ProductList (35ms) ← Real bottleneck!
//       └─ Footer (5ms)

// Wider bars = more time spent
// Click bar to see details
```

---

### Ranked View

```tsx
// Ranked view shows components sorted by render time

// Example:
// 1. ProductList: 35ms (10 renders)
// 2. DataTable: 20ms (5 renders)
// 3. Chart: 15ms (3 renders)
// 4. Header: 2ms (10 renders)

// Focus on top items for biggest impact
```

---

### Component Details

```tsx
// Click component to see:
// - Render duration
// - Why it rendered
// - Props that changed
// - Number of renders

// Example:
// ProductList
// Duration: 35ms
// Why: Props changed
// Changed props: products (100 items → 150 items)
// Renders: 10
```

---

### Profiler API

```tsx
import { Profiler } from 'react';

function App() {
  return (
    <Profiler id="App" onRender={onRenderCallback}>
      <YourApp />
    </Profiler>
  );
}

function onRenderCallback(
  id: string,                   // "App"
  phase: 'mount' | 'update',    // "mount" or "update"
  actualDuration: number,        // Time spent rendering (ms)
  baseDuration: number,          // Estimated time without memoization
  startTime: number,             // When render started
  commitTime: number,            // When React committed changes
  interactions: Set<Interaction> // Interactions that caused render
) {
  console.log(`${id} ${phase} took ${actualDuration}ms`);
  
  if (actualDuration > 16) {
    console.warn(`Slow render: ${id} took ${actualDuration}ms`);
  }
}
```

---

### Multiple Profilers

```tsx
function App() {
  return (
    <div>
      <Profiler id="Header" onRender={onRenderCallback}>
        <Header />
      </Profiler>
      
      <Profiler id="Content" onRender={onRenderCallback}>
        <Content />
      </Profiler>
      
      <Profiler id="Sidebar" onRender={onRenderCallback}>
        <Sidebar />
      </Profiler>
    </div>
  );
}

// Track each section separately
```

---

## Chrome Performance Tab

### Recording Performance

```tsx
// 1. Open Chrome DevTools (F12)
// 2. Go to "Performance" tab
// 3. Click record button (●)
// 4. Interact with app (2-5 seconds)
// 5. Click stop button (■)
// 6. Analyze timeline
```

---

### Reading the Timeline

```tsx
// Timeline shows:
// - JavaScript execution (yellow)
// - Rendering (purple)
// - Painting (green)
// - Idle time (white)

// Look for:
// - Long tasks (> 50ms) - blocks main thread
// - Frequent re-renders - unnecessary work
// - Layout thrashing - forced reflows
```

---

### Identifying Long Tasks

```tsx
// Long task = > 50ms on main thread
// Blocks user interaction

// Example:
// Task: 150ms
//   ├─ React render: 100ms  ← Optimize this!
//   ├─ DOM update: 30ms
//   └─ Paint: 20ms

// Goal: Keep tasks < 50ms for 60fps
```

---

### Frame Rate Analysis

```tsx
// 60fps = 16.67ms per frame
// Dropped frames = janky animation

// FPS chart shows:
// - Green bars: 60fps (good)
// - Yellow bars: 30-60fps (ok)
// - Red bars: < 30fps (bad)

// Goal: All green bars
```

---

## Performance API

### Measuring Render Time

```tsx
function ExpensiveComponent() {
  performance.mark('render-start');
  
  // Component logic
  const result = expensiveCalculation();
  
  performance.mark('render-end');
  performance.measure('render', 'render-start', 'render-end');
  
  const measure = performance.getEntriesByName('render')[0];
  console.log(`Render took ${measure.duration}ms`);
  
  return <div>{result}</div>;
}
```

---

### Measuring Function Performance

```tsx
function measurePerformance<T>(
  name: string,
  fn: () => T
): T {
  const start = performance.now();
  const result = fn();
  const duration = performance.now() - start;
  
  console.log(`${name} took ${duration}ms`);
  
  if (duration > 16) {
    console.warn(`Slow operation: ${name} took ${duration}ms`);
  }
  
  return result;
}

// Usage
const sorted = measurePerformance('sort-products', () => {
  return products.sort((a, b) => b.price - a.price);
});
```

---

### Performance Observer

```tsx
// Monitor performance entries
const observer = new PerformanceObserver((list) => {
  for (const entry of list.getEntries()) {
    console.log(`${entry.name}: ${entry.duration}ms`);
    
    if (entry.duration > 50) {
      console.warn(`Long task detected: ${entry.name}`);
    }
  }
});

observer.observe({ entryTypes: ['measure', 'navigation'] });

// Cleanup
observer.disconnect();
```

---

### Navigation Timing

```tsx
// Measure page load performance
window.addEventListener('load', () => {
  const navigation = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming;
  
  const metrics = {
    // Time to first byte
    ttfb: navigation.responseStart - navigation.requestStart,
    
    // DOM content loaded
    domContentLoaded: navigation.domContentLoadedEventEnd - navigation.domContentLoadedEventStart,
    
    // Full page load
    loadComplete: navigation.loadEventEnd - navigation.loadEventStart,
    
    // Total time
    total: navigation.loadEventEnd - navigation.fetchStart
  };
  
  console.log('Performance metrics:', metrics);
});
```

---

## Custom Profiling

### useProfiler Hook

```tsx
function useProfiler(componentName: string) {
  const renderCount = useRef(0);
  const totalTime = useRef(0);
  const startTime = useRef(0);
  
  useEffect(() => {
    startTime.current = performance.now();
    
    return () => {
      const duration = performance.now() - startTime.current;
      renderCount.current++;
      totalTime.current += duration;
      
      console.log(`${componentName}:`, {
        renders: renderCount.current,
        lastRender: duration.toFixed(2) + 'ms',
        avgRender: (totalTime.current / renderCount.current).toFixed(2) + 'ms',
        totalTime: totalTime.current.toFixed(2) + 'ms'
      });
    };
  });
}

// Usage
function ProductList() {
  useProfiler('ProductList');
  
  return <div>Products</div>;
}
```

---

### Render Logger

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
function ProductCard(props) {
  useWhyDidYouUpdate('ProductCard', props);
  
  return <div>{props.name}</div>;
}
```

---

### Performance Budget

```tsx
class PerformanceBudget {
  private budgets = {
    componentRender: 16,  // 16ms for 60fps
    apiCall: 1000,        // 1 second
    pageLoad: 3000        // 3 seconds
  };
  
  checkRenderBudget(componentName: string, duration: number) {
    if (duration > this.budgets.componentRender) {
      console.warn(
        `Budget exceeded: ${componentName} took ${duration}ms (budget: ${this.budgets.componentRender}ms)`
      );
      
      // Send to analytics
      this.reportViolation('render', componentName, duration);
    }
  }
  
  private reportViolation(type: string, name: string, duration: number) {
    // Send to monitoring service
    analytics.track('performance_budget_exceeded', {
      type,
      name,
      duration,
      budget: this.budgets[type as keyof typeof this.budgets]
    });
  }
}

const budget = new PerformanceBudget();

// Usage
function ExpensiveComponent() {
  const start = performance.now();
  
  // Render logic
  
  const duration = performance.now() - start;
  budget.checkRenderBudget('ExpensiveComponent', duration);
  
  return <div>Content</div>;
}
```

---

## Identifying Bottlenecks

### Common Bottlenecks

```tsx
// 1. Expensive calculations in render
function ProductList({ products }) {
  // ❌ Runs every render!
  const sorted = products.sort((a, b) => b.price - a.price);
  const filtered = sorted.filter(p => p.inStock);
  
  return <ul>{filtered.map(p => <li key={p.id}>{p.name}</li>)}</ul>;
}

// ✅ Memoize
function ProductList({ products }) {
  const filtered = useMemo(() => {
    const sorted = [...products].sort((a, b) => b.price - a.price);
    return sorted.filter(p => p.inStock);
  }, [products]);
  
  return <ul>{filtered.map(p => <li key={p.id}>{p.name}</li>)}</ul>;
}
```

---

```tsx
// 2. Unnecessary re-renders
function Parent() {
  const [count, setCount] = useState(0);
  
  return (
    <div>
      <button onClick={() => setCount(count + 1)}>Increment</button>
      <ExpensiveChild /> {/* Re-renders unnecessarily */}
    </div>
  );
}

// ✅ Memoize child
const MemoizedChild = React.memo(ExpensiveChild);
```

---

```tsx
// 3. Large lists without virtualization
function ProductList({ products }) {
  // ❌ Renders 10,000 items
  return (
    <ul>
      {products.map(p => (
        <li key={p.id}>{p.name}</li>
      ))}
    </ul>
  );
}

// ✅ Virtualize
import { FixedSizeList } from 'react-window';

function ProductList({ products }) {
  return (
    <FixedSizeList
      height={600}
      itemCount={products.length}
      itemSize={50}
      width="100%"
    >
      {({ index, style }) => (
        <div style={style}>{products[index].name}</div>
      )}
    </FixedSizeList>
  );
}
```

---

```tsx
// 4. Inefficient context
const AppContext = createContext(null);

function App() {
  const [user, setUser] = useState(null);
  const [theme, setTheme] = useState('light');
  
  // ❌ New object every render
  const value = { user, setUser, theme, setTheme };
  
  return (
    <AppContext.Provider value={value}>
      <Child />
    </AppContext.Provider>
  );
}

// ✅ Memoize value
function App() {
  const [user, setUser] = useState(null);
  const [theme, setTheme] = useState('light');
  
  const value = useMemo(
    () => ({ user, setUser, theme, setTheme }),
    [user, theme]
  );
  
  return (
    <AppContext.Provider value={value}>
      <Child />
    </AppContext.Provider>
  );
}
```

---

## Debugging Techniques

### React DevTools Highlight Updates

```tsx
// Enable in React DevTools:
// Settings → General → Highlight updates when components render

// Components flash when they re-render:
// - Blue: Normal render
// - Yellow: Frequent render
// - Red: Very frequent render

// Use to identify:
// - Components re-rendering unnecessarily
// - Render cascades
// - Performance hotspots
```

---

### Console Logging

```tsx
function ProductList({ products }) {
  console.log('ProductList render', {
    productCount: products.length,
    timestamp: Date.now()
  });
  
  return <ul>{products.map(p => <li key={p.id}>{p.name}</li>)}</ul>;
}

// Track:
// - How often component renders
// - What triggers renders
// - Props that change
```

---

### Render Count Tracking

```tsx
function useRenderCount(componentName: string) {
  const renderCount = useRef(0);
  
  useEffect(() => {
    renderCount.current++;
    console.log(`${componentName} rendered ${renderCount.current} times`);
  });
  
  return renderCount.current;
}

// Usage
function ProductList() {
  const renderCount = useRenderCount('ProductList');
  
  return (
    <div>
      <p>Rendered {renderCount} times</p>
      {/* ... */}
    </div>
  );
}
```

---

### Performance Markers

```tsx
function ProductList({ products }) {
  performance.mark('productlist-render-start');
  
  const sorted = useMemo(() => {
    performance.mark('sort-start');
    const result = [...products].sort((a, b) => b.price - a.price);
    performance.mark('sort-end');
    performance.measure('sort', 'sort-start', 'sort-end');
    return result;
  }, [products]);
  
  performance.mark('productlist-render-end');
  performance.measure('productlist-render', 'productlist-render-start', 'productlist-render-end');
  
  return <ul>{sorted.map(p => <li key={p.id}>{p.name}</li>)}</ul>;
}

// View in Chrome DevTools Performance tab
```

---

## Production Monitoring

### Real User Monitoring (RUM)

```tsx
// Track performance in production
function reportWebVitals(metric: any) {
  // Send to analytics
  analytics.track('web_vital', {
    name: metric.name,
    value: metric.value,
    rating: metric.rating
  });
}

// In index.tsx
import { reportWebVitals } from './reportWebVitals';

reportWebVitals(console.log);
```

---

### Core Web Vitals

```tsx
import { getCLS, getFID, getFCP, getLCP, getTTFB } from 'web-vitals';

function reportWebVitals() {
  // Cumulative Layout Shift
  getCLS(metric => {
    console.log('CLS:', metric.value);
    // Good: < 0.1
  });
  
  // First Input Delay
  getFID(metric => {
    console.log('FID:', metric.value);
    // Good: < 100ms
  });
  
  // First Contentful Paint
  getFCP(metric => {
    console.log('FCP:', metric.value);
    // Good: < 1.8s
  });
  
  // Largest Contentful Paint
  getLCP(metric => {
    console.log('LCP:', metric.value);
    // Good: < 2.5s
  });
  
  // Time to First Byte
  getTTFB(metric => {
    console.log('TTFB:', metric.value);
    // Good: < 800ms
  });
}
```

---

### Error Tracking

```tsx
// Track slow renders
function trackSlowRender(componentName: string, duration: number) {
  if (duration > 16) {
    // Send to error tracking service
    Sentry.captureMessage('Slow render', {
      level: 'warning',
      tags: {
        component: componentName,
        duration: duration.toFixed(2)
      }
    });
  }
}

// Usage
function ExpensiveComponent() {
  const start = performance.now();
  
  useEffect(() => {
    const duration = performance.now() - start;
    trackSlowRender('ExpensiveComponent', duration);
  });
  
  return <div>Content</div>;
}
```

---

### Performance Dashboard

```tsx
// Aggregate performance metrics
class PerformanceDashboard {
  private metrics: Map<string, number[]> = new Map();
  
  recordMetric(name: string, value: number) {
    if (!this.metrics.has(name)) {
      this.metrics.set(name, []);
    }
    
    this.metrics.get(name)!.push(value);
  }
  
  getStats(name: string) {
    const values = this.metrics.get(name) || [];
    
    if (values.length === 0) return null;
    
    const sorted = [...values].sort((a, b) => a - b);
    
    return {
      count: values.length,
      min: sorted[0],
      max: sorted[sorted.length - 1],
      avg: values.reduce((a, b) => a + b, 0) / values.length,
      p50: sorted[Math.floor(sorted.length * 0.5)],
      p95: sorted[Math.floor(sorted.length * 0.95)],
      p99: sorted[Math.floor(sorted.length * 0.99)]
    };
  }
  
  report() {
    const report: any = {};
    
    for (const [name, _] of this.metrics) {
      report[name] = this.getStats(name);
    }
    
    return report;
  }
}

const dashboard = new PerformanceDashboard();

// Record metrics
dashboard.recordMetric('ProductList.render', 15);
dashboard.recordMetric('ProductList.render', 20);
dashboard.recordMetric('ProductList.render', 18);

// Get report
console.log(dashboard.report());
// {
//   'ProductList.render': {
//     count: 3,
//     min: 15,
//     max: 20,
//     avg: 17.67,
//     p50: 18,
//     p95: 20,
//     p99: 20
//   }
// }
```

---

## Interview Questions

### Mid Level

**Q: How would you use React DevTools Profiler to identify performance issues in a React application? What metrics would you look for?**

✅ **Strong Answer**:
"I'd use React DevTools Profiler systematically:

**1. Record a Profile:**

```tsx
// Steps:
// 1. Open React DevTools
// 2. Click "Profiler" tab
// 3. Click record (●)
// 4. Perform slow interaction (e.g., open modal, filter list)
// 5. Click stop (■)
```

**2. Analyze Flamegraph:**

```tsx
// Flamegraph shows component hierarchy with render times

// Example reading:
// App (100ms)
//   ├─ Header (5ms)
//   ├─ Sidebar (10ms)
//   └─ Content (85ms)        ← Focus here!
//       ├─ ProductList (75ms) ← Real bottleneck!
//       └─ Footer (10ms)

// Look for:
// - Wide bars (long render time)
// - Deep nesting (render cascades)
// - Unexpected renders
```

**3. Check Ranked View:**

```tsx
// Shows components sorted by render time

// Example:
// 1. ProductList: 75ms (5 renders)  ← Optimize this!
// 2. DataTable: 30ms (3 renders)    ← And this
// 3. Chart: 20ms (2 renders)
// 4. Header: 5ms (5 renders)        ← Fast, ignore

// Focus on top items for biggest impact
```

**4. Investigate Component Details:**

```tsx
// Click component to see:
// - Why it rendered
// - Which props changed
// - Render duration

// Example:
// ProductList
// Duration: 75ms
// Why: Props changed
// Changed props: products (array)
// Renders: 5

// Questions to ask:
// - Should this component re-render?
// - Are props changing unnecessarily?
// - Is render time acceptable?
```

**5. Key Metrics to Look For:**

```tsx
// Render Duration:
// - < 16ms: Good (60fps)
// - 16-50ms: OK (30-60fps)
// - > 50ms: Bad (< 30fps, blocks UI)

// Render Frequency:
// - 1-2 renders: Normal
// - 3-5 renders: Investigate
// - > 5 renders: Likely unnecessary

// Component Count:
// - Few components: Deep optimization needed
// - Many components: Broad optimization needed
```

**6. Common Issues Found:**

```tsx
// Issue 1: Unnecessary re-renders
// Symptom: Component renders but props unchanged
// Solution: React.memo

// Issue 2: Expensive calculations
// Symptom: Long render duration
// Solution: useMemo

// Issue 3: Render cascades
// Symptom: Many children re-render
// Solution: Split state, memoize children

// Issue 4: Frequent re-renders
// Symptom: Same component renders 10+ times
// Solution: Batch updates, debounce
```

**7. Real Example:**

```tsx
// Profile shows:
// ProductList: 80ms, 10 renders

// Investigation:
// 1. Check why it renders
//    → Parent re-renders on unrelated state change
// 2. Check render duration
//    → Expensive sorting on every render
// 3. Check props
//    → New array reference every time

// Solutions:
// 1. Memoize ProductList
const MemoizedProductList = React.memo(ProductList);

// 2. Memoize expensive calculation
const sorted = useMemo(
  () => products.sort((a, b) => b.price - a.price),
  [products]
);

// 3. Stable array reference
const products = useMemo(() => fetchedProducts, [fetchedProducts]);

// After optimization:
// ProductList: 5ms, 1 render
// Improvement: 94% faster, 90% fewer renders
```

**8. Profiler API for Production:**

```tsx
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
  actualDuration: number
) {
  if (actualDuration > 16) {
    // Log slow renders
    console.warn(`Slow render: ${id} took ${actualDuration}ms`);
    
    // Send to analytics
    analytics.track('slow_render', {
      component: id,
      phase,
      duration: actualDuration
    });
  }
}
```

This systematic approach identifies real bottlenecks and guides optimization efforts."

---

### Senior Level

**Q: Design a comprehensive performance monitoring system for a production React application. Include profiling, metrics collection, alerting, and debugging tools.**

✅ **Strong Answer**:
"I'd build a multi-layered monitoring system:

**1. Client-Side Profiling:**

```tsx
// Performance monitoring hook
function usePerformanceMonitor(componentName: string) {
  const renderCount = useRef(0);
  const renderTimes = useRef<number[]>([]);
  
  useEffect(() => {
    const start = performance.now();
    
    return () => {
      const duration = performance.now() - start;
      renderCount.current++;
      renderTimes.current.push(duration);
      
      // Track metrics
      PerformanceTracker.recordRender(componentName, duration);
      
      // Alert on slow renders
      if (duration > 16) {
        PerformanceTracker.alertSlowRender(componentName, duration);
      }
    };
  });
}

// Usage
function ProductList() {
  usePerformanceMonitor('ProductList');
  return <div>Products</div>;
}
```

**2. Metrics Collection:**

```tsx
class PerformanceTracker {
  private static metrics = new Map<string, PerformanceMetric[]>();
  
  static recordRender(component: string, duration: number) {
    if (!this.metrics.has(component)) {
      this.metrics.set(component, []);
    }
    
    this.metrics.get(component)!.push({
      timestamp: Date.now(),
      duration,
      type: 'render'
    });
    
    // Flush to backend periodically
    this.maybeFlush();
  }
  
  static recordInteraction(name: string, duration: number) {
    // Track user interactions
    this.send({
      type: 'interaction',
      name,
      duration,
      timestamp: Date.now()
    });
  }
  
  static getStats(component: string) {
    const metrics = this.metrics.get(component) || [];
    const durations = metrics.map(m => m.duration);
    
    return {
      count: durations.length,
      avg: durations.reduce((a, b) => a + b, 0) / durations.length,
      p50: this.percentile(durations, 0.5),
      p95: this.percentile(durations, 0.95),
      p99: this.percentile(durations, 0.99)
    };
  }
  
  private static percentile(arr: number[], p: number): number {
    const sorted = [...arr].sort((a, b) => a - b);
    return sorted[Math.floor(sorted.length * p)];
  }
  
  private static maybeFlush() {
    // Flush every 10 seconds or 100 metrics
    const totalMetrics = Array.from(this.metrics.values())
      .reduce((sum, arr) => sum + arr.length, 0);
    
    if (totalMetrics >= 100) {
      this.flush();
    }
  }
  
  private static async flush() {
    const data = Object.fromEntries(this.metrics);
    
    await fetch('/api/performance', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    
    this.metrics.clear();
  }
  
  static alertSlowRender(component: string, duration: number) {
    // Send to error tracking
    Sentry.captureMessage('Slow render', {
      level: 'warning',
      tags: { component },
      extra: { duration }
    });
  }
  
  private static send(metric: any) {
    // Send immediately for critical metrics
    navigator.sendBeacon('/api/performance', JSON.stringify(metric));
  }
}
```

**3. Web Vitals Monitoring:**

```tsx
import { getCLS, getFID, getFCP, getLCP, getTTFB } from 'web-vitals';

function initWebVitals() {
  getCLS(metric => {
    PerformanceTracker.send({
      name: 'CLS',
      value: metric.value,
      rating: metric.rating,
      threshold: 0.1
    });
  });
  
  getFID(metric => {
    PerformanceTracker.send({
      name: 'FID',
      value: metric.value,
      rating: metric.rating,
      threshold: 100
    });
  });
  
  getLCP(metric => {
    PerformanceTracker.send({
      name: 'LCP',
      value: metric.value,
      rating: metric.rating,
      threshold: 2500
    });
  });
}

// Initialize on app load
initWebVitals();
```

**4. Interaction Tracking:**

```tsx
// Track user interactions
function useInteractionTracking() {
  const trackInteraction = useCallback((name: string, fn: () => void) => {
    const start = performance.now();
    
    fn();
    
    const duration = performance.now() - start;
    PerformanceTracker.recordInteraction(name, duration);
    
    if (duration > 100) {
      console.warn(`Slow interaction: ${name} took ${duration}ms`);
    }
  }, []);
  
  return { trackInteraction };
}

// Usage
function ProductList() {
  const { trackInteraction } = useInteractionTracking();
  
  const handleSort = () => {
    trackInteraction('sort-products', () => {
      // Sort logic
    });
  };
  
  return <button onClick={handleSort}>Sort</button>;
}
```

**5. Performance Budget:**

```tsx
class PerformanceBudget {
  private budgets = {
    // Component render times
    'ProductList.render': 16,
    'Chart.render': 16,
    
    // Interactions
    'filter-products': 100,
    'sort-products': 100,
    
    // Page metrics
    LCP: 2500,
    FID: 100,
    CLS: 0.1
  };
  
  check(metric: string, value: number): boolean {
    const budget = this.budgets[metric as keyof typeof this.budgets];
    
    if (!budget) return true;
    
    if (value > budget) {
      this.alert(metric, value, budget);
      return false;
    }
    
    return true;
  }
  
  private alert(metric: string, value: number, budget: number) {
    const overage = ((value - budget) / budget * 100).toFixed(1);
    
    console.warn(
      `Performance budget exceeded: ${metric} = ${value} (budget: ${budget}, ${overage}% over)`
    );
    
    // Send alert
    PerformanceTracker.send({
      type: 'budget_exceeded',
      metric,
      value,
      budget,
      overage: parseFloat(overage)
    });
  }
}

const budget = new PerformanceBudget();
```

**6. Real-Time Dashboard:**

```tsx
// Backend aggregation
// POST /api/performance
async function handlePerformanceData(req, res) {
  const metrics = req.body;
  
  // Store in time-series database (e.g., InfluxDB)
  await influxDB.writePoints(
    Object.entries(metrics).map(([component, data]) => ({
      measurement: 'component_render',
      tags: { component },
      fields: {
        count: data.length,
        avg: calculateAvg(data),
        p95: calculateP95(data)
      },
      timestamp: Date.now()
    }))
  );
  
  // Check for anomalies
  const anomalies = detectAnomalies(metrics);
  if (anomalies.length > 0) {
    await sendAlert(anomalies);
  }
  
  res.json({ success: true });
}
```

**7. Alerting System:**

```tsx
// Alert on performance degradation
async function detectAnomalies(metrics: any) {
  const anomalies = [];
  
  for (const [component, data] of Object.entries(metrics)) {
    const current = calculateP95(data);
    const baseline = await getBaseline(component);
    
    // Alert if 50% slower than baseline
    if (current > baseline * 1.5) {
      anomalies.push({
        component,
        current,
        baseline,
        degradation: ((current - baseline) / baseline * 100).toFixed(1) + '%'
      });
    }
  }
  
  return anomalies;
}

async function sendAlert(anomalies: any[]) {
  // Send to Slack
  await fetch(process.env.SLACK_WEBHOOK_URL, {
    method: 'POST',
    body: JSON.stringify({
      text: '⚠️ Performance Degradation Detected',
      attachments: anomalies.map(a => ({
        color: 'danger',
        fields: [
          { title: 'Component', value: a.component },
          { title: 'Current P95', value: `${a.current}ms` },
          { title: 'Baseline P95', value: `${a.baseline}ms` },
          { title: 'Degradation', value: a.degradation }
        ]
      }))
    })
  });
}
```

**8. Debugging Tools:**

```tsx
// Development-only debugging
if (process.env.NODE_ENV === 'development') {
  // Enable React DevTools Profiler
  window.__REACT_DEVTOOLS_GLOBAL_HOOK__?.inject?.();
  
  // Log all renders
  const originalConsoleLog = console.log;
  console.log = (...args) => {
    if (args[0]?.includes?.('render')) {
      performance.mark(args[0]);
    }
    originalConsoleLog(...args);
  };
  
  // Expose performance tools
  (window as any).perf = {
    getStats: (component: string) => PerformanceTracker.getStats(component),
    clearMetrics: () => PerformanceTracker.clearMetrics(),
    report: () => PerformanceTracker.report()
  };
}
```

**Real metrics:**
- Client-side tracking: 1000+ metrics/min
- Aggregation latency: < 1s
- Alert latency: < 30s
- Dashboard refresh: Real-time
- Storage: 30 days retention

**Benefits:**
- Real-time performance visibility
- Automatic anomaly detection
- Performance budget enforcement
- Historical trend analysis
- Production debugging capabilities

This system provides complete performance observability for production React applications."

---

## Summary

✅ **React DevTools Profiler** - Flamegraph, ranked view, component details  
✅ **Chrome Performance** - Timeline, long tasks, frame rate  
✅ **Performance API** - Marks, measures, observers  
✅ **Custom profiling** - Hooks, loggers, budgets  
✅ **Identifying bottlenecks** - Expensive calculations, unnecessary renders  
✅ **Debugging techniques** - Highlight updates, logging, markers  
✅ **Production monitoring** - RUM, web vitals, dashboards  

---

## Next Chapter

Continue to [Chapter 42: Memory Leaks & Prevention](./42-memory-leaks.md)

---

**Chapter 41 Complete** ✅  
You now understand profiling and debugging performance at a production engineer level.
