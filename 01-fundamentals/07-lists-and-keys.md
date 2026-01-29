# Chapter 7: Lists, Keys & Reconciliation

> "Keys are not just to silence warnings. Understanding keys means understanding React's diffing algorithm."

---

## Table of Contents
- [What Are Keys Really?](#what-are-keys-really)
- [React's Reconciliation Algorithm](#reacts-reconciliation-algorithm)
- [Why Keys Matter](#why-keys-matter)
- [Choosing Good Keys](#choosing-good-keys)
- [Common Key Mistakes](#common-key-mistakes)
- [Rare Production Bugs](#rare-production-bugs)
- [Keys and Component State](#keys-and-component-state)
- [Advanced Key Patterns](#advanced-key-patterns)
- [Performance Implications](#performance-implications)
- [Interview Questions](#interview-questions)
- [Practice Problems](#practice-problems)

---

## What Are Keys Really?

### Academic Answer (Junior)
"Keys help React identify which items have changed in a list."

### Production Answer (Senior)

**Keys are:**
1. **React's hint for identity** across renders
2. **How React preserves component state** when list changes
3. **Critical for performance** in dynamic lists
4. **Not just for arrays** - any set of siblings needs unique keys

**Critical Insight**: Keys tell React "this element in the new tree corresponds to this element in the old tree." Without this hint, React assumes position-based matching, which causes bugs.

---

## React's Reconciliation Algorithm

### How React Diffs Elements

When you re-render a list, React needs to figure out what changed:

```jsx
// First render
<ul>
  <li>Apple</li>
  <li>Banana</li>
  <li>Cherry</li>
</ul>

// Second render (removed Banana)
<ul>
  <li>Apple</li>
  <li>Cherry</li>
</ul>
```

**Without keys**, React uses **index-based matching**:
```
Old[0] <li>Apple</li>   → New[0] <li>Apple</li>   ✅ Match, no change
Old[1] <li>Banana</li>  → New[1] <li>Cherry</li>  ❌ Different, update content
Old[2] <li>Cherry</li>  → New[2] doesn't exist    ❌ Remove element
```

Result: React **updates** Banana to Cherry, then **removes** the last element. Wasteful!

**With keys**, React uses **key-based matching**:
```
Old: Apple(key:1), Banana(key:2), Cherry(key:3)
New: Apple(key:1), Cherry(key:3)

Match by key:
- Apple(1) exists in both → Keep
- Banana(2) only in old → Remove
- Cherry(3) exists in both → Keep

Result: React removes Banana only. Optimal!
```

---

### The Diffing Algorithm

React's reconciliation follows these rules:

**1. Different element types → Full replacement**
```jsx
// Old
<div>Content</div>

// New
<span>Content</span>

// React: Destroy <div>, create <span>
// Result: Component state lost
```

**2. Same type, different props → Update**
```jsx
// Old
<div className="old">Content</div>

// New
<div className="new">Content</div>

// React: Keep element, update className
// Result: Component state preserved
```

**3. Lists without keys → Index-based matching**
```jsx
// Old
[<li>A</li>, <li>B</li>, <li>C</li>]

// New (removed first)
[<li>B</li>, <li>C</li>]

// React matches by index:
// [0]: A → B (update)
// [1]: B → C (update)
// [2]: C → none (remove)

// Result: Updates all elements!
```

**4. Lists with keys → Key-based matching**
```jsx
// Old
[<li key="a">A</li>, <li key="b">B</li>, <li key="c">C</li>]

// New (removed first)
[<li key="b">B</li>, <li key="c">C</li>]

// React matches by key:
// key="a": exists in old, not in new → Remove
// key="b": exists in both → Keep
// key="c": exists in both → Keep

// Result: Only removes A
```

---

## Why Keys Matter

### Problem 1: Lost Component State

```jsx
function TodoList() {
  const [todos, setTodos] = useState([
    { id: 1, text: 'Learn React' },
    { id: 2, text: 'Build app' },
    { id: 3, text: 'Deploy' }
  ]);
  
  return (
    <ul>
      {todos.map((todo, index) => (
        // ❌ Using index as key
        <TodoItem key={index} todo={todo} />
      ))}
    </ul>
  );
}

function TodoItem({ todo }) {
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(todo.text);
  
  return (
    <li>
      {editing ? (
        <input value={text} onChange={e => setText(e.target.value)} />
      ) : (
        <span onClick={() => setEditing(true)}>{text}</span>
      )}
    </li>
  );
}
```

**Bug scenario:**
1. User clicks "Learn React" (index 0), enters edit mode
2. User deletes "Learn React" from list
3. List re-renders: `["Build app", "Deploy"]`
4. React sees index 0 still exists, reuses TodoItem component
5. **Component state (editing=true, text="Learn React") persists**
6. User now sees "Build app" in edit mode with old text!

**Why**: React matched by index. Index 0 existed before and after, so React thought it was the same component.

---

### Problem 2: Incorrect Re-renders

```jsx
// ❌ Bad: index as key
{items.map((item, index) => (
  <ExpensiveComponent key={index} data={item} />
))}

// User removes first item
// Before: [A(0), B(1), C(2)]
// After:  [B(0), C(1)]

// React's logic with index keys:
// Index 0: A → B (different data, re-render)
// Index 1: B → C (different data, re-render)
// Index 2: C → none (unmount)

// Result: Re-renders all components + unmounts last one
// Expensive if ExpensiveComponent is slow

// ✅ Good: stable keys
{items.map(item => (
  <ExpensiveComponent key={item.id} data={item} />
))}

// React's logic with stable keys:
// Key A: exists in old, not in new → Unmount A
// Key B: exists in both → Keep (no re-render)
// Key C: exists in both → Keep (no re-render)

// Result: Only unmounts A
```

---

## Choosing Good Keys

### ✅ Good Key Sources

#### 1. Database IDs (Best)

```jsx
// Items from API with unique IDs
const users = [
  { id: 1, name: 'Alice' },
  { id: 2, name: 'Bob' },
  { id: 3, name: 'Charlie' }
];

{users.map(user => (
  <UserCard key={user.id} user={user} />
))}
```

**Why perfect:**
- Stable across renders
- Unique
- Persistent across operations (add, remove, reorder)

---

#### 2. Unique Content Hashes

```jsx
// When items don't have IDs but content is unique
const tags = ['react', 'javascript', 'css'];

{tags.map(tag => (
  <Tag key={tag} name={tag} />
))}
// Safe if tags are unique
```

**Caution**: Only if content is guaranteed unique. If duplicates possible, this breaks.

---

#### 3. Client-Generated IDs

```jsx
// For user-created items without server IDs yet
import { nanoid } from 'nanoid';

function TodoApp() {
  const [todos, setTodos] = useState([]);
  
  const addTodo = (text) => {
    const newTodo = {
      id: nanoid(), // Generate unique ID
      text,
      done: false
    };
    setTodos([...todos, newTodo]);
  };
  
  return (
    <ul>
      {todos.map(todo => (
        <TodoItem key={todo.id} todo={todo} />
      ))}
    </ul>
  );
}
```

**Libraries:**
- `nanoid` - Small, fast
- `uuid` - Standard, larger
- `Date.now()` - OK if items created at different times

---

### ❌ Bad Key Sources

#### 1. Array Index (Most Common Mistake)

```jsx
// ❌ BAD
{items.map((item, index) => (
  <Component key={index} data={item} />
))}
```

**Only OK if:**
- List never reorders
- Items never added/removed from middle or start
- Items don't have state
- It's truly a static list

**Example where index is OK:**
```jsx
// Static list that never changes
const NAVIGATION = ['Home', 'About', 'Contact'];

{NAVIGATION.map((item, index) => (
  <NavLink key={index} to={item} />
))}
```

---

#### 2. Random Values

```jsx
// ❌ TERRIBLE
{items.map(item => (
  <Component key={Math.random()} data={item} />
))}

// New key every render!
// React sees "new" component, destroys old one, creates new one
// Component state lost, performance destroyed
```

---

#### 3. Concatenating Index with Data

```jsx
// ❌ BAD (still has index problems)
{items.map((item, index) => (
  <Component key={`${index}-${item.id}`} data={item} />
))}
// If item is removed from middle, index changes for all following items
```

---

## Common Key Mistakes

### Mistake 1: Keys Not Unique Among Siblings

```jsx
// ❌ Duplicate keys
const items = [
  { id: 1, name: 'Apple' },
  { id: 2, name: 'Banana' },
  { id: 1, name: 'Cherry' } // Duplicate ID!
];

{items.map(item => (
  <Item key={item.id} data={item} /> // key 1 used twice!
))}

// React warning: "Encountered two children with the same key"
// React can't tell which is which
```

**Fix**: Ensure IDs are unique
```jsx
// Add index to guarantee uniqueness (last resort)
{items.map((item, index) => (
  <Item key={`${item.id}-${index}`} data={item} />
))}

// Better: Fix data source to have unique IDs
```

---

### Mistake 2: Changing Keys Between Renders

```jsx
function TodoList() {
  const [todos, setTodos] = useState([]);
  
  // ❌ BAD: Generates new key every render
  return (
    <ul>
      {todos.map(todo => (
        <TodoItem key={nanoid()} todo={todo} />
      ))}
    </ul>
  );
}

// Every render creates new keys
// React destroys all components, creates new ones
// All state lost!
```

**Fix**: Generate keys when creating items, not when rendering
```jsx
const addTodo = (text) => {
  setTodos([
    ...todos,
    { id: nanoid(), text } // Generate key here, store it
  ]);
};

return (
  <ul>
    {todos.map(todo => (
      <TodoItem key={todo.id} todo={todo} />
    ))}
  </ul>
);
```

---

### Mistake 3: Using Index When List Can Reorder

```jsx
function DraggableList() {
  const [items, setItems] = useState(['A', 'B', 'C']);
  
  const handleDrag = (fromIndex, toIndex) => {
    const newItems = [...items];
    const [moved] = newItems.splice(fromIndex, 1);
    newItems.splice(toIndex, 0, moved);
    setItems(newItems);
  };
  
  return (
    <ul>
      {items.map((item, index) => (
        // ❌ BAD: Index changes when reordering
        <DraggableItem key={index} item={item} />
      ))}
    </ul>
  );
}

// User drags A to position 2: ['B', 'C', 'A']
// Index keys: [0, 1, 2] → [0, 1, 2]
// React sees no key changes, but items changed position
// Updates content of all three components instead of reordering DOM
```

**Fix**: Use stable IDs
```jsx
const [items, setItems] = useState([
  { id: 1, text: 'A' },
  { id: 2, text: 'B' },
  { id: 3, text: 'C' }
]);

{items.map(item => (
  <DraggableItem key={item.id} item={item} />
))}

// User drags: [id:2, id:3, id:1]
// React sees key changes, reorders DOM elements
// No unnecessary re-renders
```

---

## Rare Production Bugs

### Bug 1: Input Focus Lost on Reorder

```jsx
// User typing in search box
// List filters and reorders while typing
// Focus jumps to different input

function SearchableList() {
  const [query, setQuery] = useState('');
  const [items] = useState([...largeItemList]);
  
  const filtered = items.filter(item =>
    item.name.includes(query)
  );
  
  return (
    <div>
      <input 
        value={query}
        onChange={e => setQuery(e.target.value)}
      />
      <ul>
        {filtered.map((item, index) => (
          // ❌ Using index - indices change when filtering
          <li key={index}>
            <input defaultValue={item.name} />
          </li>
        ))}
      </ul>
    </div>
  );
}

// User types 'a'
// List filters: indices [0,1,2] → [0,1]
// React reuses index 0 for different item
// Input focus jumps!
```

**Fix**: Use stable keys
```jsx
{filtered.map(item => (
  <li key={item.id}>
    <input defaultValue={item.name} />
  </li>
))}
```

---

### Bug 2: Animation Glitches

```jsx
function AnimatedList({ items }) {
  return (
    <ul>
      {items.map((item, index) => (
        // ❌ Index key causes wrong items to animate
        <motion.li
          key={index}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          {item.name}
        </motion.li>
      ))}
    </ul>
  );
}

// Remove first item: ['A', 'B', 'C'] → ['B', 'C']
// Index keys: [0, 1, 2] → [0, 1]
// React thinks:
// - Index 0: A → B (update, no animation)
// - Index 1: B → C (update, no animation)
// - Index 2: removed (exit animation)
// Result: C animates out instead of A!
```

**Fix**: Stable keys ensure correct item animates
```jsx
{items.map(item => (
  <motion.li key={item.id} /* ... */>
    {item.name}
  </motion.li>
))}
```

---

### Bug 3: Stale Data in Form Inputs

```jsx
function UserForms({ users }) {
  return (
    <div>
      {users.map((user, index) => (
        <UserForm key={index} user={user} />
      ))}
    </div>
  );
}

function UserForm({ user }) {
  const [name, setName] = useState(user.name);
  const [email, setEmail] = useState(user.email);
  
  return (
    <form>
      <input value={name} onChange={e => setName(e.target.value)} />
      <input value={email} onChange={e => setEmail(e.target.value)} />
    </form>
  );
}

// User edits form for user at index 1
// List updates, user at index 1 is now different person
// Form still shows old edited data because component was reused!
```

**Fix**: Unique keys per user
```jsx
{users.map(user => (
  <UserForm key={user.id} user={user} />
))}
// Each user has their own component instance
```

---

## Keys and Component State

### How Keys Affect State

```jsx
function Counter({ id }) {
  const [count, setCount] = useState(0);
  
  return (
    <div>
      <p>ID: {id}, Count: {count}</p>
      <button onClick={() => setCount(count + 1)}>+</button>
    </div>
  );
}

function App() {
  const [items, setItems] = useState([
    { id: 1 },
    { id: 2 },
    { id: 3 }
  ]);
  
  return (
    <div>
      {items.map(item => (
        <Counter key={item.id} id={item.id} />
      ))}
    </div>
  );
}
```

**Behavior:**
- User increments count for id=2 to 5
- Items reorder: `[{id:2}, {id:1}, {id:3}]`
- Counter for id=2 **keeps** count=5 (state preserved)
- Because key stayed the same (item.id)

**Without stable keys:**
```jsx
{items.map((item, index) => (
  <Counter key={index} id={item.id} />
))}
// Reorder: id=2 moves from index 1 to index 0
// React thinks index 0 is "the same component"
// Shows count from old index 0 (id=1)
// State stuck with wrong component!
```

---

### Using Keys to Reset State

```jsx
function UserProfile({ userId }) {
  const [data, setData] = useState(null);
  
  useEffect(() => {
    fetchUser(userId).then(setData);
  }, [userId]);
  
  return <div>{data?.name}</div>;
}

// Parent
function App() {
  const [userId, setUserId] = useState(1);
  
  return (
    <div>
      <button onClick={() => setUserId(2)}>Switch User</button>
      {/* Component instance persists, useEffect runs */}
      <UserProfile userId={userId} />
      
      {/* vs forcing new instance with key */}
      <UserProfile key={userId} userId={userId} />
      {/* When userId changes, React unmounts old UserProfile, mounts new one */}
      {/* All state reset automatically */}
    </div>
  );
}
```

**When to use key to reset:**
- Form components (reset inputs when editing different item)
- Components with complex state that should reset
- Avoiding complex cleanup logic

---

## Advanced Key Patterns

### Pattern 1: Nested Lists

```jsx
function NestedList({ categories }) {
  return (
    <div>
      {categories.map(category => (
        <div key={category.id}>
          <h2>{category.name}</h2>
          <ul>
            {category.items.map(item => (
              // ✅ Key unique among siblings (within this category)
              <li key={item.id}>{item.name}</li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}
```

**Important**: Keys only need to be unique among siblings, not globally.

---

### Pattern 2: Dynamic Component Types with Keys

```jsx
function DynamicList({ items }) {
  return (
    <div>
      {items.map(item => {
        if (item.type === 'image') {
          return <ImageItem key={item.id} data={item} />;
        }
        if (item.type === 'video') {
          return <VideoItem key={item.id} data={item} />;
        }
        return <TextItem key={item.id} data={item} />;
      })}
    </div>
  );
}

// If item type changes, component is replaced (because type changed)
// If type stays same, component is preserved (because key stayed same)
```

---

### Pattern 3: Fragment Keys

```jsx
function Table({ rows }) {
  return (
    <table>
      <tbody>
        {rows.map(row => (
          // Fragment needs key when in list
          <React.Fragment key={row.id}>
            <tr>
              <td>{row.name}</td>
            </tr>
            <tr>
              <td>{row.details}</td>
            </tr>
          </React.Fragment>
        ))}
      </tbody>
    </table>
  );
}

// Short syntax <></> doesn't support keys, must use <React.Fragment>
```

---

## Performance Implications

### Keys and Re-renders

```jsx
// 10,000 item list
const LargeList = ({ items }) => {
  return (
    <ul>
      {items.map((item, index) => (
        <ExpensiveItem key={index} data={item} />
      ))}
    </ul>
  );
};

// User removes first item
// With index keys: Re-renders 9,999 components (all except last)
// With stable keys: Unmounts 1 component (first one)

// Performance difference:
// Index keys: ~500ms
// Stable keys: ~5ms
// 100x improvement!
```

---

### Virtual Scrolling with Keys

```jsx
import { FixedSizeList } from 'react-window';

function VirtualList({ items }) {
  return (
    <FixedSizeList
      height={600}
      itemCount={items.length}
      itemSize={50}
      itemKey={(index) => items[index].id} // Custom key getter
    >
      {({ index, style }) => (
        <div style={style}>
          {items[index].name}
        </div>
      )}
    </FixedSizeList>
  );
}

// Stable keys critical for virtual scrolling
// Items render/unrender as user scrolls
// Wrong keys = items jump around
```

---

## Interview Questions

### Junior Level

**Q1: Why do we need keys in React lists?**

✅ **Strong Answer**:
"Keys help React identify which items in a list have changed, been added, or removed. They're essential for React's reconciliation algorithm to work efficiently.

Without keys, React uses index-based matching. When you remove the first item from a list, React thinks:
- Index 0: Update to what was index 1
- Index 1: Update to what was index 2  
- Last index: Remove

This causes unnecessary re-renders and can break component state.

With keys, React matches elements by key, not position:
```jsx
// Old: [key:a, key:b, key:c]
// New: [key:b, key:c]
// React: Remove key:a, keep key:b and key:c
```

Only the removed item updates, the rest stay unchanged.

In production, I always use stable, unique keys like database IDs. Using array index as key is only safe if the list is truly static and never reorders."

---

**Q2: What makes a good key?**

✅ **Strong Answer**:
"A good key is:

**1. Unique among siblings**
```jsx
{users.map(user => <User key={user.id} />)}
```
Each user.id must be unique in this list.

**2. Stable across renders**
```jsx
// ❌ Bad - changes every render
key={Math.random()}

// ✅ Good - same key for same item
key={item.id}
```

**3. Doesn't change when list reorders**
```jsx
// ❌ Bad - index changes when sorting
key={index}

// ✅ Good - ID stays with item
key={item.id}
```

**Best key sources:**
1. Database IDs (best)
2. Unique content (if guaranteed unique)
3. Client-generated IDs (nanoid, uuid)

**Avoid:**
- Array index (unless list never changes)
- Random values
- Non-unique values

In production, I've seen bugs where using index as key caused form inputs to show wrong data after reordering. Always use stable IDs when possible."

---

### Mid Level

**Q3: What happens when you use array index as key and the list reorders?**

✅ **Strong Answer**:
"Using index as key causes React to match elements by position, not identity. When the list reorders, this leads to bugs.

**Example:**
```jsx
const [items, setItems] = useState([
  { id: 1, name: 'Alice' },
  { id: 2, name: 'Bob' },
  { id: 3, name: 'Charlie' }
]);

{items.map((item, index) => (
  <UserComponent key={index} user={item} />
))}
```

**Scenario**: User reverses the list to ['Charlie', 'Bob', 'Alice']

**React's logic with index keys:**
- Index 0: Alice → Charlie (React sees same key, thinks same component, updates props)
- Index 1: Bob → Bob (no change)
- Index 2: Charlie → Alice (updates props)

**Problem**: React *reuses* component instances and just changes their props. But if UserComponent has internal state:

```jsx
function UserComponent({ user }) {
  const [liked, setLiked] = useState(false);
  return <div>{user.name} {liked && '❤️'}</div>;
}
```

If Alice was liked before reversal:
- Index 0 had liked=true for Alice
- After reversal, index 0 is now Charlie
- Charlie shows as liked (wrong!)

**Why**: React reused the component instance at index 0. The state stayed, but props changed.

**With stable keys:**
```jsx
{items.map(item => (
  <UserComponent key={item.id} user={item} />
))}
```

React matches by ID:
- ID 1 (Alice) moves from position 0 to position 2
- React *moves* the DOM node and component instance
- State travels with the component

Alice stays liked, regardless of position.

I've debugged production issues where drag-and-drop lists had this exact bug - items appeared to swap properties after reordering because index keys confused React's reconciliation."

---

### Senior Level

**Q4: Explain React's reconciliation algorithm and how keys optimize it.**

✅ **Strong Answer**:
"React's reconciliation is the process of comparing the new virtual DOM tree with the previous one to determine minimal DOM updates.

**Algorithm (simplified):**

**Without keys** (O(n) heuristic):
```
For each child position:
  Compare old[position] with new[position]
  If same type: Update props
  If different type: Replace
```

This is fast (O(n)) but breaks with lists:
```jsx
Old: [A, B, C]
New: [X, A, B, C] // Added X at start

Position-based matching:
0: A → X (update)
1: B → A (update)
2: C → B (update)
3: none → C (insert)

Result: Updates all existing items + inserts one
```

**With keys** (still O(n)):
```
Build hash map of old elements by key: { A: elem, B: elem, C: elem }
For each new element:
  If key exists in map: Reuse element
  If key doesn't exist: Create new
Mark unused old elements for removal
```

```jsx
Old: [A, B, C]
New: [X, A, B, C]

Key-based matching:
- X: new key → Create
- A: exists → Reuse
- B: exists → Reuse
- C: exists → Reuse

Result: Creates only X, reuses A/B/C
```

**Performance difference:**
- Without keys: O(n) updates + comparisons
- With keys: O(n) hash lookups, minimal updates

**Real production impact:**

I optimized a data table with 5,000 rows. When sorting:
- **With index keys**: 2,500ms (every row updated)
- **With ID keys**: 50ms (only reordered, no updates)
- **50x improvement**

The key insight: Keys transform reconciliation from 'update everything in new positions' to 'reorder existing elements'. The DOM moves are cheap, re-renders are expensive.

**Implementation detail**: React uses a hash map of keys (linked list in Fiber), making lookup O(1). This is why keys must be strings or numbers - they're hash keys."

---

**Q5: When would you intentionally change a component's key to force re-mounting?**

✅ **Strong Answer**:
"Changing a component's key forces React to unmount the old instance and mount a new one. This is useful when you want to completely reset component state.

**Use cases:**

**1. Form reset when editing different items**
```jsx
function EditUserForm({ userId }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  
  // Complex logic to sync with user data...
  
  return <form>...</form>;
}

// Parent
<EditUserForm key={userId} userId={userId} />

// When userId changes, old form unmounts, new form mounts
// All state automatically resets - no manual cleanup needed
```

**2. Reinitializing expensive components**
```jsx
<VideoPlayer key={videoId} videoId={videoId} />
// New video = new player instance
// Avoids complex cleanup of previous video
```

**3. Resetting animations**
```jsx
<AnimatedComponent key={animationTrigger} />
// Change key to restart animation from scratch
```

**4. Third-party components without proper cleanup**
```jsx
<ThirdPartyChart key={dataHash} data={data} />
// Library doesn't handle data updates well
// Force remount by changing key when data changes significantly
```

**Trade-offs:**

**Pros:**
- Simple - no complex useEffect cleanup
- Guaranteed fresh state
- Works with any component (even black boxes)

**Cons:**
- More expensive than updating (unmount + mount)
- Loses all state, even things you might want to keep
- Can cause visual flash (component removed then added)

**Example from production:**

We had a complex data visualization library (D3 wrapper) that had memory leaks when updating data. Instead of fixing the library:

```jsx
// Generate stable hash of data
const dataHash = useMemo(
  () => JSON.stringify(data),
  [data]
);

<Visualization key={dataHash} data={data} />
```

Every data change remounted the component, avoiding leaks. Trade-off: slight performance hit, but much simpler than debugging the library.

**Rule**: Use key resets when cleanup is complex or component doesn't handle updates well. Otherwise, let React update naturally."

---

## Practice Problems

### Problem 1: Fix the Bugs

This code has key-related bugs. Find and fix them:

```jsx
function TodoApp() {
  const [todos, setTodos] = useState([
    { id: 1, text: 'Learn React', done: false },
    { id: 2, text: 'Build app', done: false }
  ]);
  
  const addTodo = (text) => {
    setTodos([...todos, { id: Date.now(), text, done: false }]);
  };
  
  const removeTodo = (id) => {
    setTodos(todos.filter(t => t.id !== id));
  };
  
  return (
    <div>
      <ul>
        {todos.map((todo, index) => (
          <TodoItem 
            key={index}
            todo={todo}
            onRemove={() => removeTodo(todo.id)}
          />
        ))}
      </ul>
      <button onClick={() => addTodo('New todo')}>Add</button>
    </div>
  );
}

function TodoItem({ todo, onRemove }) {
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(todo.text);
  
  return (
    <li>
      {editing ? (
        <input value={text} onChange={e => setText(e.target.value)} />
      ) : (
        <span>{todo.text}</span>
      )}
      <button onClick={() => setEditing(!editing)}>Edit</button>
      <button onClick={onRemove}>Remove</button>
    </li>
  );
}
```

**Bugs to find:**
1. What happens when you edit the first todo, then delete it?
2. What happens when you add multiple todos quickly?

---

### Problem 2: Choose Best Keys

For each scenario, choose the best key:

```jsx
// Scenario A: Static navigation
const NAV_ITEMS = ['Home', 'About', 'Contact'];
{NAV_ITEMS.map((item, index) => (
  <NavLink key={???} to={item} />
))}

// Scenario B: User-generated tags
const [tags, setTags] = useState(['react', 'javascript']);
const addTag = (tag) => setTags([...tags, tag]);
{tags.map((tag, index) => (
  <Tag key={???} name={tag} />
))}

// Scenario C: API data
const users = [
  { id: 1, name: 'Alice', email: 'alice@example.com' },
  { id: 2, name: 'Bob', email: 'bob@example.com' }
];
{users.map(user => (
  <UserCard key={???} user={user} />
))}

// Scenario D: Dynamic form fields
const [fields, setFields] = useState([
  { id: nanoid(), label: 'Name', value: '' }
]);
const addField = () => setFields([...fields, { id: nanoid(), label: '', value: '' }]);
{fields.map(field => (
  <FormField key={???} field={field} />
))}
```

---

## Summary

✅ **Keys help React identify elements** across renders  
✅ **Use stable, unique IDs** from data (database IDs best)  
✅ **Avoid array index** unless list is truly static  
✅ **Never use random values** as keys  
✅ **Keys preserve component state** when list changes  
✅ **Wrong keys cause bugs**: lost state, wrong data, animation glitches  
✅ **Keys only need to be unique among siblings**, not globally  
✅ **Changing key forces remount** - useful for resetting state  
✅ **Stable keys = better performance** (less re-rendering)  

---

## Next Chapter

Continue to [Chapter 8: Class Component Lifecycle](../02-lifecycle-and-hooks/08-lifecycle.md)

---

**Chapter 7 Complete** ✅  
You now understand lists and keys at a production engineer level.
