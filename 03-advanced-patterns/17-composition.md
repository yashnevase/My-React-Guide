# Chapter 17: Component Composition

> "Composition over inheritance is React's philosophy. Master composition to build flexible, reusable components."

---

## Table of Contents
- [What Is Composition?](#what-is-composition)
- [Children Prop Pattern](#children-prop-pattern)
- [Container Components](#container-components)
- [Specialization Pattern](#specialization-pattern)
- [Slots Pattern](#slots-pattern)
- [Render Props](#render-props)
- [Composition vs Inheritance](#composition-vs-inheritance)
- [Real Production Examples](#real-production-examples)
- [Interview Questions](#interview-questions)

---

## What Is Composition?

**Composition** = Building complex components from simpler ones by combining them.

Think Lego blocks: Small pieces → Complex structures

```tsx
// Instead of one giant component
<Dashboard>
  {/* 1000 lines of code */}
</Dashboard>

// Compose from smaller pieces
<Dashboard>
  <Header>
    <Logo />
    <Navigation />
    <UserMenu />
  </Header>
  <Sidebar>
    <SearchBar />
    <MenuList />
  </Sidebar>
  <Main>
    <Content />
  </Main>
  <Footer />
</Dashboard>
```

---

## Children Prop Pattern

### Basic Children

```tsx
function Card({ children }: { children: ReactNode }) {
  return (
    <div className="card">
      {children}
    </div>
  );
}

// Usage - ultimate flexibility
<Card>
  <h2>Title</h2>
  <p>Content</p>
  <button>Action</button>
</Card>

<Card>
  <Image src="photo.jpg" />
</Card>

<Card>
  <VideoPlayer />
  <CommentSection />
</Card>
```

---

### Children with Wrapper Logic

```tsx
function ErrorBoundary({ children }: { children: ReactNode }) {
  const [hasError, setHasError] = useState(false);
  
  if (hasError) {
    return <div>Something went wrong</div>;
  }
  
  return <>{children}</>;
}

// Wraps any component with error handling
<ErrorBoundary>
  <App />
</ErrorBoundary>
```

---

### Multiple Children Slots

```tsx
interface DialogProps {
  title: ReactNode;
  actions: ReactNode;
  children: ReactNode;
}

function Dialog({ title, actions, children }: DialogProps) {
  return (
    <div className="dialog">
      <header className="dialog-header">
        {title}
      </header>
      <div className="dialog-body">
        {children}
      </div>
      <footer className="dialog-footer">
        {actions}
      </footer>
    </div>
  );
}

// Usage - each slot is independent
<Dialog
  title={<h2>Confirm Delete</h2>}
  actions={
    <>
      <Button onClick={handleCancel}>Cancel</Button>
      <Button onClick={handleConfirm} variant="danger">Delete</Button>
    </>
  }
>
  <p>Are you sure you want to delete this item?</p>
</Dialog>
```

---

## Container Components

### Layout Containers

```tsx
// Page layout container
function PageLayout({ children }: { children: ReactNode }) {
  return (
    <div className="page-layout">
      <Header />
      <div className="page-content">
        {children}
      </div>
      <Footer />
    </div>
  );
}

// Two-column layout
function TwoColumnLayout({
  sidebar,
  main
}: {
  sidebar: ReactNode;
  main: ReactNode;
}) {
  return (
    <div className="two-column">
      <aside className="sidebar">{sidebar}</aside>
      <main className="main">{main}</main>
    </div>
  );
}

// Usage
<PageLayout>
  <TwoColumnLayout
    sidebar={<Navigation />}
    main={<Dashboard />}
  />
</PageLayout>
```

---

### Conditional Containers

```tsx
function AuthRequired({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  
  if (loading) return <Spinner />;
  if (!user) return <Navigate to="/login" />;
  
  return <>{children}</>;
}

// Protects entire section
<AuthRequired>
  <AdminDashboard />
</AuthRequired>
```

---

## Specialization Pattern

### Generic to Specific

```tsx
// Generic Button
function Button({
  children,
  variant = 'default',
  ...props
}: ButtonProps) {
  return (
    <button className={`btn btn-${variant}`} {...props}>
      {children}
    </button>
  );
}

// Specialized versions
function PrimaryButton(props: Omit<ButtonProps, 'variant'>) {
  return <Button variant="primary" {...props} />;
}

function DangerButton(props: Omit<ButtonProps, 'variant'>) {
  return <Button variant="danger" {...props} />;
}

function SubmitButton(props: Omit<ButtonProps, 'type'>) {
  return <PrimaryButton type="submit" {...props} />;
}

// Usage
<PrimaryButton onClick={handleSave}>Save</PrimaryButton>
<DangerButton onClick={handleDelete}>Delete</DangerButton>
<SubmitButton>Submit Form</SubmitButton>
```

---

### Dialog Specialization

```tsx
// Generic Dialog
function Dialog({ children, onClose }: DialogProps) {
  return (
    <div className="dialog-overlay">
      <div className="dialog">
        <button className="close" onClick={onClose}>×</button>
        {children}
      </div>
    </div>
  );
}

// Confirm Dialog
function ConfirmDialog({
  title,
  message,
  onConfirm,
  onCancel
}: ConfirmDialogProps) {
  return (
    <Dialog onClose={onCancel}>
      <h2>{title}</h2>
      <p>{message}</p>
      <div className="actions">
        <Button onClick={onCancel}>Cancel</Button>
        <PrimaryButton onClick={onConfirm}>Confirm</PrimaryButton>
      </div>
    </Dialog>
  );
}

// Alert Dialog
function AlertDialog({
  title,
  message,
  onClose
}: AlertDialogProps) {
  return (
    <Dialog onClose={onClose}>
      <h2>{title}</h2>
      <p>{message}</p>
      <PrimaryButton onClick={onClose}>OK</PrimaryButton>
    </Dialog>
  );
}
```

---

## Slots Pattern

### Named Slots

```tsx
interface CardWithSlotsProps {
  header?: ReactNode;
  content: ReactNode;
  footer?: ReactNode;
  actions?: ReactNode;
}

function CardWithSlots({
  header,
  content,
  footer,
  actions
}: CardWithSlotsProps) {
  return (
    <div className="card">
      {header && <div className="card-header">{header}</div>}
      <div className="card-content">{content}</div>
      {footer && <div className="card-footer">{footer}</div>}
      {actions && <div className="card-actions">{actions}</div>}
    </div>
  );
}

// Usage - fill only needed slots
<CardWithSlots
  header={<h3>User Profile</h3>}
  content={<UserInfo user={user} />}
  actions={
    <>
      <Button>Edit</Button>
      <Button>Delete</Button>
    </>
  }
/>
```

---

### Compound Components with Slots

```tsx
interface TabsContextType {
  activeTab: string;
  setActiveTab: (tab: string) => void;
}

const TabsContext = createContext<TabsContextType | null>(null);

function Tabs({
  children,
  defaultTab
}: {
  children: ReactNode;
  defaultTab: string;
}) {
  const [activeTab, setActiveTab] = useState(defaultTab);
  
  return (
    <TabsContext.Provider value={{ activeTab, setActiveTab }}>
      <div className="tabs">{children}</div>
    </TabsContext.Provider>
  );
}

function TabList({ children }: { children: ReactNode }) {
  return <div className="tab-list">{children}</div>;
}

function Tab({
  id,
  children
}: {
  id: string;
  children: ReactNode;
}) {
  const context = useContext(TabsContext)!;
  const isActive = context.activeTab === id;
  
  return (
    <button
      className={isActive ? 'tab active' : 'tab'}
      onClick={() => context.setActiveTab(id)}
    >
      {children}
    </button>
  );
}

function TabPanel({
  id,
  children
}: {
  id: string;
  children: ReactNode;
}) {
  const context = useContext(TabsContext)!;
  
  if (context.activeTab !== id) return null;
  
  return <div className="tab-panel">{children}</div>;
}

// Compose complete tabs system
<Tabs defaultTab="profile">
  <TabList>
    <Tab id="profile">Profile</Tab>
    <Tab id="settings">Settings</Tab>
    <Tab id="billing">Billing</Tab>
  </TabList>
  
  <TabPanel id="profile">
    <ProfileContent />
  </TabPanel>
  <TabPanel id="settings">
    <SettingsContent />
  </TabPanel>
  <TabPanel id="billing">
    <BillingContent />
  </TabPanel>
</Tabs>
```

---

## Render Props

### Function as Children

```tsx
function DataFetcher({
  url,
  children
}: {
  url: string;
  children: (data: { data: any; loading: boolean; error: Error | null }) => ReactNode;
}) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  useEffect(() => {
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
  
  return <>{children({ data, loading, error })}</>;
}

// Usage
<DataFetcher url="/api/users">
  {({ data, loading, error }) => {
    if (loading) return <Spinner />;
    if (error) return <Error error={error} />;
    return <UserList users={data} />;
  }}
</DataFetcher>
```

---

## Composition vs Inheritance

### React Way: Composition

```tsx
// ✅ React approach: Compose from smaller pieces
function WelcomeDialog() {
  return (
    <Dialog title="Welcome">
      <p>Thank you for visiting our spacecraft!</p>
    </Dialog>
  );
}

function Dialog({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="dialog">
      <h1>{title}</h1>
      {children}
    </div>
  );
}
```

---

### Traditional OOP: Inheritance (Don't do this in React)

```tsx
// ❌ Traditional OOP approach (don't use in React)
class Dialog extends Component {
  render() {
    return (
      <div className="dialog">
        <h1>{this.props.title}</h1>
        {this.renderContent()}
      </div>
    );
  }
  
  renderContent() {
    // Override in subclass
  }
}

class WelcomeDialog extends Dialog {
  renderContent() {
    return <p>Thank you for visiting our spacecraft!</p>;
  }
}
```

**Why composition wins:**
- More flexible (can mix and match)
- Easier to understand (what you see is what you get)
- Better for React's component model
- No inheritance hierarchy to manage

---

## Real Production Examples

### Example 1: Page Template

```tsx
function PageTemplate({
  title,
  subtitle,
  actions,
  children
}: {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1>{title}</h1>
          {subtitle && <p className="subtitle">{subtitle}</p>}
        </div>
        {actions && <div className="actions">{actions}</div>}
      </div>
      <div className="page-content">
        {children}
      </div>
    </div>
  );
}

// Usage across different pages
function UsersPage() {
  return (
    <PageTemplate
      title="Users"
      subtitle="Manage user accounts"
      actions={<Button>Add User</Button>}
    >
      <UserTable />
      <Pagination />
    </PageTemplate>
  );
}

function SettingsPage() {
  return (
    <PageTemplate title="Settings">
      <SettingsForm />
    </PageTemplate>
  );
}
```

---

### Example 2: Form Builder

```tsx
function Form({ onSubmit, children }: { onSubmit: () => void; children: ReactNode }) {
  return (
    <form onSubmit={e => { e.preventDefault(); onSubmit(); }}>
      {children}
    </form>
  );
}

function FormSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="form-section">
      <h3>{title}</h3>
      {children}
    </section>
  );
}

function FormField({
  label,
  error,
  children
}: {
  label: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div className="form-field">
      <label>{label}</label>
      {children}
      {error && <span className="error">{error}</span>}
    </div>
  );
}

// Compose complex forms
function UserForm() {
  return (
    <Form onSubmit={handleSubmit}>
      <FormSection title="Personal Information">
        <FormField label="First Name" error={errors.firstName}>
          <input value={values.firstName} onChange={handleChange} />
        </FormField>
        <FormField label="Last Name">
          <input value={values.lastName} onChange={handleChange} />
        </FormField>
      </FormSection>
      
      <FormSection title="Contact">
        <FormField label="Email" error={errors.email}>
          <input type="email" value={values.email} onChange={handleChange} />
        </FormField>
        <FormField label="Phone">
          <input type="tel" value={values.phone} onChange={handleChange} />
        </FormField>
      </FormSection>
      
      <Button type="submit">Save</Button>
    </Form>
  );
}
```

---

### Example 3: Data Display Components

```tsx
function DataCard({
  icon,
  label,
  value,
  trend,
  footer
}: {
  icon: ReactNode;
  label: string;
  value: string | number;
  trend?: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <div className="data-card">
      <div className="card-header">
        {icon}
        <span className="label">{label}</span>
      </div>
      <div className="card-value">
        {value}
        {trend}
      </div>
      {footer && <div className="card-footer">{footer}</div>}
    </div>
  );
}

function Trend({ value, positive }: { value: number; positive: boolean }) {
  return (
    <span className={positive ? 'trend-up' : 'trend-down'}>
      {positive ? '↑' : '↓'} {value}%
    </span>
  );
}

// Usage - compose dashboard
function Dashboard() {
  return (
    <div className="dashboard">
      <DataCard
        icon={<UsersIcon />}
        label="Total Users"
        value="12,345"
        trend={<Trend value={12} positive />}
        footer={<Link to="/users">View all</Link>}
      />
      
      <DataCard
        icon={<RevenueIcon />}
        label="Revenue"
        value="$54,321"
        trend={<Trend value={8} positive />}
      />
      
      <DataCard
        icon={<OrdersIcon />}
        label="Orders"
        value="1,234"
      />
    </div>
  );
}
```

---

## Interview Questions

### Junior Level

**Q: What is composition in React? Why is it preferred over inheritance?**

✅ **Strong Answer**:
"Composition means building complex components by combining simpler ones, rather than extending base classes.

**Example of composition:**
```tsx
function WelcomeDialog() {
  return (
    <Dialog title="Welcome">
      <p>Thank you for visiting!</p>
      <Button>Get Started</Button>
    </Dialog>
  );
}
```

Dialog is reusable - just pass different content as children.

**Why composition over inheritance:**

1. **More flexible** - Can mix and match components freely
2. **Easier to understand** - What you see is what you get
3. **Better for React** - Components are functions/objects, not classes
4. **No hierarchy** - Don't need to understand parent chain

**React philosophy:** You can create as many specialized versions as you need by composition, without inheritance:

```tsx
// Specialized through composition
function ConfirmDialog({ onConfirm }) {
  return (
    <Dialog title="Confirm">
      <p>Are you sure?</p>
      <Button onClick={onConfirm}>Yes</Button>
    </Dialog>
  );
}
```

In production, I've never needed class inheritance in React. Composition solves all use cases."

---

### Mid Level

**Q: Explain the children prop pattern and show how to create flexible, reusable components with it.**

✅ **Strong Answer**:
"Children prop is React's composition mechanism - it allows components to accept arbitrary content.

**Basic pattern:**
```tsx
function Card({ children }) {
  return (
    <div className="card">
      {children}
    </div>
  );
}

// Ultimate flexibility - accepts anything
<Card>
  <h2>Title</h2>
  <p>Content</p>
</Card>

<Card>
  <Image />
  <VideoPlayer />
</Card>
```

**Named slots pattern:**
```tsx
function Dialog({ title, actions, children }) {
  return (
    <div className="dialog">
      <header>{title}</header>
      <div>{children}</div>
      <footer>{actions}</footer>
    </div>
  );
}

<Dialog
  title={<h2>Confirm</h2>}
  actions={
    <>
      <Button>Cancel</Button>
      <Button>OK</Button>
    </>
  }
>
  <p>Are you sure?</p>
</Dialog>
```

**Wrapper pattern:**
```tsx
function ErrorBoundary({ children }) {
  const [hasError, setHasError] = useState(false);
  
  if (hasError) return <ErrorFallback />;
  
  return <>{children}</>;
}

// Wraps any component tree
<ErrorBoundary>
  <App />
</ErrorBoundary>
```

**Benefits:**
1. Components don't need to know about their content
2. Easier to compose and reuse
3. Flexible - can pass any valid React nodes
4. Decoupled - children are independent

**Real example:**
Built a modal system where Modal component handles overlay/positioning, but content is completely flexible:
```tsx
<Modal>
  <LoginForm />
</Modal>

<Modal>
  <ImageGallery />
</Modal>

<Modal>
  <CustomContent />
</Modal>
```

Same Modal, infinite possibilities."

---

### Senior Level

**Q: Design a flexible, composable UI component library architecture. How would you handle variants, theming, and composition?**

✅ **Strong Answer**:
"I'd build a layered architecture with primitive → composite → specialized components:

**Layer 1: Primitives (base building blocks)**
```tsx
// Minimal, unstyled primitives
function Box({ as: Component = 'div', children, ...props }) {
  return <Component {...props}>{children}</Component>;
}

function Text({ as = 'span', children, ...props }) {
  return <Box as={as} {...props}>{children}</Box>;
}

function Button({ children, ...props }) {
  return <box as="button" {...props}>{children}</Box>;
}
```

**Layer 2: Styled Components (themed)**
```tsx
// Apply design system
function Card({ variant = 'default', children, ...props }) {
  const styles = {
    default: 'bg-white shadow-md rounded-lg p-4',
    outlined: 'border-2 border-gray-200 rounded-lg p-4',
    elevated: 'bg-white shadow-xl rounded-lg p-6'
  };
  
  return (
    <Box className={styles[variant]} {...props}>
      {children}
    </Box>
  );
}
```

**Layer 3: Compound Components**
```tsx
// Composable API
Card.Header = ({ children }) => (
  <Box className="border-b pb-2 mb-4">{children}</Box>
);

Card.Body = ({ children }) => (
  <Box>{children}</Box>
);

Card.Footer = ({ children }) => (
  <Box className="border-t pt-2 mt-4">{children}</Box>
);

// Usage
<Card variant="elevated">
  <Card.Header>
    <Text as="h3">Title</Text>
  </Card.Header>
  <Card.Body>
    <Text>Content goes here</Text>
  </Card.Body>
  <Card.Footer>
    <Button>Action</Button>
  </Card.Footer>
</Card>
```

**Theming system:**
```tsx
const ThemeContext = createContext();

function ThemeProvider({ theme, children }) {
  return (
    <ThemeContext.Provider value={theme}>
      {children}
    </ThemeContext.Provider>
  );
}

function useTheme() {
  return useContext(ThemeContext);
}

// Components access theme
function Button({ variant, children }) {
  const theme = useTheme();
  const styles = theme.button[variant];
  return <button className={styles}>{children}</button>;
}
```

**Polymorphic components:**
```tsx
// 'as' prop for flexibility
<Button as="a" href="/link">Link Button</Button>
<Button as={Link} to="/page">Router Link</Button>
<Button>Regular Button</Button>
```

**Composition patterns:**
```tsx
// Layout components
function Stack({ gap = 4, direction = 'vertical', children }) {
  return (
    <Box className={`flex flex-${direction} gap-${gap}`}>
      {children}
    </Box>
  );
}

// Usage
<Stack direction="horizontal" gap={2}>
  <Button>One</Button>
  <Button>Two</Button>
  <Button>Three</Button>
</Stack>
```

**Real architecture I built:**

Component library serving 50+ teams:
- **20 primitives** (Box, Text, Button, Input, etc.)
- **50 composite components** (Card, Modal, Tabs, etc.)
- **100+ specialized variants** through composition
- **Full theming** support (light/dark + custom themes)
- **Type-safe** with TypeScript
- **Accessible** (ARIA, keyboard nav)

**Key decisions:**
1. Primitives are unstyled (maximum flexibility)
2. Style layer separate (easy to theme)
3. Composition over props (fewer props, more flexibility)
4. Compound components for complex UI (clear, declarative API)
5. TypeScript for safety (catch errors at compile time)

Result: Teams build custom UIs 3x faster, with consistent design and accessibility."

---

## Summary

✅ **Composition builds complex from simple** - Lego block approach  
✅ **Children prop is key** - ultimate flexibility  
✅ **Prefer composition over inheritance** - React's philosophy  
✅ **Slots pattern** - named sections for structured layouts  
✅ **Specialization** - create specific from generic  
✅ **Compound components** - related components that work together  
✅ **Render props** - pass rendering logic as function  
✅ **Wrappers** - add behavior without changing structure  

---

## Next Chapter

Continue to [Chapter 18: Higher-Order Components (HOCs)](./18-hocs.md)

---

**Chapter 17 Complete** ✅  
You now understand component composition at a production engineer level.
