# Chapter 10: useEffect - The Complete Guide

> "useEffect is the most misunderstood hook. Master it, and you master React."

---

## Table of Contents
- [What Is useEffect Really?](#what-is-useeffect-really)
- [The Mental Model](#the-mental-model)
- [Dependencies Array Deep Dive](#dependencies-array-deep-dive)
- [Cleanup Functions](#cleanup-functions)
- [Common Patterns](#common-patterns)
- [Common Mistakes](#common-mistakes)
- [The Dependency Trap](#the-dependency-trap)
- [useEffect vs useLayoutEffect](#useeffect-vs-uselayouteffect)
- [Production Bugs](#production-bugs)
- [Performance Implications](#performance-implications)
- [Interview Questions](#interview-questions)
- [Practice Problems](#practice-problems)

---

## What Is useEffect Really?

### Academic Answer (Junior)
"useEffect runs side effects after render."

### Production Answer (Senior)

**useEffect is:**
1. **A synchronization mechanism** between React and external systems
2. **Not a lifecycle method** (different mental model)
3. **Runs after paint** (doesn't block browser)
4. **A way to "escape" React** (access DOM, timers, subscriptions, APIs)
5. **The most common source of bugs** in React applications

**Critical Insight**: useEffect is about **synchronization**, not lifecycle events. You're telling React: "Whenever these dependencies change, synchronize this effect with the outside world."

---

## The Mental Model

### Wrong Mental Model (Lifecycle Thinking)

```jsx
// ❌ Thinking: "Run this when component mounts"
useEffect(() => {
  fetchData();
}, []); // "componentDidMount"
```

**Problem**: This is class component thinking. You're missing the real purpose of useEffect.

---

### Correct Mental Model (Synchronization)

```jsx
// ✅ Thinking: "Keep component synchronized with external data"
useEffect(() => {
  // When userId changes, fetch that user's data
  const abortController = new AbortController();
  
  fetchUser(userId, abortController.signal)
    .then(data => setUser(data))
    .catch(err => {
      if (err.name !== 'AbortError') {
        setError(err);
      }
    });
  
  // Cleanup: Cancel previous fetch if userId changes again
  return () => abortController.abort();
}, [userId]); // "Synchronize with userId"
```

**Key difference**: You're not thinking about mount/unmount. You're thinking about **what external state this component needs to stay in sync with**.

---

## useEffect Execution Flow

```jsx
function Component({ userId }) {
  const [user, setUser] = useState(null);
  
  useEffect(() => {
    console.log('Effect runs');
    
    return () => {
      console.log('Cleanup runs');
    };
  }, [userId]);
  
  console.log('Render');
  
  return <div>{user?.name}</div>;
}

// First render (mount):
// 1. "Render"
// 2. React commits to DOM
// 3. Browser paints screen
// 4. "Effect runs"

// When userId changes:
// 1. "Render" (with new userId)
// 2. React commits to DOM
// 3. Browser paints screen
// 4. "Cleanup runs" (previous effect)
// 5. "Effect runs" (new effect)

// When component unmounts:
// 1. "Cleanup runs"
```

**Critical Timing**:
- **useEffect runs AFTER paint** (non-blocking)
- **Cleanup runs BEFORE next effect** (or unmount)
- **User sees updated UI before effect runs**

---

## Dependencies Array Deep Dive

### Three Forms of useEffect

```jsx
// 1. No dependency array - runs after EVERY render
useEffect(() => {
  console.log('Runs on every render');
});
// Use case: Almost never (causes infinite loops easily)

// 2. Empty dependency array - runs ONCE on mount
useEffect(() => {
  console.log('Runs once on mount');
}, []);
// Use case: One-time setup (subscriptions, timers)

// 3. With dependencies - runs when dependencies change
useEffect(() => {
  console.log('Runs when count changes');
}, [count]);
// Use case: Synchronize with specific values
```

---

### Dependency Rules

**React Golden Rule**: Include ALL values from component scope that are used in effect.

```jsx
function Component({ userId }) {
  const [count, setCount] = useState(0);
  const name = 'Alice';
  
  // ❌ WRONG: Missing dependencies
  useEffect(() => {
    console.log(userId, count, name); // Uses userId, count, name
  }, []); // Empty array - violates rule!
  
  // ✅ CORRECT: All dependencies listed
  useEffect(() => {
    console.log(userId, count, name);
  }, [userId, count, name]);
}
```

**Why this rule?**
- Stale closures: Effect captures old values
- React can't detect what values you use
- ESLint plugin (eslint-plugin-react-hooks) enforces this

---

### Primitive vs Reference Dependencies

```jsx
function Component({ userId, config }) {
  // Primitive (number) - compares by value
  useEffect(() => {
    console.log('userId changed');
  }, [userId]);
  // Only runs when userId value changes (1 -> 2)
  
  // Object reference - compares by reference
  useEffect(() => {
    console.log('config changed');
  }, [config]);
  // Runs when config reference changes
  // Even if { name: 'Alice' } -> { name: 'Alice' } (different objects)
}

// Parent component:
function Parent() {
  return (
    <Component 
      userId={1}
      config={{ name: 'Alice' }} // ⚠️ New object every render!
    />
  );
}

// Every Parent render creates new config object
// Child's useEffect runs every render
// Even though config content is same!
```

---

### Stabilizing Object Dependencies

```jsx
// Problem: Object created every render
function Parent() {
  return <Child config={{ apiUrl: '/api', timeout: 5000 }} />;
}

// Solutions:

// 1. Move outside component (if static)
const CONFIG = { apiUrl: '/api', timeout: 5000 };

function Parent() {
  return <Child config={CONFIG} />; // Same reference every render
}

// 2. Use useMemo (if dynamic)
function Parent() {
  const config = useMemo(
    () => ({ apiUrl: '/api', timeout: 5000 }),
    [] // Only create once
  );
  
  return <Child config={config} />;
}

// 3. Destructure in child (best)
function Child({ config }) {
  const { apiUrl, timeout } = config;
  
  useEffect(() => {
    // Use primitives as dependencies
    fetchData(apiUrl, timeout);
  }, [apiUrl, timeout]); // Primitives, not object
}
```

---

## Cleanup Functions

### Why Cleanup Matters

```jsx
// ❌ BAD: No cleanup = memory leak
function Timer() {
  const [count, setCount] = useState(0);
  
  useEffect(() => {
    setInterval(() => {
      setCount(c => c + 1);
    }, 1000);
    // No cleanup - interval keeps running after unmount!
  }, []);
  
  return <div>{count}</div>;
}

// Component unmounts, interval still running
// Tries to setCount on unmounted component
// Memory leak + console errors
```

---

### Proper Cleanup

```jsx
// ✅ GOOD: Cleanup prevents leaks
function Timer() {
  const [count, setCount] = useState(0);
  
  useEffect(() => {
    const timerId = setInterval(() => {
      setCount(c => c + 1);
    }, 1000);
    
    // Cleanup: Clear interval on unmount
    return () => {
      clearInterval(timerId);
    };
  }, []);
  
  return <div>{count}</div>;
}
```

---

### Common Cleanup Scenarios

```jsx
// 1. Timers
useEffect(() => {
  const timer = setTimeout(() => {
    console.log('Delayed action');
  }, 1000);
  
  return () => clearTimeout(timer);
}, []);

// 2. Intervals
useEffect(() => {
  const interval = setInterval(() => {
    console.log('Tick');
  }, 1000);
  
  return () => clearInterval(interval);
}, []);

// 3. Event listeners
useEffect(() => {
  const handleResize = () => {
    console.log('Window resized');
  };
  
  window.addEventListener('resize', handleResize);
  
  return () => {
    window.removeEventListener('resize', handleResize);
  };
}, []);

// 4. Subscriptions
useEffect(() => {
  const subscription = dataSource.subscribe(data => {
    setData(data);
  });
  
  return () => {
    subscription.unsubscribe();
  };
}, []);

// 5. Fetch abort
useEffect(() => {
  const abortController = new AbortController();
  
  fetch('/api/data', { signal: abortController.signal })
    .then(r => r.json())
    .then(setData)
    .catch(err => {
      if (err.name !== 'AbortError') {
        setError(err);
      }
    });
  
  return () => {
    abortController.abort();
  };
}, []);
```

---

## Common Patterns

### Pattern 1: Data Fetching

```jsx
function UserProfile({ userId }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  useEffect(() => {
    // Reset state when userId changes
    setLoading(true);
    setError(null);
    
    const abortController = new AbortController();
    
    fetchUser(userId, abortController.signal)
      .then(data => {
        setUser(data);
        setLoading(false);
      })
      .catch(err => {
        if (err.name !== 'AbortError') {
          setError(err);
          setLoading(false);
        }
      });
    
    return () => {
      abortController.abort();
    };
  }, [userId]);
  
  if (loading) return <Spinner />;
  if (error) return <Error message={error.message} />;
  return <div>{user.name}</div>;
}
```

---

### Pattern 2: DOM Manipulation

```jsx
function AutoFocusInput() {
  const inputRef = useRef(null);
  
  useEffect(() => {
    // Access DOM after render
    inputRef.current?.focus();
  }, []); // Run once on mount
  
  return <input ref={inputRef} />;
}
```

---

### Pattern 3: Document Title

```jsx
function PageTitle({ title }) {
  useEffect(() => {
    const previousTitle = document.title;
    document.title = title;
    
    // Cleanup: Restore previous title
    return () => {
      document.title = previousTitle;
    };
  }, [title]);
  
  return null;
}

// Usage:
<PageTitle title="User Profile - MyApp" />
```

---

### Pattern 4: Local Storage Sync

```jsx
function useLocalStorage(key, initialValue) {
  const [value, setValue] = useState(() => {
    const stored = localStorage.getItem(key);
    return stored ? JSON.parse(stored) : initialValue;
  });
  
  useEffect(() => {
    localStorage.setItem(key, JSON.stringify(value));
  }, [key, value]);
  
  return [value, setValue];
}

// Usage:
function Component() {
  const [name, setName] = useLocalStorage('name', 'Guest');
  
  return (
    <input 
      value={name} 
      onChange={e => setName(e.target.value)} 
    />
  );
}
```

---

### Pattern 5: WebSocket Connection

```jsx
function ChatRoom({ roomId }) {
  const [messages, setMessages] = useState([]);
  
  useEffect(() => {
    const socket = new WebSocket(`ws://chat.example.com/${roomId}`);
    
    socket.addEventListener('open', () => {
      console.log('Connected to room:', roomId);
    });
    
    socket.addEventListener('message', (event) => {
      const message = JSON.parse(event.data);
      setMessages(prev => [...prev, message]);
    });
    
    socket.addEventListener('error', (error) => {
      console.error('WebSocket error:', error);
    });
    
    // Cleanup: Close connection when roomId changes or component unmounts
    return () => {
      socket.close();
    };
  }, [roomId]);
  
  return (
    <div>
      {messages.map(msg => (
        <div key={msg.id}>{msg.text}</div>
      ))}
    </div>
  );
}
```

---

## Common Mistakes

### Mistake 1: Infinite Loop

```jsx
// ❌ INFINITE LOOP
function Component() {
  const [data, setData] = useState([]);
  
  useEffect(() => {
    fetchData().then(setData);
  }); // No dependency array!
  
  // Flow:
  // 1. Render
  // 2. Effect runs, setData
  // 3. State changes, re-render
  // 4. Effect runs again (no deps), setData
  // 5. Loop forever!
  
  return <div>{data.length}</div>;
}

// ✅ FIX: Add dependency array
useEffect(() => {
  fetchData().then(setData);
}, []); // Only run once
```

---

### Mistake 2: Missing Cleanup

```jsx
// ❌ BAD: Memory leak
function Component() {
  useEffect(() => {
    const subscription = dataSource.subscribe(data => {
      console.log(data);
    });
    // Missing cleanup - subscription never cancelled
  }, []);
}

// ✅ GOOD: Proper cleanup
function Component() {
  useEffect(() => {
    const subscription = dataSource.subscribe(data => {
      console.log(data);
    });
    
    return () => subscription.unsubscribe();
  }, []);
}
```

---

### Mistake 3: Stale Closure

```jsx
// ❌ BAD: Stale count
function Counter() {
  const [count, setCount] = useState(0);
  
  useEffect(() => {
    const timer = setInterval(() => {
      console.log('Count:', count); // Always logs 0
      setCount(count + 1); // Always sets to 1
    }, 1000);
    
    return () => clearInterval(timer);
  }, []); // Empty deps - captures count from first render (0)
  
  return <div>{count}</div>;
}

// ✅ FIX: Functional update
useEffect(() => {
  const timer = setInterval(() => {
    setCount(prev => {
      console.log('Count:', prev); // Always current
      return prev + 1;
    });
  }, 1000);
  
  return () => clearInterval(timer);
}, []);
```

---

### Mistake 4: Async Effect Function

```jsx
// ❌ WRONG: Effect can't be async
useEffect(async () => {
  const data = await fetchData();
  setData(data);
}, []);
// Error: useEffect must return cleanup function or nothing, not Promise

// ✅ CORRECT: Async inside effect
useEffect(() => {
  const loadData = async () => {
    try {
      const data = await fetchData();
      setData(data);
    } catch (error) {
      setError(error);
    }
  };
  
  loadData();
}, []);

// ✅ BETTER: With abort controller
useEffect(() => {
  const abortController = new AbortController();
  
  const loadData = async () => {
    try {
      const data = await fetchData(abortController.signal);
      setData(data);
    } catch (error) {
      if (error.name !== 'AbortError') {
        setError(error);
      }
    }
  };
  
  loadData();
  
  return () => abortController.abort();
}, []);
```

---

### Mistake 5: Setting State in Effect Without Guard

```jsx
// ❌ BAD: Race condition
function UserProfile({ userId }) {
  const [user, setUser] = useState(null);
  
  useEffect(() => {
    fetchUser(userId).then(data => {
      setUser(data); // What if userId changed during fetch?
    });
  }, [userId]);
  
  // Scenario:
  // 1. userId = 1, start fetching user 1
  // 2. userId changes to 2, start fetching user 2
  // 3. User 2 fetch completes, setUser(user2) ✅
  // 4. User 1 fetch completes, setUser(user1) ❌ WRONG!
  // Display shows user 1, but userId is 2
}

// ✅ GOOD: Abort previous fetch
function UserProfile({ userId }) {
  const [user, setUser] = useState(null);
  
  useEffect(() => {
    const abortController = new AbortController();
    
    fetchUser(userId, abortController.signal)
      .then(data => setUser(data))
      .catch(err => {
        if (err.name !== 'AbortError') {
          setError(err);
        }
      });
    
    return () => abortController.abort(); // Cancels previous fetch
  }, [userId]);
  
  return <div>{user?.name}</div>;
}
```

---

## The Dependency Trap

### Problem: Exhaustive Dependencies Cause Too Many Runs

```jsx
function SearchResults() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [filters, setFilters] = useState({ category: 'all', sort: 'name' });
  
  useEffect(() => {
    searchAPI(query, filters).then(setResults);
  }, [query, filters]);
  // Problem: filters is an object, new reference every render
  // Even if content hasn't changed
}

// Parent component:
function Parent() {
  return <SearchResults />; // Creates new filters object every render!
}
```

---

### Solution 1: Destructure Objects

```jsx
function SearchResults() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [filters, setFilters] = useState({ category: 'all', sort: 'name' });
  
  // Destructure to primitives
  const { category, sort } = filters;
  
  useEffect(() => {
    searchAPI(query, { category, sort }).then(setResults);
  }, [query, category, sort]); // Primitives, not object
}
```

---

### Solution 2: useMemo for Object Deps

```jsx
function SearchResults() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [category, setCategory] = useState('all');
  const [sort, setSort] = useState('name');
  
  const filters = useMemo(
    () => ({ category, sort }),
    [category, sort]
  );
  
  useEffect(() => {
    searchAPI(query, filters).then(setResults);
  }, [query, filters]); // filters reference stable unless category/sort change
}
```

---

### Solution 3: Move Object Inside Effect

```jsx
function SearchResults() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [category, setCategory] = useState('all');
  const [sort, setSort] = useState('name');
  
  useEffect(() => {
    const filters = { category, sort }; // Create inside effect
    searchAPI(query, filters).then(setResults);
  }, [query, category, sort]); // Only primitives in deps
}
```

---

### Solution 4: useCallback for Function Deps

```jsx
function Component() {
  const [count, setCount] = useState(0);
  
  // ❌ New function every render
  const logCount = () => {
    console.log('Count:', count);
  };
  
  useEffect(() => {
    logCount();
  }, [logCount]); // logCount changes every render → effect runs every render
  
  // ✅ Stable function reference
  const logCount = useCallback(() => {
    console.log('Count:', count);
  }, [count]); // Only recreate when count changes
  
  useEffect(() => {
    logCount();
  }, [logCount]); // Only runs when count changes
}
```

---

## useEffect vs useLayoutEffect

### Timing Difference

```jsx
function Component() {
  useEffect(() => {
    console.log('useEffect');
  });
  
  useLayoutEffect(() => {
    console.log('useLayoutEffect');
  });
  
  console.log('Render');
  
  return <div>Hello</div>;
}

// Output:
// 1. "Render"
// 2. React commits to DOM
// 3. "useLayoutEffect" (before browser paints)
// 4. Browser paints screen
// 5. "useEffect" (after paint)
```

---

### When to Use useLayoutEffect

```jsx
// ✅ Use useLayoutEffect when:
// 1. Measuring DOM nodes
function Tooltip() {
  const [coords, setCoords] = useState({ x: 0, y: 0 });
  const ref = useRef(null);
  
  useLayoutEffect(() => {
    const rect = ref.current.getBoundingClientRect();
    setCoords({ x: rect.left, y: rect.top });
  }, []);
  
  return <div ref={ref} style={{ left: coords.x, top: coords.y }}>Tooltip</div>;
}

// 2. Preventing visual flicker
function AnimatedComponent() {
  const ref = useRef(null);
  
  useLayoutEffect(() => {
    // Set initial animation state before paint
    ref.current.style.opacity = '0';
    ref.current.style.transform = 'translateY(-10px)';
  }, []);
  
  return <div ref={ref}>Content</div>;
}

// ❌ Don't use useLayoutEffect for:
// - Data fetching
// - Subscriptions
// - Event listeners
// - Anything that doesn't need to run before paint
```

**Rule**: Use `useEffect` by default. Only use `useLayoutEffect` if you see visual flicker.

---

## Production Bugs

### Bug 1: Race Conditions

```jsx
// 🐛 BUG: User sees wrong data
function UserProfile({ userId }) {
  const [user, setUser] = useState(null);
  
  useEffect(() => {
    fetchUser(userId).then(setUser);
  }, [userId]);
}

// Scenario:
// User clicks profile 1 → fetch starts
// User quickly clicks profile 2 → fetch starts
// Profile 2 fetch completes first → setUser(user2) ✅
// Profile 1 fetch completes later → setUser(user1) ❌
// Display shows user 1, URL shows profile 2

// ✅ FIX: Abort previous requests
useEffect(() => {
  const abortController = new AbortController();
  
  fetchUser(userId, abortController.signal)
    .then(setUser)
    .catch(err => {
      if (err.name !== 'AbortError') setError(err);
    });
  
  return () => abortController.abort();
}, [userId]);
```

---

### Bug 2: Memory Leaks

```jsx
// 🐛 BUG: Memory leak
function RealTimeData() {
  const [data, setData] = useState([]);
  
  useEffect(() => {
    const subscription = dataStream.subscribe(newData => {
      setData(prev => [...prev, newData]);
    });
    // Missing cleanup!
  }, []);
  
  // Component unmounts, subscription still active
  // Tries to setData on unmounted component
}

// ✅ FIX: Always cleanup subscriptions
useEffect(() => {
  const subscription = dataStream.subscribe(newData => {
    setData(prev => [...prev, newData]);
  });
  
  return () => subscription.unsubscribe();
}, []);
```

---

### Bug 3: Stale Props/State

```jsx
// 🐛 BUG: Uses stale userId
function Component({ userId }) {
  const [count, setCount] = useState(0);
  
  useEffect(() => {
    const timer = setInterval(() => {
      // userId and count are stale (from first render)
      console.log('User:', userId, 'Count:', count);
      sendAnalytics(userId, count);
    }, 1000);
    
    return () => clearInterval(timer);
  }, []); // Empty deps = stale closure
}

// ✅ FIX: Include all used values in deps
useEffect(() => {
  const timer = setInterval(() => {
    console.log('User:', userId, 'Count:', count);
    sendAnalytics(userId, count);
  }, 1000);
  
  return () => clearInterval(timer);
}, [userId, count]); // Recreates timer when either changes
```

---

## Performance Implications

### Problem: Effect Runs Too Often

```jsx
function Component({ user }) {
  useEffect(() => {
    expensiveOperation(user);
  }, [user]); // Runs when user object reference changes
}

// Parent:
function Parent() {
  return <Component user={{ name: 'Alice' }} />;
  // New user object every render → effect runs every render
}
```

**Solutions:**
1. Memoize object in parent
2. Destructure to primitives
3. Move object outside component

---

### Anti-pattern: Effect for Derived State

```jsx
// ❌ BAD: Using effect for derived state
function Component({ items }) {
  const [total, setTotal] = useState(0);
  
  useEffect(() => {
    setTotal(items.reduce((sum, item) => sum + item.price, 0));
  }, [items]); // Extra render for derived value
  
  return <div>Total: ${total}</div>;
}

// ✅ GOOD: Calculate directly
function Component({ items }) {
  const total = items.reduce((sum, item) => sum + item.price, 0);
  
  return <div>Total: ${total}</div>;
}

// If expensive:
const total = useMemo(
  () => items.reduce((sum, item) => sum + item.price, 0),
  [items]
);
```

---

## Interview Questions

### Junior Level

**Q1: What does useEffect do?**

✅ **Strong Answer**:
"useEffect lets you synchronize a React component with external systems like APIs, DOM, timers, or subscriptions.

It runs AFTER React renders and commits to the DOM, so it doesn't block the browser from painting. This makes it perfect for side effects that don't need to happen synchronously.

Three key parts:
1. **Effect function**: Runs after render
2. **Dependencies array**: Controls when effect runs
3. **Cleanup function**: Runs before next effect or on unmount

Example: Fetching data when a prop changes:
```jsx
useEffect(() => {
  fetchUser(userId).then(setUser);
}, [userId]); // Re-fetch when userId changes
```

In production, I use useEffect for:
- Data fetching
- Setting up subscriptions
- Manually changing the DOM
- Logging and analytics"

---

**Q2: What's the cleanup function in useEffect?**

✅ **Strong Answer**:
"The cleanup function is what you return from useEffect. It runs:
1. Before the effect runs again (if dependencies changed)
2. When the component unmounts

It's essential for preventing memory leaks and bugs.

Example without cleanup (BAD):
```jsx
useEffect(() => {
  const timer = setInterval(() => setCount(c => c + 1), 1000);
  // No cleanup - timer keeps running after unmount!
}, []);
```

With cleanup (GOOD):
```jsx
useEffect(() => {
  const timer = setInterval(() => setCount(c => c + 1), 1000);
  return () => clearInterval(timer); // Cleanup
}, []);
```

Common cleanup scenarios I handle in production:
- Clear timers/intervals
- Cancel API requests (AbortController)
- Unsubscribe from data streams
- Remove event listeners
- Close WebSocket connections

Missing cleanup is a top cause of memory leaks in React apps."

---

### Mid Level

**Q3: Explain the dependencies array. What happens with [], vs no array, vs [value]?**

✅ **Strong Answer**:
"The dependencies array controls when useEffect runs:

**No array**: Runs after every render
```jsx
useEffect(() => {
  console.log('Every render');
});
// Use case: Almost never (easy to create infinite loops)
```

**Empty array []**: Runs once on mount only
```jsx
useEffect(() => {
  console.log('Once on mount');
}, []);
// Use case: One-time setup (subscriptions, initial fetch)
```

**With values [a, b]**: Runs when any value changes
```jsx
useEffect(() => {
  console.log('When userId or status changes');
}, [userId, status]);
// Use case: Synchronize with specific values
```

**Critical rule**: Include ALL values from component scope used in the effect.

Example mistake:
```jsx
useEffect(() => {
  fetchUser(userId); // Uses userId
}, []); // Missing userId in deps!
```

If userId prop changes, effect doesn't run, you fetch wrong user.

**Object dependencies**:
Objects are compared by reference:
```jsx
// New object every render
useEffect(() => {}, [{ name: 'Alice' }]); // Runs every render!

// Solution: Destructure to primitives
const { name } = user;
useEffect(() => {}, [name]); // Only runs when name changes
```

In production, I use eslint-plugin-react-hooks to catch missing dependencies automatically."

---

**Q4: How would you fetch data when a prop changes, handling race conditions?**

✅ **Strong Answer**:
"The key challenge is race conditions - requests completing out of order.

**Problem:**
```jsx
useEffect(() => {
  fetchUser(userId).then(setUser);
}, [userId]);
// userId changes: 1 → 2
// Fetch 1 starts, fetch 2 starts
// Fetch 2 completes first: setUser(user2) ✅
// Fetch 1 completes later: setUser(user1) ❌
// Shows wrong user!
```

**Solution: AbortController**
```jsx
useEffect(() => {
  const abortController = new AbortController();
  
  fetchUser(userId, abortController.signal)
    .then(data => setUser(data))
    .catch(err => {
      if (err.name !== 'AbortError') {
        setError(err);
      }
    });
  
  return () => {
    abortController.abort(); // Cancels previous request
  };
}, [userId]);
```

When userId changes:
1. Cleanup runs, aborting previous fetch
2. New effect starts with new userId
3. Only most recent request can complete

**Alternative: Ignore flag**
```jsx
useEffect(() => {
  let ignore = false;
  
  fetchUser(userId).then(data => {
    if (!ignore) setUser(data);
  });
  
  return () => {
    ignore = true;
  };
}, [userId]);
```

In production dashboards handling rapid filters changes, AbortController reduced wasted network requests by 80%."

---

### Senior Level

**Q5: Explain React's effect timing and the difference between useEffect and useLayoutEffect. When would you use each?**

✅ **Strong Answer**:
"The key difference is timing relative to browser paint:

**useEffect**: Runs AFTER browser paint (asynchronous)
```
1. Render (React creates virtual DOM)
2. Commit (React updates real DOM)
3. Browser paints screen (user sees update)
4. useEffect runs
```

**useLayoutEffect**: Runs BEFORE browser paint (synchronous)
```
1. Render
2. Commit
3. useLayoutEffect runs (blocks painting)
4. Browser paints screen
```

**When to use useEffect** (99% of cases):
- Data fetching
- Subscriptions
- Analytics
- Anything that doesn't affect layout

**When to use useLayoutEffect**:
1. **Measuring DOM**: Getting element dimensions/position
```jsx
useLayoutEffect(() => {
  const rect = ref.current.getBoundingClientRect();
  setTooltipPosition(rect);
}, []);
// Must happen before paint to avoid flicker
```

2. **Preventing visual flicker**: Setting styles before paint
```jsx
useLayoutEffect(() => {
  ref.current.style.opacity = '0';
  // Then animate to opacity 1
}, []);
```

3. **Synchronous DOM updates**: Scrolling, focusing
```jsx
useLayoutEffect(() => {
  scrollRef.current.scrollTop = 0;
}, [pageChanged]);
```

**Real production example**:
Built a tooltip that positions itself to avoid viewport edges. First tried useEffect - tooltip flashed in wrong position then jumped. useLayoutEffect fixed it - position calculated before paint, no flicker.

**Warning**: useLayoutEffect blocks browser paint. Expensive operations here make UI feel janky. Always prefer useEffect unless you see visual problems."

---

**Q6: You have a component that fetches data, but you're seeing multiple unnecessary fetches. How do you debug and fix it?**

✅ **Strong Answer**:
"I'd follow this systematic approach:

**1. Add logging to see when/why effect runs**
```jsx
useEffect(() => {
  console.log('Effect running with:', { userId, filters, page });
  fetchData(userId, filters, page).then(setData);
}, [userId, filters, page]);
```

**2. Check React DevTools Profiler**
- See which props/state changed to trigger re-render
- Identify unnecessary re-renders from parent

**3. Common causes and fixes:**

**Cause A: Object dependencies**
```jsx
// Parent creates new object every render
<Component filters={{ status: 'active' }} />

// Fix: useMemo in parent or destructure in child
const { status } = filters;
useEffect(() => {}, [status]);
```

**Cause B: Function dependencies**
```jsx
// Parent creates new function every render
<Component onLoad={() => fetchData()} />

// Fix: useCallback in parent
const handleLoad = useCallback(() => fetchData(), []);
```

**Cause C: Excessive deps**
```jsx
useEffect(() => {
  fetchData(userId); // Only needs userId
}, [userId, filters, page]); // Too many deps

// Fix: Only include what's actually used
```

**4. Real debugging story:**

Dashboard component fetching data 10x per second. Investigation:
- Parent was passing `filters={{ ...queryParams }}` (new object every render)
- Query params updated from URL every 100ms (polling)
- Each param change created new filters object
- Effect ran on every new object

**Solution:**
```jsx
// Before
useEffect(() => {
  fetchData(filters);
}, [filters]);

// After: Destructure to primitives
const { status, search, page } = filters;
useEffect(() => {
  fetchData({ status, search, page });
}, [status, search, page]);
```

Reduced from 600 requests/minute to 1 request per actual filter change.

**Tools I use:**
- React DevTools Profiler (identify re-renders)
- Network tab (count requests)
- Console logging (debug effect runs)
- eslint-plugin-react-hooks (catch dep issues)"

---

## Practice Problems

### Problem 1: Fix the Memory Leak

Find and fix the memory leak:

```jsx
function ChatRoom({ roomId }) {
  const [messages, setMessages] = useState([]);
  
  useEffect(() => {
    const socket = io(`/rooms/${roomId}`);
    
    socket.on('message', (message) => {
      setMessages(prev => [...prev, message]);
    });
  }, [roomId]);
  
  return (
    <div>
      {messages.map(msg => <div key={msg.id}>{msg.text}</div>)}
    </div>
  );
}
```

**Hint**: What happens when roomId changes or component unmounts?

---

### Problem 2: Fix the Race Condition

This has a race condition. Fix it:

```jsx
function SearchResults({ query }) {
  const [results, setResults] = useState([]);
  
  useEffect(() => {
    if (!query) {
      setResults([]);
      return;
    }
    
    searchAPI(query).then(data => {
      setResults(data);
    });
  }, [query]);
  
  return (
    <ul>
      {results.map(result => <li key={result.id}>{result.title}</li>)}
    </ul>
  );
}
```

**Scenario**: User types "react" quickly, changing to "react hooks". Both searches start, "react hooks" completes first, then "react" completes and overwrites results.

---

### Problem 3: Optimize Unnecessary Fetches

This component fetches too often. Optimize it:

```jsx
function Dashboard({ userId, config }) {
  const [data, setData] = useState(null);
  
  useEffect(() => {
    fetchDashboard(userId, config).then(setData);
  }, [userId, config]);
  
  return <DashboardView data={data} />;
}

// Parent component
function App() {
  const [userId, setUserId] = useState(1);
  
  return (
    <Dashboard 
      userId={userId}
      config={{ theme: 'dark', language: 'en' }}
    />
  );
}
```

**Problem**: Fetches on every App render because `config` is a new object.

---

## Summary

✅ **useEffect synchronizes** React with external systems  
✅ **Think synchronization**, not lifecycle  
✅ **Runs after paint** (non-blocking)  
✅ **Cleanup function prevents** memory leaks  
✅ **Include all dependencies** from component scope  
✅ **Object/function deps need** useMemo/useCallback  
✅ **Race conditions need** abort controllers  
✅ **useLayoutEffect only for** DOM measurements/visual flicker  
✅ **Most common bug source** in React apps  

---

## Next Chapter

Continue to [Chapter 11: useContext - Beyond Props](./11-useContext.md)

---

**Chapter 10 Complete** ✅  
You now understand useEffect at a production engineer level.
