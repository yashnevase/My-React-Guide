# Chapter 15: Advanced Hooks - useLayoutEffect & useImperativeHandle

> "These hooks are rarely needed, but when you need them, nothing else works."

---

## Table of Contents
- [useLayoutEffect](#uselayouteffect)
- [useImperativeHandle](#useimperativehandle)
- [useDeferredValue](#usedeferredvalue)
- [useTransition](#usetransition)
- [useId](#useid)
- [useInsertionEffect](#useinsertioneffect)
- [When to Use Advanced Hooks](#when-to-use-advanced-hooks)
- [Interview Questions](#interview-questions)

---

## useLayoutEffect

### What Is useLayoutEffect?

**Same API as useEffect, different timing:**

```tsx
useLayoutEffect(() => {
  // Runs synchronously AFTER DOM mutations
  // But BEFORE browser paints
  
  return () => {
    // Cleanup
  };
}, [dependencies]);
```

---

### Timing Comparison

```tsx
function Component() {
  console.log('1. Render');
  
  useLayoutEffect(() => {
    console.log('2. useLayoutEffect');
  });
  
  useEffect(() => {
    console.log('3. useEffect');
  });
  
  return <div>Component</div>;
}

// Output:
// 1. Render
// 2. useLayoutEffect (before paint)
// [Browser paints screen]
// 3. useEffect (after paint)
```

---

### Visual Flow

```
┌─────────────────────────────────────────┐
│          RENDER PHASE                   │
│  Component function executes            │
│  React creates element tree             │
└─────────────────────────────────────────┘
              ▼
┌─────────────────────────────────────────┐
│          COMMIT PHASE                   │
│  React updates DOM                      │
└─────────────────────────────────────────┘
              ▼
┌─────────────────────────────────────────┐
│       useLayoutEffect runs              │
│  ⚠️ BLOCKS BROWSER PAINT                │
└─────────────────────────────────────────┘
              ▼
┌─────────────────────────────────────────┐
│       Browser paints screen             │
│  User sees updated UI                   │
└─────────────────────────────────────────┘
              ▼
┌─────────────────────────────────────────┐
│       useEffect runs                    │
│  Non-blocking                           │
└─────────────────────────────────────────┘
```

---

### Use Case 1: Preventing Visual Flicker

```tsx
// ❌ With useEffect: Flicker visible
function TooltipBad({ targetRef }) {
  const [position, setPosition] = useState({ x: 0, y: 0 });
  
  useEffect(() => {
    const rect = targetRef.current.getBoundingClientRect();
    setPosition({ x: rect.left, y: rect.top });
  }, []);
  
  // Tooltip renders at (0,0), THEN moves to correct position
  // User sees flash at wrong position
  return (
    <div style={{ position: 'absolute', left: position.x, top: position.y }}>
      Tooltip
    </div>
  );
}

// ✅ With useLayoutEffect: No flicker
function TooltipGood({ targetRef }) {
  const [position, setPosition] = useState({ x: 0, y: 0 });
  
  useLayoutEffect(() => {
    const rect = targetRef.current.getBoundingClientRect();
    setPosition({ x: rect.left, y: rect.top });
  }, []);
  
  // Position calculated BEFORE paint
  // User only sees correct position
  return (
    <div style={{ position: 'absolute', left: position.x, top: position.y }}>
      Tooltip
    </div>
  );
}
```

---

### Use Case 2: DOM Measurements

```tsx
function MeasuredComponent() {
  const ref = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState(0);
  
  useLayoutEffect(() => {
    // Measure DOM synchronously before paint
    if (ref.current) {
      setHeight(ref.current.offsetHeight);
    }
  }, []);
  
  return (
    <div>
      <div ref={ref}>Content to measure</div>
      <p>Height: {height}px</p>
    </div>
  );
}
```

---

### Use Case 3: Scroll Positioning

```tsx
function ChatMessages({ messages }) {
  const scrollRef = useRef<HTMLDivElement>(null);
  
  useLayoutEffect(() => {
    // Scroll to bottom before paint
    const element = scrollRef.current;
    if (element) {
      element.scrollTop = element.scrollHeight;
    }
  }, [messages]);
  
  return (
    <div ref={scrollRef} style={{ height: '300px', overflow: 'auto' }}>
      {messages.map(msg => (
        <div key={msg.id}>{msg.text}</div>
      ))}
    </div>
  );
}
```

---

### When to Use useLayoutEffect

✅ **Use when:**
- Measuring DOM nodes
- Preventing visual flicker
- Synchronizing scroll position
- Animating elements before paint
- Reading layout information

❌ **Don't use when:**
- Data fetching
- Subscriptions
- Event listeners
- Logging/analytics
- Any non-visual side effects

**Performance warning**: useLayoutEffect blocks browser paint. Keep it fast!

---

## useImperativeHandle

### What Is useImperativeHandle?

**Customizes the ref value exposed to parent components.**

```tsx
useImperativeHandle(ref, () => ({
  // Custom methods/properties
}), [dependencies]);
```

---

### Basic Example

```tsx
import { forwardRef, useImperativeHandle, useRef } from 'react';

// Define what parent can access
interface InputHandle {
  focus: () => void;
  clear: () => void;
  getValue: () => string;
}

const CustomInput = forwardRef<InputHandle, { label: string }>(
  ({ label }, ref) => {
    const inputRef = useRef<HTMLInputElement>(null);
    
    useImperativeHandle(ref, () => ({
      focus() {
        inputRef.current?.focus();
      },
      clear() {
        if (inputRef.current) {
          inputRef.current.value = '';
        }
      },
      getValue() {
        return inputRef.current?.value || '';
      }
    }));
    
    return (
      <div>
        <label>{label}</label>
        <input ref={inputRef} />
      </div>
    );
  }
);

// Parent component
function Form() {
  const inputRef = useRef<InputHandle>(null);
  
  const handleSubmit = () => {
    const value = inputRef.current?.getValue();
    console.log('Value:', value);
    inputRef.current?.clear();
  };
  
  return (
    <div>
      <CustomInput ref={inputRef} label="Name" />
      <button onClick={() => inputRef.current?.focus()}>Focus</button>
      <button onClick={handleSubmit}>Submit</button>
    </div>
  );
}
```

---

### Use Case: Video Player Controls

```tsx
interface VideoHandle {
  play: () => void;
  pause: () => void;
  seek: (time: number) => void;
  getCurrentTime: () => number;
}

const VideoPlayer = forwardRef<VideoHandle, { src: string }>(
  ({ src }, ref) => {
    const videoRef = useRef<HTMLVideoElement>(null);
    
    useImperativeHandle(ref, () => ({
      play() {
        videoRef.current?.play();
      },
      pause() {
        videoRef.current?.pause();
      },
      seek(time: number) {
        if (videoRef.current) {
          videoRef.current.currentTime = time;
        }
      },
      getCurrentTime() {
        return videoRef.current?.currentTime || 0;
      }
    }));
    
    return <video ref={videoRef} src={src} />;
  }
);

// Usage
function App() {
  const videoRef = useRef<VideoHandle>(null);
  
  return (
    <div>
      <VideoPlayer ref={videoRef} src="video.mp4" />
      <button onClick={() => videoRef.current?.play()}>Play</button>
      <button onClick={() => videoRef.current?.pause()}>Pause</button>
      <button onClick={() => videoRef.current?.seek(30)}>Skip to 30s</button>
    </div>
  );
}
```

---

### Use Case: Form Methods

```tsx
interface FormHandle {
  submit: () => void;
  reset: () => void;
  validate: () => boolean;
  getValues: () => Record<string, string>;
}

const CustomForm = forwardRef<FormHandle, { children: ReactNode }>(
  ({ children }, ref) => {
    const formRef = useRef<HTMLFormElement>(null);
    
    useImperativeHandle(ref, () => ({
      submit() {
        formRef.current?.requestSubmit();
      },
      reset() {
        formRef.current?.reset();
      },
      validate() {
        return formRef.current?.checkValidity() || false;
      },
      getValues() {
        const formData = new FormData(formRef.current!);
        return Object.fromEntries(formData.entries()) as Record<string, string>;
      }
    }));
    
    return <form ref={formRef}>{children}</form>;
  }
);
```

---

### When to Use useImperativeHandle

✅ **Use when:**
- Exposing specific methods to parent
- Abstracting DOM manipulation
- Creating reusable input components
- Building component libraries

❌ **Avoid when:**
- Can use props/callbacks instead
- Breaks data flow (prefer props)
- Makes component harder to reason about

**General advice**: Prefer declarative props over imperative refs.

---

## useDeferredValue

### What Is useDeferredValue?

**Defers updating a value to keep UI responsive (React 18+).**

```tsx
const deferredValue = useDeferredValue(value);
```

---

### Basic Example

```tsx
function SearchResults({ query }: { query: string }) {
  const deferredQuery = useDeferredValue(query);
  
  // Expensive computation with deferred value
  const results = useMemo(() => {
    return expensiveSearch(deferredQuery);
  }, [deferredQuery]);
  
  return (
    <div>
      {/* Show loading state while deferring */}
      {query !== deferredQuery && <div>Loading...</div>}
      
      <ul>
        {results.map(result => (
          <li key={result.id}>{result.name}</li>
        ))}
      </ul>
    </div>
  );
}

function App() {
  const [query, setQuery] = useState('');
  
  return (
    <div>
      <input
        value={query}
        onChange={e => setQuery(e.target.value)}
        placeholder="Search..."
      />
      <SearchResults query={query} />
    </div>
  );
}
```

**How it works:**
1. User types fast
2. Input updates immediately (stays responsive)
3. Expensive search uses deferred value (updates after input settles)

---

### Use Case: Large List Filtering

```tsx
function ProductList() {
  const [searchText, setSearchText] = useState('');
  const deferredSearch = useDeferredValue(searchText);
  
  const filteredProducts = useMemo(() => {
    // Expensive filter operation
    return products.filter(p =>
      p.name.toLowerCase().includes(deferredSearch.toLowerCase())
    );
  }, [deferredSearch]);
  
  return (
    <div>
      <input
        value={searchText}
        onChange={e => setSearchText(e.target.value)}
      />
      
      {/* Shows stale results while typing */}
      <div style={{ opacity: searchText !== deferredSearch ? 0.5 : 1 }}>
        {filteredProducts.map(product => (
          <ProductCard key={product.id} product={product} />
        ))}
      </div>
    </div>
  );
}
```

---

## useTransition

### What Is useTransition?

**Marks state updates as non-urgent (React 18+).**

```tsx
const [isPending, startTransition] = useTransition();
```

---

### Basic Example

```tsx
function TabContainer() {
  const [tab, setTab] = useState('home');
  const [isPending, startTransition] = useTransition();
  
  const selectTab = (newTab: string) => {
    startTransition(() => {
      setTab(newTab); // Non-urgent update
    });
  };
  
  return (
    <div>
      <button onClick={() => selectTab('home')}>Home</button>
      <button onClick={() => selectTab('profile')}>Profile</button>
      <button onClick={() => selectTab('settings')}>Settings</button>
      
      {isPending && <Spinner />}
      
      <div style={{ opacity: isPending ? 0.7 : 1 }}>
        {tab === 'home' && <HomeTab />}
        {tab === 'profile' && <ProfileTab />}
        {tab === 'settings' && <SettingsTab />}
      </div>
    </div>
  );
}
```

---

### Use Case: Expensive Rendering

```tsx
function Dashboard() {
  const [filter, setFilter] = useState('all');
  const [isPending, startTransition] = useTransition();
  
  const updateFilter = (newFilter: string) => {
    // Input stays responsive
    startTransition(() => {
      // This update can be interrupted
      setFilter(newFilter);
    });
  };
  
  return (
    <div>
      <select onChange={e => updateFilter(e.target.value)}>
        <option value="all">All</option>
        <option value="active">Active</option>
        <option value="completed">Completed</option>
      </select>
      
      {isPending ? (
        <div>Updating...</div>
      ) : (
        <ExpensiveChart filter={filter} />
      )}
    </div>
  );
}
```

---

## useId

### What Is useId?

**Generates unique IDs for accessibility (React 18+).**

```tsx
const id = useId();
```

---

### Basic Example

```tsx
function FormField({ label }: { label: string }) {
  const id = useId();
  
  return (
    <div>
      <label htmlFor={id}>{label}</label>
      <input id={id} />
    </div>
  );
}

// Usage - each field gets unique ID
function Form() {
  return (
    <form>
      <FormField label="Name" />
      <FormField label="Email" />
    </form>
  );
}
```

---

### Multiple Related IDs

```tsx
function Accordion({ title, children }: { title: string; children: ReactNode }) {
  const id = useId();
  const [isOpen, setIsOpen] = useState(false);
  
  return (
    <div>
      <button
        id={`${id}-button`}
        aria-expanded={isOpen}
        aria-controls={`${id}-panel`}
        onClick={() => setIsOpen(!isOpen)}
      >
        {title}
      </button>
      
      {isOpen && (
        <div
          id={`${id}-panel`}
          role="region"
          aria-labelledby={`${id}-button`}
        >
          {children}
        </div>
      )}
    </div>
  );
}
```

---

## useInsertionEffect

### What Is useInsertionEffect?

**For CSS-in-JS libraries - runs before DOM mutations (React 18+).**

```tsx
useInsertionEffect(() => {
  // Insert styles before DOM updates
}, [dependencies]);
```

**Timing:**
```
useInsertionEffect → DOM mutations → useLayoutEffect → Paint → useEffect
```

**Note**: You probably don't need this. It's for library authors building CSS-in-JS solutions.

---

## When to Use Advanced Hooks

### Decision Tree

```
Need to measure DOM or prevent flicker?
└─ Yes → useLayoutEffect
└─ No → useEffect

Need to expose methods to parent?
└─ Yes → Can you use props/callbacks?
    └─ No → useImperativeHandle
    └─ Yes → Use props (better)

Need to keep input responsive during expensive operation?
└─ Yes → useDeferredValue or useTransition

Need unique IDs for accessibility?
└─ Yes → useId

Building CSS-in-JS library?
└─ Yes → useInsertionEffect
└─ No → You don't need this
```

---

## Interview Questions

### Mid Level

**Q: When would you use useLayoutEffect instead of useEffect?**

✅ **Strong Answer**:
"useLayoutEffect is for visual measurements and preventing flicker.

**Timing difference:**
```
useEffect: Render → DOM update → Paint → useEffect
useLayoutEffect: Render → DOM update → useLayoutEffect → Paint
```

**Use useLayoutEffect when:**

**1. Measuring DOM:**
```tsx
function Tooltip({ targetRef }) {
  const [position, setPosition] = useState({ x: 0, y: 0 });
  
  useLayoutEffect(() => {
    const rect = targetRef.current.getBoundingClientRect();
    setPosition({ x: rect.left, y: rect.top });
  }, []);
  
  // Position set before paint - no flicker
}
```

**2. Preventing flicker:**
If you use useEffect here, tooltip would flash at (0,0) then jump to correct position.

**3. Synchronous DOM updates:**
- Scroll positioning
- Focus management
- Animation setup

**When NOT to use:**
- Data fetching (doesn't need to block paint)
- Event listeners
- Anything that doesn't affect visual layout

**Warning**: useLayoutEffect blocks browser paint. Keep it fast or UI feels janky.

In production, I've only needed useLayoutEffect a handful of times - mostly for tooltips and modals that need to position themselves based on target elements."

---

### Senior Level

**Q: Explain React 18's concurrent features: useDeferredValue and useTransition. How do they differ?**

✅ **Strong Answer**:
"Both help keep UI responsive during expensive updates, but they work differently.

**useDeferredValue:**
- Defers updating a VALUE
- Automatic - React decides when to update
- Useful when you receive value from props

```tsx
function SearchResults({ query }) {
  const deferredQuery = useDeferredValue(query);
  // Input updates immediately with latest query
  // Expensive search uses deferredQuery (lags behind)
  
  const results = useMemo(() => 
    expensiveSearch(deferredQuery), 
    [deferredQuery]
  );
}
```

**useTransition:**
- Marks state UPDATES as non-urgent
- Manual - you control what's deferred
- Useful when you own the state

```tsx
function TabContainer() {
  const [tab, setTab] = useState('home');
  const [isPending, startTransition] = useTransition();
  
  const selectTab = (newTab) => {
    startTransition(() => {
      setTab(newTab); // Non-urgent
    });
  };
  // Click registers immediately, tab render can be interrupted
}
```

**Key differences:**

| Feature | useDeferredValue | useTransition |
|---------|------------------|---------------|
| Controls | Value | Update |
| Returns | Deferred value | [isPending, start] |
| Use when | Receive from props | Own the state |
| Manual control | No | Yes |

**How they work internally:**

React can INTERRUPT low-priority updates:
```tsx
// High priority: User input
<input onChange={e => setValue(e.target.value)} />

// Low priority: Expensive render
startTransition(() => {
  setFilter(value); // Can be interrupted
});
```

If user types again, React abandons incomplete low-priority work and starts fresh.

**Real example:**

E-commerce product filter:
- Used useTransition for filter updates
- Category dropdown stayed responsive while 1000+ products re-rendered
- Without transition: dropdown felt laggy (300ms delay)
- With transition: dropdown instant, products update after

**Mental model**: 
- useDeferredValue: 'Use stale value while calculating new one'
- useTransition: 'This update can wait, keep input responsive'

Both enable Concurrent Rendering - React's ability to work on multiple versions of UI simultaneously."

---

## Summary

✅ **useLayoutEffect** - Before paint, for visual measurements  
✅ **useImperativeHandle** - Expose custom ref methods  
✅ **useDeferredValue** - Defer value updates (React 18)  
✅ **useTransition** - Mark updates as non-urgent (React 18)  
✅ **useId** - Generate unique IDs for accessibility  
✅ **useInsertionEffect** - For CSS-in-JS libraries  
✅ **Use sparingly** - Most apps only need common hooks  
✅ **Prefer useEffect** unless you have specific visual issues  

---

## Next Chapter

Continue to [Chapter 16: Custom Hooks - Real Production Use Cases](./16-custom-hooks.md)

---

**Chapter 15 Complete** ✅  
You now understand advanced hooks at a production engineer level.
