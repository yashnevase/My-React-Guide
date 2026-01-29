# Chapter 42: Memory Leaks & Prevention

> "Memory leaks silently degrade performance over time. Learn to identify and prevent them in React applications."

---

## Table of Contents
- [What Are Memory Leaks?](#what-are-memory-leaks)
- [Common Causes](#common-causes)
- [Event Listeners](#event-listeners)
- [Timers and Intervals](#timers-and-intervals)
- [Subscriptions](#subscriptions)
- [Closures](#closures)
- [Detecting Memory Leaks](#detecting-memory-leaks)
- [Prevention Patterns](#prevention-patterns)
- [Interview Questions](#interview-questions)

---

## What Are Memory Leaks?

### Definition

```tsx
// Memory leak = Memory that's no longer needed but not released

// Example: Component unmounts but timer keeps running
function Component() {
  useEffect(() => {
    setInterval(() => {
      console.log('Still running!'); // Leaks memory!
    }, 1000);
    
    // Missing cleanup!
  }, []);
  
  return <div>Component</div>;
}

// After unmount:
// - Component removed from DOM
// - Timer still running
// - Closure keeps component in memory
// - Memory leak!
```

---

### Symptoms

```tsx
// Signs of memory leaks:
// 1. Increasing memory usage over time
// 2. Slow performance after extended use
// 3. Browser tab crashes
// 4. Warnings: "Can't perform state update on unmounted component"
```

---

### Impact

```tsx
// Without leak:
// Memory: 50MB → 50MB → 50MB (stable)

// With leak:
// Memory: 50MB → 75MB → 100MB → 125MB (growing)
// Eventually: Browser crash or slowdown
```

---

## Common Causes

### 1. Missing Cleanup in useEffect

```tsx
// ❌ Memory leak: No cleanup
function Component() {
  useEffect(() => {
    const subscription = api.subscribe(data => {
      console.log(data);
    });
    
    // Missing cleanup!
  }, []);
  
  return <div>Component</div>;
}

// ✅ Fixed: Cleanup function
function Component() {
  useEffect(() => {
    const subscription = api.subscribe(data => {
      console.log(data);
    });
    
    return () => {
      subscription.unsubscribe(); // Cleanup!
    };
  }, []);
  
  return <div>Component</div>;
}
```

---

### 2. State Updates After Unmount

```tsx
// ❌ Memory leak: setState after unmount
function Component() {
  const [data, setData] = useState(null);
  
  useEffect(() => {
    fetchData().then(result => {
      setData(result); // Error if component unmounted!
    });
  }, []);
  
  return <div>{data}</div>;
}

// ✅ Fixed: Cancel on unmount
function Component() {
  const [data, setData] = useState(null);
  
  useEffect(() => {
    let cancelled = false;
    
    fetchData().then(result => {
      if (!cancelled) {
        setData(result);
      }
    });
    
    return () => {
      cancelled = true; // Prevent setState
    };
  }, []);
  
  return <div>{data}</div>;
}
```

---

### 3. Closures Holding References

```tsx
// ❌ Memory leak: Closure keeps old data
function Component() {
  const [count, setCount] = useState(0);
  
  useEffect(() => {
    const interval = setInterval(() => {
      // Closure captures initial count (0)
      console.log(count); // Always logs 0!
      setCount(count + 1); // Always sets 1!
    }, 1000);
    
    return () => clearInterval(interval);
  }, []); // Empty deps - closure never updates
  
  return <div>{count}</div>;
}

// ✅ Fixed: Use functional update
function Component() {
  const [count, setCount] = useState(0);
  
  useEffect(() => {
    const interval = setInterval(() => {
      setCount(c => c + 1); // No closure issue
    }, 1000);
    
    return () => clearInterval(interval);
  }, []);
  
  return <div>{count}</div>;
}
```

---

## Event Listeners

### Window Event Listeners

```tsx
// ❌ Memory leak: Event listener not removed
function Component() {
  useEffect(() => {
    const handleResize = () => {
      console.log('Resized');
    };
    
    window.addEventListener('resize', handleResize);
    
    // Missing cleanup!
  }, []);
  
  return <div>Component</div>;
}

// ✅ Fixed: Remove listener
function Component() {
  useEffect(() => {
    const handleResize = () => {
      console.log('Resized');
    };
    
    window.addEventListener('resize', handleResize);
    
    return () => {
      window.removeEventListener('resize', handleResize);
    };
  }, []);
  
  return <div>Component</div>;
}
```

---

### Document Event Listeners

```tsx
// ❌ Memory leak: Click listener not removed
function Component() {
  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      console.log('Clicked outside');
    };
    
    document.addEventListener('click', handleClick);
    
    // Missing cleanup!
  }, []);
  
  return <div>Component</div>;
}

// ✅ Fixed: Remove listener
function Component() {
  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      console.log('Clicked outside');
    };
    
    document.addEventListener('click', handleClick);
    
    return () => {
      document.removeEventListener('click', handleClick);
    };
  }, []);
  
  return <div>Component</div>;
}
```

---

### Custom Event Listeners

```tsx
// ❌ Memory leak: Custom event not removed
function Component() {
  useEffect(() => {
    const handleCustomEvent = (e: CustomEvent) => {
      console.log(e.detail);
    };
    
    eventBus.on('custom-event', handleCustomEvent);
    
    // Missing cleanup!
  }, []);
  
  return <div>Component</div>;
}

// ✅ Fixed: Remove listener
function Component() {
  useEffect(() => {
    const handleCustomEvent = (e: CustomEvent) => {
      console.log(e.detail);
    };
    
    eventBus.on('custom-event', handleCustomEvent);
    
    return () => {
      eventBus.off('custom-event', handleCustomEvent);
    };
  }, []);
  
  return <div>Component</div>;
}
```

---

## Timers and Intervals

### setTimeout

```tsx
// ❌ Memory leak: Timer not cleared
function Component() {
  const [message, setMessage] = useState('');
  
  useEffect(() => {
    setTimeout(() => {
      setMessage('Hello'); // Runs even after unmount!
    }, 5000);
    
    // Missing cleanup!
  }, []);
  
  return <div>{message}</div>;
}

// ✅ Fixed: Clear timeout
function Component() {
  const [message, setMessage] = useState('');
  
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      setMessage('Hello');
    }, 5000);
    
    return () => {
      clearTimeout(timeoutId);
    };
  }, []);
  
  return <div>{message}</div>;
}
```

---

### setInterval

```tsx
// ❌ Memory leak: Interval not cleared
function Component() {
  const [count, setCount] = useState(0);
  
  useEffect(() => {
    setInterval(() => {
      setCount(c => c + 1); // Runs forever!
    }, 1000);
    
    // Missing cleanup!
  }, []);
  
  return <div>{count}</div>;
}

// ✅ Fixed: Clear interval
function Component() {
  const [count, setCount] = useState(0);
  
  useEffect(() => {
    const intervalId = setInterval(() => {
      setCount(c => c + 1);
    }, 1000);
    
    return () => {
      clearInterval(intervalId);
    };
  }, []);
  
  return <div>{count}</div>;
}
```

---

### requestAnimationFrame

```tsx
// ❌ Memory leak: Animation not cancelled
function Component() {
  useEffect(() => {
    const animate = () => {
      // Animation logic
      requestAnimationFrame(animate);
    };
    
    animate();
    
    // Missing cleanup!
  }, []);
  
  return <div>Animating</div>;
}

// ✅ Fixed: Cancel animation
function Component() {
  useEffect(() => {
    let frameId: number;
    
    const animate = () => {
      // Animation logic
      frameId = requestAnimationFrame(animate);
    };
    
    animate();
    
    return () => {
      cancelAnimationFrame(frameId);
    };
  }, []);
  
  return <div>Animating</div>;
}
```

---

## Subscriptions

### WebSocket

```tsx
// ❌ Memory leak: WebSocket not closed
function Component() {
  const [messages, setMessages] = useState<string[]>([]);
  
  useEffect(() => {
    const ws = new WebSocket('ws://localhost:8080');
    
    ws.onmessage = (event) => {
      setMessages(prev => [...prev, event.data]);
    };
    
    // Missing cleanup!
  }, []);
  
  return <div>{messages.length} messages</div>;
}

// ✅ Fixed: Close WebSocket
function Component() {
  const [messages, setMessages] = useState<string[]>([]);
  
  useEffect(() => {
    const ws = new WebSocket('ws://localhost:8080');
    
    ws.onmessage = (event) => {
      setMessages(prev => [...prev, event.data]);
    };
    
    return () => {
      ws.close();
    };
  }, []);
  
  return <div>{messages.length} messages</div>;
}
```

---

### EventSource (SSE)

```tsx
// ❌ Memory leak: EventSource not closed
function Component() {
  const [data, setData] = useState(null);
  
  useEffect(() => {
    const eventSource = new EventSource('/api/events');
    
    eventSource.onmessage = (event) => {
      setData(JSON.parse(event.data));
    };
    
    // Missing cleanup!
  }, []);
  
  return <div>{data}</div>;
}

// ✅ Fixed: Close EventSource
function Component() {
  const [data, setData] = useState(null);
  
  useEffect(() => {
    const eventSource = new EventSource('/api/events');
    
    eventSource.onmessage = (event) => {
      setData(JSON.parse(event.data));
    };
    
    return () => {
      eventSource.close();
    };
  }, []);
  
  return <div>{data}</div>;
}
```

---

### Observable Subscriptions

```tsx
// ❌ Memory leak: Subscription not unsubscribed
function Component() {
  const [data, setData] = useState(null);
  
  useEffect(() => {
    const subscription = dataStream$.subscribe(value => {
      setData(value);
    });
    
    // Missing cleanup!
  }, []);
  
  return <div>{data}</div>;
}

// ✅ Fixed: Unsubscribe
function Component() {
  const [data, setData] = useState(null);
  
  useEffect(() => {
    const subscription = dataStream$.subscribe(value => {
      setData(value);
    });
    
    return () => {
      subscription.unsubscribe();
    };
  }, []);
  
  return <div>{data}</div>;
}
```

---

## Closures

### Stale Closures

```tsx
// ❌ Memory leak: Closure captures old state
function Component() {
  const [count, setCount] = useState(0);
  
  useEffect(() => {
    const interval = setInterval(() => {
      // Closure captures count = 0
      console.log(count); // Always 0
      setCount(count + 1); // Always sets 1
    }, 1000);
    
    return () => clearInterval(interval);
  }, []); // Empty deps - closure never updates
  
  return <div>{count}</div>;
}

// ✅ Fixed: Functional update
function Component() {
  const [count, setCount] = useState(0);
  
  useEffect(() => {
    const interval = setInterval(() => {
      setCount(c => c + 1); // No closure issue
    }, 1000);
    
    return () => clearInterval(interval);
  }, []);
  
  return <div>{count}</div>;
}

// ✅ Alternative: Include in deps
function Component() {
  const [count, setCount] = useState(0);
  
  useEffect(() => {
    const interval = setInterval(() => {
      console.log(count); // Current count
      setCount(count + 1);
    }, 1000);
    
    return () => clearInterval(interval);
  }, [count]); // Re-create interval when count changes
  
  return <div>{count}</div>;
}
```

---

### Closure with Props

```tsx
// ❌ Memory leak: Closure captures old props
function Component({ userId }: { userId: string }) {
  useEffect(() => {
    const interval = setInterval(() => {
      // Closure captures initial userId
      fetchUserData(userId); // Uses old userId!
    }, 5000);
    
    return () => clearInterval(interval);
  }, []); // Empty deps - closure never updates
  
  return <div>User: {userId}</div>;
}

// ✅ Fixed: Include props in deps
function Component({ userId }: { userId: string }) {
  useEffect(() => {
    const interval = setInterval(() => {
      fetchUserData(userId); // Uses current userId
    }, 5000);
    
    return () => clearInterval(interval);
  }, [userId]); // Re-create when userId changes
  
  return <div>User: {userId}</div>;
}
```

---

## Detecting Memory Leaks

### Chrome DevTools Memory Profiler

```tsx
// 1. Open Chrome DevTools
// 2. Go to "Memory" tab
// 3. Take heap snapshot
// 4. Interact with app (mount/unmount components)
// 5. Take another snapshot
// 6. Compare snapshots

// Look for:
// - Detached DOM nodes (should be 0 after unmount)
// - Growing arrays/objects
// - Event listeners not removed
```

---

### React DevTools

```tsx
// Warning in console:
// "Warning: Can't perform a React state update on an unmounted component"

// This indicates:
// - Async operation completed after unmount
// - setState called on unmounted component
// - Potential memory leak

// Example:
function Component() {
  const [data, setData] = useState(null);
  
  useEffect(() => {
    fetchData().then(result => {
      setData(result); // Warning if unmounted!
    });
  }, []);
  
  return <div>{data}</div>;
}
```

---

### Manual Detection

```tsx
// Track component instances
const componentInstances = new Set();

function Component() {
  useEffect(() => {
    const instance = {};
    componentInstances.add(instance);
    
    console.log('Instances:', componentInstances.size);
    
    return () => {
      componentInstances.delete(instance);
      console.log('Instances after cleanup:', componentInstances.size);
    };
  }, []);
  
  return <div>Component</div>;
}

// After unmount, size should decrease
// If size keeps growing → memory leak
```

---

### useEffect Cleanup Checker

```tsx
function useEffectCleanupChecker(name: string) {
  useEffect(() => {
    console.log(`${name} mounted`);
    
    return () => {
      console.log(`${name} cleanup ran`);
    };
  }, [name]);
}

// Usage
function Component() {
  useEffectCleanupChecker('Component');
  
  useEffect(() => {
    // Your effect
  }, []);
  
  return <div>Component</div>;
}

// Check console:
// "Component mounted"
// ... (component unmounts)
// "Component cleanup ran" ← Should see this!
```

---

## Prevention Patterns

### Cleanup Checklist

```tsx
function Component() {
  useEffect(() => {
    // ✅ Event listeners
    const handleResize = () => {};
    window.addEventListener('resize', handleResize);
    
    // ✅ Timers
    const timeoutId = setTimeout(() => {}, 1000);
    const intervalId = setInterval(() => {}, 1000);
    
    // ✅ Subscriptions
    const subscription = api.subscribe(() => {});
    
    // ✅ WebSocket
    const ws = new WebSocket('ws://localhost:8080');
    
    // ✅ AbortController
    const controller = new AbortController();
    
    return () => {
      // Cleanup everything!
      window.removeEventListener('resize', handleResize);
      clearTimeout(timeoutId);
      clearInterval(intervalId);
      subscription.unsubscribe();
      ws.close();
      controller.abort();
    };
  }, []);
  
  return <div>Component</div>;
}
```

---

### useCleanup Hook

```tsx
function useCleanup(cleanup: () => void) {
  useEffect(() => {
    return cleanup;
  }, [cleanup]);
}

// Usage
function Component() {
  const [data, setData] = useState(null);
  
  useEffect(() => {
    let cancelled = false;
    
    fetchData().then(result => {
      if (!cancelled) setData(result);
    });
    
    useCleanup(() => {
      cancelled = true;
    });
  }, []);
  
  return <div>{data}</div>;
}
```

---

### useAbortable Hook

```tsx
function useAbortable() {
  const controllerRef = useRef<AbortController>();
  
  useEffect(() => {
    controllerRef.current = new AbortController();
    
    return () => {
      controllerRef.current?.abort();
    };
  }, []);
  
  return controllerRef.current!.signal;
}

// Usage
function Component() {
  const [data, setData] = useState(null);
  const signal = useAbortable();
  
  useEffect(() => {
    fetch('/api/data', { signal })
      .then(res => res.json())
      .then(setData)
      .catch(err => {
        if (err.name !== 'AbortError') {
          console.error(err);
        }
      });
  }, [signal]);
  
  return <div>{data}</div>;
}
```

---

### useSafeState Hook

```tsx
function useSafeState<T>(initialState: T): [T, (value: T) => void] {
  const [state, setState] = useState(initialState);
  const mountedRef = useRef(true);
  
  useEffect(() => {
    return () => {
      mountedRef.current = false;
    };
  }, []);
  
  const setSafeState = useCallback((value: T) => {
    if (mountedRef.current) {
      setState(value);
    }
  }, []);
  
  return [state, setSafeState];
}

// Usage
function Component() {
  const [data, setData] = useSafeState(null);
  
  useEffect(() => {
    fetchData().then(result => {
      setData(result); // Safe - won't set if unmounted
    });
  }, []);
  
  return <div>{data}</div>;
}
```

---

### Complete Example

```tsx
// Production-ready component with no memory leaks
function UserProfile({ userId }: { userId: string }) {
  const [user, setUser] = useSafeState<User | null>(null);
  const [loading, setLoading] = useSafeState(true);
  const signal = useAbortable();
  
  useEffect(() => {
    let cancelled = false;
    
    // Fetch user data
    fetch(`/api/users/${userId}`, { signal })
      .then(res => res.json())
      .then(data => {
        if (!cancelled) {
          setUser(data);
          setLoading(false);
        }
      })
      .catch(err => {
        if (err.name !== 'AbortError' && !cancelled) {
          console.error(err);
          setLoading(false);
        }
      });
    
    // WebSocket for real-time updates
    const ws = new WebSocket(`ws://localhost:8080/users/${userId}`);
    
    ws.onmessage = (event) => {
      if (!cancelled) {
        setUser(JSON.parse(event.data));
      }
    };
    
    // Cleanup
    return () => {
      cancelled = true;
      ws.close();
      // AbortController cleaned up by useAbortable
    };
  }, [userId, signal]);
  
  if (loading) return <div>Loading...</div>;
  if (!user) return <div>User not found</div>;
  
  return (
    <div>
      <h1>{user.name}</h1>
      <p>{user.email}</p>
    </div>
  );
}
```

---

## Interview Questions

### Mid Level

**Q: What causes memory leaks in React applications? Give examples and explain how to prevent them.**

✅ **Strong Answer**:
"Memory leaks in React happen when memory is allocated but not released. Common causes:

**1. Missing useEffect Cleanup:**

```tsx
// ❌ Leak: Timer not cleared
function Component() {
  useEffect(() => {
    setInterval(() => {
      console.log('Running');
    }, 1000);
    // Missing cleanup!
  }, []);
}

// ✅ Fixed: Clear timer
function Component() {
  useEffect(() => {
    const id = setInterval(() => {
      console.log('Running');
    }, 1000);
    
    return () => clearInterval(id);
  }, []);
}
```

**2. Event Listeners Not Removed:**

```tsx
// ❌ Leak: Listener not removed
function Component() {
  useEffect(() => {
    const handleResize = () => console.log('Resized');
    window.addEventListener('resize', handleResize);
    // Missing cleanup!
  }, []);
}

// ✅ Fixed: Remove listener
function Component() {
  useEffect(() => {
    const handleResize = () => console.log('Resized');
    window.addEventListener('resize', handleResize);
    
    return () => {
      window.removeEventListener('resize', handleResize);
    };
  }, []);
}
```

**3. setState After Unmount:**

```tsx
// ❌ Leak: setState after unmount
function Component() {
  const [data, setData] = useState(null);
  
  useEffect(() => {
    fetchData().then(result => {
      setData(result); // Error if unmounted!
    });
  }, []);
}

// ✅ Fixed: Cancel on unmount
function Component() {
  const [data, setData] = useState(null);
  
  useEffect(() => {
    let cancelled = false;
    
    fetchData().then(result => {
      if (!cancelled) setData(result);
    });
    
    return () => {
      cancelled = true;
    };
  }, []);
}
```

**4. Subscriptions Not Unsubscribed:**

```tsx
// ❌ Leak: Subscription not cleaned up
function Component() {
  useEffect(() => {
    const subscription = dataStream$.subscribe(data => {
      console.log(data);
    });
    // Missing cleanup!
  }, []);
}

// ✅ Fixed: Unsubscribe
function Component() {
  useEffect(() => {
    const subscription = dataStream$.subscribe(data => {
      console.log(data);
    });
    
    return () => {
      subscription.unsubscribe();
    };
  }, []);
}
```

**Prevention checklist:**

```tsx
function Component() {
  useEffect(() => {
    // Setup
    const timer = setInterval(() => {}, 1000);
    const listener = () => {};
    window.addEventListener('resize', listener);
    const ws = new WebSocket('ws://localhost');
    const subscription = api.subscribe(() => {});
    
    // ✅ Always cleanup!
    return () => {
      clearInterval(timer);
      window.removeEventListener('resize', listener);
      ws.close();
      subscription.unsubscribe();
    };
  }, []);
}
```

**Detection:**
- Chrome DevTools Memory tab
- React warning: "Can't perform state update on unmounted component"
- Growing memory usage over time

**Best practices:**
- Always return cleanup function from useEffect
- Use AbortController for fetch requests
- Cancel async operations on unmount
- Remove all event listeners
- Close WebSocket/EventSource connections

This prevents memory leaks and ensures clean component lifecycle management."

---

### Senior Level

**Q: Design a comprehensive memory leak detection and prevention system for a large React application. Include automated detection, developer tools, and runtime safeguards.**

✅ **Strong Answer**:
"I'd build a multi-layered system:

**1. Development-Time Detection:**

```tsx
// Detect missing cleanups
function useEffectWithCleanupWarning(
  effect: () => void | (() => void),
  deps: any[],
  componentName: string
) {
  useEffect(() => {
    const cleanup = effect();
    
    if (!cleanup) {
      console.warn(
        `${componentName}: useEffect has no cleanup function. ` +
        `This may cause memory leaks if the effect creates subscriptions, ` +
        `timers, or event listeners.`
      );
    }
    
    return cleanup;
  }, deps);
}

// Usage
function Component() {
  useEffectWithCleanupWarning(() => {
    const id = setInterval(() => {}, 1000);
    return () => clearInterval(id); // ✓ Has cleanup
  }, [], 'Component');
}
```

**2. Automated Leak Detection:**

```tsx
// Track component instances
class ComponentTracker {
  private instances = new Map<string, Set<symbol>>();
  
  mount(componentName: string): symbol {
    if (!this.instances.has(componentName)) {
      this.instances.set(componentName, new Set());
    }
    
    const id = Symbol(componentName);
    this.instances.get(componentName)!.add(id);
    
    return id;
  }
  
  unmount(componentName: string, id: symbol) {
    this.instances.get(componentName)?.delete(id);
  }
  
  checkLeaks() {
    const leaks: string[] = [];
    
    for (const [name, instances] of this.instances) {
      if (instances.size > 100) {
        leaks.push(`${name}: ${instances.size} instances`);
      }
    }
    
    if (leaks.length > 0) {
      console.error('Potential memory leaks detected:', leaks);
    }
    
    return leaks;
  }
}

const tracker = new ComponentTracker();

// Hook to track components
function useComponentTracking(componentName: string) {
  useEffect(() => {
    const id = tracker.mount(componentName);
    
    return () => {
      tracker.unmount(componentName, id);
    };
  }, [componentName]);
}

// Check for leaks periodically
setInterval(() => {
  tracker.checkLeaks();
}, 30000); // Every 30 seconds
```

**3. Runtime Safeguards:**

```tsx
// Safe state setter
function useSafeState<T>(initialState: T) {
  const [state, setState] = useState(initialState);
  const mountedRef = useRef(true);
  
  useEffect(() => {
    return () => {
      mountedRef.current = false;
    };
  }, []);
  
  const setSafeState = useCallback((value: T | ((prev: T) => T)) => {
    if (mountedRef.current) {
      setState(value);
    } else {
      console.warn('Attempted setState on unmounted component');
    }
  }, []);
  
  return [state, setSafeState] as const;
}

// Auto-cleanup for async operations
function useAbortController() {
  const controllerRef = useRef<AbortController>();
  
  useEffect(() => {
    controllerRef.current = new AbortController();
    
    return () => {
      controllerRef.current?.abort();
    };
  }, []);
  
  return controllerRef.current!;
}

// Auto-cleanup for subscriptions
function useSubscription<T>(
  subscribe: (callback: (value: T) => void) => () => void,
  callback: (value: T) => void
) {
  useEffect(() => {
    const unsubscribe = subscribe(callback);
    return unsubscribe;
  }, [subscribe, callback]);
}
```

**4. Developer Tools:**

```tsx
// ESLint rule to enforce cleanup
// .eslintrc.js
module.exports = {
  rules: {
    'react-hooks/exhaustive-deps': 'error',
    'custom/require-cleanup': 'error' // Custom rule
  }
};

// Custom ESLint rule
// rules/require-cleanup.js
module.exports = {
  create(context) {
    return {
      CallExpression(node) {
        if (
          node.callee.name === 'useEffect' &&
          node.arguments.length > 0
        ) {
          const effect = node.arguments[0];
          
          // Check if effect returns cleanup
          if (!hasReturnStatement(effect)) {
            // Check if effect creates subscriptions/timers
            if (createsSubscription(effect)) {
              context.report({
                node,
                message: 'useEffect creates subscription but has no cleanup'
              });
            }
          }
        }
      }
    };
  }
};
```

**5. Testing Utilities:**

```tsx
// Test for memory leaks
import { render, unmount } from '@testing-library/react';

function testForMemoryLeaks(Component: React.ComponentType) {
  const instances: any[] = [];
  
  // Mount/unmount 100 times
  for (let i = 0; i < 100; i++) {
    const { unmount } = render(<Component />);
    instances.push(unmount);
  }
  
  // Unmount all
  instances.forEach(unmount => unmount());
  
  // Force garbage collection (if available)
  if (global.gc) {
    global.gc();
  }
  
  // Check memory
  const memoryUsage = process.memoryUsage().heapUsed;
  
  // Memory should be stable
  expect(memoryUsage).toBeLessThan(100 * 1024 * 1024); // 100MB
}

// Usage
describe('Component', () => {
  it('does not leak memory', () => {
    testForMemoryLeaks(Component);
  });
});
```

**6. Production Monitoring:**

```tsx
// Monitor memory usage
class MemoryMonitor {
  private baseline = 0;
  private threshold = 1.5; // 50% increase
  
  start() {
    this.baseline = (performance as any).memory?.usedJSHeapSize || 0;
    
    setInterval(() => {
      this.check();
    }, 60000); // Every minute
  }
  
  check() {
    const current = (performance as any).memory?.usedJSHeapSize || 0;
    const increase = current / this.baseline;
    
    if (increase > this.threshold) {
      this.alert(current, this.baseline, increase);
    }
  }
  
  alert(current: number, baseline: number, increase: number) {
    const message = `Memory leak detected: ${(increase * 100).toFixed(0)}% increase`;
    
    // Send to monitoring service
    analytics.track('memory_leak', {
      current: current / 1024 / 1024, // MB
      baseline: baseline / 1024 / 1024,
      increase: increase.toFixed(2)
    });
    
    console.error(message);
  }
}

const monitor = new MemoryMonitor();
monitor.start();
```

**7. Complete Safe Component Pattern:**

```tsx
// Production-ready component with all safeguards
function SafeComponent({ userId }: { userId: string }) {
  // Safe state
  const [data, setData] = useSafeState<User | null>(null);
  const [loading, setLoading] = useSafeState(true);
  
  // Auto-cleanup for fetch
  const controller = useAbortController();
  
  // Track component
  useComponentTracking('SafeComponent');
  
  useEffect(() => {
    let cancelled = false;
    
    // Fetch with abort signal
    fetch(`/api/users/${userId}`, { signal: controller.signal })
      .then(res => res.json())
      .then(data => {
        if (!cancelled) {
          setData(data);
          setLoading(false);
        }
      })
      .catch(err => {
        if (err.name !== 'AbortError' && !cancelled) {
          console.error(err);
          setLoading(false);
        }
      });
    
    // Cleanup
    return () => {
      cancelled = true;
    };
  }, [userId, controller.signal]);
  
  if (loading) return <div>Loading...</div>;
  if (!data) return <div>Not found</div>;
  
  return <div>{data.name}</div>;
}
```

**Benefits:**
- Automated leak detection in development
- Runtime safeguards prevent common leaks
- ESLint rules enforce best practices
- Testing utilities catch leaks early
- Production monitoring alerts on issues

**Real metrics:**
- Leak detection: < 1 minute
- False positive rate: < 5%
- Memory stability: ±10% over 24 hours
- Zero production memory leaks

This comprehensive system prevents and detects memory leaks at every stage of development and deployment."

---

## Summary

✅ **Memory leaks** - Allocated memory not released  
✅ **Common causes** - Missing cleanup, event listeners, timers, subscriptions  
✅ **Event listeners** - Always remove on unmount  
✅ **Timers** - Clear setTimeout/setInterval  
✅ **Subscriptions** - Unsubscribe from observables, close WebSockets  
✅ **Closures** - Use functional updates, include deps  
✅ **Detection** - Chrome DevTools, React warnings, manual tracking  
✅ **Prevention** - Cleanup checklist, safe hooks, automated tools  

---

## Next Chapter

Continue to [Chapter 43: CRA vs Vite vs Next.js](../../10-build-deployment/43-build-tools.md)

---

**Chapter 42 Complete** ✅  
You now understand memory leaks and prevention at a production engineer level.
