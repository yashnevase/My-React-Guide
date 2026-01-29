# Appendix B: Common Bugs Catalog

> "A comprehensive guide to common React bugs, their causes, and solutions. Learn to identify, debug, and prevent these issues."

---

## Table of Contents
- [State Management Bugs](#state-management-bugs)
- [Rendering Bugs](#rendering-bugs)
- [Performance Bugs](#performance-bugs)
- [Event Handling Bugs](#event-handling-bugs)
- [Lifecycle/Hooks Bugs](#lifecyclehooks-bugs)
- [Memory Leak Bugs](#memory-leak-bugs)
- [TypeScript Bugs](#typescript-bugs)
- [Testing Bugs](#testing-bugs)
- [Debugging Techniques](#debugging-techniques)

---

## State Management Bugs

### Bug #1: Stale State in Closures

```jsx
// ❌ Bug: Stale closure
function Counter() {
  const [count, setCount] = useState(0);
  
  useEffect(() => {
    const timer = setInterval(() => {
      // This always uses initial count (0)!
      setCount(count + 1);
    }, 1000);
    
    return () => clearInterval(timer);
  }, []); // Empty dependency array!
  
  return <div>Count: {count}</div>;
}

// ✅ Solution: Use functional updates
function Counter() {
  const [count, setCount] = useState(0);
  
  useEffect(() => {
    const timer = setInterval(() => {
      // Gets latest state
      setCount(c => c + 1);
    }, 1000);
    
    return () => clearInterval(timer);
  }, []);
  
  return <div>Count: {count}</div>;
}

// ✅ Alternative: Add state to dependencies
function Counter() {
  const [count, setCount] = useState(0);
  
  useEffect(() => {
    const timer = setInterval(() => {
      setCount(count + 1);
    }, 1000);
    
    return () => clearInterval(timer);
  }, [count]); // Re-create timer when count changes
  
  return <div>Count: {count}</div>;
}
```

---

### Bug #2: Direct State Mutation

```jsx
// ❌ Bug: Direct mutation
function TodoList() {
  const [todos, setTodos] = useState([
    { id: 1, text: 'Learn React', completed: false }
  ]);
  
  const toggleTodo = (id) => {
    const todo = todos.find(t => t.id === id);
    if (todo) {
      todo.completed = !todo.completed; // Direct mutation!
      setTodos(todos); // Won't trigger re-render
    }
  };
  
  return (
    <ul>
      {todos.map(todo => (
        <li key={todo.id}>
          <span 
            style={{ textDecoration: todo.completed ? 'line-through' : 'none' }}
            onClick={() => toggleTodo(todo.id)}
          >
            {todo.text}
          </span>
        </li>
      ))}
    </ul>
  );
}

// ✅ Solution: Immutable updates
function TodoList() {
  const [todos, setTodos] = useState([
    { id: 1, text: 'Learn React', completed: false }
  ]);
  
  const toggleTodo = (id) => {
    setTodos(todos.map(todo =>
      todo.id === id ? { ...todo, completed: !todo.completed } : todo
    ));
  };
  
  return (
    <ul>
      {todos.map(todo => (
        <li key={todo.id}>
          <span 
            style={{ textDecoration: todo.completed ? 'line-through' : 'none' }}
            onClick={() => toggleTodo(todo.id)}
          >
            {todo.text}
          </span>
        </li>
      ))}
    </ul>
  );
}

// ✅ For complex objects, use Immer
import { produce } from 'immer';

const toggleTodo = produce((draft, id) => {
  const todo = draft.find(t => t.id === id);
  if (todo) {
    todo.completed = !todo.completed;
  }
});

// Usage
setTodos(toggleTodo(todos, id));
```

---

### Bug #3: State Update Not Reflecting Immediately

```jsx
// ❌ Bug: Assuming immediate state update
function Form() {
  const [email, setEmail] = useState('');
  const [errors, setErrors] = useState({});
  
  const handleSubmit = () => {
    setErrors({}); // Clear errors
    
    if (!email) {
      setErrors({ email: 'Email is required' }); // This won't be available immediately
    }
    
    // This will still have old errors!
    if (Object.keys(errors).length === 0) {
      submitForm();
    }
  };
  
  return (
    <div>
      <input value={email} onChange={(e) => setEmail(e.target.value)} />
      {errors.email && <span>{errors.email}</span>}
      <button onClick={handleSubmit}>Submit</button>
    </div>
  );
}

// ✅ Solution: Use local variable or useEffect
function Form() {
  const [email, setEmail] = useState('');
  const [errors, setErrors] = useState({});
  
  const handleSubmit = () => {
    const newErrors = {};
    
    if (!email) {
      newErrors.email = 'Email is required';
    }
    
    setErrors(newErrors);
    
    // Use local variable
    if (Object.keys(newErrors).length === 0) {
      submitForm();
    }
  };
  
  return (
    <div>
      <input value={email} onChange={(e) => setEmail(e.target.value)} />
      {errors.email && <span>{errors.email}</span>}
      <button onClick={handleSubmit}>Submit</button>
    </div>
  );
}
```

---

## Rendering Bugs

### Bug #4: Missing Keys in Lists

```jsx
// ❌ Bug: No keys or using index as key
function UserList({ users }) {
  return (
    <ul>
      {users.map((user, index) => (
        <li key={index}> {/* Using index as key! */}
          <input type="text" defaultValue={user.name} />
          {user.name}
        </li>
      ))}
    </ul>
  );
}

// Problem: When list reorders, inputs maintain wrong state

// ✅ Solution: Use stable, unique keys
function UserList({ users }) {
  return (
    <ul>
      {users.map(user => (
        <li key={user.id}> {/* Unique ID */}
          <input type="text" defaultValue={user.name} />
          {user.name}
        </li>
      ))}
    </ul>
  );
}

// ✅ For lists without unique IDs, use composite keys
function ProcessList({ processes }) {
  return (
    <ul>
      {processes.map(process => (
        <li key={`${process.type}-${process.timestamp}`}>
          {process.name}
        </li>
      ))}
    </ul>
  );
}
```

---

### Bug #5: Conditional Rendering with && Operator

```jsx
// ❌ Bug: Rendering 0 when value is falsy
function ItemCount({ count }) {
  return (
    <div>
      {count && <span>You have {count} items</span>}
    </div>
  );
}

// When count is 0, renders "0" instead of nothing

// ✅ Solution: Explicit comparison
function ItemCount({ count }) {
  return (
    <div>
      {count > 0 && <span>You have {count} items</span>}
    </div>
  );
}

// ✅ Or use ternary operator
function ItemCount({ count }) {
  return (
    <div>
      {count ? <span>You have {count} items</span> : null}
    </div>
  );
}
```

---

### Bug #6: Inline Functions Breaking memoization

```jsx
// ❌ Bug: Inline function causes re-render every time
const ExpensiveComponent = React.memo(({ data, onClick }) => {
  return (
    <div>
      {data.map(item => (
        <Item 
          key={item.id} 
          item={item}
          onClick={() => onClick(item.id)} // New function every render!
        />
      ))}
    </div>
  );
});

// ✅ Solution: Use useCallback
const ExpensiveComponent = React.memo(({ data, onClick }) => {
  const handleClick = useCallback((id) => {
    onClick(id);
  }, [onClick]);
  
  return (
    <div>
      {data.map(item => (
        <Item 
          key={item.id} 
          item={item}
          onClick={() => handleClick(item.id)} // Still new function!
        />
      ))}
    </div>
  );
});

// ✅ Better: Pass data and let child handle click
const ExpensiveComponent = React.memo(({ data, onClick }) => {
  return (
    <div>
      {data.map(item => (
        <Item 
          key={item.id} 
          item={item}
          onClick={onClick} // Pass the function directly
          itemId={item.id}
        />
      ))}
    </div>
  );
});

// Item component
const Item = React.memo(({ item, onClick, itemId }) => {
  const handleClick = () => onClick(itemId);
  
  return (
    <div onClick={handleClick}>
      {item.name}
    </div>
  );
});
```

---

## Performance Bugs

### Bug #7: Unnecessary Re-renders

```jsx
// ❌ Bug: Parent state causes all children to re-render
function Parent() {
  const [count, setCount] = useState(0);
  
  return (
    <div>
      <button onClick={() => setCount(c => c + 1)}>
        Count: {count}
      </button>
      {Array.from({ length: 1000 }).map((_, i) => (
        <Child key={i} index={i} />
      ))}
    </div>
  );
}

const Child = ({ index }) => {
  console.log(`Rendering child ${index}`); // Logs on every count change!
  return <div>Child {index}</div>;
};

// ✅ Solution: Memoize children
const Child = React.memo(({ index }) => {
  console.log(`Rendering child ${index}`); // Only logs on mount
  return <div>Child {index}</div>;
});

// ✅ Or extract to separate component
const ChildrenList = memo(() => {
  return (
    <>
      {Array.from({ length: 1000 }).map((_, i) => (
        <Child key={i} index={i} />
      ))}
    </>
  );
});

function Parent() {
  const [count, setCount] = useState(0);
  
  return (
    <div>
      <button onClick={() => setCount(c => c + 1)}>
        Count: {count}
      </button>
      <ChildrenList />
    </div>
  );
}
```

---

### Bug #8: Inefficient List Rendering

```jsx
// ❌ Bug: Rendering all items at once
function HugeList({ items }) {
  return (
    <div style={{ height: '400px', overflow: 'auto' }}>
      {items.map(item => (
        <div key={item.id} style={{ height: '50px' }}>
          {item.content}
        </div>
      ))}
    </div>
  );
}

// With 10,000 items, this creates 10,000 DOM nodes!

// ✅ Solution: Virtual scrolling
import { FixedSizeList as List } from 'react-window';

function HugeList({ items }) {
  const Row = ({ index, style }) => (
    <div style={style}>
      {items[index].content}
    </div>
  );
  
  return (
    <List
      height={400}
      itemCount={items.length}
      itemSize={50}
      width="100%"
    >
      {Row}
    </List>
  );
}

// ✅ Custom virtual scroll implementation
function VirtualList({ items, itemHeight, containerHeight }) {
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
      <div style={{ height: items.length * itemHeight, position: 'relative' }}>
        {visibleItems.map((item, index) => (
          <div
            key={visibleStart + index}
            style={{
              position: 'absolute',
              top: (visibleStart + index) * itemHeight,
              height: itemHeight,
              width: '100%'
            }}
          >
            {item.content}
          </div>
        ))}
      </div>
    </div>
  );
}
```

---

## Event Handling Bugs

### Bug #9: Event Listeners Not Cleaned Up

```jsx
// ❌ Bug: Memory leak from unremoved listeners
function WindowSizeComponent() {
  const [size, setSize] = useState({ width: 0, height: 0 });
  
  useEffect(() => {
    const handleResize = () => {
      setSize({
        width: window.innerWidth,
        height: window.innerHeight
      });
    };
    
    window.addEventListener('resize', handleResize);
    // Missing cleanup!
  }, []);
  
  return <div>Window: {size.width} x {size.height}</div>;
}

// ✅ Solution: Return cleanup function
function WindowSizeComponent() {
  const [size, setSize] = useState({ width: 0, height: 0 });
  
  useEffect(() => {
    const handleResize = () => {
      setSize({
        width: window.innerWidth,
        height: window.innerHeight
      });
    };
    
    window.addEventListener('resize', handleResize);
    
    return () => {
      window.removeEventListener('resize', handleResize);
    };
  }, []);
  
  return <div>Window: {size.width} x {size.height}</div>;
}

// ✅ Custom hook for reusable logic
function useWindowSize() {
  const [size, setSize] = useState({ width: 0, height: 0 });
  
  useEffect(() => {
    const handleResize = () => {
      setSize({
        width: window.innerWidth,
        height: window.innerHeight
      });
    };
    
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);
  
  return size;
}
```

---

### Bug #10: Synthetic Event Pooling (React < 17)

```jsx
// ❌ Bug: Asynchronous access to synthetic event
function Form() {
  const [value, setValue] = useState('');
  
  const handleChange = (e) => {
    setValue(e.target.value);
    
    setTimeout(() => {
      // In React < 17, this throws "Cannot read property 'value' of null"
      console.log('Value:', e.target.value);
    }, 100);
  };
  
  return <input onChange={handleChange} value={value} />;
}

// ✅ Solution: Persist the event
function Form() {
  const [value, setValue] = useState('');
  
  const handleChange = (e) => {
    e.persist(); // Remove event from pool
    setValue(e.target.value);
    
    setTimeout(() => {
      console.log('Value:', e.target.value);
    }, 100);
  };
  
  return <input onChange={handleChange} value={value} />;
}

// ✅ Alternative: Extract value immediately
function Form() {
  const [value, setValue] = useState('');
  
  const handleChange = (e) => {
    const newValue = e.target.value;
    setValue(newValue);
    
    setTimeout(() => {
      console.log('Value:', newValue);
    }, 100);
  };
  
  return <input onChange={handleChange} value={value} />;
}

// Note: React 17+ removed event pooling, so this is no longer an issue
```

---

## Lifecycle/Hooks Bugs

### Bug #11: Missing Dependencies in useEffect

```jsx
// ❌ Bug: Missing dependencies causing stale data
function UserProfile({ userId }) {
  const [user, setUser] = useState(null);
  
  useEffect(() => {
    fetchUser(userId).then(setUser);
  }, []); // Missing userId!
  
  // When userId changes, component still shows old user
  
  return <div>{user?.name}</div>;
}

// ✅ Solution: Include all dependencies
function UserProfile({ userId }) {
  const [user, setUser] = useState(null);
  
  useEffect(() => {
    fetchUser(userId).then(setUser);
  }, [userId]); // Include userId
  
  return <div>{user?.name}</div>;
}

// ✅ For functions, use useCallback or include inline
function UserProfile({ userId }) {
  const [user, setUser] = useState(null);
  
  const fetchUserData = useCallback(() => {
    fetchUser(userId).then(setUser);
  }, [userId]);
  
  useEffect(() => {
    fetchUserData();
  }, [fetchUserData]);
  
  return <div>{user?.name}</div>;
}
```

---

### Bug #12: Infinite Loop in useEffect

```jsx
// ❌ Bug: Infinite loop
function Component() {
  const [data, setData] = useState([]);
  
  useEffect(() => {
    fetchData().then(setData);
  }, [data]); // Including data causes infinite loop!
  
  return <div>{data.length} items</div>;
}

// ✅ Solution: Only include dependencies that effect changes
function Component() {
  const [data, setData] = useState([]);
  
  useEffect(() => {
    fetchData().then(setData);
  }, []); // Empty array for once
  
  return <div>{data.length} items</div>;
}

// ✅ If you need to re-fetch based on some condition
function Component({ refreshKey }) {
  const [data, setData] = useState([]);
  
  useEffect(() => {
    fetchData().then(setData);
  }, [refreshKey]); // Re-fetch when refreshKey changes
  
  return <div>{data.length} items</div>;
}
```

---

### Bug #13: useEffect Running Twice in Strict Mode

```jsx
// ❌ Bug: Side effect runs twice in development
function Component() {
  useEffect(() => {
    setupSubscription(); // Runs twice!
    return () => cleanupSubscription();
  }, []);
  
  return <div>Content</div>;
}

// ✅ Solution: Make effect idempotent
function Component() {
  useEffect(() => {
    const subscription = setupSubscription();
    
    return () => {
      subscription.unsubscribe();
    };
  }, []);
  
  return <div>Content</div>;
}

// ✅ For one-time setup, use ref to track
function Component() {
  const hasRun = useRef(false);
  
  useEffect(() => {
    if (!hasRun.current) {
      hasRun.current = true;
      setupOneTimeThing();
    }
  }, []);
  
  return <div>Content</div>;
}
```

---

## Memory Leak Bugs

### Bug #14: Subscriptions Not Cleaned Up

```jsx
// ❌ Bug: WebSocket not closed
function ChatComponent() {
  const [messages, setMessages] = useState([]);
  
  useEffect(() => {
    const ws = new WebSocket('ws://localhost:8080');
    
    ws.onmessage = (event) => {
      setMessages(prev => [...prev, JSON.parse(event.data)]);
    };
    
    // No cleanup - WebSocket stays open!
  }, []);
  
  return (
    <div>
      {messages.map(msg => <div key={msg.id}>{msg.text}</div>)}
    </div>
  );
}

// ✅ Solution: Close WebSocket on unmount
function ChatComponent() {
  const [messages, setMessages] = useState([]);
  
  useEffect(() => {
    const ws = new WebSocket('ws://localhost:8080');
    
    ws.onmessage = (event) => {
      setMessages(prev => [...prev, JSON.parse(event.data)]);
    };
    
    return () => {
      ws.close();
    };
  }, []);
  
  return (
    <div>
      {messages.map(msg => <div key={msg.id}>{msg.text}</div>)}
    </div>
  );
}

// ✅ Custom hook for WebSocket
function useWebSocket(url) {
  const [socket, setSocket] = useState(null);
  
  useEffect(() => {
    const ws = new WebSocket(url);
    setSocket(ws);
    
    return () => {
      ws.close();
    };
  }, [url]);
  
  return socket;
}
```

---

### Bug #15: Async Operations After Unmount

```jsx
// ❌ Bug: setState after unmount
function DataComponent({ id }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  
  useEffect(() => {
    fetchData(id).then(result => {
      setData(result);
      setLoading(false); // Warning if component unmounted!
    });
  }, [id]);
  
  if (loading) return <div>Loading...</div>;
  return <div>{data.name}</div>;
}

// ✅ Solution: Track mounted state
function DataComponent({ id }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const mountedRef = useRef(true);
  
  useEffect(() => {
    mountedRef.current = true;
    
    fetchData(id).then(result => {
      if (mountedRef.current) {
        setData(result);
        setLoading(false);
      }
    });
    
    return () => {
      mountedRef.current = false;
    };
  }, [id]);
  
  if (loading) return <div>Loading...</div>;
  return <div>{data.name}</div>;
}

// ✅ Better: Use AbortController
function DataComponent({ id }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  
  useEffect(() => {
    const abortController = new AbortController();
    
    fetchData(id, { signal: abortController.signal })
      .then(result => {
        setData(result);
        setLoading(false);
      })
      .catch(error => {
        if (error.name !== 'AbortError') {
          console.error('Fetch failed:', error);
        }
      });
    
    return () => {
      abortController.abort();
    };
  }, [id]);
  
  if (loading) return <div>Loading...</div>;
  return <div>{data.name}</div>;
}
```

---

## TypeScript Bugs

### Bug #16: Incorrect Generic Types

```typescript
// ❌ Bug: Generic type not properly constrained
interface ApiResponse<T> {
  data: T;
  status: number;
}

function fetchUser(id: string): Promise<ApiResponse> {
  // Error: Generic type requires argument
  return fetch(`/api/users/${id}`).then(res => res.json());
}

// ✅ Solution: Specify generic type
function fetchUser(id: string): Promise<ApiResponse<User>> {
  return fetch(`/api/users/${id}`).then(res => res.json());
}

// ✅ Or make function generic
function fetch<T>(url: string): Promise<ApiResponse<T>> {
  return fetch(url).then(res => res.json());
}

// Usage
const userResponse = await fetch<User>('/api/users/1');
```

---

### Bug #17: Type Assertion Over Type Guard

```typescript
// ❌ Bug: Using type assertion instead of type guard
function processValue(value: unknown) {
  const user = value as User; // Unsafe!
  console.log(user.name); // Runtime error if not User
}

// ✅ Solution: Use type guard
function processValue(value: unknown) {
  if (isUser(value)) {
    console.log(value.name); // Safe!
  }
}

function isUser(value: unknown): value is User {
  return (
    typeof value === 'object' &&
    value !== null &&
    'name' in value &&
    'email' in value
  );
}

// ✅ Or use discriminated unions
type LoadingState = { type: 'loading' };
type SuccessState = { type: 'success'; data: any };
type ErrorState = { type: 'error'; error: Error };

type State = LoadingState | SuccessState | ErrorState;

function processState(state: State) {
  switch (state.type) {
    case 'loading':
      console.log('Loading...');
      break;
    case 'success':
      console.log('Data:', state.data); // TypeScript knows data exists
      break;
    case 'error':
      console.log('Error:', state.error.message);
      break;
  }
}
```

---

## Testing Bugs

### Bug #18: Testing Asynchronous State Updates

```jsx
// ❌ Bug: Not waiting for state update
function Counter() {
  const [count, setCount] = useState(0);
  
  const increment = () => {
    setCount(count + 1);
  };
  
  return <button onClick={increment}>{count}</button>;
}

// Test
test('increments count', () => {
  render(<Counter />);
  
  const button = screen.getByRole('button');
  fireEvent.click(button);
  
  expect(button).toHaveTextContent('1'); // Fails - state not updated yet!
});

// ✅ Solution: Use waitFor or async
test('increments count', async () => {
  render(<Counter />);
  
  const button = screen.getByRole('button');
  fireEvent.click(button);
  
  await waitFor(() => {
    expect(button).toHaveTextContent('1');
  });
});

// ✅ Or use act
import { act } from 'react-dom/test-utils';

test('increments count', () => {
  render(<Counter />);
  
  const button = screen.getByRole('button');
  
  act(() => {
    fireEvent.click(button);
  });
  
  expect(button).toHaveTextContent('1');
});
```

---

### Bug #19: Mocking Implementation Details

```jsx
// ❌ Bug: Testing implementation details
function UserComponent({ user }) {
  const [expanded, setExpanded] = useState(false);
  
  return (
    <div>
      <h1>{user.name}</h1>
      <button 
        className="expand-button"
        onClick={() => setExpanded(!expanded)}
      >
        {expanded ? 'Collapse' : 'Expand'}
      </button>
      {expanded && <p>{user.bio}</p>}
    </div>
  );
}

// Test
test('expands when clicked', () => {
  render(<UserComponent user={mockUser} />);
  
  const button = screen.getByText('Expand');
  fireEvent.click(button);
  
  // Bad - testing class name
  expect(button).toHaveClass('expanded');
  
  // Bad - testing state
  expect(button.textContent).toBe('Collapse');
});

// ✅ Solution: Test behavior, not implementation
test('shows bio when expanded', () => {
  render(<UserComponent user={mockUser} />);
  
  // Initially bio is not visible
  expect(screen.queryByText(mockUser.bio)).not.toBeInTheDocument();
  
  // Click expand button
  fireEvent.click(screen.getByText('Expand'));
  
  // Bio is now visible
  expect(screen.getByText(mockUser.bio)).toBeInTheDocument();
});
```

---

## Debugging Techniques

### 1. React DevTools Profiler

```jsx
// Use Profiler to identify performance issues
import { Profiler } from 'react';

function onRenderCallback(id, phase, actualDuration) {
  console.log('Component:', id);
  console.log('Phase:', phase);
  console.log('Duration:', actualDuration);
}

function App() {
  return (
    <Profiler id="App" onRender={onRenderCallback}>
      <MyComponent />
    </Profiler>
  );
}
```

### 2. Error Boundaries for Debugging

```jsx
class DebugErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { error: null, errorInfo: null };
  }
  
  componentDidCatch(error, errorInfo) {
    this.setState({
      error: error,
      errorInfo: errorInfo
    });
    
    // Log error details
    console.error('Error caught by boundary:', error, errorInfo);
  }
  
  render() {
    if (this.state.error) {
      return (
        <details style={{ whiteSpace: 'pre-wrap' }}>
          <summary>Error details</summary>
          {this.state.error.toString()}
          <br />
          {this.state.errorInfo.componentStack}
        </details>
      );
    }
    
    return this.props.children;
  }
}
```

### 3. Custom Debug Hook

```jsx
function useDebug(value, label) {
  useEffect(() => {
    if (process.env.NODE_ENV === 'development') {
      console.log(`${label}:`, value);
    }
  }, [value, label]);
  
  return value;
}

// Usage
const [count, setCount] = useState(0);
useDebug(count, 'Count');
```

### 4. Performance Monitoring

```jsx
function useRenderCount() {
  const count = useRef(0);
  useEffect(() => {
    count.current++;
    console.log(`Rendered ${count.current} times`);
  });
  return count.current;
}

// Usage
function MyComponent() {
  const renderCount = useRenderCount();
  return <div>Rendered {renderCount} times</div>;
}
```

---

## Summary

✅ **State Management** - Stale closures, mutations, async updates  
✅ **Rendering** - Missing keys, conditional rendering, memoization  
✅ **Performance** - Unnecessary re-renders, large lists  
✅ **Events** - Listener cleanup, synthetic events  
✅ **Hooks** - Dependencies, infinite loops, strict mode  
✅ **Memory Leaks** - Subscriptions, async operations  
✅ **TypeScript** - Generics, type guards  
✅ **Testing** - Async updates, implementation details  

---

**Appendix B Complete** ✅  
You now have a comprehensive catalog of common React bugs and their solutions.
