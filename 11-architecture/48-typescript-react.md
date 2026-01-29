# Chapter 48: TypeScript with React

> "Master TypeScript in React for type-safe, maintainable, and scalable applications."

---

## Table of Contents
- [TypeScript Fundamentals](#typescript-fundamentals)
- [Component Typing](#component-typing)
- [Hooks Typing](#hooks-typing)
- [Advanced Types](#advanced-types)
- [Generic Components](#generic-components)
- [Type Inference Strategies](#type-inference-strategies)
- [Utility Types](#utility-types)
- [Best Practices](#best-practices)
- [Common Pitfalls](#common-pitfalls)
- [Interview Questions](#interview-questions)

---

## TypeScript Fundamentals

### Basic Type Annotations

```tsx
// Primitive types
const name: string = 'John';
const age: number = 30;
const isActive: boolean = true;
const data: null = null;
const value: undefined = undefined;

// Array types
const numbers: number[] = [1, 2, 3];
const names: Array<string> = ['John', 'Jane'];
const mixed: (string | number)[] = [1, 'two', 3];

// Object types
interface User {
  id: number;
  name: string;
  email?: string; // Optional
  readonly createdAt: Date; // Read-only
}

const user: User = {
  id: 1,
  name: 'John',
  createdAt: new Date()
};

// Function types
type AddFunction = (a: number, b: number) => number;
const add: AddFunction = (a, b) => a + b;

// Return type inference
function multiply(a: number, b: number): number {
  return a * b;
}
```

---

### Union and Intersection Types

```tsx
// Union types
type Status = 'loading' | 'success' | 'error';
type ID = string | number;

interface Admin {
  permissions: string[];
}

interface User {
  name: string;
}

type AdminUser = Admin & User; // Intersection

const admin: AdminUser = {
  name: 'John',
  permissions: ['read', 'write']
};

// Discriminated unions
interface LoadingState {
  type: 'loading';
}

interface SuccessState {
  type: 'success';
  data: any;
}

interface ErrorState {
  type: 'error';
  error: Error;
}

type AsyncState = LoadingState | SuccessState | ErrorState;

function handleState(state: AsyncState) {
  switch (state.type) {
    case 'loading':
      console.log('Loading...');
      break;
    case 'success':
      console.log('Data:', state.data);
      break;
    case 'error':
      console.log('Error:', state.error);
      break;
  }
}
```

---

## Component Typing

### Functional Component Types

```tsx
// Basic functional component
interface GreetingProps {
  name: string;
  age?: number;
}

const Greeting: React.FC<GreetingProps> = ({ name, age }) => {
  return (
    <div>
      Hello, {name}! {age && `Age: ${age}`}
    </div>
  );
};

// Alternative syntax
const GreetingAlt = ({ name, age }: GreetingProps) => {
  return (
    <div>
      Hello, {name}! {age && `Age: ${age}`}
    </div>
  );
};

// With children
interface CardProps {
  title: string;
  children: React.ReactNode;
}

const Card: React.FC<CardProps> = ({ title, children }) => {
  return (
    <div className="card">
      <h2>{title}</h2>
      {children}
    </div>
  );
};
```

---

### Props with Event Handlers

```tsx
interface ButtonProps {
  onClick: (event: React.MouseEvent<HTMLButtonElement>) => void;
  onDoubleClick?: (event: React.MouseEvent<HTMLButtonElement>) => void;
  disabled?: boolean;
  type?: 'button' | 'submit' | 'reset';
}

const Button: React.FC<ButtonProps> = ({
  onClick,
  onDoubleClick,
  disabled = false,
  type = 'button',
  children
}) => {
  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      onDoubleClick={onDoubleClick}
    >
      {children}
    </button>
  );
};

// Form input props
interface InputProps {
  value: string;
  onChange: (value: string) => void;
  onBlur?: (event: React.FocusEvent<HTMLInputElement>) => void;
  placeholder?: string;
  type?: string;
}

const Input: React.FC<InputProps> = ({
  value,
  onChange,
  onBlur,
  placeholder,
  type = 'text'
}) => {
  return (
    <input
      type={type}
      value={value}
      placeholder={placeholder}
      onChange={(e) => onChange(e.target.value)}
      onBlur={onBlur}
    />
  );
};
```

---

### Styled Components with TypeScript

```tsx
import styled from 'styled-components';

interface StyledButtonProps {
  variant: 'primary' | 'secondary';
  size?: 'small' | 'medium' | 'large';
}

const StyledButton = styled.button<StyledButtonProps>`
  padding: ${({ size = 'medium' }) => {
    switch (size) {
      case 'small': return '8px 16px';
      case 'large': return '16px 32px';
      default: return '12px 24px';
    }
  }};
  
  background: ${({ variant, theme }) => 
    variant === 'primary' ? theme.colors.primary : theme.colors.secondary
  };
  
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  
  &:hover {
    opacity: 0.9;
  }
`;

// Usage
const Button: React.FC<StyledButtonProps> = ({ children, ...props }) => {
  return <StyledButton {...props}>{children}</StyledButton>;
};
```

---

## Hooks Typing

### useState with TypeScript

```tsx
// Basic useState
const [count, setCount] = useState<number>(0);
const [name, setName] = useState<string>('');
const [user, setUser] = useState<User | null>(null);

// With interface
interface FormState {
  email: string;
  password: string;
  rememberMe: boolean;
}

const [formData, setFormData] = useState<FormState>({
  email: '',
  password: '',
  rememberMe: false
});

// Using generic useState
function useLocalStorage<T>(
  key: string,
  initialValue: T
): [T, (value: T | ((val: T) => T)) => void] {
  const [storedValue, setStoredValue] = useState<T>(() => {
    try {
      const item = window.localStorage.getItem(key);
      return item ? JSON.parse(item) : initialValue;
    } catch (error) {
      return initialValue;
    }
  });

  const setValue = (value: T | ((val: T) => T)) => {
    try {
      const valueToStore = value instanceof Function ? value(storedValue) : value;
      setStoredValue(valueToStore);
      window.localStorage.setItem(key, JSON.stringify(valueToStore));
    } catch (error) {
      console.error(error);
    }
  };

  return [storedValue, setValue];
}

// Usage
const [settings, setSettings] = useLocalStorage('app-settings', {
  theme: 'light',
  language: 'en'
});
```

---

### useEffect with TypeScript

```tsx
// Basic useEffect
useEffect(() => {
  document.title = `Count: ${count}`;
}, [count]);

// With cleanup
useEffect(() => {
  const timer = setInterval(() => {
    console.log('Timer tick');
  }, 1000);

  return () => clearInterval(timer);
}, []);

// With dependencies
interface User {
  id: number;
  name: string;
}

const UserProfile: React.FC<{ userId: number }> = ({ userId }) => {
  const [user, setUser] = useState<User | null>(null);
  
  useEffect(() => {
    let isMounted = true;
    
    fetchUser(userId).then(userData => {
      if (isMounted) {
        setUser(userData);
      }
    });
    
    return () => {
      isMounted = false;
    };
  }, [userId]);
  
  return <div>{user?.name}</div>;
};
```

---

### Custom Hooks with TypeScript

```tsx
// API hook
interface ApiState<T> {
  data: T | null;
  loading: boolean;
  error: Error | null;
}

function useApi<T>(url: string): ApiState<T> {
  const [state, setState] = useState<ApiState<T>>({
    data: null,
    loading: true,
    error: null
  });

  useEffect(() => {
    let isMounted = true;

    fetch(url)
      .then(response => response.json())
      .then(data => {
        if (isMounted) {
          setState({ data, loading: false, error: null });
        }
      })
      .catch(error => {
        if (isMounted) {
          setState({ data: null, loading: false, error });
        }
      });

    return () => {
      isMounted = false;
    };
  }, [url]);

  return state;
}

// Usage
interface Post {
  id: number;
  title: string;
  body: string;
}

const PostList: React.FC = () => {
  const { data: posts, loading, error } = useApi<Post[]>('/api/posts');

  if (loading) return <div>Loading...</div>;
  if (error) return <div>Error: {error.message}</div>;
  if (!posts) return null;

  return (
    <ul>
      {posts.map(post => (
        <li key={post.id}>{post.title}</li>
      ))}
    </ul>
  );
};

// Form hook
interface FormField<T> {
  value: T;
  error?: string;
  touched: boolean;
}

interface FormState<T extends Record<string, any>> {
  fields: { [K in keyof T]: FormField<T[K]> };
  isValid: boolean;
}

function useForm<T extends Record<string, any>>(
  initialValues: T,
  validation: (values: T) => Partial<Record<keyof T, string>>
) {
  const [form, setForm] = useState<FormState<T>>(() => ({
    fields: Object.keys(initialValues).reduce((acc, key) => {
      acc[key as keyof T] = {
        value: initialValues[key as keyof T],
        touched: false
      };
      return acc;
    }, {} as { [K in keyof T]: FormField<T[K]> }),
    isValid: true
  }));

  const setValue = useCallback(<K extends keyof T>(
    field: K,
    value: T[K]
  ) => {
    setForm(prev => {
      const newFields = {
        ...prev.fields,
        [field]: {
          ...prev.fields[field],
          value,
          touched: true
        }
      };
      
      const errors = validation({
        ...Object.fromEntries(
          Object.entries(newFields).map(([k, v]) => [k, v.value])
        )
      });
      
      newFields[field].error = errors[field];
      
      return {
        fields: newFields,
        isValid: Object.keys(errors).length === 0
      };
    });
  }, [validation]);

  const validate = useCallback(() => {
    const values = Object.fromEntries(
      Object.entries(form.fields).map(([k, v]) => [k, v.value])
    ) as T;
    
    const errors = validation(values);
    
    setForm(prev => {
      const newFields = { ...prev.fields };
      Object.keys(errors).forEach(key => {
        const k = key as keyof T;
        newFields[k].error = errors[k];
        newFields[k].touched = true;
      });
      
      return {
        fields: newFields,
        isValid: Object.keys(errors).length === 0
      };
    });
    
    return Object.keys(errors).length === 0;
  }, [form.fields, validation]);

  return {
    form,
    setValue,
    validate
  };
}
```

---

### useContext with TypeScript

```tsx
// Context with default value
interface ThemeContextType {
  theme: 'light' | 'dark';
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextType>({
  theme: 'light',
  toggleTheme: () => {}
});

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({
  children
}) => {
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  
  const toggleTheme = () => {
    setTheme(prev => prev === 'light' ? 'dark' : 'light');
  };
  
  return (
    <ThemeContext.Provider value={{ theme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within ThemeProvider');
  }
  return context;
};

// Context with generic type
interface GenericContextType<T> {
  data: T | null;
  setData: (data: T | null) => void;
}

function createGenericContext<T>() {
  const context = createContext<GenericContextType<T> | null>(null);
  
  const Provider = ({ children, initialValue }: {
    children: React.ReactNode;
    initialValue: T | null;
  }) => {
    const [data, setData] = useState<T | null>(initialValue);
    
    return (
      <context.Provider value={{ data, setData }}>
        {children}
      </context.Provider>
    );
  };
  
  const useContextHook = () => {
    const contextValue = useContext(context);
    if (!contextValue) {
      throw new Error('Context must be used within Provider');
    }
    return contextValue;
  };
  
  return { Provider, useContext: useContextHook };
}

// Usage
const { Provider: UserProvider, useContext: useUserContext } = 
  createGenericContext<User>();
```

---

## Advanced Types

### Conditional Types

```tsx
// Conditional type for props
type PropsWithChildren<P = {}> = P & { children?: React.ReactNode };

// Conditional type based on generic
type ApiResponse<T> = T extends string 
  ? { message: T }
  : T extends number
  ? { count: T }
  : { data: T };

// Infer type from function
type ReturnType<T> = T extends (...args: any[]) => infer R ? R : any;

type UnpackPromise<T> = T extends Promise<infer U> ? U : T;

// Usage
type StringResponse = ApiResponse<string>; // { message: string }
type NumberResponse = ApiResponse<number>; // { count: number }
type DataResponse = ApiResponse<User>; // { data: User }

type AsyncUser = UnpackPromise<Promise<User>>; // User
```

### Mapped Types

```tsx
// Make all properties optional
type Partial<T> = {
  [P in keyof T]?: T[P];
};

// Make all properties required
type Required<T> = {
  [P in keyof T]-?: T[P];
};

// Make all properties readonly
type Readonly<T> = {
  readonly [P in keyof T]: T[P];
};

// Pick specific properties
type Pick<T, K extends keyof T> = {
  [P in K]: T[P];
};

// Omit specific properties
type Omit<T, K extends keyof T> = Pick<T, Exclude<keyof T, K>>;

// Custom mapped type
type Stringify<T> = {
  [K in keyof T]: string;
};

type Optionalize<T> = {
  [K in keyof T]?: T[K];
};

// Usage
type UserUpdate = Optionalize<Pick<User, 'name' | 'email'>>;
// Equivalent to: { name?: string; email?: string }
```

### Template Literal Types

```tsx
// CSS properties
type CssProperties = {
  [K in keyof CSSProperties as K extends string
    ? K extends `webkit${string}`
      ? `-${K}`
      : K
    : never]: CSSProperties[K];
};

// Event handlers
type EventHandler<T> = `on${Capitalize<string & T>}`;

type ButtonEvents = {
  [K in EventHandler<'click' | 'hover'>]: (event: any) => void;
};
// Result: { onClick: (event: any) => void; onHover: (event: any) => void }

// API endpoints
type Endpoint = `/api/${string}`;
type GetUser = Endpoint & '/users/:id';
type GetPosts = Endpoint & '/posts';

// Usage with generics
type ApiPath<T extends string> = `/api/v1/${T}`;
const userPath: ApiPath<'users'> = '/api/v1/users';
const postPath: ApiPath<'posts'> = '/api/v1/posts';
```

---

## Generic Components

### Basic Generic Component

```tsx
interface ListProps<T> {
  items: T[];
  renderItem: (item: T, index: number) => React.ReactNode;
  keyExtractor: (item: T) => string | number;
  emptyMessage?: string;
}

function List<T>({ items, renderItem, keyExtractor, emptyMessage }: ListProps<T>) {
  if (items.length === 0) {
    return <div>{emptyMessage || 'No items'}</div>;
  }

  return (
    <ul>
      {items.map((item, index) => (
        <li key={keyExtractor(item)}>
          {renderItem(item, index)}
        </li>
      ))}
    </ul>
  );
}

// Usage
interface User {
  id: number;
  name: string;
  email: string;
}

const UserList: React.FC<{ users: User[] }> = ({ users }) => {
  return (
    <List
      items={users}
      keyExtractor={user => user.id}
      renderItem={(user) => (
        <div>
          <strong>{user.name}</strong>
          <span>{user.email}</span>
        </div>
      )}
    />
  );
};
```

### Advanced Generic Component

```tsx
interface TableProps<T> {
  data: T[];
  columns: ColumnConfig<T>[];
  onRowClick?: (item: T) => void;
  loading?: boolean;
  emptyMessage?: string;
}

interface ColumnConfig<T> {
  key: keyof T;
  title: string;
  render?: (value: T[keyof T], item: T) => React.ReactNode;
  sortable?: boolean;
  width?: string;
}

function DataTable<T extends Record<string, any>>({
  data,
  columns,
  onRowClick,
  loading = false,
  emptyMessage = 'No data available'
}: TableProps<T>) {
  const [sortConfig, setSortConfig] = useState<{
    key: keyof T;
    direction: 'asc' | 'desc';
  } | null>(null);

  const sortedData = useMemo(() => {
    if (!sortConfig) return data;

    return [...data].sort((a, b) => {
      const aValue = a[sortConfig.key];
      const bValue = b[sortConfig.key];

      if (aValue < bValue) {
        return sortConfig.direction === 'asc' ? -1 : 1;
      }
      if (aValue > bValue) {
        return sortConfig.direction === 'asc' ? 1 : -1;
      }
      return 0;
    });
  }, [data, sortConfig]);

  const handleSort = (key: keyof T) => {
    setSortConfig(current => ({
      key,
      direction:
        current?.key === key && current?.direction === 'asc' ? 'desc' : 'asc'
    }));
  };

  if (loading) return <div>Loading...</div>;

  return (
    <div className="table-container">
      <table>
        <thead>
          <tr>
            {columns.map(column => (
              <th
                key={String(column.key)}
                style={{ width: column.width }}
                onClick={() => column.sortable && handleSort(column.key)}
                className={column.sortable ? 'sortable' : ''}
              >
                {column.title}
                {sortConfig?.key === column.key && (
                  <span>{sortConfig.direction === 'asc' ? ' ↑' : ' ↓'}</span>
                )}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {sortedData.map((item, index) => (
            <tr
              key={index}
              onClick={() => onRowClick?.(item)}
              className={onRowClick ? 'clickable' : ''}
            >
              {columns.map(column => {
                const value = item[column.key];
                return (
                  <td key={String(column.key)}>
                    {column.render ? column.render(value, item) : String(value)}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      {data.length === 0 && (
        <div className="empty-message">{emptyMessage}</div>
      )}
    </div>
  );
}

// Usage
const UserTable: React.FC = () => {
  const [users] = useState<User[]>([
    { id: 1, name: 'John', email: 'john@example.com', role: 'admin' },
    { id: 2, name: 'Jane', email: 'jane@example.com', role: 'user' }
  ]);

  const columns: ColumnConfig<User>[] = [
    {
      key: 'name',
      title: 'Name',
      sortable: true,
      render: (value, user) => <strong>{value}</strong>
    },
    {
      key: 'email',
      title: 'Email',
      sortable: true
    },
    {
      key: 'role',
      title: 'Role',
      sortable: true,
      render: (value) => (
        <span className={`role role-${value}`}>{value}</span>
      )
    }
  ];

  return (
    <DataTable
      data={users}
      columns={columns}
      onRowClick={(user) => console.log('Clicked:', user)}
    />
  );
};
```

---

## Type Inference Strategies

### Inferring from Props

```tsx
// Infer props type from component
type ComponentProps<T> = T extends React.ComponentType<infer P> ? P : never;

// Usage
type ButtonProps = ComponentProps<typeof Button>;
// ButtonProps will be the type of Button's props

// Infer from event
type EventType<T> = T extends (event: infer E) => any ? E : never;

type ClickEvent = EventType<React.MouseEventHandler>;
// ClickEvent is React.MouseEvent

// Infer from promise
type PromiseType<T> = T extends Promise<infer P> ? P : never;

type UserDataType = PromiseType<ReturnType<typeof fetchUser>>;
// UserDataType is the type returned by fetchUser
```

### Smart Type Inference

```tsx
// Function with inferred return type
function createApiHook<T>(url: string) {
  return () => {
    const [data, setData] = useState<T | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<Error | null>(null);

    useEffect(() => {
      fetch(url)
        .then(res => res.json())
        .then(setData)
        .catch(setError)
        .finally(() => setLoading(false));
    }, [url]);

    return { data, loading, error } as const;
  };
}

// Usage - TypeScript infers the return type
const useUsers = createApiHook<User[]>('/api/users');
const usePosts = createApiHook<Post[]>('/api/posts');

// Type guard with inference
function isString(value: unknown): value is string {
  return typeof value === 'string';
}

function processValue(value: unknown) {
  if (isString(value)) {
    // TypeScript knows value is string here
    return value.toUpperCase();
  }
  return value;
}
```

---

## Utility Types

### Built-in Utility Types

```tsx
// Partial - Make all properties optional
type UserUpdate = Partial<User>;

// Required - Make all properties required
type RequiredUser = Required<User>;

// Pick - Select specific properties
type UserBasicInfo = Pick<User, 'id' | 'name' | 'email'>;

// Omit - Remove specific properties
type CreateUserRequest = Omit<User, 'id' | 'createdAt'>;

// Record - Create object type with specific keys
type UserRoles = Record<string, 'admin' | 'user' | 'guest'>;

// Exclude - Exclude from union
type Primitive = Exclude<string | number | boolean, string>;

// Extract - Extract from union
type StringKeys = Extract<keyof User, string>;

// NonNullable - Remove null and undefined
type NonNullableString = NonNullable<string | null | undefined>;

// ReturnType - Get function return type
type FetchUserReturn = ReturnType<typeof fetchUser>;

// Parameters - Get function parameters
type FetchUserParams = Parameters<typeof fetchUser>;

// InstanceType - Get class instance type
type UserInstance = InstanceType<typeof UserClass>;
```

### Custom Utility Types

```tsx
// DeepPartial - Make all nested properties optional
type DeepPartial<T> = {
  [P in keyof T]?: T[P] extends object ? DeepPartial<T[P]> : T[P];
};

// DeepRequired - Make all nested properties required
type DeepRequired<T> = {
  [P in keyof T]-?: T[P] extends object ? DeepRequired<T[P]> : T[P];
};

// Optional - Make specific properties optional
type Optional<T, K extends keyof T> = Omit<T, K> & Partial<Pick<T, K>>;

// Required - Make specific properties required
type Required<T, K extends keyof T> = Omit<T, K> & Required<Pick<T, K>>;

// ValueOf - Get value type of object
type ValueOf<T> = T[keyof T];

// ArrayElement - Get element type of array
type ArrayElement<T> = T extends (infer U)[] ? U : never;

// Functions - Extract function types
type Functions<T> = {
  [K in keyof T]: T[K] extends Function ? T[K] : never;
};

// EventProps - Extract event handler props
type EventProps<T> = {
  [K in keyof T as K extends `on${string}` ? K : never]: T[K];
};

// Usage
type DeepPartialUser = DeepPartial<User>;
type OptionalId = Optional<User, 'id'>;
type UserRoleType = ValueOf<UserRoles>;
```

---

## Best Practices

### 1. Define Interfaces Over Types

```tsx
// ✅ Good - Use interfaces for object shapes
interface User {
  id: number;
  name: string;
  email: string;
}

// ❌ Avoid - Use types for unions, primitives, or utility types
type User = {
  id: number;
  name: string;
  email: string;
};

// ✅ Good - Use types for unions
type Status = 'loading' | 'success' | 'error';

// ✅ Good - Use types for utility operations
type UserUpdate = Partial<User>;
```

### 2. Use Generics for Reusable Components

```tsx
// ✅ Good - Generic component
interface FetchListProps<T> {
  url: string;
  renderItem: (item: T) => React.ReactNode;
}

function FetchList<T>({ url, renderItem }: FetchListProps<T>) {
  // Implementation
}

// ❌ Avoid - Duplicating for each type
function UserList({ url }: { url: string }) {
  // User-specific implementation
}

function PostList({ url }: { url: string }) {
  // Post-specific implementation
}
```

### 3. Prefer Specific Types Over any

```tsx
// ✅ Good - Specific type
function processUser(user: User) {
  // Implementation
}

// ❌ Avoid - Using any
function processData(data: any) {
  // Implementation - no type safety
}

// ✅ Better - Generic with constraints
function processData<T extends { id: string }>(data: T) {
  // Implementation with some type safety
}
```

### 4. Use Type Guards

```tsx
// Type guard function
function isUser(obj: unknown): obj is User {
  return (
    typeof obj === 'object' &&
    obj !== null &&
    'id' in obj &&
    'name' in obj &&
    'email' in obj
  );
}

// Usage
function processUnknown(data: unknown) {
  if (isUser(data)) {
    // TypeScript knows data is User
    console.log(data.name);
  }
}

// Discriminated union type guard
function isLoading(state: AsyncState): state is LoadingState {
  return state.type === 'loading';
}
```

### 5. Leverage const Assertions

```tsx
// ✅ Good - const assertion for readonly
const ROLES = ['admin', 'user', 'guest'] as const;
type Role = typeof ROLES[number]; // 'admin' | 'user' | 'guest'

// ✅ Good - const for objects
const CONFIG = {
  apiUrl: 'https://api.example.com',
  timeout: 5000,
  retries: 3
} as const;

type Config = typeof CONFIG;
```

---

## Common Pitfalls

### 1. Missing Dependencies in useEffect

```tsx
// ❌ Problem - Missing dependency
useEffect(() => {
  fetchData(userId);
}, []); // Missing userId

// ✅ Solution - Include all dependencies
useEffect(() => {
  fetchData(userId);
}, [userId]);

// ✅ Alternative - useCallback to stabilize
const fetchUserData = useCallback(() => {
  fetchData(userId);
}, [userId]);

useEffect(() => {
  fetchUserData();
}, [fetchUserData]);
```

### 2. Type Assertion Over Type Inference

```tsx
// ❌ Problem - Unnecessary type assertion
const user = response.data as User;

// ✅ Solution - Type guard or type checking
const user = isUser(response.data) ? response.data : null;

// ✅ Or - Type assertion with validation
const user = response.data as unknown as User;
if (!validateUser(user)) {
  throw new Error('Invalid user data');
}
```

### 3. Mutable Refs with Wrong Types

```tsx
// ❌ Problem - Wrong ref type
const ref = useRef<any>();

// ✅ Solution - Proper ref typing
const inputRef = useRef<HTMLInputElement>(null);
const divRef = useRef<HTMLDivElement>(null);

// For custom components
const componentRef = useRef<ComponentRef>(null);
```

### 4. Optional Chaining with Non-Nullable Types

```tsx
// ❌ Problem - Optional chaining on non-nullable
const name = user?.name; // user is not nullable

// ✅ Solution - Direct access
const name = user.name;

// ✅ Or - Proper nullable check
const name = user?.name ?? 'Default';
```

### 5. Overly Complex Types

```tsx
// ❌ Problem - Too complex
type ComplexType<T> = T extends { a: infer A }
  ? A extends { b: infer B }
    ? B extends { c: infer C }
      ? C
      : never
    : never
  : never;

// ✅ Solution - Break it down
interface Step1 {
  a: { b: { c: string } };
}

type ExtractedType<T> = T extends { a: { b: { c: infer C } } } ? C : never;
```

---

## Interview Questions

### Mid Level

**Q: How do you properly type a custom hook in TypeScript that returns multiple values?**

✅ **Strong Answer**:
"I type custom hooks by defining clear interfaces for return values:

**1. Basic Custom Hook Typing:**

```tsx
// Define return type interface
interface UseCounterReturn {
  count: number;
  increment: () => void;
  decrement: () => void;
  reset: () => void;
}

function useCounter(initialValue = 0): UseCounterReturn {
  const [count, setCount] = useState(initialValue);
  
  const increment = () => setCount(prev => prev + 1);
  const decrement = () => setCount(prev => prev - 1);
  const reset = () => setCount(initialValue);
  
  return { count, increment, decrement, reset };
}
```

**2. Generic Custom Hook:**

```tsx
// Generic hook with type parameter
interface UseApiState<T> {
  data: T | null;
  loading: boolean;
  error: Error | null;
  refetch: () => Promise<void>;
}

function useApi<T>(url: string): UseApiState<T> {
  const [state, setState] = useState<UseApiState<T>>({
    data: null,
    loading: true,
    error: null,
    refetch: async () => {}
  });
  
  const refetch = useCallback(async () => {
    setState(prev => ({ ...prev, loading: true, error: null }));
    
    try {
      const response = await fetch(url);
      const data = await response.json();
      setState({ data, loading: false, error: null, refetch });
    } catch (error) {
      setState({ data: null, loading: false, error: error as Error, refetch });
    }
  }, [url]);
  
  useEffect(() => {
    refetch();
  }, [refetch]);
  
  return state;
}

// Usage with inferred type
const { data, loading, error } = useApi<User[]>('/api/users');
```

**3. Conditional Return Types:**

```tsx
// Hook with conditional return type
interface UseAuthReturn {
  user: User | null;
  login: (credentials: LoginCredentials) => Promise<void>;
  logout: () => void;
  isLoading: boolean;
}

function useAuth(): UseAuthReturn {
  // Implementation
  return {
    user: null,
    login: async () => {},
    logout: () => {},
    isLoading: false
  };
}

// With generics for flexibility
function useForm<T extends Record<string, any>>(
  initialValues: T,
  validate?: (values: T) => Record<keyof T, string | undefined>
) {
  type FormErrors = Partial<Record<keyof T, string>>;
  
  const [values, setValues] = useState<T>(initialValues);
  const [errors, setErrors] = useState<FormErrors>({});
  const [touched, setTouched] = useState<Partial<Record<keyof T, boolean>>>({});
  
  const setValue = useCallback(<K extends keyof T>(field: K, value: T[K]) => {
    setValues(prev => ({ ...prev, [field]: value }));
    setTouched(prev => ({ ...prev, [field]: true }));
    
    if (validate) {
      const fieldErrors = validate({ ...values, [field]: value });
      setErrors(prev => ({ ...prev, [field]: fieldErrors[field] }));
    }
  }, [values, validate]);
  
  return {
    values,
    errors,
    touched,
    setValue,
    isValid: Object.keys(errors).every(key => !errors[key as keyof T])
  } as const;
}
```

**4. Best Practices:**
- Always define return types for clarity
- Use generics for reusable hooks
- Use `as const` for immutable returns
- Provide clear JSDoc comments

This ensures type safety and better developer experience."

---

### Senior Level

**Q: Design a type-safe form system with TypeScript that includes validation, field dependencies, and dynamic field generation.**

✅ **Strong Answer**:
"I'll design a comprehensive type-safe form system:

**1. Core Type Definitions:**

```typescript
// Field configuration types
type FieldType = 
  | 'text' 
  | 'email' 
  | 'password' 
  | 'number' 
  | 'select' 
  | 'checkbox' 
  | 'radio'
  | 'textarea';

interface FieldOption {
  value: string;
  label: string;
  disabled?: boolean;
}

interface BaseFieldConfig {
  name: string;
  label: string;
  type: FieldType;
  required?: boolean;
  disabled?: boolean;
  placeholder?: string;
  description?: string;
  validate?: (value: any, allValues: Record<string, any>) => string | undefined;
  dependencies?: string[];
  condition?: (values: Record<string, any>) => boolean;
}

interface TextFieldConfig extends BaseFieldConfig {
  type: 'text' | 'email' | 'password' | 'textarea';
  minLength?: number;
  maxLength?: number;
  pattern?: RegExp;
}

interface SelectFieldConfig extends BaseFieldConfig {
  type: 'select';
  options: FieldOption[];
  multiple?: boolean;
  searchable?: boolean;
}

interface NumberFieldConfig extends BaseFieldConfig {
  type: 'number';
  min?: number;
  max?: number;
  step?: number;
}

interface CheckboxFieldConfig extends BaseFieldConfig {
  type: 'checkbox';
  checkedValue?: any;
  uncheckedValue?: any;
}

type FieldConfig = 
  | TextFieldConfig 
  | SelectFieldConfig 
  | NumberFieldConfig 
  | CheckboxFieldConfig;

// Form state types
type FormValues<T extends Record<string, FieldConfig>> = {
  [K in keyof T]: T[K]['type'] extends 'checkbox' 
    ? T[K]['checkedValue'] extends infer C 
      ? C extends undefined 
        ? boolean 
        : C 
      : boolean
    : T[K]['type'] extends 'number'
    ? number
    : T[K]['type'] extends 'select' & { multiple: true }
    ? string[]
    : string;
};

type FormErrors<T extends Record<string, FieldConfig>> = Partial<
  Record<keyof T, string>
>;

type FormTouched<T extends Record<string, FieldConfig>> = Partial<
  Record<keyof T, boolean>
>;
```

**2. Form Hook Implementation:**

```typescript
function useForm<T extends Record<string, FieldConfig>>(
  config: T,
  options: {
    initialValues?: Partial<FormValues<T>>;
    onSubmit?: (values: FormValues<T>) => void | Promise<void>;
    validate?: (values: FormValues<T>) => FormErrors<T>;
  } = {}
) {
  type Values = FormValues<T>;
  type Errors = FormErrors<T>;
  type Touched = FormTouched<T>;

  // Initialize form state
  const [values, setValues] = useState<Values>(() => {
    const initialValues = {} as Values;
    Object.entries(config).forEach(([key, field]) => {
      const typedKey = key as keyof T;
      if (field.type === 'checkbox') {
        initialValues[typedKey] = (field as CheckboxFieldConfig).uncheckedValue ?? false;
      } else if (field.type === 'number') {
        initialValues[typedKey] = 0;
      } else if (field.type === 'select' && (field as SelectFieldConfig).multiple) {
        initialValues[typedKey] = [] as any;
      } else {
        initialValues[typedKey] = '' as any;
      }
    });
    
    return { ...initialValues, ...options.initialValues };
  });

  const [errors, setErrors] = useState<Errors>({});
  const [touched, setTouched] = useState<Touched>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Field value setter
  const setFieldValue = useCallback(<K extends keyof T>(
    fieldName: K,
    value: Values[K]
  ) => {
    setValues(prev => ({ ...prev, [fieldName]: value }));
    setTouched(prev => ({ ...prev, [fieldName]: true }));
    
    // Validate field
    const field = config[fieldName];
    if (field.validate) {
      const error = field.validate(value, values);
      setErrors(prev => ({ ...prev, [fieldName]: error }));
    }
    
    // Validate dependent fields
    if (field.dependencies) {
      field.dependencies.forEach(dep => {
        const depField = config[dep as keyof T];
        if (depField.validate) {
          const error = depField.validate(values[dep], values);
          setErrors(prev => ({ ...prev, [dep]: error }));
        }
      });
    }
  }, [config, values]);

  // Field blur handler
  const setFieldTouched = useCallback(<K extends keyof T>(
    fieldName: K,
    isTouched = true
  ) => {
    setTouched(prev => ({ ...prev, [fieldName]: isTouched }));
  }, []);

  // Validate entire form
  const validateForm = useCallback((): boolean => {
    const newErrors: Errors = {};
    
    // Field-level validation
    Object.entries(config).forEach(([key, field]) => {
      const typedKey = key as keyof T;
      const value = values[typedKey];
      
      if (field.required && (!value || value === '')) {
        newErrors[typedKey] = `${field.label} is required`;
      } else if (field.validate) {
        const error = field.validate(value, values);
        if (error) {
          newErrors[typedKey] = error;
        }
      }
    });
    
    // Form-level validation
    if (options.validate) {
      const formErrors = options.validate(values);
      Object.assign(newErrors, formErrors);
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }, [config, values, options.validate]);

  // Form submission
  const handleSubmit = useCallback(async (e?: React.FormEvent) => {
    e?.preventDefault();
    
    if (!validateForm()) {
      return;
    }
    
    setIsSubmitting(true);
    
    try {
      await options.onSubmit?.(values);
    } catch (error) {
      console.error('Form submission error:', error);
    } finally {
      setIsSubmitting(false);
    }
  }, [validateForm, values, options.onSubmit]);

  // Reset form
  const resetForm = useCallback(() => {
    const initialValues = {} as Values;
    Object.entries(config).forEach(([key, field]) => {
      const typedKey = key as keyof T;
      if (field.type === 'checkbox') {
        initialValues[typedKey] = (field as CheckboxFieldConfig).uncheckedValue ?? false;
      } else {
        initialValues[typedKey] = '' as any;
      }
    });
    
    setValues({ ...initialValues, ...options.initialValues });
    setErrors({});
    setTouched({});
  }, [config, options.initialValues]);

  // Check if field should be visible
  const isFieldVisible = useCallback(<K extends keyof T>(
    fieldName: K
  ): boolean => {
    const field = config[fieldName];
    if (!field.condition) return true;
    return field.condition(values);
  }, [config, values]);

  return {
    values,
    errors,
    touched,
    isSubmitting,
    setFieldValue,
    setFieldTouched,
    handleSubmit,
    resetForm,
    validateForm,
    isFieldVisible
  } as const;
}
```

**3. Dynamic Field Component:**

```tsx
interface FieldComponentProps<T extends Record<string, FieldConfig>> {
  config: T[keyof T];
  value: any;
  error?: string;
  touched?: boolean;
  onChange: (value: any) => void;
  onBlur: () => void;
}

const FieldComponent = <T extends Record<string, FieldConfig>>({
  config,
  value,
  error,
  touched,
  onChange,
  onBlur
}: FieldComponentProps<T>) => {
  const fieldId = `field-${config.name}`;
  const hasError = touched && !!error;
  
  const baseProps = {
    id: fieldId,
    disabled: config.disabled,
    onBlur,
    'aria-describedby': hasError ? `${fieldId}-error` : undefined,
    'aria-invalid': hasError
  };
  
  switch (config.type) {
    case 'text':
    case 'email':
    case 'password':
      return (
        <TextField
          {...baseProps}
          type={config.type}
          value={value || ''}
          onChange={(e) => onChange(e.target.value)}
          placeholder={config.placeholder}
          minLength={config.minLength}
          maxLength={config.maxLength}
          pattern={config.pattern}
        />
      );
      
    case 'textarea':
      return (
        <TextareaField
          {...baseProps}
          value={value || ''}
          onChange={(e) => onChange(e.target.value)}
          placeholder={config.placeholder}
          minLength={config.minLength}
          maxLength={config.maxLength}
        />
      );
      
    case 'number':
      return (
        <NumberField
          {...baseProps}
          value={value || 0}
          onChange={(e) => onChange(Number(e.target.value))}
          min={config.min}
          max={config.max}
          step={config.step}
        />
      );
      
    case 'select':
      return (
        <SelectField
          {...baseProps}
          value={value || ''}
          onChange={(e) => onChange(e.target.value)}
          options={config.options}
          multiple={config.multiple}
          searchable={config.searchable}
        />
      );
      
    case 'checkbox':
      const { checkedValue = true, uncheckedValue = false } = config;
      const isChecked = value === checkedValue;
      
      return (
        <CheckboxField
          {...baseProps}
          checked={isChecked}
          onChange={(e) => onChange(e.target.checked ? checkedValue : uncheckedValue)}
        />
      );
      
    default:
      const _exhaustiveCheck: never = config;
      return null;
  }
};
```

**4. Form Builder Component:**

```tsx
interface FormBuilderProps<T extends Record<string, FieldConfig>> {
  config: T;
  form: ReturnType<typeof useForm<T>>;
  className?: string;
}

function FormBuilder<T extends Record<string, FieldConfig>>({
  config,
  form,
  className
}: FormBuilderProps<T>) {
  const { values, errors, touched, setFieldValue, setFieldTouched, handleSubmit } = form;
  
  return (
    <form onSubmit={handleSubmit} className={className}>
      {Object.entries(config).map(([key, field]) => {
        const fieldName = key as keyof T;
        
        // Skip hidden fields
        if (!form.isFieldVisible(fieldName)) {
          return null;
        }
        
        return (
          <FormField
            key={fieldName}
            label={field.label}
            required={field.required}
            description={field.description}
            error={touched[fieldName] ? errors[fieldName] : undefined}
          >
            <FieldComponent
              config={field}
              value={values[fieldName]}
              error={errors[fieldName]}
              touched={touched[fieldName]}
              onChange={(value) => setFieldValue(fieldName, value)}
              onBlur={() => setFieldTouched(fieldName)}
            />
          </FormField>
        );
      })}
      
      <FormActions>
        <Button type="submit" disabled={form.isSubmitting}>
          {form.isSubmitting ? 'Submitting...' : 'Submit'}
        </Button>
        <Button type="button" variant="secondary" onClick={form.resetForm}>
          Reset
        </Button>
      </FormActions>
    </form>
  );
}
```

**5. Usage Example:**

```typescript
// Define form configuration with full type safety
const userFormConfig = {
  name: {
    name: 'name',
    label: 'Full Name',
    type: 'text' as const,
    required: true,
    validate: (value: string) => {
      if (value.length < 2) return 'Name must be at least 2 characters';
    }
  },
  email: {
    name: 'email',
    label: 'Email Address',
    type: 'email' as const,
    required: true,
    validate: (value: string) => {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
        return 'Invalid email address';
      }
    }
  },
  age: {
    name: 'age',
    label: 'Age',
    type: 'number' as const,
    required: true,
    min: 18,
    max: 120,
    validate: (value: number) => {
      if (value < 18) return 'Must be at least 18 years old';
    }
  },
  role: {
    name: 'role',
    label: 'Role',
    type: 'select' as const,
    required: true,
    options: [
      { value: 'user', label: 'User' },
      { value: 'admin', label: 'Administrator' },
      { value: 'moderator', label: 'Moderator' }
    ]
  },
  notifications: {
    name: 'notifications',
    label: 'Email Notifications',
    type: 'checkbox' as const,
    description: 'Receive email updates about your account',
    condition: (values) => values.role === 'admin' // Only show for admins
  },
  department: {
    name: 'department',
    label: 'Department',
    type: 'select' as const,
    required: true,
    dependencies: ['role'], // Re-validate when role changes
    options: [
      { value: 'it', label: 'IT' },
      { value: 'hr', label: 'Human Resources' },
      { value: 'finance', label: 'Finance' }
    ],
    condition: (values) => values.role !== 'user', // Only show for non-users
    validate: (value: string, allValues) => {
      if (allValues.role === 'admin' && value === 'hr') {
        return 'Admins cannot be in HR department';
      }
    }
  }
} as const;

// Component usage
const UserForm: React.FC = () => {
  const form = useForm(userFormConfig, {
    initialValues: {
      notifications: true
    },
    onSubmit: async (values) => {
      console.log('Form submitted:', values);
      await createUser(values);
    },
    validate: (values) => {
      const errors: FormErrors<typeof userFormConfig> = {};
      
      // Cross-field validation
      if (values.role === 'admin' && values.age < 21) {
        errors.age = 'Admins must be at least 21 years old';
      }
      
      return errors;
    }
  });
  
  return (
    <div>
      <h1>User Registration</h1>
      <FormBuilder config={userFormConfig} form={form} />
      
      <DebugPanel>
        <h3>Form State</h3>
        <pre>{JSON.stringify(form.values, null, 2)}</pre>
        <h3>Errors</h3>
        <pre>{JSON.stringify(form.errors, null, 2)}</pre>
      </DebugPanel>
    </div>
  );
};
```

**Key Features:**
- **Full Type Safety**: All field types and values are typed
- **Dynamic Fields**: Fields can be shown/hidden based on conditions
- **Field Dependencies**: Fields can depend on other fields
- **Validation**: Field-level and form-level validation
- **Extensible**: Easy to add new field types
- **Type Inference**: TypeScript infers all types correctly

This system provides maximum type safety while being flexible and maintainable."

---

## Summary

✅ **TypeScript Fundamentals** - Basic types, unions, intersections  
✅ **Component Typing** - Props, event handlers, styled components  
✅ **Hooks Typing** - useState, useEffect, custom hooks  
✅ **Advanced Types** - Conditional, mapped, template literal types  
✅ **Generic Components** - Reusable type-safe components  
✅ **Type Inference** - Smart inference strategies  
✅ **Utility Types** - Built-in and custom utilities  
✅ **Best Practices** - Interfaces, generics, type guards  
✅ **Common Pitfalls** - Avoiding common mistakes  

---

## Next Chapter

Continue to [Chapter 49: Scalability Patterns](../11-architecture/49-scalability-patterns.md)

---

**Chapter 48 Complete** ✅  
You now understand TypeScript with React at a production engineer level.
