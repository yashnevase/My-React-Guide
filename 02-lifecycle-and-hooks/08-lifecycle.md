# Chapter 8: Class Component Lifecycle

> "Understanding lifecycle methods is understanding React's past. It's still relevant for legacy code and helps you understand hooks deeply."

---

## Table of Contents
- [Why Learn Lifecycle in 2024?](#why-learn-lifecycle-in-2024)
- [Lifecycle Phases](#lifecycle-phases)
- [Mounting Phase](#mounting-phase)
- [Updating Phase](#updating-phase)
- [Unmounting Phase](#unmounting-phase)
- [Error Handling](#error-handling)
- [Lifecycle to Hooks Migration](#lifecycle-to-hooks-migration)
- [Common Patterns](#common-patterns)
- [Deprecated Methods](#deprecated-methods)
- [Interview Questions](#interview-questions)

---

## Why Learn Lifecycle in 2024?

**Reality Check:**
- ✅ Legacy codebases still use class components extensively
- ✅ Job interviews still ask about lifecycle
- ✅ Understanding lifecycle helps you understand hooks
- ✅ Error boundaries still require classes (until React 19)
- ✅ Some teams haven't migrated yet

**You'll encounter class components in:**
- Brownfield projects
- Open-source libraries
- Legacy enterprise apps
- Interview code reviews

---

## Lifecycle Phases

### The Three Phases

```
┌─────────────────────────────────────────┐
│           MOUNTING PHASE                │
│  Component is being created and         │
│  inserted into DOM                      │
│                                         │
│  constructor() → render() →             │
│  componentDidMount()                    │
└─────────────────────────────────────────┘
              │
              ▼
┌─────────────────────────────────────────┐
│           UPDATING PHASE                │
│  Component is being re-rendered         │
│  (props or state changed)               │
│                                         │
│  render() → componentDidUpdate()        │
└─────────────────────────────────────────┘
              │
              ▼
┌─────────────────────────────────────────┐
│          UNMOUNTING PHASE               │
│  Component is being removed from DOM    │
│                                         │
│  componentWillUnmount()                 │
└─────────────────────────────────────────┘
```

---

## Mounting Phase

### constructor()

**Purpose**: Initialize state, bind methods

```jsx
class Counter extends React.Component {
  constructor(props) {
    super(props); // MUST call super(props) first
    
    // Initialize state
    this.state = {
      count: 0,
      name: props.initialName || 'Anonymous'
    };
    
    // Bind methods (old way)
    this.handleClick = this.handleClick.bind(this);
  }
  
  render() {
    return <div>{this.state.count}</div>;
  }
}
```

**Rules:**
- Must call `super(props)` first
- Don't call `setState()` here (use direct assignment: `this.state = {}`)
- Don't cause side effects (no API calls, subscriptions)

**Modern alternative**: Class fields
```jsx
class Counter extends React.Component {
  // No constructor needed!
  state = {
    count: 0
  };
  
  // Auto-bound with arrow function
  handleClick = () => {
    this.setState({ count: this.state.count + 1 });
  };
}
```

---

### render()

**Purpose**: Return JSX (what to display)

```jsx
class UserCard extends React.Component {
  render() {
    const { user } = this.props;
    const { expanded } = this.state;
    
    return (
      <div className="user-card">
        <h2>{user.name}</h2>
        {expanded && <p>{user.bio}</p>}
      </div>
    );
  }
}
```

**Rules:**
- Must be pure (no side effects)
- Don't modify state
- Don't interact with browser (DOM, window, etc.)
- Should return same output for same props/state

**Can return:**
- JSX elements
- Arrays
- Fragments
- Strings/numbers
- Booleans/null (renders nothing)
- Portals

---

### componentDidMount()

**Purpose**: Side effects after component is in DOM

```jsx
class DataFetcher extends React.Component {
  state = {
    data: null,
    loading: true
  };
  
  componentDidMount() {
    // ✅ API calls
    fetch('/api/data')
      .then(r => r.json())
      .then(data => this.setState({ data, loading: false }));
    
    // ✅ DOM manipulation
    this.inputRef.focus();
    
    // ✅ Subscriptions
    this.subscription = dataSource.subscribe(
      data => this.setState({ data })
    );
    
    // ✅ Timers
    this.timer = setInterval(() => {
      this.setState({ time: Date.now() });
    }, 1000);
  }
  
  componentWillUnmount() {
    // Cleanup subscriptions and timers
    this.subscription.unsubscribe();
    clearInterval(this.timer);
  }
  
  render() {
    if (this.state.loading) return <div>Loading...</div>;
    return <div>{JSON.stringify(this.state.data)}</div>;
  }
}
```

**Common uses:**
- API calls
- Setting up subscriptions
- Starting timers
- DOM measurements
- Third-party library initialization

**⚠️ Warning**: componentDidMount runs AFTER initial render. Component shows loading state first.

---

## Updating Phase

### componentDidUpdate()

**Purpose**: Side effects after component updates

```jsx
class UserProfile extends React.Component {
  componentDidUpdate(prevProps, prevState, snapshot) {
    // ⚠️ Must compare to avoid infinite loop!
    if (prevProps.userId !== this.props.userId) {
      this.fetchUserData(this.props.userId);
    }
    
    // Respond to state changes
    if (prevState.count !== this.state.count) {
      console.log('Count changed to:', this.state.count);
    }
    
    // Use snapshot from getSnapshotBeforeUpdate
    if (snapshot !== null) {
      console.log('Previous scroll position:', snapshot);
    }
  }
  
  fetchUserData(userId) {
    fetch(`/api/users/${userId}`)
      .then(r => r.json())
      .then(user => this.setState({ user }));
  }
  
  render() {
    return <div>{this.state.user?.name}</div>;
  }
}
```

**Parameters:**
- `prevProps`: Props before update
- `prevState`: State before update
- `snapshot`: Value from getSnapshotBeforeUpdate (or null)

**Common uses:**
- Fetch new data when props change
- Update DOM in response to state change
- Trigger animations
- Send analytics

**⚠️ Critical**: Always compare prev values to avoid infinite loops!

```jsx
// ❌ INFINITE LOOP
componentDidUpdate() {
  this.setState({ count: this.state.count + 1 });
  // Updates state → triggers componentDidUpdate → updates state → ...
}

// ✅ CONDITIONAL UPDATE
componentDidUpdate(prevProps) {
  if (prevProps.userId !== this.props.userId) {
    this.setState({ loading: true });
    // Only updates when userId changes
  }
}
```

---

### shouldComponentUpdate()

**Purpose**: Optimize performance by preventing unnecessary re-renders

```jsx
class ExpensiveList extends React.Component {
  shouldComponentUpdate(nextProps, nextState) {
    // Only re-render if items actually changed
    return nextProps.items !== this.props.items ||
           nextState.selected !== this.state.selected;
  }
  
  render() {
    // Expensive render logic
    return (
      <ul>
        {this.props.items.map(item => <li key={item.id}>{item.name}</li>)}
      </ul>
    );
  }
}
```

**Return value:**
- `true`: Proceed with render (default)
- `false`: Skip render

**Modern alternative**: `React.PureComponent`
```jsx
// Automatically implements shallow prop/state comparison
class ExpensiveList extends React.PureComponent {
  render() {
    return <ul>...</ul>;
  }
}
```

**Or use React.memo** for functional components:
```jsx
const ExpensiveList = React.memo(({ items }) => {
  return <ul>...</ul>;
});
```

---

### getSnapshotBeforeUpdate()

**Purpose**: Capture information before DOM is updated

```jsx
class ChatList extends React.Component {
  chatListRef = React.createRef();
  
  getSnapshotBeforeUpdate(prevProps) {
    // Capture scroll position before new messages added
    if (prevProps.messages.length < this.props.messages.length) {
      const list = this.chatListRef.current;
      return list.scrollHeight - list.scrollTop;
    }
    return null;
  }
  
  componentDidUpdate(prevProps, prevState, snapshot) {
    // Maintain scroll position after new messages added
    if (snapshot !== null) {
      const list = this.chatListRef.current;
      list.scrollTop = list.scrollHeight - snapshot;
    }
  }
  
  render() {
    return (
      <div ref={this.chatListRef} className="chat-list">
        {this.props.messages.map(msg => (
          <div key={msg.id}>{msg.text}</div>
        ))}
      </div>
    );
  }
}
```

**Rare use case**: Maintaining scroll position, reading DOM before update

---

## Unmounting Phase

### componentWillUnmount()

**Purpose**: Cleanup before component is removed

```jsx
class Timer extends React.Component {
  componentDidMount() {
    this.timer = setInterval(() => {
      this.setState({ time: Date.now() });
    }, 1000);
    
    this.subscription = dataSource.subscribe(this.handleData);
    
    document.addEventListener('keydown', this.handleKeyDown);
  }
  
  componentWillUnmount() {
    // ✅ Clear timers
    clearInterval(this.timer);
    
    // ✅ Unsubscribe
    this.subscription.unsubscribe();
    
    // ✅ Remove event listeners
    document.removeEventListener('keydown', this.handleKeyDown);
    
    // ✅ Cancel network requests
    this.abortController.abort();
  }
  
  render() {
    return <div>{this.state.time}</div>;
  }
}
```

**Common cleanup:**
- Clear timers (setTimeout, setInterval)
- Unsubscribe from data sources
- Remove event listeners
- Cancel network requests
- Clean up DOM modifications

**⚠️ Don't call setState** in componentWillUnmount - component is being destroyed!

---

## Error Handling

### componentDidCatch()

**Purpose**: Catch errors in child components

```jsx
class ErrorBoundary extends React.Component {
  state = {
    hasError: false,
    error: null,
    errorInfo: null
  };
  
  static getDerivedStateFromError(error) {
    // Update state so next render shows fallback UI
    return { hasError: true };
  }
  
  componentDidCatch(error, errorInfo) {
    // Log error to service
    console.error('Error caught by boundary:', error, errorInfo);
    logErrorToService(error, errorInfo);
    
    this.setState({
      error,
      errorInfo
    });
  }
  
  render() {
    if (this.state.hasError) {
      return (
        <div>
          <h1>Something went wrong</h1>
          <details>
            <summary>Error details</summary>
            <pre>{this.state.error?.toString()}</pre>
            <pre>{this.state.errorInfo?.componentStack}</pre>
          </details>
        </div>
      );
    }
    
    return this.props.children;
  }
}

// Usage:
<ErrorBoundary>
  <App />
</ErrorBoundary>
```

**What it catches:**
- Errors in render
- Errors in lifecycle methods
- Errors in constructors of child components

**What it doesn't catch:**
- Event handlers (use try-catch)
- Async code (use try-catch)
- Server-side rendering errors
- Errors in error boundary itself

---

## Lifecycle to Hooks Migration

### Mounting: componentDidMount → useEffect

```jsx
// Class
class Component extends React.Component {
  componentDidMount() {
    fetchData().then(data => this.setState({ data }));
  }
}

// Hooks
function Component() {
  const [data, setData] = useState(null);
  
  useEffect(() => {
    fetchData().then(setData);
  }, []); // Empty array = runs once on mount
}
```

---

### Updating: componentDidUpdate → useEffect

```jsx
// Class
class Component extends React.Component {
  componentDidUpdate(prevProps) {
    if (prevProps.userId !== this.props.userId) {
      this.fetchUser(this.props.userId);
    }
  }
}

// Hooks
function Component({ userId }) {
  const [user, setUser] = useState(null);
  
  useEffect(() => {
    fetchUser(userId).then(setUser);
  }, [userId]); // Runs when userId changes
}
```

---

### Unmounting: componentWillUnmount → useEffect cleanup

```jsx
// Class
class Component extends React.Component {
  componentDidMount() {
    this.subscription = dataSource.subscribe(this.handleData);
  }
  
  componentWillUnmount() {
    this.subscription.unsubscribe();
  }
}

// Hooks
function Component() {
  useEffect(() => {
    const subscription = dataSource.subscribe(handleData);
    
    return () => {
      subscription.unsubscribe(); // Cleanup
    };
  }, []);
}
```

---

### Combined: All three phases

```jsx
// Class
class Component extends React.Component {
  componentDidMount() {
    console.log('Mounted');
    this.timer = setInterval(() => {}, 1000);
  }
  
  componentDidUpdate() {
    console.log('Updated');
  }
  
  componentWillUnmount() {
    clearInterval(this.timer);
  }
}

// Hooks
function Component() {
  useEffect(() => {
    console.log('Mounted or Updated');
    
    const timer = setInterval(() => {}, 1000);
    
    return () => {
      clearInterval(timer);
    };
  }); // No deps = runs on every render
}
```

---

## Common Patterns

### Pattern 1: Data Fetching

```jsx
class UserProfile extends React.Component {
  state = {
    user: null,
    loading: true,
    error: null
  };
  
  componentDidMount() {
    this.fetchUser(this.props.userId);
  }
  
  componentDidUpdate(prevProps) {
    if (prevProps.userId !== this.props.userId) {
      this.setState({ loading: true });
      this.fetchUser(this.props.userId);
    }
  }
  
  componentWillUnmount() {
    // Cancel request if pending
    this.abortController?.abort();
  }
  
  fetchUser(userId) {
    this.abortController = new AbortController();
    
    fetch(`/api/users/${userId}`, {
      signal: this.abortController.signal
    })
      .then(r => r.json())
      .then(user => this.setState({ user, loading: false }))
      .catch(error => {
        if (error.name !== 'AbortError') {
          this.setState({ error, loading: false });
        }
      });
  }
  
  render() {
    const { user, loading, error } = this.state;
    
    if (loading) return <div>Loading...</div>;
    if (error) return <div>Error: {error.message}</div>;
    return <div>{user.name}</div>;
  }
}
```

---

### Pattern 2: Event Listeners

```jsx
class KeyboardHandler extends React.Component {
  componentDidMount() {
    document.addEventListener('keydown', this.handleKeyDown);
  }
  
  componentWillUnmount() {
    document.removeEventListener('keydown', this.handleKeyDown);
  }
  
  handleKeyDown = (e) => {
    if (e.key === 'Escape') {
      this.props.onEscape();
    }
  };
  
  render() {
    return this.props.children;
  }
}
```

---

### Pattern 3: Timers and Intervals

```jsx
class Clock extends React.Component {
  state = {
    time: new Date()
  };
  
  componentDidMount() {
    this.timerID = setInterval(() => {
      this.setState({ time: new Date() });
    }, 1000);
  }
  
  componentWillUnmount() {
    clearInterval(this.timerID);
  }
  
  render() {
    return <div>{this.state.time.toLocaleTimeString()}</div>;
  }
}
```

---

## Deprecated Methods

### UNSAFE Methods (Don't use!)

```jsx
// ❌ DEPRECATED - Don't use!
componentWillMount()
componentWillReceiveProps(nextProps)
componentWillUpdate(nextProps, nextState)
```

**Why deprecated:**
- Caused bugs in async rendering
- Led to side effects in render phase
- Made components harder to optimize

**Replacements:**
- `componentWillMount` → `constructor` or `componentDidMount`
- `componentWillReceiveProps` → `getDerivedStateFromProps`
- `componentWillUpdate` → `getSnapshotBeforeUpdate`

---

### getDerivedStateFromProps (Rarely needed)

```jsx
class Component extends React.Component {
  state = {
    currentValue: this.props.initialValue
  };
  
  static getDerivedStateFromProps(props, state) {
    // Sync state with props if needed
    if (props.resetValue !== state.prevResetValue) {
      return {
        currentValue: props.initialValue,
        prevResetValue: props.resetValue
      };
    }
    return null; // No state update
  }
  
  render() {
    return <div>{this.state.currentValue}</div>;
  }
}
```

**99% of the time**, you don't need this. Use key prop to reset component instead.

---

## Interview Questions

### Junior Level

**Q: What are the main lifecycle methods in React class components?**

✅ **Strong Answer**:
"React class components have three lifecycle phases:

**Mounting** (component created):
1. `constructor()` - Initialize state
2. `render()` - Return JSX
3. `componentDidMount()` - Side effects (API calls, subscriptions)

**Updating** (props/state change):
1. `render()` - Return updated JSX
2. `componentDidUpdate()` - React to changes

**Unmounting** (component removed):
1. `componentWillUnmount()` - Cleanup (clear timers, unsubscribe)

**Common use cases:**
- `componentDidMount`: Fetch data, start timers
- `componentDidUpdate`: Fetch new data when props change
- `componentWillUnmount`: Cleanup to prevent memory leaks

Modern React uses hooks instead:
- `componentDidMount` → `useEffect(() => {}, [])`
- `componentDidUpdate` → `useEffect(() => {}, [deps])`
- `componentWillUnmount` → `useEffect` cleanup function"

---

**Q: What's the difference between componentDidMount and constructor?**

✅ **Strong Answer**:
"**Constructor** runs before component is in DOM:
```jsx
constructor(props) {
  super(props);
  this.state = { count: 0 }; // Initialize state
  // DON'T: call setState, fetch data, add listeners
}
```

**componentDidMount** runs after component is in DOM:
```jsx
componentDidMount() {
  // ✅ Fetch data
  fetch('/api/data').then(data => this.setState({ data }));
  
  // ✅ Access DOM
  this.inputRef.focus();
  
  // ✅ Start subscriptions/timers
  this.subscription = dataSource.subscribe();
}
```

**Key difference:**
- Constructor: Setup only (no side effects)
- componentDidMount: Side effects safe (component is rendered)

In production, I use constructor for state initialization, componentDidMount for everything else."

---

### Mid Level

**Q: How would you prevent a memory leak in this component?**
```jsx
class Timer extends Component {
  componentDidMount() {
    setInterval(() => {
      this.setState({ time: Date.now() });
    }, 1000);
  }
  
  render() {
    return <div>{this.state.time}</div>;
  }
}
```

✅ **Strong Answer**:
"This leaks memory because the interval continues after component unmounts, trying to setState on unmounted component.

**Fix: Clear interval in componentWillUnmount**
```jsx
class Timer extends Component {
  componentDidMount() {
    this.timerID = setInterval(() => {
      this.setState({ time: Date.now() });
    }, 1000);
  }
  
  componentWillUnmount() {
    clearInterval(this.timerID); // Cleanup!
  }
  
  render() {
    return <div>{this.state.time}</div>;
  }
}
```

**Common memory leak sources:**
- Timers not cleared
- Event listeners not removed
- Subscriptions not cancelled
- Network requests not aborted

**Always cleanup in componentWillUnmount:**
```jsx
componentDidMount() {
  this.timer = setInterval(...);
  this.subscription = dataSource.subscribe(...);
  document.addEventListener('click', this.handler);
}

componentWillUnmount() {
  clearInterval(this.timer);
  this.subscription.unsubscribe();
  document.removeEventListener('click', this.handler);
}
```

I've debugged production apps with 100+ timer leaks because developers forgot componentWillUnmount."

---

### Senior Level

**Q: Explain the order of lifecycle methods when a parent and child component both mount.**

✅ **Strong Answer**:
"When React renders a component tree, lifecycle methods execute in specific order:

**Mounting order:**
```
Parent constructor
Parent render
  Child constructor
  Child render
  Child componentDidMount
Parent componentDidMount
```

**Why this order:**
React uses depth-first traversal:
1. Parent constructor/render starts
2. When render encounters child, child constructor/render starts
3. Child finishes mounting first (bottom-up)
4. Parent finishes mounting last

**Example:**
```jsx
class Parent extends Component {
  constructor(props) {
    super(props);
    console.log('1. Parent constructor');
  }
  
  componentDidMount() {
    console.log('4. Parent didMount');
  }
  
  render() {
    console.log('2. Parent render');
    return <Child />;
  }
}

class Child extends Component {
  constructor(props) {
    super(props);
    console.log('2.1 Child constructor');
  }
  
  componentDidMount() {
    console.log('3. Child didMount');
  }
  
  render() {
    console.log('2.2 Child render');
    return <div>Child</div>;
  }
}

// Output:
// 1. Parent constructor
// 2. Parent render
// 2.1 Child constructor
// 2.2 Child render
// 3. Child didMount
// 4. Parent didMount
```

**Why this matters:**
- Children mount before parents (can't access parent DOM in child's componentDidMount)
- Parent's componentDidMount runs after all children mounted
- Useful for coordinating parent-child initialization

**Real scenario:**
Parent needs to measure total height after all children render. Must wait for parent's componentDidMount when all children are in DOM."

---

## Summary

✅ **Three phases**: Mounting, Updating, Unmounting  
✅ **componentDidMount**: Side effects after mount  
✅ **componentDidUpdate**: React to prop/state changes  
✅ **componentWillUnmount**: Cleanup before removal  
✅ **Always cleanup**: timers, subscriptions, listeners  
✅ **Hooks are modern alternative**: useEffect replaces lifecycle  
✅ **Error boundaries**: Still require classes  
✅ **Legacy knowledge**: Still relevant for existing codebases  

---

## Next Chapter

Continue to [Chapter 9: useState Deep Dive](./09-useState.md)

---

**Chapter 8 Complete** ✅  
You now understand class component lifecycle at a production engineer level.
