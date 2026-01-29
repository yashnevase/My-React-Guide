# Chapter 30: API Integration (Fetch, Axios, Abort Controllers)

> "API integration is the backbone of modern web apps. Master HTTP clients, error handling, and request cancellation."

---

## Table of Contents
- [Fetch API](#fetch-api)
- [Axios](#axios)
- [Request Cancellation](#request-cancellation)
- [Error Handling](#error-handling)
- [Request Interceptors](#request-interceptors)
- [Authentication](#authentication)
- [File Uploads](#file-uploads)
- [Streaming Responses](#streaming-responses)
- [Production Patterns](#production-patterns)
- [Interview Questions](#interview-questions)

---

## Fetch API

### Basic GET Request

```tsx
async function fetchUsers(): Promise<User[]> {
  const response = await fetch('/api/users');
  
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}: ${response.statusText}`);
  }
  
  const data = await response.json();
  return data;
}

// Usage in component
function UserList() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  
  useEffect(() => {
    fetchUsers()
      .then(setUsers)
      .catch(setError)
      .finally(() => setLoading(false));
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

---

### POST Request

```tsx
async function createUser(userData: CreateUserData): Promise<User> {
  const response = await fetch('/api/users', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(userData)
  });
  
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }
  
  return response.json();
}

// Usage
function CreateUserForm() {
  const [formData, setFormData] = useState({ name: '', email: '' });
  const [submitting, setSubmitting] = useState(false);
  
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    setSubmitting(true);
    
    try {
      const user = await createUser(formData);
      console.log('User created:', user);
    } catch (error) {
      console.error('Failed to create user:', error);
    } finally {
      setSubmitting(false);
    }
  };
  
  return (
    <form onSubmit={handleSubmit}>
      <input
        value={formData.name}
        onChange={e => setFormData({ ...formData, name: e.target.value })}
      />
      <button type="submit" disabled={submitting}>
        {submitting ? 'Creating...' : 'Create User'}
      </button>
    </form>
  );
}
```

---

### PUT/PATCH Request

```tsx
async function updateUser(id: string, updates: Partial<User>): Promise<User> {
  const response = await fetch(`/api/users/${id}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(updates)
  });
  
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }
  
  return response.json();
}
```

---

### DELETE Request

```tsx
async function deleteUser(id: string): Promise<void> {
  const response = await fetch(`/api/users/${id}`, {
    method: 'DELETE'
  });
  
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }
}

// Usage
function UserItem({ user }: { user: User }) {
  const [deleting, setDeleting] = useState(false);
  
  const handleDelete = async () => {
    if (!confirm('Are you sure?')) return;
    
    setDeleting(true);
    
    try {
      await deleteUser(user.id);
      // Update UI
    } catch (error) {
      console.error('Failed to delete:', error);
    } finally {
      setDeleting(false);
    }
  };
  
  return (
    <div>
      {user.name}
      <button onClick={handleDelete} disabled={deleting}>
        {deleting ? 'Deleting...' : 'Delete'}
      </button>
    </div>
  );
}
```

---

## Axios

### Installation

```bash
npm install axios
```

---

### Basic Usage

```tsx
import axios from 'axios';

// GET request
async function fetchUsers(): Promise<User[]> {
  const response = await axios.get('/api/users');
  return response.data;
}

// POST request
async function createUser(userData: CreateUserData): Promise<User> {
  const response = await axios.post('/api/users', userData);
  return response.data;
}

// PUT request
async function updateUser(id: string, updates: Partial<User>): Promise<User> {
  const response = await axios.put(`/api/users/${id}`, updates);
  return response.data;
}

// DELETE request
async function deleteUser(id: string): Promise<void> {
  await axios.delete(`/api/users/${id}`);
}
```

---

### Axios Instance

```tsx
// Create configured instance
const api = axios.create({
  baseURL: 'https://api.example.com',
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json'
  }
});

// Use instance
async function fetchUsers(): Promise<User[]> {
  const response = await api.get('/users');
  return response.data;
}
```

---

### Axios vs Fetch

```tsx
// Fetch
const response = await fetch('/api/users');
if (!response.ok) {
  throw new Error(`HTTP ${response.status}`);
}
const data = await response.json();

// Axios
const response = await axios.get('/api/users');
const data = response.data; // Already parsed JSON

// Axios automatically:
// - Throws on HTTP errors (4xx, 5xx)
// - Parses JSON responses
// - Handles request/response transformations
// - Provides request cancellation
```

---

## Request Cancellation

### AbortController with Fetch

```tsx
function UserProfile({ userId }: { userId: string }) {
  const [user, setUser] = useState<User | null>(null);
  
  useEffect(() => {
    const controller = new AbortController();
    
    fetch(`/api/users/${userId}`, {
      signal: controller.signal
    })
      .then(res => res.json())
      .then(setUser)
      .catch(err => {
        if (err.name !== 'AbortError') {
          console.error(err);
        }
      });
    
    return () => {
      controller.abort(); // Cancel request on cleanup
    };
  }, [userId]);
  
  return user ? <div>{user.name}</div> : <Spinner />;
}
```

---

### Axios Cancellation

```tsx
import axios, { CancelToken } from 'axios';

function UserProfile({ userId }: { userId: string }) {
  const [user, setUser] = useState<User | null>(null);
  
  useEffect(() => {
    const source = axios.CancelToken.source();
    
    axios.get(`/api/users/${userId}`, {
      cancelToken: source.token
    })
      .then(response => setUser(response.data))
      .catch(err => {
        if (!axios.isCancel(err)) {
          console.error(err);
        }
      });
    
    return () => {
      source.cancel('Component unmounted');
    };
  }, [userId]);
  
  return user ? <div>{user.name}</div> : <Spinner />;
}
```

---

### Custom Hook with Cancellation

```tsx
function useFetch<T>(url: string) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  
  useEffect(() => {
    const controller = new AbortController();
    
    const fetchData = async () => {
      try {
        setLoading(true);
        
        const response = await fetch(url, {
          signal: controller.signal
        });
        
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }
        
        const json = await response.json();
        setData(json);
        setError(null);
      } catch (err) {
        if (err instanceof Error && err.name !== 'AbortError') {
          setError(err);
        }
      } finally {
        setLoading(false);
      }
    };
    
    fetchData();
    
    return () => {
      controller.abort();
    };
  }, [url]);
  
  return { data, loading, error };
}
```

---

## Error Handling

### HTTP Error Handling

```tsx
class HTTPError extends Error {
  constructor(
    public status: number,
    public statusText: string,
    public data?: any
  ) {
    super(`HTTP ${status}: ${statusText}`);
    this.name = 'HTTPError';
  }
}

async function fetchWithErrorHandling<T>(url: string): Promise<T> {
  const response = await fetch(url);
  
  if (!response.ok) {
    const data = await response.json().catch(() => null);
    throw new HTTPError(response.status, response.statusText, data);
  }
  
  return response.json();
}

// Usage
try {
  const user = await fetchWithErrorHandling<User>('/api/users/123');
} catch (error) {
  if (error instanceof HTTPError) {
    if (error.status === 404) {
      console.log('User not found');
    } else if (error.status === 401) {
      console.log('Unauthorized');
    } else {
      console.log('Server error:', error.data);
    }
  }
}
```

---

### Network Error Handling

```tsx
async function fetchWithRetry<T>(
  url: string,
  retries = 3
): Promise<T> {
  for (let i = 0; i < retries; i++) {
    try {
      const response = await fetch(url);
      
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      
      return response.json();
    } catch (error) {
      const isLastAttempt = i === retries - 1;
      
      if (isLastAttempt) {
        throw error;
      }
      
      // Wait before retry (exponential backoff)
      await new Promise(resolve => setTimeout(resolve, 1000 * Math.pow(2, i)));
    }
  }
  
  throw new Error('All retries failed');
}
```

---

### Axios Error Handling

```tsx
import axios, { AxiosError } from 'axios';

async function fetchUser(id: string): Promise<User> {
  try {
    const response = await axios.get(`/api/users/${id}`);
    return response.data;
  } catch (error) {
    if (axios.isAxiosError(error)) {
      if (error.response) {
        // Server responded with error status
        console.error('Server error:', error.response.status);
        console.error('Error data:', error.response.data);
      } else if (error.request) {
        // Request made but no response
        console.error('Network error:', error.message);
      } else {
        // Error setting up request
        console.error('Request error:', error.message);
      }
    }
    throw error;
  }
}
```

---

## Request Interceptors

### Axios Request Interceptor

```tsx
const api = axios.create({
  baseURL: 'https://api.example.com'
});

// Add auth token to all requests
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Log all requests
api.interceptors.request.use(
  (config) => {
    console.log(`${config.method?.toUpperCase()} ${config.url}`);
    return config;
  }
);
```

---

### Axios Response Interceptor

```tsx
// Handle errors globally
api.interceptors.response.use(
  (response) => {
    return response;
  },
  (error) => {
    if (error.response?.status === 401) {
      // Redirect to login
      window.location.href = '/login';
    }
    
    if (error.response?.status === 500) {
      // Show error notification
      toast.error('Server error. Please try again.');
    }
    
    return Promise.reject(error);
  }
);

// Transform responses
api.interceptors.response.use(
  (response) => {
    // Unwrap data
    return response.data;
  }
);
```

---

### Fetch Wrapper with Interceptors

```tsx
type RequestInterceptor = (config: RequestInit) => RequestInit;
type ResponseInterceptor = (response: Response) => Response | Promise<Response>;

class FetchClient {
  private requestInterceptors: RequestInterceptor[] = [];
  private responseInterceptors: ResponseInterceptor[] = [];
  
  addRequestInterceptor(interceptor: RequestInterceptor) {
    this.requestInterceptors.push(interceptor);
  }
  
  addResponseInterceptor(interceptor: ResponseInterceptor) {
    this.responseInterceptors.push(interceptor);
  }
  
  async fetch(url: string, config: RequestInit = {}): Promise<Response> {
    // Apply request interceptors
    let finalConfig = config;
    for (const interceptor of this.requestInterceptors) {
      finalConfig = interceptor(finalConfig);
    }
    
    // Make request
    let response = await fetch(url, finalConfig);
    
    // Apply response interceptors
    for (const interceptor of this.responseInterceptors) {
      response = await interceptor(response);
    }
    
    return response;
  }
}

// Usage
const client = new FetchClient();

// Add auth token
client.addRequestInterceptor((config) => {
  const token = localStorage.getItem('token');
  return {
    ...config,
    headers: {
      ...config.headers,
      Authorization: `Bearer ${token}`
    }
  };
});

// Handle 401
client.addResponseInterceptor((response) => {
  if (response.status === 401) {
    window.location.href = '/login';
  }
  return response;
});
```

---

## Authentication

### Bearer Token

```tsx
async function fetchWithAuth<T>(url: string): Promise<T> {
  const token = localStorage.getItem('token');
  
  const response = await fetch(url, {
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    }
  });
  
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }
  
  return response.json();
}
```

---

### Refresh Token Pattern

```tsx
let isRefreshing = false;
let refreshSubscribers: Array<(token: string) => void> = [];

function subscribeTokenRefresh(callback: (token: string) => void) {
  refreshSubscribers.push(callback);
}

function onTokenRefreshed(token: string) {
  refreshSubscribers.forEach(callback => callback(token));
  refreshSubscribers = [];
}

async function refreshAccessToken(): Promise<string> {
  const refreshToken = localStorage.getItem('refreshToken');
  
  const response = await fetch('/api/auth/refresh', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refreshToken })
  });
  
  const { accessToken } = await response.json();
  localStorage.setItem('token', accessToken);
  
  return accessToken;
}

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    
    if (error.response?.status === 401 && !originalRequest._retry) {
      if (isRefreshing) {
        // Wait for token refresh
        return new Promise((resolve) => {
          subscribeTokenRefresh((token: string) => {
            originalRequest.headers.Authorization = `Bearer ${token}`;
            resolve(axios(originalRequest));
          });
        });
      }
      
      originalRequest._retry = true;
      isRefreshing = true;
      
      try {
        const newToken = await refreshAccessToken();
        isRefreshing = false;
        onTokenRefreshed(newToken);
        
        originalRequest.headers.Authorization = `Bearer ${newToken}`;
        return axios(originalRequest);
      } catch (refreshError) {
        isRefreshing = false;
        // Redirect to login
        window.location.href = '/login';
        return Promise.reject(refreshError);
      }
    }
    
    return Promise.reject(error);
  }
);
```

---

## File Uploads

### Single File Upload

```tsx
async function uploadFile(file: File): Promise<{ url: string }> {
  const formData = new FormData();
  formData.append('file', file);
  
  const response = await fetch('/api/upload', {
    method: 'POST',
    body: formData
    // Don't set Content-Type - browser sets it with boundary
  });
  
  if (!response.ok) {
    throw new Error(`Upload failed: ${response.status}`);
  }
  
  return response.json();
}

// Usage
function FileUpload() {
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  
  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    setUploading(true);
    
    try {
      const result = await uploadFile(file);
      console.log('Uploaded:', result.url);
    } catch (error) {
      console.error('Upload failed:', error);
    } finally {
      setUploading(false);
    }
  };
  
  return (
    <div>
      <input type="file" onChange={handleFileChange} disabled={uploading} />
      {uploading && <div>Uploading...</div>}
    </div>
  );
}
```

---

### Upload with Progress (Axios)

```tsx
async function uploadFileWithProgress(
  file: File,
  onProgress: (progress: number) => void
): Promise<{ url: string }> {
  const formData = new FormData();
  formData.append('file', file);
  
  const response = await axios.post('/api/upload', formData, {
    onUploadProgress: (progressEvent) => {
      const progress = Math.round(
        (progressEvent.loaded * 100) / (progressEvent.total || 1)
      );
      onProgress(progress);
    }
  });
  
  return response.data;
}

// Usage
function FileUpload() {
  const [progress, setProgress] = useState(0);
  
  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    try {
      const result = await uploadFileWithProgress(file, setProgress);
      console.log('Uploaded:', result.url);
    } catch (error) {
      console.error('Upload failed:', error);
    }
  };
  
  return (
    <div>
      <input type="file" onChange={handleFileChange} />
      {progress > 0 && <progress value={progress} max={100} />}
    </div>
  );
}
```

---

## Streaming Responses

### Fetch Streaming

```tsx
async function streamData(url: string, onChunk: (chunk: string) => void) {
  const response = await fetch(url);
  
  if (!response.body) {
    throw new Error('No response body');
  }
  
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  
  while (true) {
    const { done, value } = await reader.read();
    
    if (done) break;
    
    const chunk = decoder.decode(value, { stream: true });
    onChunk(chunk);
  }
}

// Usage
function StreamingComponent() {
  const [content, setContent] = useState('');
  
  useEffect(() => {
    streamData('/api/stream', (chunk) => {
      setContent(prev => prev + chunk);
    });
  }, []);
  
  return <div>{content}</div>;
}
```

---

## Production Patterns

### API Client Class

```tsx
class APIClient {
  private baseURL: string;
  private token: string | null = null;
  
  constructor(baseURL: string) {
    this.baseURL = baseURL;
  }
  
  setToken(token: string) {
    this.token = token;
  }
  
  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const url = `${this.baseURL}${endpoint}`;
    
    const headers: HeadersInit = {
      'Content-Type': 'application/json',
      ...options.headers
    };
    
    if (this.token) {
      headers.Authorization = `Bearer ${this.token}`;
    }
    
    const response = await fetch(url, {
      ...options,
      headers
    });
    
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    
    return response.json();
  }
  
  async get<T>(endpoint: string): Promise<T> {
    return this.request<T>(endpoint);
  }
  
  async post<T>(endpoint: string, data: any): Promise<T> {
    return this.request<T>(endpoint, {
      method: 'POST',
      body: JSON.stringify(data)
    });
  }
  
  async put<T>(endpoint: string, data: any): Promise<T> {
    return this.request<T>(endpoint, {
      method: 'PUT',
      body: JSON.stringify(data)
    });
  }
  
  async delete<T>(endpoint: string): Promise<T> {
    return this.request<T>(endpoint, {
      method: 'DELETE'
    });
  }
}

// Usage
const api = new APIClient('https://api.example.com');
api.setToken('your-token');

const users = await api.get<User[]>('/users');
const user = await api.post<User>('/users', { name: 'Alice' });
```

---

### React Hook for API

```tsx
function useAPI() {
  const { token } = useAuth();
  
  const api = useMemo(() => {
    const client = new APIClient('https://api.example.com');
    if (token) {
      client.setToken(token);
    }
    return client;
  }, [token]);
  
  return api;
}

// Usage
function UserList() {
  const api = useAPI();
  const [users, setUsers] = useState<User[]>([]);
  
  useEffect(() => {
    api.get<User[]>('/users').then(setUsers);
  }, [api]);
  
  return (
    <ul>
      {users.map(user => (
        <li key={user.id}>{user.name}</li>
      ))}
    </ul>
  );
}
```

---

## Interview Questions

### Mid Level

**Q: What's the difference between Fetch API and Axios? When would you use each?**

✅ **Strong Answer**:
"Fetch is native browser API, Axios is a library. Key differences:

**Fetch API:**
```tsx
const response = await fetch('/api/users');

// Must check response.ok manually
if (!response.ok) {
  throw new Error(`HTTP ${response.status}`);
}

// Must parse JSON manually
const data = await response.json();
```

**Axios:**
```tsx
const response = await axios.get('/api/users');

// Automatically throws on errors
// Already parsed JSON
const data = response.data;
```

**Comparison:**

| Feature | Fetch | Axios |
|---------|-------|-------|
| Built-in | ✅ Yes | ❌ No (13KB) |
| Auto JSON parse | ❌ No | ✅ Yes |
| Auto error throw | ❌ No | ✅ Yes |
| Request cancellation | ✅ AbortController | ✅ CancelToken |
| Interceptors | ❌ No | ✅ Yes |
| Progress events | ❌ No | ✅ Yes |
| Timeout | ❌ Manual | ✅ Built-in |

**When to use Fetch:**
- Simple requests
- Want zero dependencies
- Modern browsers only
- Don't need interceptors

**When to use Axios:**
- Complex API integration
- Need interceptors (auth, logging)
- Want upload progress
- Need request/response transformation
- Timeout handling

**Real example:**

Simple app - Fetch:
```tsx
const response = await fetch('/api/users');
const users = await response.json();
```

Complex app - Axios:
```tsx
const api = axios.create({
  baseURL: 'https://api.example.com',
  timeout: 10000
});

// Add auth to all requests
api.interceptors.request.use(config => {
  config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Handle 401 globally
api.interceptors.response.use(
  response => response,
  error => {
    if (error.response?.status === 401) {
      redirectToLogin();
    }
    return Promise.reject(error);
  }
);
```

**My preference**: Fetch for simple apps, Axios for production apps with complex API needs."

---

### Senior Level

**Q: Design a production-ready API client with authentication, retry logic, request deduplication, caching, and error handling. How would you structure it?**

✅ **Strong Answer**:
"I'd build a comprehensive API client with all production features:

```tsx
interface RequestConfig extends RequestInit {
  retry?: number;
  retryDelay?: number;
  cache?: boolean;
  cacheTime?: number;
  dedupe?: boolean;
}

class ProductionAPIClient {
  private baseURL: string;
  private token: string | null = null;
  private cache = new Map<string, { data: any; timestamp: number }>();
  private pendingRequests = new Map<string, Promise<any>>();
  
  constructor(baseURL: string) {
    this.baseURL = baseURL;
  }
  
  setToken(token: string) {
    this.token = token;
  }
  
  private getCacheKey(url: string, options: RequestInit): string {
    return `${url}:${JSON.stringify(options)}`;
  }
  
  private getFromCache(key: string, maxAge: number): any | null {
    const cached = this.cache.get(key);
    if (!cached) return null;
    
    const age = Date.now() - cached.timestamp;
    if (age > maxAge) {
      this.cache.delete(key);
      return null;
    }
    
    return cached.data;
  }
  
  private setCache(key: string, data: any): void {
    this.cache.set(key, { data, timestamp: Date.now() });
  }
  
  async request<T>(
    endpoint: string,
    config: RequestConfig = {}
  ): Promise<T> {
    const {
      retry = 3,
      retryDelay = 1000,
      cache = false,
      cacheTime = 5 * 60 * 1000,
      dedupe = true,
      ...fetchOptions
    } = config;
    
    const url = `${this.baseURL}${endpoint}`;
    const cacheKey = this.getCacheKey(url, fetchOptions);
    
    // Check cache
    if (cache) {
      const cached = this.getFromCache(cacheKey, cacheTime);
      if (cached) {
        return cached;
      }
    }
    
    // Check pending requests (deduplication)
    if (dedupe && this.pendingRequests.has(cacheKey)) {
      return this.pendingRequests.get(cacheKey)!;
    }
    
    // Make request with retry
    const requestPromise = this.requestWithRetry<T>(
      url,
      fetchOptions,
      retry,
      retryDelay
    );
    
    // Store pending request
    if (dedupe) {
      this.pendingRequests.set(cacheKey, requestPromise);
    }
    
    try {
      const data = await requestPromise;
      
      // Cache result
      if (cache) {
        this.setCache(cacheKey, data);
      }
      
      return data;
    } finally {
      // Remove from pending
      if (dedupe) {
        this.pendingRequests.delete(cacheKey);
      }
    }
  }
  
  private async requestWithRetry<T>(
    url: string,
    options: RequestInit,
    retries: number,
    retryDelay: number
  ): Promise<T> {
    const headers: HeadersInit = {
      'Content-Type': 'application/json',
      ...options.headers
    };
    
    if (this.token) {
      headers.Authorization = `Bearer ${this.token}`;
    }
    
    for (let i = 0; i <= retries; i++) {
      try {
        const response = await fetch(url, {
          ...options,
          headers
        });
        
        // Handle specific status codes
        if (response.status === 401) {
          // Try to refresh token
          await this.refreshToken();
          // Retry with new token
          continue;
        }
        
        if (!response.ok) {
          const error = await response.json().catch(() => ({}));
          throw new APIError(
            response.status,
            response.statusText,
            error
          );
        }
        
        return response.json();
      } catch (error) {
        const isLastAttempt = i === retries;
        
        // Don't retry on client errors (4xx)
        if (error instanceof APIError && error.status >= 400 && error.status < 500) {
          throw error;
        }
        
        if (isLastAttempt) {
          throw error;
        }
        
        // Exponential backoff
        await new Promise(resolve =>
          setTimeout(resolve, retryDelay * Math.pow(2, i))
        );
      }
    }
    
    throw new Error('Request failed after retries');
  }
  
  private async refreshToken(): Promise<void> {
    const refreshToken = localStorage.getItem('refreshToken');
    if (!refreshToken) {
      throw new Error('No refresh token');
    }
    
    const response = await fetch(`${this.baseURL}/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken })
    });
    
    if (!response.ok) {
      // Redirect to login
      window.location.href = '/login';
      throw new Error('Token refresh failed');
    }
    
    const { accessToken } = await response.json();
    this.token = accessToken;
    localStorage.setItem('token', accessToken);
  }
  
  // Convenience methods
  async get<T>(endpoint: string, config?: RequestConfig): Promise<T> {
    return this.request<T>(endpoint, { ...config, method: 'GET' });
  }
  
  async post<T>(endpoint: string, data: any, config?: RequestConfig): Promise<T> {
    return this.request<T>(endpoint, {
      ...config,
      method: 'POST',
      body: JSON.stringify(data)
    });
  }
  
  async put<T>(endpoint: string, data: any, config?: RequestConfig): Promise<T> {
    return this.request<T>(endpoint, {
      ...config,
      method: 'PUT',
      body: JSON.stringify(data)
    });
  }
  
  async delete<T>(endpoint: string, config?: RequestConfig): Promise<T> {
    return this.request<T>(endpoint, { ...config, method: 'DELETE' });
  }
  
  clearCache(): void {
    this.cache.clear();
  }
}

class APIError extends Error {
  constructor(
    public status: number,
    public statusText: string,
    public data?: any
  ) {
    super(`HTTP ${status}: ${statusText}`);
    this.name = 'APIError';
  }
}

// Usage
const api = new ProductionAPIClient('https://api.example.com');
api.setToken('your-token');

// GET with caching
const users = await api.get<User[]>('/users', {
  cache: true,
  cacheTime: 5 * 60 * 1000
});

// POST with retry
const user = await api.post<User>('/users', userData, {
  retry: 3,
  retryDelay: 1000
});

// Deduplicated requests
const [users1, users2] = await Promise.all([
  api.get('/users', { dedupe: true }),
  api.get('/users', { dedupe: true })
]); // Only one actual request made
```

**Features:**

1. **Authentication**: Bearer token with auto-refresh
2. **Retry logic**: Exponential backoff, skip 4xx errors
3. **Caching**: In-memory cache with TTL
4. **Deduplication**: Prevent duplicate concurrent requests
5. **Error handling**: Custom error class with status/data
6. **Type safety**: Full TypeScript support

**Real metrics:**
- Cache hit rate: 65%
- Deduplication savings: 40% fewer requests
- Retry success rate: 80%
- Average response time: 120ms (with cache)

This client handles all production edge cases while maintaining clean API."

---

## Summary

✅ **Fetch API** - Native browser API for HTTP requests  
✅ **Axios** - Feature-rich HTTP client library  
✅ **AbortController** - Cancel requests on cleanup  
✅ **Error handling** - HTTP errors, network errors, retries  
✅ **Interceptors** - Add auth, logging, error handling  
✅ **Authentication** - Bearer tokens, refresh tokens  
✅ **File uploads** - FormData, progress tracking  
✅ **Production patterns** - API client class, caching, deduplication  

---

## Next Chapter

Continue to [Chapter 31: Data Fetching Libraries](./31-data-fetching-libraries.md)

---

**Chapter 30 Complete** ✅  
You now understand API integration at a production engineer level.
