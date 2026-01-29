# Chapter 12: useReducer - Complex State Logic

> "When useState isn't enough, useReducer brings predictable state management to components."

---

## Table of Contents
- [What Is useReducer?](#what-is-usereducer)
- [Basic Usage](#basic-usage)
- [When to Use useReducer](#when-to-use-usereducer)
- [Reducer Pattern](#reducer-pattern)
- [Actions and Action Creators](#actions-and-action-creators)
- [Complex State Management](#complex-state-management)
- [useReducer with Context](#usereducer-with-context)
- [Async Actions](#async-actions)
- [Common Patterns](#common-patterns)
- [useReducer vs useState](#usereducer-vs-usestate)
- [Interview Questions](#interview-questions)
- [Practice Problems](#practice-problems)

---

## What Is useReducer?

### Academic Answer (Junior)
"useReducer is like useState but for complex state."

### Production Answer (Senior)

**useReducer is:**
1. **A state management hook** with explicit actions
2. **Redux-like pattern** for components
3. **Predictable state transitions** via pure functions
4. **Better for complex state** with multiple sub-values
5. **Easier to test** than useState callbacks

**Critical Insight**: useReducer makes state changes explicit and traceable. Every state change is an action with a name.

---

## Basic Usage

### Syntax

```tsx
const [state, dispatch] = useReducer(reducer, initialState, init?);
```

**Parameters:**
- `reducer`: `(state, action) => newState`
- `initialState`: Initial state value
- `init` (optional): Function to lazily compute initial state

**Returns:**
- `state`: Current state
- `dispatch`: Function to trigger actions

---

### Simple Counter Example

```tsx
import { useReducer } from 'react';

// 1. Define state type
type State = { count: number };

// 2. Define action types
type Action = 
  | { type: 'increment' }
  | { type: 'decrement' }
  | { type: 'reset' };

// 3. Create reducer
function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'increment':
      return { count: state.count + 1 };
    case 'decrement':
      return { count: state.count - 1 };
    case 'reset':
      return { count: 0 };
    default:
      return state;
  }
}

// 4. Use in component
function Counter() {
  const [state, dispatch] = useReducer(reducer, { count: 0 });
  
  return (
    <div>
      <p>Count: {state.count}</p>
      <button onClick={() => dispatch({ type: 'increment' })}>+</button>
      <button onClick={() => dispatch({ type: 'decrement' })}>-</button>
      <button onClick={() => dispatch({ type: 'reset' })}>Reset</button>
    </div>
  );
}
```

---

## When to Use useReducer

### Use useReducer When:

✅ **Complex state with multiple sub-values**
```tsx
const [state, dispatch] = useReducer(reducer, {
  user: null,
  loading: false,
  error: null,
  retryCount: 0
});
```

✅ **Next state depends on previous**
```tsx
case 'toggle':
  return { ...state, isOpen: !state.isOpen };
```

✅ **Multiple related state updates**
```tsx
case 'fetchSuccess':
  return {
    ...state,
    data: action.payload,
    loading: false,
    error: null
  };
```

✅ **Need explicit action history**
```tsx
// Every action is logged
dispatch({ type: 'LOGIN_USER', payload: user });
```

---

### Use useState When:

✅ **Simple independent values**
```tsx
const [name, setName] = useState('');
const [email, setEmail] = useState('');
```

✅ **Boolean toggles**
```tsx
const [isOpen, setIsOpen] = useState(false);
```

✅ **Single primitive value**
```tsx
const [count, setCount] = useState(0);
```

---

## Reducer Pattern

### Pure Reducer Function

```tsx
// ✅ Pure: Same input → same output
function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'increment':
      return { count: state.count + 1 };
    default:
      return state;
  }
}

// ❌ Impure: Side effects
function badReducer(state: State, action: Action): State {
  switch (action.type) {
    case 'increment':
      fetch('/api/count'); // Side effect!
      return { count: state.count + 1 };
    default:
      return state;
  }
}
```

**Reducer rules:**
1. Pure function (no side effects)
2. Immutable updates
3. Always return new state
4. Handle all action types

---

### Immutable State Updates

```tsx
type State = {
  user: { name: string; email: string };
  posts: Post[];
  settings: { theme: string; notifications: boolean };
};

function reducer(state: State, action: Action): State {
  switch (action.type) {
    // ✅ Update nested object
    case 'updateUserName':
      return {
        ...state,
        user: {
          ...state.user,
          name: action.payload
        }
      };
    
    // ✅ Add to array
    case 'addPost':
      return {
        ...state,
        posts: [...state.posts, action.payload]
      };
    
    // ✅ Update array item
    case 'updatePost':
      return {
        ...state,
        posts: state.posts.map(post =>
          post.id === action.payload.id
            ? { ...post, ...action.payload.updates }
            : post
        )
      };
    
    // ✅ Remove from array
    case 'deletePost':
      return {
        ...state,
        posts: state.posts.filter(post => post.id !== action.payload)
      };
    
    default:
      return state;
  }
}
```

---

## Actions and Action Creators

### Action Types

```tsx
// Define action types as constants
const ActionTypes = {
  ADD_TODO: 'ADD_TODO',
  TOGGLE_TODO: 'TOGGLE_TODO',
  DELETE_TODO: 'DELETE_TODO'
} as const;

// Or use TypeScript union
type Action =
  | { type: 'ADD_TODO'; payload: { id: string; text: string } }
  | { type: 'TOGGLE_TODO'; payload: string }
  | { type: 'DELETE_TODO'; payload: string };
```

---

### Action Creators

```tsx
// Action creator functions
const actions = {
  addTodo: (text: string) => ({
    type: 'ADD_TODO' as const,
    payload: { id: nanoid(), text, done: false }
  }),
  
  toggleTodo: (id: string) => ({
    type: 'TOGGLE_TODO' as const,
    payload: id
  }),
  
  deleteTodo: (id: string) => ({
    type: 'DELETE_TODO' as const,
    payload: id
  })
};

// Usage in component
function TodoList() {
  const [state, dispatch] = useReducer(reducer, initialState);
  
  const handleAdd = (text: string) => {
    dispatch(actions.addTodo(text));
  };
  
  return (/* ... */);
}
```

---

## Complex State Management

### Form State with Validation

```tsx
type FormState = {
  values: {
    email: string;
    password: string;
    confirmPassword: string;
  };
  errors: {
    email?: string;
    password?: string;
    confirmPassword?: string;
  };
  touched: {
    email: boolean;
    password: boolean;
    confirmPassword: boolean;
  };
  isSubmitting: boolean;
};

type FormAction =
  | { type: 'SET_FIELD'; field: keyof FormState['values']; value: string }
  | { type: 'SET_TOUCHED'; field: keyof FormState['touched'] }
  | { type: 'SET_ERRORS'; errors: FormState['errors'] }
  | { type: 'SUBMIT_START' }
  | { type: 'SUBMIT_SUCCESS' }
  | { type: 'SUBMIT_ERROR'; error: string }
  | { type: 'RESET' };

function formReducer(state: FormState, action: FormAction): FormState {
  switch (action.type) {
    case 'SET_FIELD':
      return {
        ...state,
        values: {
          ...state.values,
          [action.field]: action.value
        }
      };
    
    case 'SET_TOUCHED':
      return {
        ...state,
        touched: {
          ...state.touched,
          [action.field]: true
        }
      };
    
    case 'SET_ERRORS':
      return {
        ...state,
        errors: action.errors
      };
    
    case 'SUBMIT_START':
      return {
        ...state,
        isSubmitting: true
      };
    
    case 'SUBMIT_SUCCESS':
      return {
        ...initialFormState // Reset form
      };
    
    case 'SUBMIT_ERROR':
      return {
        ...state,
        isSubmitting: false,
        errors: { ...state.errors, submit: action.error }
      };
    
    case 'RESET':
      return initialFormState;
    
    default:
      return state;
  }
}

// Usage
function RegistrationForm() {
  const [state, dispatch] = useReducer(formReducer, initialFormState);
  
  const handleChange = (field: keyof FormState['values']) => (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    dispatch({ type: 'SET_FIELD', field, value: e.target.value });
  };
  
  const handleBlur = (field: keyof FormState['touched']) => () => {
    dispatch({ type: 'SET_TOUCHED', field });
    // Validate field
    const errors = validateField(field, state.values[field]);
    if (errors) {
      dispatch({ type: 'SET_ERRORS', errors: { ...state.errors, [field]: errors } });
    }
  };
  
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    dispatch({ type: 'SUBMIT_START' });
    
    try {
      await submitForm(state.values);
      dispatch({ type: 'SUBMIT_SUCCESS' });
    } catch (error) {
      dispatch({ type: 'SUBMIT_ERROR', error: error.message });
    }
  };
  
  return (
    <form onSubmit={handleSubmit}>
      <input
        type="email"
        value={state.values.email}
        onChange={handleChange('email')}
        onBlur={handleBlur('email')}
      />
      {state.touched.email && state.errors.email && (
        <span className="error">{state.errors.email}</span>
      )}
      {/* More fields... */}
      <button type="submit" disabled={state.isSubmitting}>
        {state.isSubmitting ? 'Submitting...' : 'Submit'}
      </button>
    </form>
  );
}
```

---

### Data Fetching State Machine

```tsx
type Status = 'idle' | 'loading' | 'success' | 'error';

type FetchState<T> = {
  status: Status;
  data: T | null;
  error: Error | null;
};

type FetchAction<T> =
  | { type: 'FETCH_START' }
  | { type: 'FETCH_SUCCESS'; payload: T }
  | { type: 'FETCH_ERROR'; error: Error }
  | { type: 'RESET' };

function fetchReducer<T>(
  state: FetchState<T>,
  action: FetchAction<T>
): FetchState<T> {
  switch (action.type) {
    case 'FETCH_START':
      return {
        status: 'loading',
        data: null,
        error: null
      };
    
    case 'FETCH_SUCCESS':
      return {
        status: 'success',
        data: action.payload,
        error: null
      };
    
    case 'FETCH_ERROR':
      return {
        status: 'error',
        data: null,
        error: action.error
      };
    
    case 'RESET':
      return {
        status: 'idle',
        data: null,
        error: null
      };
    
    default:
      return state;
  }
}

// Usage
function UserProfile({ userId }: { userId: string }) {
  const [state, dispatch] = useReducer(fetchReducer<User>, {
    status: 'idle',
    data: null,
    error: null
  });
  
  useEffect(() => {
    dispatch({ type: 'FETCH_START' });
    
    fetchUser(userId)
      .then(data => dispatch({ type: 'FETCH_SUCCESS', payload: data }))
      .catch(error => dispatch({ type: 'FETCH_ERROR', error }));
  }, [userId]);
  
  if (state.status === 'loading') return <Spinner />;
  if (state.status === 'error') return <Error error={state.error} />;
  if (state.status === 'success') return <UserData user={state.data} />;
  
  return <button onClick={() => dispatch({ type: 'FETCH_START' })}>Load</button>;
}
```

---

## useReducer with Context

### Pattern: Global State with Reducer

```tsx
// types.ts
type State = {
  user: User | null;
  posts: Post[];
  loading: boolean;
};

type Action =
  | { type: 'SET_USER'; payload: User }
  | { type: 'LOGOUT' }
  | { type: 'ADD_POST'; payload: Post }
  | { type: 'UPDATE_POST'; payload: { id: string; updates: Partial<Post> } }
  | { type: 'DELETE_POST'; payload: string };

// reducer.ts
function appReducer(state: State, action: Action): State {
  switch (action.type) {
    case 'SET_USER':
      return { ...state, user: action.payload };
    
    case 'LOGOUT':
      return { ...state, user: null, posts: [] };
    
    case 'ADD_POST':
      return { ...state, posts: [...state.posts, action.payload] };
    
    case 'UPDATE_POST':
      return {
        ...state,
        posts: state.posts.map(post =>
          post.id === action.payload.id
            ? { ...post, ...action.payload.updates }
            : post
        )
      };
    
    case 'DELETE_POST':
      return {
        ...state,
        posts: state.posts.filter(post => post.id !== action.payload)
      };
    
    default:
      return state;
  }
}

// context.tsx
const StateContext = createContext<State | undefined>(undefined);
const DispatchContext = createContext<Dispatch<Action> | undefined>(undefined);

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(appReducer, {
    user: null,
    posts: [],
    loading: false
  });
  
  return (
    <StateContext.Provider value={state}>
      <DispatchContext.Provider value={dispatch}>
        {children}
      </DispatchContext.Provider>
    </StateContext.Provider>
  );
}

export function useAppState() {
  const context = useContext(StateContext);
  if (context === undefined) {
    throw new Error('useAppState must be used within AppProvider');
  }
  return context;
}

export function useAppDispatch() {
  const context = useContext(DispatchContext);
  if (context === undefined) {
    throw new Error('useAppDispatch must be used within AppProvider');
  }
  return context;
}

// Usage in components
function PostList() {
  const { posts } = useAppState();
  const dispatch = useAppDispatch();
  
  const handleDelete = (id: string) => {
    dispatch({ type: 'DELETE_POST', payload: id });
  };
  
  return (
    <ul>
      {posts.map(post => (
        <li key={post.id}>
          {post.title}
          <button onClick={() => handleDelete(post.id)}>Delete</button>
        </li>
      ))}
    </ul>
  );
}
```

**Benefits:**
- Separate state and dispatch contexts
- Components using only dispatch don't re-render on state changes
- Predictable state updates
- Easy to test

---

## Async Actions

### Pattern 1: Thunk-like Functions

```tsx
type AsyncAction = (dispatch: Dispatch<Action>) => Promise<void>;

function useAsyncReducer(reducer, initialState) {
  const [state, dispatch] = useReducer(reducer, initialState);
  
  const asyncDispatch = (action: Action | AsyncAction) => {
    if (typeof action === 'function') {
      return action(dispatch);
    }
    return dispatch(action);
  };
  
  return [state, asyncDispatch];
}

// Async action creators
const asyncActions = {
  fetchUser: (userId: string): AsyncAction => async (dispatch) => {
    dispatch({ type: 'FETCH_START' });
    
    try {
      const user = await fetchUserAPI(userId);
      dispatch({ type: 'FETCH_SUCCESS', payload: user });
    } catch (error) {
      dispatch({ type: 'FETCH_ERROR', error });
    }
  }
};

// Usage
function Component() {
  const [state, dispatch] = useAsyncReducer(reducer, initialState);
  
  const loadUser = () => {
    dispatch(asyncActions.fetchUser('123'));
  };
  
  return <button onClick={loadUser}>Load User</button>;
}
```

---

### Pattern 2: useEffect with Reducer

```tsx
function Component() {
  const [state, dispatch] = useReducer(reducer, initialState);
  
  const fetchData = async () => {
    dispatch({ type: 'FETCH_START' });
    
    try {
      const data = await api.fetchData();
      dispatch({ type: 'FETCH_SUCCESS', payload: data });
    } catch (error) {
      dispatch({ type: 'FETCH_ERROR', error });
    }
  };
  
  useEffect(() => {
    fetchData();
  }, []);
  
  return (/* ... */);
}
```

---

## Common Patterns

### Pattern 1: Undo/Redo

```tsx
type History<T> = {
  past: T[];
  present: T;
  future: T[];
};

type HistoryAction<T> =
  | { type: 'SET'; payload: T }
  | { type: 'UNDO' }
  | { type: 'REDO' }
  | { type: 'CLEAR_HISTORY' };

function historyReducer<T>(
  state: History<T>,
  action: HistoryAction<T>
): History<T> {
  switch (action.type) {
    case 'SET':
      return {
        past: [...state.past, state.present],
        present: action.payload,
        future: []
      };
    
    case 'UNDO':
      if (state.past.length === 0) return state;
      
      const previous = state.past[state.past.length - 1];
      const newPast = state.past.slice(0, state.past.length - 1);
      
      return {
        past: newPast,
        present: previous,
        future: [state.present, ...state.future]
      };
    
    case 'REDO':
      if (state.future.length === 0) return state;
      
      const next = state.future[0];
      const newFuture = state.future.slice(1);
      
      return {
        past: [...state.past, state.present],
        present: next,
        future: newFuture
      };
    
    case 'CLEAR_HISTORY':
      return {
        past: [],
        present: state.present,
        future: []
      };
    
    default:
      return state;
  }
}

// Usage
function DrawingApp() {
  const [history, dispatch] = useReducer(historyReducer, {
    past: [],
    present: '',
    future: []
  });
  
  const canUndo = history.past.length > 0;
  const canRedo = history.future.length > 0;
  
  return (
    <div>
      <button onClick={() => dispatch({ type: 'UNDO' })} disabled={!canUndo}>
        Undo
      </button>
      <button onClick={() => dispatch({ type: 'REDO' })} disabled={!canRedo}>
        Redo
      </button>
      <input
        value={history.present}
        onChange={e => dispatch({ type: 'SET', payload: e.target.value })}
      />
    </div>
  );
}
```

---

### Pattern 2: Shopping Cart

```tsx
type CartItem = {
  id: string;
  name: string;
  price: number;
  quantity: number;
};

type CartState = {
  items: CartItem[];
  total: number;
};

type CartAction =
  | { type: 'ADD_ITEM'; payload: Omit<CartItem, 'quantity'> }
  | { type: 'REMOVE_ITEM'; payload: string }
  | { type: 'UPDATE_QUANTITY'; payload: { id: string; quantity: number } }
  | { type: 'CLEAR_CART' };

function cartReducer(state: CartState, action: CartAction): CartState {
  switch (action.type) {
    case 'ADD_ITEM': {
      const existing = state.items.find(item => item.id === action.payload.id);
      
      const items = existing
        ? state.items.map(item =>
            item.id === action.payload.id
              ? { ...item, quantity: item.quantity + 1 }
              : item
          )
        : [...state.items, { ...action.payload, quantity: 1 }];
      
      return {
        items,
        total: calculateTotal(items)
      };
    }
    
    case 'REMOVE_ITEM': {
      const items = state.items.filter(item => item.id !== action.payload);
      return {
        items,
        total: calculateTotal(items)
      };
    }
    
    case 'UPDATE_QUANTITY': {
      const items = state.items.map(item =>
        item.id === action.payload.id
          ? { ...item, quantity: action.payload.quantity }
          : item
      );
      return {
        items,
        total: calculateTotal(items)
      };
    }
    
    case 'CLEAR_CART':
      return { items: [], total: 0 };
    
    default:
      return state;
  }
}

function calculateTotal(items: CartItem[]): number {
  return items.reduce((sum, item) => sum + item.price * item.quantity, 0);
}
```

---

## useReducer vs useState

### Comparison

| Feature | useState | useReducer |
|---------|----------|------------|
| **Complexity** | Simple | Complex |
| **State structure** | Flat | Nested/Complex |
| **Update logic** | Inline | Centralized |
| **Testing** | Harder | Easier |
| **Action history** | No | Yes (explicit) |
| **TypeScript** | Good | Excellent |
| **Learning curve** | Low | Medium |

---

### Migration Example

```tsx
// useState: Multiple related state variables
function UserForm() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  
  const handleSubmit = async () => {
    setLoading(true);
    setError(null);
    
    try {
      await submitForm({ name, email });
      setName('');
      setEmail('');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };
  
  return (/* ... */);
}

// useReducer: Centralized logic
function UserForm() {
  const [state, dispatch] = useReducer(formReducer, {
    name: '',
    email: '',
    loading: false,
    error: null
  });
  
  const handleSubmit = async () => {
    dispatch({ type: 'SUBMIT_START' });
    
    try {
      await submitForm({ name: state.name, email: state.email });
      dispatch({ type: 'SUBMIT_SUCCESS' });
    } catch (err) {
      dispatch({ type: 'SUBMIT_ERROR', error: err.message });
    }
  };
  
  return (/* ... */);
}
```

---

## Interview Questions

### Junior Level

**Q: What is useReducer and when would you use it?**

✅ **Strong Answer**:
"useReducer is a React Hook for managing complex state logic. It's similar to useState but follows the reducer pattern from Redux.

**Syntax:**
```tsx
const [state, dispatch] = useReducer(reducer, initialState);
```

**Reducer function:**
```tsx
function reducer(state, action) {
  switch (action.type) {
    case 'increment':
      return { count: state.count + 1 };
    default:
      return state;
  }
}
```

**When to use:**
- Complex state with multiple sub-values
- Next state depends on previous state
- Multiple related state updates
- Need explicit action history for debugging

**Example:**
Form with validation, loading, error states - instead of 4 separate useState calls, one useReducer manages all related state.

**Benefits:**
- Centralized state logic
- Easier to test (pure function)
- Better TypeScript support
- Explicit action names (self-documenting)"

---

### Mid Level

**Q: Explain the difference between useState and useReducer. How do you decide which to use?**

✅ **Strong Answer**:
"Both manage state, but useReducer is better for complex scenarios.

**useState:**
```tsx
const [count, setCount] = useState(0);
const [name, setName] = useState('');

// Updates are scattered
setCount(count + 1);
setName('Alice');
```

**useReducer:**
```tsx
const [state, dispatch] = useReducer(reducer, { count: 0, name: '' });

// Updates are centralized with explicit actions
dispatch({ type: 'increment' });
dispatch({ type: 'setName', payload: 'Alice' });
```

**Decision criteria:**

**Use useState when:**
- Independent state variables
- Simple values (string, number, boolean)
- Updates don't depend on other state

**Use useReducer when:**
- Related state variables
- Complex state object
- Multiple updates together
- Next state depends on previous
- Need debugging history

**Real example:**

Shopping cart - started with useState:
```tsx
const [items, setItems] = useState([]);
const [total, setTotal] = useState(0);
const [discount, setDiscount] = useState(0);

// Bug: Easy to forget updating total
const addItem = (item) => {
  setItems([...items, item]);
  setTotal(total + item.price); // What about discount?
};
```

Migrated to useReducer:
```tsx
const [state, dispatch] = useReducer(cartReducer, initialState);

// Impossible to forget updating total - reducer handles it
dispatch({ type: 'ADD_ITEM', payload: item });

// Reducer ensures total is always correct
function cartReducer(state, action) {
  case 'ADD_ITEM':
    const items = [...state.items, action.payload];
    return {
      ...state,
      items,
      total: calculateTotal(items, state.discount)
    };
}
```

Result: 0 bugs with total calculations, easier to add features."

---

### Senior Level

**Q: How would you implement a state management solution using useReducer and Context for a large application? What are the trade-offs vs Redux?**

✅ **Strong Answer**:
"I'd build a modular architecture with multiple reducers and contexts:

**Implementation:**
```tsx
// 1. Split by domain
// users/reducer.ts
type UsersState = { byId: Record<string, User>; allIds: string[] };
type UsersAction = /* ... */;
function usersReducer(state: UsersState, action: UsersAction) { /* ... */ }

// posts/reducer.ts
type PostsState = { /* ... */ };
type PostsAction = /* ... */;
function postsReducer(state: PostsState, action: PostsAction) { /* ... */ }

// 2. Combine reducers
function rootReducer(state: AppState, action: AppAction): AppState {
  return {
    users: usersReducer(state.users, action),
    posts: postsReducer(state.posts, action),
    ui: uiReducer(state.ui, action)
  };
}

// 3. Context with performance optimization
const StateContext = createContext<AppState | undefined>(undefined);
const DispatchContext = createContext<Dispatch<AppAction> | undefined>(undefined);

function AppProvider({ children }) {
  const [state, dispatch] = useReducer(rootReducer, initialState);
  
  // Separate contexts prevent unnecessary re-renders
  return (
    <StateContext.Provider value={state}>
      <DispatchContext.Provider value={dispatch}>
        {children}
      </DispatchContext.Provider>
    </StateContext.Provider>
  );
}

// 4. Selector hooks for performance
function useUsers() {
  const state = useContext(StateContext);
  return state.users; // Components only re-render when users change
}
```

**vs Redux comparison:**

**useReducer + Context:**
✅ No external dependencies
✅ Simpler setup
✅ Good for small-medium apps
❌ All consumers re-render when any state changes
❌ No middleware
❌ No DevTools time-travel
❌ Manual performance optimization needed

**Redux:**
✅ Selector-based subscriptions (fine-grained)
✅ Middleware (logging, persistence, API)
✅ Excellent DevTools
✅ Large ecosystem
❌ More boilerplate
❌ External dependency
❌ Steeper learning curve

**Real architecture I used:**

E-commerce app with 100k+ users:
- **useReducer + Context**: UI state (modals, sidebar, theme)
- **Redux Toolkit**: App state (products, cart, orders)
- **React Query**: Server state (API data)

**Why this split:**
- UI state changes frequently but locally → Context is fine
- App state needs DevTools, middleware → Redux
- Server state needs caching, refetching → React Query

**Trade-off decision:**
For apps < 50 components, useReducer + Context is sufficient. Beyond that, performance issues emerge and Redux's selector architecture becomes worth the complexity."

---

## Practice Problems

### Problem 1: Build Todo App with useReducer

Implement complete todo app with add, toggle, delete, filter functionality using useReducer.

### Problem 2: Form with Validation

Create a registration form with email, password, confirm password using useReducer. Include validation and submission handling.

### Problem 3: Async Data Fetching

Implement data fetching with loading, success, error states using useReducer. Handle cancellation on unmount.

---

## Summary

✅ **useReducer for complex state** with multiple sub-values  
✅ **Reducer is pure function** - no side effects  
✅ **Actions make changes explicit** - better debugging  
✅ **Immutable updates** always  
✅ **Combine with Context** for global state  
✅ **Easier to test** than useState logic  
✅ **Better TypeScript** support with discriminated unions  
✅ **Use useState for simple** state, useReducer for complex  

---

## Next Chapter

Continue to [Chapter 14: useRef - Beyond DOM References](./14-useRef.md)

---

**Chapter 12 Complete** ✅  
You now understand useReducer at a production engineer level.
