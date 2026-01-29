# Chapter 5: Event Handling in React

> "React events look like DOM events, but they're not. Understanding synthetic events prevents bugs."

---

## Table of Contents
- [Synthetic Events Explained](#synthetic-events-explained)
- [Event Handling Basics](#event-handling-basics)
- [Event Delegation](#event-delegation)
- [Common Event Types](#common-event-types)
- [Event Handling Patterns](#event-handling-patterns)
- [Event Performance](#event-performance)
- [Common Mistakes](#common-mistakes)
- [Production Patterns](#production-patterns)
- [Interview Questions](#interview-questions)
- [Practice Problems](#practice-problems)

---

## Synthetic Events Explained

### What Are Synthetic Events?

```jsx
function Button() {
  const handleClick = (event) => {
    console.log(event); // SyntheticEvent, not native Event
    console.log(event.nativeEvent); // Actual browser event
  };
  
  return <button onClick={handleClick}>Click</button>;
}
```

**SyntheticEvent** is React's cross-browser wrapper around the browser's native event.

**Why synthetic events?**
1. **Cross-browser compatibility** - Same API across all browsers
2. **Performance** - Event pooling (React 16 and earlier)
3. **Consistent behavior** - Normalizes differences between browsers

---

### Synthetic vs Native Events

```jsx
// React synthetic event
<button onClick={(e) => {
  console.log(e.type);           // 'click'
  console.log(e.target);         // <button>
  console.log(e.currentTarget);  // <button>
  e.preventDefault();
  e.stopPropagation();
}}>

// Native DOM event (don't do this in React)
useEffect(() => {
  const button = document.getElementById('btn');
  button.addEventListener('click', (e) => {
    console.log(e); // Native Event
  });
  
  return () => button.removeEventListener('click', handler);
}, []);
```

**Use React events, not native DOM events** - React's event system is optimized.

---

## Event Handling Basics

### Inline Handlers

```jsx
// ✅ Simple inline handlers
<button onClick={() => console.log('Clicked')}>Click</button>

// ❌ Don't call function immediately
<button onClick={handleClick()}>Click</button>
// This calls handleClick() on render, not on click!

// ✅ Pass function reference
<button onClick={handleClick}>Click</button>

// ✅ Pass arguments with arrow function
<button onClick={() => handleClick(id)}>Click</button>
```

---

### Event Handler Methods

```jsx
function Component() {
  const [count, setCount] = useState(0);
  
  // Method 1: Arrow function (auto-bound)
  const handleClick = () => {
    setCount(count + 1);
  };
  
  // Method 2: Regular function
  function handleChange(event) {
    console.log(event.target.value);
  }
  
  // Method 3: Inline arrow function
  return (
    <div>
      <button onClick={handleClick}>Count: {count}</button>
      <input onChange={(e) => handleChange(e)} />
    </div>
  );
}
```

---

### Event Object Properties

```jsx
function Input() {
  const handleChange = (event) => {
    // Common properties
    console.log(event.type);           // 'change'
    console.log(event.target);         // Element that triggered event
    console.log(event.currentTarget);  // Element with the listener
    console.log(event.target.value);   // Input value
    console.log(event.target.name);    // Input name
    console.log(event.target.checked); // Checkbox checked state
    
    // Prevent default behavior
    event.preventDefault();
    
    // Stop propagation
    event.stopPropagation();
    
    // Native event (if needed)
    console.log(event.nativeEvent);
  };
  
  return <input onChange={handleChange} />;
}
```

---

## Event Delegation

### How React Event Delegation Works

**React 16 and earlier:**
All events delegated to document root

```jsx
// Your code
<button onClick={handleClick}>Click</button>

// React attaches listener to document
document.addEventListener('click', reactEventHandler);
```

**React 17+:**
Events delegated to root container (where ReactDOM renders)

```jsx
const root = document.getElementById('root');
ReactDOM.render(<App />, root);

// Events attached to root, not document
root.addEventListener('click', reactEventHandler);
```

**Why this matters:**
- Better for micro-frontends (multiple React apps on same page)
- Safer event propagation
- No conflicts with non-React code

---

### Event Bubbling

```jsx
function Example() {
  return (
    <div onClick={() => console.log('Div clicked')}>
      <button onClick={() => console.log('Button clicked')}>
        Click
      </button>
    </div>
  );
}

// Clicking button logs:
// "Button clicked"
// "Div clicked"
// (Event bubbles up)
```

**Stopping propagation:**

```jsx
function Example() {
  const handleButtonClick = (e) => {
    e.stopPropagation(); // Stop bubbling
    console.log('Button clicked');
  };
  
  return (
    <div onClick={() => console.log('Div clicked')}>
      <button onClick={handleButtonClick}>Click</button>
    </div>
  );
}

// Only logs: "Button clicked"
```

---

## Common Event Types

### Mouse Events

```jsx
function MouseEvents() {
  return (
    <div
      onClick={(e) => console.log('click', e.clientX, e.clientY)}
      onDoubleClick={(e) => console.log('double click')}
      onMouseDown={(e) => console.log('mouse down')}
      onMouseUp={(e) => console.log('mouse up')}
      onMouseEnter={(e) => console.log('mouse enter')}
      onMouseLeave={(e) => console.log('mouse leave')}
      onMouseMove={(e) => console.log('mouse move', e.clientX, e.clientY)}
      onContextMenu={(e) => {
        e.preventDefault(); // Disable right-click menu
        console.log('right click');
      }}
    >
      Mouse area
    </div>
  );
}
```

---

### Keyboard Events

```jsx
function KeyboardEvents() {
  const handleKeyDown = (e) => {
    console.log('Key:', e.key);
    console.log('Code:', e.code);
    console.log('Ctrl:', e.ctrlKey);
    console.log('Shift:', e.shiftKey);
    console.log('Alt:', e.altKey);
    console.log('Meta:', e.metaKey);
    
    // Example: Save on Ctrl+S
    if (e.ctrlKey && e.key === 's') {
      e.preventDefault();
      handleSave();
    }
  };
  
  return (
    <input
      onKeyDown={handleKeyDown}
      onKeyUp={(e) => console.log('key up')}
      onKeyPress={(e) => console.log('key press')} // Deprecated
    />
  );
}
```

---

### Form Events

```jsx
function FormEvents() {
  const handleSubmit = (e) => {
    e.preventDefault(); // Prevent page reload
    const formData = new FormData(e.target);
    console.log(Object.fromEntries(formData));
  };
  
  return (
    <form onSubmit={handleSubmit}>
      <input
        name="username"
        onChange={(e) => console.log('Input changed:', e.target.value)}
        onBlur={(e) => console.log('Input blurred')}
        onFocus={(e) => console.log('Input focused')}
      />
      
      <select
        name="role"
        onChange={(e) => console.log('Select changed:', e.target.value)}
      >
        <option value="user">User</option>
        <option value="admin">Admin</option>
      </select>
      
      <button type="submit">Submit</button>
    </form>
  );
}
```

---

### Focus Events

```jsx
function FocusEvents() {
  return (
    <input
      onFocus={(e) => console.log('Focused')}
      onBlur={(e) => console.log('Blurred')}
    />
  );
}

// Note: These DON'T bubble (unlike click, etc.)
```

---

### Clipboard Events

```jsx
function ClipboardEvents() {
  return (
    <input
      onCopy={(e) => console.log('Copied:', e.clipboardData)}
      onCut={(e) => console.log('Cut')}
      onPaste={(e) => {
        console.log('Pasted:', e.clipboardData.getData('text'));
        // Can modify or prevent paste
        e.preventDefault();
      }}
    />
  );
}
```

---

### Touch Events (Mobile)

```jsx
function TouchEvents() {
  return (
    <div
      onTouchStart={(e) => console.log('Touch start', e.touches)}
      onTouchMove={(e) => console.log('Touch move')}
      onTouchEnd={(e) => console.log('Touch end')}
      onTouchCancel={(e) => console.log('Touch cancel')}
    >
      Touch area
    </div>
  );
}
```

---

## Event Handling Patterns

### Pattern 1: Handling Multiple Inputs

```jsx
function Form() {
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    age: ''
  });
  
  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };
  
  return (
    <form>
      <input name="username" value={formData.username} onChange={handleChange} />
      <input name="email" value={formData.email} onChange={handleChange} />
      <input name="age" value={formData.age} onChange={handleChange} />
    </form>
  );
}
```

---

### Pattern 2: Debouncing Events

```jsx
import { useState, useCallback } from 'react';
import { debounce } from 'lodash';

function SearchInput() {
  const [query, setQuery] = useState('');
  
  // Debounced search (waits 300ms after user stops typing)
  const debouncedSearch = useCallback(
    debounce((searchQuery) => {
      console.log('Searching for:', searchQuery);
      // API call here
    }, 300),
    []
  );
  
  const handleChange = (e) => {
    const value = e.target.value;
    setQuery(value);
    debouncedSearch(value);
  };
  
  return <input value={query} onChange={handleChange} />;
}
```

---

### Pattern 3: Throttling Events

```jsx
import { useCallback } from 'react';
import { throttle } from 'lodash';

function ScrollTracker() {
  const handleScroll = useCallback(
    throttle((e) => {
      console.log('Scroll position:', window.scrollY);
      // Expensive operation
    }, 100), // Max once per 100ms
    []
  );
  
  useEffect(() => {
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, [handleScroll]);
  
  return <div>Scroll the page</div>;
}
```

---

### Pattern 4: Preventing Default

```jsx
function PreventDefaults() {
  const handleSubmit = (e) => {
    e.preventDefault(); // Don't reload page
    console.log('Form submitted');
  };
  
  const handleLinkClick = (e) => {
    e.preventDefault(); // Don't navigate
    console.log('Link clicked');
  };
  
  const handleContextMenu = (e) => {
    e.preventDefault(); // Disable right-click menu
    console.log('Custom context menu');
  };
  
  return (
    <div>
      <form onSubmit={handleSubmit}>
        <button type="submit">Submit</button>
      </form>
      
      <a href="/page" onClick={handleLinkClick}>Link</a>
      
      <div onContextMenu={handleContextMenu}>
        Right-click me
      </div>
    </div>
  );
}
```

---

### Pattern 5: Event Handlers with Parameters

```jsx
function List({ items }) {
  const handleDelete = (id) => {
    console.log('Delete item:', id);
  };
  
  return (
    <ul>
      {items.map(item => (
        <li key={item.id}>
          {item.name}
          {/* Pass parameter with arrow function */}
          <button onClick={() => handleDelete(item.id)}>Delete</button>
        </li>
      ))}
    </ul>
  );
}

// Better for performance (if list is large and items memoized):
function ListItem({ item, onDelete }) {
  const handleDelete = () => onDelete(item.id);
  
  return (
    <li>
      {item.name}
      <button onClick={handleDelete}>Delete</button>
    </li>
  );
}

const MemoizedListItem = React.memo(ListItem);
```

---

## Event Performance

### Problem: Creating New Functions in Render

```jsx
// ❌ Bad: New function every render
function List({ items }) {
  return (
    <ul>
      {items.map(item => (
        <ListItem
          key={item.id}
          item={item}
          onClick={() => handleClick(item.id)} // New function!
        />
      ))}
    </ul>
  );
}

// If ListItem is memoized with React.memo, it re-renders anyway
```

---

### Solution 1: useCallback

```jsx
function List({ items }) {
  const handleClick = useCallback((id) => {
    console.log('Clicked:', id);
  }, []);
  
  return (
    <ul>
      {items.map(item => (
        <ListItem
          key={item.id}
          item={item}
          onClick={handleClick}
          itemId={item.id}
        />
      ))}
    </ul>
  );
}

const ListItem = React.memo(({ item, onClick, itemId }) => {
  return (
    <li onClick={() => onClick(itemId)}>
      {item.name}
    </li>
  );
});
```

---

### Solution 2: Event Delegation (Manual)

```jsx
function List({ items }) {
  const handleClick = (e) => {
    const itemId = e.target.closest('[data-id]')?.dataset.id;
    if (itemId) {
      console.log('Clicked:', itemId);
    }
  };
  
  return (
    <ul onClick={handleClick}>
      {items.map(item => (
        <li key={item.id} data-id={item.id}>
          {item.name}
        </li>
      ))}
    </ul>
  );
}
```

---

### Throttling Expensive Event Handlers

```jsx
function ExpensiveComponent() {
  const expensiveHandler = (e) => {
    // Expensive computation
    const result = complexCalculation(e.clientX, e.clientY);
    updateUI(result);
  };
  
  // Throttle to run at most once per 100ms
  const throttledHandler = useCallback(
    throttle(expensiveHandler, 100),
    []
  );
  
  return <div onMouseMove={throttledHandler}>Move mouse</div>;
}
```

---

## Common Mistakes

### Mistake 1: Calling Function Instead of Passing Reference

```jsx
// ❌ Wrong: Calls function immediately on render
<button onClick={handleClick()}>Click</button>

// ✅ Correct: Pass function reference
<button onClick={handleClick}>Click</button>

// ✅ With parameters: Use arrow function
<button onClick={() => handleClick(id)}>Click</button>
```

---

### Mistake 2: Forgetting preventDefault

```jsx
// ❌ Page reloads on form submit
function Form() {
  const handleSubmit = () => {
    console.log('Submitting...');
    // Form submits, page reloads!
  };
  
  return <form onSubmit={handleSubmit}>...</form>;
}

// ✅ Prevent default behavior
function Form() {
  const handleSubmit = (e) => {
    e.preventDefault(); // Stop page reload
    console.log('Submitting...');
  };
  
  return <form onSubmit={handleSubmit}>...</form>;
}
```

---

### Mistake 3: Stale Closure in Event Handlers

```jsx
// ❌ Bug: count is stale
function Counter() {
  const [count, setCount] = useState(0);
  
  useEffect(() => {
    const handler = () => {
      console.log('Count:', count); // Always logs initial value!
    };
    
    document.addEventListener('click', handler);
    return () => document.removeEventListener('click', handler);
  }, []); // Empty deps - closure captures initial count
  
  return <button onClick={() => setCount(count + 1)}>Count: {count}</button>;
}

// ✅ Fix: Include count in deps OR use ref
function Counter() {
  const [count, setCount] = useState(0);
  const countRef = useRef(count);
  
  useEffect(() => {
    countRef.current = count;
  }, [count]);
  
  useEffect(() => {
    const handler = () => {
      console.log('Count:', countRef.current); // Always current!
    };
    
    document.addEventListener('click', handler);
    return () => document.removeEventListener('click', handler);
  }, []);
  
  return <button onClick={() => setCount(count + 1)}>Count: {count}</button>;
}
```

---

### Mistake 4: Using Event Object Asynchronously

```jsx
// ❌ Bug: Event object is nullified
function Component() {
  const handleClick = (e) => {
    setTimeout(() => {
      console.log(e.target); // null! Event is pooled/reused
    }, 1000);
  };
  
  return <button onClick={handleClick}>Click</button>;
}

// ✅ Fix: Extract values synchronously
function Component() {
  const handleClick = (e) => {
    const target = e.target; // Store reference
    const value = e.target.value; // Or extract value
    
    setTimeout(() => {
      console.log(target); // Works!
      console.log(value); // Works!
    }, 1000);
  };
  
  return <button onClick={handleClick}>Click</button>;
}

// Or call e.persist() (React 16 and earlier)
const handleClick = (e) => {
  e.persist(); // Removes event from pool
  setTimeout(() => {
    console.log(e.target); // Works!
  }, 1000);
};
```

---

## Production Patterns

### Pattern 1: Form Validation on Blur

```jsx
function ValidatedInput({ name, validate }) {
  const [value, setValue] = useState('');
  const [error, setError] = useState('');
  const [touched, setTouched] = useState(false);
  
  const handleChange = (e) => {
    setValue(e.target.value);
    if (touched) {
      setError(validate(e.target.value));
    }
  };
  
  const handleBlur = (e) => {
    setTouched(true);
    setError(validate(e.target.value));
  };
  
  return (
    <div>
      <input
        name={name}
        value={value}
        onChange={handleChange}
        onBlur={handleBlur}
      />
      {touched && error && <span className="error">{error}</span>}
    </div>
  );
}

// Usage:
<ValidatedInput
  name="email"
  validate={(val) => {
    if (!val) return 'Email required';
    if (!val.includes('@')) return 'Invalid email';
    return '';
  }}
/>
```

---

### Pattern 2: Keyboard Shortcuts

```jsx
function App() {
  useEffect(() => {
    const handleKeyDown = (e) => {
      // Ctrl/Cmd + S: Save
      if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault();
        handleSave();
      }
      
      // Ctrl/Cmd + K: Search
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        openSearch();
      }
      
      // Escape: Close modal
      if (e.key === 'Escape') {
        closeModal();
      }
    };
    
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, []); // Dependencies depend on what functions need
  
  return <div>App with keyboard shortcuts</div>;
}
```

---

### Pattern 3: Click Outside to Close

```jsx
function Dropdown() {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);
  
  useEffect(() => {
    if (!isOpen) return;
    
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen]);
  
  return (
    <div ref={dropdownRef}>
      <button onClick={() => setIsOpen(!isOpen)}>Toggle</button>
      {isOpen && <div className="dropdown-menu">Menu content</div>}
    </div>
  );
}
```

---

### Pattern 4: Drag and Drop

```jsx
function DraggableItem({ item, onDrop }) {
  const [dragging, setDragging] = useState(false);
  
  const handleDragStart = (e) => {
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', item.id);
    setDragging(true);
  };
  
  const handleDragEnd = () => {
    setDragging(false);
  };
  
  return (
    <div
      draggable
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      className={dragging ? 'dragging' : ''}
    >
      {item.name}
    </div>
  );
}

function DropZone({ onDrop }) {
  const [isOver, setIsOver] = useState(false);
  
  const handleDragOver = (e) => {
    e.preventDefault(); // Required to allow drop
    setIsOver(true);
  };
  
  const handleDragLeave = () => {
    setIsOver(false);
  };
  
  const handleDrop = (e) => {
    e.preventDefault();
    const itemId = e.dataTransfer.getData('text/plain');
    onDrop(itemId);
    setIsOver(false);
  };
  
  return (
    <div
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={isOver ? 'drop-zone-active' : 'drop-zone'}
    >
      Drop here
    </div>
  );
}
```

---

## Interview Questions

### Junior Level

**Q: How do you handle events in React? How is it different from vanilla JavaScript?**

✅ **Strong Answer**:
"In React, you attach event handlers as props using camelCase naming:

```jsx
// React
<button onClick={handleClick}>Click</button>
<input onChange={handleChange} />

// Vanilla JS
<button onclick="handleClick()">Click</button>
// or
element.addEventListener('click', handleClick);
```

**Key differences:**

1. **Naming**: React uses camelCase (`onClick`, `onChange`), HTML uses lowercase (`onclick`, `onchange`)

2. **Function passing**: React passes function reference, HTML passes string or calls immediately

3. **Synthetic events**: React wraps browser events in `SyntheticEvent` for cross-browser compatibility

4. **Event delegation**: React uses event delegation internally - attaches listeners to root, not individual elements

5. **preventDefault**: In React, can't return `false` to prevent default, must call `e.preventDefault()`

In production, React's approach is better because:
- Type-safe with TypeScript
- Better performance (event delegation)
- Consistent across browsers
- Easier to test"

---

**Q: What's the difference between `onClick` and `onClick={handleClick()}`?**

✅ **Strong Answer**:
"This is a critical distinction:

```jsx
// ❌ Wrong: Calls function immediately on render
<button onClick={handleClick()}>

// What happens:
// 1. handleClick() executes during render
// 2. Return value assigned to onClick
// 3. If handleClick returns nothing, onClick is undefined
// 4. Function NOT called when button clicked

// ✅ Correct: Passes function reference
<button onClick={handleClick}>

// What happens:
// 1. Function reference assigned to onClick
// 2. React calls it when button is clicked
```

**When you need to pass arguments:**
```jsx
// Use arrow function
<button onClick={() => handleClick(id)}>
// Creates new function that calls handleClick with id

// Or use bind (less common)
<button onClick={handleClick.bind(null, id)}>
```

**Real bug I've seen:**
Developer wrote `<button onClick={console.log('clicked')}>` thinking it would log on click. Instead, it logged once during render and never again. Button didn't work."

---

### Mid Level

**Q: Explain React's synthetic events and why they exist.**

✅ **Strong Answer**:
"SyntheticEvent is React's cross-browser event wrapper that normalizes events across different browsers.

**Why synthetic events:**

**1. Cross-browser consistency**
```jsx
// Same API everywhere, React handles browser differences
handleEvent = (e) => {
  e.preventDefault(); // Works identically in all browsers
  e.stopPropagation(); // Works identically in all browsers
};
```

**2. Performance (Event pooling in React 16)**
React reused event objects to reduce garbage collection:
```jsx
handleEvent = (e) => {
  setTimeout(() => {
    console.log(e.target); // null! Event was pooled/reused
  }, 100);
};

// Had to call e.persist() to keep it
```

**3. Event delegation**
React attaches one listener at root instead of thousands on individual elements:
```jsx
// Your code: 1000 buttons
{items.map(item => <button onClick={handler} />)}

// React: 1 listener on root
// More performant, less memory
```

**React 17+ changes:**
- Event pooling removed (modern browsers are fast enough)
- Events delegate to root container, not document
- Can access event properties asynchronously now

**Access native event:**
```jsx
handleEvent = (e) => {
  const nativeEvent = e.nativeEvent;
  // Sometimes needed for specific browser APIs
};
```

In production, I rarely need to think about synthetic events - they just work. But understanding them helps debug edge cases with third-party libraries expecting native events."

---

**Q: How would you implement debouncing for a search input in React?**

✅ **Strong Answer**:
"Debouncing delays function execution until user stops typing. Essential for search inputs to avoid excessive API calls.

**Implementation:**

```jsx
import { useState, useCallback, useEffect } from 'react';

function SearchInput() {
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  
  // Update debounced value after delay
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(query);
    }, 300); // 300ms delay
    
    return () => clearTimeout(timer); // Cancel on new input
  }, [query]);
  
  // Search when debounced value changes
  useEffect(() => {
    if (debouncedQuery) {
      searchAPI(debouncedQuery).then(setResults);
    }
  }, [debouncedQuery]);
  
  return (
    <input
      value={query}
      onChange={(e) => setQuery(e.target.value)}
      placeholder="Search..."
    />
  );
}
```

**Using lodash debounce:**
```jsx
import { debounce } from 'lodash';

function SearchInput() {
  const [query, setQuery] = useState('');
  
  const debouncedSearch = useCallback(
    debounce((searchQuery) => {
      searchAPI(searchQuery).then(setResults);
    }, 300),
    []
  );
  
  const handleChange = (e) => {
    const value = e.target.value;
    setQuery(value);
    debouncedSearch(value);
  };
  
  return <input value={query} onChange={handleChange} />;
}
```

**Custom hook:**
```jsx
function useDebounce(value, delay) {
  const [debouncedValue, setDebouncedValue] = useState(value);
  
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedValue(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  
  return debouncedValue;
}

// Usage:
const debouncedQuery = useDebounce(query, 300);
```

**Production impact**: On a product search, reduced API calls from ~50 per search to 1-2, saving bandwidth and server load."

---

### Senior Level

**Q: Explain React's event delegation system and how it changed in React 17.**

✅ **Strong Answer**:
"React uses event delegation - attaching listeners at a root level instead of individual elements.

**React 16 and earlier:**
All events delegated to `document`:
```jsx
// Your code
<button onClick={handleClick}>Click</button>

// React internally
document.addEventListener('click', reactEventHandler);

// reactEventHandler determines which React component to call
```

**Benefits:**
- One listener instead of thousands
- Better performance, less memory
- Works with dynamically added elements

**React 17+ changes:**
Events delegate to React root container, not document:
```jsx
const root = document.getElementById('root');
ReactDOM.render(<App />, root);

// Events attached to root
root.addEventListener('click', reactEventHandler);
```

**Why this change matters:**

**1. Multiple React versions on same page**
```jsx
// React 16 - Both use document
<div id="app1"></div>  // React 16
<div id="app2"></div>  // React 17

// Problem: Event stopPropagation() in one app affects the other
```

React 17 fixes this - each app has isolated events.

**2. Better integration with non-React code**
```jsx
// Non-React modal closes on document click
document.addEventListener('click', closeModal);

// React 16: stopPropagation in React button prevents modal close
// React 17: stopPropagation only affects React tree
```

**3. Gradual migration**
Can run React 17 alongside React 16 on same page without event conflicts.

**Edge case I debugged:**
Legacy app had jQuery modal with document click handler. React button with `stopPropagation` prevented modal from closing (React 16). Upgrading to React 17 fixed it - React events no longer bubbled to document."

---

## Practice Problems

### Problem 1: Fix Event Handling Bugs

Find and fix bugs:
```jsx
function TodoList() {
  const [todos, setTodos] = useState([]);
  const [input, setInput] = useState('');
  
  const handleAdd = () => {
    setTodos([...todos, { id: Date.now(), text: input }]);
    setInput('');
  };
  
  const handleDelete = (id) => {
    setTodos(todos.filter(t => t.id !== id));
  };
  
  return (
    <div>
      <input value={input} onChange={setInput} />
      <button onClick={handleAdd()}>Add</button>
      
      <ul>
        {todos.map((todo, index) => (
          <li key={index}>
            {todo.text}
            <button onClick={handleDelete(todo.id)}>Delete</button>
          </li>
        ))}
      </ul>
    </div>
  );
}
```

### Problem 2: Implement Click Outside

Create a component that closes when clicking outside:
```jsx
function Modal({ isOpen, onClose, children }) {
  // Implement click-outside-to-close
  return (
    <div className="modal">
      {children}
    </div>
  );
}
```

### Problem 3: Create Debounced Search

Implement search with debouncing and loading state.

---

## Summary

✅ **React uses synthetic events** for cross-browser consistency  
✅ **Event handlers are camelCase** (`onClick`, `onChange`)  
✅ **Pass function references**, not calls: `onClick={fn}` not `onClick={fn()}`  
✅ **preventDefault()** stops default behavior  
✅ **stopPropagation()** stops event bubbling  
✅ **Event delegation** - React attaches listeners to root  
✅ **Debounce/throttle** expensive handlers  
✅ **useCallback** prevents creating new functions  
✅ **Extract values synchronously** before async operations  

---

## Next Chapter

Continue to [Chapter 6: Conditional Rendering](./06-conditional-rendering.md)

---

**Chapter 5 Complete** ✅  
You now understand event handling at a production engineer level.
