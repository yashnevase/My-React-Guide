# Chapter 1: Components Deep Dive

> "Components are the building blocks of React applications. But senior engineers know they're also the unit of composition, reusability, and performance optimization."

---

## Table of Contents
- [What Are Components? The Real Answer](#what-are-components-the-real-answer)
- [Functional Components](#functional-components)
- [Class Components](#class-components)
- [When to Use What](#when-to-use-what)
- [Component Internals](#component-internals)
- [Production Patterns](#production-patterns)
- [Common Mistakes](#common-mistakes)
- [Rare Production Bugs](#rare-production-bugs)
- [Performance Implications](#performance-implications)
- [Interview Questions](#interview-questions)
- [Practice Problems](#practice-problems)

---

## What Are Components? The Real Answer

### Academic Answer (Junior Level)
"Components are reusable pieces of UI that return JSX."

### Production Answer (Senior Level)
**Components are functions or classes that:**
1. Accept inputs (props)
2. Maintain internal state (optional)
3. Return a React element tree (virtual DOM nodes)
4. Have a lifecycle managed by React's reconciler
5. Serve as the **unit of re-rendering** in React's rendering pipeline

**Key Insight**: A component isn't just "a piece of UI." It's a **render boundary** that React uses to optimize updates. Understanding this changes how you architect apps.

---

## Functional Components

### The Basics

```jsx
// Simple functional component
function UserProfile({ name, email }) {
  return (
    <div className="profile">
      <h2>{name}</h2>
      <p>{email}</p>
    </div>
  );
}
```

### What Actually Happens?

When React encounters `<UserProfile name="Alice" email="alice@example.com" />`:

1. **React calls the function**: `UserProfile({ name: "Alice", email: "alice@example.com" })`
2. **Function executes top to bottom** (this matters for hooks!)
3. **Returns React elements** (not HTML, not DOM nodes)
4. **React's reconciler** compares the returned element tree with previous render
5. **Commits changes** to actual DOM if needed

**Critical Understanding**: Every render, the function runs completely from scratch. There's no instance that persists between renders (unlike class components). This is why hooks need rules.

---

### Modern Syntax Patterns

```jsx
// Arrow function (most common in 2024)
const UserProfile = ({ name, email }) => {
  return (
    <div className="profile">
      <h2>{name}</h2>
      <p>{email}</p>
    </div>
  );
};

// Implicit return (for simple components)
const Badge = ({ count }) => (
  <span className="badge">{count}</span>
);

// With destructuring and defaults
const Button = ({ 
  label = "Click me", 
  variant = "primary",
  onClick,
  disabled = false 
}) => (
  <button 
    className={`btn btn-${variant}`}
    onClick={onClick}
    disabled={disabled}
  >
    {label}
  </button>
);
```

---

## Class Components

### Why Learn Class Components in 2024?

**Reality check**: 
- Legacy codebases still use them (you'll maintain these in jobs)
- Interview questions often include them
- Understanding class components helps you understand React's evolution
- Some edge cases still prefer classes (rare error boundaries until React 19)

### Basic Structure

```jsx
import React, { Component } from 'react';

class UserProfile extends Component {
  // Constructor - initialize state
  constructor(props) {
    super(props); // MUST call super(props)
    this.state = {
      isFollowing: false,
      followerCount: props.initialFollowers || 0
    };
    
    // Binding (the old way, before class fields)
    this.handleFollow = this.handleFollow.bind(this);
  }
  
  // Event handler
  handleFollow() {
    this.setState(prevState => ({
      isFollowing: !prevState.isFollowing,
      followerCount: prevState.isFollowing 
        ? prevState.followerCount - 1 
        : prevState.followerCount + 1
    }));
  }
  
  // Lifecycle methods
  componentDidMount() {
    console.log('Component mounted to DOM');
  }
  
  componentDidUpdate(prevProps, prevState) {
    if (prevState.isFollowing !== this.state.isFollowing) {
      console.log('Follow status changed');
    }
  }
  
  componentWillUnmount() {
    console.log('Component will be removed from DOM');
  }
  
  // Render method (required)
  render() {
    const { name, email } = this.props;
    const { isFollowing, followerCount } = this.state;
    
    return (
      <div className="profile">
        <h2>{name}</h2>
        <p>{email}</p>
        <p>{followerCount} followers</p>
        <button onClick={this.handleFollow}>
          {isFollowing ? 'Unfollow' : 'Follow'}
        </button>
      </div>
    );
  }
}
```

### Modern Class Component (with class fields)

```jsx
class UserProfile extends Component {
  // Class field syntax (no constructor needed for simple state)
  state = {
    isFollowing: false,
    followerCount: this.props.initialFollowers || 0
  };
  
  // Arrow function as class field (auto-bound)
  handleFollow = () => {
    this.setState(prevState => ({
      isFollowing: !prevState.isFollowing,
      followerCount: prevState.isFollowing 
        ? prevState.followerCount - 1 
        : prevState.followerCount + 1
    }));
  };
  
  componentDidMount() {
    // Lifecycle logic
  }
  
  render() {
    // Same as before
  }
}
```

**Why class fields are better:**
- No constructor boilerplate
- Auto-binding (arrow functions are bound to instance)
- Cleaner, more readable

---

## When to Use What

### Use Functional Components When:
✅ Building new features (default choice in 2024)  
✅ You need hooks  
✅ Component is simple and doesn't need lifecycle  
✅ You want better performance (slightly less overhead)  
✅ Team prefers functional style  

### Use Class Components When:
✅ Maintaining legacy code  
✅ Error boundaries (until React 19 stabilizes)  
✅ Rare: need `getSnapshotBeforeUpdate` lifecycle  
✅ Rare: need instance methods called from parent (avoid this pattern)  

### The Truth
**In modern React (2024+)**: Use functional components 99% of the time. Hooks are more powerful and composable than lifecycle methods.

---

## Component Internals: What Happens Under the Hood

### Render Phase (Pure, can be interrupted)

1. **React calls your component function**
   ```jsx
   const element = MyComponent(props);
   ```

2. **Component returns React elements** (output of JSX)
   ```js
   // JSX
   <div className="box"><p>Hello</p></div>
   
   // Compiles to
   React.createElement('div', { className: 'box' },
     React.createElement('p', null, 'Hello')
   )
   
   // Returns
   {
     type: 'div',
     props: { className: 'box', children: { type: 'p', props: { children: 'Hello' } } },
     key: null,
     ref: null
   }
   ```

3. **Reconciliation**: React compares new element tree with previous (fiber tree)

4. **Creates a "work-in-progress" fiber tree** with side effects flagged

### Commit Phase (Synchronous, cannot be interrupted)

5. **React applies DOM mutations** based on side effects

6. **Runs layout effects** (`useLayoutEffect`, `componentDidMount`)

7. **Browser paints**

8. **Runs passive effects** (`useEffect`)

**Why This Matters:**
- Understanding render vs commit helps debug performance
- Explains why `useEffect` runs after paint
- Explains why too many small components can hurt performance

---

## Production Patterns

### 1. Component Composition Over Props Drilling

❌ **Bad: Props Drilling**
```jsx
function App() {
  const user = { name: "Alice", role: "admin" };
  return <Dashboard user={user} />;
}

function Dashboard({ user }) {
  return <Sidebar user={user} />;
}

function Sidebar({ user }) {
  return <UserMenu user={user} />;
}

function UserMenu({ user }) {
  return <div>{user.name}</div>;
}
```

✅ **Good: Component Composition**
```jsx
function App() {
  const user = { name: "Alice", role: "admin" };
  return (
    <Dashboard>
      <Sidebar>
        <UserMenu user={user} />
      </Sidebar>
    </Dashboard>
  );
}

function Dashboard({ children }) {
  return <div className="dashboard">{children}</div>;
}

function Sidebar({ children }) {
  return <aside className="sidebar">{children}</aside>;
}
```

**Why:** 
- Components don't need to know about data they don't use
- Easier to refactor and test
- More flexible composition

---

### 2. Extracting Components for Reusability

❌ **Bad: Monolithic Component**
```jsx
function UserDashboard({ user }) {
  return (
    <div className="dashboard">
      <div className="header">
        <img src={user.avatar} alt={user.name} />
        <div>
          <h1>{user.name}</h1>
          <p>{user.email}</p>
        </div>
        <button onClick={() => {}}>Edit Profile</button>
      </div>
      
      <div className="stats">
        <div className="stat-card">
          <h3>Posts</h3>
          <p>{user.postCount}</p>
        </div>
        <div className="stat-card">
          <h3>Followers</h3>
          <p>{user.followers}</p>
        </div>
        <div className="stat-card">
          <h3>Following</h3>
          <p>{user.following}</p>
        </div>
      </div>
      
      <div className="recent-activity">
        {user.activities.map(activity => (
          <div key={activity.id} className="activity-item">
            <span>{activity.type}</span>
            <span>{activity.date}</span>
            <p>{activity.description}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
```

✅ **Good: Extracted Components**
```jsx
function UserDashboard({ user }) {
  return (
    <div className="dashboard">
      <DashboardHeader user={user} />
      <StatsGrid stats={{
        posts: user.postCount,
        followers: user.followers,
        following: user.following
      }} />
      <ActivityFeed activities={user.activities} />
    </div>
  );
}

function DashboardHeader({ user }) {
  return (
    <div className="header">
      <Avatar src={user.avatar} alt={user.name} />
      <UserInfo name={user.name} email={user.email} />
      <EditButton onClick={() => {}} />
    </div>
  );
}

function StatsGrid({ stats }) {
  return (
    <div className="stats">
      <StatCard label="Posts" value={stats.posts} />
      <StatCard label="Followers" value={stats.followers} />
      <StatCard label="Following" value={stats.following} />
    </div>
  );
}

function StatCard({ label, value }) {
  return (
    <div className="stat-card">
      <h3>{label}</h3>
      <p>{value}</p>
    </div>
  );
}

function ActivityFeed({ activities }) {
  return (
    <div className="recent-activity">
      {activities.map(activity => (
        <ActivityItem key={activity.id} {...activity} />
      ))}
    </div>
  );
}

function ActivityItem({ type, date, description }) {
  return (
    <div className="activity-item">
      <span>{type}</span>
      <span>{date}</span>
      <p>{description}</p>
    </div>
  );
}
```

**Benefits:**
- Each component has single responsibility
- Easy to test in isolation
- Can reuse `StatCard` and `ActivityItem` elsewhere
- Easier to optimize (React.memo on specific components)

---

### 3. Container/Presentational Pattern

✅ **Pattern: Separate Logic from Presentation**
```jsx
// Container (logic)
function UserProfileContainer({ userId }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  
  useEffect(() => {
    fetchUser(userId)
      .then(data => {
        setUser(data);
        setLoading(false);
      });
  }, [userId]);
  
  if (loading) return <LoadingSpinner />;
  if (!user) return <ErrorMessage />;
  
  return <UserProfileView user={user} />;
}

// Presentational (pure, easy to test)
function UserProfileView({ user }) {
  return (
    <div className="profile">
      <h2>{user.name}</h2>
      <p>{user.email}</p>
      <p>{user.bio}</p>
    </div>
  );
}
```

**Why This Pattern:**
- Presentational components are pure (easy to test)
- Can swap data sources without changing UI
- Easier to reason about

---

## Common Mistakes

### Mistake 1: Creating Components Inside Components

❌ **Bad**
```jsx
function ParentComponent() {
  // 🚨 BAD: Component defined inside render
  function ChildComponent() {
    return <div>Child</div>;
  }
  
  return (
    <div>
      <ChildComponent />
    </div>
  );
}
```

**Why Bad:**
- New component function created every render
- React sees it as a different component each time
- Causes full unmount/remount (loses state)
- Massive performance hit

✅ **Good**
```jsx
// Define outside
function ChildComponent() {
  return <div>Child</div>;
}

function ParentComponent() {
  return (
    <div>
      <ChildComponent />
    </div>
  );
}
```

---

### Mistake 2: Not Extracting Repeated JSX

❌ **Bad**
```jsx
function Dashboard({ user, admin }) {
  if (user.role === 'admin') {
    return (
      <div className="dashboard admin">
        <Header user={user} />
        <AdminPanel />
        <Content data={admin.data} />
        <Footer />
      </div>
    );
  }
  
  return (
    <div className="dashboard">
      <Header user={user} />
      <Content data={user.data} />
      <Footer />
    </div>
  );
}
```

✅ **Good**
```jsx
function Dashboard({ user, admin }) {
  const isAdmin = user.role === 'admin';
  
  return (
    <div className={`dashboard ${isAdmin ? 'admin' : ''}`}>
      <Header user={user} />
      {isAdmin && <AdminPanel />}
      <Content data={isAdmin ? admin.data : user.data} />
      <Footer />
    </div>
  );
}
```

---

### Mistake 3: Too Many Props (God Component)

❌ **Bad**
```jsx
function Button({ 
  label, 
  onClick, 
  disabled, 
  variant, 
  size, 
  icon, 
  iconPosition,
  loading,
  loadingText,
  fullWidth,
  rounded,
  shadow,
  outlined,
  color,
  hoverColor,
  activeColor,
  ...etc 
}) {
  // 20+ props is a code smell
}
```

✅ **Good: Use Composition or Variants**
```jsx
// Base button
function Button({ children, onClick, disabled, className, ...props }) {
  return (
    <button 
      onClick={onClick} 
      disabled={disabled}
      className={className}
      {...props}
    >
      {children}
    </button>
  );
}

// Specialized variants
function PrimaryButton(props) {
  return <Button className="btn-primary" {...props} />;
}

function IconButton({ icon: Icon, label, ...props }) {
  return (
    <Button {...props}>
      <Icon />
      <span>{label}</span>
    </Button>
  );
}
```

---

## Rare Production Bugs

### Bug 1: Stale Closures in Event Handlers

```jsx
function Counter() {
  const [count, setCount] = useState(0);
  
  useEffect(() => {
    const timer = setInterval(() => {
      // 🚨 BUG: Always logs 0, count is stale closure
      console.log('Count:', count);
      setCount(count + 1); // Always sets to 0 + 1 = 1
    }, 1000);
    
    return () => clearInterval(timer);
  }, []); // Empty deps - closure captures initial count (0)
  
  return <div>{count}</div>;
}
```

**Fix:**
```jsx
useEffect(() => {
  const timer = setInterval(() => {
    setCount(prevCount => {
      console.log('Count:', prevCount); // Always current
      return prevCount + 1;
    });
  }, 1000);
  
  return () => clearInterval(timer);
}, []);
```

---

### Bug 2: Component Returns Different Types Conditionally

```jsx
function MyComponent({ condition }) {
  if (condition) {
    return <div>Content</div>;
  }
  
  // 🚨 BUG: Returns null sometimes, array other times
  return null;
  // Later someone changes it to:
  return [<div key="1">A</div>, <div key="2">B</div>];
}
```

**Issue**: React reconciler gets confused when component returns different types (element vs array vs null). Can cause key warnings or lost state.

**Fix**: Always return consistent structure:
```jsx
function MyComponent({ condition }) {
  if (!condition) {
    return null;
  }
  
  return <div>Content</div>;
}
```

---

### Bug 3: Mutating Props

```jsx
function UserList({ users }) {
  // 🚨 BUG: Mutating props
  users.sort((a, b) => a.name.localeCompare(b.name));
  
  return (
    <ul>
      {users.map(user => <li key={user.id}>{user.name}</li>)}
    </ul>
  );
}
```

**Why Bad:**
- Props are immutable (conceptually)
- Mutating can cause bugs in parent or sibling components
- Breaks React's rendering assumptions

**Fix:**
```jsx
function UserList({ users }) {
  const sortedUsers = [...users].sort((a, b) => 
    a.name.localeCompare(b.name)
  );
  
  return (
    <ul>
      {sortedUsers.map(user => <li key={user.id}>{user.name}</li>)}
    </ul>
  );
}
```

---

## Performance Implications

### Component Size vs Render Cost

**Myth**: "Small components are always faster"  
**Truth**: Component boundaries have overhead

```jsx
// Overhead: 4 component calls
function App() {
  return (
    <Container>
      <Header>
        <Title>Hello</Title>
      </Header>
    </Container>
  );
}

// Less overhead: 1 component call
function App() {
  return (
    <div className="container">
      <div className="header">
        <h1>Hello</h1>
      </div>
    </div>
  );
}
```

**Guideline**: Extract components for **reusability** and **readability**, not just for the sake of it.

---

### Re-rendering Waterfalls

```jsx
function Parent() {
  const [count, setCount] = useState(0);
  
  return (
    <div>
      <button onClick={() => setCount(count + 1)}>
        Increment
      </button>
      <Child1 /> {/* Re-renders even though it doesn't use count */}
      <Child2 /> {/* Re-renders even though it doesn't use count */}
      <Child3 /> {/* Re-renders even though it doesn't use count */}
    </div>
  );
}
```

**Why**: When parent re-renders, all children re-render by default.

**Fix** (covered in Performance chapter):
- `React.memo` for expensive children
- Move state down closer to where it's used
- Lift static components up (outside Parent)

---

## Interview Questions

### Junior Level

**Q1: What's the difference between functional and class components?**

❌ **Weak Answer**: "Functional components are functions, class components are classes."

✅ **Strong Answer**: 
"Functional components are stateless functions that receive props and return React elements. With hooks (since React 16.8), they can now manage state and side effects.

Class components are ES6 classes that extend `React.Component`, have instance properties, and use lifecycle methods like `componentDidMount`. 

The key difference is that functional components have no instance - each render is a fresh function call with its own closure. Class components persist an instance across renders.

In production, we use functional components because they're simpler, have better performance characteristics, and hooks are more composable than lifecycle methods."

---

**Q2: Why do we need keys when rendering lists?**

❌ **Weak Answer**: "To avoid warnings."

✅ **Strong Answer**:
"Keys help React's reconciliation algorithm identify which items have changed, been added, or removed. Without keys, React uses index by default, which causes bugs:

If you remove the first item in a list, React thinks the first item changed to what was the second item, the second changed to the third, etc., then deletes the last item. This can cause:
- Lost component state
- Performance issues (unnecessary re-renders)
- Wrong component updates

Keys should be stable, unique, and derived from data (like IDs), not array indices. Using index as key only works if the list never reorders and items never get added/removed from the middle."

---

### Mid Level

**Q3: Explain component lifecycle in both class and functional components.**

✅ **Strong Answer**:
"In class components, lifecycle has three phases:

**Mounting**: 
- `constructor()` → `render()` → React updates DOM → `componentDidMount()`

**Updating** (when props or state change):
- `render()` → React updates DOM → `componentDidUpdate(prevProps, prevState)`

**Unmounting**:
- `componentWillUnmount()`

In functional components with hooks:
- `useEffect(() => {}, [])` = `componentDidMount`
- `useEffect(() => {})` = `componentDidMount` + `componentDidUpdate`
- `useEffect(() => { return cleanup }, [])` = `componentDidMount` + `componentWillUnmount`

The key difference: class lifecycles are imperative ('do this when component mounts'), while useEffect is declarative ('synchronize with this external system')."

---

**Q4: When would you use a class component over a functional component in modern React?**

✅ **Strong Answer**:
"In 2024, there are only two valid reasons:

1. **Error Boundaries**: Until React 19 stabilizes, error boundaries require `componentDidCatch` which is only available in class components.

2. **Legacy Codebase**: When maintaining existing code, don't refactor working class components to functional unless there's a specific reason.

I've worked on enterprise apps with millions of users where we had a hybrid approach: error boundaries as class components, everything else functional. This is the pragmatic production approach."

---

### Senior Level

**Q5: Explain React's reconciliation algorithm and how component structure affects performance.**

✅ **Strong Answer**:
"React's reconciliation uses a heuristic O(n) diffing algorithm based on two assumptions:

1. **Different component types produce different trees**: If `<Div>` becomes `<Span>`, React destroys the old tree and builds new.

2. **Keys identify stable elements across renders**

The algorithm:
1. Compares elements at same position in tree
2. If same type, diffs props
3. If different type, unmounts old, mounts new
4. For lists, uses keys to match elements

**Performance implications I've seen in production:**

**Anti-pattern**: Deeply nested component trees cause render cascades. One state change at top triggers hundreds of component re-renders.

**Fix**: 
- Flatten structure where possible
- Use composition (children) to prevent prop drilling
- Colocate state close to where it's used
- Use React.memo strategically (not everywhere)

**Real example**: On a dashboard with 50+ widgets, we moved widget state from top-level to individual widgets. Reduced re-renders from 50 components to 1 component per interaction. Page felt instant."

---

**Q6: Describe a production bug you encountered with components and how you fixed it.**

✅ **Strong Answer**:
"We had a data table component that rendered 1000+ rows. Users reported lag when typing in a filter input.

**Root cause**: Filter input state was in the table component. Every keystroke caused the entire table to re-render, even though filtered results weren't shown until user clicked 'Apply'.

**Investigation**: Used React DevTools Profiler. Saw 1000ms+ render time per keystroke.

**Fix**: 
1. Moved filter state to separate component
2. Only passed filtered results to table on 'Apply'
3. Memoized table with React.memo
4. Added virtualization (react-window) for large lists

**Result**: Render time dropped from 1000ms to 16ms (60fps). 

**Lesson**: Component boundaries determine re-render scope. Strategic component splitting can 60x performance."

---

## Practice Problems

### Problem 1: Component Extraction
Refactor this monolithic component into smaller, reusable components:

```jsx
function ProductPage({ product }) {
  return (
    <div className="product-page">
      <div className="breadcrumb">
        <a href="/">Home</a> / 
        <a href="/products">Products</a> / 
        <span>{product.category}</span>
      </div>
      
      <div className="product-main">
        <div className="image-gallery">
          <img src={product.images[0]} alt={product.name} />
          <div className="thumbnails">
            {product.images.map((img, i) => (
              <img key={i} src={img} alt="" />
            ))}
          </div>
        </div>
        
        <div className="product-info">
          <h1>{product.name}</h1>
          <div className="rating">
            {[...Array(5)].map((_, i) => (
              <span key={i}>
                {i < product.rating ? '★' : '☆'}
              </span>
            ))}
            <span>({product.reviewCount} reviews)</span>
          </div>
          <p className="price">${product.price}</p>
          <p className="description">{product.description}</p>
          <button>Add to Cart</button>
        </div>
      </div>
    </div>
  );
}
```

**Your task**: Extract at least 4 reusable components.

---

### Problem 2: Fix the Bug
This component has a subtle bug. Find and fix it:

```jsx
function TodoList() {
  const [todos, setTodos] = useState([
    { id: 1, text: 'Learn React', done: false },
    { id: 2, text: 'Build app', done: false }
  ]);
  
  const toggleTodo = (id) => {
    const todo = todos.find(t => t.id === id);
    todo.done = !todo.done;
    setTodos(todos);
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
        </li>
      ))}
    </ul>
  );
}
```

**Hint**: Think about React's state updates.

---

### Problem 3: Performance Optimization
This component re-renders too often. Optimize it:

```jsx
function Dashboard() {
  const [currentTime, setCurrentTime] = useState(new Date());
  const [userSettings, setUserSettings] = useState({});
  
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);
  
  return (
    <div>
      <Clock time={currentTime} />
      <Sidebar />
      <MainContent />
      <Footer />
    </div>
  );
}
```

**Problem**: Every second, `Sidebar`, `MainContent`, and `Footer` re-render even though they don't use `currentTime`.

**Your task**: Fix the unnecessary re-renders.

---

## How Seniors Explain This

When explaining components to junior developers:

**Junior explanation**: "Components are like Lego blocks you put together to build a UI."

**Senior explanation**: 
"Components are React's unit of encapsulation and re-rendering. Think of them as render boundaries - when state changes, React only re-renders that component and its children. 

This is why component structure affects performance. A shallow tree with 10 components is faster than a deep tree with 100 components doing the same thing.

In production, I use components for three reasons:
1. **Reusability**: Don't repeat yourself
2. **Isolation**: Easy to test and debug
3. **Performance**: Control re-render boundaries with memo

But I don't extract components just to make files smaller. Every component has overhead. I balance readability with performance."

---

## Summary: What You Must Know

✅ **Functional components** are the default in modern React  
✅ **Class components** still exist in legacy code and error boundaries  
✅ **Components are render boundaries** that affect performance  
✅ **Extract components** for reusability, not arbitrary size limits  
✅ **Never define components inside components** (creates new types every render)  
✅ **Props are immutable** - never mutate them  
✅ **Every render is a fresh function call** in functional components  
✅ **Use composition over props drilling** whenever possible  

---

## Next Chapter

Continue to [Chapter 2: Props - Patterns & Anti-patterns](./02-props.md)

---

**Chapter 1 Complete** ✅  
You now understand components at a production engineer level.
