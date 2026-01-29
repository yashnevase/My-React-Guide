# Chapter 4: JSX Internals & Compilation

> "JSX is not HTML. Understanding what JSX really is makes you a better React developer."

---

## Table of Contents
- [What Is JSX Really?](#what-is-jsx-really)
- [JSX Compilation Process](#jsx-compilation-process)
- [JSX vs HTML Differences](#jsx-vs-html-differences)
- [JSX Under the Hood](#jsx-under-the-hood)
- [JSX Best Practices](#jsx-best-practices)
- [Common JSX Mistakes](#common-jsx-mistakes)
- [JSX Performance Implications](#jsx-performance-implications)
- [JSX Advanced Patterns](#jsx-advanced-patterns)
- [Interview Questions](#interview-questions)
- [Practice Problems](#practice-problems)

---

## What Is JSX Really?

### Academic Answer (Junior)
"JSX is HTML in JavaScript."

### Production Answer (Senior)

**JSX is:**
1. **Syntactic sugar** for `React.createElement()` calls
2. **Not HTML** - it's JavaScript with XML-like syntax
3. **Compiled at build time** by Babel or TypeScript
4. **Type-checked** (with TypeScript or Flow)
5. **Optional** - you can write React without JSX

**Critical Insight**: JSX is not a template language. It's JavaScript. Everything in JSX curly braces `{}` is evaluated as JavaScript expressions.

---

## JSX Compilation Process

### Before Compilation

```jsx
function Greeting({ name }) {
  return (
    <div className="greeting">
      <h1>Hello, {name}!</h1>
      <p>Welcome back.</p>
    </div>
  );
}
```

### After Compilation (Classic Runtime - React 17 and earlier)

```js
function Greeting({ name }) {
  return React.createElement(
    'div',
    { className: 'greeting' },
    React.createElement('h1', null, 'Hello, ', name, '!'),
    React.createElement('p', null, 'Welcome back.')
  );
}
```

### After Compilation (New JSX Transform - React 17+)

```js
import { jsx as _jsx, jsxs as _jsxs } from 'react/jsx-runtime';

function Greeting({ name }) {
  return _jsxs('div', {
    className: 'greeting',
    children: [
      _jsxs('h1', { children: ['Hello, ', name, '!'] }),
      _jsx('p', { children: 'Welcome back.' })
    ]
  });
}
```

**Key difference**: New transform doesn't require `React` in scope.

---

## JSX vs HTML Differences

### 1. Attribute Names (camelCase)

```jsx
// ❌ HTML attributes don't work
<div class="container" onclick="handleClick()">
<label for="email">

// ✅ JSX uses camelCase
<div className="container" onClick={handleClick}>
<label htmlFor="email">
```

**Why**: `class` and `for` are JavaScript reserved words.

---

### 2. Style Attribute

```jsx
// ❌ HTML-style strings don't work
<div style="color: red; font-size: 16px">

// ✅ JSX uses objects
<div style={{ color: 'red', fontSize: 16 }}>
<div style={{ color: 'red', fontSize: '16px' }}>
```

**CSS properties are camelCased**: `font-size` → `fontSize`, `background-color` → `backgroundColor`

---

### 3. Self-Closing Tags

```jsx
// ❌ HTML allows unclosed tags
<img src="photo.jpg">
<input type="text">
<br>

// ✅ JSX requires self-closing
<img src="photo.jpg" />
<input type="text" />
<br />
```

---

### 4. Boolean Attributes

```jsx
// ❌ HTML syntax
<input disabled>
<input disabled="disabled">

// ✅ JSX explicit booleans
<input disabled={true} />
<input disabled />  // Shorthand for true
<input disabled={false} />  // Explicitly false
```

---

### 5. Comments

```jsx
// ❌ HTML comments don't work
<!-- This is a comment -->

// ✅ JSX uses JavaScript comments
{/* This is a JSX comment */}

// Or regular JS comments outside JSX
// This is a JS comment
const element = <div>Hello</div>;
```

---

### 6. Reserved Words

```jsx
// ❌ Reserved words
<div class="container">
<label for="input">

// ✅ JSX alternatives
<div className="container">
<label htmlFor="input">
```

**Common mappings:**
- `class` → `className`
- `for` → `htmlFor`
- `tabindex` → `tabIndex`
- `readonly` → `readOnly`

---

## JSX Under the Hood

### React.createElement Signature

```js
React.createElement(
  type,        // 'div' | Component | Fragment
  props,       // { className: 'foo', onClick: handler } | null
  ...children  // child1, child2, child3...
)
```

### Example Transformations

```jsx
// JSX
<div>Hello</div>

// Becomes
React.createElement('div', null, 'Hello')

// Returns
{
  type: 'div',
  props: { children: 'Hello' },
  key: null,
  ref: null,
  $$typeof: Symbol.for('react.element')
}
```

---

```jsx
// JSX with props
<Button variant="primary" onClick={handleClick}>
  Click me
</Button>

// Becomes
React.createElement(
  Button,
  { variant: 'primary', onClick: handleClick },
  'Click me'
)

// Returns
{
  type: Button,  // Function or class reference
  props: {
    variant: 'primary',
    onClick: handleClick,
    children: 'Click me'
  },
  key: null,
  ref: null,
  $$typeof: Symbol.for('react.element')
}
```

---

### Multiple Children

```jsx
// JSX
<div>
  <h1>Title</h1>
  <p>Paragraph</p>
</div>

// Becomes
React.createElement(
  'div',
  null,
  React.createElement('h1', null, 'Title'),
  React.createElement('p', null, 'Paragraph')
)

// Children as array in props
{
  type: 'div',
  props: {
    children: [
      { type: 'h1', props: { children: 'Title' } },
      { type: 'p', props: { children: 'Paragraph' } }
    ]
  }
}
```

---

## JSX Best Practices

### 1. Conditional Rendering

```jsx
// ✅ Logical AND for conditional render
{isLoggedIn && <UserMenu />}

// ✅ Ternary for if-else
{isLoggedIn ? <UserMenu /> : <LoginButton />}

// ❌ Don't use falsy numbers (renders "0")
{count && <div>Count: {count}</div>}
// If count is 0, renders "0" instead of nothing!

// ✅ Explicit boolean
{count > 0 && <div>Count: {count}</div>}
{Boolean(count) && <div>Count: {count}</div>}
```

---

### 2. Lists and Keys

```jsx
// ✅ Map with keys
{users.map(user => (
  <UserCard key={user.id} user={user} />
))}

// ❌ Don't use index as key (unless list is static)
{users.map((user, index) => (
  <UserCard key={index} user={user} />
))}
```

---

### 3. Fragments

```jsx
// When you need multiple root elements

// ✅ Fragment (doesn't add DOM node)
return (
  <>
    <Header />
    <Main />
    <Footer />
  </>
);

// ✅ Long form (when you need key)
{items.map(item => (
  <React.Fragment key={item.id}>
    <dt>{item.term}</dt>
    <dd>{item.definition}</dd>
  </React.Fragment>
))}

// ❌ Unnecessary wrapper div
return (
  <div>
    <Header />
    <Main />
  </div>
);
```

---

### 4. Expressions vs Statements

```jsx
// ✅ Expressions work in JSX
{user.name}
{isActive ? 'Active' : 'Inactive'}
{items.map(item => <Item key={item.id} />)}
{calculateTotal(items)}

// ❌ Statements don't work
{if (isActive) { return 'Active' }}  // Syntax error
{for (let i = 0; i < 10; i++) { }}   // Syntax error

// ✅ Use IIFE for complex logic
{(() => {
  if (status === 'loading') return <Spinner />;
  if (status === 'error') return <Error />;
  return <Data data={data} />;
})()}

// ✅ Better: Extract to function
function renderStatus() {
  if (status === 'loading') return <Spinner />;
  if (status === 'error') return <Error />;
  return <Data data={data} />;
}

return <div>{renderStatus()}</div>;
```

---

### 5. Spreading Props

```jsx
// ✅ Spread props for wrapper components
function Button(props) {
  return <button {...props} className="btn" />;
}

// ✅ Extract known props, spread rest
function Button({ variant, children, ...restProps }) {
  return (
    <button {...restProps} className={`btn btn-${variant}`}>
      {children}
    </button>
  );
}

// ⚠️ Careful with prop order
function Button(props) {
  return <button className="btn" {...props} />;
  // Props can override className!
}
```

---

## Common JSX Mistakes

### Mistake 1: Returning Multiple Elements Without Fragment

```jsx
// ❌ Syntax error
function Component() {
  return (
    <div>First</div>
    <div>Second</div>
  );
}

// ✅ Use Fragment
function Component() {
  return (
    <>
      <div>First</div>
      <div>Second</div>
    </>
  );
}
```

---

### Mistake 2: Using class Instead of className

```jsx
// ❌ Warning in console, may not work
<div class="container">

// ✅ Use className
<div className="container">
```

---

### Mistake 3: Forgetting Curly Braces

```jsx
// ❌ Literal string, not variable
<img src="imageUrl" />  // Tries to load file named "imageUrl"

// ✅ JavaScript expression
<img src={imageUrl} />

// ❌ Literal "true", not boolean
<input disabled="true" />  // Always disabled (string is truthy)

// ✅ Boolean
<input disabled={true} />
<input disabled />  // Shorthand
```

---

### Mistake 4: Inline Object Styles Every Render

```jsx
// ❌ New object every render (causes re-render)
function Component() {
  return <div style={{ color: 'red', fontSize: 16 }}>Text</div>;
}

// ✅ Extract to constant
const textStyle = { color: 'red', fontSize: 16 };

function Component() {
  return <div style={textStyle}>Text</div>;
}

// ✅ Or use useMemo if dynamic
function Component({ color }) {
  const style = useMemo(() => ({ color, fontSize: 16 }), [color]);
  return <div style={style}>Text</div>;
}
```

---

### Mistake 5: Conditional Rendering Pitfalls

```jsx
// ❌ Renders "0" when count is 0
{count && <div>Count: {count}</div>}

// ✅ Explicit check
{count > 0 && <div>Count: {count}</div>}

// ❌ Renders "false" as text
{isReady && <div>Ready!</div> || 'Not ready'}

// ✅ Use ternary or null
{isReady ? <div>Ready!</div> : <div>Not ready</div>}
```

---

## JSX Performance Implications

### Problem: Creating New Elements/Functions Every Render

```jsx
// ❌ New function every render
function List({ items }) {
  return (
    <ul>
      {items.map(item => (
        <Item 
          key={item.id}
          onClick={() => handleClick(item.id)}  // New function!
        />
      ))}
    </ul>
  );
}

// ✅ Solution 1: Pass ID, handle in component
function List({ items }) {
  return (
    <ul>
      {items.map(item => (
        <Item 
          key={item.id}
          itemId={item.id}
          onClick={handleClick}
        />
      ))}
    </ul>
  );
}

function Item({ itemId, onClick }) {
  return <li onClick={() => onClick(itemId)}>...</li>;
}

// ✅ Solution 2: useCallback
const handleItemClick = useCallback((id) => {
  // Handle click
}, []);
```

---

### JSX Spread Performance

```jsx
// ⚠️ Expensive if props object is large
function Component(props) {
  return <div {...props} />;
}

// ✅ Better: Destructure only what's needed
function Component({ id, name, email, ...restProps }) {
  return (
    <div id={id} {...restProps}>
      {name} - {email}
    </div>
  );
}
```

---

## JSX Advanced Patterns

### Pattern 1: Render Props

```jsx
<DataFetcher url="/api/users">
  {({ data, loading, error }) => {
    if (loading) return <Spinner />;
    if (error) return <Error error={error} />;
    return <UserList users={data} />;
  }}
</DataFetcher>
```

---

### Pattern 2: JSX as Variables

```jsx
function Dashboard({ user }) {
  const header = (
    <header>
      <h1>Welcome, {user.name}</h1>
    </header>
  );
  
  const sidebar = user.isAdmin ? <AdminSidebar /> : <UserSidebar />;
  
  return (
    <div>
      {header}
      {sidebar}
      <MainContent />
    </div>
  );
}
```

---

### Pattern 3: Dynamic Components

```jsx
// Components as props
function Page({ HeaderComponent, FooterComponent }) {
  return (
    <div>
      <HeaderComponent />
      <main>Content</main>
      <FooterComponent />
    </div>
  );
}

// Usage
<Page 
  HeaderComponent={AdminHeader}
  FooterComponent={StandardFooter}
/>

// Dynamic component type
function DynamicComponent({ type, ...props }) {
  const components = {
    button: Button,
    link: Link,
    text: Text
  };
  
  const Component = components[type];
  return <Component {...props} />;
}
```

---

### Pattern 4: JSX Pragma (Custom JSX)

```jsx
// Preact uses different JSX
/** @jsx h */
import { h } from 'preact';

function Component() {
  return <div>Hello</div>;
}

// Compiles to: h('div', null, 'Hello')
```

---

## Interview Questions

### Junior Level

**Q1: What is JSX and why do we use it?**

✅ **Strong Answer**:
"JSX is a syntax extension for JavaScript that lets you write HTML-like markup inside JavaScript files. It makes React code more readable and maintainable.

**Why we use it:**
1. **Readability** - UI structure is clear and familiar to HTML developers
2. **Type safety** - With TypeScript, JSX gets type-checked
3. **JavaScript power** - Full JavaScript expressions in `{}`
4. **Tooling** - Better editor support, autocomplete, refactoring

**Important**: JSX is optional. You can write React without it:
```jsx
// With JSX
<div className="container">
  <h1>Hello</h1>
</div>

// Without JSX (what JSX compiles to)
React.createElement('div', { className: 'container' },
  React.createElement('h1', null, 'Hello')
)
```

JSX compiles to `React.createElement()` calls at build time using Babel or TypeScript."

---

**Q2: What are the key differences between JSX and HTML?**

✅ **Strong Answer**:
"JSX looks like HTML but has important differences:

**1. Attribute names are camelCase:**
- `class` → `className` (reserved word)
- `for` → `htmlFor`
- `tabindex` → `tabIndex`

**2. Style is an object, not a string:**
```jsx
// HTML
<div style="color: red; font-size: 16px">

// JSX
<div style={{ color: 'red', fontSize: 16 }}>
```

**3. All tags must close:**
```jsx
<img src="photo.jpg" />  // Must self-close
<br />  // Must self-close
```

**4. JavaScript expressions in curly braces:**
```jsx
<div>{userName}</div>
<div>{isActive ? 'Active' : 'Inactive'}</div>
```

**5. Comments are different:**
```jsx
{/* JSX comment */}
```

**6. Boolean attributes:**
```jsx
<input disabled />  // true
<input disabled={false} />  // explicitly false
```

These differences exist because JSX compiles to JavaScript, not HTML."

---

### Mid Level

**Q3: Explain how JSX compiles to JavaScript. What happens under the hood?**

✅ **Strong Answer**:
"JSX goes through a compilation step (via Babel or TypeScript) that transforms it into JavaScript function calls.

**Compilation process:**

```jsx
// Source JSX
<div className="container">
  <h1>Hello, {name}!</h1>
</div>

// Compiles to (React 17+)
import { jsx, jsxs } from 'react/jsx-runtime';

jsxs('div', {
  className: 'container',
  children: [
    jsxs('h1', { children: ['Hello, ', name, '!'] })
  ]
})
```

**What `jsx()` does:**
1. Creates a React element object
2. Returns: `{ type, props, key, ref, $$typeof }`
3. `$$typeof: Symbol.for('react.element')` - Security feature to prevent XSS

**React 17+ vs older:**
- **Old**: Required `React` in scope, called `React.createElement()`
- **New**: Auto-imports from `react/jsx-runtime`, more efficient

**Component example:**
```jsx
<Button variant="primary">Click</Button>

// Becomes
jsx(Button, {
  variant: 'primary',
  children: 'Click'
})
```

**Key insight**: JSX is syntactic sugar. Everything you can do with JSX can be done with `createElement()` directly, but JSX is more readable."

---

**Q4: Why does this code not work as expected?**
```jsx
function List({ items }) {
  return (
    <ul>
      {items.map((item, index) => 
        <li key={index}>{item}</li>
      )}
    </ul>
  );
}
```

✅ **Strong Answer**:
"Using array index as key is problematic when the list can change (reorder, add/remove items).

**The problem:**
When you remove the first item:
```
Before: [A(0), B(1), C(2)]
After:  [B(0), C(1)]
```

React sees:
- Index 0: A → B (different data, update)
- Index 1: B → C (different data, update)  
- Index 2: removed

Result: React updates all existing items instead of just removing one.

**Worse with component state:**
```jsx
function ListItem({ text }) {
  const [expanded, setExpanded] = useState(false);
  return <li onClick={() => setExpanded(!expanded)}>
    {text} {expanded && '(expanded)'}
  </li>;
}
```

User expands item B (index 1), then removes item A. Item B moves to index 0, but React thinks index 1 is "the same component," so the expanded state stays with position 1 (now item C)!

**Fix: Use stable IDs**
```jsx
{items.map(item => 
  <li key={item.id}>{item.name}</li>
)}
```

**Index is only OK if:**
- List never reorders
- Items never added/removed from middle
- Items have no state"

---

### Senior Level

**Q5: Explain the performance implications of inline JSX expressions and how to optimize them.**

✅ **Strong Answer**:
"Inline JSX expressions can cause unnecessary re-renders because they create new references every render.

**Problem 1: Inline objects/arrays**
```jsx
function Component() {
  return (
    <Child 
      style={{ color: 'red' }}  // New object every render
      items={[1, 2, 3]}          // New array every render
    />
  );
}
```

If `Child` is memoized with `React.memo`, it re-renders every time because props are new references, even though values are identical.

**Solution: Extract or memoize**
```jsx
const STYLE = { color: 'red' };
const ITEMS = [1, 2, 3];

function Component() {
  return <Child style={STYLE} items={ITEMS} />;
}

// Or for dynamic values:
const style = useMemo(() => ({ color: themeColor }), [themeColor]);
```

**Problem 2: Inline functions**
```jsx
<button onClick={() => handleClick(id)}>Click</button>
```

New function every render. If button is memoized, defeats the purpose.

**Solution: useCallback**
```jsx
const handleButtonClick = useCallback(() => handleClick(id), [id]);
<button onClick={handleButtonClick}>Click</button>
```

**Problem 3: Expensive JSX computations**
```jsx
return (
  <div>
    {items.filter(item => item.active)
          .map(item => <Item key={item.id} data={item} />)}
  </div>
);
```

Filter runs every render, even if items didn't change.

**Solution: useMemo**
```jsx
const activeItems = useMemo(
  () => items.filter(item => item.active),
  [items]
);

return (
  <div>
    {activeItems.map(item => <Item key={item.id} data={item} />)}
  </div>
);
```

**Real production impact:**
Dashboard with 50 widgets passing inline styles. Each parent state change re-rendered all 50 children unnecessarily. After extracting styles to constants and using React.memo, reduced re-renders from 50 to 0-2 per state change. Render time: 200ms → 16ms."

---

## Practice Problems

### Problem 1: Convert to JSX

Convert this `createElement` code to JSX:
```js
React.createElement('div', { className: 'card' },
  React.createElement('h2', null, 'Title'),
  React.createElement('p', null, 'Description'),
  React.createElement('button', { onClick: handleClick }, 'Click Me')
)
```

---

### Problem 2: Fix JSX Errors

Find and fix all errors:
```jsx
function Profile({ user }) {
  return (
    <div class="profile">
      <img src={user.avatar}>
      <h1>{user.name}</h1>
      <!-- User details -->
      <div style="color: red; font-size: 16px">
        {if (user.isActive) {
          <span>Active</span>
        }}
      </div>
      <label for="email">Email:</label>
      <input id="email" value={user.email}>
    </div>
  )
}
```

---

### Problem 3: Optimize Performance

Optimize this component to prevent unnecessary re-renders:
```jsx
function List({ items, onItemClick }) {
  return (
    <ul>
      {items.map((item, index) => (
        <li 
          key={index}
          style={{ padding: '10px', margin: '5px' }}
          onClick={() => onItemClick(item.id)}
        >
          {item.name}
        </li>
      ))}
    </ul>
  );
}
```

---

## Summary

✅ **JSX is syntactic sugar** for `React.createElement()`  
✅ **JSX is not HTML** - uses camelCase, JavaScript expressions  
✅ **className, not class** - reserved words need alternatives  
✅ **Styles are objects** with camelCase properties  
✅ **All tags must close** - self-closing for void elements  
✅ **Only expressions in `{}`** - no statements like `if`/`for`  
✅ **Keys are critical** for dynamic lists  
✅ **Inline objects/functions** create new references → re-renders  
✅ **Fragments** avoid unnecessary wrapper divs  

---

## Next Chapter

Continue to [Chapter 5: Event Handling in React](./05-event-handling.md)

---

**Chapter 4 Complete** ✅  
You now understand JSX at a production engineer level.
