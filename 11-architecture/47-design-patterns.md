# Chapter 47: Design Patterns in React

> "Master proven design patterns for building maintainable and scalable React applications."

---

## Table of Contents
- [Creational Patterns](#creational-patterns)
- [Structural Patterns](#structural-patterns)
- [Behavioral Patterns](#behavioral-patterns)
- [React-Specific Patterns](#react-specific-patterns)
- [Architectural Patterns](#architectural-patterns)
- [Anti-Patterns to Avoid](#anti-patterns-to-avoid)
- [Pattern Selection Guide](#pattern-selection-guide)
- [Interview Questions](#interview-questions)

---

## Creational Patterns

### Factory Pattern

```tsx
// Component Factory
interface ComponentConfig {
  type: 'input' | 'select' | 'textarea';
  props: Record<string, any>;
}

class ComponentFactory {
  static create(config: ComponentConfig): React.ReactElement {
    switch (config.type) {
      case 'input':
        return <Input {...config.props} />;
      case 'select':
        return <Select {...config.props} />;
      case 'textarea':
        return <Textarea {...config.props} />;
      default:
        throw new Error(`Unknown component type: ${config.type}`);
    }
  }
}

// Usage
const formFields = [
  { type: 'input', props: { name: 'email', type: 'email' } },
  { type: 'select', props: { name: 'country', options: countries } }
];

formFields.map(field => ComponentFactory.create(field));
```

---

### Builder Pattern

```tsx
// Query Builder
class QueryBuilder {
  private query: Query = {
    select: [],
    where: {},
    orderBy: [],
    limit: undefined
  };
  
  select(fields: string[]): this {
    this.query.select = fields;
    return this;
  }
  
  where(conditions: Record<string, any>): this {
    this.query.where = { ...this.query.where, ...conditions };
    return this;
  }
  
  orderBy(field: string, direction: 'asc' | 'desc' = 'asc'): this {
    this.query.orderBy.push({ field, direction });
    return this;
  }
  
  limit(count: number): this {
    this.query.limit = count;
    return this;
  }
  
  build(): Query {
    return { ...this.query };
  }
}

// Usage
const query = new QueryBuilder()
  .select(['name', 'email', 'role'])
  .where({ active: true })
  .orderBy('name')
  .limit(10)
  .build();
```

---

### Singleton Pattern

```tsx
// Store Singleton
class Store {
  private static instance: Store;
  private state: AppState = {};
  
  private constructor() {}
  
  static getInstance(): Store {
    if (!Store.instance) {
      Store.instance = new Store();
    }
    return Store.instance;
  }
  
  getState(): AppState {
    return this.state;
  }
  
  setState(updates: Partial<AppState>): void {
    this.state = { ...this.state, ...updates };
  }
}

// React Hook for Singleton
export const useStore = () => {
  const store = Store.getInstance();
  const [state, setState] = useState(store.getState());
  
  useEffect(() => {
    const handleUpdate = () => setState(store.getState());
    // Subscribe to store changes
    store.subscribe(handleUpdate);
    return () => store.unsubscribe(handleUpdate);
  }, [store]);
  
  return {
    state,
    setState: (updates: Partial<AppState>) => store.setState(updates)
  };
};
```

---

### Prototype Pattern

```tsx
// Component Prototype
interface ComponentPrototype {
  clone(): ComponentPrototype;
  render(): React.ReactElement;
}

class CardPrototype implements ComponentPrototype {
  constructor(
    private title: string,
    private content: string,
    private variant: 'default' | 'elevated' | 'outlined'
  ) {}
  
  clone(): CardPrototype {
    return new CardPrototype(this.title, this.content, this.variant);
  }
  
  render(): React.ReactElement {
    return (
      <Card variant={this.variant}>
        <h3>{this.title}</h3>
        <p>{this.content}</p>
      </Card>
    );
  }
  
  withTitle(title: string): CardPrototype {
    const clone = this.clone();
    (clone as any).title = title;
    return clone;
  }
  
  withVariant(variant: 'default' | 'elevated' | 'outlined'): CardPrototype {
    const clone = this.clone();
    (clone as any).variant = variant;
    return clone;
  }
}

// Usage
const baseCard = new CardPrototype('Default Title', 'Default content', 'default');
const elevatedCard = baseCard.withVariant('elevated').withTitle('Elevated Card');
```

---

## Structural Patterns

### Adapter Pattern

```tsx
// API Adapter
interface LegacyAPI {
  getUser(id: number): Promise<LegacyUser>;
  createUser(data: LegacyUserData): Promise<LegacyUser>;
}

interface ModernAPI {
  getUser(id: string): Promise<User>;
  createUser(data: UserData): Promise<User>;
}

class APIAdapter implements ModernAPI {
  constructor(private legacyAPI: LegacyAPI) {}
  
  async getUser(id: string): Promise<User> {
    const legacyUser = await this.legacyAPI.getUser(parseInt(id));
    return this.transformLegacyUser(legacyUser);
  }
  
  async createUser(data: UserData): Promise<User> {
    const legacyData = this.transformUserData(data);
    const legacyUser = await this.legacyAPI.createUser(legacyData);
    return this.transformLegacyUser(legacyUser);
  }
  
  private transformLegacyUser(legacy: LegacyUser): User {
    return {
      id: legacy.id.toString(),
      email: legacy.email_address,
      name: `${legacy.first_name} ${legacy.last_name}`,
      createdAt: new Date(legacy.created_at)
    };
  }
  
  private transformUserData(data: UserData): LegacyUserData {
    const [first, ...rest] = data.name.split(' ');
    return {
      email_address: data.email,
      first_name: first,
      last_name: rest.join(' ')
    };
  }
}
```

---

### Decorator Pattern

```tsx
// Component Decorator
interface ComponentDecorator {
  render(): React.ReactElement;
}

class BaseComponent implements ComponentDecorator {
  constructor(private component: React.ComponentType<any>) {}
  
  render(): React.ReactElement {
    return <this.component />;
  }
}

class WithLoadingDecorator implements ComponentDecorator {
  constructor(private wrapped: ComponentDecorator) {}
  
  render(): React.ReactElement {
    return (
      <LoadingBoundary>
        {this.wrapped.render()}
      </LoadingBoundary>
    );
  }
}

class WithErrorBoundaryDecorator implements ComponentDecorator {
  constructor(
    private wrapped: ComponentDecorator,
    private fallback?: React.ComponentType<{ error: Error }>
  ) {}
  
  render(): React.ReactElement {
    return (
      <ErrorBoundary Fallback={this.fallback}>
        {this.wrapped.render()}
      </ErrorBoundary>
    );
  }
}

// Higher-Order Component version
export const withLoading = <P extends object>(
  Component: React.ComponentType<P>
): React.ComponentType<P> => {
  return (props) => (
    <LoadingBoundary>
      <Component {...props} />
    </LoadingBoundary>
  );
};

export const withErrorBoundary = <P extends object>(
  Component: React.ComponentType<P>,
  Fallback?: React.ComponentType<{ error: Error }>
): React.ComponentType<P> => {
  return (props) => (
    <ErrorBoundary Fallback={Fallback}>
      <Component {...props} />
    </ErrorBoundary>
  );
};

// Compose decorators
const EnhancedComponent = new WithErrorBoundaryDecorator(
  new WithLoadingDecorator(
    new BaseComponent(MyComponent)
  ),
  ErrorFallback
);
```

---

### Facade Pattern

```tsx
// Analytics Facade
class AnalyticsFacade {
  constructor(
    private googleAnalytics: GoogleAnalytics,
    private mixpanel: Mixpanel,
    private hotjar: Hotjar
  ) {}
  
  trackPageView(page: string): void {
    this.googleAnalytics.pageview(page);
    this.mixpanel.track('Page View', { page });
    this.hotjar.stateChange(page);
  }
  
  trackEvent(name: string, properties?: Record<string, any>): void {
    this.googleAnalytics.event(name, properties);
    this.mixpanel.track(name, properties);
  }
  
  identifyUser(userId: string, traits?: Record<string, any>): void {
    this.googleAnalytics.set('userId', userId);
    this.mixpanel.identify(userId);
    this.mixpanel.people.set(traits || {});
  }
  
  // Simplified API for common operations
  trackSignup(userId: string, method: string): void {
    this.identifyUser(userId, { signupMethod: method });
    this.trackEvent('User Signed Up', { method });
  }
  
  trackPurchase(order: Order): void {
    this.trackEvent('Purchase Completed', {
      orderId: order.id,
      value: order.total,
      currency: order.currency
    });
  }
}

// React Hook
export const useAnalytics = () => {
  const analytics = useContext(AnalyticsContext);
  
  return {
    trackPageView: analytics.trackPageView.bind(analytics),
    trackEvent: analytics.trackEvent.bind(analytics),
    trackSignup: analytics.trackSignup.bind(analytics),
    trackPurchase: analytics.trackPurchase.bind(analytics)
  };
};
```

---

### Composite Pattern

```tsx
// UI Component Tree
interface UIComponent {
  render(): React.ReactElement;
  add(child: UIComponent): void;
  remove(child: UIComponent): void;
}

class LeafComponent implements UIComponent {
  constructor(private element: React.ReactElement) {}
  
  render(): React.ReactElement {
    return this.element;
  }
  
  add(child: UIComponent): void {
    throw new Error('Cannot add child to leaf');
  }
  
  remove(child: UIComponent): void {
    throw new Error('Cannot remove child from leaf');
  }
}

class CompositeComponent implements UIComponent {
  private children: UIComponent[] = [];
  
  constructor(private type: string, private props: any = {}) {}
  
  add(child: UIComponent): void {
    this.children.push(child);
  }
  
  remove(child: UIComponent): void {
    const index = this.children.indexOf(child);
    if (index > -1) {
      this.children.splice(index, 1);
    }
  }
  
  render(): React.ReactElement {
    const Tag = this.type as any;
    return (
      <Tag {...this.props}>
        {this.children.map(child => (
          <React.Fragment key={Math.random()}>
            {child.render()}
          </React.Fragment>
        ))}
      </Tag>
    );
  }
}

// Usage
const sidebar = new CompositeComponent('div', { className: 'sidebar' });
const header = new CompositeComponent('header');
const nav = new CompositeComponent('nav');
const logo = new LeafComponent(<img src="/logo.png" alt="Logo" />);
const menu = new LeafComponent(<NavigationMenu />);

header.add(logo);
nav.add(menu);
sidebar.add(header);
sidebar.add(nav);
```

---

## Behavioral Patterns

### Observer Pattern

```tsx
// Event Emitter
class EventEmitter {
  private events: Map<string, Function[]> = new Map();
  
  on(event: string, listener: Function): void {
    if (!this.events.has(event)) {
      this.events.set(event, []);
    }
    this.events.get(event)!.push(listener);
  }
  
  off(event: string, listener: Function): void {
    const listeners = this.events.get(event);
    if (listeners) {
      const index = listeners.indexOf(listener);
      if (index > -1) {
        listeners.splice(index, 1);
      }
    }
  }
  
  emit(event: string, ...args: any[]): void {
    const listeners = this.events.get(event);
    if (listeners) {
      listeners.forEach(listener => listener(...args));
    }
  }
}

// React Hook for Observer
export const useObserver = (eventEmitter: EventEmitter) => {
  const [events, setEvents] = useState<Record<string, any>>({});
  
  useEffect(() => {
    const listeners: Array<[string, Function]> = [];
    
    for (const [event, data] of Object.entries(events)) {
      const listener = (newData: any) => {
        setEvents(prev => ({ ...prev, [event]: newData }));
      };
      
      eventEmitter.on(event, listener);
      listeners.push([event, listener]);
    }
    
    return () => {
      listeners.forEach(([event, listener]) => {
        eventEmitter.off(event, listener);
      });
    };
  }, [eventEmitter]);
  
  return {
    subscribe: (event: string, initialData?: any) => {
      setEvents(prev => ({ ...prev, [event]: initialData }));
    },
    emit: (event: string, data: any) => {
      eventEmitter.emit(event, data);
    }
  };
};
```

---

### Strategy Pattern

```tsx
// Validation Strategies
interface ValidationStrategy {
  validate(value: any): boolean;
  getMessage(): string;
}

class RequiredValidation implements ValidationStrategy {
  validate(value: any): boolean {
    return value !== null && value !== undefined && value !== '';
  }
  
  getMessage(): string {
    return 'This field is required';
  }
}

class EmailValidation implements ValidationStrategy {
  validate(value: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(value);
  }
  
  getMessage(): string {
    return 'Please enter a valid email address';
  }
}

class MinLengthValidation implements ValidationStrategy {
  constructor(private minLength: number) {}
  
  validate(value: string): boolean {
    return value.length >= this.minLength;
  }
  
  getMessage(): string {
    return `Minimum length is ${this.minLength} characters`;
  }
}

// Context for validation
class ValidationContext {
  private strategies: ValidationStrategy[] = [];
  
  addStrategy(strategy: ValidationStrategy): void {
    this.strategies.push(strategy);
  }
  
  validate(value: any): { isValid: boolean; errors: string[] } {
    const errors: string[] = [];
    
    for (const strategy of this.strategies) {
      if (!strategy.validate(value)) {
        errors.push(strategy.getMessage());
      }
    }
    
    return {
      isValid: errors.length === 0,
      errors
    };
  }
}

// React Hook
export const useValidation = () => {
  const [contexts, setContexts] = useState<Map<string, ValidationContext>>(new Map());
  
  const createValidator = (name: string, strategies: ValidationStrategy[]) => {
    const context = new ValidationContext();
    strategies.forEach(strategy => context.addStrategy(strategy));
    
    setContexts(prev => new Map(prev).set(name, context));
    
    return (value: any) => context.validate(value);
  };
  
  return { createValidator };
};
```

---

### Command Pattern

```tsx
// Command System
interface Command {
  execute(): Promise<any>;
  undo(): Promise<any>;
}

class CreateUserCommand implements Command {
  constructor(
    private userService: UserService,
    private userData: UserData
  ) {}
  
  async execute(): Promise<User> {
    return this.userService.create(this.userData);
  }
  
  async undo(): Promise<void> {
    const user = await this.userService.findByEmail(this.userData.email);
    if (user) {
      await this.userService.delete(user.id);
    }
  }
}

class UpdateUserCommand implements Command {
  private previousData?: User;
  
  constructor(
    private userService: UserService,
    private userId: string,
    private newData: Partial<UserData>
  ) {}
  
  async execute(): Promise<User> {
    this.previousData = await this.userService.findById(this.userId);
    return this.userService.update(this.userId, this.newData);
  }
  
  async undo(): Promise<void> {
    if (this.previousData) {
      await this.userService.update(this.userId, this.previousData);
    }
  }
}

// Command Invoker
class CommandInvoker {
  private history: Command[] = [];
  private currentIndex = -1;
  
  async execute(command: Command): Promise<any> {
    const result = await command.execute();
    
    // Clear any commands after current index
    this.history = this.history.slice(0, this.currentIndex + 1);
    this.history.push(command);
    this.currentIndex++;
    
    return result;
  }
  
  async undo(): Promise<void> {
    if (this.currentIndex >= 0) {
      const command = this.history[this.currentIndex];
      await command.undo();
      this.currentIndex--;
    }
  }
  
  async redo(): Promise<void> {
    if (this.currentIndex < this.history.length - 1) {
      this.currentIndex++;
      const command = this.history[this.currentIndex];
      await command.execute();
    }
  }
}

// React Hook
export const useCommandHistory = () => {
  const invoker = new CommandInvoker();
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);
  
  const execute = useCallback(async (command: Command) => {
    const result = await invoker.execute(command);
    setCanUndo(invoker['currentIndex'] >= 0);
    setCanRedo(invoker['currentIndex'] < invoker['history'].length - 1);
    return result;
  }, [invoker]);
  
  const undo = useCallback(async () => {
    await invoker.undo();
    setCanUndo(invoker['currentIndex'] >= 0);
    setCanRedo(invoker['currentIndex'] < invoker['history'].length - 1);
  }, [invoker]);
  
  const redo = useCallback(async () => {
    await invoker.redo();
    setCanUndo(invoker['currentIndex'] >= 0);
    setCanRedo(invoker['currentIndex'] < invoker['history'].length - 1);
  }, [invoker]);
  
  return { execute, undo, redo, canUndo, canRedo };
};
```

---

### State Pattern

```tsx
// Component States
interface ComponentState {
  render(): React.ReactElement;
  enter(context: ComponentContext): void;
  exit(context: ComponentContext): void;
}

class LoadingState implements ComponentState {
  enter(context: ComponentContext): void {
    context.startLoading();
  }
  
  exit(context: ComponentContext): void {
    context.stopLoading();
  }
  
  render(): React.ReactElement {
    return <LoadingSpinner />;
  }
}

class SuccessState implements ComponentState {
  constructor(private data: any) {}
  
  enter(context: ComponentContext): void {
    context.stopLoading();
  }
  
  exit(context: ComponentContext): void {
    // Cleanup if needed
  }
  
  render(): React.ReactElement {
    return <DataDisplay data={this.data} />;
  }
}

class ErrorState implements ComponentState {
  constructor(private error: Error) {}
  
  enter(context: ComponentContext): void {
    context.stopLoading();
    context.logError(this.error);
  }
  
  exit(context: ComponentContext): void {
    // Cleanup if needed
  }
  
  render(): React.ReactElement {
    return <ErrorMessage error={this.error} />;
  }
}

// Context
class ComponentContext {
  private state: ComponentState;
  private listeners: Function[] = [];
  
  constructor(initialState: ComponentState) {
    this.state = initialState;
    this.state.enter(this);
  }
  
  setState(newState: ComponentState): void {
    this.state.exit(this);
    this.state = newState;
    this.state.enter(this);
    this.notify();
  }
  
  render(): React.ReactElement {
    return this.state.render();
  }
  
  subscribe(listener: Function): void {
    this.listeners.push(listener);
  }
  
  unsubscribe(listener: Function): void {
    const index = this.listeners.indexOf(listener);
    if (index > -1) {
      this.listeners.splice(index, 1);
    }
  }
  
  private notify(): void {
    this.listeners.forEach(listener => listener());
  }
  
  // Context methods
  startLoading(): void { /* ... */ }
  stopLoading(): void { /* ... */ }
  logError(error: Error): void { /* ... */ }
}

// React Component
export const StatefulComponent: React.FC = () => {
  const contextRef = useRef<ComponentContext>();
  const [, forceUpdate] = useReducer(x => x + 1, 0);
  
  useEffect(() => {
    const context = new ComponentContext(new LoadingState());
    contextRef.current = context;
    
    context.subscribe(() => forceUpdate());
    
    // Simulate data fetching
    fetchData()
      .then(data => {
        context.setState(new SuccessState(data));
      })
      .catch(error => {
        context.setState(new ErrorState(error));
      });
    
    return () => {
      // Cleanup
    };
  }, []);
  
  return contextRef.current?.render() || null;
};
```

---

## React-Specific Patterns

### Container/Presentational Pattern

```tsx
// Presentational Component (Dumb)
interface UserListProps {
  users: User[];
  loading: boolean;
  error: string | null;
  onUserClick: (user: User) => void;
}

const UserList: React.FC<UserListProps> = ({
  users,
  loading,
  error,
  onUserClick
}) => {
  if (loading) return <div>Loading users...</div>;
  if (error) return <div>Error: {error}</div>;
  
  return (
    <ul>
      {users.map(user => (
        <li key={user.id} onClick={() => onUserClick(user)}>
          {user.name} - {user.email}
        </li>
      ))}
    </ul>
  );
};

// Container Component (Smart)
const UserListContainer: React.FC = () => {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  useEffect(() => {
    fetchUsers()
      .then(setUsers)
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  }, []);
  
  const handleUserClick = useCallback((user: User) => {
    // Handle user click
    navigate(`/users/${user.id}`);
  }, []);
  
  return (
    <UserList
      users={users}
      loading={loading}
      error={error}
      onUserClick={handleUserClick}
    />
  );
};
```

---

### Render Props Pattern

```tsx
// Data Provider with Render Props
interface DataProviderProps<T> {
  url: string;
  children: (data: {
    data: T | null;
    loading: boolean;
    error: Error | null;
    refetch: () => void;
  }) => React.ReactNode;
}

function DataProvider<T>({ url, children }: DataProviderProps<T>) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  
  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    
    try {
      const response = await fetch(url);
      const result = await response.json();
      setData(result);
    } catch (err) {
      setError(err as Error);
    } finally {
      setLoading(false);
    }
  }, [url]);
  
  useEffect(() => {
    fetchData();
  }, [fetchData]);
  
  return (
    <>
      {children({
        data,
        loading,
        error,
        refetch: fetchData
      })}
    </>
  );
}

// Usage
const UserProfile: React.FC = () => {
  return (
    <DataProvider<User> url="/api/user/profile">
      {({ data, loading, error, refetch }) => {
        if (loading) return <ProfileSkeleton />;
        if (error) return <ErrorMessage error={error} />;
        if (!data) return null;
        
        return (
          <div>
            <h1>{data.name}</h1>
            <p>{data.email}</p>
            <button onClick={refetch}>Refresh</button>
          </div>
        );
      }}
    </DataProvider>
  );
};
```

---

### Higher-Order Component (HOC) Pattern

```tsx
// Generic HOC for data fetching
interface WithDataProps<T> {
  data: T | null;
  loading: boolean;
  error: Error | null;
  refetch: () => void;
}

function withData<P extends object>(
  url: string | ((props: P) => string),
  options: RequestInit = {}
) {
  return function (WrappedComponent: React.ComponentType<P & WithDataProps<any>>) {
    return function WithDataComponent(props: P) {
      const [data, setData] = useState<any>(null);
      const [loading, setLoading] = useState(true);
      const [error, setError] = useState<Error | null>(null);
      
      const actualUrl = typeof url === 'function' ? url(props) : url;
      
      const fetchData = useCallback(async () => {
        setLoading(true);
        setError(null);
        
        try {
          const response = await fetch(actualUrl, options);
          const result = await response.json();
          setData(result);
        } catch (err) {
          setError(err as Error);
        } finally {
          setLoading(false);
        }
      }, [actualUrl]);
      
      useEffect(() => {
        fetchData();
      }, [fetchData]);
      
      return (
        <WrappedComponent
          {...props}
          data={data}
          loading={loading}
          error={error}
          refetch={fetchData}
        />
      );
    };
  };
}

// Usage
const UserDetail = ({ data, loading, error, refetch }: WithDataProps<User> & { userId: string }) => {
  if (loading) return <div>Loading...</div>;
  if (error) return <div>Error: {error.message}</div>;
  if (!data) return null;
  
  return (
    <div>
      <h1>{data.name}</h1>
      <button onClick={refetch}>Refresh</button>
    </div>
  );
};

const EnhancedUserDetail = withData<User>(({ userId }) => `/api/users/${userId}`)(UserDetail);
```

---

### Compound Components Pattern

```tsx
// Tab Component with Compound Pattern
interface TabContextValue {
  activeTab: string;
  setActiveTab: (tab: string) => void;
}

const TabContext = createContext<TabContextValue | undefined>(undefined);

const Tabs: React.FC<{ children: React.ReactNode; defaultTab?: string }> = ({
  children,
  defaultTab
}) => {
  const [activeTab, setActiveTab] = useState(defaultTab || '');
  
  return (
    <TabContext.Provider value={{ activeTab, setActiveTab }}>
      <div className="tabs">{children}</div>
    </TabContext.Provider>
  );
};

const TabList: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  return <div className="tab-list">{children}</div>;
};

const Tab: React.FC<{ value: string; children: React.ReactNode }> = ({
  value,
  children
}) => {
  const context = useContext(TabContext);
  if (!context) throw new Error('Tab must be used within Tabs');
  
  const { activeTab, setActiveTab } = context;
  const isActive = activeTab === value;
  
  return (
    <button
      className={`tab ${isActive ? 'active' : ''}`}
      onClick={() => setActiveTab(value)}
    >
      {children}
    </button>
  );
};

const TabPanels: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  return <div className="tab-panels">{children}</div>;
};

const TabPanel: React.FC<{ value: string; children: React.ReactNode }> = ({
  value,
  children
}) => {
  const context = useContext(TabContext);
  if (!context) throw new Error('TabPanel must be used within Tabs');
  
  const { activeTab } = context;
  const isActive = activeTab === value;
  
  if (!isActive) return null;
  
  return <div className="tab-panel">{children}</div>;
};

// Attach sub-components
Tabs.List = TabList;
Tabs.Tab = Tab;
Tabs.Panels = TabPanels;
Tabs.Panel = TabPanel;

// Usage
const ExampleTabs: React.FC = () => {
  return (
    <Tabs defaultTab="profile">
      <Tabs.List>
        <Tabs.Tab value="profile">Profile</Tabs.Tab>
        <Tabs.Tab value="settings">Settings</Tabs.Tab>
        <Tabs.Tab value="billing">Billing</Tabs.Tab>
      </Tabs.List>
      
      <Tabs.Panels>
        <Tabs.Panel value="profile">
          <ProfileContent />
        </Tabs.Panel>
        <Tabs.Panel value="settings">
          <SettingsContent />
        </Tabs.Panel>
        <Tabs.Panel value="billing">
          <BillingContent />
        </Tabs.Panel>
      </Tabs.Panels>
    </Tabs>
  );
};
```

---

## Architectural Patterns

### Provider Pattern

```tsx
// App Context Provider
interface AppContextValue {
  user: User | null;
  theme: Theme;
  language: string;
  updateUser: (user: User | null) => void;
  updateTheme: (theme: Theme) => void;
  updateLanguage: (language: string) => void;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({
  children
}) => {
  const [user, setUser] = useState<User | null>(null);
  const [theme, setTheme] = useState<Theme>('light');
  const [language, setLanguage] = useState('en');
  
  // Initialize from localStorage
  useEffect(() => {
    const savedTheme = localStorage.getItem('theme') as Theme;
    const savedLanguage = localStorage.getItem('language');
    
    if (savedTheme) setTheme(savedTheme);
    if (savedLanguage) setLanguage(savedLanguage);
  }, []);
  
  // Persist changes
  useEffect(() => {
    localStorage.setItem('theme', theme);
  }, [theme]);
  
  useEffect(() => {
    localStorage.setItem('language', language);
  }, [language]);
  
  const value: AppContextValue = {
    user,
    theme,
    language,
    updateUser: setUser,
    updateTheme: setTheme,
    updateLanguage: setLanguage
  };
  
  return (
    <AppContext.Provider value={value}>
      <ThemeProvider theme={themes[theme]}>
        <I18nProvider language={language}>
          {children}
        </I18nProvider>
      </ThemeProvider>
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within AppProvider');
  }
  return context;
};
```

---

### Plugin Architecture Pattern

```tsx
// Plugin System
interface Plugin {
  name: string;
  version: string;
  initialize(app: App): void;
  destroy(): void;
}

interface App {
  registerComponent(name: string, component: React.ComponentType): void;
  registerRoute(path: string, component: React.ComponentType): void;
  registerHook(name: string, callback: Function): void;
  getComponent(name: string): React.ComponentType | undefined;
}

class PluginManager {
  private plugins: Map<string, Plugin> = new Map();
  private app: App;
  
  constructor(app: App) {
    this.app = app;
  }
  
  async loadPlugin(plugin: Plugin): Promise<void> {
    if (this.plugins.has(plugin.name)) {
      throw new Error(`Plugin ${plugin.name} already loaded`);
    }
    
    await plugin.initialize(this.app);
    this.plugins.set(plugin.name, plugin);
  }
  
  unloadPlugin(name: string): void {
    const plugin = this.plugins.get(name);
    if (plugin) {
      plugin.destroy();
      this.plugins.delete(name);
    }
  }
  
  getPlugin(name: string): Plugin | undefined {
    return this.plugins.get(name);
  }
}

// Example Plugin
class AnalyticsPlugin implements Plugin {
  name = 'analytics';
  version = '1.0.0';
  
  initialize(app: App): void {
    // Register analytics components
    app.registerComponent('AnalyticsDashboard', AnalyticsDashboard);
    
    // Register routes
    app.registerRoute('/analytics', AnalyticsPage);
    
    // Register hooks
    app.registerHook('pageView', this.trackPageView);
    app.registerHook('userAction', this.trackUserAction);
  }
  
  destroy(): void {
    // Cleanup
  }
  
  private trackPageView = (path: string): void => {
    // Track page view
  };
  
  private trackUserAction = (action: string, data: any): void => {
    // Track user action
  };
}
```

---

### CQRS Pattern

```tsx
// Command Query Responsibility Segregation
// Commands (Write operations)
interface Command {
  id: string;
  type: string;
  data: any;
  timestamp: Date;
}

class CommandHandler {
  async handle(command: Command): Promise<void> {
    switch (command.type) {
      case 'CREATE_USER':
        await this.createUser(command.data);
        break;
      case 'UPDATE_USER':
        await this.updateUser(command.data);
        break;
      case 'DELETE_USER':
        await this.deleteUser(command.data);
        break;
    }
  }
  
  private async createUser(data: CreateUserCommand): Promise<void> {
    // Write to write database
    await this.writeDb.users.create(data);
    
    // Emit event
    await this.eventBus.emit('USER_CREATED', data);
  }
}

// Queries (Read operations)
interface Query {
  id: string;
  type: string;
  parameters: any;
}

class QueryHandler {
  async handle(query: Query): Promise<any> {
    switch (query.type) {
      case 'GET_USER':
        return this.getUser(query.parameters);
      case 'LIST_USERS':
        return this.listUsers(query.parameters);
      case 'SEARCH_USERS':
        return this.searchUsers(query.parameters);
    }
  }
  
  private async getUser(params: { id: string }): Promise<User> {
    // Read from read database (optimized for reads)
    return this.readDb.users.findById(params.id);
  }
  
  private async listUsers(params: ListUsersParams): Promise<User[]> {
    return this.readDb.users.findMany(params);
  }
}

// React Hooks
export const useCommand = () => {
  const commandHandler = useContext(CommandHandlerContext);
  
  return useCallback(async (type: string, data: any) => {
    const command: Command = {
      id: generateId(),
      type,
      data,
      timestamp: new Date()
    };
    
    return commandHandler.handle(command);
  }, [commandHandler]);
};

export const useQuery = <T = any>(type: string, params: any) => {
  const queryHandler = useContext(QueryHandlerContext);
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  
  useEffect(() => {
    const executeQuery = async () => {
      try {
        setLoading(true);
        const query: Query = {
          id: generateId(),
          type,
          params,
          timestamp: new Date()
        };
        
        const result = await queryHandler.handle(query);
        setData(result);
      } catch (err) {
        setError(err as Error);
      } finally {
        setLoading(false);
      }
    };
    
    executeQuery();
  }, [type, params, queryHandler]);
  
  return { data, loading, error };
};
```

---

## Anti-Patterns to Avoid

### God Component Anti-Pattern

```tsx
// ❌ Bad: God Component doing everything
const Dashboard: React.FC = () => {
  const [users, setUsers] = useState<User[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [analytics, setAnalytics] = useState<AnalyticsData>({});
  
  // All data fetching in one component
  useEffect(() => {
    fetchUsers().then(setUsers);
    fetchProducts().then(setProducts);
    fetchOrders().then(setOrders);
    fetchAnalytics().then(setAnalytics);
  }, []);
  
  // All business logic mixed in
  const handleUserUpdate = async (user: User) => {
    const updated = await updateUser(user);
    setUsers(prev => prev.map(u => u.id === user.id ? updated : u));
    // Also update related orders
    const relatedOrders = orders.filter(o => o.userId === user.id);
    for (const order of relatedOrders) {
      await updateOrder({ ...order, userName: user.name });
    }
    // Update analytics
    setAnalytics(prev => ({
      ...prev,
      userActivity: [...prev.userActivity, {
        type: 'update',
        userId: user.id,
        timestamp: new Date()
      }]
    }));
  };
  
  return (
    <div>
      {/* Massive JSX with everything */}
      <UserList users={users} onUpdate={handleUserUpdate} />
      <ProductList products={products} />
      <OrderList orders={orders} />
      <AnalyticsDashboard data={analytics} />
    </div>
  );
};

// ✅ Good: Separated concerns
const Dashboard: React.FC = () => {
  return (
    <div>
      <UserManagement />
      <ProductManagement />
      <OrderManagement />
      <AnalyticsSection />
    </div>
  );
};
```

### Prop Drilling Anti-Pattern

```tsx
// ❌ Bad: Prop drilling
const App: React.FC = () => {
  const [theme, setTheme] = useState('light');
  const [user, setUser] = useState(null);
  
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Home theme={theme} user={user} />} />
        <Route 
          path="/profile" 
          element={
            <Profile theme={theme} user={user} setUser={setUser} />
          } 
        />
      </Routes>
    </Router>
  );
};

const Home: React.FC<{ theme: string; user: any }> = ({ theme, user }) => {
  return (
    <div>
      <Header theme={theme} user={user} />
      <Content theme={theme} />
    </div>
  );
};

const Header: React.FC<{ theme: string; user: any }> = ({ theme, user }) => {
  return (
    <header>
      <Logo theme={theme} />
      <UserMenu theme={theme} user={user} />
    </header>
  );
};

// ✅ Good: Using Context
const App: React.FC = () => {
  return (
    <AppProvider>
      <Router>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/profile" element={<Profile />} />
        </Routes>
      </Router>
    </AppProvider>
  );
};

const Header: React.FC = () => {
  const { theme, user } = useApp();
  
  return (
    <header>
      <Logo />
      <UserMenu />
    </header>
  );
};
```

### Direct Mutation Anti-Pattern

```tsx
// ❌ Bad: Direct mutation
const TodoList: React.FC = () => {
  const [todos, setTodos] = useState<Todo[]>([
    { id: 1, text: 'Learn React', completed: false }
  ]);
  
  const toggleTodo = (id: number) => {
    const todo = todos.find(t => t.id === id);
    if (todo) {
      todo.completed = !todo.completed; // Direct mutation!
      setTodos(todos); // Won't trigger re-render
    }
  };
  
  return (
    <ul>
      {todos.map(todo => (
        <li 
          key={todo.id}
          onClick={() => toggleTodo(todo.id)}
          style={{ textDecoration: todo.completed ? 'line-through' : 'none' }}
        >
          {todo.text}
        </li>
      ))}
    </ul>
  );
};

// ✅ Good: Immutable updates
const TodoList: React.FC = () => {
  const [todos, setTodos] = useState<Todo[]>([
    { id: 1, text: 'Learn React', completed: false }
  ]);
  
  const toggleTodo = (id: number) => {
    setTodos(prevTodos =>
      prevTodos.map(todo =>
        todo.id === id
          ? { ...todo, completed: !todo.completed }
          : todo
      )
    );
  };
  
  return (
    <ul>
      {todos.map(todo => (
        <li 
          key={todo.id}
          onClick={() => toggleTodo(todo.id)}
          style={{ textDecoration: todo.completed ? 'line-through' : 'none' }}
        >
          {todo.text}
        </li>
      ))}
    </ul>
  );
};
```

---

## Pattern Selection Guide

### When to Use Each Pattern

```tsx
// 1. Factory Pattern
// Use when: Creating objects with complex initialization
// Example: Form field factory, chart factory

// 2. Observer Pattern
// Use when: Multiple components need to react to state changes
// Example: Real-time notifications, state synchronization

// 3. Strategy Pattern
// Use when: Multiple algorithms for the same task
// Example: Validation strategies, sorting strategies, payment methods

// 4. Command Pattern
// Use when: Need to queue, undo, or log operations
// Example: Form submissions, user actions, batch operations

// 5. State Pattern
// Use when: Object behavior changes based on internal state
// Example: Form states, wizard steps, component lifecycle

// 6. Decorator Pattern
// Use when: Adding features dynamically
// Example: Adding logging, authentication, caching

// 7. Composite Pattern
// Use when: Treating individual objects and compositions uniformly
// Example: UI component trees, nested menus

// 8. Facade Pattern
// Use when: Simplifying complex subsystems
// Example: API clients, analytics, storage

// 9. Adapter Pattern
// Use when: Integrating incompatible interfaces
// Example: Legacy API integration, third-party libraries

// 10. Provider Pattern
// Use when: Sharing global state
// Example: User session, theme, language
```

---

## Interview Questions

### Mid Level

**Q: When would you use the Observer pattern in React and how would you implement it?**

✅ **Strong Answer**:
"I use the Observer pattern when multiple components need to react to the same state changes:

**1. Use Cases:**

```tsx
// Real-time notifications
// Multiple components showing same data
// Cross-component communication
// Event-driven architecture
```

**2. Implementation:**

```tsx
// Event Emitter
class EventEmitter {
  private events = new Map<string, Function[]>();
  
  on(event: string, listener: Function) {
    if (!this.events.has(event)) {
      this.events.set(event, []);
    }
    this.events.get(event)!.push(listener);
  }
  
  emit(event: string, data: any) {
    this.events.get(event)?.forEach(listener => listener(data));
  }
}

// React Hook
export const useObserver = (emitter: EventEmitter, event: string) => {
  const [data, setData] = useState(null);
  
  useEffect(() => {
    const handler = setData;
    emitter.on(event, handler);
    return () => emitter.off(event, handler);
  }, [emitter, event]);
  
  return data;
};

// Usage
const eventBus = new EventEmitter();

const ComponentA = () => {
  const handleClick = () => {
    eventBus.emit('userAction', { type: 'click', timestamp: Date.now() });
  };
  
  return <button onClick={handleClick}>Click me</button>;
};

const ComponentB = () => {
  const action = useObserver(eventBus, 'userAction');
  
  return <div>Last action: {JSON.stringify(action)}</div>;
};
```

**3. Benefits:**
- Loose coupling between components
- Real-time updates
- Scalable to many listeners
- Type-safe with TypeScript

**4. Alternative:**
For simple cases, I might use Context API, but Observer pattern is better for:
- Complex event handling
- Multiple event types
- Performance-critical scenarios"

---

### Senior Level

**Q: Design a plugin architecture for a React application that allows dynamic loading of features at runtime. Include type safety, error boundaries, and lazy loading.**

✅ **Strong Answer**:
"I'll design a comprehensive plugin architecture:

**1. Plugin Interface:**

```typescript
// Plugin Contract
interface Plugin {
  name: string;
  version: string;
  dependencies?: string[];
  
  // Lifecycle
  initialize(context: PluginContext): Promise<void>;
  destroy(): Promise<void>;
  
  // Feature registration
  getRoutes(): RouteConfig[];
  getComponents(): ComponentConfig[];
  getHooks(): HookConfig[];
}

interface PluginContext {
  registerRoute(path: string, component: React.ComponentType): void;
  registerComponent(name: string, component: React.ComponentType): void;
  registerHook(name: string, handler: HookHandler): void;
  getAPI(): PluginAPI;
  getEventBus(): EventBus;
}

// Type-safe plugin loader
class PluginLoader {
  private plugins = new Map<string, Plugin>();
  private loadedModules = new Map<string, any>();
  
  async loadPlugin(config: PluginConfig): Promise<Plugin> {
    try {
      // 1. Validate dependencies
      await this.validateDependencies(config);
      
      // 2. Load module dynamically
      const module = await this.loadModule(config.url);
      
      // 3. Create plugin instance
      const PluginClass = module.default || module[config.export];
      const plugin = new PluginClass(config.options);
      
      // 4. Validate plugin interface
      this.validatePlugin(plugin);
      
      // 5. Initialize plugin
      await plugin.initialize(this.createContext());
      
      this.plugins.set(config.name, plugin);
      return plugin;
    } catch (error) {
      this.handlePluginError(config, error);
      throw error;
    }
  }
  
  private async loadModule(url: string): Promise<any> {
    if (this.loadedModules.has(url)) {
      return this.loadedModules.get(url);
    }
    
    // Dynamic import with error handling
    try {
      const module = await import(/* webpackIgnore: true */ url);
      this.loadedModules.set(url, module);
      return module;
    } catch (error) {
      throw new PluginLoadError(`Failed to load module from ${url}`, error);
    }
  }
  
  private validatePlugin(plugin: any): asserts plugin is Plugin {
    const required = ['name', 'version', 'initialize', 'destroy'];
    for (const prop of required) {
      if (!(prop in plugin)) {
        throw new PluginValidationError(`Missing required property: ${prop}`);
      }
    }
  }
}
```

**2. Plugin Runtime:**

```tsx
// Plugin Provider
const PluginContext = createContext<PluginRuntime | null>(null);

export const PluginProvider: React.FC<{ children: React.ReactNode }> = ({
  children
}) => {
  const [plugins, setPlugins] = useState<Map<string, Plugin>>(new Map());
  const [routes, setRoutes] = useState<RouteConfig[]>([]);
  const [components, setComponents] = useState<Map<string, React.ComponentType>>(new Map());
  const [loading, setLoading] = useState<Set<string>>(new Set());
  const [errors, setErrors] = useState<Map<string, Error>>(new Map());
  
  const loader = useMemo(() => new PluginLoader(), []);
  
  const loadPlugin = useCallback(async (config: PluginConfig) => {
    setLoading(prev => new Set(prev).add(config.name));
    setErrors(prev => {
      const next = new Map(prev);
      next.delete(config.name);
      return next;
    });
    
    try {
      const plugin = await loader.loadPlugin(config);
      
      // Register plugin features
      const newRoutes = plugin.getRoutes();
      const newComponents = new Map(
        plugin.getComponents().map(c => [c.name, c.component])
      );
      
      setPlugins(prev => new Map(prev).set(config.name, plugin));
      setRoutes(prev => [...prev, ...newRoutes]);
      setComponents(prev => new Map([...prev, ...newComponents]));
      
      // Emit plugin loaded event
      eventBus.emit('plugin:loaded', { name: config.name, plugin });
    } catch (error) {
      setErrors(prev => new Map(prev).set(config.name, error as Error));
      eventBus.emit('plugin:error', { name: config.name, error });
    } finally {
      setLoading(prev => {
        const next = new Set(prev);
        next.delete(config.name);
        return next;
      });
    }
  }, [loader]);
  
  const unloadPlugin = useCallback(async (name: string) => {
    const plugin = plugins.get(name);
    if (!plugin) return;
    
    try {
      await plugin.destroy();
      
      // Remove plugin features
      setPlugins(prev => {
        const next = new Map(prev);
        next.delete(name);
        return next;
      });
      
      setRoutes(prev => prev.filter(r => !r.pluginName || r.pluginName !== name));
      
      eventBus.emit('plugin:unloaded', { name });
    } catch (error) {
      setErrors(prev => new Map(prev).set(name, error as Error));
    }
  }, [plugins]);
  
  const runtime: PluginRuntime = {
    plugins,
    routes,
    components,
    loading,
    errors,
    loadPlugin,
    unloadPlugin
  };
  
  return (
    <PluginContext.Provider value={runtime}>
      {children}
    </PluginContext.Provider>
  );
};
```

**3. Dynamic Route Rendering:**

```tsx
// Dynamic Router
export const DynamicRouter: React.FC = () => {
  const runtime = useContext(PluginContext);
  if (!runtime) throw new Error('DynamicRouter must be used within PluginProvider');
  
  const { routes } = runtime;
  
  // Convert route configs to React Router routes
  const renderRoutes = useCallback(() => {
    return routes.map(route => {
      const Component = React.lazy(() => 
        Promise.resolve({ default: route.component })
      );
      
      return (
        <Route
          key={route.path}
          path={route.path}
          element={
            <PluginBoundary pluginName={route.pluginName}>
              <React.Suspense fallback={<RouteLoader />}>
                <Component />
              </React.Suspense>
            </PluginBoundary>
          }
        >
          {route.children?.map(child => renderRoute(child))}
        </Route>
      );
    });
  }, [routes]);
  
  return (
    <Router>
      <Routes>
        {renderRoutes()}
        <Route path="*" element={<NotFound />} />
      </Routes>
    </Router>
  );
};
```

**4. Plugin Error Boundary:**

```tsx
// Plugin-specific error boundary
interface PluginBoundaryProps {
  pluginName?: string;
  children: React.ReactNode;
  fallback?: React.ComponentType<{ error: Error; pluginName?: string }>;
}

export class PluginBoundary extends React.Component<
  PluginBoundaryProps,
  { hasError: boolean; error: Error | null }
> {
  constructor(props: PluginBoundaryProps) {
    super(props);
    this.state = { hasError: false, error: null };
  }
  
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }
  
  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    // Log plugin error
    console.error(`Plugin error in ${this.props.pluginName}:`, error, errorInfo);
    
    // Send to monitoring
    errorReporting.captureException(error, {
      tags: { plugin: this.props.pluginName },
      extra: errorInfo
    });
    
    // Emit error event
    eventBus.emit('plugin:component-error', {
      pluginName: this.props.pluginName,
      error,
      errorInfo
    });
  }
  
  render() {
    if (this.state.hasError) {
      const Fallback = this.props.fallback || DefaultPluginFallback;
      return <Fallback error={this.state.error!} pluginName={this.props.pluginName} />;
    }
    
    return this.props.children;
  }
}

const DefaultPluginFallback: React.FC<{ error: Error; pluginName?: string }> = ({
  error,
  pluginName
}) => (
  <div className="plugin-error">
    <h3>Plugin Error{pluginName && ` in ${pluginName}`}</h3>
    <p>{error.message}</p>
    <button onClick={() => window.location.reload()}>
      Reload Page
    </button>
  </div>
);
```

**5. Plugin Example:**

```typescript
// Example Analytics Plugin
export default class AnalyticsPlugin implements Plugin {
  name = 'analytics';
  version = '1.0.0';
  
  async initialize(context: PluginContext): Promise<void> {
    // Initialize analytics
    const api = context.getAPI();
    const eventBus = context.getEventBus();
    
    // Register hooks
    context.registerHook('pageView', this.trackPageView);
    context.registerHook('userAction', this.trackUserAction);
    
    // Register components
    context.registerComponent('AnalyticsDashboard', AnalyticsDashboard);
    context.registerComponent('AnalyticsChart', AnalyticsChart);
  }
  
  async destroy(): Promise<void> {
    // Cleanup
  }
  
  getRoutes(): RouteConfig[] {
    return [
      {
        path: '/analytics',
        component: AnalyticsPage,
        pluginName: this.name
      },
      {
        path: '/analytics/reports',
        component: ReportsPage,
        pluginName: this.name
      }
    ];
  }
  
  getComponents(): ComponentConfig[] {
    return [
      { name: 'AnalyticsDashboard', component: AnalyticsDashboard },
      { name: 'AnalyticsChart', component: AnalyticsChart }
    ];
  }
  
  getHooks(): HookConfig[] {
    return [
      { name: 'pageView', handler: this.trackPageView },
      { name: 'userAction', handler: this.trackUserAction }
    ];
  }
  
  private trackPageView = (path: string): void => {
    // Track page view
  };
  
  private trackUserAction = (action: string, data: any): void => {
    // Track user action
  };
}
```

**6. Usage:**

```tsx
// App.tsx
const App: React.FC = () => {
  const { loadPlugin } = usePluginRuntime();
  
  useEffect(() => {
    // Load plugins dynamically
    const plugins = [
      {
        name: 'analytics',
        url: '/plugins/analytics.js',
        version: '1.0.0'
      },
      {
        name: 'chat',
        url: '/plugins/chat.js',
        version: '2.1.0',
        dependencies: ['analytics']
      }
    ];
    
    plugins.forEach(loadPlugin);
  }, [loadPlugin]);
  
  return (
    <PluginProvider>
      <Header />
      <DynamicRouter />
      <Footer />
    </PluginProvider>
  );
};
```

**Key Features:**
- **Dynamic Loading**: Plugins loaded at runtime
- **Type Safety**: TypeScript contracts and validation
- **Error Isolation**: Each plugin in its own error boundary
- **Lazy Loading**: Components loaded on demand
- **Dependency Management**: Plugin dependencies resolved
- **Event System**: Inter-plugin communication
- **Hot Reloading**: Plugins can be loaded/unloaded

This architecture enables a truly extensible application where features can be added without redeploying the main application."

---

## Summary

✅ **Creational Patterns** - Factory, Builder, Singleton, Prototype  
✅ **Structural Patterns** - Adapter, Decorator, Facade, Composite  
✅ **Behavioral Patterns** - Observer, Strategy, Command, State  
✅ **React-Specific Patterns** - Container/Presentational, Render Props, HOC, Compound Components  
✅ **Architectural Patterns** - Provider, Plugin, CQRS  
✅ **Anti-Patterns** - God component, prop drilling, direct mutation  
✅ **Pattern Selection** - When to use each pattern  

---

## Next Chapter

Continue to [Chapter 48: TypeScript with React](../11-architecture/48-typescript-react.md)

---

**Chapter 47 Complete** ✅  
You now understand design patterns in React at a production engineer level.
