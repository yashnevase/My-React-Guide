# Chapter 20: Compound Components

> "Compound components work together to form a complete UI. Like LEGO pieces designed to snap together."

---

## Table of Contents
- [What Are Compound Components?](#what-are-compound-components)
- [Context-Based Compound Components](#context-based-compound-components)
- [React.Children API](#reactchildren-api)
- [Common Patterns](#common-patterns)
- [Real Production Examples](#real-production-examples)
- [Best Practices](#best-practices)
- [Interview Questions](#interview-questions)

---

## What Are Compound Components?

**Compound components** = Group of components that work together to create a cohesive UI, sharing implicit state.

Think HTML `<select>` and `<option>`:
```html
<select>
  <option value="1">One</option>
  <option value="2">Two</option>
</select>
```

Options "know" they're inside a select without explicit props.

**React equivalent:**
```tsx
<Tabs>
  <TabList>
    <Tab>One</Tab>
    <Tab>Two</Tab>
  </TabList>
  <TabPanels>
    <TabPanel>Content 1</TabPanel>
    <TabPanel>Content 2</TabPanel>
  </TabPanels>
</Tabs>
```

---

## Context-Based Compound Components

### Basic Pattern

```tsx
// 1. Create context for shared state
interface TabsContextType {
  selectedIndex: number;
  setSelectedIndex: (index: number) => void;
}

const TabsContext = createContext<TabsContextType | null>(null);

// 2. Parent component provides context
interface TabsProps {
  defaultIndex?: number;
  children: ReactNode;
}

export function Tabs({ defaultIndex = 0, children }: TabsProps) {
  const [selectedIndex, setSelectedIndex] = useState(defaultIndex);
  
  const value = useMemo(
    () => ({ selectedIndex, setSelectedIndex }),
    [selectedIndex]
  );
  
  return (
    <TabsContext.Provider value={value}>
      <div className="tabs">{children}</div>
    </TabsContext.Provider>
  );
}

// 3. Hook to access context
function useTabs() {
  const context = useContext(TabsContext);
  if (!context) {
    throw new Error('Tab components must be used within <Tabs>');
  }
  return context;
}

// 4. Child components use context
export function TabList({ children }: { children: ReactNode }) {
  return <div className="tab-list">{children}</div>;
}

export function Tab({
  index,
  children
}: {
  index: number;
  children: ReactNode;
}) {
  const { selectedIndex, setSelectedIndex } = useTabs();
  const isSelected = selectedIndex === index;
  
  return (
    <button
      className={`tab ${isSelected ? 'active' : ''}`}
      onClick={() => setSelectedIndex(index)}
      aria-selected={isSelected}
    >
      {children}
    </button>
  );
}

export function TabPanels({ children }: { children: ReactNode }) {
  return <div className="tab-panels">{children}</div>;
}

export function TabPanel({
  index,
  children
}: {
  index: number;
  children: ReactNode;
}) {
  const { selectedIndex } = useTabs();
  
  if (selectedIndex !== index) return null;
  
  return <div className="tab-panel">{children}</div>;
}
```

---

### Usage

```tsx
function App() {
  return (
    <Tabs defaultIndex={0}>
      <TabList>
        <Tab index={0}>Profile</Tab>
        <Tab index={1}>Settings</Tab>
        <Tab index={2}>Billing</Tab>
      </TabList>
      
      <TabPanels>
        <TabPanel index={0}>
          <ProfileContent />
        </TabPanel>
        <TabPanel index={1}>
          <SettingsContent />
        </TabPanel>
        <TabPanel index={2}>
          <BillingContent />
        </TabPanel>
      </TabPanels>
    </Tabs>
  );
}
```

**Benefits:**
- Clean, declarative API
- No prop drilling
- Flexible composition
- Type-safe with TypeScript

---

## React.Children API

### Automatic Index Assignment

```tsx
export function TabList({ children }: { children: ReactNode }) {
  return (
    <div className="tab-list">
      {React.Children.map(children, (child, index) => {
        if (React.isValidElement(child)) {
          return React.cloneElement(child, { index } as any);
        }
        return child;
      })}
    </div>
  );
}

export function Tab({
  index,
  children
}: {
  index?: number; // Now optional - auto-assigned
  children: ReactNode;
}) {
  const { selectedIndex, setSelectedIndex } = useTabs();
  const isSelected = selectedIndex === index;
  
  return (
    <button
      className={`tab ${isSelected ? 'active' : ''}`}
      onClick={() => setSelectedIndex(index!)}
    >
      {children}
    </button>
  );
}

// Usage - no need to specify index
<TabList>
  <Tab>Profile</Tab>
  <Tab>Settings</Tab>
  <Tab>Billing</Tab>
</TabList>
```

---

## Common Patterns

### Pattern 1: Accordion

```tsx
const AccordionContext = createContext<{
  openItems: Set<string>;
  toggle: (id: string) => void;
} | null>(null);

function Accordion({
  children,
  allowMultiple = false
}: {
  children: ReactNode;
  allowMultiple?: boolean;
}) {
  const [openItems, setOpenItems] = useState<Set<string>>(new Set());
  
  const toggle = (id: string) => {
    setOpenItems(prev => {
      const next = new Set(allowMultiple ? prev : []);
      if (prev.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };
  
  return (
    <AccordionContext.Provider value={{ openItems, toggle }}>
      <div className="accordion">{children}</div>
    </AccordionContext.Provider>
  );
}

function AccordionItem({
  id,
  children
}: {
  id: string;
  children: ReactNode;
}) {
  return <div className="accordion-item">{children}</div>;
}

function AccordionTrigger({
  children
}: {
  children: ReactNode;
}) {
  const context = useContext(AccordionContext)!;
  // Get id from parent AccordionItem
  return (
    <button onClick={() => context.toggle('item-id')}>
      {children}
    </button>
  );
}

function AccordionContent({
  children
}: {
  children: ReactNode;
}) {
  const context = useContext(AccordionContext)!;
  const isOpen = context.openItems.has('item-id');
  
  if (!isOpen) return null;
  
  return <div className="accordion-content">{children}</div>;
}

// Usage
<Accordion allowMultiple>
  <AccordionItem id="item-1">
    <AccordionTrigger>Item 1</AccordionTrigger>
    <AccordionContent>Content 1</AccordionContent>
  </AccordionItem>
  
  <AccordionItem id="item-2">
    <AccordionTrigger>Item 2</AccordionTrigger>
    <AccordionContent>Content 2</AccordionContent>
  </AccordionItem>
</Accordion>
```

---

### Pattern 2: Menu

```tsx
const MenuContext = createContext<{
  isOpen: boolean;
  toggle: () => void;
  close: () => void;
} | null>(null);

function Menu({ children }: { children: ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);
  
  const value = useMemo(
    () => ({
      isOpen,
      toggle: () => setIsOpen(prev => !prev),
      close: () => setIsOpen(false)
    }),
    [isOpen]
  );
  
  return (
    <MenuContext.Provider value={value}>
      <div className="menu">{children}</div>
    </MenuContext.Provider>
  );
}

function MenuButton({ children }: { children: ReactNode }) {
  const context = useContext(MenuContext)!;
  
  return (
    <button onClick={context.toggle}>
      {children}
    </button>
  );
}

function MenuList({ children }: { children: ReactNode }) {
  const context = useContext(MenuContext)!;
  const ref = useRef<HTMLDivElement>(null);
  
  // Click outside to close
  useEffect(() => {
    if (!context.isOpen) return;
    
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        context.close();
      }
    };
    
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [context.isOpen, context.close]);
  
  if (!context.isOpen) return null;
  
  return (
    <div ref={ref} className="menu-list">
      {children}
    </div>
  );
}

function MenuItem({
  onSelect,
  children
}: {
  onSelect: () => void;
  children: ReactNode;
}) {
  const context = useContext(MenuContext)!;
  
  const handleClick = () => {
    onSelect();
    context.close();
  };
  
  return (
    <button className="menu-item" onClick={handleClick}>
      {children}
    </button>
  );
}

// Usage
<Menu>
  <MenuButton>Actions</MenuButton>
  <MenuList>
    <MenuItem onSelect={() => console.log('Edit')}>Edit</MenuItem>
    <MenuItem onSelect={() => console.log('Delete')}>Delete</MenuItem>
    <MenuItem onSelect={() => console.log('Share')}>Share</MenuItem>
  </MenuList>
</Menu>
```

---

### Pattern 3: Radio Group

```tsx
const RadioContext = createContext<{
  value: string;
  onChange: (value: string) => void;
} | null>(null);

function RadioGroup({
  value,
  onChange,
  children
}: {
  value: string;
  onChange: (value: string) => void;
  children: ReactNode;
}) {
  return (
    <RadioContext.Provider value={{ value, onChange }}>
      <div className="radio-group">{children}</div>
    </RadioContext.Provider>
  );
}

function RadioOption({
  value,
  children
}: {
  value: string;
  children: ReactNode;
}) {
  const context = useContext(RadioContext)!;
  const isSelected = context.value === value;
  
  return (
    <label className="radio-option">
      <input
        type="radio"
        checked={isSelected}
        onChange={() => context.onChange(value)}
      />
      <span>{children}</span>
    </label>
  );
}

// Usage
function Form() {
  const [size, setSize] = useState('medium');
  
  return (
    <RadioGroup value={size} onChange={setSize}>
      <RadioOption value="small">Small</RadioOption>
      <RadioOption value="medium">Medium</RadioOption>
      <RadioOption value="large">Large</RadioOption>
    </RadioGroup>
  );
}
```

---

## Real Production Examples

### Example 1: Card Component

```tsx
const CardContext = createContext<{
  variant: 'default' | 'outlined' | 'elevated';
} | null>(null);

function Card({
  variant = 'default',
  children
}: {
  variant?: 'default' | 'outlined' | 'elevated';
  children: ReactNode;
}) {
  const className = {
    default: 'card',
    outlined: 'card card-outlined',
    elevated: 'card card-elevated'
  }[variant];
  
  return (
    <CardContext.Provider value={{ variant }}>
      <div className={className}>{children}</div>
    </CardContext.Provider>
  );
}

Card.Header = function CardHeader({ children }: { children: ReactNode }) {
  return <div className="card-header">{children}</div>;
};

Card.Title = function CardTitle({ children }: { children: ReactNode }) {
  return <h3 className="card-title">{children}</h3>;
};

Card.Description = function CardDescription({ children }: { children: ReactNode }) {
  return <p className="card-description">{children}</p>;
};

Card.Content = function CardContent({ children }: { children: ReactNode }) {
  return <div className="card-content">{children}</div>;
};

Card.Footer = function CardFooter({ children }: { children: ReactNode }) {
  return <div className="card-footer">{children}</div>;
};

// Usage
<Card variant="elevated">
  <Card.Header>
    <Card.Title>User Profile</Card.Title>
    <Card.Description>Manage your account</Card.Description>
  </Card.Header>
  <Card.Content>
    <UserForm />
  </Card.Content>
  <Card.Footer>
    <Button>Save</Button>
    <Button variant="ghost">Cancel</Button>
  </Card.Footer>
</Card>
```

---

### Example 2: Form Builder

```tsx
const FormContext = createContext<{
  values: Record<string, any>;
  errors: Record<string, string>;
  touched: Record<string, boolean>;
  handleChange: (name: string, value: any) => void;
  handleBlur: (name: string) => void;
} | null>(null);

function Form({
  initialValues,
  onSubmit,
  validate,
  children
}: {
  initialValues: Record<string, any>;
  onSubmit: (values: Record<string, any>) => void;
  validate?: (values: Record<string, any>) => Record<string, string>;
  children: ReactNode;
}) {
  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  
  const handleChange = (name: string, value: any) => {
    setValues(prev => ({ ...prev, [name]: value }));
  };
  
  const handleBlur = (name: string) => {
    setTouched(prev => ({ ...prev, [name]: true }));
    if (validate) {
      setErrors(validate(values));
    }
  };
  
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (validate) {
      const validationErrors = validate(values);
      setErrors(validationErrors);
      
      if (Object.keys(validationErrors).length > 0) {
        return;
      }
    }
    
    onSubmit(values);
  };
  
  return (
    <FormContext.Provider value={{ values, errors, touched, handleChange, handleBlur }}>
      <form onSubmit={handleSubmit}>{children}</form>
    </FormContext.Provider>
  );
}

Form.Field = function FormField({
  name,
  label,
  children
}: {
  name: string;
  label: string;
  children: ReactNode;
}) {
  const context = useContext(FormContext)!;
  const error = context.touched[name] && context.errors[name];
  
  return (
    <div className="form-field">
      <label>{label}</label>
      {children}
      {error && <span className="error">{error}</span>}
    </div>
  );
};

Form.Input = function FormInput({
  name,
  type = 'text',
  ...props
}: {
  name: string;
  type?: string;
  [key: string]: any;
}) {
  const context = useContext(FormContext)!;
  
  return (
    <input
      type={type}
      name={name}
      value={context.values[name] || ''}
      onChange={e => context.handleChange(name, e.target.value)}
      onBlur={() => context.handleBlur(name)}
      {...props}
    />
  );
};

Form.Submit = function FormSubmit({ children }: { children: ReactNode }) {
  return <button type="submit">{children}</button>;
};

// Usage
<Form
  initialValues={{ email: '', password: '' }}
  onSubmit={(values) => console.log(values)}
  validate={(values) => {
    const errors: Record<string, string> = {};
    if (!values.email) errors.email = 'Required';
    if (!values.password) errors.password = 'Required';
    return errors;
  }}
>
  <Form.Field name="email" label="Email">
    <Form.Input name="email" type="email" />
  </Form.Field>
  
  <Form.Field name="password" label="Password">
    <Form.Input name="password" type="password" />
  </Form.Field>
  
  <Form.Submit>Login</Form.Submit>
</Form>
```

---

### Example 3: Data Table

```tsx
const TableContext = createContext<{
  data: any[];
  sortBy: string | null;
  sortOrder: 'asc' | 'desc';
  handleSort: (field: string) => void;
} | null>(null);

function Table({
  data,
  children
}: {
  data: any[];
  children: ReactNode;
}) {
  const [sortBy, setSortBy] = useState<string | null>(null);
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');
  
  const handleSort = (field: string) => {
    if (sortBy === field) {
      setSortOrder(order => order === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setSortOrder('asc');
    }
  };
  
  const sortedData = useMemo(() => {
    if (!sortBy) return data;
    
    return [...data].sort((a, b) => {
      const aVal = a[sortBy];
      const bVal = b[sortBy];
      const compare = aVal < bVal ? -1 : aVal > bVal ? 1 : 0;
      return sortOrder === 'asc' ? compare : -compare;
    });
  }, [data, sortBy, sortOrder]);
  
  return (
    <TableContext.Provider value={{ data: sortedData, sortBy, sortOrder, handleSort }}>
      <table className="table">{children}</table>
    </TableContext.Provider>
  );
}

Table.Header = function TableHeader({ children }: { children: ReactNode }) {
  return (
    <thead>
      <tr>{children}</tr>
    </thead>
  );
};

Table.HeaderCell = function TableHeaderCell({
  field,
  sortable,
  children
}: {
  field: string;
  sortable?: boolean;
  children: ReactNode;
}) {
  const context = useContext(TableContext)!;
  const isSorted = context.sortBy === field;
  
  return (
    <th
      onClick={sortable ? () => context.handleSort(field) : undefined}
      style={{ cursor: sortable ? 'pointer' : 'default' }}
    >
      {children}
      {sortable && isSorted && (
        <span>{context.sortOrder === 'asc' ? ' ↑' : ' ↓'}</span>
      )}
    </th>
  );
};

Table.Body = function TableBody({
  renderRow
}: {
  renderRow: (item: any, index: number) => ReactNode;
}) {
  const context = useContext(TableContext)!;
  
  return (
    <tbody>
      {context.data.map((item, index) => renderRow(item, index))}
    </tbody>
  );
};

// Usage
<Table data={users}>
  <Table.Header>
    <Table.HeaderCell field="name" sortable>Name</Table.HeaderCell>
    <Table.HeaderCell field="email" sortable>Email</Table.HeaderCell>
    <Table.HeaderCell field="role">Role</Table.HeaderCell>
  </Table.Header>
  <Table.Body
    renderRow={(user) => (
      <tr key={user.id}>
        <td>{user.name}</td>
        <td>{user.email}</td>
        <td>{user.role}</td>
      </tr>
    )}
  />
</Table>
```

---

## Best Practices

### 1. Namespace Components

```tsx
// ✅ Good: Namespace with parent
function Card({ children }) {
  return <div className="card">{children}</div>;
}

Card.Header = ({ children }) => <div className="card-header">{children}</div>;
Card.Body = ({ children }) => <div className="card-body">{children}</div>;

// Usage
<Card>
  <Card.Header>Title</Card.Header>
  <Card.Body>Content</Card.Body>
</Card>

// ❌ Bad: Separate exports
export function Card() {}
export function CardHeader() {}
export function CardBody() {}
```

---

### 2. Validate Context Usage

```tsx
function useCardContext() {
  const context = useContext(CardContext);
  
  if (!context) {
    throw new Error('Card.* components must be used within <Card>');
  }
  
  return context;
}

// Helps catch misuse early
<Card.Header>Title</Card.Header>
// Error: Must be inside <Card>
```

---

### 3. Flexible Composition

```tsx
// ✅ Allow any order
<Card>
  <Card.Body>Content</Card.Body>
  <Card.Header>Title</Card.Header> {/* Header after body - OK */}
</Card>

// ❌ Don't enforce strict order unless necessary
```

---

### 4. TypeScript Support

```tsx
interface CardProps {
  children: ReactNode;
  variant?: 'default' | 'outlined';
}

function Card({ children, variant }: CardProps) {
  return <div>{children}</div>;
}

// Type subcomponents
Card.Header = function CardHeader({ children }: { children: ReactNode }) {
  return <div>{children}</div>;
};
```

---

## Interview Questions

### Mid Level

**Q: What are compound components? Why would you use this pattern?**

✅ **Strong Answer**:
"Compound components are a group of components that work together to create a cohesive UI, sharing state implicitly through context.

**Example:**
```tsx
<Tabs>
  <TabList>
    <Tab>One</Tab>
    <Tab>Two</Tab>
  </TabList>
  <TabPanels>
    <TabPanel>Content 1</TabPanel>
    <TabPanel>Content 2</TabPanel>
  </TabPanels>
</Tabs>
```

**How it works:**
1. Parent (`Tabs`) provides context with shared state
2. Children (`Tab`, `TabPanel`) consume context
3. No need to pass props explicitly

**Benefits:**
1. **Clean API** - Declarative, easy to understand
2. **Flexible composition** - Arrange components however needed
3. **Implicit state** - No prop drilling
4. **Type-safe** - TypeScript works great

**Real example:**
```tsx
<Card>
  <Card.Header>
    <Card.Title>Profile</Card.Title>
  </Card.Header>
  <Card.Body>
    <UserForm />
  </Card.Body>
  <Card.Footer>
    <Button>Save</Button>
  </Card.Footer>
</Card>
```

Each subcomponent knows it's inside Card without explicit props.

**When to use:**
- Related components that form a UI pattern (tabs, accordion, menu)
- Want flexible composition
- Avoid prop drilling
- Building component libraries"

---

### Senior Level

**Q: Design a compound component library for a dropdown menu with keyboard navigation, accessibility, and animations. How would you structure it?**

✅ **Strong Answer**:
"I'd build a fully accessible dropdown with context-based compound components:

```tsx
interface MenuContextType {
  // State
  isOpen: boolean;
  activeIndex: number;
  
  // Actions
  open: () => void;
  close: () => void;
  toggle: () => void;
  setActiveIndex: (index: number) => void;
  
  // Refs for keyboard nav
  buttonRef: RefObject<HTMLButtonElement>;
  itemsRef: RefObject<(HTMLButtonElement | null)[]>;
}

const MenuContext = createContext<MenuContextType | null>(null);

function Menu({ children }: { children: ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  
  const buttonRef = useRef<HTMLButtonElement>(null);
  const itemsRef = useRef<(HTMLButtonElement | null)[]>([]);
  
  // Keyboard navigation
  const handleKeyDown = (e: KeyboardEvent) => {
    if (!isOpen) return;
    
    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setActiveIndex(prev => (prev + 1) % itemsRef.current.length);
        break;
      case 'ArrowUp':
        e.preventDefault();
        setActiveIndex(prev => (prev - 1 + itemsRef.current.length) % itemsRef.current.length);
        break;
      case 'Enter':
      case ' ':
        e.preventDefault();
        itemsRef.current[activeIndex]?.click();
        break;
      case 'Escape':
        e.preventDefault();
        setIsOpen(false);
        buttonRef.current?.focus();
        break;
    }
  };
  
  useEffect(() => {
    if (isOpen) {
      document.addEventListener('keydown', handleKeyDown);
      return () => document.removeEventListener('keydown', handleKeyDown);
    }
  }, [isOpen, activeIndex]);
  
  // Focus management
  useEffect(() => {
    if (isOpen && activeIndex >= 0) {
      itemsRef.current[activeIndex]?.focus();
    }
  }, [activeIndex, isOpen]);
  
  const value = useMemo(
    () => ({
      isOpen,
      activeIndex,
      open: () => setIsOpen(true),
      close: () => setIsOpen(false),
      toggle: () => setIsOpen(prev => !prev),
      setActiveIndex,
      buttonRef,
      itemsRef
    }),
    [isOpen, activeIndex]
  );
  
  return (
    <MenuContext.Provider value={value}>
      <div className="menu">{children}</div>
    </MenuContext.Provider>
  );
}

Menu.Button = function MenuButton({ children }: { children: ReactNode }) {
  const context = useContext(MenuContext)!;
  
  return (
    <button
      ref={context.buttonRef}
      onClick={context.toggle}
      aria-haspopup="true"
      aria-expanded={context.isOpen}
    >
      {children}
    </button>
  );
};

Menu.Items = function MenuItems({ children }: { children: ReactNode }) {
  const context = useContext(MenuContext)!;
  const ref = useRef<HTMLDivElement>(null);
  
  // Click outside to close
  useEffect(() => {
    if (!context.isOpen) return;
    
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        context.close();
      }
    };
    
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [context.isOpen]);
  
  if (!context.isOpen) return null;
  
  return (
    <div
      ref={ref}
      role="menu"
      className="menu-items"
      style={{
        animation: 'slideDown 150ms ease-out'
      }}
    >
      {React.Children.map(children, (child, index) => {
        if (React.isValidElement(child)) {
          return React.cloneElement(child, { index } as any);
        }
        return child;
      })}
    </div>
  );
};

Menu.Item = function MenuItem({
  index,
  onSelect,
  children
}: {
  index?: number;
  onSelect: () => void;
  children: ReactNode;
}) {
  const context = useContext(MenuContext)!;
  const isActive = context.activeIndex === index;
  
  return (
    <button
      ref={el => {
        if (index !== undefined) {
          context.itemsRef.current[index] = el;
        }
      }}
      role="menuitem"
      className={`menu-item ${isActive ? 'active' : ''}`}
      onClick={() => {
        onSelect();
        context.close();
      }}
      onMouseEnter={() => context.setActiveIndex(index!)}
    >
      {children}
    </button>
  );
};

// Usage
<Menu>
  <Menu.Button>Actions</Menu.Button>
  <Menu.Items>
    <Menu.Item onSelect={() => handleEdit()}>Edit</Menu.Item>
    <Menu.Item onSelect={() => handleDelete()}>Delete</Menu.Item>
    <Menu.Item onSelect={() => handleShare()}>Share</Menu.Item>
  </Menu.Items>
</Menu>
```

**Key features:**
1. **Keyboard navigation** - Arrow keys, Enter, Escape
2. **Focus management** - Auto-focus items, return to button
3. **Accessibility** - ARIA attributes, roles
4. **Click outside** - Close when clicking elsewhere
5. **Animations** - Smooth open/close
6. **Type-safe** - Full TypeScript support

**Architecture decisions:**
- Context for shared state (no prop drilling)
- Refs for DOM manipulation (focus, measurements)
- Auto-index with React.Children (no manual indices)
- Memoized context value (prevent re-renders)

This pattern scales to complex UIs while staying declarative and accessible."

---

## Summary

✅ **Compound components work together** through shared context  
✅ **Clean, declarative API** - natural composition  
✅ **Implicit state sharing** - no prop drilling  
✅ **Flexible arrangement** - compose however needed  
✅ **Namespace with parent** - `Card.Header`, `Card.Body`  
✅ **Validate context usage** - throw clear errors  
✅ **Perfect for UI patterns** - tabs, accordion, menus  
✅ **Great for component libraries** - professional API  

---

## Next Chapter

Continue to [Chapter 21: React Router v6](../../04-routing/21-react-router.md)

---

**Chapter 20 Complete** ✅  
You now understand compound components at a production engineer level.
