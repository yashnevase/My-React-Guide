# Chapter 2: Props - Patterns & Anti-patterns

> "Props are React's data flow mechanism. Seniors know they're also a contract, a performance consideration, and a common source of bugs."

---

## Table of Contents
- [What Are Props Really?](#what-are-props-really)
- [Passing Props](#passing-props)
- [Default Props](#default-props)
- [PropTypes vs TypeScript](#proptypes-vs-typescript)
- [Props Anti-patterns](#props-anti-patterns)
- [Advanced Props Patterns](#advanced-props-patterns)
- [Props and Performance](#props-and-performance)
- [Common Mistakes](#common-mistakes)
- [Production Bugs](#production-bugs)
- [Interview Questions](#interview-questions)
- [Practice Problems](#practice-problems)

---

## What Are Props Really?

### Academic Answer (Junior)
"Props are how you pass data to components."

### Production Answer (Senior)

**Props are:**
1. **Immutable inputs** to a component (unidirectional data flow)
2. **A contract** between parent and child (like function parameters)
3. **Trigger for re-renders** when references change
4. **The primary composition mechanism** in React
5. **NOT state** (can't be modified by the component receiving them)

**Critical Insight**: Props aren't just data. They're how React enforces one-way data flow. Understanding when props change (reference equality) is key to debugging re-renders.

---

## Passing Props

### Basic Props

```jsx
// Parent
function App() {
  return <UserCard name="Alice" age={30} isActive={true} />;
}

// Child
function UserCard(props) {
  return (
    <div>
      <h2>{props.name}</h2>
      <p>Age: {props.age}</p>
      <p>Status: {props.isActive ? 'Active' : 'Inactive'}</p>
    </div>
  );
}
```

### Destructuring Props (Preferred)

```jsx
// Clean and explicit
function UserCard({ name, age, isActive }) {
  return (
    <div>
      <h2>{name}</h2>
      <p>Age: {age}</p>
      <p>Status: {isActive ? 'Active' : 'Inactive'}</p>
    </div>
  );
}

// With defaults in destructuring
function UserCard({ 
  name = 'Anonymous', 
  age = 0, 
  isActive = false 
}) {
  return (
    <div>
      <h2>{name}</h2>
      <p>Age: {age}</p>
      <p>Status: {isActive ? 'Active' : 'Inactive'}</p>
    </div>
  );
}
```

---

### Props Types

```jsx
function ComponentShowcase({
  // String
  title,                    // "Hello"
  
  // Number
  count,                    // 42
  
  // Boolean
  isVisible,                // true
  
  // Array
  items,                    // [1, 2, 3]
  
  // Object
  user,                     // { name: 'Alice', age: 30 }
  
  // Function (callback)
  onClick,                  // () => {}
  
  // React Node (JSX)
  children,                 // <div>Content</div>
  
  // Component
  HeaderComponent,          // UserHeader
  
  // Any valid React child
  customContent,            // string | number | JSX | array of JSX
}) {
  return (
    <div>
      <h1>{title}</h1>
      <button onClick={onClick}>Click {count}</button>
      {isVisible && <div>{children}</div>}
      <HeaderComponent user={user} />
      {items.map(item => <div key={item}>{item}</div>)}
      {customContent}
    </div>
  );
}
```

---

### Special Props: Children

**Children is just another prop** - but with special JSX syntax:

```jsx
// These are equivalent:
<Button children="Click me" />
<Button>Click me</Button>

// Children can be anything
<Card>
  <h2>Title</h2>
  <p>Content</p>
</Card>

// Accessing children
function Card({ children }) {
  return (
    <div className="card">
      {children}
    </div>
  );
}
```

**Children Prop Patterns:**

```jsx
// 1. Simple wrapper
function Container({ children }) {
  return <div className="container">{children}</div>;
}

// 2. With additional content
function Panel({ title, children }) {
  return (
    <div className="panel">
      <div className="panel-header">{title}</div>
      <div className="panel-body">{children}</div>
    </div>
  );
}

// 3. Render prop pattern
function DataFetcher({ url, children }) {
  const [data, setData] = useState(null);
  
  useEffect(() => {
    fetch(url).then(r => r.json()).then(setData);
  }, [url]);
  
  // Children as function
  return children(data);
}

// Usage:
<DataFetcher url="/api/users">
  {data => data ? <UserList users={data} /> : <Loading />}
</DataFetcher>
```

---

### Spread Props

```jsx
// Spreading props (use carefully)
function Button(props) {
  return <button {...props} />;
}

// Usage:
<Button 
  onClick={handleClick} 
  disabled={true} 
  className="btn-primary"
  data-testid="submit-btn"
/>
// All props passed directly to <button>

// Better: explicit props with rest
function Button({ label, variant, onClick, ...restProps }) {
  return (
    <button 
      className={`btn btn-${variant}`}
      onClick={onClick}
      {...restProps}  // Only spread unknown props
    >
      {label}
    </button>
  );
}
```

**When to spread props:**
✅ Building wrapper components (Button, Input)  
✅ Forwarding HTML attributes  
❌ Application components (too implicit)  
❌ When you need to know exactly what props are used  

---

## Default Props

### Modern Way: Default Parameters (Preferred)

```jsx
function Button({ 
  label = 'Click me',
  variant = 'primary',
  size = 'medium',
  disabled = false,
  onClick = () => {}
}) {
  return (
    <button 
      className={`btn btn-${variant} btn-${size}`}
      disabled={disabled}
      onClick={onClick}
    >
      {label}
    </button>
  );
}

// Usage:
<Button />  // Uses all defaults
<Button label="Submit" variant="success" />  // Overrides some
```

---

### Legacy Way: defaultProps (Class Components)

```jsx
class Button extends React.Component {
  static defaultProps = {
    label: 'Click me',
    variant: 'primary',
    size: 'medium',
    disabled: false
  };
  
  render() {
    const { label, variant, size, disabled, onClick } = this.props;
    return (
      <button 
        className={`btn btn-${variant} btn-${size}`}
        disabled={disabled}
        onClick={onClick}
      >
        {label}
      </button>
    );
  }
}

// Or outside class:
Button.defaultProps = {
  label: 'Click me',
  variant: 'primary'
};
```

**Note**: `defaultProps` is being phased out. Use default parameters in functional components.

---

### Handling Undefined vs Null

```jsx
function UserProfile({ name, bio = 'No bio provided' }) {
  // ⚠️ Default only applies to undefined, not null!
  return (
    <div>
      <h2>{name}</h2>
      <p>{bio}</p>
    </div>
  );
}

// Examples:
<UserProfile name="Alice" />              // bio = "No bio provided"
<UserProfile name="Alice" bio={undefined} /> // bio = "No bio provided"
<UserProfile name="Alice" bio={null} />      // bio = null (NOT default!)
<UserProfile name="Alice" bio="" />          // bio = "" (NOT default!)

// Better: Handle null/empty explicitly
function UserProfile({ name, bio }) {
  const displayBio = bio || 'No bio provided';  // Handles null, undefined, ""
  
  return (
    <div>
      <h2>{name}</h2>
      <p>{displayBio}</p>
    </div>
  );
}
```

---

## PropTypes vs TypeScript

### PropTypes (Runtime Validation)

```jsx
import PropTypes from 'prop-types';

function UserCard({ name, age, email, isActive, roles, onEdit }) {
  return (
    <div>
      <h2>{name}</h2>
      <p>Age: {age}</p>
      <p>Email: {email}</p>
      <button onClick={onEdit}>Edit</button>
    </div>
  );
}

UserCard.propTypes = {
  name: PropTypes.string.isRequired,
  age: PropTypes.number.isRequired,
  email: PropTypes.string,
  isActive: PropTypes.bool,
  roles: PropTypes.arrayOf(PropTypes.string),
  onEdit: PropTypes.func,
  // Advanced:
  user: PropTypes.shape({
    id: PropTypes.number.isRequired,
    name: PropTypes.string.isRequired,
    email: PropTypes.string
  }),
  status: PropTypes.oneOf(['active', 'inactive', 'pending']),
  content: PropTypes.node,  // Anything renderable
  component: PropTypes.elementType  // Component type
};

UserCard.defaultProps = {
  isActive: false,
  roles: []
};
```

**PropTypes Checks:**
- ✅ Run in **development only** (stripped in production)
- ✅ Show **console warnings** if validation fails
- ❌ No editor autocomplete
- ❌ No compile-time errors

---

### TypeScript (Compile-time Validation) - PREFERRED

```tsx
interface UserCardProps {
  name: string;
  age: number;
  email?: string;  // Optional
  isActive?: boolean;
  roles?: string[];
  onEdit?: () => void;
}

function UserCard({ 
  name, 
  age, 
  email, 
  isActive = false,  // Default
  roles = [],
  onEdit 
}: UserCardProps) {
  return (
    <div>
      <h2>{name}</h2>
      <p>Age: {age}</p>
      {email && <p>Email: {email}</p>}
      <button onClick={onEdit}>Edit</button>
    </div>
  );
}

// Usage - TypeScript catches errors at compile time:
<UserCard name="Alice" age={30} />  // ✅ Valid
<UserCard name="Alice" />  // ❌ Error: age is required
<UserCard name="Alice" age="30" />  // ❌ Error: age must be number
```

**Advanced TypeScript Patterns:**

```tsx
// 1. Union types
type ButtonVariant = 'primary' | 'secondary' | 'danger';

interface ButtonProps {
  variant: ButtonVariant;
  label: string;
}

// 2. Generic components
interface ListProps<T> {
  items: T[];
  renderItem: (item: T) => React.ReactNode;
}

function List<T>({ items, renderItem }: ListProps<T>) {
  return <ul>{items.map(renderItem)}</ul>;
}

// Usage with type inference:
<List 
  items={[1, 2, 3]} 
  renderItem={(num) => <li>{num}</li>}  // num is inferred as number
/>

// 3. Extending HTML attributes
interface CustomButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary';
  loading?: boolean;
}

function CustomButton({ variant = 'primary', loading, children, ...props }: CustomButtonProps) {
  return (
    <button className={`btn-${variant}`} disabled={loading} {...props}>
      {loading ? 'Loading...' : children}
    </button>
  );
}

// Now supports all native button props:
<CustomButton onClick={handleClick} type="submit" aria-label="Submit form" />
```

---

### PropTypes vs TypeScript: When to Use What?

| Feature | PropTypes | TypeScript |
|---------|-----------|------------|
| **Runtime validation** | ✅ Yes | ❌ No (stripped after compile) |
| **Compile-time errors** | ❌ No | ✅ Yes |
| **Editor autocomplete** | ❌ No | ✅ Yes |
| **Bundle size** | Adds ~20KB | 0KB (types removed) |
| **Learning curve** | Low | Medium |
| **Refactoring safety** | Low | High |
| **Production apps** | Legacy | **Preferred** |

**Recommendation**: Use **TypeScript** for all new projects. PropTypes are legacy.

---

## Props Anti-patterns

### Anti-pattern 1: Props Drilling

❌ **Bad: Passing props through many layers**

```jsx
function App() {
  const user = { name: 'Alice', role: 'admin' };
  return <Dashboard user={user} />;
}

function Dashboard({ user }) {
  return <Layout user={user} />;
}

function Layout({ user }) {
  return <Sidebar user={user} />;
}

function Sidebar({ user }) {
  return <UserMenu user={user} />;
}

function UserMenu({ user }) {
  return <div>{user.name}</div>;  // Finally used here!
}
```

**Problems:**
- Components in the middle don't use `user` but must pass it
- Hard to refactor (change user structure = update 4 files)
- Components are coupled to data they don't need

✅ **Good: Use Context or Composition**

```jsx
// Solution 1: Context (for truly global data)
const UserContext = React.createContext();

function App() {
  const user = { name: 'Alice', role: 'admin' };
  return (
    <UserContext.Provider value={user}>
      <Dashboard />
    </UserContext.Provider>
  );
}

function UserMenu() {
  const user = useContext(UserContext);  // Direct access
  return <div>{user.name}</div>;
}

// Solution 2: Composition (better for most cases)
function App() {
  const user = { name: 'Alice', role: 'admin' };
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
  return <aside>{children}</aside>;
}
```

---

### Anti-pattern 2: Passing Too Many Props

❌ **Bad: God Component**

```jsx
<Button
  label="Submit"
  variant="primary"
  size="large"
  icon="check"
  iconPosition="left"
  loading={false}
  disabled={false}
  fullWidth={true}
  rounded={false}
  shadow={true}
  outlined={false}
  color="#3498db"
  hoverColor="#2980b9"
  activeColor="#1c5985"
  textColor="#ffffff"
  fontSize={16}
  padding="12px 24px"
  borderRadius={4}
  onHoverStart={() => {}}
  onHoverEnd={() => {}}
  onClick={() => {}}
  onDoubleClick={() => {}}
  onMouseDown={() => {}}
  // ... 20 more props
/>
```

✅ **Good: Use Variants or Composition**

```jsx
// Approach 1: Predefined variants
const buttonVariants = {
  primary: {
    className: 'btn-primary',
    color: '#3498db',
    hoverColor: '#2980b9'
  },
  secondary: {
    className: 'btn-secondary',
    color: '#95a5a6',
    hoverColor: '#7f8c8d'
  }
};

function Button({ variant = 'primary', children, ...props }) {
  const styles = buttonVariants[variant];
  return (
    <button className={styles.className} {...props}>
      {children}
    </button>
  );
}

// Approach 2: Composition
function PrimaryButton(props) {
  return <Button variant="primary" {...props} />;
}

function LargeButton(props) {
  return <Button size="large" {...props} />;
}

function IconButton({ icon: Icon, children, ...props }) {
  return (
    <Button {...props}>
      <Icon />
      {children}
    </Button>
  );
}

// Usage:
<PrimaryButton onClick={handleSubmit}>Submit</PrimaryButton>
```

---

### Anti-pattern 3: Boolean Props Explosion

❌ **Bad**

```jsx
function Modal({ 
  showCloseButton, 
  showHeader, 
  showFooter, 
  allowBackdropClick,
  showOverlay,
  allowEscape 
}) {
  return (
    <div>
      {showOverlay && <div className="overlay" />}
      {showHeader && <header>Title</header>}
      <div>Content</div>
      {showFooter && <footer>Footer</footer>}
      {showCloseButton && <button>×</button>}
    </div>
  );
}

// Usage is confusing:
<Modal 
  showCloseButton={true}
  showHeader={false}
  showFooter={true}
  allowBackdropClick={false}
  showOverlay={true}
  allowEscape={true}
/>
```

✅ **Good: Use an options object or variants**

```jsx
function Modal({ 
  variant = 'default',  // 'default' | 'minimal' | 'fullscreen'
  options = {},
  children 
}) {
  const {
    closeButton = true,
    header = true,
    footer = true,
    backdropClick = true,
    overlay = true,
    escapeKey = true
  } = options;
  
  return (
    <div>
      {overlay && <div className="overlay" />}
      {header && <header>Title</header>}
      <div>{children}</div>
      {footer && <footer>Footer</footer>}
      {closeButton && <button>×</button>}
    </div>
  );
}

// Or even better: variants
function Modal({ variant = 'default', children }) {
  const isMinimal = variant === 'minimal';
  const isFullscreen = variant === 'fullscreen';
  
  return (
    <div className={`modal modal-${variant}`}>
      {!isMinimal && <div className="overlay" />}
      {!isMinimal && <header>Title</header>}
      <div>{children}</div>
      {!isMinimal && <footer>Footer</footer>}
      {!isFullscreen && <button>×</button>}
    </div>
  );
}

// Clean usage:
<Modal variant="minimal">Content</Modal>
```

---

### Anti-pattern 4: Mutating Props

❌ **Bad: Mutating props**

```jsx
function UserList({ users }) {
  // 🚨 NEVER MUTATE PROPS
  users.sort((a, b) => a.name.localeCompare(b.name));
  users.push({ id: 999, name: 'New User' });
  
  return (
    <ul>
      {users.map(user => <li key={user.id}>{user.name}</li>)}
    </ul>
  );
}
```

**Why this is catastrophic:**
- Props are meant to be immutable
- Parent component's data is now corrupted
- Sibling components using same data see unexpected changes
- Breaks React's rendering model
- Causes extremely hard-to-debug bugs

✅ **Good: Create new arrays/objects**

```jsx
function UserList({ users }) {
  // Create new array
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

### Anti-pattern 5: Passing Entire Objects When Only One Property is Needed

❌ **Bad**

```jsx
function App() {
  const user = {
    id: 1,
    name: 'Alice',
    email: 'alice@example.com',
    address: { /* large object */ },
    preferences: { /* large object */ },
    history: [ /* large array */ ]
  };
  
  return <UserName user={user} />;
}

function UserName({ user }) {
  return <span>{user.name}</span>;  // Only uses name!
}
```

**Problems:**
- Component re-renders when ANY property of `user` changes
- Unclear dependencies
- Harder to memoize

✅ **Good: Pass only what's needed**

```jsx
function App() {
  const user = { /* ... */ };
  
  return <UserName name={user.name} />;
}

function UserName({ name }) {
  return <span>{name}</span>;
}

// Now:
// - Clear dependencies
// - Only re-renders when name changes
// - Easy to memoize: React.memo(UserName)
```

---

## Advanced Props Patterns

### Pattern 1: Render Props

```jsx
function DataFetcher({ url, render }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  useEffect(() => {
    setLoading(true);
    fetch(url)
      .then(r => r.json())
      .then(data => {
        setData(data);
        setLoading(false);
      })
      .catch(err => {
        setError(err);
        setLoading(false);
      });
  }, [url]);
  
  return render({ data, loading, error });
}

// Usage:
<DataFetcher
  url="/api/users"
  render={({ data, loading, error }) => {
    if (loading) return <Spinner />;
    if (error) return <Error message={error.message} />;
    return <UserList users={data} />;
  }}
/>

// Or with children as function:
<DataFetcher url="/api/users">
  {({ data, loading, error }) => {
    if (loading) return <Spinner />;
    if (error) return <Error message={error.message} />;
    return <UserList users={data} />;
  }}
</DataFetcher>
```

---

### Pattern 2: Compound Components

```jsx
// Tabs.jsx
const TabsContext = React.createContext();

function Tabs({ children, defaultTab }) {
  const [activeTab, setActiveTab] = useState(defaultTab);
  
  return (
    <TabsContext.Provider value={{ activeTab, setActiveTab }}>
      <div className="tabs">{children}</div>
    </TabsContext.Provider>
  );
}

function TabList({ children }) {
  return <div className="tab-list">{children}</div>;
}

function Tab({ id, children }) {
  const { activeTab, setActiveTab } = useContext(TabsContext);
  const isActive = activeTab === id;
  
  return (
    <button
      className={isActive ? 'tab active' : 'tab'}
      onClick={() => setActiveTab(id)}
    >
      {children}
    </button>
  );
}

function TabPanel({ id, children }) {
  const { activeTab } = useContext(TabsContext);
  if (activeTab !== id) return null;
  
  return <div className="tab-panel">{children}</div>;
}

Tabs.List = TabList;
Tabs.Tab = Tab;
Tabs.Panel = TabPanel;

export default Tabs;

// Usage:
<Tabs defaultTab="profile">
  <Tabs.List>
    <Tabs.Tab id="profile">Profile</Tabs.Tab>
    <Tabs.Tab id="settings">Settings</Tabs.Tab>
    <Tabs.Tab id="billing">Billing</Tabs.Tab>
  </Tabs.List>
  
  <Tabs.Panel id="profile">
    <ProfileContent />
  </Tabs.Panel>
  <Tabs.Panel id="settings">
    <SettingsContent />
  </Tabs.Panel>
  <Tabs.Panel id="billing">
    <BillingContent />
  </Tabs.Panel>
</Tabs>
```

**Benefits:**
- Flexible, declarative API
- Shared state without props drilling
- Each sub-component is independent

---

### Pattern 3: Polymorphic Components (as prop)

```jsx
function Text({ as: Component = 'span', children, ...props }) {
  return <Component {...props}>{children}</Component>;
}

// Usage:
<Text>Default span</Text>
<Text as="p">Paragraph</Text>
<Text as="h1">Heading</Text>
<Text as="label">Label</Text>
<Text as={CustomComponent}>Custom</Text>

// TypeScript version:
interface TextProps<C extends React.ElementType> {
  as?: C;
  children: React.ReactNode;
}

function Text<C extends React.ElementType = 'span'>({
  as,
  children,
  ...props
}: TextProps<C> & React.ComponentPropsWithoutRef<C>) {
  const Component = as || 'span';
  return <Component {...props}>{children}</Component>;
}
```

---

## Props and Performance

### Problem: Props Cause Re-renders

```jsx
function Parent() {
  const [count, setCount] = useState(0);
  
  // 🚨 New object every render
  const user = { name: 'Alice', age: 30 };
  
  // 🚨 New function every render
  const handleClick = () => console.log('clicked');
  
  return (
    <div>
      <button onClick={() => setCount(count + 1)}>
        Count: {count}
      </button>
      {/* Child re-renders every time count changes, 
          even though user and handleClick logically haven't changed */}
      <ExpensiveChild user={user} onClick={handleClick} />
    </div>
  );
}

const ExpensiveChild = React.memo(function ExpensiveChild({ user, onClick }) {
  console.log('ExpensiveChild rendered');
  // Expensive computation
  return <div onClick={onClick}>{user.name}</div>;
});
```

**Why ExpensiveChild re-renders:**
- `user` object is recreated every Parent render (new reference)
- `handleClick` function is recreated every Parent render (new reference)
- React.memo does **shallow comparison** of props
- `user` reference changed → re-render
- `onClick` reference changed → re-render

---

### Solution: Stable References

```jsx
function Parent() {
  const [count, setCount] = useState(0);
  
  // ✅ Stable reference (same object every render)
  const user = useMemo(() => ({ name: 'Alice', age: 30 }), []);
  
  // ✅ Stable reference (same function every render)
  const handleClick = useCallback(() => {
    console.log('clicked');
  }, []);
  
  return (
    <div>
      <button onClick={() => setCount(count + 1)}>
        Count: {count}
      </button>
      {/* Now ExpensiveChild only re-renders when user or handleClick actually change */}
      <ExpensiveChild user={user} onClick={handleClick} />
    </div>
  );
}
```

**Key Insight**: React compares props by **reference equality** (===), not deep equality. Object and function props need `useMemo`/`useCallback` to prevent unnecessary re-renders of memoized children.

---

## Common Mistakes

### Mistake 1: Forgetting Props Are Read-Only

```jsx
function Counter({ count }) {
  // 🚨 ERROR: Cannot modify props
  count = count + 1;
  
  return <div>{count}</div>;
}

// ✅ Use state instead
function Counter({ initialCount }) {
  const [count, setCount] = useState(initialCount);
  
  return (
    <div>
      {count}
      <button onClick={() => setCount(count + 1)}>+</button>
    </div>
  );
}
```

---

### Mistake 2: Conditional Props

```jsx
// ❌ Bad: Passing undefined causes issues
<Button onClick={shouldHandle ? handleClick : undefined} />

// ✅ Good: Only pass prop when needed
{shouldHandle && <Button onClick={handleClick} />}

// Or provide no-op function
<Button onClick={shouldHandle ? handleClick : () => {}} />
```

---

### Mistake 3: Not Validating Prop Types

```jsx
// Without validation, runtime errors happen:
function UserCard({ user }) {
  return <div>{user.name}</div>;  // 💥 Error if user is null/undefined
}

// ✅ Always validate
function UserCard({ user }) {
  if (!user) return null;
  
  return <div>{user.name}</div>;
}

// ✅ Or use TypeScript
interface UserCardProps {
  user: User;  // Type system enforces
}
```

---

## Production Bugs

### Bug 1: Props Not Updating

```jsx
function UserProfile({ userId }) {
  const [user, setUser] = useState(null);
  
  useEffect(() => {
    fetchUser(userId).then(setUser);
  }, []); // 🚨 BUG: Empty deps - doesn't refetch when userId changes
  
  return <div>{user?.name}</div>;
}

// Fix:
useEffect(() => {
  fetchUser(userId).then(setUser);
}, [userId]); // ✅ Refetch when userId changes
```

**Real Impact**: User clicks different profile, sees old data. Very common bug.

---

### Bug 2: Object/Array Props Breaking Memoization

```jsx
function Parent() {
  return (
    <div>
      {/* 🚨 BUG: New array every render */}
      <List items={[1, 2, 3]} />
    </div>
  );
}

const List = React.memo(({ items }) => {
  console.log('List rendered');
  return <ul>{items.map(i => <li key={i}>{i}</li>)}</ul>;
});

// List re-renders every time Parent renders, 
// even though items logically hasn't changed

// Fix:
function Parent() {
  const items = useMemo(() => [1, 2, 3], []);
  return <List items={items} />;
}

// Or move outside component:
const ITEMS = [1, 2, 3];

function Parent() {
  return <List items={ITEMS} />;
}
```

---

### Bug 3: Props Callback with Stale Closure

```jsx
function Parent() {
  const [count, setCount] = useState(0);
  
  const handleClick = () => {
    console.log('Count:', count); // Stale closure
  };
  
  return (
    <div>
      <button onClick={() => setCount(count + 1)}>Increment</button>
      <Child onClick={handleClick} />
    </div>
  );
}

// If Child is memoized with useCallback on handleClick:
const handleClick = useCallback(() => {
  console.log('Count:', count); // Always logs 0
}, []); // Empty deps - captures initial count

// Fix:
const handleClick = useCallback(() => {
  console.log('Count:', count);
}, [count]); // Include count in deps
```

---

## Interview Questions

### Junior Level

**Q1: What are props in React?**

✅ **Strong Answer**:
"Props (properties) are inputs passed from a parent component to a child component. They're read-only and follow unidirectional data flow - data flows down from parent to child, never up.

Props can be any JavaScript value: strings, numbers, booleans, objects, arrays, functions, or even React components. They're how we compose components together and make them reusable.

In production, I use props to:
1. Pass data to components
2. Pass callbacks for child-to-parent communication
3. Configure component behavior
4. Implement composition via the children prop"

---

**Q2: How do props differ from state?**

✅ **Strong Answer**:
"Props and state serve different purposes:

**Props**:
- Passed from parent
- Immutable (read-only)
- Controlled by parent component
- Used for component configuration and data passing

**State**:
- Managed within the component
- Mutable (via setState/useState)
- Controlled by the component itself
- Used for interactive data that changes over time

A common pattern is 'controlled components' where parent passes current value as prop and callback to change it:
```jsx
<Input value={state} onChange={setState} />
```

The Input receives its value as prop, but parent manages the state."

---

### Mid Level

**Q3: Explain the concept of props drilling and how to avoid it.**

✅ **Strong Answer**:
"Props drilling is when you pass props through multiple layers of components just to get data to a deeply nested child.

Example: App → Dashboard → Sidebar → UserMenu, where UserMenu needs user data but intermediate components (Dashboard, Sidebar) don't.

Problems:
1. Components become coupled to data they don't use
2. Hard to refactor - changing prop structure affects many files
3. Reduces reusability - intermediate components can't be used without passing specific props

Solutions:

**1. Context API** (for truly global data like theme, auth):
```jsx
const UserContext = createContext();
// Provider at top
<UserContext.Provider value={user}>
  <App />
</UserContext.Provider>
// Consumer anywhere deep
const user = useContext(UserContext);
```

**2. Composition** (preferred for most cases):
```jsx
// Instead of passing user through Dashboard and Sidebar,
// pass the rendered UserMenu as children:
<Dashboard>
  <Sidebar>
    <UserMenu user={user} />
  </Sidebar>
</Dashboard>
```

**3. State management** (Redux, Zustand for complex state):
Allows any component to access state without passing through parents.

In production, I default to composition, use Context sparingly for global concerns, and reach for state management libraries only when complexity demands it."

---

**Q4: What happens when you mutate a prop?**

✅ **Strong Answer**:
"Mutating props violates React's principles and causes bugs:

If you do:
```jsx
function MyComponent({ users }) {
  users.push(newUser); // Mutation!
  return <div>{users.length}</div>;
}
```

What happens:
1. Parent's data is now corrupted
2. Parent won't re-render (reference didn't change)
3. Siblings using the same data see unexpected changes
4. React's reconciliation can break
5. Extremely hard to debug - data changes in unexpected places

React's philosophy is immutability. Always create new arrays/objects:
```jsx
const newUsers = [...users, newUser];
```

In production, I've seen bugs where a table component mutated its data array, causing filter/sort operations to corrupt the server cache. Took days to find because the mutation was far from where symptoms appeared."

---

### Senior Level

**Q5: Explain how prop changes affect React's rendering and reconciliation.**

✅ **Strong Answer**:
"When props change, React's reconciliation process:

1. **Shallow comparison**: React compares new props to old props using Object.is (basically ===)

2. **Reference equality for objects/arrays/functions**: 
   ```jsx
   { name: 'Alice' } !== { name: 'Alice' } // Different references
   ```
   This is why inline objects/functions cause re-renders even if values are identical.

3. **Render scheduling**: If any prop changed, component is marked for re-render

4. **Fiber tree update**: React creates work-in-progress fiber node

5. **Children re-render**: By default, all children re-render (unless memoized)

**Performance implications I've optimized:**

**Problem**: Dashboard with 50 widgets, each receiving `user` object prop. Updating user.name caused all 50 widgets to re-render.

**Solution**:
1. Memoized expensive widgets with React.memo
2. Used useMemo for user object to stabilize reference when content didn't change
3. Passed only needed properties (user.name) instead of entire user object
4. Result: 50 re-renders → 1 re-render

**Key insight**: Props are React's dirty-checking mechanism. Understanding reference equality is critical for performance optimization."

---

**Q6: Design a flexible, reusable Button component API using props.**

✅ **Strong Answer**:
"I'd design a Button with these principles:

1. **Extend native elements** (don't reinvent the wheel)
2. **Composition over configuration** (limit props)
3. **TypeScript for safety**

```tsx
interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger';
  size?: 'small' | 'medium' | 'large';
  loading?: boolean;
  icon?: React.ReactNode;
  fullWidth?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ 
    children, 
    variant = 'primary', 
    size = 'medium',
    loading = false,
    icon,
    fullWidth = false,
    disabled,
    className,
    ...props 
  }, ref) => {
    return (
      <button
        ref={ref}
        className={cn(
          'btn',
          `btn-${variant}`,
          `btn-${size}`,
          fullWidth && 'btn-fullWidth',
          className
        )}
        disabled={disabled || loading}
        {...props}
      >
        {loading && <Spinner />}
        {!loading && icon && <span className="btn-icon">{icon}</span>}
        {children}
      </button>
    );
  }
);
```

**Design decisions**:
- Extends HTMLButtonAttributes: Supports all native props (onClick, type, aria-*, etc.)
- Limited custom props: Only what's necessary for variants
- forwardRef: Allows parent to access DOM node
- Composition: Icon as ReactNode allows flexibility
- className override: Allows customization without breaking variants

For advanced cases, I'd use specialized components:
```tsx
<IconButton icon={<CheckIcon />}>Save</IconButton>
<LoadingButton loading={isSubmitting}>Submit</LoadingButton>
```

This API is flexible enough for 95% of use cases while staying simple."

---

## Practice Problems

### Problem 1: Fix Props Drilling

Refactor to eliminate props drilling:

```jsx
function App() {
  const theme = { color: 'blue', mode: 'dark' };
  const user = { name: 'Alice', role: 'admin' };
  
  return <Dashboard theme={theme} user={user} />;
}

function Dashboard({ theme, user }) {
  return (
    <div style={{ background: theme.color }}>
      <Sidebar theme={theme} user={user} />
      <MainContent theme={theme} />
    </div>
  );
}

function Sidebar({ theme, user }) {
  return (
    <aside style={{ background: theme.color }}>
      <Navigation theme={theme} />
      <UserProfile user={user} theme={theme} />
    </aside>
  );
}

function Navigation({ theme }) {
  return <nav style={{ color: theme.color }}>Nav</nav>;
}

function UserProfile({ user, theme }) {
  return (
    <div style={{ color: theme.color }}>
      {user.name}
    </div>
  );
}

function MainContent({ theme }) {
  return <main style={{ background: theme.color }}>Content</main>;
}
```

**Your task**: Use Context and Composition to eliminate props drilling.

---

### Problem 2: Optimize Performance

This component has performance issues. Optimize it:

```jsx
function ProductList({ category }) {
  const [products, setProducts] = useState([]);
  
  useEffect(() => {
    fetchProducts(category).then(setProducts);
  }, [category]);
  
  const handleAddToCart = (productId) => {
    addToCart(productId);
  };
  
  return (
    <div>
      {products.map(product => (
        <ProductCard
          key={product.id}
          product={product}
          onAddToCart={handleAddToCart}
        />
      ))}
    </div>
  );
}

const ProductCard = React.memo(({ product, onAddToCart }) => {
  console.log('ProductCard rendered:', product.name);
  return (
    <div>
      <h3>{product.name}</h3>
      <p>${product.price}</p>
      <button onClick={() => onAddToCart(product.id)}>
        Add to Cart
      </button>
    </div>
  );
});
```

**Problem**: All ProductCard components re-render when you add any item to cart. Fix it.

---

### Problem 3: TypeScript Props Design

Create TypeScript interfaces for this component hierarchy:

```jsx
// Create proper TypeScript types for these components
function DataTable({ columns, data, onSort, onRowClick }) {
  // columns: array of { key, label, sortable? }
  // data: array of objects
  // onSort: function (columnKey, direction) => void
  // onRowClick: function (row) => void
}

function TableColumn({ column, sortable, onSort }) {
  // column: { key, label }
  // sortable: boolean
  // onSort: callback
}

function TableRow({ row, columns, onClick }) {
  // row: object
  // columns: array of column configs
  // onClick: callback
}
```

---

## Summary

✅ **Props are immutable inputs** that trigger re-renders when references change  
✅ **Use TypeScript** for type safety (PropTypes are legacy)  
✅ **Avoid props drilling** with composition or Context  
✅ **Don't mutate props** - always create new objects/arrays  
✅ **Use destructuring** for cleaner code  
✅ **Limit props count** - too many props indicates poor design  
✅ **Stabilize object/function props** with useMemo/useCallback for memoized children  
✅ **Pass only what's needed** instead of entire objects  

---

## Next Chapter

Continue to [Chapter 3: State - The Heart of React](./03-state.md)

---

**Chapter 2 Complete** ✅  
You now understand props at a production engineer level.
