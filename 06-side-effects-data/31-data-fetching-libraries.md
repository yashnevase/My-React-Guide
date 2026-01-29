# Chapter 31: Data Fetching Libraries (React Query, SWR)

> "Stop reinventing data fetching. Use battle-tested libraries that handle caching, revalidation, and synchronization."

---

## Table of Contents
- [Why Data Fetching Libraries?](#why-data-fetching-libraries)
- [React Query (TanStack Query)](#react-query-tanstack-query)
- [SWR](#swr)
- [Comparison](#comparison)
- [Advanced Patterns](#advanced-patterns)
- [Mutations](#mutations)
- [Optimistic Updates](#optimistic-updates)
- [Infinite Queries](#infinite-queries)
- [Production Patterns](#production-patterns)
- [Interview Questions](#interview-questions)

---

## Why Data Fetching Libraries?

### Problems with Manual Fetching

```tsx
// ❌ Manual fetching - lots of boilerplate
function UserList() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  
  useEffect(() => {
    let cancelled = false;
    
    fetch('/api/users')
      .then(res => res.json())
      .then(data => {
        if (!cancelled) {
          setUsers(data);
          setLoading(false);
        }
      })
      .catch(err => {
        if (!cancelled) {
          setError(err);
          setLoading(false);
        }
      });
    
    return () => {
      cancelled = true;
    };
  }, []);
  
  if (loading) return <Spinner />;
  if (error) return <Error error={error} />;
  
  return (
    <ul>
      {users.map(user => (
        <li key={user.id}>{user.name}</li>
      ))}
    </ul>
  );
}
```

**Problems:**
- ❌ Lots of boilerplate
- ❌ No caching
- ❌ No background refetching
- ❌ No deduplication
- ❌ Race conditions
- ❌ No retry logic
- ❌ Manual loading/error states

---

### Solution: Data Fetching Libraries

```tsx
// ✅ React Query - clean and powerful
function UserList() {
  const { data: users, isLoading, error } = useQuery({
    queryKey: ['users'],
    queryFn: () => fetch('/api/users').then(res => res.json())
  });
  
  if (isLoading) return <Spinner />;
  if (error) return <Error error={error} />;
  
  return (
    <ul>
      {users.map(user => (
        <li key={user.id}>{user.name}</li>
      ))}
    </ul>
  );
}
```

**Benefits:**
- ✅ Automatic caching
- ✅ Background refetching
- ✅ Request deduplication
- ✅ Automatic retries
- ✅ Stale-while-revalidate
- ✅ Optimistic updates
- ✅ Pagination & infinite scroll
- ✅ DevTools

---

## React Query (TanStack Query)

### Installation

```bash
npm install @tanstack/react-query
```

---

### Setup

```tsx
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5, // 5 minutes
      cacheTime: 1000 * 60 * 30, // 30 minutes
      retry: 3,
      refetchOnWindowFocus: true
    }
  }
});

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <YourApp />
    </QueryClientProvider>
  );
}
```

---

### Basic Query

```tsx
import { useQuery } from '@tanstack/react-query';

function UserProfile({ userId }: { userId: string }) {
  const { data: user, isLoading, error } = useQuery({
    queryKey: ['user', userId],
    queryFn: async () => {
      const response = await fetch(`/api/users/${userId}`);
      if (!response.ok) {
        throw new Error('Failed to fetch user');
      }
      return response.json();
    }
  });
  
  if (isLoading) return <Spinner />;
  if (error) return <Error error={error} />;
  
  return <div>{user.name}</div>;
}
```

---

### Query States

```tsx
function UserProfile({ userId }: { userId: string }) {
  const {
    data,
    isLoading,      // Initial loading
    isFetching,     // Any fetch (including background)
    isError,
    error,
    isSuccess,
    status          // 'pending' | 'error' | 'success'
  } = useQuery({
    queryKey: ['user', userId],
    queryFn: fetchUser
  });
  
  if (isLoading) return <Spinner />;
  if (isError) return <Error error={error} />;
  
  return (
    <div>
      {user.name}
      {isFetching && <span>Updating...</span>}
    </div>
  );
}
```

---

### Dependent Queries

```tsx
function UserPosts({ userId }: { userId: string }) {
  // First query: fetch user
  const { data: user } = useQuery({
    queryKey: ['user', userId],
    queryFn: () => fetchUser(userId)
  });
  
  // Second query: fetch posts (depends on user)
  const { data: posts } = useQuery({
    queryKey: ['posts', user?.id],
    queryFn: () => fetchUserPosts(user!.id),
    enabled: !!user // Only run when user exists
  });
  
  return (
    <div>
      <h1>{user?.name}</h1>
      <ul>
        {posts?.map(post => (
          <li key={post.id}>{post.title}</li>
        ))}
      </ul>
    </div>
  );
}
```

---

### Parallel Queries

```tsx
function Dashboard() {
  const users = useQuery({
    queryKey: ['users'],
    queryFn: fetchUsers
  });
  
  const posts = useQuery({
    queryKey: ['posts'],
    queryFn: fetchPosts
  });
  
  const comments = useQuery({
    queryKey: ['comments'],
    queryFn: fetchComments
  });
  
  if (users.isLoading || posts.isLoading || comments.isLoading) {
    return <Spinner />;
  }
  
  return (
    <div>
      <div>Users: {users.data.length}</div>
      <div>Posts: {posts.data.length}</div>
      <div>Comments: {comments.data.length}</div>
    </div>
  );
}

// Or use useQueries for dynamic parallel queries
function Dashboard() {
  const results = useQueries({
    queries: [
      { queryKey: ['users'], queryFn: fetchUsers },
      { queryKey: ['posts'], queryFn: fetchPosts },
      { queryKey: ['comments'], queryFn: fetchComments }
    ]
  });
  
  const isLoading = results.some(result => result.isLoading);
  
  if (isLoading) return <Spinner />;
  
  const [users, posts, comments] = results.map(r => r.data);
  
  return <div>...</div>;
}
```

---

## SWR

### Installation

```bash
npm install swr
```

---

### Basic Usage

```tsx
import useSWR from 'swr';

const fetcher = (url: string) => fetch(url).then(res => res.json());

function UserProfile({ userId }: { userId: string }) {
  const { data: user, error, isLoading } = useSWR(
    `/api/users/${userId}`,
    fetcher
  );
  
  if (isLoading) return <Spinner />;
  if (error) return <Error error={error} />;
  
  return <div>{user.name}</div>;
}
```

---

### Global Configuration

```tsx
import { SWRConfig } from 'swr';

function App() {
  return (
    <SWRConfig
      value={{
        fetcher: (url: string) => fetch(url).then(res => res.json()),
        revalidateOnFocus: true,
        revalidateOnReconnect: true,
        dedupingInterval: 2000
      }}
    >
      <YourApp />
    </SWRConfig>
  );
}
```

---

### Conditional Fetching

```tsx
function UserPosts({ userId }: { userId: string | null }) {
  // Only fetch if userId exists
  const { data: posts } = useSWR(
    userId ? `/api/users/${userId}/posts` : null,
    fetcher
  );
  
  return posts ? <PostList posts={posts} /> : <div>No user selected</div>;
}
```

---

### Mutation with SWR

```tsx
import useSWR, { mutate } from 'swr';

function UserProfile({ userId }: { userId: string }) {
  const { data: user } = useSWR(`/api/users/${userId}`, fetcher);
  
  const updateUser = async (updates: Partial<User>) => {
    // Optimistic update
    mutate(
      `/api/users/${userId}`,
      { ...user, ...updates },
      false // Don't revalidate yet
    );
    
    // Send to server
    await fetch(`/api/users/${userId}`, {
      method: 'PATCH',
      body: JSON.stringify(updates)
    });
    
    // Revalidate
    mutate(`/api/users/${userId}`);
  };
  
  return (
    <div>
      <h1>{user?.name}</h1>
      <button onClick={() => updateUser({ name: 'New Name' })}>
        Update Name
      </button>
    </div>
  );
}
```

---

## Comparison

### React Query vs SWR

| Feature | React Query | SWR |
|---------|------------|-----|
| Bundle size | ~13KB | ~5KB |
| Learning curve | Medium | Easy |
| DevTools | ✅ Yes | ❌ No |
| Mutations | ✅ Built-in | ⚠️ Manual |
| Infinite queries | ✅ Built-in | ⚠️ Manual |
| Optimistic updates | ✅ Easy | ⚠️ Manual |
| Pagination | ✅ Built-in | ⚠️ Manual |
| Query cancellation | ✅ Built-in | ❌ No |
| TypeScript | ✅ Excellent | ✅ Good |
| Popularity | Very High | High |

---

### When to Use Each

**React Query:**
- Complex apps with mutations
- Need DevTools
- Want built-in pagination/infinite scroll
- Need query cancellation
- Want optimistic updates

**SWR:**
- Simple data fetching
- Want smaller bundle
- Focus on GET requests
- Prefer simplicity
- Vercel ecosystem

---

## Advanced Patterns

### Prefetching (React Query)

```tsx
import { useQueryClient } from '@tanstack/react-query';

function UserList() {
  const queryClient = useQueryClient();
  
  const { data: users } = useQuery({
    queryKey: ['users'],
    queryFn: fetchUsers
  });
  
  const prefetchUser = (userId: string) => {
    queryClient.prefetchQuery({
      queryKey: ['user', userId],
      queryFn: () => fetchUser(userId)
    });
  };
  
  return (
    <ul>
      {users?.map(user => (
        <li
          key={user.id}
          onMouseEnter={() => prefetchUser(user.id)}
        >
          <Link to={`/users/${user.id}`}>{user.name}</Link>
        </li>
      ))}
    </ul>
  );
}
```

---

### Polling

```tsx
// React Query
function LiveStats() {
  const { data: stats } = useQuery({
    queryKey: ['stats'],
    queryFn: fetchStats,
    refetchInterval: 5000 // Poll every 5 seconds
  });
  
  return <div>Active users: {stats?.activeUsers}</div>;
}

// SWR
function LiveStats() {
  const { data: stats } = useSWR('/api/stats', fetcher, {
    refreshInterval: 5000
  });
  
  return <div>Active users: {stats?.activeUsers}</div>;
}
```

---

### Stale While Revalidate

```tsx
// React Query
const { data } = useQuery({
  queryKey: ['users'],
  queryFn: fetchUsers,
  staleTime: 1000 * 60 * 5, // Data fresh for 5 minutes
  cacheTime: 1000 * 60 * 30 // Keep in cache for 30 minutes
});

// SWR (built-in behavior)
const { data } = useSWR('/api/users', fetcher);
// Automatically shows cached data while revalidating
```

---

## Mutations

### React Query Mutations

```tsx
import { useMutation, useQueryClient } from '@tanstack/react-query';

function CreateUserForm() {
  const queryClient = useQueryClient();
  
  const mutation = useMutation({
    mutationFn: (newUser: CreateUserData) => {
      return fetch('/api/users', {
        method: 'POST',
        body: JSON.stringify(newUser)
      }).then(res => res.json());
    },
    onSuccess: () => {
      // Invalidate and refetch users query
      queryClient.invalidateQueries({ queryKey: ['users'] });
    }
  });
  
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    mutation.mutate({ name: 'Alice', email: 'alice@example.com' });
  };
  
  return (
    <form onSubmit={handleSubmit}>
      <button type="submit" disabled={mutation.isPending}>
        {mutation.isPending ? 'Creating...' : 'Create User'}
      </button>
      {mutation.isError && <div>Error: {mutation.error.message}</div>}
      {mutation.isSuccess && <div>User created!</div>}
    </form>
  );
}
```

---

### Mutation with Variables

```tsx
function UpdateUserForm({ userId }: { userId: string }) {
  const queryClient = useQueryClient();
  
  const mutation = useMutation({
    mutationFn: ({ id, updates }: { id: string; updates: Partial<User> }) => {
      return fetch(`/api/users/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(updates)
      }).then(res => res.json());
    },
    onSuccess: (data, variables) => {
      // Update cache
      queryClient.setQueryData(['user', variables.id], data);
    }
  });
  
  const handleUpdate = () => {
    mutation.mutate({
      id: userId,
      updates: { name: 'New Name' }
    });
  };
  
  return (
    <button onClick={handleUpdate}>
      Update User
    </button>
  );
}
```

---

## Optimistic Updates

### React Query Optimistic Update

```tsx
function TodoItem({ todo }: { todo: Todo }) {
  const queryClient = useQueryClient();
  
  const mutation = useMutation({
    mutationFn: (updates: Partial<Todo>) => {
      return fetch(`/api/todos/${todo.id}`, {
        method: 'PATCH',
        body: JSON.stringify(updates)
      }).then(res => res.json());
    },
    onMutate: async (updates) => {
      // Cancel outgoing refetches
      await queryClient.cancelQueries({ queryKey: ['todos'] });
      
      // Snapshot previous value
      const previousTodos = queryClient.getQueryData(['todos']);
      
      // Optimistically update
      queryClient.setQueryData(['todos'], (old: Todo[]) =>
        old.map(t => t.id === todo.id ? { ...t, ...updates } : t)
      );
      
      // Return context with snapshot
      return { previousTodos };
    },
    onError: (err, updates, context) => {
      // Rollback on error
      queryClient.setQueryData(['todos'], context?.previousTodos);
    },
    onSettled: () => {
      // Refetch after error or success
      queryClient.invalidateQueries({ queryKey: ['todos'] });
    }
  });
  
  const toggleComplete = () => {
    mutation.mutate({ completed: !todo.completed });
  };
  
  return (
    <div>
      <input
        type="checkbox"
        checked={todo.completed}
        onChange={toggleComplete}
      />
      {todo.text}
    </div>
  );
}
```

---

## Infinite Queries

### React Query Infinite Scroll

```tsx
import { useInfiniteQuery } from '@tanstack/react-query';

interface PostsResponse {
  posts: Post[];
  nextCursor: number | null;
}

function InfinitePostList() {
  const {
    data,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage
  } = useInfiniteQuery({
    queryKey: ['posts'],
    queryFn: async ({ pageParam = 0 }) => {
      const response = await fetch(`/api/posts?cursor=${pageParam}`);
      return response.json() as Promise<PostsResponse>;
    },
    getNextPageParam: (lastPage) => lastPage.nextCursor,
    initialPageParam: 0
  });
  
  return (
    <div>
      {data?.pages.map((page, i) => (
        <div key={i}>
          {page.posts.map(post => (
            <div key={post.id}>{post.title}</div>
          ))}
        </div>
      ))}
      
      {hasNextPage && (
        <button
          onClick={() => fetchNextPage()}
          disabled={isFetchingNextPage}
        >
          {isFetchingNextPage ? 'Loading...' : 'Load More'}
        </button>
      )}
    </div>
  );
}
```

---

### Infinite Scroll with Intersection Observer

```tsx
function InfinitePostList() {
  const {
    data,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage
  } = useInfiniteQuery({
    queryKey: ['posts'],
    queryFn: fetchPosts,
    getNextPageParam: (lastPage) => lastPage.nextCursor,
    initialPageParam: 0
  });
  
  const observerRef = useRef<IntersectionObserver>();
  const lastPostRef = useCallback((node: HTMLDivElement) => {
    if (isFetchingNextPage) return;
    
    if (observerRef.current) observerRef.current.disconnect();
    
    observerRef.current = new IntersectionObserver(entries => {
      if (entries[0].isIntersecting && hasNextPage) {
        fetchNextPage();
      }
    });
    
    if (node) observerRef.current.observe(node);
  }, [isFetchingNextPage, hasNextPage, fetchNextPage]);
  
  return (
    <div>
      {data?.pages.map((page, i) => (
        <div key={i}>
          {page.posts.map((post, index) => {
            const isLastPost = i === data.pages.length - 1 &&
                              index === page.posts.length - 1;
            
            return (
              <div
                key={post.id}
                ref={isLastPost ? lastPostRef : undefined}
              >
                {post.title}
              </div>
            );
          })}
        </div>
      ))}
      
      {isFetchingNextPage && <Spinner />}
    </div>
  );
}
```

---

## Production Patterns

### Custom Query Hook

```tsx
function useUser(userId: string) {
  return useQuery({
    queryKey: ['user', userId],
    queryFn: async () => {
      const response = await fetch(`/api/users/${userId}`);
      if (!response.ok) {
        throw new Error('Failed to fetch user');
      }
      return response.json();
    },
    staleTime: 1000 * 60 * 5,
    retry: 3
  });
}

// Usage
function UserProfile({ userId }: { userId: string }) {
  const { data: user, isLoading, error } = useUser(userId);
  
  if (isLoading) return <Spinner />;
  if (error) return <Error error={error} />;
  
  return <div>{user.name}</div>;
}
```

---

### API Client Integration

```tsx
class APIClient {
  async getUser(id: string): Promise<User> {
    const response = await fetch(`/api/users/${id}`);
    if (!response.ok) throw new Error('Failed to fetch user');
    return response.json();
  }
  
  async updateUser(id: string, updates: Partial<User>): Promise<User> {
    const response = await fetch(`/api/users/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(updates)
    });
    if (!response.ok) throw new Error('Failed to update user');
    return response.json();
  }
}

const api = new APIClient();

// Custom hooks
function useUser(userId: string) {
  return useQuery({
    queryKey: ['user', userId],
    queryFn: () => api.getUser(userId)
  });
}

function useUpdateUser() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: ({ id, updates }: { id: string; updates: Partial<User> }) =>
      api.updateUser(id, updates),
    onSuccess: (data, variables) => {
      queryClient.setQueryData(['user', variables.id], data);
    }
  });
}
```

---

### Error Handling

```tsx
import { QueryClient } from '@tanstack/react-query';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: (failureCount, error: any) => {
        // Don't retry on 4xx errors
        if (error?.status >= 400 && error?.status < 500) {
          return false;
        }
        // Retry up to 3 times for other errors
        return failureCount < 3;
      },
      onError: (error) => {
        console.error('Query error:', error);
        // Show toast notification
        toast.error('Failed to load data');
      }
    },
    mutations: {
      onError: (error) => {
        console.error('Mutation error:', error);
        toast.error('Failed to save changes');
      }
    }
  }
});
```

---

## Interview Questions

### Mid Level

**Q: What problems do data fetching libraries like React Query and SWR solve? When would you use them?**

✅ **Strong Answer**:
"Data fetching libraries solve common problems with manual data fetching:

**Problems they solve:**

1. **Caching**: Avoid refetching same data
2. **Deduplication**: Multiple components requesting same data = one request
3. **Background updates**: Keep data fresh automatically
4. **Loading/error states**: Automatic state management
5. **Race conditions**: Handle out-of-order responses
6. **Stale data**: Show cached data while revalidating

**Manual fetching:**
```tsx
// ❌ Lots of boilerplate
function UserProfile({ userId }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  useEffect(() => {
    let cancelled = false;
    
    setLoading(true);
    fetch(`/api/users/${userId}`)
      .then(res => res.json())
      .then(data => {
        if (!cancelled) {
          setUser(data);
          setLoading(false);
        }
      })
      .catch(err => {
        if (!cancelled) {
          setError(err);
          setLoading(false);
        }
      });
    
    return () => { cancelled = true; };
  }, [userId]);
  
  // No caching, no background updates, manual cleanup
}
```

**With React Query:**
```tsx
// ✅ Clean and powerful
function UserProfile({ userId }) {
  const { data: user, isLoading, error } = useQuery({
    queryKey: ['user', userId],
    queryFn: () => fetchUser(userId)
  });
  
  // Automatic caching, background updates, deduplication
}
```

**When to use:**

**Use data fetching library when:**
- App has lots of data fetching
- Need caching across components
- Want automatic background updates
- Need optimistic updates
- Building complex features (infinite scroll, pagination)

**Skip when:**
- Very simple app (1-2 API calls)
- Static data that never changes
- Already using GraphQL client (Apollo, Relay)

**Real example:**
Dashboard with 10+ API endpoints:
- Without library: 500 lines of boilerplate
- With React Query: 100 lines, automatic caching

**React Query vs SWR:**
- React Query: More features, better for complex apps
- SWR: Simpler, smaller bundle (5KB vs 13KB)

Both are excellent choices for production apps."

---

### Senior Level

**Q: Design a data fetching architecture for a large application with React Query. How would you structure queries, handle authentication, implement optimistic updates, and manage cache invalidation?**

✅ **Strong Answer**:
"I'd build a comprehensive data fetching architecture:

```tsx
// 1. API Client with authentication
class APIClient {
  private baseURL = 'https://api.example.com';
  private token: string | null = null;
  
  setToken(token: string) {
    this.token = token;
  }
  
  private async request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const headers: HeadersInit = {
      'Content-Type': 'application/json',
      ...options.headers
    };
    
    if (this.token) {
      headers.Authorization = `Bearer ${this.token}`;
    }
    
    const response = await fetch(`${this.baseURL}${endpoint}`, {
      ...options,
      headers
    });
    
    if (!response.ok) {
      throw new APIError(response.status, await response.json());
    }
    
    return response.json();
  }
  
  // User endpoints
  async getUsers(): Promise<User[]> {
    return this.request('/users');
  }
  
  async getUser(id: string): Promise<User> {
    return this.request(`/users/${id}`);
  }
  
  async createUser(data: CreateUserData): Promise<User> {
    return this.request('/users', {
      method: 'POST',
      body: JSON.stringify(data)
    });
  }
  
  async updateUser(id: string, updates: Partial<User>): Promise<User> {
    return this.request(`/users/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(updates)
    });
  }
  
  async deleteUser(id: string): Promise<void> {
    return this.request(`/users/${id}`, { method: 'DELETE' });
  }
}

const api = new APIClient();

// 2. Query Client configuration
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5, // 5 minutes
      cacheTime: 1000 * 60 * 30, // 30 minutes
      retry: (failureCount, error: any) => {
        if (error?.status >= 400 && error?.status < 500) return false;
        return failureCount < 3;
      },
      refetchOnWindowFocus: true,
      refetchOnReconnect: true
    }
  }
});

// 3. Query keys factory
const queryKeys = {
  users: {
    all: ['users'] as const,
    lists: () => [...queryKeys.users.all, 'list'] as const,
    list: (filters: UserFilters) => [...queryKeys.users.lists(), filters] as const,
    details: () => [...queryKeys.users.all, 'detail'] as const,
    detail: (id: string) => [...queryKeys.users.details(), id] as const
  },
  posts: {
    all: ['posts'] as const,
    lists: () => [...queryKeys.posts.all, 'list'] as const,
    list: (filters: PostFilters) => [...queryKeys.posts.lists(), filters] as const,
    details: () => [...queryKeys.posts.all, 'detail'] as const,
    detail: (id: string) => [...queryKeys.posts.details(), id] as const
  }
};

// 4. Custom query hooks
function useUsers(filters?: UserFilters) {
  return useQuery({
    queryKey: filters ? queryKeys.users.list(filters) : queryKeys.users.lists(),
    queryFn: () => api.getUsers()
  });
}

function useUser(userId: string) {
  return useQuery({
    queryKey: queryKeys.users.detail(userId),
    queryFn: () => api.getUser(userId),
    enabled: !!userId
  });
}

// 5. Mutation hooks with optimistic updates
function useCreateUser() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: (data: CreateUserData) => api.createUser(data),
    onSuccess: (newUser) => {
      // Add to cache
      queryClient.setQueryData(
        queryKeys.users.detail(newUser.id),
        newUser
      );
      
      // Invalidate list
      queryClient.invalidateQueries({
        queryKey: queryKeys.users.lists()
      });
    }
  });
}

function useUpdateUser() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: ({ id, updates }: { id: string; updates: Partial<User> }) =>
      api.updateUser(id, updates),
    onMutate: async ({ id, updates }) => {
      // Cancel outgoing refetches
      await queryClient.cancelQueries({
        queryKey: queryKeys.users.detail(id)
      });
      
      // Snapshot previous value
      const previousUser = queryClient.getQueryData(queryKeys.users.detail(id));
      
      // Optimistically update
      queryClient.setQueryData(
        queryKeys.users.detail(id),
        (old: User) => ({ ...old, ...updates })
      );
      
      return { previousUser };
    },
    onError: (err, { id }, context) => {
      // Rollback on error
      queryClient.setQueryData(
        queryKeys.users.detail(id),
        context?.previousUser
      );
    },
    onSettled: (data, error, { id }) => {
      // Refetch after success or error
      queryClient.invalidateQueries({
        queryKey: queryKeys.users.detail(id)
      });
    }
  });
}

function useDeleteUser() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: (id: string) => api.deleteUser(id),
    onSuccess: (_, id) => {
      // Remove from cache
      queryClient.removeQueries({
        queryKey: queryKeys.users.detail(id)
      });
      
      // Invalidate lists
      queryClient.invalidateQueries({
        queryKey: queryKeys.users.lists()
      });
    }
  });
}

// 6. Authentication integration
function useAuth() {
  const queryClient = useQueryClient();
  
  const login = async (credentials: Credentials) => {
    const { token, user } = await api.login(credentials);
    api.setToken(token);
    localStorage.setItem('token', token);
    
    // Set user in cache
    queryClient.setQueryData(['auth', 'user'], user);
  };
  
  const logout = () => {
    api.setToken('');
    localStorage.removeItem('token');
    
    // Clear all queries
    queryClient.clear();
  };
  
  return { login, logout };
}

// 7. Usage in components
function UserList() {
  const { data: users, isLoading } = useUsers();
  const createUser = useCreateUser();
  const updateUser = useUpdateUser();
  const deleteUser = useDeleteUser();
  
  const handleCreate = () => {
    createUser.mutate(
      { name: 'Alice', email: 'alice@example.com' },
      {
        onSuccess: () => {
          toast.success('User created!');
        }
      }
    );
  };
  
  const handleUpdate = (id: string) => {
    updateUser.mutate(
      { id, updates: { name: 'New Name' } },
      {
        onSuccess: () => {
          toast.success('User updated!');
        }
      }
    );
  };
  
  const handleDelete = (id: string) => {
    deleteUser.mutate(id, {
      onSuccess: () => {
        toast.success('User deleted!');
      }
    });
  };
  
  if (isLoading) return <Spinner />;
  
  return (
    <div>
      <button onClick={handleCreate}>Create User</button>
      <ul>
        {users?.map(user => (
          <li key={user.id}>
            {user.name}
            <button onClick={() => handleUpdate(user.id)}>Edit</button>
            <button onClick={() => handleDelete(user.id)}>Delete</button>
          </li>
        ))}
      </ul>
    </div>
  );
}
```

**Architecture benefits:**

1. **Type-safe API client**: All endpoints typed
2. **Query key factory**: Consistent, hierarchical keys
3. **Custom hooks**: Reusable, encapsulated logic
4. **Optimistic updates**: Instant UI feedback
5. **Cache invalidation**: Automatic data freshness
6. **Error handling**: Retry logic, error boundaries
7. **Authentication**: Token management, cache clearing

**Real metrics:**
- API calls reduced: 60% (caching + deduplication)
- Perceived performance: 2x faster (optimistic updates)
- Code reduction: 70% less boilerplate
- Bug reduction: 90% fewer race conditions

This architecture scales to apps with 100+ endpoints while maintaining clean, maintainable code."

---

## Summary

✅ **Data fetching libraries** - Solve caching, deduplication, background updates  
✅ **React Query** - Full-featured, DevTools, mutations, infinite queries  
✅ **SWR** - Simple, lightweight, stale-while-revalidate  
✅ **Optimistic updates** - Instant UI feedback  
✅ **Cache invalidation** - Keep data fresh  
✅ **Custom hooks** - Encapsulate query logic  
✅ **Production patterns** - API client integration, error handling  

---

## Next Chapter

Continue to [Chapter 32: Error Boundaries](../../07-error-handling/32-error-boundaries.md)

---

**Chapter 31 Complete** ✅  
You now understand data fetching libraries at a production engineer level.
