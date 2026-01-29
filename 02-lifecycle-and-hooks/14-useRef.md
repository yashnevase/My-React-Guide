# Chapter 14: useRef - Beyond DOM References

> "useRef is not just for accessing DOM nodes. It's React's escape hatch for mutable values."

---

## Table of Contents
- [What Is useRef Really?](#what-is-useref-really)
- [Basic DOM References](#basic-dom-references)
- [Mutable Values Between Renders](#mutable-values-between-renders)
- [useRef vs useState](#useref-vs-usestate)
- [Common Patterns](#common-patterns)
- [Advanced Use Cases](#advanced-use-cases)
- [Common Mistakes](#common-mistakes)
- [Production Patterns](#production-patterns)
- [Interview Questions](#interview-questions)
- [Practice Problems](#practice-problems)

---

## What Is useRef Really?

### Academic Answer (Junior)
"useRef gives you access to DOM elements."

### Production Answer (Senior)

**useRef is:**
1. **A mutable container** that persists across renders
2. **Doesn't trigger re-renders** when changed
3. **Perfect for DOM references** (but not limited to them)
4. **Storage for instance variables** in functional components
5. **Escape hatch for mutable values** React doesn't track

**Critical Insight**: Changing ref.current doesn't cause re-render. This is both powerful and dangerous.

---

## Basic DOM References

### Accessing DOM Elements

```tsx
import { useRef, useEffect } from 'react';

function AutoFocusInput() {
  const inputRef = useRef<HTMLInputElement>(null);
  
  useEffect(() => {
    // Access DOM node after mount
    inputRef.current?.focus();
  }, []);
  
  return <input ref={inputRef} />;
}
```

---

### Common DOM Operations

```tsx
function DOMOperations() {
  const divRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  
  const measureElement = () => {
    const div = divRef.current;
    if (div) {
      console.log('Width:', div.offsetWidth);
      console.log('Height:', div.offsetHeight);
      console.log('Scroll:', div.scrollTop);
    }
  };
  
  const playVideo = () => {
    videoRef.current?.play();
  };
  
  const drawOnCanvas = () => {
    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      ctx?.fillRect(0, 0, 100, 100);
    }
  };
  
  return (
    <div>
      <div ref={divRef}>Measured content</div>
      <video ref={videoRef} src="video.mp4" />
      <canvas ref={canvasRef} width={200} height={200} />
      
      <button onClick={measureElement}>Measure</button>
      <button onClick={playVideo}>Play</button>
      <button onClick={drawOnCanvas}>Draw</button>
    </div>
  );
}
```

---

### Forwarding Refs

```tsx
import { forwardRef, useRef } from 'react';

// Child component that forwards ref
const CustomInput = forwardRef<HTMLInputElement, { label: string }>(
  ({ label }, ref) => {
    return (
      <div>
        <label>{label}</label>
        <input ref={ref} />
      </div>
    );
  }
);

// Parent can access child's input
function Parent() {
  const inputRef = useRef<HTMLInputElement>(null);
  
  const focusInput = () => {
    inputRef.current?.focus();
  };
  
  return (
    <div>
      <CustomInput ref={inputRef} label="Name" />
      <button onClick={focusInput}>Focus Input</button>
    </div>
  );
}
```

---

## Mutable Values Between Renders

### Storing Previous Values

```tsx
function Component({ value }: { value: number }) {
  const prevValueRef = useRef<number>();
  
  useEffect(() => {
    prevValueRef.current = value;
  });
  
  const prevValue = prevValueRef.current;
  
  return (
    <div>
      <p>Current: {value}</p>
      <p>Previous: {prevValue}</p>
      {value !== prevValue && <p>Value changed!</p>}
    </div>
  );
}
```

---

### Storing Timeout/Interval IDs

```tsx
function Timer() {
  const [count, setCount] = useState(0);
  const timerRef = useRef<number>();
  
  const start = () => {
    if (timerRef.current) return; // Already running
    
    timerRef.current = window.setInterval(() => {
      setCount(c => c + 1);
    }, 1000);
  };
  
  const stop = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = undefined;
    }
  };
  
  useEffect(() => {
    return () => {
      // Cleanup on unmount
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, []);
  
  return (
    <div>
      <p>Count: {count}</p>
      <button onClick={start}>Start</button>
      <button onClick={stop}>Stop</button>
    </div>
  );
}
```

---

### Avoiding Stale Closures

```tsx
function LatestValueDemo() {
  const [count, setCount] = useState(0);
  const countRef = useRef(count);
  
  // Keep ref in sync with state
  useEffect(() => {
    countRef.current = count;
  }, [count]);
  
  useEffect(() => {
    const timer = setInterval(() => {
      // ❌ Stale: always uses initial count (0)
      console.log('State:', count);
      
      // ✅ Always current: uses ref
      console.log('Ref:', countRef.current);
    }, 1000);
    
    return () => clearInterval(timer);
  }, []); // Empty deps intentionally
  
  return (
    <button onClick={() => setCount(c => c + 1)}>
      Count: {count}
    </button>
  );
}
```

---

## useRef vs useState

### When to Use Each

```tsx
// useState: Triggers re-render
function CounterWithState() {
  const [count, setCount] = useState(0);
  
  return (
    <div>
      <p>Count: {count}</p>
      <button onClick={() => setCount(count + 1)}>+</button>
      {/* Component re-renders, UI updates */}
    </div>
  );
}

// useRef: No re-render
function CounterWithRef() {
  const countRef = useRef(0);
  
  const increment = () => {
    countRef.current += 1;
    console.log('Count:', countRef.current);
    // No re-render! UI doesn't update!
  };
  
  return (
    <div>
      <p>Count: {countRef.current}</p>
      <button onClick={increment}>+</button>
      {/* Clicking button doesn't update UI */}
    </div>
  );
}
```

---

### Comparison Table

| Feature | useState | useRef |
|---------|----------|--------|
| **Triggers re-render** | Yes | No |
| **Persists across renders** | Yes | Yes |
| **Mutable** | No (immutable) | Yes (mutable) |
| **Use for UI** | Yes | No |
| **Use for side effects** | No | Yes |
| **Initial value** | Direct | `.current` |

---

### Decision Guide

**Use useState when:**
- Value affects UI
- Need component to re-render when value changes
- Value is part of component's visual state

**Use useRef when:**
- Value doesn't affect UI
- Need to persist value without re-rendering
- Storing DOM references
- Storing mutable instance variables
- Caching values between renders

---

## Common Patterns

### Pattern 1: Previous Value Hook

```tsx
function usePrevious<T>(value: T): T | undefined {
  const ref = useRef<T>();
  
  useEffect(() => {
    ref.current = value;
  });
  
  return ref.current;
}

// Usage
function Component({ count }: { count: number }) {
  const prevCount = usePrevious(count);
  
  return (
    <div>
      <p>Now: {count}</p>
      <p>Before: {prevCount}</p>
      {prevCount !== undefined && prevCount < count && <p>Increased!</p>}
    </div>
  );
}
```

---

### Pattern 2: Debounced Input

```tsx
function useDebounce<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState(value);
  const timerRef = useRef<number>();
  
  useEffect(() => {
    // Clear previous timer
    if (timerRef.current) {
      clearTimeout(timerRef.current);
    }
    
    // Set new timer
    timerRef.current = window.setTimeout(() => {
      setDebouncedValue(value);
    }, delay);
    
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, [value, delay]);
  
  return debouncedValue;
}

// Usage
function SearchInput() {
  const [query, setQuery] = useState('');
  const debouncedQuery = useDebounce(query, 500);
  
  useEffect(() => {
    if (debouncedQuery) {
      searchAPI(debouncedQuery).then(setResults);
    }
  }, [debouncedQuery]);
  
  return (
    <input
      value={query}
      onChange={e => setQuery(e.target.value)}
      placeholder="Search..."
    />
  );
}
```

---

### Pattern 3: Click Outside Detector

```tsx
function useClickOutside(
  ref: RefObject<HTMLElement>,
  handler: () => void
) {
  useEffect(() => {
    const listener = (event: MouseEvent | TouchEvent) => {
      if (!ref.current || ref.current.contains(event.target as Node)) {
        return;
      }
      handler();
    };
    
    document.addEventListener('mousedown', listener);
    document.addEventListener('touchstart', listener);
    
    return () => {
      document.removeEventListener('mousedown', listener);
      document.removeEventListener('touchstart', listener);
    };
  }, [ref, handler]);
}

// Usage
function Dropdown() {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  
  useClickOutside(dropdownRef, () => setIsOpen(false));
  
  return (
    <div ref={dropdownRef}>
      <button onClick={() => setIsOpen(!isOpen)}>Toggle</button>
      {isOpen && <div className="menu">Menu content</div>}
    </div>
  );
}
```

---

### Pattern 4: Scroll to Element

```tsx
function ScrollableList() {
  const listRef = useRef<HTMLDivElement>(null);
  const [items, setItems] = useState<string[]>([]);
  
  const scrollToTop = () => {
    listRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  };
  
  const scrollToBottom = () => {
    const element = listRef.current;
    if (element) {
      element.scrollTo({
        top: element.scrollHeight,
        behavior: 'smooth'
      });
    }
  };
  
  return (
    <div>
      <button onClick={scrollToTop}>Top</button>
      <button onClick={scrollToBottom}>Bottom</button>
      
      <div
        ref={listRef}
        style={{ height: '300px', overflow: 'auto' }}
      >
        {items.map((item, i) => (
          <div key={i}>{item}</div>
        ))}
      </div>
    </div>
  );
}
```

---

### Pattern 5: Focus Management

```tsx
function FocusManager() {
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);
  
  const focusNext = (currentIndex: number) => {
    const nextIndex = currentIndex + 1;
    if (nextIndex < inputRefs.current.length) {
      inputRefs.current[nextIndex]?.focus();
    }
  };
  
  const handleKeyDown = (index: number) => (
    e: React.KeyboardEvent<HTMLInputElement>
  ) => {
    if (e.key === 'Enter') {
      focusNext(index);
    }
  };
  
  return (
    <form>
      {[0, 1, 2, 3].map(i => (
        <input
          key={i}
          ref={el => { inputRefs.current[i] = el; }}
          onKeyDown={handleKeyDown(i)}
          placeholder={`Field ${i + 1}`}
        />
      ))}
    </form>
  );
}
```

---

## Advanced Use Cases

### Measuring Elements

```tsx
function useMeasure<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [dimensions, setDimensions] = useState({
    width: 0,
    height: 0
  });
  
  useEffect(() => {
    const measure = () => {
      if (ref.current) {
        setDimensions({
          width: ref.current.offsetWidth,
          height: ref.current.offsetHeight
        });
      }
    };
    
    measure();
    window.addEventListener('resize', measure);
    
    return () => window.removeEventListener('resize', measure);
  }, []);
  
  return { ref, dimensions };
}

// Usage
function Component() {
  const { ref, dimensions } = useMeasure<HTMLDivElement>();
  
  return (
    <div>
      <div ref={ref}>
        Measure me!
      </div>
      <p>Width: {dimensions.width}px</p>
      <p>Height: {dimensions.height}px</p>
    </div>
  );
}
```

---

### Intersection Observer

```tsx
function useInView(options?: IntersectionObserverInit) {
  const ref = useRef<HTMLDivElement>(null);
  const [isInView, setIsInView] = useState(false);
  
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    
    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsInView(entry.isIntersecting);
      },
      options
    );
    
    observer.observe(element);
    
    return () => {
      observer.disconnect();
    };
  }, [options]);
  
  return { ref, isInView };
}

// Usage
function LazyImage({ src }: { src: string }) {
  const { ref, isInView } = useInView({ threshold: 0.1 });
  
  return (
    <div ref={ref}>
      {isInView ? (
        <img src={src} alt="Lazy loaded" />
      ) : (
        <div style={{ height: '200px', background: '#ddd' }}>
          Loading...
        </div>
      )}
    </div>
  );
}
```

---

### Animation with requestAnimationFrame

```tsx
function useAnimationFrame(callback: (deltaTime: number) => void) {
  const requestRef = useRef<number>();
  const previousTimeRef = useRef<number>();
  
  useEffect(() => {
    const animate = (time: number) => {
      if (previousTimeRef.current !== undefined) {
        const deltaTime = time - previousTimeRef.current;
        callback(deltaTime);
      }
      previousTimeRef.current = time;
      requestRef.current = requestAnimationFrame(animate);
    };
    
    requestRef.current = requestAnimationFrame(animate);
    
    return () => {
      if (requestRef.current) {
        cancelAnimationFrame(requestRef.current);
      }
    };
  }, [callback]);
}

// Usage
function AnimatedBox() {
  const [position, setPosition] = useState(0);
  
  useAnimationFrame(deltaTime => {
    setPosition(prev => (prev + deltaTime * 0.1) % 500);
  });
  
  return (
    <div
      style={{
        position: 'absolute',
        left: `${position}px`,
        width: '50px',
        height: '50px',
        background: 'blue'
      }}
    />
  );
}
```

---

## Common Mistakes

### Mistake 1: Reading ref.current in Render

```tsx
// ❌ Bad: Reading ref during render
function Component() {
  const ref = useRef(0);
  ref.current += 1; // Mutating during render!
  
  return <div>Render count: {ref.current}</div>;
  // Inconsistent behavior, breaks React rules
}

// ✅ Good: Read in effect or event handler
function Component() {
  const ref = useRef(0);
  
  useEffect(() => {
    ref.current += 1;
    console.log('Render count:', ref.current);
  });
  
  return <div>Component</div>;
}
```

---

### Mistake 2: Expecting Re-render on ref.current Change

```tsx
// ❌ Bad: Expecting UI to update
function Component() {
  const countRef = useRef(0);
  
  const increment = () => {
    countRef.current += 1;
    // UI doesn't update! No re-render!
  };
  
  return (
    <div>
      <p>Count: {countRef.current}</p>
      <button onClick={increment}>+</button>
    </div>
  );
}

// ✅ Good: Use useState for UI
function Component() {
  const [count, setCount] = useState(0);
  
  return (
    <div>
      <p>Count: {count}</p>
      <button onClick={() => setCount(count + 1)}>+</button>
    </div>
  );
}
```

---

### Mistake 3: Creating New Ref in Render

```tsx
// ❌ Bad: New ref every render
function Component() {
  const ref = useRef(Math.random()); // New ref each render!
  return <div>{ref.current}</div>;
}

// ✅ Good: Lazy initialization
function Component() {
  const ref = useRef<number>();
  
  if (ref.current === undefined) {
    ref.current = Math.random();
  }
  
  return <div>{ref.current}</div>;
}
```

---

### Mistake 4: Not Checking for null

```tsx
// ❌ Bad: Assuming ref exists
function Component() {
  const inputRef = useRef<HTMLInputElement>(null);
  
  const focus = () => {
    inputRef.current.focus(); // Runtime error if null!
  };
  
  return <input ref={inputRef} />;
}

// ✅ Good: Check for null
function Component() {
  const inputRef = useRef<HTMLInputElement>(null);
  
  const focus = () => {
    inputRef.current?.focus(); // Optional chaining
    // or
    if (inputRef.current) {
      inputRef.current.focus();
    }
  };
  
  return <input ref={inputRef} />;
}
```

---

## Production Patterns

### Pattern 1: Form Field Registration

```tsx
function Form() {
  const fieldsRef = useRef<Record<string, HTMLInputElement>>({});
  
  const registerField = (name: string) => (el: HTMLInputElement | null) => {
    if (el) {
      fieldsRef.current[name] = el;
    } else {
      delete fieldsRef.current[name];
    }
  };
  
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    const formData: Record<string, string> = {};
    Object.entries(fieldsRef.current).forEach(([name, input]) => {
      formData[name] = input.value;
    });
    
    console.log('Form data:', formData);
  };
  
  return (
    <form onSubmit={handleSubmit}>
      <input ref={registerField('email')} name="email" />
      <input ref={registerField('password')} name="password" type="password" />
      <button type="submit">Submit</button>
    </form>
  );
}
```

---

### Pattern 2: Throttled Callback

```tsx
function useThrottledCallback<T extends (...args: any[]) => any>(
  callback: T,
  delay: number
): T {
  const timeoutRef = useRef<number>();
  const callbackRef = useRef(callback);
  
  // Keep callback fresh
  useEffect(() => {
    callbackRef.current = callback;
  }, [callback]);
  
  const throttledCallback = useRef(((...args: any[]) => {
    if (timeoutRef.current) return;
    
    callbackRef.current(...args);
    
    timeoutRef.current = window.setTimeout(() => {
      timeoutRef.current = undefined;
    }, delay);
  }) as T);
  
  return throttledCallback.current;
}

// Usage
function ScrollTracker() {
  const handleScroll = useThrottledCallback(() => {
    console.log('Scroll position:', window.scrollY);
  }, 100); // Max once per 100ms
  
  useEffect(() => {
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, [handleScroll]);
  
  return <div>Scroll tracking active</div>;
}
```

---

### Pattern 3: Canvas Drawing

```tsx
function Canvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const isDrawing = useRef(false);
  const lastPos = useRef({ x: 0, y: 0 });
  
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    
    const startDrawing = (e: MouseEvent) => {
      isDrawing.current = true;
      const rect = canvas.getBoundingClientRect();
      lastPos.current = {
        x: e.clientX - rect.left,
        y: e.clientY - rect.top
      };
    };
    
    const draw = (e: MouseEvent) => {
      if (!isDrawing.current) return;
      
      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      
      ctx.beginPath();
      ctx.moveTo(lastPos.current.x, lastPos.current.y);
      ctx.lineTo(x, y);
      ctx.stroke();
      
      lastPos.current = { x, y };
    };
    
    const stopDrawing = () => {
      isDrawing.current = false;
    };
    
    canvas.addEventListener('mousedown', startDrawing);
    canvas.addEventListener('mousemove', draw);
    canvas.addEventListener('mouseup', stopDrawing);
    canvas.addEventListener('mouseleave', stopDrawing);
    
    return () => {
      canvas.removeEventListener('mousedown', startDrawing);
      canvas.removeEventListener('mousemove', draw);
      canvas.removeEventListener('mouseup', stopDrawing);
      canvas.removeEventListener('mouseleave', stopDrawing);
    };
  }, []);
  
  return (
    <canvas
      ref={canvasRef}
      width={500}
      height={500}
      style={{ border: '1px solid black' }}
    />
  );
}
```

---

## Interview Questions

### Junior Level

**Q: What is useRef and what are its common use cases?**

✅ **Strong Answer**:
"useRef is a React Hook that returns a mutable ref object whose `.current` property persists across renders without causing re-renders when changed.

**Common use cases:**

**1. DOM references:**
```tsx
const inputRef = useRef<HTMLInputElement>(null);

useEffect(() => {
  inputRef.current?.focus();
}, []);

return <input ref={inputRef} />;
```

**2. Storing mutable values:**
```tsx
const timerRef = useRef<number>();

const start = () => {
  timerRef.current = setInterval(() => {
    console.log('tick');
  }, 1000);
};

const stop = () => {
  clearInterval(timerRef.current);
};
```

**3. Keeping previous values:**
```tsx
const prevCountRef = useRef<number>();

useEffect(() => {
  prevCountRef.current = count;
});
```

**Key characteristics:**
- Doesn't trigger re-render when `.current` changes
- Persists across renders (unlike regular variables)
- Mutable (unlike state)

In production, I use useRef for DOM access, storing timer IDs, and avoiding stale closures in effects."

---

**Q: What's the difference between useRef and useState?**

✅ **Strong Answer**:
"Both persist across renders, but they behave very differently:

**useState:**
- Triggers re-render when updated
- Immutable (create new value)
- For values that affect UI
```tsx
const [count, setCount] = useState(0);
setCount(1); // Component re-renders
```

**useRef:**
- No re-render when updated
- Mutable (change `.current`)
- For values that don't affect UI
```tsx
const countRef = useRef(0);
countRef.current = 1; // No re-render!
```

**Example showing difference:**
```tsx
function Demo() {
  const [stateCount, setStateCount] = useState(0);
  const refCount = useRef(0);
  
  return (
    <div>
      <p>State: {stateCount}</p>
      <p>Ref: {refCount.current}</p>
      
      <button onClick={() => setStateCount(stateCount + 1)}>
        State + (UI updates)
      </button>
      
      <button onClick={() => { refCount.current += 1; }}>
        Ref + (UI does NOT update!)
      </button>
    </div>
  );
}
```

**When to use each:**
- useState: Values that determine what UI shows
- useRef: Timer IDs, previous values, DOM nodes, anything that doesn't affect UI"

---

### Mid Level

**Q: How do you avoid stale closures in useEffect with useRef?**

✅ **Strong Answer**:
"Stale closures occur when useEffect captures values from first render and never updates.

**Problem:**
```tsx
function Component() {
  const [count, setCount] = useState(0);
  
  useEffect(() => {
    const timer = setInterval(() => {
      console.log('Count:', count); // Always 0!
      setCount(count + 1); // Always sets to 1
    }, 1000);
    
    return () => clearInterval(timer);
  }, []); // Empty deps - captures initial count (0)
}
```

**Solution 1: Functional state update**
```tsx
useEffect(() => {
  const timer = setInterval(() => {
    setCount(prev => prev + 1); // Always uses current value
  }, 1000);
  
  return () => clearInterval(timer);
}, []);
```

**Solution 2: useRef to track latest value**
```tsx
function Component() {
  const [count, setCount] = useState(0);
  const countRef = useRef(count);
  
  // Keep ref in sync
  useEffect(() => {
    countRef.current = count;
  }, [count]);
  
  useEffect(() => {
    const timer = setInterval(() => {
      console.log('Count:', countRef.current); // Always current!
      setCount(prev => prev + 1);
    }, 1000);
    
    return () => clearInterval(timer);
  }, []);
}
```

**When I use each:**
- Functional updates: When I just need to update state
- useRef: When I need to READ current value in callbacks

**Real example:**
Chat app where interval checks for new messages. Used ref to track userId so interval always checks correct user without recreating interval on every userId change."

---

### Senior Level

**Q: Explain how refs work internally and why they don't cause re-renders. How would you implement useRef?**

✅ **Strong Answer**:
"Refs are stored in React's fiber tree, similar to state, but with a key difference: changing refs doesn't mark the fiber as needing update.

**Simplified implementation:**
```javascript
function useRef(initialValue) {
  // Get current hook from fiber
  const hook = getCurrentHook();
  
  // Initialize on first render
  if (hook.ref === undefined) {
    hook.ref = { current: initialValue };
  }
  
  // Return same object every render (stable reference)
  return hook.ref;
}
```

**Why no re-render:**
```javascript
// useState marks fiber as dirty
function useState(initialValue) {
  // ...
  const setState = (newValue) => {
    hook.state = newValue;
    markFiberAsNeedsUpdate(fiber); // ← Schedules re-render
  };
  return [hook.state, setState];
}

// useRef doesn't mark fiber as dirty
function useRef(initialValue) {
  // ...
  return hook.ref; // Just returns object
  // No markFiberAsNeedsUpdate!
}
```

**Internal storage:**
```javascript
// Fiber node structure
{
  memoizedState: {
    // First hook (useState)
    state: 0,
    next: {
      // Second hook (useRef)
      ref: { current: 'value' },
      next: null
    }
  }
}
```

**Key insights:**

1. **Stable reference**: Same `{ current }` object returned every render
2. **No reconciliation**: React doesn't track ref.current changes
3. **Mutation is safe**: Because React doesn't care about ref changes
4. **Hook rules apply**: Position-based like all hooks

**Real-world implication:**
I built a video player where playback state (current time, volume) was in refs. Scrubbing timeline updated ref.current 60x/second without re-rendering - smooth performance. State held only UI-relevant values (isPlaying, isFullscreen) that needed visual updates.

**Comparison with useState:**
- useState: Immutable API → track changes → schedule updates
- useRef: Mutable API → no tracking → no updates

This is why refs are React's 'escape hatch' - you can mutate without React knowing."

---

## Practice Problems

### Problem 1: Auto-scroll Chat

Build a chat component that auto-scrolls to bottom when new messages arrive, but preserves scroll position if user scrolled up.

### Problem 2: Click Counter

Create a component that tracks total clicks across all buttons using refs (without triggering re-renders).

### Problem 3: Form Validation

Build a form that validates fields on blur using refs to store validation state without re-rendering on every keystroke.

---

## Summary

✅ **useRef persists across renders** without causing re-renders  
✅ **Mutable `.current` property** - change without triggering updates  
✅ **Perfect for DOM access** - focus, measure, animate  
✅ **Store instance variables** - timer IDs, previous values  
✅ **Avoid stale closures** - track latest values in effects  
✅ **Use useState for UI**, useRef for non-UI values  
✅ **Always check for null** when accessing DOM refs  
✅ **forwardRef** to expose refs from custom components  

---

## Next Chapter

Continue to [Chapter 15: Advanced Hooks](./15-advanced-hooks.md)

---

**Chapter 14 Complete** ✅  
You now understand useRef at a production engineer level.
