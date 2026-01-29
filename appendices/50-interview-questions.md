# Appendix A: Interview Questions Bank

> "Comprehensive collection of React interview questions from junior to senior level with detailed answers."

---

## Table of Contents
- [Junior Level Questions](#junior-level-questions)
- [Mid Level Questions](#mid-level-questions)
- [Senior Level Questions](#senior-level-questions)
- [Lead/Architect Level Questions](#leadarchitect-level-questions)
- [System Design Questions](#system-design-questions)
- [Practical Coding Challenges](#practical-coding-challenges)
- [Behavioral Questions](#behavioral-questions)

---

## Junior Level Questions

### Q1: What is React and why would you use it?

✅ **Answer**:
"React is a JavaScript library for building user interfaces, particularly web applications with complex, interactive UIs.

**Key Features:**
- **Component-based**: Build encapsulated components that manage their own state
- **Virtual DOM**: Efficient updates through diffing algorithm
- **Unidirectional data flow**: Predictable state management
- **JSX**: Syntax extension for JavaScript

**Why Use React:**
- Reusable components reduce code duplication
- Large ecosystem and community support
- Performance optimizations with Virtual DOM
- Great developer experience with hot reloading
- Used by major companies (Facebook, Netflix, Airbnb)

```jsx
// Simple component example
function Welcome({ name }) {
  return <h1>Hello, {name}!</h1>;
}

// Usage
<Welcome name="Alice" />
```

React makes it easier to build and maintain complex UIs by breaking them into smaller, manageable pieces."

---

### Q2: What is JSX and how does it work?

✅ **Answer**:
"JSX (JavaScript XML) is a syntax extension for JavaScript that allows you to write HTML-like code in your JavaScript files.

**How JSX Works:**
```jsx
// JSX code
const element = <h1 className="greeting">Hello, world!</h1>;

// Compiled to JavaScript
const element = React.createElement(
  'h1',
  {className: 'greeting'},
  'Hello, world!'
);
```

**Key Points:**
- JSX is not HTML - it's syntactic sugar for `React.createElement()`
- Must have one root element (or use fragments)
- Uses camelCase for attributes (e.g., `className` instead of `class`)
- Can embed JavaScript expressions in curly braces

```jsx
// Embedding expressions
const name = 'John';
const element = <h1>Hello, {name}</h1>;

// Conditional rendering
const isLoggedIn = true;
const button = isLoggedIn ? <LogoutButton /> : <LoginButton />;

// Mapping arrays
const items = ['Apple', 'Banana', 'Orange'];
const listItems = items.map(item => <li key={item}>{item}</li>);
```

JSX makes React code more readable and familiar to developers with HTML background."

---

### Q3: What is the difference between functional and class components?

✅ **Answer**:
"React has two types of components: functional components and class components.

**Functional Components:**
```jsx
// Modern functional component with hooks
function Counter() {
  const [count, setCount] = useState(0);
  
  return (
    <div>
      <p>You clicked {count} times</p>
      <button onClick={() => setCount(count + 1)}>
        Click me
      </button>
    </div>
  );
}

// Arrow function version
const Counter = () => {
  const [count, setCount] = useState(0);
  // ... same as above
};
```

**Class Components:**
```jsx
// Class component
class Counter extends React.Component {
  constructor(props) {
    super(props);
    this.state = { count: 0 };
  }
  
  render() {
    return (
      <div>
        <p>You clicked {this.state.count} times</p>
        <button onClick={() => this.setState({ count: this.state.count + 1 })}>
          Click me
        </button>
      </div>
    );
  }
}
```

**Key Differences:**
1. **Syntax**: Functional components are functions, class components use ES6 classes
2. **State Management**: 
   - Functional: useState hook
   - Class: this.state and this.setState
3. **Lifecycle**: 
   - Functional: useEffect hook
   - Class: componentDidMount, componentDidUpdate, etc.
4. **this keyword**: Class components need to bind `this`, functional don't
5. **Hooks**: Only functional components can use hooks

**Current Best Practice:**
- Use functional components with hooks (since React 16.8)
- Class components are still supported but not recommended for new code"

---

### Q4: What are React hooks and why were they introduced?

✅ **Answer**:
"Hooks are functions that let you 'hook into' React state and lifecycle features from functional components.

**Why Hooks Were Introduced:**
1. **Simplify component logic**: No more class complexity
2. **Reuse stateful logic**: Custom hooks for sharing logic
3. **Easier to understand**: No `this` binding confusion
4. **Better composition**: Logic can be split into smaller functions

**Common Hooks:**

```jsx
// useState - for state management
import { useState } from 'react';

function Counter() {
  const [count, setCount] = useState(0);
  return <button onClick={() => setCount(count + 1)}>{count}</button>;
}

// useEffect - for side effects
import { useEffect, useState } from 'react';

function Timer() {
  const [seconds, setSeconds] = useState(0);
  
  useEffect(() => {
    const interval = setInterval(() => {
      setSeconds(s => s + 1);
    }, 1000);
    
    return () => clearInterval(interval); // Cleanup
  }, []);
  
  return <div>Timer: {seconds}s</div>;
}

// useContext - for consuming context
import { useContext } from 'react';

function ThemedButton() {
  const theme = useContext(ThemeContext);
  return <button style={{ background: theme.background }}>Click</button>;
}

// Custom hook - reusable logic
function useCounter(initialValue = 0) {
  const [count, setCount] = useState(initialValue);
  
  const increment = () => setCount(c => c + 1);
  const decrement = () => setCount(c => c - 1);
  const reset = () => setCount(initialValue);
  
  return { count, increment, decrement, reset };
}
```

**Rules of Hooks:**
1. Only call hooks at the top level (not in loops or conditions)
2. Only call hooks from React functions (components or custom hooks)

Hooks revolutionized React development by making functional components as powerful as class components while being simpler to understand and test."

---

### Q5: How do you pass data from parent to child components?

✅ **Answer**:
"In React, data flows from parent to child through props (properties).

**Basic Props Passing:**
```jsx
// Parent component
function App() {
  const user = { name: 'John', age: 30 };
  
  return <UserProfile user={user} />;
}

// Child component
function UserProfile({ user }) {
  return (
    <div>
      <h2>{user.name}</h2>
      <p>Age: {user.age}</p>
    </div>
  );
}
```

**Props with Different Types:**
```jsx
function Parent() {
  return (
    <Child
      name="Sarah"           // String
      age={25}               // Number
      isActive={true}        // Boolean
      hobbies={['reading', 'coding']} // Array
      address={{             // Object
        city: 'New York',
        country: 'USA'
      }}
      onClick={handleClick}  // Function
    />
  );
}
```

**Destructuring Props:**
```jsx
// Multiple ways to destructure
function Child1({ name, age }) {
  return <div>{name} - {age}</div>;
}

function Child2(props) {
  const { name, age } = props;
  return <div>{name} - {age}</div>;
}

// With default values
function Child3({ name = 'Guest', age = 0 }) {
  return <div>{name} - {age}</div>;
}
```

**Props Validation with PropTypes:**
```jsx
import PropTypes from 'prop-types';

function Child({ name, age, isActive }) {
  return <div>{name} - {age} - {isActive ? 'Active' : 'Inactive'}</div>;
}

Child.propTypes = {
  name: PropTypes.string.isRequired,
  age: PropTypes.number,
  isActive: PropTypes.bool
};

Child.defaultProps = {
  age: 0,
  isActive: false
};
```

**Key Points:**
- Props are read-only (immutable)
- Data flows unidirectionally (parent → child)
- Can pass any JavaScript value as props
- Use PropTypes or TypeScript for type checking"

---

## Mid Level Questions

### Q6: Explain the Virtual DOM and how it improves performance

✅ **Answer**:
"The Virtual DOM (VDOM) is a JavaScript representation of the real DOM. It's a key optimization that makes React fast.

**How Virtual DOM Works:**

```jsx
// 1. Initial render - React creates virtual DOM
const virtualElement = {
  type: 'div',
  props: {
    className: 'container',
    children: [
      { type: 'h1', props: { children: 'Hello' } },
      { type: 'p', props: { children: 'World' } }
    ]
  }
};

// 2. State change creates new virtual DOM
const newVirtualElement = {
  type: 'div',
  props: {
    className: 'container',
    children: [
      { type: 'h1', props: { children: 'Hello Updated' } }, // Changed
      { type: 'p', props: { children: 'World' } }
    ]
  }
};

// 3. Diffing algorithm compares old and new VDOM
const changes = diff(virtualElement, newVirtualElement);
// Result: { type: 'UPDATE_TEXT', element: h1, newText: 'Hello Updated' }

// 4. Only changed parts are updated in real DOM
applyChanges(realDOM, changes);
```

**Performance Benefits:**
1. **Batch Updates**: Multiple changes are grouped together
2. **Minimal DOM Manipulation**: Only updates what changed
3. **Efficient Diffing**: O(n) complexity comparison algorithm
4. **Async Rendering**: Updates can be prioritized and interrupted

```jsx
// Example of efficient updates
function TodoList({ todos }) {
  return (
    <ul>
      {todos.map(todo => (
        <li key={todo.id}>
          <span>{todo.text}</span>
          {todo.completed && <span>✓</span>}
        </li>
      ))}
    </ul>
  );
}

// When todos change, React will:
// 1. Create new VDOM with updated list
// 2. Compare with previous VDOM
// 3. Only update changed <li> elements
// 4. Leave unchanged <li> elements alone
```

**Without Virtual DOM (Direct DOM Manipulation):**
```javascript
// Inefficient - updates entire list
function updateTodos(todos) {
  const ul = document.getElementById('todo-list');
  ul.innerHTML = ''; // Clear all
  todos.forEach(todo => {
    const li = document.createElement('li');
    li.textContent = todo.text;
    ul.appendChild(li); // Reflow for each addition
  });
}
```

**Key Points:**
- VDOM is lightweight JavaScript objects
- Diffing identifies minimum changes needed
- Real DOM updates are expensive (reflow/repaint)
- React batches updates for better performance
- Enables features like time-slicing and concurrent rendering"

---

### Q7: What is the difference between controlled and uncontrolled components?

✅ **Answer**:
"Controlled and uncontrolled components are two approaches to handling form inputs in React.

**Controlled Components:**
Form inputs whose values are controlled by React state.

```jsx
function ControlledForm() {
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    password: ''
  });
  
  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };
  
  const handleSubmit = (e) => {
    e.preventDefault();
    console.log('Form data:', formData);
  };
  
  return (
    <form onSubmit={handleSubmit}>
      <input
        type="text"
        name="username"
        value={formData.username}
        onChange={handleChange}
        placeholder="Username"
      />
      <input
        type="email"
        name="email"
        value={formData.email}
        onChange={handleChange}
        placeholder="Email"
      />
      <input
        type="password"
        name="password"
        value={formData.password}
        onChange={handleChange}
        placeholder="Password"
      />
      <button type="submit">Submit</button>
    </form>
  );
}
```

**Uncontrolled Components:**
Form inputs that maintain their own internal state.

```jsx
function UncontrolledForm() {
  const usernameRef = useRef(null);
  const emailRef = useRef(null);
  const passwordRef = useRef(null);
  
  const handleSubmit = (e) => {
    e.preventDefault();
    console.log('Form data:', {
      username: usernameRef.current.value,
      email: emailRef.current.value,
      password: passwordRef.current.value
    });
  };
  
  return (
    <form onSubmit={handleSubmit}>
      <input
        type="text"
        name="username"
        ref={usernameRef}
        defaultValue="John" // Use defaultValue instead of value
        placeholder="Username"
      />
      <input
        type="email"
        name="email"
        ref={emailRef}
        placeholder="Email"
      />
      <input
        type="password"
        name="password"
        ref={passwordRef}
        placeholder="Password"
      />
      <button type="submit">Submit</button>
    </form>
  );
}
```

**Comparison:**

| Aspect | Controlled | Uncontrolled |
|--------|------------|--------------|
| **Data Source** | React state | DOM itself |
| **Value Prop** | Required | Use defaultValue |
| **Updates** | Via onChange | Direct DOM access |
| **Validation** | Real-time | On submit |
| **Performance** | Slightly slower (re-renders) | Faster (no re-renders) |
| **Use Cases** | Most forms, validation | File inputs, integrations |

**When to Use Each:**

```jsx
// Controlled - Best for most cases
function SearchForm() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  
  useEffect(() => {
    if (query.length > 2) {
      searchAPI(query).then(setResults);
    }
  }, [query]);
  
  return (
    <input
      value={query}
      onChange={(e) => setQuery(e.target.value)}
      placeholder="Search..."
    />
  );
}

// Uncontrolled - Good for file inputs
function FileUpload() {
  const fileInputRef = useRef(null);
  
  const handleUpload = () => {
    const file = fileInputRef.current.files[0];
    // Upload file
  };
  
  return (
    <div>
      <input type="file" ref={fileInputRef} />
      <button onClick={handleUpload}>Upload</button>
    </div>
  );
}

// Hybrid approach
function HybridForm() {
  const [name, setName] = useState(''); // Controlled
  const fileRef = useRef(null); // Uncontrolled
  
  return (
    <form>
      <input value={name} onChange={(e) => setName(e.target.value)} />
      <input type="file" ref={fileRef} />
    </form>
  );
}
```

**Best Practices:**
- Use controlled components for most form inputs
- Use uncontrolled for file inputs or when integrating with non-React libraries
- Controlled components provide better validation and user experience"

---

### Q8: Explain React's component lifecycle methods

✅ **Answer**:
"Component lifecycle methods are special methods that automatically get called at different points in a component's life.

**Class Component Lifecycle:**

```jsx
class LifecycleComponent extends React.Component {
  // 1. Mounting phase
  constructor(props) {
    super(props);
    this.state = { count: 0 };
    console.log('1. Constructor');
  }
  
  static getDerivedStateFromProps(props, state) {
    console.log('2. getDerivedStateFromProps');
    // Rarely used - update state based on props
    return null;
  }
  
  render() {
    console.log('3. Render');
    return <div>Count: {this.state.count}</div>;
  }
  
  componentDidMount() {
    console.log('4. componentDidMount');
    // Good for: API calls, subscriptions, timers
    fetch('/api/data').then(data => this.setState({ data }));
  }
  
  // 2. Updating phase
  shouldComponentUpdate(nextProps, nextState) {
    console.log('5. shouldComponentUpdate');
    // Performance optimization - return false to prevent re-render
    return nextState.count !== this.state.count;
  }
  
  getSnapshotBeforeUpdate(prevProps, prevState) {
    console.log('6. getSnapshotBeforeUpdate');
    // Capture DOM info before update (e.g., scroll position)
    return { scrollPosition: window.scrollY };
  }
  
  componentDidUpdate(prevProps, prevState, snapshot) {
    console.log('7. componentDidUpdate');
    // Good for: DOM operations, network requests based on prop changes
    if (snapshot) {
      window.scrollTo(0, snapshot.scrollPosition);
    }
  }
  
  // 3. Unmounting phase
  componentWillUnmount() {
    console.log('8. componentWillUnmount');
    // Cleanup: timers, subscriptions, cancel requests
    clearInterval(this.timer);
  }
  
  // Error handling
  static getDerivedStateFromError(error) {
    console.log('9. getDerivedStateFromError');
    // Update state to show error UI
    return { hasError: true };
  }
  
  componentDidCatch(error, errorInfo) {
    console.log('10. componentDidCatch');
    // Log error to service
    logErrorToService(error, errorInfo);
  }
}
```

**Functional Component Lifecycle with Hooks:**

```jsx
function FunctionalLifecycle() {
  const [count, setCount] = useState(0);
  const [data, setData] = useState(null);
  
  // componentDidMount + componentDidUpdate
  useEffect(() => {
    console.log('Runs after render');
    // ComponentDidMount equivalent (empty dependency array)
    if (data === null) {
      fetch('/api/data').then(setData);
    }
    
    // ComponentDidUpdate equivalent (with dependencies)
    if (count > 0) {
      console.log('Count updated:', count);
    }
  }, [count]); // Dependency array
  
  // ComponentDidMount with cleanup
  useEffect(() => {
    const timer = setInterval(() => {
      setCount(c => c + 1);
    }, 1000);
    
    // Cleanup runs on unmount (componentWillUnmount)
    return () => clearInterval(timer);
  }, []);
  
  // Custom hook for lifecycle tracking
  useLifecycleLogger('FunctionalLifecycle');
  
  return <div>Count: {count}</div>;
}

// Custom lifecycle hook
function useLifecycleLogger(componentName) {
  useEffect(() => {
    console.log(`${componentName} mounted`);
    return () => console.log(`${componentName} unmounted`);
  }, []);
}
```

**Lifecycle Flow Summary:**

```
Mounting:
1. constructor()
2. getDerivedStateFromProps()
3. render()
4. componentDidMount()

Updating:
1. getDerivedStateFromProps()
2. shouldComponentUpdate()
3. render()
4. getSnapshotBeforeUpdate()
5. componentDidUpdate()

Unmounting:
1. componentWillUnmount()
```

**Common Use Cases:**
- `componentDidMount`: API calls, subscriptions
- `componentDidUpdate`: Respond to prop/state changes
- `componentWillUnmount`: Cleanup operations
- `shouldComponentUpdate`: Performance optimization

**Modern Approach:**
- Prefer functional components with hooks
- `useEffect` replaces most lifecycle methods
- Cleaner code with less complexity"

---

### Q9: How does React handle state updates and batching?

✅ **Answer**:
"React uses a sophisticated state update mechanism with batching for performance optimization.

**State Update Process:**

```jsx
function Counter() {
  const [count, setCount] = useState(0);
  const [name, setName] = useState('');
  
  const handleClick = () => {
    // These updates are batched!
    setCount(count + 1);
    setName('John');
    setCount(count + 2); // This overwrites the previous update
  };
  
  console.log('Render:', count, name);
  // Only one render with final values: count=2, name='John'
  
  return (
    <button onClick={handleClick}>
      Count: {count}, Name: {name}
    </button>
  );
}
```

**Automatic Batching (React 18+):**

```jsx
// In React 18, all state updates are batched automatically
function App() {
  const [count, setCount] = useState(0);
  const [flag, setFlag] = useState(false);
  
  const handleClick = () => {
    // All three updates are batched into one re-render
    fetch('/api').then(() => {
      setCount(c => c + 1); // Promise callback
      setFlag(f => !f);     // Still batched!
      setCount(c => c + 1); // Batched too!
    });
  };
  
  return <button onClick={handleClick}>Click me</button>;
}

// Before React 18, you'd need flushSync for unbatched updates
import { flushSync } from 'react-dom';

function LegacyExample() {
  const [count, setCount] = useState(0);
  const [flag, setFlag] = useState(false);
  
  const handleClick = () => {
    // Forces immediate update
    flushSync(() => {
      setCount(c => c + 1);
    });
    // This runs after the first update
    flushSync(() => {
      setFlag(f => !f);
    });
  };
}
```

**State Update Queue:**

```jsx
// React maintains an update queue
function StateQueueExample() {
  const [state, setState] = useState(0);
  
  const updateState = () => {
    // Updates are queued
    setState(prev => prev + 1); // 0 -> 1
    setState(prev => prev + 1); // 1 -> 2
    setState(prev => prev + 1); // 2 -> 3
    
    // Final state will be 3, not 1
  };
  
  return <button onClick={updateState}>State: {state}</button>;
}

// Incorrect way - using current state
function IncorrectUpdate() {
  const [state, setState] = useState(0);
  
  const updateState = () => {
    // This won't work as expected!
    setState(state + 1); // Uses stale state (0)
    setState(state + 1); // Uses stale state (0)
    setState(state + 1); // Uses stale state (0)
    
    // Final state will be 1, not 3!
  };
  
  return <button onClick={updateState}>State: {state}</button>;
}
```

**Concurrent Features (React 18):**

```jsx
import { startTransition, useDeferredValue } from 'react';

function SearchResults({ query }) {
  const [results, setResults] = useState([]);
  const deferredQuery = useDeferredValue(query);
  
  useEffect(() => {
    // This update can be interrupted
    startTransition(() => {
      search(deferredQuery).then(setResults);
    });
  }, [deferredQuery]);
  
  return (
    <div>
      {results.map(result => (
        <div key={result.id}>{result.title}</div>
      ))}
    </div>
  );
}
```

**Key Points:**
1. **Batching**: Multiple state updates are grouped into one re-render
2. **Functional Updates**: Use updater functions for reliable state updates
3. **Asynchronous**: State updates are not immediate
4. **Concurrent Mode**: Updates can be interrupted and prioritized
5. **Automatic Batching**: React 18 batches updates everywhere

**Best Practices:**
- Use functional updates when new state depends on old state
- Don't rely on state being updated immediately
- Use `useEffect` for side effects after state updates
- Leverage batching for better performance"

---

### Q10: What is React Context and when should you use it?

✅ **Answer**:
"React Context provides a way to pass data through the component tree without having to pass props down manually at every level.

**Basic Context Usage:**

```jsx
// 1. Create context
const ThemeContext = createContext('light');

// 2. Create provider component
function App() {
  const [theme, setTheme] = useState('light');
  
  return (
    <ThemeContext.Provider value={theme}>
      <Toolbar />
      <button onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}>
        Toggle Theme
      </button>
    </ThemeContext.Provider>
  );
}

// 3. Consume context
function Toolbar() {
  return <ThemedButton />;
}

function ThemedButton() {
  const theme = useContext(ThemeContext);
  
  return (
    <button style={{
      background: theme === 'dark' ? '#333' : '#FFF',
      color: theme === 'dark' ? '#FFF' : '#333'
    }}>
      I am a {theme} button
    </button>
  );
}
```

**Complex Context with Multiple Values:**

```jsx
// Create context with initial value
const AppContext = createContext({
  user: null,
  theme: 'light',
  language: 'en',
  updateUser: () => {},
  updateTheme: () => {},
  updateLanguage: () => {}
});

// Provider component with state management
export function AppProvider({ children }) {
  const [user, setUser] = useState(null);
  const [theme, setTheme] = useState('light');
  const [language, setLanguage] = useState('en');
  
  const updateUser = (newUser) => setUser(newUser);
  const updateTheme = (newTheme) => setTheme(newTheme);
  const updateLanguage = (newLanguage) => setLanguage(newLanguage);
  
  const value = {
    user,
    theme,
    language,
    updateUser,
    updateTheme,
    updateLanguage
  };
  
  return (
    <AppContext.Provider value={value}>
      {children}
    </AppContext.Provider>
  );
}

// Custom hook for easier consumption
export function useApp() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within AppProvider');
  }
  return context;
}

// Usage in components
function UserProfile() {
  const { user, theme, updateUser } = useApp();
  
  return (
    <div className={`profile profile-${theme}`}>
      <h2>{user?.name}</h2>
      <button onClick={() => updateUser({ ...user, name: 'New Name' })}>
        Update Name
      </button>
    </div>
  );
}
```

**Multiple Contexts:**

```jsx
// Separate contexts for different concerns
const ThemeContext = createContext();
const AuthContext = createContext();
const NotificationContext = createContext();

function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <NotificationProvider>
          <MainApp />
        </NotificationProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}

// Components can consume multiple contexts
function Header() {
  const theme = useContext(ThemeContext);
  const { user } = useContext(AuthContext);
  const { showNotification } = useContext(NotificationContext);
  
  return (
    <header className={theme}>
      Welcome, {user?.name}!
      <button onClick={() => showNotification('Hello!')}>
        Notify
      </button>
    </header>
  );
}
```

**When to Use Context:**

✅ **Good Use Cases:**
- Theme (dark/light mode)
- User authentication
- Language/localization
- Global settings
- Application state

```jsx
// Example: Authentication context
const AuthContext = createContext();

function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  
  useEffect(() => {
    // Check authentication on mount
    checkAuth().then(user => {
      setUser(user);
      setLoading(false);
    });
  }, []);
  
  const login = async (credentials) => {
    const user = await api.login(credentials);
    setUser(user);
  };
  
  const logout = () => {
    api.logout();
    setUser(null);
  };
  
  return (
    <AuthContext.Provider value={{ user, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}
```

❌ **Avoid Context For:**
- Frequently changing values (causes re-renders)
- Component-specific state
- Complex state management (use Redux/Zustand instead)

**Performance Optimization:**

```jsx
// Split context to prevent unnecessary re-renders
const ThemeStateContext = createContext();
const ThemeUpdateContext = createContext();

function ThemeProvider({ children }) {
  const [theme, setTheme] = useState('light');
  
  // Memoize value to prevent re-renders
  const themeState = useMemo(() => ({ theme }), [theme]);
  const themeUpdate = useMemo(() => ({ setTheme }), [setTheme]);
  
  return (
    <ThemeStateContext.Provider value={themeState}>
      <ThemeUpdateContext.Provider value={themeUpdate}>
        {children}
      </ThemeUpdateContext.Provider>
    </ThemeStateContext.Provider>
  );
}

// Components only subscribe to what they need
function ThemeButton() {
  const { theme } = useContext(ThemeStateContext); // Only re-renders on theme change
  return <button className={theme}>Click me</button>;
}

function ThemeToggle() {
  const { setTheme } = useContext(ThemeUpdateContext); // Only re-renders on setTheme change
  return <button onClick={() => setTheme('dark')}>Toggle</button>;
}
```

**Best Practices:**
- Keep context values stable with useMemo
- Split context if values update at different rates
- Don't overuse context for prop drilling of 2-3 levels
- Consider state management libraries for complex state"

---

## Senior Level Questions

### Q11: Design a custom hook for data fetching with caching, deduplication, and background updates

✅ **Answer**:
"I'll design a comprehensive data fetching hook with advanced features:

```typescript
interface UseFetchOptions {
  immediate?: boolean;
  revalidateOnFocus?: boolean;
  revalidateOnReconnect?: boolean;
  dedupingInterval?: number;
  refreshInterval?: number;
  onError?: (error: Error) => void;
  onSuccess?: (data: any) => void;
}

interface FetchState<T> {
  data: T | null;
  error: Error | null;
  loading: boolean;
  isValidating: boolean;
  mutate: (data?: T | Promise<T>) => Promise<void>;
  revalidate: () => Promise<void>;
}

// Global cache and deduplication
const cache = new Map<string, { data: any; timestamp: number; error?: Error }>();
const pendingRequests = new Map<string, Promise<any>>();

function useFetch<T>(
  key: string,
  fetcher: () => Promise<T>,
  options: UseFetchOptions = {}
): FetchState<T> {
  const {
    immediate = true,
    revalidateOnFocus = true,
    revalidateOnReconnect = true,
    dedupingInterval = 2000,
    refreshInterval = 0,
    onError,
    onSuccess
  } = options;

  const [state, setState] = useState<FetchState<T>>({
    data: null,
    error: null,
    loading: immediate,
    isValidating: false
  });

  const mountedRef = useRef(true);
  const timeoutRef = useRef<NodeJS.Timeout>();

  // Fetch data with deduplication
  const fetchData = useCallback(async (force = false) => {
    // Check cache
    const cached = cache.get(key);
    const now = Date.now();
    
    if (!force && cached && (now - cached.timestamp < dedupingInterval)) {
      if (mountedRef.current) {
        setState(prev => ({
          ...prev,
          data: cached.data,
          error: cached.error || null,
          loading: false,
          isValidating: false
        }));
      }
      return cached.data;
    }

    // Check if request is already pending
    if (!force && pendingRequests.has(key)) {
      try {
        const data = await pendingRequests.get(key);
        return data;
      } catch (error) {
        // Request failed, continue with new request
      }
    }

    // Create request
    const request = fetcher();
    pendingRequests.set(key, request);

    if (mountedRef.current) {
      setState(prev => ({
        ...prev,
        loading: !cached?.data,
        isValidating: true
      }));
    }

    try {
      const data = await request;
      
      // Update cache
      cache.set(key, { data, timestamp: now });
      
      if (mountedRef.current) {
        setState({
          data,
          error: null,
          loading: false,
          isValidating: false
        });
        onSuccess?.(data);
      }
      
      return data;
    } catch (error) {
      const err = error as Error;
      
      // Update cache with error
      cache.set(key, { data: null, timestamp: now, error: err });
      
      if (mountedRef.current) {
        setState(prev => ({
          ...prev,
          error: err,
          loading: false,
          isValidating: false
        }));
        onError?.(err);
      }
      
      throw err;
    } finally {
      pendingRequests.delete(key);
    }
  }, [key, fetcher, dedupingInterval, onError, onSuccess]);

  // Revalidate function
  const revalidate = useCallback(() => {
    return fetchData(true);
  }, [fetchData]);

  // Mutate function
  const mutate = useCallback(async (newData?: T | Promise<T>) => {
    let data: T;
    
    if (newData instanceof Promise) {
      data = await newData;
    } else if (newData !== undefined) {
      data = newData;
    } else {
      // Revalidate on mutate without data
      return revalidate();
    }
    
    // Update cache and state immediately
    cache.set(key, { data, timestamp: Date.now() });
    
    if (mountedRef.current) {
      setState(prev => ({
        ...prev,
        data,
        error: null
      }));
    }
    
    // Revalidate in background
    revalidate();
  }, [key, revalidate]);

  // Initial fetch
  useEffect(() => {
    if (immediate) {
      fetchData();
    }
  }, [immediate, fetchData]);

  // Refresh interval
  useEffect(() => {
    if (refreshInterval > 0) {
      const interval = setInterval(revalidate, refreshInterval);
      return () => clearInterval(interval);
    }
  }, [refreshInterval, revalidate]);

  // Revalidate on focus
  useEffect(() => {
    if (!revalidateOnFocus) return;
    
    const handleFocus = () => revalidate();
    window.addEventListener('focus', handleFocus);
    return () => window.removeEventListener('focus', handleFocus);
  }, [revalidateOnFocus, revalidate]);

  // Revalidate on reconnect
  useEffect(() => {
    if (!revalidateOnReconnect) return;
    
    const handleOnline = () => revalidate();
    window.addEventListener('online', handleOnline);
    return () => window.removeEventListener('online', handleOnline);
  }, [revalidateOnReconnect, revalidate]);

  // Cleanup
  useEffect(() => {
    return () => {
      mountedRef.current = false;
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  return {
    ...state,
    mutate,
    revalidate
  };
}

// Usage examples
function UserProfile({ userId }: { userId: string }) {
  const { data: user, error, loading, mutate } = useFetch(
    `user-${userId}`,
    () => fetch(`/api/users/${userId}`).then(r => r.json()),
    {
      refreshInterval: 30000, // Refresh every 30 seconds
      revalidateOnFocus: true,
      onError: (error) => toast.error(`Failed to load user: ${error.message}`)
    }
  );

  const handleUpdate = async (updates: Partial<User>) => {
    await mutate(
      fetch(`/api/users/${userId}`, {
        method: 'PATCH',
        body: JSON.stringify(updates)
      }).then(r => r.json())
    );
  };

  if (loading) return <div>Loading...</div>;
  if (error) return <div>Error: {error.message}</div>;
  if (!user) return <div>No user found</div>;

  return (
    <div>
      <h1>{user.name}</h1>
      <p>{user.email}</p>
      <button onClick={() => handleUpdate({ name: 'New Name' })}>
        Update Name
      </button>
    </div>
  );
}
```

**Advanced Features:**
- **Deduplication**: Prevents duplicate requests
- **Caching**: Stores responses with TTL
- **Background Updates**: Refreshes data without showing loading
- **Focus/Reconnect**: Automatically refreshes on user action
- **Optimistic Updates**: Updates UI immediately, reverts on error
- **Type Safety**: Full TypeScript support

This hook provides a robust solution for data fetching that handles edge cases and provides excellent UX."

---

### Q12: Explain React's reconciliation algorithm and how keys work

✅ **Answer**:
"React's reconciliation algorithm is the process by which React updates the DOM to match the virtual DOM tree. It's a highly optimized diffing algorithm.

**The Reconciliation Process:**

```jsx
// Initial render
const tree1 = (
  <ul>
    <li key="1">First</li>
    <li key="2">Second</li>
    <li key="3">Third</li>
  </ul>
);

// After state change
const tree2 = (
  <ul>
    <li key="1">First</li>
    <li key="3">Third</li>  // Order changed
    <li key="2">Second</li>  // Order changed
  </ul>
);

// React's diffing algorithm:
// 1. Compare root elements (both are <ul>)
// 2. Compare children with keys
// 3. Detect reordering based on keys
// 4. Apply minimal DOM mutations
```

**Key-Based Reconciliation:**

```jsx
// WITHOUT keys - inefficient
function BadList({ items }) {
  return (
    <ul>
      {items.map((item, index) => (
        <li>{item.text}</li> // No key!
      ))}
    </ul>
  );
}

// React will treat this as:
// Initial:  [<li>Item 1</li>, <li>Item 2</li>, <li>Item 3</li>]
// After prepend: [<li>Item 0</li>, <li>Item 1</li>, <li>Item 2</li>]
// Result: All <li> elements are recreated!

// WITH keys - efficient
function GoodList({ items }) {
  return (
    <ul>
      {items.map(item => (
        <li key={item.id}>{item.text}</li> // Stable key!
      ))}
    </ul>
  );
}

// React can track elements:
// Initial:  [<li key="1">Item 1</li>, <li key="2">Item 2</li>]
// After prepend: [<li key="0">Item 0</li>, <li key="1">Item 1</li>]
// Result: Only new <li> is added, others are moved
```

**Diffing Algorithm Rules:**

```jsx
// Rule 1: Different elements = replace
// Before
<div>
  <Counter />
</div>

// After
<span>
  <Counter />
</span>
// Result: <div> is replaced with <span>, Counter is destroyed and recreated

// Rule 2: Same element = update attributes
// Before
<div className="old" style={{color: 'red'}} />

// After
<div className="new" style={{color: 'blue'}} />
// Result: Same <div> element, only className and style are updated

// Rule 3: Children diffing with keys
function List({ items }) {
  return (
    <div>
      {items.map(item => (
        <Component 
          key={item.id} // Key identifies identity
          type={item.type}
          data={item.data}
        />
      ))}
    </div>
  );
}

// When items change, React:
// 1. Matches elements by key
// 2. Reuses components with same key
// 3. Updates props of reused components
// 4. Removes components whose keys are gone
// 5. Adds components for new keys
```

**Complex Reconciliation Example:**

```jsx
// Tracking component state across reorders
function TodoList() {
  const [todos, setTodos] = useState([
    { id: 1, text: 'Learn React', completed: false },
    { id: 2, text: 'Build app', completed: false },
    { id: 3, text: 'Deploy', completed: false }
  ]);
  
  const moveUp = (id) => {
    setTodos(prev => {
      const index = prev.findIndex(t => t.id === id);
      if (index === 0) return prev;
      
      const newTodos = [...prev];
      [newTodos[index - 1], newTodos[index]] = [newTodos[index], newTodos[index - 1]];
      return newTodos;
    });
  };
  
  return (
    <ul>
      {todos.map(todo => (
        <TodoItem 
          key={todo.id} // Key preserves component identity
          todo={todo}
          onMoveUp={() => moveUp(todo.id)}
        />
      ))}
    </ul>
  );
}

function TodoItem({ todo, onMoveUp }) {
  const [editing, setEditing] = useState(false);
  
  // This state persists across reorders because of stable key!
  return (
    <li>
      {editing ? (
        <input defaultValue={todo.text} />
      ) : (
        <span>{todo.text}</span>
      )}
      <button onClick={() => setEditing(!editing)}>
        {editing ? 'Save' : 'Edit'}
      </button>
      <button onClick={onMoveUp}>↑</button>
    </li>
  );
}
```

**Key Best Practices:**

```jsx
// ✅ Good: Stable, unique keys
users.map(user => <div key={user.id}>{user.name}</div>);

// ✅ Good: Composite key for uniqueness
items.map(item => <div key={`${item.type}-${item.id}`}>{item.name}</div>);

// ❌ Bad: Index as key (issues with reordering)
items.map((item, index) => <div key={index}>{item.name}</div>);

// ❌ Bad: Random key (recreates on every render)
items.map(item => <div key={Math.random()}>{item.name}</div>);

// ❌ Bad: Non-unique keys
items.map(item => <div key="fixed">{item.name}</div>);

// Special case: When list is static and never reorders
// Using index is acceptable
staticList.map((item, index) => <div key={index}>{item}</div>);
```

**Performance Implications:**

```jsx
// Without proper keys - O(n²) complexity
function InefficientList({ items }) {
  return (
    <div>
      {items.map((item, i) => (
        <ExpensiveComponent key={i} data={item} />
      ))}
    </div>
  );
}

// With proper keys - O(n) complexity
function EfficientList({ items }) {
  return (
    <div>
      {items.map(item => (
        <ExpensiveComponent key={item.id} data={item} />
      ))}
    </div>
  );
}

// Performance test:
// 1000 items, prepend new item
// Without keys: ~1000ms (all components recreate)
// With keys: ~1ms (only new component created)
```

**Key Takeaways:**
1. Keys help React identify which items changed
2. Stable keys preserve component state and DOM
3. Use unique, stable identifiers as keys
4. Avoid using array indices unless list is static
5. Keys should be unique among siblings"

---

### Q13: Design a state management solution for a large-scale application

✅ **Answer**:
"I'll design a comprehensive state management architecture using multiple patterns:

```typescript
// 1. Global State with Zustand (Redux alternative)
import { create } from 'zustand';
import { subscribeWithSelector } from 'zustand/middleware';

// Typed store definition
interface AppState {
  // User state
  user: {
    profile: User | null;
    preferences: UserPreferences;
    permissions: string[];
  };
  
  // UI state
  ui: {
    theme: 'light' | 'dark';
    sidebarOpen: boolean;
    notifications: Notification[];
  };
  
  // Data state
  data: {
    users: Record<string, User>;
    posts: Record<string, Post>;
    loading: Record<string, boolean>;
    errors: Record<string, Error | null>;
  };
  
  // Actions
  actions: {
    // User actions
    setUser: (user: User | null) => void;
    updatePreferences: (prefs: Partial<UserPreferences>) => void;
    
    // UI actions
    toggleSidebar: () => void;
    setTheme: (theme: 'light' | 'dark') => void;
    addNotification: (notification: Notification) => void;
    
    // Data actions
    fetchUsers: () => Promise<void>;
    fetchPosts: () => Promise<void>;
    updateUser: (id: string, updates: Partial<User>) => Promise<void>;
  };
}

// Create store with middleware
const useAppStore = create<AppState>()(
  subscribeWithSelector((set, get) => ({
    // Initial state
    user: {
      profile: null,
      preferences: {
        language: 'en',
        timezone: 'UTC',
        emailNotifications: true
      },
      permissions: []
    },
    
    ui: {
      theme: 'light',
      sidebarOpen: true,
      notifications: []
    },
    
    data: {
      users: {},
      posts: {},
      loading: {},
      errors: {}
    },
    
    // Actions
    actions: {
      setUser: (user) => set((state) => ({
        user: { ...state.user, profile: user }
      })),
      
      updatePreferences: (prefs) => set((state) => ({
        user: {
          ...state.user,
          preferences: { ...state.user.preferences, ...prefs }
        }
      })),
      
      toggleSidebar: () => set((state) => ({
        ui: { ...state.ui, sidebarOpen: !state.ui.sidebarOpen }
      })),
      
      setTheme: (theme) => set((state) => ({
        ui: { ...state.ui, theme }
      })),
      
      addNotification: (notification) => set((state) => ({
        ui: {
          ...state.ui,
          notifications: [...state.ui.notifications, notification]
        }
      })),
      
      fetchUsers: async () => {
        const { data } = get();
        
        // Set loading state
        set((state) => ({
          data: {
            ...state.data,
            loading: { ...state.data.loading, users: true },
            errors: { ...state.data.errors, users: null }
          }
        }));
        
        try {
          const users = await api.fetchUsers();
          
          // Normalize data
          const normalizedUsers = users.reduce((acc, user) => {
            acc[user.id] = user;
            return acc;
          }, {} as Record<string, User>);
          
          set((state) => ({
            data: {
              ...state.data,
              users: { ...state.data.users, ...normalizedUsers },
              loading: { ...state.data.loading, users: false }
            }
          }));
        } catch (error) {
          set((state) => ({
            data: {
              ...state.data,
              loading: { ...state.data.loading, users: false },
              errors: { ...state.data.errors, users: error as Error }
            }
          }));
        }
      },
      
      updateUser: async (id, updates) => {
        const { data } = get();
        const originalUser = data.users[id];
        
        // Optimistic update
        set((state) => ({
          data: {
            ...state.data,
            users: {
              ...state.data.users,
              [id]: { ...state.data.users[id], ...updates }
            }
          }
        }));
        
        try {
          const updatedUser = await api.updateUser(id, updates);
          
          set((state) => ({
            data: {
              ...state.data,
              users: {
                ...state.data.users,
                [id]: updatedUser
              }
            }
          }));
        } catch (error) {
          // Rollback on error
          set((state) => ({
            data: {
              ...state.data,
              users: {
                ...state.data.users,
                [id]: originalUser
              },
              errors: { ...state.data.errors, [id]: error as Error }
            }
          }));
        }
      }
    }
  }))
);

// 2. Selectors for derived state
const selectors = {
  // User selectors
  currentUser: (state: AppState) => state.user.profile,
  userPermissions: (state: AppState) => state.user.permissions,
  canAccess: (permission: string) => (state: AppState) => 
    state.user.permissions.includes(permission),
  
  // Data selectors
  getUserById: (id: string) => (state: AppState) => state.data.users[id],
  getUsersArray: (state: AppState) => Object.values(state.data.users),
  getPostsByUser: (userId: string) => (state: AppState) =>
    Object.values(state.data.posts).filter(post => post.authorId === userId),
  
  // UI selectors
  unreadNotifications: (state: AppState) =>
    state.ui.notifications.filter(n => !n.read)
};

// 3. Hooks for components
export const useUser = () => {
  const store = useAppStore();
  return {
    user: selectors.currentUser(store),
    preferences: store.user.preferences,
    permissions: selectors.userPermissions(store),
    setUser: store.actions.setUser,
    updatePreferences: store.actions.updatePreferences
  };
};

export const useUsers = () => {
  const store = useAppStore();
  
  return {
    users: selectors.getUsersArray(store),
    loading: store.data.loading.users,
    error: store.data.errors.users,
    fetchUsers: store.actions.fetchUsers,
    updateUser: store.actions.updateUser
  };
};

export const useUser = (id: string) => {
  const store = useAppStore();
  
  return {
    user: selectors.getUserById(id)(store),
    loading: store.data.loading[`user-${id}`],
    error: store.data.errors[`user-${id}`],
    update: (updates: Partial<User>) => store.actions.updateUser(id, updates)
  };
};

// 4. Persistence middleware
const persistMiddleware = (config: AppState) => (set: any, get: any) => {
  // Load persisted state
  const persistedState = localStorage.getItem('app-state');
  if (persistedState) {
    try {
      const parsed = JSON.parse(persistedState);
      set(parsed);
    } catch (error) {
      console.error('Failed to load persisted state:', error);
    }
  }
  
  // Subscribe to changes
  subscribeWithSelector(config)(
    (state) => ({
      user: state.user,
      ui: state.ui
    }),
    (state) => {
      localStorage.setItem('app-state', JSON.stringify(state));
    }
  );
  
  return config(set, get);
};

// 5. DevTools integration
if (process.env.NODE_ENV === 'development') {
  useAppStore.subscribe(
    (state) => state,
    (state) => {
      console.log('State updated:', state);
    }
  );
}

// 6. Context provider for SSR/initial state
export const StateProvider: React.FC<{ children: React.ReactNode; initialState?: Partial<AppState> }> = ({
  children,
  initialState
}) => {
  // Initialize store with server state
  const store = useAppStore(initialState);
  
  return (
    <StoreContext.Provider value={store}>
      {children}
    </StoreContext.Provider>
  );
};

// Usage in components
function UserProfile({ userId }: { userId: string }) {
  const { user, loading, update } = useUser(userId);
  const { canAccess } = usePermissions();
  
  if (loading) return <div>Loading...</div>;
  if (!user) return <div>User not found</div>;
  
  return (
    <div>
      <h1>{user.name}</h1>
      {canAccess('edit-users') && (
        <button onClick={() => update({ name: 'New Name' })}>
          Edit
        </button>
      )}
    </div>
  );
}
```

**Key Features:**
1. **Normalized State**: Efficient updates and lookups
2. **Optimistic Updates**: Better UX with instant feedback
3. **Selective Subscriptions**: Components only re-render when needed
4. **Persistence**: Automatic state saving
5. **Type Safety**: Full TypeScript support
6. **DevTools**: Easy debugging
7. **SSR Support**: Works with server-side rendering

This architecture scales well for large applications with complex state requirements."

---

### Q14: How would you implement a performant infinite scroll with React?

✅ **Answer**:
"I'll implement a highly optimized infinite scroll with multiple performance considerations:

```typescript
// 1. Core infinite scroll hook
interface InfiniteScrollOptions<T> {
  fetchFn: (page: number) => Promise<T[]>;
  threshold?: number;
  rootMargin?: string;
  initialPage?: number;
  pageSize?: number;
  enabled?: boolean;
}

interface InfiniteScrollReturn<T> {
  data: T[];
  loading: boolean;
  error: Error | null;
  hasMore: boolean;
  loadMore: () => void;
  reset: () => void;
}

function useInfiniteScroll<T>({
  fetchFn,
  threshold = 100,
  rootMargin = '100px',
  initialPage = 1,
  pageSize = 20,
  enabled = true
}: InfiniteScrollOptions<T>): InfiniteScrollReturn<T> {
  const [data, setData] = useState<T[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [hasMore, setHasMore] = useState(true);
  const [page, setPage] = useState(initialPage);
  
  // Use Intersection Observer for detection
  const loadMoreRef = useRef<HTMLDivElement>(null);
  const observerRef = useRef<IntersectionObserver>();
  
  // Fetch data function
  const loadMore = useCallback(async () => {
    if (loading || !hasMore || !enabled) return;
    
    setLoading(true);
    setError(null);
    
    try {
      const newData = await fetchFn(page);
      
      if (newData.length < pageSize) {
        setHasMore(false);
      }
      
      setData(prev => [...prev, ...newData]);
      setPage(prev => prev + 1);
    } catch (err) {
      setError(err as Error);
    } finally {
      setLoading(false);
    }
  }, [fetchFn, page, loading, hasMore, enabled, pageSize]);
  
  // Set up Intersection Observer
  useEffect(() => {
    if (!enabled) return;
    
    observerRef.current = new IntersectionObserver(
      (entries) => {
        const [entry] = entries;
        if (entry.isIntersecting) {
          loadMore();
        }
      },
      {
        threshold,
        rootMargin
      }
    );
    
    const element = loadMoreRef.current;
    if (element) {
      observerRef.current.observe(element);
    }
    
    return () => {
      if (element) {
        observerRef.current?.unobserve(element);
      }
      observerRef.current?.disconnect();
    };
  }, [loadMore, threshold, rootMargin, enabled]);
  
  // Reset function
  const reset = useCallback(() => {
    setData([]);
    setPage(initialPage);
    setHasMore(true);
    setError(null);
    setLoading(false);
  }, [initialPage]);
  
  return {
    data,
    loading,
    error,
    hasMore,
    loadMore,
    reset
  };
}

// 2. Virtual scrolling for performance
interface VirtualScrollProps<T> {
  items: T[];
  itemHeight: number;
  containerHeight: number;
  renderItem: (item: T, index: number) => React.ReactNode;
  overscan?: number;
  loading?: boolean;
  loadingComponent?: React.ReactNode;
}

function VirtualScroll<T>({
  items,
  itemHeight,
  containerHeight,
  renderItem,
  overscan = 5,
  loading,
  loadingComponent = <div>Loading...</div>
}: VirtualScrollProps<T>) {
  const [scrollTop, setScrollTop] = useState(0);
  const scrollElementRef = useRef<HTMLDivElement>(null);
  
  // Calculate visible range
  const visibleStart = Math.floor(scrollTop / itemHeight);
  const visibleEnd = Math.min(
    visibleStart + Math.ceil(containerHeight / itemHeight),
    items.length - 1
  );
  
  // Add overscan for smooth scrolling
  const startIndex = Math.max(0, visibleStart - overscan);
  const endIndex = Math.min(items.length - 1, visibleEnd + overscan);
  
  // Get visible items
  const visibleItems = items.slice(startIndex, endIndex + 1);
  
  // Handle scroll
  const handleScroll = useCallback((e: React.UIEvent<HTMLDivElement>) => {
    setScrollTop(e.currentTarget.scrollTop);
  }, []);
  
  // Total height for scrollbar
  const totalHeight = items.length * itemHeight;
  
  // Offset for visible items
  const offsetY = startIndex * itemHeight;
  
  return (
    <div
      ref={scrollElementRef}
      style={{
        height: containerHeight,
        overflow: 'auto'
      }}
      onScroll={handleScroll}
    >
      <div style={{ height: totalHeight, position: 'relative' }}>
        <div
          style={{
            transform: `translateY(${offsetY}px)`,
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0
          }}
        >
          {visibleItems.map((item, index) => (
            <div
              key={startIndex + index}
              style={{ height: itemHeight }}
            >
              {renderItem(item, startIndex + index)}
            </div>
          ))}
        </div>
        
        {loading && (
          <div
            style={{
              position: 'absolute',
              bottom: 0,
              left: 0,
              right: 0,
              height: itemHeight
            }}
          >
            {loadingComponent}
          </div>
        )}
      </div>
    </div>
  );
}

// 3. Combined infinite scroll with virtualization
function InfiniteVirtualList<T>({
  fetchFn,
  renderItem,
  itemHeight,
  containerHeight,
  ...options
}: {
  fetchFn: (page: number) => Promise<T[]>;
  renderItem: (item: T, index: number) => React.ReactNode;
  itemHeight: number;
  containerHeight: number;
} & Partial<InfiniteScrollOptions<T>>) {
  const { data, loading, hasMore, loadMore, reset } = useInfiniteScroll({
    fetchFn,
    ...options
  });
  
  return (
    <div>
      <VirtualScroll
        items={data}
        itemHeight={itemHeight}
        containerHeight={containerHeight}
        renderItem={renderItem}
        loading={loading}
      />
      
      {/* Fallback trigger for browsers without IntersectionObserver */}
      <div ref={loadMoreRef} style={{ height: 1 }} />
      
      {!hasMore && data.length > 0 && (
        <div style={{ textAlign: 'center', padding: '20px' }}>
          End of list
        </div>
      )}
    </div>
  );
}

// 4. Advanced implementation with caching and deduplication
class InfiniteScrollCache {
  private cache = new Map<string, { data: any[]; timestamp: number }>();
  private pending = new Map<string, Promise<any[]>>();
  
  async get(key: string, fetchFn: () => Promise<any[]>, ttl = 300000) {
    // Check cache
    const cached = this.cache.get(key);
    if (cached && Date.now() - cached.timestamp < ttl) {
      return cached.data;
    }
    
    // Check pending
    if (this.pending.has(key)) {
      return this.pending.get(key);
    }
    
    // Fetch
    const promise = fetchFn();
    this.pending.set(key, promise);
    
    try {
      const data = await promise;
      this.cache.set(key, { data, timestamp: Date.now() });
      return data;
    } finally {
      this.pending.delete(key);
    }
  }
  
  invalidate(key?: string) {
    if (key) {
      this.cache.delete(key);
    } else {
      this.cache.clear();
    }
  }
}

// 5. Usage example
function PostList() {
  const cache = useMemo(() => new InfiniteScrollCache(), []);
  
  return (
    <InfiniteVirtualList
      fetchFn={async (page) => {
        return cache.get(`posts-page-${page}`, () =>
          fetch(`/api/posts?page=${page}&limit=20`).then(r => r.json())
        );
      }}
      renderItem={(post, index) => (
        <PostItem key={post.id} post={post} index={index} />
      )}
      itemHeight={120}
      containerHeight={600}
      threshold={200}
    />
  );
}

// 6. Optimized PostItem component
const PostItem = React.memo(({ post, index }: { post: Post; index: number }) => {
  const [expanded, setExpanded] = useState(false);
  
  // Use index for stable key if post.id might change
  const handleClick = useCallback(() => {
    setExpanded(prev => !prev);
  }, []);
  
  return (
    <div
      style={{
        height: 120,
        padding: '10px',
        borderBottom: '1px solid #eee',
        display: 'flex',
        alignItems: 'center'
      }}
      onClick={handleClick}
    >
      <div style={{ flex: 1 }}>
        <h3>{post.title}</h3>
        <p>{post.author}</p>
        {expanded && <p>{post.content}</p>}
      </div>
      <div>#{index}</div>
    </div>
  );
});

// 7. Performance monitoring
function usePerformanceMonitor() {
  const renderCount = useRef(0);
  
  useEffect(() => {
    renderCount.current++;
    
    if (renderCount.current % 100 === 0) {
      console.log(`Render count: ${renderCount.current}`);
    }
  });
  
  return renderCount.current;
}
```

**Performance Optimizations:**
1. **Virtual Scrolling**: Only renders visible items
2. **Intersection Observer**: Efficient scroll detection
3. **Memoization**: Prevents unnecessary re-renders
4. **Caching**: Avoids duplicate requests
5. **Overscan**: Smooth scrolling experience
6. **Debouncing**: Prevents excessive API calls

**Additional Features:**
- Error handling and retry logic
- Pull-to-refresh support
- Scroll position restoration
- Dynamic item heights
- Bi-directional scrolling

This implementation can handle millions of items efficiently while maintaining smooth performance."

---

### Q15: Explain React Server Components and their benefits

✅ **Answer**:
"React Server Components (RSC) are a new paradigm that allows components to run exclusively on the server, enabling zero-client-size components and direct data access.

**Key Concepts:**

```jsx
// Server Component - runs only on server
// File: UserPage.server.jsx
import db from './database';
import ClientCart from './ClientCart.client';

async function UserPage({ userId }) {
  // Direct database access - no API needed
  const user = await db.user.findUnique({ where: { id: userId } });
  const posts = await db.post.findMany({ 
    where: { authorId: userId },
    include: { comments: true }
  });
  
  return (
    <div>
      <h1>{user.name}'s Profile</h1>
      
      {/* Server component - no JavaScript sent to client */}
      <UserInfo user={user} />
      
      {/* Server component with nested client component */}
      <PostList posts={posts}>
        {/* This part runs on client */}
        <ClientCart />
      </PostList>
    </div>
  );
}

// Client Component - runs on client
// File: ClientCart.client.jsx
'use client';

import { useState } from 'react';

export default function ClientCart() {
  const [items, setItems] = useState([]);
  
  return (
    <div>
      <h2>Shopping Cart</h2>
      {/* Interactive elements */}
      <button onClick={() => setItems([...items, 'New item'])}>
        Add Item
      </button>
    </div>
  );
}
```

**Architecture Patterns:**

```jsx
// 1. Hybrid Server/Client Components
function ProductPage({ productId }) {
  // Server part - runs on server
  const product = await fetchProduct(productId);
  const related = await fetchRelatedProducts(productId);
  
  return (
    <div>
      {/* Server component - static content */}
      <ProductDetails product={product} />
      
      {/* Client boundary */}
      <ClientInteractions productId={productId} />
      
      {/* Server component with client children */}
      <ProductGallery images={product.images}>
        <ImageZoom client:only />
      </ProductGallery>
    </div>
  );
}

// 2. Streaming with Suspense
function App() {
  return (
    <Suspense fallback={<LoadingSkeleton />}>
      <UserPage userId="123" />
    </Suspense>
  );
}

// Server component can stream content as it loads
async function SlowComponent() {
  // This will stream as data becomes available
  const data = await slowApiCall();
  return <div>{data}</div>;
}

// 3. Data fetching patterns
// Traditional approach
function BlogPostTraditional({ id }) {
  const [post, setPost] = useState(null);
  const [loading, setLoading] = useState(true);
  
  useEffect(() => {
    fetch(`/api/posts/${id}`)
      .then(r => r.json())
      .then(setPost)
      .finally(() => setLoading(false));
  }, [id]);
  
  if (loading) return <div>Loading...</div>;
  return <div>{post.content}</div>;
}

// Server Component approach
async function BlogPostServer({ id }) {
  // Direct data access, no loading state needed
  const post = await db.post.findUnique({ where: { id } });
  
  return (
    <article>
      <h1>{post.title}</h1>
      <div>{post.content}</div>
    </article>
  );
}
```

**Advanced Features:**

```jsx
// 1. Server Components with dynamic imports
async function AdminDashboard() {
  const session = await getServerSession();
  
  if (!session?.user.isAdmin) {
    return <AccessDenied />;
  }
  
  // Code splitting - only load admin components when needed
  const AdminPanel = (await import('./AdminPanel.server')).default;
  const AnalyticsChart = (await import('./AnalyticsChart.client')).default;
  
  return (
    <div>
      <AdminPanel data={await getAdminData()} />
      <AnalyticsChart />
    </div>
  );
}

// 2. Server Actions (Next.js 14+)
// Define server actions that can be called from client
async function updatePost(id: string, content: string) {
  'use server';
  
  const post = await db.post.update({
    where: { id },
    data: { content }
  });
  
  revalidatePath(`/posts/${id}`);
  return post;
}

// Client component using server action
function PostEditor({ post }) {
  return (
    <form action={updatePost}>
      <input type="hidden" name="id" value={post.id} />
      <textarea name="content" defaultValue={post.content} />
      <button type="submit">Update</button>
    </form>
  );
}

// 3. Context and state management
// Server components can't use React context, but can pass initial data
function ThemeProvider({ children, theme }) {
  // This is a client component
  return (
    <ClientThemeProvider initialTheme={theme}>
      {children}
    </ClientThemeProvider>
  );
}

// Server component provides initial data
function ThemedPage() {
  const userPreferences = await getUserPreferences();
  
  return (
    <ThemeProvider theme={userPreferences.theme}>
      <PageContent />
    </ThemeProvider>
  );
}
```

**Performance Benefits:**

```jsx
// Bundle size comparison

// Traditional SPA
// Bundle: 500KB (includes all components)
// Initial JS: 500KB
// Data fetching: Client-side API calls

// Server Components
// Bundle: 100KB (only client components)
// Initial JS: 100KB
// Data fetching: Server-side, no client JS needed

// Example of zero client-size component
function StaticContent() {
  // This component becomes HTML, no JavaScript
  return (
    <div>
      <h1>Welcome to our site</h1>
      <p>This content is static and needs no JavaScript</p>
    </div>
  );
}

// Generated HTML (sent to client):
// <div>
//   <h1>Welcome to our site</h1>
//   <p>This content is static and needs no JavaScript</p>
// </div>
```

**Migration Strategy:**

```jsx
// Step 1: Identify server-only components
// Good candidates:
// - Data fetching components
// - Static content
// - SEO-critical pages
// - Admin dashboards

// Step 2: Add .server or .client extensions
// UserProfile.server.jsx - Server component
// InteractiveButton.client.jsx - Client component

// Step 3: Move data fetching to server
// Before:
function UserList() {
  const [users, setUsers] = useState([]);
  
  useEffect(() => {
    fetchUsers().then(setUsers);
  }, []);
  
  return users.map(user => <UserCard key={user.id} user={user} />);
}

// After:
async function UserList() {
  const users = await fetchUsers();
  
  return users.map(user => <UserCard key={user.id} user={user} />);
}

// Step 4: Create client boundaries
function UserPage() {
  return (
    <div>
      {/* Server component */}
      <UserList />
      
      {/* Client boundary */}
      <UserFilters />
    </div>
  );
}
```

**Key Benefits:**
1. **Zero Bundle Size**: Server components add no JavaScript to client
2. **Direct Data Access**: No need for API layers
3. **Better SEO**: Content rendered on server
4. **Faster Initial Load**: Less JavaScript to parse
5. **Automatic Code Splitting**: Clear client/server boundaries
6. **Improved Security**: Sensitive data stays on server

**Use Cases:**
- Content-heavy pages (blogs, documentation)
- Admin dashboards
- E-commerce product pages
- Data visualization with server data
- Forms with validation

Server Components represent a fundamental shift in React development, blending the best of server-side rendering with component-based architecture."

---

## Lead/Architect Level Questions

### Q16: Design a micro-frontend architecture using React and Module Federation

✅ **Answer**:
"I'll design a comprehensive micro-frontend architecture with Module Federation:

```typescript
// 1. Shell Application Configuration
// webpack.shell.config.js
const { ModuleFederationPlugin } = require('@module-federation/webpack');
const deps = require('./package.json').dependencies;

module.exports = {
  // ... other webpack config
  plugins: [
    new ModuleFederationPlugin({
      name: 'shell',
      filename: 'remoteEntry.js',
      remotes: {
        // Team A modules
        auth: 'auth@https://auth.microapp.com/remoteEntry.js',
        dashboard: 'dashboard@https://dashboard.microapp.com/remoteEntry.js',
        
        // Team B modules
        products: 'products@https://products.microapp.com/remoteEntry.js',
        checkout: 'checkout@https://checkout.microapp.com/remoteEntry.js',
        
        // Team C modules
        analytics: 'analytics@https://analytics.microapp.com/remoteEntry.js',
        reports: 'reports@https://reports.microapp.com/remoteEntry.js'
      },
      shared: {
        ...deps,
        react: { singleton: true, requiredVersion: deps.react },
        'react-dom': { singleton: true, requiredVersion: deps['react-dom'] },
        'react-router-dom': { singleton: true, requiredVersion: deps['react-router-dom'] },
        '@shared/ui-kit': { singleton: true },
        '@shared/utils': { singleton: true },
        '@shared/types': { singleton: true }
      }
    })
  ]
};

// 2. Dynamic Module Loader with Error Boundaries
interface ModuleConfig {
  name: string;
  url: string;
  scope: string;
  module: string;
  fallback?: React.ComponentType;
}

class MicroFrontendLoader {
  private loadedModules = new Map<string, any>();
  private loadingPromises = new Map<string, Promise<any>>();
  
  async loadModule(config: ModuleConfig): Promise<React.ComponentType> {
    // Check cache
    if (this.loadedModules.has(config.name)) {
      return this.loadedModules.get(config.name);
    }
    
    // Check if already loading
    if (this.loadingPromises.has(config.name)) {
      return this.loadingPromises.get(config.name);
    }
    
    // Load module
    const promise = this.loadModuleInternal(config);
    this.loadingPromises.set(config.name, promise);
    
    try {
      const module = await promise;
      this.loadedModules.set(config.name, module);
      return module;
    } finally {
      this.loadingPromises.delete(config.name);
    }
  }
  
  private async loadModuleInternal(config: ModuleConfig): Promise<React.ComponentType> {
    // Load remote entry
    await this.loadScript(`${config.url}/remoteEntry.js`);
    
    // Access the remote container
    const container = (window as any)[config.scope];
    if (!container) {
      throw new Error(`Remote container ${config.scope} not found`);
    }
    
    // Initialize container
    await container.init(__webpack_share_scopes__.default);
    
    // Get module factory
    const factory = await container.get(config.module);
    const Module = factory();
    
    return Module;
  }
  
  private loadScript(url: string): Promise<void> {
    return new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = url;
      script.async = true;
      
      script.onload = () => resolve();
      script.onerror = reject;
      
      document.head.appendChild(script);
    });
  }
  
  unloadModule(name: string): void {
    this.loadedModules.delete(name);
    // Note: Complete unloading is complex and may require more work
  }
}

// 3. React Component for Micro-Frontends
interface MicroFrontendProps {
  config: ModuleConfig;
  props?: Record<string, any>;
  onError?: (error: Error) => void;
  onLoading?: () => React.ReactNode;
}

const MicroFrontend: React.FC<MicroFrontendProps> = ({
  config,
  props = {},
  onError,
  onLoading
}) => {
  const [Component, setComponent] = useState<React.ComponentType | null>(null);
  const [error, setError] = useState<Error | null>(null);
  const [loading, setLoading] = useState(true);
  
  const loader = useMemo(() => new MicroFrontendLoader(), []);
  
  useEffect(() => {
    let isMounted = true;
    
    loader.loadModule(config)
      .then(module => {
        if (isMounted) {
          setComponent(() => module);
          setError(null);
          setLoading(false);
        }
      })
      .catch(err => {
        if (isMounted) {
          setError(err as Error);
          setLoading(false);
          onError?.(err as Error);
        }
      });
    
    return () => {
      isMounted = false;
    };
  }, [config, loader, onError]);
  
  if (loading) {
    return <>{onLoading?.() || <div>Loading...</div>}</>;
  }
  
  if (error) {
    return <div>Failed to load module: {error.message}</div>;
  }
  
  if (!Component) {
    return null;
  }
  
  return <Component {...props} />;
};

// 4. Routing with Micro-Frontends
const AppRouter: React.FC = () => {
  const location = useLocation();
  
  // Route configuration
  const routes = [
    {
      path: '/auth/*',
      module: {
        name: 'auth',
        url: 'https://auth.microapp.com',
        scope: 'auth',
        module: './AuthRouter'
      }
    },
    {
      path: '/dashboard/*',
      module: {
        name: 'dashboard',
        url: 'https://dashboard.microapp.com',
        scope: 'dashboard',
        module: './DashboardRouter'
      }
    },
    {
      path: '/products/*',
      module: {
        name: 'products',
        url: 'https://products.microapp.com',
        scope: 'products',
        module: './ProductRouter'
      }
    }
  ];
  
  const currentRoute = routes.find(route => 
    location.pathname.startsWith(route.path.replace('*', ''))
  );
  
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      
      {currentRoute && (
        <Route 
          path={currentRoute.path} 
          element={
            <ErrorBoundary>
              <Suspense fallback={<PageLoader />}>
                <MicroFrontend config={currentRoute.module} />
              </Suspense>
            </ErrorBoundary>
          } 
        />
      )}
      
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
};

// 5. Shared State Management
// Shared store using Context API
interface SharedState {
  user: User | null;
  theme: 'light' | 'dark';
  notifications: Notification[];
}

const SharedStateContext = createContext<{
  state: SharedState;
  dispatch: React.Dispatch<SharedAction>;
} | null>(null);

export const SharedStateProvider: React.FC<{ children: React.ReactNode }> = ({
  children
}) => {
  const [state, dispatch] = useReducer(sharedReducer, initialState);
  
  return (
    <SharedStateContext.Provider value={{ state, dispatch }}>
      {children}
    </SharedStateContext.Provider>
  );
};

// Hook for micro-frontends to access shared state
export const useSharedState = () => {
  const context = useContext(SharedStateContext);
  if (!context) {
    throw new Error('useSharedState must be used within SharedStateProvider');
  }
  return context;
};

// 6. Event Bus for Cross-Module Communication
class EventBus {
  private events = new Map<string, Function[]>();
  
  on(event: string, listener: Function): void {
    if (!this.events.has(event)) {
      this.events.set(event, []);
    }
    this.events.get(event)!.push(listener);
  }
  
  off(event: string, listener: Function): void {
    const listeners = this.events.get(event);
    if (listeners) {
      const index = listeners.indexOf(listener);
      if (index > -1) {
        listeners.splice(index, 1);
      }
    }
  }
  
  emit(event: string, ...args: any[]): void {
    const listeners = this.events.get(event);
    if (listeners) {
      listeners.forEach(listener => listener(...args));
    }
  }
}

export const eventBus = new EventBus();

// Usage in micro-frontend
const AuthModule = () => {
  const { dispatch } = useSharedState();
  
  const handleLogin = (user: User) => {
    dispatch({ type: 'SET_USER', payload: user });
    eventBus.emit('user:login', user);
  };
  
  return <LoginForm onLogin={handleLogin} />;
};

// 7. Performance Optimization
// Lazy loading with prefetching
const PrefetchingMicroFrontend: React.FC<MicroFrontendProps> = (props) => {
  const [shouldLoad, setShouldLoad] = useState(false);
  const observerRef = useRef<IntersectionObserver>();
  const elementRef = useRef<HTMLDivElement>(null);
  
  useEffect(() => {
    observerRef.current = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          setShouldLoad(true);
          observerRef.current?.disconnect();
        }
      },
      { threshold: 0.1 }
    );
    
    if (elementRef.current) {
      observerRef.current.observe(elementRef.current);
    }
    
    return () => {
      observerRef.current?.disconnect();
    };
  }, []);
  
  return (
    <div ref={elementRef}>
      {shouldLoad ? (
        <MicroFrontend {...props} />
      ) : (
        <div style={{ height: '400px' }}>Placeholder</div>
      )}
    </div>
  );
};

// 8. Development Tools
// Module Federation DevTools
const ModuleFederationDevTools: React.FC = () => {
  const [modules, setModules] = useState<Record<string, any>>({});
  
  useEffect(() => {
    // Expose module status for debugging
    (window as).__MF_DEVTOOLS__ = {
      getLoadedModules: () => modules,
      reloadModule: (name: string) => {
        // Force reload module
      }
    };
  }, [modules]);
  
  if (process.env.NODE_ENV !== 'development') {
    return null;
  }
  
  return (
    <div style={{
      position: 'fixed',
      bottom: 20,
      right: 20,
      background: 'white',
      border: '1px solid #ccc',
      padding: '10px',
      borderRadius: '4px'
    }}>
      <h4>Loaded Modules</h4>
      {Object.entries(modules).map(([name, status]) => (
        <div key={name}>
          {name}: {status ? '✅' : '❌'}
        </div>
      ))}
    </div>
  );
};
```

**Deployment Strategy:**

```yaml
# CI/CD for Micro-Frontends
# .github/workflows/deploy-microfrontend.yml
name: Deploy Micro-Frontend

on:
  push:
    paths:
      - 'packages/microfrontend/**'

jobs:
  detect-changes:
    runs-on: ubuntu-latest
    outputs:
      auth: ${{ steps.changes.outputs.auth }}
      dashboard: ${{ steps.changes.outputs.dashboard }}
    steps:
      - uses: actions/checkout@v3
      - uses: dorny/paths-filter@v2
        id: changes
        with:
          filters: |
            auth:
              - 'packages/auth/**'
            dashboard:
              - 'packages/dashboard/**'

  deploy-auth:
    needs: detect-changes
    if: needs.detect-changes.outputs.auth == 'true'
    runs-on: ubuntu-latest
    steps:
      - name: Deploy Auth Module
        run: |
          npm run build:auth
          npm run deploy:auth

  deploy-dashboard:
    needs: detect-changes
    if: needs.detect-changes.outputs.dashboard == 'true'
    runs-on: ubuntu-latest
    steps:
      - name: Deploy Dashboard Module
        run: |
          npm run build:dashboard
          npm run deploy:dashboard
```

**Key Benefits:**
1. **Team Autonomy**: Independent deployment cycles
2. **Technology Flexibility**: Different frameworks per module
3. **Scalability**: Teams can work independently
4. **Performance**: Lazy loading and code splitting
5. **Resilience**: One module failure doesn't break others

**Challenges & Solutions:**
- **Version Management**: Use semantic versioning
- **Shared Dependencies**: Module Federation handles this
- **Routing**: Need centralized router
- **State Management**: Event bus or shared context
- **Testing**: Integration tests across boundaries

This architecture enables large organizations to scale their development efforts while maintaining a cohesive user experience."

---

## System Design Questions

### Q17: Design a real-time collaborative editing application with React

✅ **Answer**:
"I'll design a real-time collaborative editor like Google Docs using React and WebSockets:

```typescript
// 1. Operational Transformation for Conflict Resolution
interface Operation {
  type: 'insert' | 'delete' | 'retain';
  position: number;
  content?: string;
  length?: number;
  author: string;
  timestamp: number;
  id: string;
}

class OperationalTransform {
  // Transform two concurrent operations
  static transform(op1: Operation, op2: Operation): [Operation, Operation] {
    if (op1.type === 'insert' && op2.type === 'insert') {
      if (op1.position <= op2.position) {
        return [
          op1,
          { ...op2, position: op2.position + (op1.content?.length || 0) }
        ];
      } else {
        return [
          { ...op1, position: op1.position + (op2.content?.length || 0) },
          op2
        ];
      }
    }
    
    // Handle other operation combinations
    // ... (delete/insert, delete/delete, etc.)
    
    return [op1, op2];
  }
  
  // Apply operation to text
  static apply(text: string, operation: Operation): string {
    switch (operation.type) {
      case 'insert':
        return text.slice(0, operation.position) + 
               (operation.content || '') + 
               text.slice(operation.position);
               
      case 'delete':
        return text.slice(0, operation.position) + 
               text.slice(operation.position + (operation.length || 0));
               
      default:
        return text;
    }
  }
}

// 2. WebSocket Manager for Real-time Communication
class CollaborationSocket {
  private ws: WebSocket | null = null;
  private operations: Operation[] = [];
  private callbacks: Record<string, Function[]> = {};
  
  connect(documentId: string, userId: string): Promise<void> {
    return new Promise((resolve, reject) => {
      this.ws = new WebSocket(`ws://localhost:3001/collaborate/${documentId}`);
      
      this.ws.onopen = () => {
        this.send({
          type: 'join',
          documentId,
          userId
        });
        resolve();
      };
      
      this.ws.onmessage = (event) => {
        const message = JSON.parse(event.data);
        this.handleMessage(message);
      };
      
      this.ws.onerror = reject;
    });
  }
  
  sendOperation(operation: Operation): void {
    this.send({
      type: 'operation',
      operation
    });
  }
  
  private send(message: any): void {
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(message));
    }
  }
  
  private handleMessage(message: any): void {
    const { type, data } = message;
    
    if (type === 'operation') {
      this.emit('operation', data);
    } else if (type === 'user-joined') {
      this.emit('user-joined', data);
    } else if (type === 'user-left') {
      this.emit('user-left', data);
    }
  }
  
  on(event: string, callback: Function): void {
    if (!this.callbacks[event]) {
      this.callbacks[event] = [];
    }
    this.callbacks[event].push(callback);
  }
  
  private emit(event: string, data: any): void {
    (this.callbacks[event] || []).forEach(cb => cb(data));
  }
}

// 3. React Hook for Collaborative Editing
function useCollaborativeEditor(documentId: string, userId: string) {
  const [content, setContent] = useState('');
  const [users, setUsers] = useState<User[]>([]);
  const [cursors, setCursors] = useState<Record<string, Cursor>>({});
  const socketRef = useRef<CollaborationSocket>();
  const operationQueue = useRef<Operation[]>([]);
  const applyingOperation = useRef(false);
  
  // Initialize connection
  useEffect(() => {
    const socket = new CollaborationSocket();
    socketRef.current = socket;
    
    socket.connect(documentId, userId).then(() => {
      // Load initial document
      socket.send({ type: 'load-document', documentId });
    });
    
    // Handle incoming operations
    socket.on('document-loaded', (data: { content: string }) => {
      setContent(data.content);
    });
    
    socket.on('operation', (operation: Operation) => {
      if (operation.author !== userId) {
        applyRemoteOperation(operation);
      }
    });
    
    socket.on('user-joined', (user: User) => {
      setUsers(prev => [...prev, user]);
    });
    
    socket.on('user-left', (userId: string) => {
      setUsers(prev => prev.filter(u => u.id !== userId));
      setCursors(prev => {
        const next = { ...prev };
        delete next[userId];
        return next;
      });
    });
    
    return () => {
      socket.send({ type: 'leave', userId });
      socket.ws?.close();
    };
  }, [documentId, userId]);
  
  // Apply remote operation
  const applyRemoteOperation = useCallback((operation: Operation) => {
    applyingOperation.current = true;
    
    setContent(prev => {
      // Transform queued operations
      const transformedQueue = operationQueue.current.map(op => 
        OperationalTransform.transform(op, operation)[0]
      );
      operationQueue.current = transformedQueue;
      
      // Apply operation
      return OperationalTransform.apply(prev, operation);
    });
    
    applyingOperation.current = false;
  }, []);
  
  // Send local operation
  const sendOperation = useCallback((operation: Operation) => {
    if (applyingOperation.current) return;
    
    operationQueue.current.push(operation);
    socketRef.current?.sendOperation(operation);
    
    setContent(prev => OperationalTransform.apply(prev, operation));
  }, []);
  
  // Text change handler
  const handleTextChange = useCallback((newContent: string, oldContent: string) => {
    // Generate operations from text diff
    const operations = generateOperations(oldContent, newContent, userId);
    
    operations.forEach(op => {
      sendOperation({
        ...op,
        id: generateId(),
        timestamp: Date.now()
      });
    });
  }, [userId, sendOperation]);
  
  // Cursor position update
  const updateCursor = useCallback((position: number) => {
    socketRef.current?.send({
      type: 'cursor',
      position,
      userId
    });
  }, [userId]);
  
  return {
    content,
    users,
    cursors,
    handleTextChange,
    updateCursor
  };
}

// 4. Rich Text Editor Component
const CollaborativeEditor: React.FC<{
  documentId: string;
  userId: string;
}> = ({ documentId, userId }) => {
  const { content, users, cursors, handleTextChange, updateCursor } = 
    useCollaborativeEditor(documentId, userId);
  
  const editorRef = useRef<HTMLDivElement>(null);
  const [selection, setSelection] = useState<Range | null>(null);
  
  // Handle text changes
  const handleInput = useCallback(() => {
    if (!editorRef.current) return;
    
    const newContent = editorRef.current.innerText;
    const oldContent = content;
    
    if (newContent !== oldContent) {
      handleTextChange(newContent, oldContent);
    }
  }, [content, handleTextChange]);
  
  // Handle selection changes
  const handleSelectionChange = useCallback(() => {
    const selection = window.getSelection();
    if (selection && editorRef.current) {
      const range = selection.getRangeAt(0);
      const position = getTextPosition(editorRef.current, range.startContainer, range.startOffset);
      updateCursor(position);
      setSelection(range);
    }
  }, [updateCursor]);
  
  // Render remote cursors
  const renderCursors = () => {
    return Object.entries(cursors).map(([userId, cursor]) => (
      <Cursor
        key={userId}
        position={cursor.position}
        user={users.find(u => u.id === userId)}
      />
    ));
  };
  
  return (
    <div className="collaborative-editor">
      {/* Active users */}
      <div className="active-users">
        {users.map(user => (
          <div key={user.id} className="user-avatar">
            <img src={user.avatar} alt={user.name} />
            <span>{user.name}</span>
          </div>
        ))}
      </div>
      
      {/* Editor */}
      <div
        ref={editorRef}
        className="editor-content"
        contentEditable
        suppressContentEditableWarning
        onInput={handleInput}
        onSelect={handleSelectionChange}
        style={{
          minHeight: '500px',
          padding: '20px',
          border: '1px solid #ccc',
          borderRadius: '4px',
          position: 'relative'
        }}
      >
        {content}
      </div>
      
      {/* Render cursors */}
      {renderCursors()}
    </div>
  );
};

// 5. Cursor Component
const Cursor: React.FC<{
  position: number;
  user?: User;
}> = ({ position, user }) => {
  const [style, setStyle] = useState<React.CSSProperties>({});
  
  useEffect(() => {
    // Calculate cursor position from text position
    const element = document.querySelector('.editor-content');
    if (element) {
      const range = document.createRange();
      const textNode = element.firstChild;
      
      if (textNode) {
        range.setStart(textNode, Math.min(position, textNode.length));
        range.setEnd(textNode, Math.min(position, textNode.length));
        
        const rect = range.getBoundingClientRect();
        const parentRect = element.getBoundingClientRect();
        
        setStyle({
          position: 'absolute',
          left: rect.left - parentRect.left,
          top: rect.top - parentRect.top,
          height: rect.height,
          width: '2px',
          backgroundColor: user?.color || '#000',
          pointerEvents: 'none',
          transition: 'all 0.1s ease'
        });
      }
    }
  }, [position, user]);
  
  return (
    <>
      <div style={style} />
      {user && (
        <div
          style={{
            ...style,
            width: 'auto',
            height: '20px',
            backgroundColor: user.color,
            color: 'white',
            padding: '2px 6px',
            borderRadius: '3px',
            fontSize: '12px',
            top: `calc(${style.top}px - 20px)`
          }}
        >
          {user.name}
        </div>
      )}
    </>
  );
};

// 6. Version Control and History
interface DocumentVersion {
  id: string;
  content: string;
  timestamp: number;
  author: string;
  operations: Operation[];
}

class DocumentHistory {
  private versions: DocumentVersion[] = [];
  private currentVersion: string;
  
  addVersion(version: DocumentVersion): void {
    this.versions.push(version);
    this.currentVersion = version.id;
  }
  
  getVersion(id: string): DocumentVersion | null {
    return this.versions.find(v => v.id === id) || null;
  }
  
  rollback(versionId: string): DocumentVersion | null {
    const version = this.getVersion(versionId);
    if (version) {
      this.currentVersion = versionId;
      return version;
    }
    return null;
  }
  
  getHistory(): DocumentVersion[] {
    return [...this.versions];
  }
}

// 7. Conflict Resolution UI
const ConflictResolution: React.FC<{
  conflicts: Conflict[];
  onResolve: (resolution: ConflictResolution) => void;
}> = ({ conflicts, onResolve }) => {
  return (
    <div className="conflict-resolution">
      <h3>Resolve Conflicts</h3>
      {conflicts.map(conflict => (
        <div key={conflict.id} className="conflict">
          <div className="conflict-info">
            <span>Conflict at position {conflict.position}</span>
            <span>Authors: {conflict.authors.join(', ')}</span>
          </div>
          
          <div className="conflict-options">
            <div className="option">
              <h4>Version 1</h4>
              <pre>{conflict.version1}</pre>
              <button onClick={() => onResolve({
                conflictId: conflict.id,
                chosenVersion: 'version1'
              })}>
                Accept
              </button>
            </div>
            
            <div className="option">
              <h4>Version 2</h4>
              <pre>{conflict.version2}</pre>
              <button onClick={() => onResolve({
                conflictId: conflict.id,
                chosenVersion: 'version2'
              })}>
                Accept
              </button>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};
```

**Architecture Overview:**

```
┌─────────────────┐     ┌─────────────────┐     ┌─────────────────┐
│   Client A      │     │   Client B      │     │   Client C      │
│                 │     │                 │     │                 │
│ React Editor    │     │ React Editor    │     │ React Editor    │
│ OT Engine       │     │ OT Engine       │     │ OT Engine       │
└─────────┬───────┘     └─────────┬───────┘     └─────────┬───────┘
          │                       │                       │
          └───────────────────────┼───────────────────────┘
                                  │
                    ┌─────────────┴─────────────┐
                    │  WebSocket Server         │
                    │                           │
                    │  • Operation Broadcast   │
                    │  • Conflict Detection    │
                    │  • User Presence         │
                    └─────────────┬─────────────┘
                                  │
                    ┌─────────────┴─────────────┐
                    │   Document Store          │
                    │                           │
                    │  • Version History        │
                    │  • Persistence            │
                    │  • Conflict Resolution    │
                    └───────────────────────────┘
```

**Key Features:**
1. **Real-time Sync**: Operational Transformation for conflict-free editing
2. **User Presence**: Show active users and cursors
3. **Version Control**: Track changes and enable rollbacks
4. **Conflict Resolution**: Manual resolution for complex conflicts
5. **Performance**: Efficient diffing and minimal data transfer

**Scalability Considerations:**
- Use Redis for session management
- Implement document sharding for large deployments
- Add CDN for static assets
- Consider CRDTs for better conflict resolution at scale

This architecture provides a solid foundation for building collaborative editing applications that can scale to thousands of concurrent users."

---

## Practical Coding Challenges

### Q18: Implement a debounce hook from scratch

✅ **Answer**:
```typescript
// Basic debounce hook
function useDebounce<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);
  
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);
    
    return () => {
      clearTimeout(handler);
    };
  }, [value, delay]);
  
  return debouncedValue;
}

// Advanced debounce hook with cancel and flush
interface UseDebounceReturn<T> {
  debouncedValue: T;
  isPending: boolean;
  cancel: () => void;
  flush: () => void;
}

function useAdvancedDebounce<T>(value: T, delay: number): UseDebounceReturn<T> {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);
  const [isPending, setIsPending] = useState(false);
  
  const timeoutRef = useRef<NodeJS.Timeout>();
  const latestValueRef = useRef(value);
  
  // Update latest value ref
  useEffect(() => {
    latestValueRef.current = value;
  }, [value]);
  
  useEffect(() => {
    setIsPending(true);
    
    timeoutRef.current = setTimeout(() => {
      setDebouncedValue(latestValueRef.current);
      setIsPending(false);
    }, delay);
    
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, [value, delay]);
  
  const cancel = useCallback(() => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      setIsPending(false);
    }
  }, []);
  
  const flush = useCallback(() => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      setDebouncedValue(latestValueRef.current);
      setIsPending(false);
    }
  }, []);
  
  return {
    debouncedValue,
    isPending,
    cancel,
    flush
  };
}

// Usage example
function SearchComponent() {
  const [searchTerm, setSearchTerm] = useState('');
  const debouncedSearchTerm = useDebounce(searchTerm, 300);
  const [results, setResults] = useState([]);
  
  useEffect(() => {
    if (debouncedSearchTerm) {
      fetchSearchResults(debouncedSearchTerm).then(setResults);
    }
  }, [debouncedSearchTerm]);
  
  return (
    <div>
      <input
        type="text"
        value={searchTerm}
        onChange={(e) => setSearchTerm(e.target.value)}
        placeholder="Search..."
      />
      {results.map(result => (
        <div key={result.id}>{result.title}</div>
      ))}
    </div>
  );
}
```

---

### Q19: Create a custom hook for infinite scroll with Intersection Observer

✅ **Answer**:
```typescript
function useInfiniteScroll(
  callback: () => void,
  options: {
    threshold?: number;
    root?: Element | null;
    rootMargin?: string;
    enabled?: boolean;
  } = {}
) {
  const { threshold = 1.0, root = null, rootMargin = '0px', enabled = true } = options;
  const targetRef = useRef<HTMLDivElement>(null);
  
  useEffect(() => {
    if (!enabled) return;
    
    const target = targetRef.current;
    if (!target) return;
    
    const observer = new IntersectionObserver(
      (entries) => {
        const [entry] = entries;
        if (entry.isIntersecting) {
          callback();
        }
      },
      {
        threshold,
        root,
        rootMargin
      }
    );
    
    observer.observe(target);
    
    return () => {
      observer.unobserve(target);
    };
  }, [callback, threshold, root, rootMargin, enabled]);
  
  return targetRef;
}

// Advanced version with loading state
interface UseInfiniteScrollReturn {
  targetRef: RefObject<HTMLDivElement>;
  isLoading: boolean;
  isError: boolean;
  hasMore: boolean;
}

function useInfiniteScrollWithState(
  fetchMore: () => Promise<boolean>, // Returns true if there's more data
  options: IntersectionObserverInit & { enabled?: boolean } = {}
): UseInfiniteScrollReturn {
  const [isLoading, setIsLoading] = useState(false);
  const [isError, setIsError] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const { enabled = true, ...observerOptions } = options;
  
  const targetRef = useRef<HTMLDivElement>(null);
  const fetchMoreRef = useRef(fetchMore);
  
  // Update ref when fetchMore changes
  useEffect(() => {
    fetchMoreRef.current = fetchMore;
  }, [fetchMore]);
  
  useEffect(() => {
    if (!enabled || isLoading || !hasMore) return;
    
    const target = targetRef.current;
    if (!target) return;
    
    const observer = new IntersectionObserver(
      async (entries) => {
        const [entry] = entries;
        if (entry.isIntersecting && !isLoading && hasMore) {
          setIsLoading(true);
          setIsError(false);
          
          try {
            const moreAvailable = await fetchMoreRef.current();
            setHasMore(moreAvailable);
          } catch (error) {
            setIsError(true);
          } finally {
            setIsLoading(false);
          }
        }
      },
      observerOptions
    );
    
    observer.observe(target);
    
    return () => {
      observer.unobserve(target);
    };
  }, [enabled, isLoading, hasMore, observerOptions]);
  
  return {
    targetRef,
    isLoading,
    isError,
    hasMore
  };
}

// Usage
function InfiniteList() {
  const [items, setItems] = useState([]);
  const [page, setPage] = useState(1);
  
  const { targetRef, isLoading, hasMore } = useInfiniteScrollWithState(
    async () => {
      const newItems = await fetchItems(page);
      setItems(prev => [...prev, ...newItems]);
      setPage(prev => prev + 1);
      return newItems.length > 0;
    },
    { threshold: 0.1, rootMargin: '100px' }
  );
  
  return (
    <div>
      {items.map((item, index) => (
        <div key={index}>{item}</div>
      ))}
      <div ref={targetRef}>
        {isLoading && <div>Loading more...</div>}
        {!hasMore && <div>No more items</div>}
      </div>
    </div>
  );
}
```

---

## Behavioral Questions

### Q20: Tell me about a challenging React bug you fixed

✅ **Answer**:
"I once faced a challenging memory leak in a React application with real-time data updates.

**The Problem:**
The application was a dashboard displaying live metrics updated every second via WebSocket. After about 30 minutes, the browser would become sluggish and eventually crash.

**Initial Investigation:**
1. Checked Chrome DevTools Memory tab - saw memory continuously increasing
2. Used React DevTools Profiler - identified components not unmounting properly
3. Added console logs to componentWillUnmount - some components weren't cleaning up

**Root Cause:**
```jsx
// Problematic code
const LiveChart = ({ dataStream }) => {
  const [data, setData] = useState([]);
  
  useEffect(() => {
    // This was the issue - no cleanup!
    dataStream.on('data', (newData) => {
      setData(prev => [...prev, newData]);
    });
  }, [dataStream]);
  
  return <Chart data={data} />;
};
```

The component was adding event listeners but never removing them. When the component unmounted, the listeners kept references to the component's closure, preventing garbage collection.

**Solution:**
```jsx
// Fixed code
const LiveChart = ({ dataStream }) => {
  const [data, setData] = useState([]);
  
  useEffect(() => {
    const handleData = (newData) => {
      setData(prev => [...prev.slice(-99), newData]); // Keep last 100 items
    };
    
    dataStream.on('data', handleData);
    
    // Cleanup function
    return () => {
      dataStream.off('data', handleData);
    };
  }, [dataStream]);
  
  return <Chart data={data} />;
};
```

**Additional Improvements:**
1. Implemented data size limits to prevent unbounded growth
2. Added error boundaries to catch and isolate memory issues
3. Created a custom hook for WebSocket subscriptions:

```jsx
function useWebSocketSubscription(socket, event, handler) {
  const handlerRef = useRef(handler);
  
  // Update ref when handler changes
  useEffect(() => {
    handlerRef.current = handler;
  }, [handler]);
  
  useEffect(() => {
    const wrappedHandler = (...args) => handlerRef.current(...args);
    
    socket.on(event, wrappedHandler);
    
    return () => {
      socket.off(event, wrappedHandler);
    };
  }, [socket, event]);
}
```

**Lessons Learned:**
1. Always return cleanup functions from useEffect
2. Be careful with closures in event handlers
3. Monitor memory usage in long-running applications
4. Test components mount/unmount cycles
5. Use custom hooks to encapsulate subscription logic

This experience taught me the importance of proper cleanup in React and how to systematically debug memory leaks using browser tools."

---

## Summary

✅ **Junior Level** - Basic React concepts, JSX, components, hooks  
✅ **Mid Level** - Performance optimization, state management, lifecycle  
✅ **Senior Level** - Advanced patterns, architecture, scalability  
✅ **Lead/Architect** - System design, micro-frontends, team leadership  
✅ **System Design** - Real-time applications, collaborative features  
✅ **Practical Challenges** - Custom hooks, optimization techniques  
✅ **Behavioral** - Problem-solving, debugging, communication  

---

**Appendix A Complete** ✅  
You now have a comprehensive interview questions bank for React at all levels.
