# Chapter 40: React.memo & PureComponent

> "React.memo and PureComponent prevent unnecessary re-renders through shallow comparison. Master when and how to use them."

---

## Table of Contents
- [React.memo Deep Dive](#reactmemo-deep-dive)
- [PureComponent](#purecomponent)
- [Shallow Comparison](#shallow-comparison)
- [Custom Comparison](#custom-comparison)
- [Common Pitfalls](#common-pitfalls)
- [Performance Trade-offs](#performance-trade-offs)
- [Production Patterns](#production-patterns)
- [Interview Questions](#interview-questions)

---

## React.memo Deep Dive

### How React.memo Works

```tsx
// Without React.memo
function Child({ name }: { name: string }) {
  console.log('Child rendered');
  return <p>Hello {name}</p>;
}

// Parent re-renders → Child re-renders (always)

// With React.memo
const MemoizedChild = React.memo(Child);

// Parent re-renders → Child only re-renders if props changed
```

**React.memo performs shallow comparison of props:**
- If props are the same → Skip re-render
- If props changed → Re-render

---

### Basic Example

```tsx
function Parent() {
  const [count, setCount] = useState(0);
  const [name, setName] = useState('John');
  
  return (
    <div>
      <button onClick={() => setCount(count + 1)}>Increment</button>
      <button onClick={() => setName('Jane')}>Change Name</button>
      
      {/* Without memo: Re-renders on every parent render */}
      <Child name={name} />
      
      {/* With memo: Only re-renders when name changes */}
      <MemoizedChild name={name} />
    </div>
  );
}

const Child = ({ name }: { name: string }) => <p>Hello {name}</p>;
const MemoizedChild = React.memo(Child);

// Click "Increment":
// - Child renders (unnecessary)
// - MemoizedChild doesn't render (optimized!)

// Click "Change Name":
// - Both render (necessary)
```

---

### When React.memo Helps

```tsx
// ✅ Expensive component
const ExpensiveChart = React.memo(({ data }: { data: number[] }) => {
  // Expensive rendering
  const processed = data.map(value => ({
    x: value,
    y: Math.sin(value) * 100
  }));
  
  return <canvas>{/* Draw chart */}</canvas>;
});

// ✅ Frequently re-rendering parent
function Dashboard() {
  const [time, setTime] = useState(Date.now());
  
  // Updates every second
  useEffect(() => {
    const interval = setInterval(() => setTime(Date.now()), 1000);
    return () => clearInterval(interval);
  }, []);
  
  return (
    <div>
      <p>Time: {time}</p>
      
      {/* Without memo: Re-renders every second */}
      <UserProfile userId="123" />
      
      {/* With memo: Doesn't re-render */}
      <MemoizedUserProfile userId="123" />
    </div>
  );
}
```

---

### When React.memo Doesn't Help

```tsx
// ❌ Props always change
function Parent() {
  const [count, setCount] = useState(0);
  
  return (
    <div>
      <button onClick={() => setCount(count + 1)}>Increment</button>
      
      {/* New object every render - memo useless! */}
      <MemoizedChild config={{ theme: 'dark' }} />
      
      {/* New function every render - memo useless! */}
      <MemoizedChild onClick={() => console.log('click')} />
      
      {/* New array every render - memo useless! */}
      <MemoizedChild items={[1, 2, 3]} />
    </div>
  );
}

// React.memo compares:
// prevProps.config !== nextProps.config (new object!)
// prevProps.onClick !== nextProps.onClick (new function!)
// prevProps.items !== nextProps.items (new array!)
// → Re-renders every time
```

---

## PureComponent

### Class Component Optimization

```tsx
// Regular Component: Always re-renders
class RegularComponent extends React.Component<Props> {
  render() {
    console.log('RegularComponent rendered');
    return <p>Hello {this.props.name}</p>;
  }
}

// PureComponent: Shallow comparison
class PureComponentExample extends React.PureComponent<Props> {
  render() {
    console.log('PureComponent rendered');
    return <p>Hello {this.props.name}</p>;
  }
}

// Parent re-renders:
// - RegularComponent: Always re-renders
// - PureComponent: Only if props/state changed
```

---

### PureComponent vs Component

```tsx
class Parent extends React.Component {
  state = { count: 0, name: 'John' };
  
  render() {
    return (
      <div>
        <button onClick={() => this.setState({ count: this.state.count + 1 })}>
          Increment
        </button>
        
        {/* Regular: Re-renders on every parent render */}
        <RegularChild name={this.state.name} />
        
        {/* Pure: Only re-renders when name changes */}
        <PureChild name={this.state.name} />
      </div>
    );
  }
}

class RegularChild extends React.Component<{ name: string }> {
  render() {
    return <p>Hello {this.props.name}</p>;
  }
}

class PureChild extends React.PureComponent<{ name: string }> {
  render() {
    return <p>Hello {this.props.name}</p>;
  }
}
```

---

### React.memo vs PureComponent

```tsx
// Function component with React.memo
const MemoizedFunction = React.memo(({ name }: { name: string }) => {
  return <p>Hello {name}</p>;
});

// Class component with PureComponent
class PureClass extends React.PureComponent<{ name: string }> {
  render() {
    return <p>Hello {this.props.name}</p>;
  }
}

// Both do the same thing:
// - Shallow comparison of props
// - Skip re-render if props unchanged
```

**Recommendation:** Use React.memo with function components (modern approach).

---

## Shallow Comparison

### How Shallow Comparison Works

```tsx
// Shallow comparison checks:
// 1. Same reference?
// 2. Same primitive value?

// Primitives: Compared by value
const a = 5;
const b = 5;
console.log(a === b); // true

// Objects: Compared by reference
const obj1 = { name: 'John' };
const obj2 = { name: 'John' };
console.log(obj1 === obj2); // false (different references!)

const obj3 = obj1;
console.log(obj1 === obj3); // true (same reference)
```

---

### Shallow vs Deep Comparison

```tsx
// Shallow comparison
function shallowEqual(obj1: any, obj2: any): boolean {
  const keys1 = Object.keys(obj1);
  const keys2 = Object.keys(obj2);
  
  if (keys1.length !== keys2.length) return false;
  
  for (let key of keys1) {
    if (obj1[key] !== obj2[key]) return false; // Only checks reference!
  }
  
  return true;
}

// Examples
shallowEqual({ a: 1 }, { a: 1 }); // true
shallowEqual({ a: {} }, { a: {} }); // false (different object references)

// Deep comparison
function deepEqual(obj1: any, obj2: any): boolean {
  // Recursively compares all nested values
  // Much more expensive!
}
```

---

### Why Shallow Comparison?

```tsx
// Deep comparison is expensive
const obj = {
  user: {
    profile: {
      settings: {
        preferences: {
          theme: 'dark'
        }
      }
    }
  }
};

// Shallow: Check 1 level (fast)
// Deep: Check all levels (slow)

// React uses shallow comparison for performance
```

---

### Primitive Props

```tsx
// ✅ Primitives work great with React.memo
const MemoizedComponent = React.memo(({ 
  name,      // string
  age,       // number
  isActive   // boolean
}: {
  name: string;
  age: number;
  isActive: boolean;
}) => {
  return <p>{name}, {age}, {isActive ? 'Active' : 'Inactive'}</p>;
});

// Parent re-renders:
// - If name/age/isActive same → No re-render ✓
// - If any changed → Re-render ✓
```

---

### Object Props

```tsx
// ❌ Objects cause unnecessary re-renders
function Parent() {
  const [count, setCount] = useState(0);
  
  return (
    <div>
      <button onClick={() => setCount(count + 1)}>Increment</button>
      
      {/* New object every render! */}
      <MemoizedChild config={{ theme: 'dark' }} />
    </div>
  );
}

// Every render:
// prevProps.config = { theme: 'dark' } (old reference)
// nextProps.config = { theme: 'dark' } (new reference)
// prevProps.config !== nextProps.config → Re-render!

// ✅ Solution: Memoize object
function Parent() {
  const [count, setCount] = useState(0);
  
  const config = useMemo(() => ({ theme: 'dark' }), []);
  
  return (
    <div>
      <button onClick={() => setCount(count + 1)}>Increment</button>
      <MemoizedChild config={config} />
    </div>
  );
}
```

---

### Array Props

```tsx
// ❌ Arrays cause unnecessary re-renders
function Parent() {
  return (
    <div>
      {/* New array every render! */}
      <MemoizedChild items={[1, 2, 3]} />
    </div>
  );
}

// ✅ Solution: Memoize array
function Parent() {
  const items = useMemo(() => [1, 2, 3], []);
  
  return <MemoizedChild items={items} />;
}

// ✅ Or: Use state
function Parent() {
  const [items] = useState([1, 2, 3]);
  
  return <MemoizedChild items={items} />;
}
```

---

### Function Props

```tsx
// ❌ Functions cause unnecessary re-renders
function Parent() {
  return (
    <div>
      {/* New function every render! */}
      <MemoizedChild onClick={() => console.log('click')} />
    </div>
  );
}

// ✅ Solution: useCallback
function Parent() {
  const handleClick = useCallback(() => {
    console.log('click');
  }, []);
  
  return <MemoizedChild onClick={handleClick} />;
}
```

---

## Custom Comparison

### Custom areEqual Function

```tsx
interface Props {
  user: User;
  config: Config;
}

// Custom comparison function
function areEqual(prevProps: Props, nextProps: Props): boolean {
  // Return true if props are equal (skip re-render)
  // Return false if props changed (re-render)
  
  return (
    prevProps.user.id === nextProps.user.id &&
    prevProps.config.theme === nextProps.config.theme
  );
}

const MemoizedComponent = React.memo(Component, areEqual);
```

---

### Deep Comparison Example

```tsx
interface Props {
  data: {
    items: Array<{ id: string; name: string }>;
    metadata: { total: number };
  };
}

// Deep comparison for nested data
function areEqual(prevProps: Props, nextProps: Props): boolean {
  const prevItems = prevProps.data.items;
  const nextItems = nextProps.data.items;
  
  // Check array length
  if (prevItems.length !== nextItems.length) return false;
  
  // Check each item
  for (let i = 0; i < prevItems.length; i++) {
    if (prevItems[i].id !== nextItems[i].id) return false;
    if (prevItems[i].name !== nextItems[i].name) return false;
  }
  
  // Check metadata
  if (prevProps.data.metadata.total !== nextProps.data.metadata.total) {
    return false;
  }
  
  return true;
}

const MemoizedComponent = React.memo(Component, areEqual);
```

---

### ID-Based Comparison

```tsx
interface Props {
  user: User; // Large object with many fields
}

// Only compare user ID
function areEqual(prevProps: Props, nextProps: Props): boolean {
  return prevProps.user.id === nextProps.user.id;
}

const UserProfile = React.memo(({ user }: Props) => {
  return (
    <div>
      <h1>{user.name}</h1>
      <p>{user.email}</p>
    </div>
  );
}, areEqual);

// Re-renders only when user ID changes
// Ignores changes to name, email, etc.
```

---

## Common Pitfalls

### Pitfall 1: Inline Objects

```tsx
// ❌ Problem
function Parent() {
  return (
    <MemoizedChild
      style={{ color: 'red' }}  // New object!
      config={{ theme: 'dark' }} // New object!
    />
  );
}

// ✅ Solution
function Parent() {
  const style = useMemo(() => ({ color: 'red' }), []);
  const config = useMemo(() => ({ theme: 'dark' }), []);
  
  return <MemoizedChild style={style} config={config} />;
}

// ✅ Or: Define outside component
const STYLE = { color: 'red' };
const CONFIG = { theme: 'dark' };

function Parent() {
  return <MemoizedChild style={STYLE} config={CONFIG} />;
}
```

---

### Pitfall 2: Inline Functions

```tsx
// ❌ Problem
function Parent() {
  return (
    <MemoizedChild
      onClick={() => console.log('click')}  // New function!
      onHover={() => console.log('hover')}  // New function!
    />
  );
}

// ✅ Solution
function Parent() {
  const handleClick = useCallback(() => console.log('click'), []);
  const handleHover = useCallback(() => console.log('hover'), []);
  
  return <MemoizedChild onClick={handleClick} onHover={handleHover} />;
}
```

---

### Pitfall 3: Children Prop

```tsx
// ❌ Problem: children is always new
function Parent() {
  const [count, setCount] = useState(0);
  
  return (
    <div>
      <button onClick={() => setCount(count + 1)}>Increment</button>
      
      <MemoizedWrapper>
        <Child /> {/* New element every render! */}
      </MemoizedWrapper>
    </div>
  );
}

// ✅ Solution: Extract child
const ChildElement = <Child />;

function Parent() {
  const [count, setCount] = useState(0);
  
  return (
    <div>
      <button onClick={() => setCount(count + 1)}>Increment</button>
      <MemoizedWrapper>{ChildElement}</MemoizedWrapper>
    </div>
  );
}

// ✅ Or: Pass child from parent's parent
function GrandParent() {
  return (
    <Parent>
      <Child />
    </Parent>
  );
}

function Parent({ children }: { children: React.ReactNode }) {
  const [count, setCount] = useState(0);
  
  return (
    <div>
      <button onClick={() => setCount(count + 1)}>Increment</button>
      <MemoizedWrapper>{children}</MemoizedWrapper>
    </div>
  );
}
```

---

### Pitfall 4: Over-memoization

```tsx
// ❌ Problem: Memoizing everything
const Button = React.memo(({ onClick, children }) => (
  <button onClick={onClick}>{children}</button>
));

const Text = React.memo(({ children }) => <p>{children}</p>);

const Icon = React.memo(({ name }) => <i className={name} />);

// Overhead of memoization > benefit for simple components

// ✅ Solution: Only memoize expensive components
const ExpensiveChart = React.memo(Chart);
const ExpensiveList = React.memo(VirtualizedList);

// Don't memoize simple components
const Button = ({ onClick, children }) => (
  <button onClick={onClick}>{children}</button>
);
```

---

## Performance Trade-offs

### Cost of React.memo

```tsx
// React.memo has overhead:
// 1. Shallow comparison of props
// 2. Memory for previous props
// 3. Additional function call

// Only worth it if:
// - Component is expensive to render
// - Props change infrequently
// - Parent re-renders frequently
```

---

### Measuring Impact

```tsx
// Measure render time
function ExpensiveComponent() {
  const start = performance.now();
  
  // Expensive work
  const result = expensiveCalculation();
  
  const duration = performance.now() - start;
  console.log(`Render took ${duration}ms`);
  
  return <div>{result}</div>;
}

// Without memo: 50ms per render
// With memo: 0ms (skipped) + 0.1ms (comparison)
// Savings: 49.9ms per skipped render

// If component re-renders 10x unnecessarily:
// Without memo: 500ms wasted
// With memo: 1ms overhead, 499ms saved
```

---

### When to Use React.memo

```tsx
// ✅ Use React.memo when:
// 1. Component renders slowly (> 16ms)
const SlowComponent = React.memo(ExpensiveChart);

// 2. Parent re-renders frequently
function FrequentParent() {
  const [time, setTime] = useState(Date.now());
  
  useEffect(() => {
    const interval = setInterval(() => setTime(Date.now()), 100);
    return () => clearInterval(interval);
  }, []);
  
  return <MemoizedChild />;
}

// 3. Props change infrequently
<MemoizedUserProfile userId="123" /> // userId rarely changes

// ❌ Don't use React.memo when:
// 1. Component renders quickly (< 1ms)
// 2. Props always change
// 3. Parent rarely re-renders
```

---

## Production Patterns

### Memoization Strategy

```tsx
// 1. Identify expensive components
// Use React DevTools Profiler

// 2. Memoize expensive components
const ExpensiveList = React.memo(ProductList);
const ExpensiveChart = React.memo(DataVisualization);

// 3. Ensure stable props
function Parent() {
  // Memoize objects
  const config = useMemo(() => ({ theme: 'dark' }), []);
  
  // Memoize functions
  const handleClick = useCallback(() => {
    console.log('clicked');
  }, []);
  
  return (
    <ExpensiveList
      config={config}
      onClick={handleClick}
    />
  );
}

// 4. Verify improvement
// Re-profile with React DevTools
```

---

### Complete Example

```tsx
// Product list with optimization
interface Product {
  id: string;
  name: string;
  price: number;
}

interface Props {
  products: Product[];
  onProductClick: (product: Product) => void;
  config: {
    showPrice: boolean;
    showRating: boolean;
  };
}

// Memoized product card
const ProductCard = React.memo(
  ({ product, onClick, config }: {
    product: Product;
    onClick: (product: Product) => void;
    config: Props['config'];
  }) => {
    return (
      <div onClick={() => onClick(product)}>
        <h3>{product.name}</h3>
        {config.showPrice && <p>${product.price}</p>}
      </div>
    );
  },
  // Custom comparison: Only re-render if product ID changes
  (prevProps, nextProps) => {
    return (
      prevProps.product.id === nextProps.product.id &&
      prevProps.config.showPrice === nextProps.config.showPrice &&
      prevProps.config.showRating === nextProps.config.showRating
    );
  }
);

// Parent component
function ProductList({ products, onProductClick, config }: Props) {
  // Memoize callback
  const handleProductClick = useCallback(
    (product: Product) => {
      onProductClick(product);
    },
    [onProductClick]
  );
  
  return (
    <div>
      {products.map(product => (
        <ProductCard
          key={product.id}
          product={product}
          onClick={handleProductClick}
          config={config}
        />
      ))}
    </div>
  );
}

// Usage
function App() {
  const [products, setProducts] = useState<Product[]>([]);
  
  // Stable config
  const config = useMemo(() => ({
    showPrice: true,
    showRating: true
  }), []);
  
  // Stable callback
  const handleProductClick = useCallback((product: Product) => {
    console.log('Clicked:', product.name);
  }, []);
  
  return (
    <ProductList
      products={products}
      onProductClick={handleProductClick}
      config={config}
    />
  );
}
```

---

## Interview Questions

### Mid Level

**Q: Explain how React.memo works. What is shallow comparison and why does React use it instead of deep comparison?**

✅ **Strong Answer**:
"React.memo is a higher-order component that prevents re-renders by comparing props:

**How it works:**

```tsx
const MemoizedComponent = React.memo(Component);

// When parent re-renders:
// 1. React compares prevProps with nextProps (shallow)
// 2. If equal → Skip re-render
// 3. If different → Re-render
```

**Shallow comparison:**

```tsx
function shallowEqual(obj1, obj2) {
  const keys1 = Object.keys(obj1);
  const keys2 = Object.keys(obj2);
  
  if (keys1.length !== keys2.length) return false;
  
  for (let key of keys1) {
    // Only checks reference, not deep equality
    if (obj1[key] !== obj2[key]) return false;
  }
  
  return true;
}

// Examples:
shallowEqual({ a: 1 }, { a: 1 }); // true
shallowEqual({ a: {} }, { a: {} }); // false (different references!)
```

**Why shallow instead of deep?**

**Performance:**
```tsx
// Shallow: O(n) where n = number of props
const props = { name: 'John', age: 30, city: 'NYC' };
// Checks 3 properties

// Deep: O(n * m) where m = depth of nested objects
const props = {
  user: {
    profile: {
      settings: {
        preferences: {
          theme: 'dark'
        }
      }
    }
  }
};
// Checks many nested levels - expensive!
```

**Trade-off:**
- Shallow: Fast but misses nested changes
- Deep: Catches all changes but slow

**React's choice:** Shallow comparison is fast enough for most cases.

**Working with shallow comparison:**

```tsx
// ❌ Problem: New object every render
function Parent() {
  return (
    <MemoizedChild
      config={{ theme: 'dark' }} // New reference!
    />
  );
}

// ✅ Solution: Stable reference
function Parent() {
  const config = useMemo(() => ({ theme: 'dark' }), []);
  return <MemoizedChild config={config} />;
}

// ✅ Or: Define outside
const CONFIG = { theme: 'dark' };

function Parent() {
  return <MemoizedChild config={CONFIG} />;
}
```

**Custom deep comparison:**

```tsx
// If you need deep comparison
const MemoizedComponent = React.memo(
  Component,
  (prevProps, nextProps) => {
    // Custom deep comparison
    return deepEqual(prevProps, nextProps);
  }
);
```

**Summary:**
- React.memo uses shallow comparison for performance
- Shallow checks references, not deep values
- Works great with primitives
- Requires stable references for objects/arrays/functions
- Can provide custom comparison if needed

This design balances performance with usability."

---

### Senior Level

**Q: You have a large list component that's re-rendering unnecessarily. Walk me through optimizing it with React.memo, including handling object props, function props, and custom comparison logic.**

✅ **Strong Answer**:
"I'd optimize the list systematically:

**1. Initial Problem:**

```tsx
// Slow: Re-renders all items on every parent render
function ProductList({ products, onProductClick, filters }) {
  return (
    <div>
      {products.map(product => (
        <ProductCard
          key={product.id}
          product={product}
          onClick={() => onProductClick(product)}
          filters={filters}
        />
      ))}
    </div>
  );
}

// Issues:
// - New onClick function every render
// - filters object might be new reference
// - All cards re-render when parent re-renders
```

**2. Memoize Component:**

```tsx
// Step 1: Memoize ProductCard
const ProductCard = React.memo(({ product, onClick, filters }) => {
  return (
    <div onClick={onClick}>
      <h3>{product.name}</h3>
      <p>${product.price}</p>
      {filters.showRating && <Rating value={product.rating} />}
    </div>
  );
});

// Still has issues with props
```

**3. Fix Function Props:**

```tsx
// Problem: New function every render
onClick={() => onProductClick(product)}

// Solution 1: useCallback with product in dependency
function ProductList({ products, onProductClick, filters }) {
  return (
    <div>
      {products.map(product => (
        <ProductCardWrapper
          key={product.id}
          product={product}
          onProductClick={onProductClick}
          filters={filters}
        />
      ))}
    </div>
  );
}

function ProductCardWrapper({ product, onProductClick, filters }) {
  const handleClick = useCallback(() => {
    onProductClick(product);
  }, [product, onProductClick]);
  
  return (
    <ProductCard
      product={product}
      onClick={handleClick}
      filters={filters}
    />
  );
}

// Solution 2: Pass product ID, handle in card
const ProductCard = React.memo(({ product, onProductClick, filters }) => {
  const handleClick = useCallback(() => {
    onProductClick(product);
  }, [product.id, onProductClick]);
  
  return (
    <div onClick={handleClick}>
      <h3>{product.name}</h3>
      <p>${product.price}</p>
    </div>
  );
});
```

**4. Fix Object Props:**

```tsx
// Problem: filters object might be new reference
function Parent() {
  const [query, setQuery] = useState('');
  
  return (
    <ProductList
      products={products}
      onProductClick={handleClick}
      filters={{ showRating: true, showPrice: true }} // New object!
    />
  );
}

// Solution: Memoize filters
function Parent() {
  const [query, setQuery] = useState('');
  
  const filters = useMemo(() => ({
    showRating: true,
    showPrice: true
  }), []);
  
  return (
    <ProductList
      products={products}
      onProductClick={handleClick}
      filters={filters}
    />
  );
}
```

**5. Custom Comparison:**

```tsx
// Only re-render if specific product fields change
const ProductCard = React.memo(
  ({ product, onClick, filters }) => {
    return (
      <div onClick={onClick}>
        <h3>{product.name}</h3>
        <p>${product.price}</p>
        {filters.showRating && <Rating value={product.rating} />}
      </div>
    );
  },
  (prevProps, nextProps) => {
    // Return true if props are equal (skip re-render)
    
    // Check product fields we care about
    const productEqual =
      prevProps.product.id === nextProps.product.id &&
      prevProps.product.name === nextProps.product.name &&
      prevProps.product.price === nextProps.product.price &&
      prevProps.product.rating === nextProps.product.rating;
    
    // Check filters
    const filtersEqual =
      prevProps.filters.showRating === nextProps.filters.showRating &&
      prevProps.filters.showPrice === nextProps.filters.showPrice;
    
    // onClick is stable (useCallback), no need to check
    
    return productEqual && filtersEqual;
  }
);
```

**6. Complete Optimized Solution:**

```tsx
// Optimized ProductList
interface Product {
  id: string;
  name: string;
  price: number;
  rating: number;
  description: string; // Not used in card
  inventory: number;   // Not used in card
}

interface Filters {
  showRating: boolean;
  showPrice: boolean;
}

// Memoized card with custom comparison
const ProductCard = React.memo(
  ({ product, onClick, filters }: {
    product: Product;
    onClick: () => void;
    filters: Filters;
  }) => {
    return (
      <div onClick={onClick}>
        <h3>{product.name}</h3>
        {filters.showPrice && <p>${product.price}</p>}
        {filters.showRating && <Rating value={product.rating} />}
      </div>
    );
  },
  (prevProps, nextProps) => {
    // Only compare fields used in render
    return (
      prevProps.product.id === nextProps.product.id &&
      prevProps.product.name === nextProps.product.name &&
      prevProps.product.price === nextProps.product.price &&
      prevProps.product.rating === nextProps.product.rating &&
      prevProps.filters.showRating === nextProps.filters.showRating &&
      prevProps.filters.showPrice === nextProps.filters.showPrice
    );
  }
);

// List component
function ProductList({ products, onProductClick, filters }: {
  products: Product[];
  onProductClick: (product: Product) => void;
  filters: Filters;
}) {
  return (
    <div>
      {products.map(product => (
        <ProductCardItem
          key={product.id}
          product={product}
          onProductClick={onProductClick}
          filters={filters}
        />
      ))}
    </div>
  );
}

// Wrapper to create stable onClick
function ProductCardItem({ product, onProductClick, filters }: {
  product: Product;
  onProductClick: (product: Product) => void;
  filters: Filters;
}) {
  const handleClick = useCallback(() => {
    onProductClick(product);
  }, [product.id, onProductClick]);
  
  return (
    <ProductCard
      product={product}
      onClick={handleClick}
      filters={filters}
    />
  );
}

// Parent usage
function App() {
  const [products, setProducts] = useState<Product[]>([]);
  
  // Stable filters
  const filters = useMemo(() => ({
    showRating: true,
    showPrice: true
  }), []);
  
  // Stable callback
  const handleProductClick = useCallback((product: Product) => {
    console.log('Clicked:', product.name);
  }, []);
  
  return (
    <ProductList
      products={products}
      onProductClick={handleProductClick}
      filters={filters}
    />
  );
}
```

**7. Measure Improvement:**

```tsx
// Before optimization:
// - 100 products
// - Parent re-renders 10x/sec
// - Each card renders in 5ms
// - Total: 100 * 10 * 5ms = 5000ms/sec wasted

// After optimization:
// - Only cards with changed data re-render
// - Comparison overhead: 100 * 0.1ms = 10ms
// - Savings: 4990ms/sec

// Result: 99.8% improvement
```

**Key optimizations:**
1. React.memo on ProductCard
2. Custom comparison for relevant fields only
3. Stable onClick with useCallback
4. Stable filters with useMemo
5. Wrapper component for per-item callbacks

This ensures minimal re-renders while maintaining correctness."

---

## Summary

✅ **React.memo** - Prevents re-renders via shallow comparison  
✅ **PureComponent** - Class component equivalent  
✅ **Shallow comparison** - Fast but only checks references  
✅ **Custom comparison** - Deep comparison when needed  
✅ **Common pitfalls** - Inline objects, functions, children  
✅ **Performance trade-offs** - Memoization has overhead  
✅ **Production patterns** - Measure first, optimize strategically  

---

## Next Chapter

Continue to [Chapter 41: Profiling & Debugging](./41-profiling-debugging.md)

---

**Chapter 40 Complete** ✅  
You now understand React.memo and PureComponent at a production engineer level.
