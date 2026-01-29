# Chapter 13: useCallback & useMemo - Performance Optimization

> "Premature optimization is the root of all evil. But knowing when to optimize separates juniors from seniors."

---

## Table of Contents
- [What Are These Hooks Really?](#what-are-these-hooks-really)
- [useMemo Deep Dive](#usememo-deep-dive)
- [useCallback Deep Dive](#usecallback-deep-dive)
- [When to Use (and When NOT to)](#when-to-use-and-when-not-to)
- [Common Patterns](#common-patterns)
- [Common Mistakes](#common-mistakes)
- [Performance Implications](#performance-implications)
- [Production Examples](#production-examples)
- [Interview Questions](#interview-questions)
- [Practice Problems](#practice-problems)

---

## What Are These Hooks Really?

### Academic Answer (Junior)
"useMemo and useCallback cache values for performance."

### Production Answer (Senior)

**useMemo**: Caches the **result of a computation**
```jsx
const expensiveValue = useMemo(() => computeExpensiveValue(a, b), [a, b]);
```

**useCallback**: Caches a **function itself**
```jsx
const memoizedCallback = useCallback(() => doSomething(a, b), [a, b]);
```

**Critical Insight**: 
```jsx
// These are equivalent:
useCallback(fn, deps) === useMemo(() => fn, deps)
```

useCallback is syntactic sugar for memoizing functions.

**Both solve the same problem**: Prevent unnecessary re-renders by stabilizing references.

---

## useMemo Deep Dive

### Basic Usage

```jsx
function Component({ items }) {
  // Without useMemo: Runs on EVERY render
  const total = items.reduce((sum, item) => sum + item.price, 0);
  
  // With useMemo: Only runs when items changes
  const total = useMemo(
    () => items.reduce((sum, item) => sum + item.price, 0),
    [items]
  );
  
  return <div>Total: ${total}</div>;
}
```

---

### When useMemo Actually Helps

```jsx
function DataTable({ data }) {
  // Expensive computation
  const processedData = useMemo(() => {
    return data
      .filter(row => row.active)
      .map(row => ({
        ...row,
        fullName: `${row.firstName} ${row.lastName}`,
        ageInMonths: row.age * 12
      }))
      .sort((a, b) => a.fullName.localeCompare(b.fullName));
  }, [data]);
  
  return (
    <table>
      {processedData.map(row => (
        <tr key={row.id}>
          <td>{row.fullName}</td>
          <td>{row.ageInMonths}</td>
        </tr>
      ))}
    </table>
  );
}
```

**Benefit**: If component re-renders for other reasons (parent re-render, unrelated state change), processedData isn't recalculated.

---

### useMemo for Reference Stability

```jsx
function Parent() {
  const [count, setCount] = useState(0);
  
  // ❌ New object every render
  const config = { apiUrl: '/api', timeout: 5000 };
  
  return (
    <div>
      <button onClick={() => setCount(count + 1)}>Count: {count}</button>
      <ExpensiveChild config={config} />
    </div>
  );
}

const ExpensiveChild = React.memo(({ config }) => {
  console.log('ExpensiveChild rendered');
  // Expensive render
  return <div>Child</div>;
});

// Problem: ExpensiveChild re-renders every Parent render
// because config is a new object each time

// ✅ Solution: useMemo for stable reference
function Parent() {
  const [count, setCount] = useState(0);
  
  const config = useMemo(
    () => ({ apiUrl: '/api', timeout: 5000 }),
    [] // Never changes
  );
  
  return (
    <div>
      <button onClick={() => setCount(count + 1)}>Count: {count}</button>
      <ExpensiveChild config={config} />
    </div>
  );
}

// Now ExpensiveChild only re-renders when config actually changes
```

---

## useCallback Deep Dive

### Basic Usage

```jsx
function Parent() {
  const [count, setCount] = useState(0);
  
  // ❌ New function every render
  const handleClick = () => {
    console.log('Clicked');
  };
  
  // ✅ Stable function reference
  const handleClick = useCallback(() => {
    console.log('Clicked');
  }, []); // No dependencies
  
  return <Child onClick={handleClick} />;
}

const Child = React.memo(({ onClick }) => {
  console.log('Child rendered');
  return <button onClick={onClick}>Click me</button>;
});
```

---

### useCallback with Dependencies

```jsx
function SearchBox() {
  const [query, setQuery] = useState('');
  const [filters, setFilters] = useState({ category: 'all' });
  
  // Recreates when query OR filters change
  const handleSearch = useCallback(() => {
    searchAPI(query, filters).then(results => {
      console.log(results);
    });
  }, [query, filters]);
  
  return (
    <div>
      <input value={query} onChange={e => setQuery(e.target.value)} />
      <SearchButton onSearch={handleSearch} />
    </div>
  );
}
```

---

### Common useCallback Pattern: Event Handlers

```jsx
function TodoList() {
  const [todos, setTodos] = useState([]);
  
  // ❌ Bad: New function on every render
  const handleToggle = (id) => {
    setTodos(prev => 
      prev.map(todo => 
        todo.id === id ? { ...todo, done: !todo.done } : todo
      )
    );
  };
  
  return (
    <ul>
      {todos.map(todo => (
        <TodoItem 
          key={todo.id} 
          todo={todo}
          onToggle={handleToggle} // New function every render!
        />
      ))}
    </ul>
  );
}

const TodoItem = React.memo(({ todo, onToggle }) => {
  return (
    <li onClick={() => onToggle(todo.id)}>
      {todo.text}
    </li>
  );
});

// All TodoItems re-render when any todo changes!

// ✅ Better: useCallback
const handleToggle = useCallback((id) => {
  setTodos(prev => 
    prev.map(todo => 
      todo.id === id ? { ...todo, done: !todo.done } : todo
    )
  );
}, []); // No dependencies (uses functional setState)

// Now only the toggled TodoItem re-renders
```

---

## When to Use (and When NOT to)

### ❌ When NOT to Use

#### 1. Simple Calculations

```jsx
// ❌ Overkill: useMemo for simple calculation
function Component({ a, b }) {
  const sum = useMemo(() => a + b, [a, b]);
  return <div>{sum}</div>;
}

// ✅ Just calculate directly
function Component({ a, b }) {
  const sum = a + b; // This is faster than useMemo!
  return <div>{sum}</div>;
}
```

**Why**: useMemo has overhead. For simple operations, the overhead costs more than the computation.

---

#### 2. Every Function/Value

```jsx
// ❌ Bad: Over-optimization
function Component() {
  const name = useMemo(() => 'Alice', []); // 🤦
  const age = useMemo(() => 30, []); // 🤦
  const handleClick = useCallback(() => console.log('Hi'), []); // Maybe unnecessary
  
  return <div onClick={handleClick}>{name}, {age}</div>;
}

// ✅ Good: Only optimize when needed
function Component() {
  const name = 'Alice';
  const age = 30;
  const handleClick = () => console.log('Hi');
  
  return <div onClick={handleClick}>{name}, {age}</div>;
}
```

**Rule**: Don't use useMemo/useCallback until you have a performance problem.

---

#### 3. Primitives That Change Often

```jsx
// ❌ Pointless: count changes often anyway
function Counter() {
  const [count, setCount] = useState(0);
  
  const doubledCount = useMemo(() => count * 2, [count]);
  // count changes → useMemo recalculates → no benefit
  
  return <div>{doubledCount}</div>;
}
```

---

### ✅ When to Use

#### 1. Expensive Computations

```jsx
// ✅ Good: Filtering/sorting large datasets
function DataTable({ data }) {
  const sortedData = useMemo(() => {
    return [...data].sort((a, b) => a.name.localeCompare(b.name));
  }, [data]);
  // Expensive sort only runs when data changes
}
```

**Benchmark first**: Is it actually expensive?

```jsx
console.time('computation');
const result = expensiveFunction();
console.timeEnd('computation');
// If < 5ms, don't bother with useMemo
```

---

#### 2. Stabilizing Dependencies for Other Hooks

```jsx
// ✅ Good: Stabilize object for useEffect
function Component({ userId }) {
  const options = useMemo(
    () => ({ userId, includeDetails: true }),
    [userId]
  );
  
  useEffect(() => {
    fetchData(options).then(setData);
  }, [options]); // options reference stable unless userId changes
}
```

---

#### 3. Preventing Re-renders of Memoized Children

```jsx
// ✅ Good: Child is expensive, props need stability
function Parent() {
  const [count, setCount] = useState(0);
  
  const config = useMemo(() => ({ theme: 'dark' }), []);
  const handleSave = useCallback(() => saveData(), []);
  
  return (
    <div>
      <button onClick={() => setCount(count + 1)}>Count: {count}</button>
      <ExpensiveChild config={config} onSave={handleSave} />
    </div>
  );
}

const ExpensiveChild = React.memo(({ config, onSave }) => {
  // Expensive render (1000+ components, heavy computation)
  return <div>...</div>;
});
```

---

## Common Patterns

### Pattern 1: Memoizing Context Values

```jsx
function ThemeProvider({ children }) {
  const [theme, setTheme] = useState('light');
  
  // ✅ CRITICAL: Memoize context value
  const value = useMemo(
    () => ({ theme, setTheme }),
    [theme]
  );
  
  return (
    <ThemeContext.Provider value={value}>
      {children}
    </ThemeContext.Provider>
  );
}

// Without useMemo: All consumers re-render on EVERY Provider render
// With useMemo: Consumers only re-render when theme changes
```

---

### Pattern 2: Expensive Filtering/Searching

```jsx
function SearchableList({ items, query }) {
  const filteredItems = useMemo(() => {
    if (!query) return items;
    
    const lowerQuery = query.toLowerCase();
    return items.filter(item =>
      item.name.toLowerCase().includes(lowerQuery) ||
      item.description.toLowerCase().includes(lowerQuery)
    );
  }, [items, query]);
  
  return (
    <ul>
      {filteredItems.map(item => (
        <li key={item.id}>{item.name}</li>
      ))}
    </ul>
  );
}
```

---

### Pattern 3: Derived Complex State

```jsx
function ShoppingCart({ items }) {
  const cartSummary = useMemo(() => {
    const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const tax = subtotal * 0.1;
    const shipping = subtotal > 50 ? 0 : 5.99;
    const total = subtotal + tax + shipping;
    
    return { subtotal, tax, shipping, total };
  }, [items]);
  
  return (
    <div>
      <p>Subtotal: ${cartSummary.subtotal}</p>
      <p>Tax: ${cartSummary.tax}</p>
      <p>Shipping: ${cartSummary.shipping}</p>
      <p>Total: ${cartSummary.total}</p>
    </div>
  );
}
```

---

### Pattern 4: Event Handler with Closure

```jsx
function Form() {
  const [formData, setFormData] = useState({ name: '', email: '' });
  const [submitting, setSubmitting] = useState(false);
  
  const handleSubmit = useCallback(async (e) => {
    e.preventDefault();
    setSubmitting(true);
    
    try {
      await submitForm(formData);
      alert('Success!');
    } catch (error) {
      alert('Error: ' + error.message);
    } finally {
      setSubmitting(false);
    }
  }, [formData]); // Recreate when formData changes
  
  return (
    <form onSubmit={handleSubmit}>
      <input
        value={formData.name}
        onChange={e => setFormData({ ...formData, name: e.target.value })}
      />
      <button type="submit" disabled={submitting}>Submit</button>
    </form>
  );
}
```

---

## Common Mistakes

### Mistake 1: Missing Dependencies

```jsx
// ❌ Bad: count not in dependencies
function Component() {
  const [count, setCount] = useState(0);
  const [name, setName] = useState('Alice');
  
  const expensiveValue = useMemo(() => {
    return count * 100; // Uses count
  }, [name]); // But only depends on name!
  
  // expensiveValue never updates when count changes
}

// ✅ Fix: Include all dependencies
const expensiveValue = useMemo(() => {
  return count * 100;
}, [count]);
```

**Use eslint-plugin-react-hooks** to catch these automatically.

---

### Mistake 2: Memoizing Everything

```jsx
// ❌ Bad: Over-engineering
function Component({ a, b }) {
  const sum = useMemo(() => a + b, [a, b]); // Unnecessary
  const product = useMemo(() => a * b, [a, b]); // Unnecessary
  const greeting = useMemo(() => 'Hello', []); // Ridiculous
  
  const handleClick = useCallback(() => console.log('Hi'), []); // Maybe unnecessary
  
  return <div onClick={handleClick}>{sum} {product} {greeting}</div>;
}

// ✅ Good: Only optimize when there's benefit
function Component({ a, b }) {
  const sum = a + b;
  const product = a * b;
  const greeting = 'Hello';
  
  const handleClick = () => console.log('Hi');
  
  return <div onClick={handleClick}>{sum} {product} {greeting}</div>;
}
```

**Motto**: Profile first, optimize second.

---

### Mistake 3: Inline Object in Dependencies

```jsx
// ❌ Bad: Inline object creates new reference
const memoizedValue = useMemo(() => {
  return expensiveComputation(data);
}, [{ id: userId }]); // New object every render!

// useMemo recalculates every time, defeating the purpose

// ✅ Fix: Use primitive values
const memoizedValue = useMemo(() => {
  return expensiveComputation(data);
}, [userId]);
```

---

### Mistake 4: Forgetting React.memo

```jsx
// ❌ Incomplete: useCallback without React.memo
function Parent() {
  const handleClick = useCallback(() => {
    console.log('Clicked');
  }, []);
  
  return <Child onClick={handleClick} />;
}

function Child({ onClick }) {
  // Re-renders anyway because not memoized!
  return <button onClick={onClick}>Click</button>;
}

// ✅ Complete: useCallback + React.memo
const Child = React.memo(({ onClick }) => {
  return <button onClick={onClick}>Click</button>;
});
```

**Remember**: useCallback alone doesn't prevent re-renders. You need React.memo on the child.

---

## Performance Implications

### Measuring Impact

```jsx
function Component({ data }) {
  // Measure without useMemo
  console.time('without-memo');
  const processed = processData(data);
  console.timeEnd('without-memo');
  
  // vs with useMemo
  const processed = useMemo(() => {
    console.time('with-memo');
    const result = processData(data);
    console.timeEnd('with-memo');
    return result;
  }, [data]);
}
```

**Guideline**: 
- If computation takes < 5ms, don't memoize
- If computation takes > 50ms, definitely memoize
- Between 5-50ms, profile and decide

---

### useMemo/useCallback Overhead

```jsx
// useMemo has overhead:
// 1. Function call
// 2. Dependency comparison
// 3. Memory for cached value

// Simple calculation: overhead > benefit
const sum = useMemo(() => a + b, [a, b]);
// Overhead: ~0.1ms
// Calculation: ~0.001ms
// Net: SLOWER

// Complex calculation: benefit > overhead
const filtered = useMemo(() => largeArray.filter(...), [largeArray]);
// Overhead: ~0.1ms
// Calculation: ~50ms
// Net: FASTER (if dependencies don't change often)
```

---

## Production Examples

### Example 1: Large Data Table

```jsx
function DataTable({ data, filters, sortConfig }) {
  // Step 1: Filter
  const filteredData = useMemo(() => {
    return data.filter(row => {
      if (filters.status && row.status !== filters.status) return false;
      if (filters.search && !row.name.includes(filters.search)) return false;
      return true;
    });
  }, [data, filters]);
  
  // Step 2: Sort
  const sortedData = useMemo(() => {
    if (!sortConfig.column) return filteredData;
    
    return [...filteredData].sort((a, b) => {
      const aVal = a[sortConfig.column];
      const bVal = b[sortConfig.column];
      const modifier = sortConfig.direction === 'asc' ? 1 : -1;
      
      if (aVal < bVal) return -1 * modifier;
      if (aVal > bVal) return 1 * modifier;
      return 0;
    });
  }, [filteredData, sortConfig]);
  
  // Stable handlers
  const handleSort = useCallback((column) => {
    setSortConfig(prev => ({
      column,
      direction: prev.column === column && prev.direction === 'asc' ? 'desc' : 'asc'
    }));
  }, []);
  
  return (
    <table>
      <TableHeader onSort={handleSort} />
      <tbody>
        {sortedData.map(row => (
          <TableRow key={row.id} data={row} />
        ))}
      </tbody>
    </table>
  );
}
```

**Impact**: On 10,000 row table, reduced re-render time from 500ms to 16ms.

---

### Example 2: Autocomplete Search

```jsx
function Autocomplete({ items }) {
  const [query, setQuery] = useState('');
  
  const suggestions = useMemo(() => {
    if (query.length < 2) return [];
    
    const lowerQuery = query.toLowerCase();
    
    return items
      .filter(item => item.name.toLowerCase().includes(lowerQuery))
      .slice(0, 10) // Limit to 10 suggestions
      .map(item => ({
        ...item,
        highlightedName: highlightMatch(item.name, query)
      }));
  }, [items, query]);
  
  const handleSelect = useCallback((item) => {
    setQuery(item.name);
    onSelect(item);
  }, [onSelect]);
  
  return (
    <div>
      <input 
        value={query}
        onChange={e => setQuery(e.target.value)}
      />
      <SuggestionList 
        suggestions={suggestions}
        onSelect={handleSelect}
      />
    </div>
  );
}

const SuggestionList = React.memo(({ suggestions, onSelect }) => {
  return (
    <ul>
      {suggestions.map(item => (
        <li key={item.id} onClick={() => onSelect(item)}>
          {item.highlightedName}
        </li>
      ))}
    </ul>
  );
});
```

---

### Example 3: Form with Expensive Validation

```jsx
function RegistrationForm() {
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    password: ''
  });
  
  // Expensive: Check username against 100k existing users
  const usernameAvailable = useMemo(() => {
    if (formData.username.length < 3) return null;
    
    // Simulate expensive check
    return !existingUsernames.includes(formData.username.toLowerCase());
  }, [formData.username]);
  
  // Expensive: Password strength calculation
  const passwordStrength = useMemo(() => {
    return calculatePasswordStrength(formData.password);
  }, [formData.password]);
  
  const formValid = useMemo(() => {
    return (
      formData.username.length >= 3 &&
      usernameAvailable &&
      formData.email.includes('@') &&
      passwordStrength >= 3
    );
  }, [formData, usernameAvailable, passwordStrength]);
  
  const handleSubmit = useCallback(async (e) => {
    e.preventDefault();
    if (formValid) {
      await submitRegistration(formData);
    }
  }, [formData, formValid]);
  
  return (
    <form onSubmit={handleSubmit}>
      <input
        value={formData.username}
        onChange={e => setFormData({ ...formData, username: e.target.value })}
      />
      {usernameAvailable === false && <span>Username taken</span>}
      
      <input
        type="password"
        value={formData.password}
        onChange={e => setFormData({ ...formData, password: e.target.value })}
      />
      <PasswordStrengthMeter strength={passwordStrength} />
      
      <button type="submit" disabled={!formValid}>Register</button>
    </form>
  );
}
```

---

## Interview Questions

### Junior Level

**Q1: What's the difference between useMemo and useCallback?**

✅ **Strong Answer**:
"Both are performance optimization hooks that cache values between renders:

**useMemo**: Caches the **result** of a computation
```jsx
const total = useMemo(() => items.reduce((sum, item) => sum + item.price, 0), [items]);
```
Returns the computed value (a number in this case).

**useCallback**: Caches a **function**
```jsx
const handleClick = useCallback(() => console.log('Clicked'), []);
```
Returns the function itself.

They're actually equivalent:
```jsx
useCallback(fn, deps) === useMemo(() => fn, deps)
```

**When to use each:**
- useMemo: Cache expensive calculations
- useCallback: Stabilize function references (prevent child re-renders)

Both require dependencies array - they recalculate/recreate when dependencies change."

---

### Mid Level

**Q2: When should you NOT use useMemo or useCallback?**

✅ **Strong Answer**:
"Don't use them by default. Only use when you have a specific performance problem.

**Don't use when:**

1. **Simple calculations** - overhead > benefit
```jsx
// ❌ Overkill
const sum = useMemo(() => a + b, [a, b]);

// ✅ Just calculate
const sum = a + b;
```

2. **Value changes frequently anyway**
```jsx
// ❌ Pointless - count changes every click
const doubled = useMemo(() => count * 2, [count]);
```

3. **No memoized children** - useCallback without React.memo is useless
```jsx
// ❌ Incomplete
const handleClick = useCallback(() => {}, []);
return <Child onClick={handleClick} />; // Child not memoized!
```

4. **Premature optimization** - measure first
```jsx
// ❌ Optimizing before proving it's slow
const value = useMemo(() => simpleFunction(), []);
```

**Red flags in production:**
- Every variable wrapped in useMemo
- Every function wrapped in useCallback
- No performance measurements to justify

**My approach:**
1. Build feature without optimization
2. Profile with React DevTools
3. Identify actual bottlenecks
4. Apply useMemo/useCallback strategically

Donald Knuth said: 'Premature optimization is the root of all evil.' I follow that."

---

**Q3: This component re-renders too much. Fix it using useMemo/useCallback:**

```jsx
function Parent() {
  const [count, setCount] = useState(0);
  
  const config = { theme: 'dark', fontSize: 14 };
  
  const handleSave = (data) => {
    saveToAPI(data);
  };
  
  return (
    <div>
      <button onClick={() => setCount(count + 1)}>Count: {count}</button>
      <ExpensiveChild config={config} onSave={handleSave} />
    </div>
  );
}

const ExpensiveChild = React.memo(({ config, onSave }) => {
  console.log('ExpensiveChild rendered');
  return <div>Child</div>;
});
```

✅ **Strong Answer**:
"The problem is that `config` and `handleSave` are recreated on every Parent render, causing ExpensiveChild to re-render even though it's wrapped in React.memo.

**Fix:**
```jsx
function Parent() {
  const [count, setCount] = useState(0);
  
  // Stable object reference
  const config = useMemo(
    () => ({ theme: 'dark', fontSize: 14 }),
    [] // Never changes
  );
  
  // Stable function reference
  const handleSave = useCallback((data) => {
    saveToAPI(data);
  }, []); // No dependencies
  
  return (
    <div>
      <button onClick={() => setCount(count + 1)}>Count: {count}</button>
      <ExpensiveChild config={config} onSave={handleSave} />
    </div>
  );
}
```

**Why this works:**
- useMemo returns same config object on every render (reference equality)
- useCallback returns same handleSave function on every render
- React.memo's shallow comparison sees no prop changes
- ExpensiveChild doesn't re-render when count changes

**Alternative solution** - move static values outside component:
```jsx
const CONFIG = { theme: 'dark', fontSize: 14 };

function Parent() {
  const handleSave = useCallback((data) => saveToAPI(data), []);
  
  return <ExpensiveChild config={CONFIG} onSave={handleSave} />;
}
```

This is even better - no useMemo needed for static values."

---

### Senior Level

**Q4: Explain the performance tradeoffs of useMemo. When does it actually hurt performance?**

✅ **Strong Answer**:
"useMemo isn't free. It has costs:

**Costs:**
1. **Memory**: Stores cached value
2. **Comparison overhead**: Checks dependencies every render
3. **Function call overhead**: Wrapping in useMemo adds execution time

**When it hurts performance:**

**1. Simple computations**
```jsx
// Overhead > benefit
const sum = useMemo(() => a + b, [a, b]);
// Overhead: ~0.1ms
// Calculation: ~0.001ms
// Net result: 100x slower!
```

**2. Frequently changing dependencies**
```jsx
const filtered = useMemo(() => data.filter(...), [data, query]);
// If query changes every keystroke, cache never hits
// You pay overhead + computation cost
```

**3. Over-memoization**
```jsx
// Every value memoized = lots of memory + dependency checks
const a = useMemo(() => x * 2, [x]);
const b = useMemo(() => y * 2, [y]);
const c = useMemo(() => a + b, [a, b]);
// Overhead compounds
```

**When it helps:**

**1. Expensive computations (>10ms)**
```jsx
// Filtering 10k items: 50ms
const filtered = useMemo(() => 
  data.filter(item => item.name.includes(search)),
  [data, search]
);
```

**2. Stable references for child re-renders**
```jsx
const config = useMemo(() => ({ /*...*/ }), []);
return <ExpensiveChild config={config} />;
// Prevents ExpensiveChild re-render
```

**Real measurement from production:**

Dashboard with 50 widgets:
- **Without useMemo**: Every state change re-filtered 10k items in 15 widgets = 750ms
- **With useMemo**: Only re-filter when filter changes = 50ms
- **Savings**: 700ms (14x faster)

But other component with useMemo on simple math:
- **Without**: 0.5ms
- **With useMemo**: 0.6ms
- **Cost**: 20% slower

**My process:**
1. Build feature
2. React DevTools Profiler
3. Find slow renders (>16ms)
4. Profile specific computations
5. Apply useMemo only where it helps

I've seen codebases where every value is memoized 'just in case' - those apps are often slower than without memoization because of overhead."

---

## Practice Problems

### Problem 1: Optimize This Component

Optimize this component's performance:

```jsx
function ProductList({ products, filters }) {
  const filteredProducts = products.filter(p => {
    if (filters.category && p.category !== filters.category) return false;
    if (filters.minPrice && p.price < filters.minPrice) return false;
    if (filters.maxPrice && p.price > filters.maxPrice) return false;
    if (filters.search && !p.name.toLowerCase().includes(filters.search.toLowerCase())) return false;
    return true;
  });
  
  const sortedProducts = [...filteredProducts].sort((a, b) => {
    if (filters.sortBy === 'name') return a.name.localeCompare(b.name);
    if (filters.sortBy === 'price') return a.price - b.price;
    return 0;
  });
  
  const handleAddToCart = (product) => {
    addToCart(product);
  };
  
  return (
    <div>
      {sortedProducts.map(product => (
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
  return (
    <div>
      <h3>{product.name}</h3>
      <p>${product.price}</p>
      <button onClick={() => onAddToCart(product)}>Add to Cart</button>
    </div>
  );
});
```

**Task**: Apply useMemo/useCallback appropriately.

---

### Problem 2: Fix Over-Optimization

This component is over-optimized. Remove unnecessary memoization:

```jsx
function SimpleForm() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  
  const uppercaseName = useMemo(() => name.toUpperCase(), [name]);
  const emailLength = useMemo(() => email.length, [email]);
  const greeting = useMemo(() => 'Hello', []);
  const isValid = useMemo(() => name && email, [name, email]);
  
  const handleNameChange = useCallback((e) => {
    setName(e.target.value);
  }, []);
  
  const handleEmailChange = useCallback((e) => {
    setEmail(e.target.value);
  }, []);
  
  const handleSubmit = useCallback((e) => {
    e.preventDefault();
    console.log({ name, email });
  }, [name, email]);
  
  return (
    <form onSubmit={handleSubmit}>
      <input value={name} onChange={handleNameChange} />
      <input value={email} onChange={handleEmailChange} />
      <p>{greeting} {uppercaseName}</p>
      <p>Email length: {emailLength}</p>
      <button disabled={!isValid}>Submit</button>
    </form>
  );
}
```

**Task**: Identify and remove unnecessary memoization.

---

## Summary

✅ **useMemo caches computation results**, useCallback caches functions  
✅ **Don't optimize prematurely** - profile first  
✅ **Simple calculations don't need memoization** - overhead > benefit  
✅ **Use for expensive computations** (>10ms)  
✅ **Use to stabilize references** for memoized children  
✅ **Always include all dependencies** (use eslint-plugin-react-hooks)  
✅ **useCallback requires React.memo** on child to be effective  
✅ **Measure impact** with React DevTools Profiler  

---

## Next Chapter

Continue to [Chapter 14: useRef - Beyond DOM References](./14-useRef.md)

---

**Chapter 13 Complete** ✅  
You now understand useMemo and useCallback at a production engineer level.
