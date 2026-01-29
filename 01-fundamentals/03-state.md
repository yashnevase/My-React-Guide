# Chapter 3: State - The Heart of React

> "State is what makes React 'reactive'. Understanding state deeply separates juniors from seniors."

---

## Table of Contents
- [What Is State Really?](#what-is-state-really)
- [useState Internals](#usestate-internals)
- [Class Component State](#class-component-state)
- [Immutable Updates](#immutable-updates)
- [State Colocation](#state-colocation)
- [State Normalization](#state-normalization)
- [Common State Patterns](#common-state-patterns)
- [State Anti-patterns](#state-anti-patterns)
- [Production Bugs](#production-bugs)
- [Performance Implications](#performance-implications)
- [Interview Questions](#interview-questions)
- [Practice Problems](#practice-problems)

---

## What Is State Really?

### Academic Answer (Junior)
"State is data that changes over time."

### Production Answer (Senior)

**State is:**
1. **Component memory** that persists between renders
2. **The trigger for re-renders** - changing state schedules re-render
3. **Isolated per component instance** - each component has its own state
4. **Asynchronously updated** - setState doesn't update immediately
5. **The source of truth** for UI representation

**Critical Insight**: State is the ONLY way to make React components interactive. No state = static component.

---

## useState Internals

### How useState Works

```jsx
function Counter() {
  const [count, setCount] = useState(0);
  
  console.log('Component rendered, count:', count);
  
  return (
    <div>
      <p>Count: {count}</p>
      <button onClick={() => setCount(count + 1)}>Increment</button>
    </div>
  );
}
```

**What happens when you call useState(0)?**

1. **First render (mount)**:
   - React creates a fiber node for this component
   - `useState(0)` creates a hook object: `{ state: 0, queue: [] }`
   - Stores hook in fiber's memoizedState linked list
   - Returns `[0, dispatch]`

2. **When you call setCount(1)**:
   - Queues an update: `{ action: 1, next: null }`
   - Schedules re-render (async)
   - Component function runs again

3. **Second render (update)**:
   - React walks fiber's hook list
   - Processes queued updates: `state = 1`
   - Returns `[1, dispatch]` (same dispatch function!)

**Key Insights:**
- State is stored in React's fiber tree, NOT in your component
- Your component is a pure function - no instance memory
- Each render, `useState` retrieves state from fiber
- `setState` function identity is stable across renders

---

### useState Rules

```jsx
function Example() {
  // ✅ CORRECT: Top level, unconditional
  const [count, setCount] = useState(0);
  const [name, setName] = useState('Alice');
  
  // ❌ WRONG: Conditional
  if (someCondition) {
    const [value, setValue] = useState(0); // 🚨 Hook rule violation!
  }
  
  // ❌ WRONG: Inside loop
  for (let i = 0; i < 5; i++) {
    const [item, setItem] = useState(i); // 🚨 Hook rule violation!
  }
  
  // ❌ WRONG: After early return
  if (loading) return <Spinner />;
  const [data, setData] = useState(null); // 🚨 Hook rule violation!
  
  return <div>{count}</div>;
}
```

**Why these rules?**

React relies on **call order** to match hooks between renders:

```jsx
// First render: React creates list [hook1, hook2, hook3]
const [count, setCount] = useState(0);      // hook1
const [name, setName] = useState('Alice');  // hook2
const [active, setActive] = useState(false);// hook3

// Second render: React reads same list positions
const [count, setCount] = useState(0);      // Reads hook1
const [name, setName] = useState('Alice');  // Reads hook2
const [active, setActive] = useState(false);// Reads hook3
```

If you conditionally call hooks, order changes, React reads wrong hook → bugs.

---

### State Updates Are Asynchronous

```jsx
function Counter() {
  const [count, setCount] = useState(0);
  
  const handleClick = () => {
    setCount(count + 1);
    console.log(count); // 🚨 Still 0! Not updated yet
    
    // Multiple updates in same event:
    setCount(count + 1); // Sets to 1
    setCount(count + 1); // Sets to 1 again (count is still 0)
    setCount(count + 1); // Sets to 1 again (count is still 0)
    // Result: count becomes 1, not 3!
  };
  
  return <button onClick={handleClick}>Count: {count}</button>;
}
```

**Why?** React batches state updates for performance. All `setCount` calls in the same event handler are batched into one re-render.

---

### Functional Updates (Critical Pattern)

```jsx
function Counter() {
  const [count, setCount] = useState(0);
  
  const handleClick = () => {
    // ✅ CORRECT: Functional updates
    setCount(prevCount => prevCount + 1); // Adds 1
    setCount(prevCount => prevCount + 1); // Adds 1 to previous
    setCount(prevCount => prevCount + 1); // Adds 1 to previous
    // Result: count becomes 3 ✅
  };
  
  return <button onClick={handleClick}>Count: {count}</button>;
}
```

**When to use functional updates:**
- When new state depends on previous state
- When updating state in async callbacks (closures)
- When multiple updates happen in sequence

**Production pattern:**
```jsx
// ❌ Bad: Stale closure
useEffect(() => {
  const timer = setInterval(() => {
    setCount(count + 1); // count is stale (captured at useEffect run)
  }, 1000);
  return () => clearInterval(timer);
}, []); // Empty deps - count from first render

// ✅ Good: Always current
useEffect(() => {
  const timer = setInterval(() => {
    setCount(prevCount => prevCount + 1); // Always has latest
  }, 1000);
  return () => clearInterval(timer);
}, []);
```

---

## Class Component State

### setState in Classes

```jsx
class Counter extends React.Component {
  constructor(props) {
    super(props);
    this.state = {
      count: 0,
      name: 'Counter'
    };
  }
  
  // Object update
  incrementA = () => {
    this.setState({ count: this.state.count + 1 });
  };
  
  // Functional update
  incrementB = () => {
    this.setState(prevState => ({
      count: prevState.count + 1
    }));
  };
  
  // Multiple updates
  incrementThree = () => {
    // ❌ Same issue as hooks - only increments by 1
    this.setState({ count: this.state.count + 1 });
    this.setState({ count: this.state.count + 1 });
    this.setState({ count: this.state.count + 1 });
    
    // ✅ Correct - increments by 3
    this.setState(prev => ({ count: prev.count + 1 }));
    this.setState(prev => ({ count: prev.count + 1 }));
    this.setState(prev => ({ count: prev.count + 1 }));
  };
  
  // setState callback (runs after update)
  incrementWithCallback = () => {
    this.setState(
      { count: this.state.count + 1 },
      () => {
        console.log('Updated:', this.state.count); // Now it's updated
      }
    );
  };
  
  render() {
    return (
      <div>
        <p>Count: {this.state.count}</p>
        <button onClick={this.incrementB}>Increment</button>
      </div>
    );
  }
}
```

**Key Differences from useState:**
- `setState` merges objects (shallow merge)
- `useState` replaces state completely
- Class state is one object, hooks can have multiple state variables

```jsx
// Class: setState merges
this.state = { count: 0, name: 'Alice' };
this.setState({ count: 1 });
// Result: { count: 1, name: 'Alice' } ✅ name preserved

// Hooks: useState replaces
const [state, setState] = useState({ count: 0, name: 'Alice' });
setState({ count: 1 });
// Result: { count: 1 } ❌ name lost!

// Fix: Manual merge
setState(prev => ({ ...prev, count: 1 }));
// Result: { count: 1, name: 'Alice' } ✅
```

---

## Immutable Updates

**React Golden Rule**: Never mutate state directly.

### Why Immutability Matters

```jsx
function TodoList() {
  const [todos, setTodos] = useState([
    { id: 1, text: 'Learn React', done: false }
  ]);
  
  // ❌ WRONG: Direct mutation
  const toggleTodoWrong = (id) => {
    const todo = todos.find(t => t.id === id);
    todo.done = !todo.done; // Mutation!
    setTodos(todos); // Same reference - React doesn't re-render!
  };
  
  // ✅ CORRECT: Immutable update
  const toggleTodoRight = (id) => {
    setTodos(prevTodos =>
      prevTodos.map(todo =>
        todo.id === id
          ? { ...todo, done: !todo.done } // New object
          : todo
      )
    );
  };
  
  return (
    <ul>
      {todos.map(todo => (
        <li key={todo.id}>
          <input
            type="checkbox"
            checked={todo.done}
            onChange={() => toggleTodoRight(todo.id)}
          />
          {todo.text}
        </li>
      ))}
    </ul>
  );
}
```

---

### Immutable Update Patterns

#### Arrays

```jsx
const [items, setItems] = useState([1, 2, 3]);

// Add to end
setItems(prev => [...prev, 4]);
setItems(prev => prev.concat(4));

// Add to start
setItems(prev => [0, ...prev]);

// Remove by index
setItems(prev => prev.filter((_, i) => i !== indexToRemove));

// Remove by value
setItems(prev => prev.filter(item => item !== valueToRemove));

// Update by index
setItems(prev => prev.map((item, i) => 
  i === indexToUpdate ? newValue : item
));

// Insert at index
setItems(prev => [
  ...prev.slice(0, index),
  newItem,
  ...prev.slice(index)
]);

// Sort (creates new array)
setItems(prev => [...prev].sort((a, b) => a - b));

// Reverse
setItems(prev => [...prev].reverse());
```

---

#### Objects

```jsx
const [user, setUser] = useState({
  name: 'Alice',
  age: 30,
  address: {
    city: 'NYC',
    zip: '10001'
  }
});

// Update top-level property
setUser(prev => ({ ...prev, age: 31 }));

// Update nested property (careful!)
setUser(prev => ({
  ...prev,
  address: {
    ...prev.address,
    city: 'LA'
  }
}));

// Update multiple properties
setUser(prev => ({
  ...prev,
  age: 31,
  name: 'Alice Smith'
}));
```

---

#### Complex Nested State

```jsx
const [state, setState] = useState({
  users: [
    {
      id: 1,
      name: 'Alice',
      todos: [
        { id: 1, text: 'Task 1', done: false },
        { id: 2, text: 'Task 2', done: true }
      ]
    }
  ]
});

// Toggle a specific todo for a specific user
const toggleTodo = (userId, todoId) => {
  setState(prev => ({
    ...prev,
    users: prev.users.map(user =>
      user.id === userId
        ? {
            ...user,
            todos: user.todos.map(todo =>
              todo.id === todoId
                ? { ...todo, done: !todo.done }
                : todo
            )
          }
        : user
    )
  }));
};
```

**Problem**: Nested updates are hard to read and error-prone.

**Solutions**:
1. **Flatten state** (state normalization)
2. **Use useReducer** for complex updates
3. **Use Immer library** for mutable-style syntax

---

### Using Immer for Simpler Updates

```jsx
import { useImmer } from 'use-immer';

function TodoApp() {
  const [state, setState] = useImmer({
    users: [
      {
        id: 1,
        name: 'Alice',
        todos: [
          { id: 1, text: 'Task 1', done: false }
        ]
      }
    ]
  });
  
  // ✅ Write "mutations", Immer makes them immutable
  const toggleTodo = (userId, todoId) => {
    setState(draft => {
      const user = draft.users.find(u => u.id === userId);
      const todo = user.todos.find(t => t.id === todoId);
      todo.done = !todo.done; // Looks like mutation, but creates new state!
    });
  };
  
  return (/* ... */);
}
```

---

## State Colocation

**Principle**: Keep state as close as possible to where it's used.

### Anti-pattern: Lifting State Too High

```jsx
// ❌ Bad: State in App even though only Sidebar uses it
function App() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  
  return (
    <div>
      <Header />  {/* Doesn't use sidebarOpen */}
      <MainContent />  {/* Doesn't use sidebarOpen */}
      <Sidebar isOpen={sidebarOpen} onToggle={setSidebarOpen} />
      <Footer />  {/* Doesn't use sidebarOpen */}
    </div>
  );
}

// Every time sidebar toggles, entire App re-renders (Header, MainContent, Footer)
```

---

### Better: Colocate State

```jsx
// ✅ Good: State in Sidebar component
function App() {
  return (
    <div>
      <Header />
      <MainContent />
      <Sidebar />  {/* Manages its own state */}
      <Footer />
    </div>
  );
}

function Sidebar() {
  const [isOpen, setIsOpen] = useState(false);
  
  return (
    <aside className={isOpen ? 'open' : 'closed'}>
      <button onClick={() => setIsOpen(!isOpen)}>Toggle</button>
      {/* ... */}
    </aside>
  );
}

// Now only Sidebar re-renders when toggled
```

**When to lift state up:**
- Multiple components need to share it
- Parent needs to orchestrate child behavior
- State needs to survive component unmount

**Otherwise:** Keep it local!

---

## State Normalization

**Problem**: Nested, duplicated data structures

```jsx
// ❌ Bad: Denormalized state
const [state, setState] = useState({
  posts: [
    {
      id: 1,
      title: 'Post 1',
      author: { id: 1, name: 'Alice', avatar: 'alice.jpg' },
      comments: [
        {
          id: 1,
          text: 'Great!',
          author: { id: 2, name: 'Bob', avatar: 'bob.jpg' }
        }
      ]
    },
    {
      id: 2,
      title: 'Post 2',
      author: { id: 1, name: 'Alice', avatar: 'alice.jpg' }, // Duplicate!
      comments: []
    }
  ]
});

// Problems:
// 1. Author data duplicated
// 2. Updating Alice's name requires updating multiple places
// 3. Hard to find all posts by an author
// 4. Deeply nested = hard to update immutably
```

---

### Solution: Normalize State

```jsx
// ✅ Good: Normalized state (like database tables)
const [state, setState] = useState({
  posts: {
    byId: {
      1: { id: 1, title: 'Post 1', authorId: 1, commentIds: [1] },
      2: { id: 2, title: 'Post 2', authorId: 1, commentIds: [] }
    },
    allIds: [1, 2]
  },
  comments: {
    byId: {
      1: { id: 1, text: 'Great!', authorId: 2 }
    },
    allIds: [1]
  },
  users: {
    byId: {
      1: { id: 1, name: 'Alice', avatar: 'alice.jpg' },
      2: { id: 2, name: 'Bob', avatar: 'bob.jpg' }
    },
    allIds: [1, 2]
  }
});

// Benefits:
// 1. No duplication - single source of truth
// 2. Easy to update: state.users.byId[1].name = 'Alice Smith'
// 3. Easy queries: posts.allIds.filter(id => posts.byId[id].authorId === 1)
// 4. Flat structure = easier immutable updates
```

**Libraries for normalization:**
- `normalizr` - Normalizes API responses
- Redux Toolkit's `createEntityAdapter` - Built-in normalization

---

## Common State Patterns

### Pattern 1: Derived State (Don't Store What You Can Calculate)

```jsx
// ❌ Bad: Storing derived state
function ShoppingCart() {
  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [itemCount, setItemCount] = useState(0);
  
  const addItem = (item) => {
    setItems(prev => [...prev, item]);
    setTotal(prev => prev + item.price); // Can get out of sync!
    setItemCount(prev => prev + 1); // Can get out of sync!
  };
  
  return <div>Total: ${total}, Items: {itemCount}</div>;
}

// ✅ Good: Calculate derived state
function ShoppingCart() {
  const [items, setItems] = useState([]);
  
  // Calculate on every render (cheap)
  const total = items.reduce((sum, item) => sum + item.price, 0);
  const itemCount = items.length;
  
  const addItem = (item) => {
    setItems(prev => [...prev, item]);
    // No need to manually update total/itemCount
  };
  
  return <div>Total: ${total}, Items: {itemCount}</div>;
}

// If calculation is expensive, memoize:
const total = useMemo(
  () => items.reduce((sum, item) => sum + item.price, 0),
  [items]
);
```

**Rule**: If you can compute it from existing state/props, don't store it.

---

### Pattern 2: Controlled vs Uncontrolled Components

```jsx
// Uncontrolled: Component manages its own state
function UncontrolledInput() {
  const inputRef = useRef();
  
  const handleSubmit = () => {
    console.log(inputRef.current.value); // Read from DOM
  };
  
  return (
    <div>
      <input ref={inputRef} defaultValue="Initial" />
      <button onClick={handleSubmit}>Submit</button>
    </div>
  );
}

// Controlled: Parent manages state
function ControlledInput() {
  const [value, setValue] = useState('Initial');
  
  const handleSubmit = () => {
    console.log(value); // Read from state
  };
  
  return (
    <div>
      <input 
        value={value} 
        onChange={(e) => setValue(e.target.value)} 
      />
      <button onClick={handleSubmit}>Submit</button>
    </div>
  );
}
```

**When to use which:**

**Controlled** (Preferred for forms):
- Need to validate input
- Need to transform input (uppercase, format)
- Need to enable/disable submit based on input
- Need to sync with other state
- Better for React mindset

**Uncontrolled**:
- Simple forms (contact forms, search)
- Integrating with non-React code
- Performance critical (avoiding re-renders on every keystroke)
- File inputs (must be uncontrolled)

---

### Pattern 3: State Machines (Explicit States)

```jsx
// ❌ Bad: Boolean soup
function DataFetcher() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [retrying, setRetrying] = useState(false);
  
  // Can have invalid combinations:
  // loading=true, error=true
  // loading=false, data=null, error=null (what state is this?)
}

// ✅ Good: Explicit state machine
function DataFetcher() {
  const [state, setState] = useState({
    status: 'idle', // 'idle' | 'loading' | 'success' | 'error'
    data: null,
    error: null
  });
  
  const fetchData = async () => {
    setState({ status: 'loading', data: null, error: null });
    
    try {
      const data = await fetch('/api/data').then(r => r.json());
      setState({ status: 'success', data, error: null });
    } catch (error) {
      setState({ status: 'error', data: null, error });
    }
  };
  
  // Impossible to have invalid state
  if (state.status === 'loading') return <Spinner />;
  if (state.status === 'error') return <Error message={state.error.message} />;
  if (state.status === 'success') return <Data data={state.data} />;
  
  return <button onClick={fetchData}>Load Data</button>;
}
```

**Libraries**: XState for complex state machines

---

## State Anti-patterns

### Anti-pattern 1: Storing Props in State

```jsx
// ❌ Bad: Copying props to state
function UserProfile({ userId }) {
  const [id, setId] = useState(userId); // DON'T DO THIS
  
  // Problem: If userId prop changes, id state doesn't update!
  
  return <div>User ID: {id}</div>;
}

// ✅ Good: Use props directly
function UserProfile({ userId }) {
  return <div>User ID: {userId}</div>;
}

// ✅ Only copy to state if you need to transform it once
function UserProfile({ initialCount }) {
  // "Initial" signals this is a one-time copy
  const [count, setCount] = useState(initialCount);
  
  return (
    <div>
      <p>Count: {count}</p>
      <button onClick={() => setCount(count + 1)}>+</button>
    </div>
  );
}
```

---

### Anti-pattern 2: Not Using Functional Updates

```jsx
// ❌ Bad: Closure bug
function Counter() {
  const [count, setCount] = useState(0);
  
  useEffect(() => {
    const timer = setInterval(() => {
      setCount(count + 1); // count is stale
    }, 1000);
    
    return () => clearInterval(timer);
  }, []); // Empty deps - captures count from first render (0)
  
  // Counter increments to 1, then stops
}

// ✅ Good: Functional update
function Counter() {
  const [count, setCount] = useState(0);
  
  useEffect(() => {
    const timer = setInterval(() => {
      setCount(prev => prev + 1); // Always current
    }, 1000);
    
    return () => clearInterval(timer);
  }, []);
  
  // Counter increments correctly
}
```

---

### Anti-pattern 3: Too Much State

```jsx
// ❌ Bad: Everything in state
function Form() {
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [fullName, setFullName] = useState(''); // Derived!
  const [email, setEmail] = useState('');
  const [emailValid, setEmailValid] = useState(false); // Derived!
  const [formValid, setFormValid] = useState(false); // Derived!
  
  const handleFirstNameChange = (e) => {
    setFirstName(e.target.value);
    setFullName(`${e.target.value} ${lastName}`); // Can get out of sync
  };
  
  // ... complex synchronization logic
}

// ✅ Good: Minimal state + derived values
function Form() {
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  
  // Derived (always in sync)
  const fullName = `${firstName} ${lastName}`;
  const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  const formValid = firstName && lastName && emailValid;
  
  return (/* ... */);
}
```

---

## Production Bugs

### Bug 1: Stale State in Async Callbacks

```jsx
function UserProfile({ userId }) {
  const [user, setUser] = useState(null);
  
  useEffect(() => {
    let cancelled = false;
    
    fetchUser(userId).then(data => {
      // 🚨 BUG: If userId changed while fetching,
      // we set wrong user data
      if (!cancelled) {
        setUser(data);
      }
    });
    
    return () => {
      cancelled = true;
    };
  }, [userId]);
  
  return <div>{user?.name}</div>;
}

// Scenario:
// 1. userId = 1, start fetch for user 1
// 2. userId changes to 2, start fetch for user 2
// 3. Fetch for user 2 completes first, setUser(user2)
// 4. Fetch for user 1 completes later, setUser(user1) ← WRONG!
// Display shows user 1, but userId prop is 2

// ✅ Fix: Check userId in callback
useEffect(() => {
  let cancelled = false;
  
  fetchUser(userId).then(data => {
    if (!cancelled && data.id === userId) {
      setUser(data);
    }
  });
  
  return () => {
    cancelled = true;
  };
}, [userId]);
```

---

### Bug 2: Batching Confusion

```jsx
// In React 17 and earlier
function Component() {
  const [count, setCount] = useState(0);
  
  const handleClick = () => {
    // Batched in event handlers
    setCount(count + 1);
    setCount(count + 1);
    // count becomes 1 (not 2)
  };
  
  const fetchData = async () => {
    const data = await fetch('/api/data');
    
    // 🚨 NOT batched in async code (React 17)
    setCount(count + 1); // Causes re-render
    setOtherState(data); // Causes another re-render
    // Two re-renders!
  };
}

// React 18+: Automatic batching everywhere
// Both scenarios above are batched
```

---

### Bug 3: Lost State on Component Type Change

```jsx
function App() {
  const [showA, setShowA] = useState(true);
  
  return (
    <div>
      {showA ? <ComponentA /> : <ComponentB />}
    </div>
  );
}

function ComponentA() {
  const [count, setCount] = useState(0);
  return <div>A: {count}</div>;
}

function ComponentB() {
  const [count, setCount] = useState(0);
  return <div>B: {count}</div>;
}

// When you toggle, count resets because component unmounts/remounts
// This is expected behavior

// ✅ If you want to preserve state, use same component:
function App() {
  const [variant, setVariant] = useState('A');
  
  return (
    <div>
      <MyComponent variant={variant} />
    </div>
  );
}

function MyComponent({ variant }) {
  const [count, setCount] = useState(0);
  // State persists when variant prop changes
  return <div>{variant}: {count}</div>;
}
```

---

## Performance Implications

### State Updates Trigger Re-renders

```jsx
function App() {
  const [count, setCount] = useState(0);
  
  return (
    <div>
      <button onClick={() => setCount(count + 1)}>
        Count: {count}
      </button>
      <ExpensiveChild1 />
      <ExpensiveChild2 />
      <ExpensiveChild3 />
    </div>
  );
}

// Every setCount causes App to re-render
// App re-rendering causes all children to re-render
// Even though children don't use count!
```

**Solutions:**
1. Colocate state (move count into Button component)
2. Memoize children with React.memo
3. Lift children up as props

```jsx
// Solution 3: Lift children up
function App() {
  return (
    <div>
      <Counter>
        <ExpensiveChild1 />
        <ExpensiveChild2 />
        <ExpensiveChild3 />
      </Counter>
    </div>
  );
}

function Counter({ children }) {
  const [count, setCount] = useState(0);
  
  return (
    <div>
      <button onClick={() => setCount(count + 1)}>
        Count: {count}
      </button>
      {children} {/* Children don't re-render when count changes! */}
    </div>
  );
}
```

---

## Interview Questions

### Junior Level

**Q1: What's the difference between state and props?**

✅ **Strong Answer**:
"State and props serve different purposes in React:

**Props**:
- Data passed from parent to child
- Immutable (read-only) from child's perspective
- Controlled by parent component
- Used to configure and pass data to components

**State**:
- Data managed within the component
- Mutable via setState/useState
- Controlled by the component itself
- Used for interactive data that changes over time

Key difference: Props flow down (parent → child), state is internal to the component.

A common pattern combines both - parent passes value and onChange as props, creating a 'controlled component':
```jsx
<Input value={state} onChange={setState} />
```
The parent manages state, child receives current value as prop."

---

**Q2: Why can't you modify state directly?**

✅ **Strong Answer**:
"You can't mutate state directly because React won't know it changed and won't re-render:

```jsx
// ❌ Bad
const [items, setItems] = useState([1, 2, 3]);
items.push(4); // Mutation - React doesn't detect
setItems(items); // Same reference - no re-render!
```

React uses reference equality (===) to detect changes. When you mutate, the reference stays the same, so React thinks nothing changed.

Correct approach:
```jsx
setItems(prev => [...prev, 4]); // New array - different reference
```

Additionally, direct mutation breaks:
1. React's time-travel debugging
2. Component re-use (shared references)
3. Pure component optimizations (React.memo, PureComponent)
4. Concurrent rendering features

Immutability is a core React principle."

---

### Mid Level

**Q3: Explain the difference between these two approaches to updating state:**
```jsx
setCount(count + 1);
setCount(prevCount => prevCount + 1);
```

✅ **Strong Answer**:
"The key difference is how they access the current state value:

**Direct value**: `setCount(count + 1)`
- Uses count from current render's closure
- If multiple updates happen in same event, they all use same count value
- Example:
```jsx
const handleClick = () => {
  setCount(count + 1); // count is 0, sets to 1
  setCount(count + 1); // count is still 0, sets to 1 again
  setCount(count + 1); // count is still 0, sets to 1 again
  // Result: count becomes 1, not 3
};
```

**Functional update**: `setCount(prevCount => prevCount + 1)`
- React calls function with most recent state value
- Works correctly for multiple updates
- Example:
```jsx
const handleClick = () => {
  setCount(prev => prev + 1); // 0 + 1 = 1
  setCount(prev => prev + 1); // 1 + 1 = 2
  setCount(prev => prev + 1); // 2 + 1 = 3
  // Result: count becomes 3 ✅
};
```

**When to use functional updates**:
1. When new state depends on previous state
2. In async callbacks (avoids stale closures)
3. In useEffect with empty dependencies
4. Any time you're unsure - it's the safer choice

In production, functional updates prevented bugs where setInterval had stale state values."

---

**Q4: What's wrong with this code?**
```jsx
function Component({ initialValue }) {
  const [value, setValue] = useState(initialValue);
  return <div>{value}</div>;
}
```

✅ **Strong Answer**:
"The issue is that `value` state only initializes from `initialValue` prop on first render. If the `initialValue` prop changes later, the state won't update.

Example:
```jsx
<Component initialValue={5} />  // value = 5
// Later, parent re-renders with new prop
<Component initialValue={10} /> // value still 5!
```

**Solutions depending on intent**:

**1. If you want state to update with prop** (rare):
```jsx
function Component({ value: propValue }) {
  const [value, setValue] = useState(propValue);
  
  // Sync state with prop changes
  useEffect(() => {
    setValue(propValue);
  }, [propValue]);
  
  return <div>{value}</div>;
}
```

**2. If you want a one-time initialization** (common):
Make it clear with naming:
```jsx
function Component({ initialValue }) {
  const [value, setValue] = useState(initialValue);
  // Name 'initialValue' signals one-time copy
  return <div>{value}</div>;
}
```

**3. If you don't need state** (most common):
```jsx
function Component({ value }) {
  return <div>{value}</div>; // Just use prop directly
}
```

The naming is important - 'initialValue' or 'defaultValue' signals intent to developers."

---

### Senior Level

**Q5: Explain React's state batching and how it changed in React 18.**

✅ **Strong Answer**:
"State batching is React's optimization where multiple setState calls are grouped into a single re-render.

**React 17 and earlier**:
Batching only worked in React event handlers:
```jsx
// Batched (one re-render)
function handleClick() {
  setCount(c => c + 1);
  setFlag(f => !f);
  setText('updated');
}

// NOT batched (three re-renders)
async function fetchData() {
  const data = await fetch('/api');
  setData(data);      // Re-render
  setLoading(false);  // Re-render
  setError(null);     // Re-render
}

// NOT batched
setTimeout(() => {
  setCount(c => c + 1);  // Re-render
  setFlag(f => !f);      // Re-render
}, 1000);
```

**React 18 - Automatic Batching**:
All updates are batched, regardless of where they happen:
```jsx
// All batched now
setTimeout(() => {
  setCount(c => c + 1);
  setFlag(f => !f);
  // One re-render
}, 1000);

fetch('/api').then(data => {
  setData(data);
  setLoading(false);
  setError(null);
  // One re-render
});
```

**Opting out when needed**:
```jsx
import { flushSync } from 'react-dom';

flushSync(() => {
  setCount(c => c + 1);
}); // Forces immediate re-render

setFlag(f => !f); // Separate re-render
```

**Production impact**:
In a data-heavy dashboard, automatic batching reduced re-renders from ~200 to ~50 during initial load, improving Time to Interactive by 40%.

The key insight: batching is about minimizing DOM updates, which are expensive. React 18 makes this optimization automatic everywhere."

---

**Q6: How would you design state for a complex data table with filtering, sorting, pagination?**

✅ **Strong Answer**:
"For a production data table, I'd structure state to optimize for performance and maintainability:

```jsx
function DataTable() {
  // Raw data (single source of truth)
  const [data, setData] = useState([]);
  
  // UI state (separate concerns)
  const [filters, setFilters] = useState({
    search: '',
    status: 'all',
    dateRange: null
  });
  
  const [sorting, setSorting] = useState({
    column: 'name',
    direction: 'asc'
  });
  
  const [pagination, setPagination] = useState({
    page: 1,
    pageSize: 50
  });
  
  // Derived state (don't store)
  const processedData = useMemo(() => {
    let result = data;
    
    // Filter
    result = result.filter(row => {
      if (filters.search && !row.name.includes(filters.search)) {
        return false;
      }
      if (filters.status !== 'all' && row.status !== filters.status) {
        return false;
      }
      return true;
    });
    
    // Sort
    result = [...result].sort((a, b) => {
      const aVal = a[sorting.column];
      const bVal = b[sorting.column];
      const modifier = sorting.direction === 'asc' ? 1 : -1;
      return aVal > bVal ? modifier : -modifier;
    });
    
    return result;
  }, [data, filters, sorting]);
  
  // Paginated data
  const paginatedData = useMemo(() => {
    const start = (pagination.page - 1) * pagination.pageSize;
    return processedData.slice(start, start + pagination.pageSize);
  }, [processedData, pagination]);
  
  return (
    <div>
      <Filters filters={filters} onChange={setFilters} />
      <Table 
        data={paginatedData}
        sorting={sorting}
        onSort={setSorting}
      />
      <Pagination
        total={processedData.length}
        current={pagination}
        onChange={setPagination}
      />
    </div>
  );
}
```

**Design decisions**:

1. **Separation of concerns**: Data, filters, sorting, pagination are independent
2. **Derived state**: Filtered/sorted data computed with useMemo, not stored
3. **Memoization**: Expensive operations only re-run when dependencies change
4. **URL sync** (next step): Filters/sorting/pagination should sync with URL for shareability

For very large datasets (10k+ rows), I'd:
1. Move filtering/sorting to backend
2. Implement virtualization (react-window)
3. Use server-side pagination
4. Cache processed results

This architecture scaled to tables with 50k+ rows without performance issues."

---

## Practice Problems

### Problem 1: Fix the Counter

This counter has bugs. Find and fix all of them:

```jsx
function Counter() {
  const [count, setCount] = useState(0);
  
  const increment = () => {
    setCount(count + 1);
    setCount(count + 1);
    setCount(count + 1);
  };
  
  useEffect(() => {
    const timer = setInterval(() => {
      setCount(count + 1);
    }, 1000);
  }, []);
  
  return (
    <div>
      <p>Count: {count}</p>
      <button onClick={increment}>+3</button>
    </div>
  );
}
```

**Issues to fix:**
1. increment function doesn't add 3
2. Timer creates memory leak
3. Timer uses stale count

---

### Problem 2: Optimize This Component

Reduce unnecessary re-renders:

```jsx
function Dashboard() {
  const [user, setUser] = useState({ name: 'Alice', theme: 'dark' });
  const [notifications, setNotifications] = useState([]);
  
  const updateTheme = (theme) => {
    setUser({ ...user, theme });
  };
  
  return (
    <div>
      <Header user={user} onThemeChange={updateTheme} />
      <Sidebar notifications={notifications} />
      <MainContent />
      <Footer />
    </div>
  );
}

// Each component is expensive to render
// How can you prevent unnecessary re-renders?
```

---

### Problem 3: Immutable Update Challenge

Implement these functions immutably:

```jsx
const [todos, setTodos] = useState([
  { id: 1, text: 'Learn React', done: false, tags: ['coding'] },
  { id: 2, text: 'Build app', done: false, tags: ['project'] }
]);

// 1. Add a new todo
const addTodo = (text) => {
  // Your code here
};

// 2. Toggle todo done status
const toggleTodo = (id) => {
  // Your code here
};

// 3. Add a tag to a specific todo
const addTag = (id, tag) => {
  // Your code here
};

// 4. Remove a tag from a specific todo
const removeTag = (id, tag) => {
  // Your code here
};

// 5. Delete a todo
const deleteTodo = (id) => {
  // Your code here
};
```

---

## Summary

✅ **State is component memory** that persists across renders  
✅ **useState stores state in React's fiber tree**, not in your component  
✅ **State updates are asynchronous** and batched  
✅ **Use functional updates** when new state depends on previous  
✅ **Never mutate state** - always create new objects/arrays  
✅ **Colocate state** close to where it's used  
✅ **Normalize nested state** to avoid update complexity  
✅ **Don't store derived values** - calculate from existing state  
✅ **State updates trigger re-renders** of component and children  

---

## Next Chapter

Continue to [Chapter 4: JSX Internals & Compilation](./04-jsx-internals.md)

---

**Chapter 3 Complete** ✅  
You now understand state at a production engineer level.
