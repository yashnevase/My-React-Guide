# Chapter 26: Redux Toolkit - Modern Redux

> "Redux Toolkit is not just Redux made easier—it's Redux made right."

---

## Table of Contents
- [Why Redux Toolkit?](#why-redux-toolkit)
- [Redux Mental Model](#redux-mental-model)
- [Setting Up Redux Toolkit](#setting-up-redux-toolkit)
- [Creating Slices](#creating-slices)
- [Async Operations with createAsyncThunk](#async-operations-with-createasyncthunk)
- [RTK Query for Data Fetching](#rtk-query-for-data-fetching)
- [Best Practices](#best-practices)
- [Common Mistakes](#common-mistakes)
- [Redux vs Context vs Other Solutions](#redux-vs-context-vs-other-solutions)
- [Production Patterns](#production-patterns)
- [Performance Optimization](#performance-optimization)
- [Interview Questions](#interview-questions)
- [Practice Problems](#practice-problems)

---

## Why Redux Toolkit?

### The Old Redux Pain Points

```js
// Old Redux - Lots of boilerplate
// Action types
const ADD_TODO = 'todos/ADD_TODO';
const TOGGLE_TODO = 'todos/TOGGLE_TODO';

// Action creators
const addTodo = (text) => ({
  type: ADD_TODO,
  payload: { id: nanoid(), text, done: false }
});

const toggleTodo = (id) => ({
  type: TOGGLE_TODO,
  payload: id
});

// Reducer with immutable updates
const todosReducer = (state = [], action) => {
  switch (action.type) {
    case ADD_TODO:
      return [...state, action.payload];
    case TOGGLE_TODO:
      return state.map(todo =>
        todo.id === action.payload
          ? { ...todo, done: !todo.done }
          : todo
      );
    default:
      return state;
  }
};

// Store setup
import { createStore, combineReducers } from 'redux';
const rootReducer = combineReducers({ todos: todosReducer });
const store = createStore(rootReducer);
```

**Problems:**
- Too much boilerplate
- Manual immutable updates (easy to mess up)
- Action types as string constants
- Async logic requires middleware (redux-thunk, redux-saga)

---

### Redux Toolkit - The Modern Way

```js
import { createSlice, configureStore } from '@reduxjs/toolkit';

// Slice (combines actions + reducer)
const todosSlice = createSlice({
  name: 'todos',
  initialState: [],
  reducers: {
    addTodo: (state, action) => {
      // Looks like mutation, but Immer makes it immutable!
      state.push(action.payload);
    },
    toggleTodo: (state, action) => {
      const todo = state.find(t => t.id === action.payload);
      if (todo) {
        todo.done = !todo.done;
      }
    }
  }
});

export const { addTodo, toggleTodo } = todosSlice.actions;

// Store setup
const store = configureStore({
  reducer: {
    todos: todosSlice.reducer
  }
});
```

**Benefits:**
- Less boilerplate (one createSlice call)
- Immer integration (write "mutations", get immutability)
- Auto-generated action creators
- Auto-generated action types
- Built-in async support
- Better TypeScript support

---

## Redux Mental Model

### Core Concepts

**Redux = Predictable State Container**

```
┌─────────────────────────────────────┐
│            Redux Store              │
│  (Single source of truth)           │
│                                     │
│  {                                  │
│    user: { name: 'Alice', ... },    │
│    todos: [...],                    │
│    posts: [...]                     │
│  }                                  │
└─────────────────────────────────────┘
         ▲                    │
         │                    │
    ③ Subscribers         ① Dispatch
      notified           action
         │                    │
         │                    ▼
┌─────────────────────────────────────┐
│         Component                   │
│  useSelector(state => state.user)   │
│  dispatch(login(credentials))       │
└─────────────────────────────────────┘
         │                    ▲
         │                    │
    ④ Re-render          ② Reducer
      with new            updates
      state               state
         │                    │
         └────────────────────┘
```

**One-way Data Flow:**
1. Component dispatches action
2. Reducer receives action, calculates new state
3. Store updates, notifies subscribers
4. Component re-renders with new data

---

## Setting Up Redux Toolkit

### Installation

```bash
npm install @reduxjs/toolkit react-redux
```

### Basic Setup

```tsx
// src/store/index.ts
import { configureStore } from '@reduxjs/toolkit';
import todosReducer from './slices/todosSlice';
import userReducer from './slices/userSlice';

export const store = configureStore({
  reducer: {
    todos: todosReducer,
    user: userReducer
  },
  // Built-in middleware: thunk, serializable check, immutability check
  // DevTools enabled by default in development
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
```

---

### Provider Setup

```tsx
// src/main.tsx
import React from 'react';
import ReactDOM from 'react-dom/client';
import { Provider } from 'react-redux';
import { store } from './store';
import App from './App';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <Provider store={store}>
      <App />
    </Provider>
  </React.StrictMode>
);
```

---

### Typed Hooks (TypeScript)

```tsx
// src/store/hooks.ts
import { useDispatch, useSelector } from 'react-redux';
import type { RootState, AppDispatch } from './index';

// Use throughout app instead of plain useDispatch/useSelector
export const useAppDispatch = useDispatch.withTypes<AppDispatch>();
export const useAppSelector = useSelector.withTypes<RootState>();
```

---

## Creating Slices

### Simple Slice

```tsx
// src/store/slices/counterSlice.ts
import { createSlice, PayloadAction } from '@reduxjs/toolkit';

interface CounterState {
  value: number;
}

const initialState: CounterState = {
  value: 0
};

const counterSlice = createSlice({
  name: 'counter',
  initialState,
  reducers: {
    increment: (state) => {
      // Redux Toolkit uses Immer - this looks like mutation but isn't!
      state.value += 1;
    },
    decrement: (state) => {
      state.value -= 1;
    },
    incrementByAmount: (state, action: PayloadAction<number>) => {
      state.value += action.payload;
    },
    reset: (state) => {
      state.value = 0;
    }
  }
});

export const { increment, decrement, incrementByAmount, reset } = counterSlice.actions;
export default counterSlice.reducer;
```

---

### Using in Components

```tsx
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { increment, decrement, incrementByAmount } from '@/store/slices/counterSlice';

function Counter() {
  const count = useAppSelector(state => state.counter.value);
  const dispatch = useAppDispatch();
  
  return (
    <div>
      <h1>Count: {count}</h1>
      <button onClick={() => dispatch(increment())}>+</button>
      <button onClick={() => dispatch(decrement())}>-</button>
      <button onClick={() => dispatch(incrementByAmount(5))}>+5</button>
    </div>
  );
}
```

---

### Complex Slice with Nested State

```tsx
// src/store/slices/todosSlice.ts
import { createSlice, PayloadAction, nanoid } from '@reduxjs/toolkit';

interface Todo {
  id: string;
  text: string;
  done: boolean;
}

interface TodosState {
  items: Todo[];
  filter: 'all' | 'active' | 'completed';
}

const initialState: TodosState = {
  items: [],
  filter: 'all'
};

const todosSlice = createSlice({
  name: 'todos',
  initialState,
  reducers: {
    addTodo: {
      reducer: (state, action: PayloadAction<Todo>) => {
        state.items.push(action.payload);
      },
      // Prepare callback - runs before reducer
      prepare: (text: string) => ({
        payload: {
          id: nanoid(),
          text,
          done: false
        }
      })
    },
    toggleTodo: (state, action: PayloadAction<string>) => {
      const todo = state.items.find(t => t.id === action.payload);
      if (todo) {
        todo.done = !todo.done;
      }
    },
    removeTodo: (state, action: PayloadAction<string>) => {
      state.items = state.items.filter(t => t.id !== action.payload);
    },
    setFilter: (state, action: PayloadAction<TodosState['filter']>) => {
      state.filter = action.payload;
    },
    clearCompleted: (state) => {
      state.items = state.items.filter(t => !t.done);
    }
  }
});

export const { addTodo, toggleTodo, removeTodo, setFilter, clearCompleted } = todosSlice.actions;
export default todosSlice.reducer;

// Selectors
export const selectTodos = (state: { todos: TodosState }) => state.todos.items;
export const selectFilter = (state: { todos: TodosState }) => state.todos.filter;
export const selectFilteredTodos = (state: { todos: TodosState }) => {
  const { items, filter } = state.todos;
  
  if (filter === 'active') return items.filter(t => !t.done);
  if (filter === 'completed') return items.filter(t => t.done);
  return items;
};
```

---

## Async Operations with createAsyncThunk

### Basic Async Thunk

```tsx
// src/store/slices/userSlice.ts
import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';

interface User {
  id: number;
  name: string;
  email: string;
}

interface UserState {
  data: User | null;
  loading: boolean;
  error: string | null;
}

const initialState: UserState = {
  data: null,
  loading: false,
  error: null
};

// Async thunk
export const fetchUser = createAsyncThunk(
  'user/fetchUser',
  async (userId: number) => {
    const response = await fetch(`/api/users/${userId}`);
    if (!response.ok) throw new Error('Failed to fetch user');
    return response.json() as Promise<User>;
  }
);

const userSlice = createSlice({
  name: 'user',
  initialState,
  reducers: {
    clearUser: (state) => {
      state.data = null;
      state.error = null;
    }
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchUser.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchUser.fulfilled, (state, action: PayloadAction<User>) => {
        state.loading = false;
        state.data = action.payload;
      })
      .addCase(fetchUser.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message || 'Failed to fetch';
      });
  }
});

export const { clearUser } = userSlice.actions;
export default userSlice.reducer;
```

---

### Using Async Thunk in Components

```tsx
import { useEffect } from 'react';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { fetchUser } from '@/store/slices/userSlice';

function UserProfile({ userId }: { userId: number }) {
  const dispatch = useAppDispatch();
  const { data: user, loading, error } = useAppSelector(state => state.user);
  
  useEffect(() => {
    dispatch(fetchUser(userId));
  }, [dispatch, userId]);
  
  if (loading) return <div>Loading...</div>;
  if (error) return <div>Error: {error}</div>;
  if (!user) return <div>No user</div>;
  
  return (
    <div>
      <h1>{user.name}</h1>
      <p>{user.email}</p>
    </div>
  );
}
```

---

### Advanced Async Thunk with Cancellation

```tsx
export const searchProducts = createAsyncThunk(
  'products/search',
  async (query: string, { signal }) => {
    const response = await fetch(`/api/products/search?q=${query}`, { signal });
    return response.json();
  }
);

// In component:
function SearchResults() {
  const [query, setQuery] = useState('');
  const dispatch = useAppDispatch();
  
  useEffect(() => {
    if (!query) return;
    
    const promise = dispatch(searchProducts(query));
    
    return () => {
      // Cancel previous search when query changes
      promise.abort();
    };
  }, [dispatch, query]);
}
```

---

## RTK Query for Data Fetching

### Setting Up RTK Query

```tsx
// src/store/api/apiSlice.ts
import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';

interface Post {
  id: number;
  title: string;
  body: string;
  userId: number;
}

export const apiSlice = createApi({
  reducerPath: 'api',
  baseQuery: fetchBaseQuery({ baseUrl: '/api' }),
  tagTypes: ['Post', 'User'],
  endpoints: (builder) => ({
    // Query: GET requests
    getPosts: builder.query<Post[], void>({
      query: () => '/posts',
      providesTags: ['Post']
    }),
    getPost: builder.query<Post, number>({
      query: (id) => `/posts/${id}`,
      providesTags: (result, error, id) => [{ type: 'Post', id }]
    }),
    
    // Mutation: POST/PUT/DELETE requests
    addPost: builder.mutation<Post, Partial<Post>>({
      query: (post) => ({
        url: '/posts',
        method: 'POST',
        body: post
      }),
      invalidatesTags: ['Post'] // Refetch posts after adding
    }),
    updatePost: builder.mutation<Post, { id: number; data: Partial<Post> }>({
      query: ({ id, data }) => ({
        url: `/posts/${id}`,
        method: 'PUT',
        body: data
      }),
      invalidatesTags: (result, error, { id }) => [{ type: 'Post', id }]
    }),
    deletePost: builder.mutation<void, number>({
      query: (id) => ({
        url: `/posts/${id}`,
        method: 'DELETE'
      }),
      invalidatesTags: ['Post']
    })
  })
});

export const {
  useGetPostsQuery,
  useGetPostQuery,
  useAddPostMutation,
  useUpdatePostMutation,
  useDeletePostMutation
} = apiSlice;
```

---

### Add to Store

```tsx
import { configureStore } from '@reduxjs/toolkit';
import { apiSlice } from './api/apiSlice';

export const store = configureStore({
  reducer: {
    [apiSlice.reducerPath]: apiSlice.reducer,
    // other reducers...
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware().concat(apiSlice.middleware)
});
```

---

### Using RTK Query in Components

```tsx
import { useGetPostsQuery, useAddPostMutation, useDeletePostMutation } from '@/store/api/apiSlice';

function PostsList() {
  const { data: posts, isLoading, error } = useGetPostsQuery();
  const [addPost, { isLoading: isAdding }] = useAddPostMutation();
  const [deletePost] = useDeletePostMutation();
  
  const handleAdd = async () => {
    try {
      await addPost({ title: 'New Post', body: 'Content' }).unwrap();
      alert('Post added!');
    } catch (err) {
      alert('Failed to add post');
    }
  };
  
  if (isLoading) return <div>Loading...</div>;
  if (error) return <div>Error loading posts</div>;
  
  return (
    <div>
      <button onClick={handleAdd} disabled={isAdding}>
        Add Post
      </button>
      <ul>
        {posts?.map(post => (
          <li key={post.id}>
            {post.title}
            <button onClick={() => deletePost(post.id)}>Delete</button>
          </li>
        ))}
      </ul>
    </div>
  );
}
```

**RTK Query Benefits:**
- Automatic caching
- Automatic refetching
- Request deduplication
- Optimistic updates
- Invalidation and cache management
- Loading/error states built-in

---

## Best Practices

### 1. Normalize State Structure

```tsx
// ❌ Bad: Nested, denormalized
interface BadState {
  posts: Array<{
    id: number;
    title: string;
    author: {
      id: number;
      name: string;
    };
    comments: Array<{
      id: number;
      text: string;
    }>;
  }>;
}

// ✅ Good: Flat, normalized
interface GoodState {
  posts: {
    byId: { [id: number]: Post };
    allIds: number[];
  };
  users: {
    byId: { [id: number]: User };
    allIds: number[];
  };
  comments: {
    byId: { [id: number]: Comment };
    allIds: number[];
  };
}

// Use createEntityAdapter
import { createEntityAdapter } from '@reduxjs/toolkit';

const postsAdapter = createEntityAdapter<Post>();

const postsSlice = createSlice({
  name: 'posts',
  initialState: postsAdapter.getInitialState(),
  reducers: {
    addPost: postsAdapter.addOne,
    addPosts: postsAdapter.addMany,
    updatePost: postsAdapter.updateOne,
    removePost: postsAdapter.removeOne
  }
});

// Built-in selectors
export const {
  selectAll: selectAllPosts,
  selectById: selectPostById,
  selectIds: selectPostIds
} = postsAdapter.getSelectors((state: RootState) => state.posts);
```

---

### 2. Use Selectors with Reselect

```tsx
import { createSelector } from '@reduxjs/toolkit';

// Input selectors
const selectTodos = (state: RootState) => state.todos.items;
const selectFilter = (state: RootState) => state.todos.filter;

// Memoized selector
export const selectFilteredTodos = createSelector(
  [selectTodos, selectFilter],
  (todos, filter) => {
    switch (filter) {
      case 'active':
        return todos.filter(t => !t.done);
      case 'completed':
        return todos.filter(t => t.done);
      default:
        return todos;
    }
  }
);

// Only recalculates when todos or filter changes
// If neither changed, returns cached result
```

---

### 3. Colocate Slices with Features

```
src/
  features/
    todos/
      TodoList.tsx
      TodoItem.tsx
      todosSlice.ts      # Redux slice
      todosSlice.test.ts
    users/
      UserProfile.tsx
      usersSlice.ts
  store/
    index.ts              # Configure store
    hooks.ts              # Typed hooks
```

---

### 4. Handle Loading States Properly

```tsx
interface AsyncState<T> {
  data: T | null;
  status: 'idle' | 'loading' | 'succeeded' | 'failed';
  error: string | null;
}

// In component:
const { data, status, error } = useAppSelector(state => state.user);

if (status === 'loading') return <Spinner />;
if (status === 'failed') return <Error message={error} />;
if (status === 'succeeded' && !data) return <Empty />;
if (status === 'succeeded') return <UserData user={data} />;

return null; // idle state
```

---

## Common Mistakes

### Mistake 1: Mutating State Outside Immer

```tsx
// ❌ Bad: Trying to "mutate" in selector
const selectSortedTodos = (state: RootState) => {
  return state.todos.sort((a, b) => a.text.localeCompare(b.text));
  // This actually mutates the original array!
};

// ✅ Good: Create new array
const selectSortedTodos = (state: RootState) => {
  return [...state.todos].sort((a, b) => a.text.localeCompare(b.text));
};

// ✅ Better: Use createSelector (memoized)
const selectSortedTodos = createSelector(
  [(state: RootState) => state.todos],
  (todos) => [...todos].sort((a, b) => a.text.localeCompare(b.text))
);
```

---

### Mistake 2: Storing Derived State

```tsx
// ❌ Bad: Storing derived values
interface BadTodosState {
  items: Todo[];
  completedCount: number; // Derived from items!
  activeCount: number;    // Derived from items!
}

// Requires manual synchronization:
reducers: {
  toggleTodo: (state, action) => {
    const todo = state.items.find(t => t.id === action.payload);
    if (todo) {
      todo.done = !todo.done;
      // Manually update counts - error-prone!
      if (todo.done) {
        state.completedCount++;
        state.activeCount--;
      } else {
        state.completedCount--;
        state.activeCount++;
      }
    }
  }
}

// ✅ Good: Calculate with selectors
interface GoodTodosState {
  items: Todo[];
}

export const selectCompletedCount = createSelector(
  [(state: RootState) => state.todos.items],
  (items) => items.filter(t => t.done).length
);

export const selectActiveCount = createSelector(
  [(state: RootState) => state.todos.items],
  (items) => items.filter(t => !t.done).length
);
```

---

### Mistake 3: Too Much in Redux

```tsx
// ❌ Bad: Everything in Redux
dispatch(setMousePosition({ x, y })); // UI state
dispatch(setFormValue(value));        // Form state
dispatch(setIsMenuOpen(true));        // Local UI state

// ✅ Good: Only global/shared state in Redux
const [mousePos, setMousePos] = useState({ x: 0, y: 0 }); // Local
const [formValue, setFormValue] = useState('');            // Local
const [menuOpen, setMenuOpen] = useState(false);           // Local

// Redux for:
dispatch(loginUser(credentials));     // Global auth state
dispatch(fetchPosts());                // Server data
dispatch(updateUserPreferences());     // Persisted preferences
```

---

## Redux vs Context vs Other Solutions

### When to Use Redux

✅ **Use Redux when:**
- State shared across many components
- Complex state logic
- Need middleware (logging, analytics, persistence)
- Time-travel debugging important
- Large team needs predictable patterns

❌ **Don't use Redux when:**
- Simple app with minimal state
- State only used in one subtree
- Just passing props 2-3 levels
- Quick prototype

---

### Comparison Table

| Feature | Redux Toolkit | Context API | Zustand | Jotai |
|---------|--------------|-------------|---------|-------|
| Boilerplate | Medium | Low | Very Low | Very Low |
| Performance | Excellent | Poor* | Excellent | Excellent |
| DevTools | ✅ Excellent | ❌ Limited | ✅ Good | ✅ Good |
| Middleware | ✅ Yes | ❌ No | ⚠️ Limited | ⚠️ Limited |
| TypeScript | ✅ Excellent | ✅ Good | ✅ Excellent | ✅ Excellent |
| Learning Curve | Medium | Low | Low | Low |
| Ecosystem | ✅ Huge | ⚠️ Limited | ⚠️ Growing | ⚠️ Growing |
| Server State | RTK Query | Manual | React Query | Jotai Query |

*Context causes re-renders of all consumers when any value changes

---

## Production Patterns

### Pattern 1: Optimistic Updates

```tsx
const updatePost = createAsyncThunk(
  'posts/update',
  async ({ id, data }: { id: number; data: Partial<Post> }, { rejectWithValue }) => {
    try {
      const response = await fetch(`/api/posts/${id}`, {
        method: 'PUT',
        body: JSON.stringify(data)
      });
      return response.json();
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

const postsSlice = createSlice({
  name: 'posts',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(updatePost.pending, (state, action) => {
        // Optimistic update
        const post = state.find(p => p.id === action.meta.arg.id);
        if (post) {
          Object.assign(post, action.meta.arg.data);
        }
      })
      .addCase(updatePost.rejected, (state, action) => {
        // Rollback on error
        // Fetch from server or revert to cached value
      });
  }
});
```

---

### Pattern 2: Request Deduplication

```tsx
// RTK Query automatically deduplicates:
function ComponentA() {
  const { data } = useGetUserQuery(1); // Makes request
}

function ComponentB() {
  const { data } = useGetUserQuery(1); // Reuses same request
}

// Both components share same data, only one network request
```

---

### Pattern 3: Pagination

```tsx
const apiSlice = createApi({
  baseQuery: fetchBaseQuery({ baseUrl: '/api' }),
  endpoints: (builder) => ({
    getPosts: builder.query<PostsResponse, { page: number; limit: number }>({
      query: ({ page, limit }) => `/posts?page=${page}&limit=${limit}`,
      serializeQueryArgs: ({ endpointName }) => endpointName,
      merge: (currentCache, newItems, { arg }) => {
        if (arg.page === 1) {
          return newItems;
        }
        return {
          ...newItems,
          data: [...currentCache.data, ...newItems.data]
        };
      },
      forceRefetch: ({ currentArg, previousArg }) => {
        return currentArg?.page !== previousArg?.page;
      }
    })
  })
});

// In component:
function InfiniteList() {
  const [page, setPage] = useState(1);
  const { data, isFetching } = useGetPostsQuery({ page, limit: 20 });
  
  const loadMore = () => setPage(p => p + 1);
  
  return (
    <div>
      {data?.data.map(post => <PostCard key={post.id} post={post} />)}
      <button onClick={loadMore} disabled={isFetching}>
        Load More
      </button>
    </div>
  );
}
```

---

## Performance Optimization

### 1. Select Only What You Need

```tsx
// ❌ Bad: Selecting entire state
const state = useAppSelector(state => state.todos);
const completedCount = state.items.filter(t => t.done).length;
// Re-renders whenever ANY todos state changes

// ✅ Good: Select specific data
const completedCount = useAppSelector(state =>
  state.todos.items.filter(t => t.done).length
);
// Still recalculates on every render

// ✅ Better: Memoized selector
const completedCount = useAppSelector(selectCompletedCount);
// Only recalculates when todos change
```

---

### 2. Avoid Creating New Objects in Selectors

```tsx
// ❌ Bad: New object every time
const todoData = useAppSelector(state => ({
  items: state.todos.items,
  filter: state.todos.filter
}));
// New object reference every render → re-renders even if data same

// ✅ Good: Select primitives separately
const items = useAppSelector(state => state.todos.items);
const filter = useAppSelector(state => state.todos.filter);

// ✅ Or use createSelector
const selectTodoData = createSelector(
  [state => state.todos.items, state => state.todos.filter],
  (items, filter) => ({ items, filter })
);
const todoData = useAppSelector(selectTodoData);
```

---

### 3. Batch Updates

```tsx
import { batch } from 'react-redux';

// Multiple dispatches cause multiple re-renders
dispatch(action1());
dispatch(action2());
dispatch(action3());

// Batch into single re-render
batch(() => {
  dispatch(action1());
  dispatch(action2());
  dispatch(action3());
});
```

---

## Interview Questions

### Mid Level

**Q: Explain how Redux Toolkit improves upon traditional Redux.**

✅ **Strong Answer**:
"Redux Toolkit solves traditional Redux pain points:

**1. Less Boilerplate**
Old Redux required separate action types, action creators, and reducers:
```js
// 20+ lines of code
const ADD_TODO = 'ADD_TODO';
const addTodo = (text) => ({ type: ADD_TODO, payload: text });
const reducer = (state, action) => { switch... }
```

RTK's createSlice combines them:
```js
// 5 lines
const slice = createSlice({
  name: 'todos',
  initialState: [],
  reducers: { addTodo: (state, action) => { state.push(action.payload) } }
});
```

**2. Immer Integration**
Old Redux required careful immutable updates:
```js
return { ...state, items: state.items.map(item => item.id === id ? { ...item, done: !item.done } : item) }
```

RTK uses Immer - write "mutations":
```js
const todo = state.find(t => t.id === id);
todo.done = !todo.done;
```

**3. Built-in Async**
Old Redux needed redux-thunk manually. RTK includes createAsyncThunk with automatic loading states.

**4. RTK Query**
Replaces redux-thunk + manual caching with declarative data fetching, automatic caching, and request deduplication.

In production, RTK reduced our Redux code by 60% while adding type safety."

---

**Q: When would you choose Redux over Context API?**

✅ **Strong Answer**:
"Context API has a fatal flaw: all consumers re-render when any value changes.

**Example Problem:**
```jsx
const AppContext = createContext();

function Provider({ children }) {
  const [user, setUser] = useState(null);
  const [theme, setTheme] = useState('light');
  
  return (
    <AppContext.Provider value={{ user, theme, setUser, setTheme }}>
      {children}
    </AppContext.Provider>
  );
}
```

Every component using `useContext(AppContext)` re-renders when theme OR user changes, even if they only use one.

**When to choose Redux:**

1. **Multiple state slices** - Different components need different data
2. **Complex updates** - State depends on other state (normalized data)
3. **Performance critical** - Many components, need selective subscriptions
4. **Middleware needed** - Logging, persistence, analytics
5. **Dev tools important** - Time-travel debugging
6. **Large team** - Need predictable patterns

**When Context is fine:**

1. **Truly global, changes rarely** - Theme, locale, auth status
2. **Small app** - Few components, simple state
3. **Localized subtree** - State only for one section of app

**Real example:**
E-commerce dashboard with 100+ components. Started with Context, saw performance issues - theme changes re-rendered entire app (300ms). Switched to Redux Toolkit, selective subscriptions reduced to 16ms.

I use both: Redux for data/complex state, Context for simple global values (theme, auth)."

---

### Senior Level

**Q: How would you design a Redux store for a complex e-commerce application?**

✅ **Strong Answer**:
```tsx
// Normalized structure with entity adapters

// Products
const productsAdapter = createEntityAdapter<Product>();
const productsSlice = createSlice({
  name: 'products',
  initialState: productsAdapter.getInitialState(),
  reducers: {
    // CRUD operations
  }
});

// Cart
interface CartState {
  items: { [productId: string]: { quantity: number } };
  checkoutStatus: 'idle' | 'pending' | 'succeeded' | 'failed';
}

// Orders
const ordersAdapter = createEntityAdapter<Order>({
  sortComparer: (a, b) => b.createdAt - a.createdAt
});

// Store structure:
{
  products: {
    ids: [1, 2, 3],
    entities: { 1: {...}, 2: {...} }
  },
  cart: {
    items: { '1': { quantity: 2 }, '3': { quantity: 1 } },
    checkoutStatus: 'idle'
  },
  orders: {
    ids: [101, 102],
    entities: { 101: {...}, 102: {...} }
  },
  ui: {
    filters: { category: 'electronics', priceRange: [0, 1000] },
    sort: 'price-asc',
    view: 'grid'
  },
  user: { ... },
  api: { ... } // RTK Query
}
```

**Design principles:**

**1. Normalize data** - Avoid duplication, easy updates
**2. Separate domains** - Products, cart, orders are independent
**3. UI state separate** - Filters/sort don't mix with data
**4. Use entity adapters** - Built-in CRUD, sorted collections
**5. RTK Query for API** - Automatic caching, background refetch

**Selectors for derived data:**
```tsx
const selectCartTotal = createSelector(
  [state => state.cart.items, state => state.products.entities],
  (items, products) =>
    Object.entries(items).reduce((total, [id, { quantity }]) =>
      total + products[id].price * quantity, 0
    )
);
```

**Performance optimizations:**
1. Memoized selectors (only recompute when inputs change)
2. Entity normalization (update one item, not whole list)
3. RTK Query (request deduplication, automatic caching)
4. Code splitting (lazy load slices with features)

This architecture scaled to 500k+ products with instant updates."

---

## Practice Problems

### Problem 1: Build a Todo App with Redux Toolkit

Requirements:
- Add, toggle, delete todos
- Filter (all/active/completed)
- Persist to localStorage
- TypeScript

### Problem 2: Implement Undo/Redo

Add undo/redo functionality to the counter slice.

### Problem 3: Optimize Selectors

This selector has performance issues. Fix it:
```tsx
const selectExpensiveData = (state: RootState) => {
  return state.items
    .filter(item => item.active)
    .map(item => ({
      ...item,
      total: item.price * item.quantity
    }))
    .sort((a, b) => b.total - a.total);
};
```

---

## Summary

✅ **Redux Toolkit reduces boilerplate** with createSlice  
✅ **Immer enables "mutable" updates** (actually immutable)  
✅ **createAsyncThunk handles async logic** with automatic loading states  
✅ **RTK Query replaces manual data fetching** with declarative API  
✅ **Normalize state structure** with entity adapters  
✅ **Use selectors** for derived data (memoized with createSelector)  
✅ **Choose Redux over Context** for complex, performance-critical state  
✅ **Keep UI state local** - only global data in Redux  

---

## Next Chapter

Continue to [Chapter 27: Forms - Controlled vs Uncontrolled](./27-forms.md)

---

**Chapter 26 Complete** ✅  
You now understand Redux Toolkit at a production engineer level.
