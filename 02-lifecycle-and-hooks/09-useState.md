# Chapter 9: useState Deep Dive

> "useState looks simple, but understanding its internals makes you write better React code."

---

## Table of Contents
- [useState Fundamentals](#usestate-fundamentals)
- [How useState Works Internally](#how-usestate-works-internally)
- [Functional Updates](#functional-updates)
- [Lazy Initialization](#lazy-initialization)
- [Multiple State Variables vs Single Object](#multiple-state-variables-vs-single-object)
- [State Batching](#state-batching)
- [Common Patterns](#common-patterns)
- [Common Mistakes](#common-mistakes)
- [Performance Optimization](#performance-optimization)
- [Interview Questions](#interview-questions)
- [Practice Problems](#practice-problems)

---

## useState Fundamentals

### Basic Usage

```jsx
import { useState } from 'react';

function Counter() {
  // [currentState, setterFunction] = useState(initialValue)
  const [count, setCount] = useState(0);
  
  return (
    <div>
      <p>Count: {count}</p>
      <button onClick={() => setCount(count + 1)}>Increment</button>
    </div>
  );
}
```

**What useState returns:**
1. Current state value
2. Function to update state

**Key rules:**
- State persists between renders
- Setting state triggers re-render
- State updates are asynchronous
- Never mutate state directly

---

## How useState Works Internally

### Under the Hood

```jsx
// Simplified React internals
let componentState = [];
let currentIndex = 0;

function useState(initialValue) {
  const index = currentIndex;
  
  // Initialize on first render
  if (componentState[index] === undefined) {
    componentState[index] = initialValue;
  }
  
  const setState = (newValue) => {
    componentState[index] = newValue;
    reRender(); // Schedule re-render
  };
  
  currentIndex++; // Move to next hook
  return [componentState[index], setState];
}

function reRender() {
  currentIndex = 0; // Reset for next render
  ComponentFunction(); // Re-execute component
}
```

**Critical insights:**
1. State stored in React fiber tree, not in component
2. Hook order matters (why conditionals break hooks)
3. Each render reads from same position in state array
4. Setter function identity is stable across renders

---

### Why Hook Order Matters

```jsx
// ❌ WRONG: Conditional hook
function Component({ condition }) {
  if (condition) {
    const [value, setValue] = useState(0); // ⚠️ Hook rule violation!
  }
  
  const [name, setName] = useState('');
  
  return <div>{name}</div>;
}

// First render (condition = true):
// Hook 1: value state
// Hook 2: name state

// Second render (condition = false):
// Hook 1: name state (WRONG! Expected value state)
// Hook positions misaligned!

// ✅ CORRECT: Unconditional hooks
function Component({ condition }) {
  const [value, setValue] = useState(0);
  const [name, setName] = useState('');
  
  // Use conditional rendering instead
  return (
    <div>
      {condition && <div>{value}</div>}
      <div>{name}</div>
    </div>
  );
}
```

---

## Functional Updates

### Problem: Stale Closures

```jsx
function Counter() {
  const [count, setCount] = useState(0);
  
  const handleMultipleUpdates = () => {
    // ❌ All use same count value (0)
    setCount(count + 1); // 0 + 1 = 1
    setCount(count + 1); // 0 + 1 = 1
    setCount(count + 1); // 0 + 1 = 1
    // Final count: 1 (not 3!)
  };
  
  return (
    <div>
      <p>Count: {count}</p>
      <button onClick={handleMultipleUpdates}>+3</button>
    </div>
  );
}
```

---

### Solution: Functional Updates

```jsx
function Counter() {
  const [count, setCount] = useState(0);
  
  const handleMultipleUpdates = () => {
    // ✅ Each update receives previous value
    setCount(prevCount => prevCount + 1); // 0 + 1 = 1
    setCount(prevCount => prevCount + 1); // 1 + 1 = 2
    setCount(prevCount => prevCount + 1); // 2 + 1 = 3
    // Final count: 3 ✅
  };
  
  return (
    <div>
      <p>Count: {count}</p>
      <button onClick={handleMultipleUpdates}>+3</button>
    </div>
  );
}
```

---

### When to Use Functional Updates

**Always use when:**
- New state depends on previous state
- Multiple updates in same event
- State updates in async callbacks
- State updates in useEffect with empty deps

```jsx
// ❌ Bad: Stale closure in async
function Component() {
  const [count, setCount] = useState(0);
  
  useEffect(() => {
    const timer = setInterval(() => {
      setCount(count + 1); // count is stale (always 0)
    }, 1000);
    
    return () => clearInterval(timer);
  }, []); // Empty deps - captures initial count
  
  // Counter increments to 1, then stops
}

// ✅ Good: Functional update
useEffect(() => {
  const timer = setInterval(() => {
    setCount(prev => prev + 1); // Always uses current value
  }, 1000);
  
  return () => clearInterval(timer);
}, []);
```

---

## Lazy Initialization

### Problem: Expensive Initial State

```jsx
// ❌ Expensive function runs every render
function Component() {
  const [data, setData] = useState(expensiveComputation());
  // expensiveComputation() called on EVERY render!
  
  return <div>{data}</div>;
}
```

---

### Solution: Lazy Initializer Function

```jsx
// ✅ Function runs only once on mount
function Component() {
  const [data, setData] = useState(() => {
    console.log('Computing initial state (once)');
    return expensiveComputation();
  });
  
  return <div>{data}</div>;
}

// Examples:
const [items, setItems] = useState(() => {
  // Read from localStorage once
  const saved = localStorage.getItem('items');
  return saved ? JSON.parse(saved) : [];
});

const [config, setConfig] = useState(() => {
  // Parse complex data once
  return parseComplexConfiguration(rawData);
});

const [filtered, setFiltered] = useState(() => {
  // Expensive filtering once
  return largeArray.filter(complexFilter);
});
```

**When to use:**
- Reading from localStorage
- Computing derived data
- Parsing large data structures
- Any expensive operation

---

## Multiple State Variables vs Single Object

### Approach 1: Multiple useState Calls

```jsx
function UserForm() {
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [age, setAge] = useState(0);
  
  return (
    <form>
      <input value={firstName} onChange={e => setFirstName(e.target.value)} />
      <input value={lastName} onChange={e => setLastName(e.target.value)} />
      <input value={email} onChange={e => setEmail(e.target.value)} />
      <input value={age} onChange={e => setAge(Number(e.target.value))} />
    </form>
  );
}
```

**Pros:**
- Simple, clear
- Easy to update individual values
- TypeScript friendly

**Cons:**
- Many setter functions
- Harder to reset all at once

---

### Approach 2: Single State Object

```jsx
function UserForm() {
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    age: 0
  });
  
  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };
  
  const resetForm = () => {
    setFormData({
      firstName: '',
      lastName: '',
      email: '',
      age: 0
    });
  };
  
  return (
    <form>
      <input name="firstName" value={formData.firstName} onChange={handleChange} />
      <input name="lastName" value={formData.lastName} onChange={handleChange} />
      <input name="email" value={formData.email} onChange={handleChange} />
      <input name="age" value={formData.age} onChange={handleChange} />
      <button type="button" onClick={resetForm}>Reset</button>
    </form>
  );
}
```

**Pros:**
- Single source of truth
- Easy to reset/replace all values
- Can pass entire object to API

**Cons:**
- Must spread previous state manually
- Easy to forget spreading (loses other fields)

---

### Which to Choose?

**Use multiple useState when:**
- Values are independent
- Different update frequencies
- Simple types (strings, numbers, booleans)

**Use single state object when:**
- Values are related (form data, API response)
- Often updated together
- Need to reset as group
- Passing to API as object

---

## State Batching

### React 17 and Earlier

```jsx
// React 17: Batching only in event handlers
function Component() {
  const [count, setCount] = useState(0);
  const [flag, setFlag] = useState(false);
  
  // ✅ Batched: One re-render
  const handleClick = () => {
    setCount(c => c + 1);
    setFlag(f => !f);
    // Single re-render
  };
  
  // ❌ NOT batched: Two re-renders
  const fetchData = async () => {
    const data = await fetch('/api');
    setCount(c => c + 1); // Re-render 1
    setFlag(f => !f);     // Re-render 2
  };
}
```

---

### React 18: Automatic Batching

```jsx
// React 18+: Everything batched
function Component() {
  const [count, setCount] = useState(0);
  const [flag, setFlag] = useState(false);
  
  // ✅ Batched
  const handleClick = () => {
    setCount(c => c + 1);
    setFlag(f => !f);
  };
  
  // ✅ Now batched in React 18!
  const fetchData = async () => {
    const data = await fetch('/api');
    setCount(c => c + 1);
    setFlag(f => !f);
    // Single re-render
  };
  
  // ✅ Also batched
  setTimeout(() => {
    setCount(c => c + 1);
    setFlag(f => !f);
    // Single re-render
  }, 1000);
}
```

---

### Opting Out of Batching (Rare)

```jsx
import { flushSync } from 'react-dom';

function Component() {
  const [count, setCount] = useState(0);
  const [flag, setFlag] = useState(false);
  
  const handleClick = () => {
    flushSync(() => {
      setCount(c => c + 1);
    }); // Forces immediate re-render
    
    // Read from DOM with updated count
    const element = document.getElementById('count');
    console.log(element.textContent);
    
    setFlag(f => !f); // Separate re-render
  };
}
```

**Rarely needed** - usually for integrating with non-React code.

---

## Common Patterns

### Pattern 1: Toggle Boolean

```jsx
function Component() {
  const [isOpen, setIsOpen] = useState(false);
  
  // ✅ Toggle with functional update
  const toggle = () => setIsOpen(prev => !prev);
  
  return (
    <div>
      <button onClick={toggle}>Toggle</button>
      {isOpen && <Modal />}
    </div>
  );
}
```

---

### Pattern 2: Counter with Min/Max

```jsx
function Counter({ min = 0, max = 100 }) {
  const [count, setCount] = useState(min);
  
  const increment = () => {
    setCount(prev => Math.min(prev + 1, max));
  };
  
  const decrement = () => {
    setCount(prev => Math.max(prev - 1, min));
  };
  
  return (
    <div>
      <button onClick={decrement} disabled={count === min}>-</button>
      <span>{count}</span>
      <button onClick={increment} disabled={count === max}>+</button>
    </div>
  );
}
```

---

### Pattern 3: Array State

```jsx
function TodoList() {
  const [todos, setTodos] = useState([]);
  
  const addTodo = (text) => {
    setTodos(prev => [...prev, { id: Date.now(), text, done: false }]);
  };
  
  const toggleTodo = (id) => {
    setTodos(prev =>
      prev.map(todo =>
        todo.id === id ? { ...todo, done: !todo.done } : todo
      )
    );
  };
  
  const removeTodo = (id) => {
    setTodos(prev => prev.filter(todo => todo.id !== id));
  };
  
  return (
    <ul>
      {todos.map(todo => (
        <li key={todo.id}>
          <input
            type="checkbox"
            checked={todo.done}
            onChange={() => toggleTodo(todo.id)}
          />
          {todo.text}
          <button onClick={() => removeTodo(todo.id)}>Delete</button>
        </li>
      ))}
    </ul>
  );
}
```

---

### Pattern 4: Undo/Redo

```jsx
function useHistory(initialValue) {
  const [history, setHistory] = useState([initialValue]);
  const [index, setIndex] = useState(0);
  
  const current = history[index];
  
  const set = (newValue) => {
    const newHistory = history.slice(0, index + 1);
    setHistory([...newHistory, newValue]);
    setIndex(newHistory.length);
  };
  
  const undo = () => {
    if (index > 0) setIndex(index - 1);
  };
  
  const redo = () => {
    if (index < history.length - 1) setIndex(index + 1);
  };
  
  const canUndo = index > 0;
  const canRedo = index < history.length - 1;
  
  return { current, set, undo, redo, canUndo, canRedo };
}

// Usage:
function DrawingApp() {
  const { current, set, undo, redo, canUndo, canRedo } = useHistory('');
  
  return (
    <div>
      <button onClick={undo} disabled={!canUndo}>Undo</button>
      <button onClick={redo} disabled={!canRedo}>Redo</button>
      <input value={current} onChange={e => set(e.target.value)} />
    </div>
  );
}
```

---

## Common Mistakes

### Mistake 1: Mutating State Directly

```jsx
// ❌ WRONG: Direct mutation
function TodoList() {
  const [todos, setTodos] = useState([]);
  
  const addTodo = (text) => {
    todos.push({ id: Date.now(), text }); // Mutation!
    setTodos(todos); // Same reference - no re-render!
  };
}

// ✅ CORRECT: Create new array
const addTodo = (text) => {
  setTodos(prev => [...prev, { id: Date.now(), text }]);
};
```

---

### Mistake 2: Depending on Current State in Async

```jsx
// ❌ Bug: Stale state
function Component() {
  const [count, setCount] = useState(0);
  
  const handleClick = () => {
    setTimeout(() => {
      setCount(count + 1); // count is stale
    }, 1000);
  };
  
  // Click twice quickly:
  // Both timeouts use count = 0
  // Result: count = 1 (not 2!)
}

// ✅ Fix: Functional update
const handleClick = () => {
  setTimeout(() => {
    setCount(prev => prev + 1);
  }, 1000);
};
```

---

### Mistake 3: Calling setState in Render

```jsx
// ❌ WRONG: Infinite loop
function Component({ value }) {
  const [state, setState] = useState(value);
  
  setState(value); // Called every render → causes re-render → infinite loop!
  
  return <div>{state}</div>;
}

// ✅ CORRECT: Use useEffect
function Component({ value }) {
  const [state, setState] = useState(value);
  
  useEffect(() => {
    setState(value);
  }, [value]);
  
  return <div>{state}</div>;
}

// ✅ Or just use the prop
function Component({ value }) {
  return <div>{value}</div>;
}
```

---

### Mistake 4: Forgetting to Spread Object State

```jsx
function UserForm() {
  const [user, setUser] = useState({ name: '', email: '', age: 0 });
  
  // ❌ Loses other properties
  const updateName = (name) => {
    setUser({ name }); // email and age lost!
  };
  
  // ✅ Spread previous state
  const updateName = (name) => {
    setUser(prev => ({ ...prev, name }));
  };
}
```

---

## Performance Optimization

### Avoiding Unnecessary Re-renders

```jsx
// Problem: Parent re-renders, all children re-render
function Parent() {
  const [count, setCount] = useState(0);
  
  return (
    <div>
      <button onClick={() => setCount(count + 1)}>Count: {count}</button>
      <ExpensiveChild /> {/* Re-renders even though no props changed */}
    </div>
  );
}

// Solution 1: Move state down
function Parent() {
  return (
    <div>
      <Counter /> {/* State isolated here */}
      <ExpensiveChild />
    </div>
  );
}

function Counter() {
  const [count, setCount] = useState(0);
  return <button onClick={() => setCount(count + 1)}>Count: {count}</button>;
}

// Solution 2: Memoize child
const ExpensiveChild = React.memo(() => {
  console.log('ExpensiveChild rendered');
  return <div>Expensive computation</div>;
});
```

---

### Lazy State Initialization for Performance

```jsx
// ❌ Slow: Runs every render
function Component() {
  const [data] = useState(JSON.parse(localStorage.getItem('data')));
  // JSON.parse runs on every render!
}

// ✅ Fast: Runs once
function Component() {
  const [data] = useState(() => 
    JSON.parse(localStorage.getItem('data'))
  );
  // JSON.parse runs only on mount
}
```

---

## Interview Questions

### Junior Level

**Q: What does useState return and what are the parameters?**

✅ **Strong Answer**:
"useState is a Hook that returns an array with exactly two elements:

```jsx
const [state, setState] = useState(initialValue);
```

**Returns:**
1. Current state value
2. Function to update state

**Parameter:**
- Initial state value (any type: string, number, object, array, function)

**Example:**
```jsx
const [count, setCount] = useState(0); // number
const [name, setName] = useState(''); // string
const [user, setUser] = useState({ name: 'Alice' }); // object
const [items, setItems] = useState([]); // array
```

**Key points:**
- State persists between renders
- Calling setState triggers re-render
- Can call useState multiple times in one component
- Setter function identity is stable (doesn't change between renders)"

---

**Q: Why doesn't this work as expected?**
```jsx
const [count, setCount] = useState(0);

const handleClick = () => {
  setCount(count + 1);
  console.log(count); // Still shows old value!
};
```

✅ **Strong Answer**:
"State updates are asynchronous. The `console.log` runs immediately after calling `setCount`, but the state hasn't updated yet.

**Why:** React batches state updates for performance. The component re-renders after the event handler completes, not immediately after `setCount`.

**Sequence:**
1. `setCount(count + 1)` - Schedules update
2. `console.log(count)` - Reads current value (not updated yet)
3. Event handler completes
4. React re-renders with new state

**To see updated value:**
```jsx
const handleClick = () => {
  const newCount = count + 1;
  setCount(newCount);
  console.log(newCount); // Log the value you're setting
};

// Or in next render:
useEffect(() => {
  console.log('Count updated:', count);
}, [count]);
```

This is the same reason multiple setCount calls don't accumulate - use functional updates when new state depends on old state."

---

### Mid Level

**Q: Explain functional updates. When and why would you use them?**

✅ **Strong Answer**:
"Functional updates pass a function to setState instead of a value:

```jsx
// Regular update
setCount(count + 1);

// Functional update
setCount(prevCount => prevCount + 1);
```

**When to use:**

**1. Multiple updates in same event:**
```jsx
const handleClick = () => {
  // ❌ All use same count value
  setCount(count + 1); // Result: 1
  setCount(count + 1); // Result: 1
  setCount(count + 1); // Result: 1
  
  // ✅ Each receives previous value
  setCount(prev => prev + 1); // 0 → 1
  setCount(prev => prev + 1); // 1 → 2
  setCount(prev => prev + 1); // 2 → 3
};
```

**2. Stale closures in async/timers:**
```jsx
useEffect(() => {
  const timer = setInterval(() => {
    // ❌ Stale: always uses initial count
    setCount(count + 1);
    
    // ✅ Always current
    setCount(prev => prev + 1);
  }, 1000);
  
  return () => clearInterval(timer);
}, []); // Empty deps - count from first render captured
```

**3. State updates in callbacks:**
```jsx
const handleAsync = async () => {
  await fetchData();
  // ❌ count might be stale by now
  setCount(count + 1);
  
  // ✅ Always uses latest
  setCount(prev => prev + 1);
};
```

**Rule of thumb:** If new state depends on previous state, use functional update. It's the safer default."

---

**Q: Should you use multiple useState calls or a single useState with an object?**

✅ **Strong Answer**:
"Both are valid - choose based on your use case.

**Multiple useState - Use when:**
- Values are independent
- Updated separately
- Different update frequencies

```jsx
const [name, setName] = useState('');
const [email, setEmail] = useState('');
const [age, setAge] = useState(0);

// Clear, simple updates
setName('Alice');
setEmail('alice@example.com');
```

**Single object - Use when:**
- Values are related (form data, API response)
- Updated together
- Need to reset as group

```jsx
const [formData, setFormData] = useState({
  name: '',
  email: '',
  age: 0
});

// Must spread previous state
setFormData(prev => ({ ...prev, name: 'Alice' }));

// Easy to reset all
setFormData({ name: '', email: '', age: 0 });
```

**Trade-offs:**

Multiple useState:
- ✅ Simpler syntax
- ✅ No spreading needed
- ❌ More setter functions
- ❌ Harder to reset all

Single object:
- ✅ Single source of truth
- ✅ Easy to reset/replace
- ❌ Must spread (easy to forget)
- ❌ Can cause unnecessary re-renders if not careful

**In production:** I use multiple useState for simple components, single object for forms and API data. Never mix unrelated data in one object just to reduce useState calls - that's premature optimization."

---

### Senior Level

**Q: Explain how useState is implemented internally and why hook rules exist.**

✅ **Strong Answer**:
"useState stores state in React's fiber tree using a linked list of hooks.

**Simplified implementation:**
```javascript
// React fiber node
let fiber = {
  memoizedState: null, // Head of hooks linked list
  // ...
};

let currentHook = null;
let hookIndex = 0;

function useState(initialValue) {
  // First render: Create hook
  if (!fiber.memoizedState) {
    fiber.memoizedState = {
      state: initialValue,
      queue: [],
      next: null
    };
    currentHook = fiber.memoizedState;
  } else {
    // Subsequent renders: Walk linked list
    currentHook = fiber.memoizedState;
    for (let i = 0; i < hookIndex; i++) {
      currentHook = currentHook.next;
    }
  }
  
  const setState = (action) => {
    const update = typeof action === 'function' 
      ? action(currentHook.state)
      : action;
    currentHook.queue.push(update);
    scheduleReRender();
  };
  
  hookIndex++;
  return [currentHook.state, setState];
}
```

**Why hook rules exist:**

**1. Must be top-level (no conditionals):**
Hooks rely on call order to match state:
```jsx
// First render
useState(0);    // Hook 0
useState('');   // Hook 1
useState(false);// Hook 2

// Second render - MUST be same order
useState(0);    // Hook 0 ✅
useState('');   // Hook 1 ✅
useState(false);// Hook 2 ✅
```

If you conditionally call hooks:
```jsx
if (condition) useState(0); // Hook 0 sometimes
useState('');                // Hook 0 or 1?? Misaligned!
```

**2. Only in React functions:**
Hooks need access to fiber tree, which only exists during React render.

**Real-world implication:**
This design enables:
- Fast lookups (linked list traversal)
- Minimal memory (no keys, just order)
- Works with Concurrent Mode

Trade-off: Strict rules developers must follow.

**Production debugging:**
When you see 'Rendered more hooks than during previous render,' it's because hook order changed - usually from conditional hook calls. The fiber tree expected hook at position X but found different hook."

---

## Practice Problems

### Problem 1: Fix Multiple Updates

Fix this so clicking button increments by 3:
```jsx
function Counter() {
  const [count, setCount] = useState(0);
  
  const handleClick = () => {
    setCount(count + 1);
    setCount(count + 1);
    setCount(count + 1);
  };
  
  return <button onClick={handleClick}>Count: {count}</button>;
}
```

### Problem 2: Implement useLocalStorage

Create a custom hook that syncs state with localStorage:
```jsx
function useLocalStorage(key, initialValue) {
  // Your implementation
}

// Usage:
const [name, setName] = useLocalStorage('name', 'Guest');
```

### Problem 3: Build Undo/Redo

Implement undo/redo functionality for a text input.

---

## Summary

✅ **useState returns** [state, setState]  
✅ **State updates are async** - batched for performance  
✅ **Use functional updates** when new state depends on old  
✅ **Lazy initialization** with function for expensive initial state  
✅ **Multiple useState or object** - depends on use case  
✅ **Never mutate state** directly - always create new references  
✅ **React 18** automatically batches all updates  
✅ **Hook order must be consistent** - no conditional hooks  

---

## Next Chapter

Continue to [Chapter 11: useContext - Beyond Props](./11-useContext.md)

---

**Chapter 9 Complete** ✅  
You now understand useState at a production engineer level.
