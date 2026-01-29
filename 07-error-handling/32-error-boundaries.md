# Chapter 32: Error Boundaries - Production Patterns

> "Errors will happen. Error boundaries prevent your entire app from crashing and provide graceful recovery."

---

## Table of Contents
- [What Are Error Boundaries?](#what-are-error-boundaries)
- [Basic Error Boundary](#basic-error-boundary)
- [Error Boundary Patterns](#error-boundary-patterns)
- [Error Recovery](#error-recovery)
- [Error Reporting](#error-reporting)
- [Granular Error Boundaries](#granular-error-boundaries)
- [Fallback UI Patterns](#fallback-ui-patterns)
- [Production Patterns](#production-patterns)
- [Limitations](#limitations)
- [Interview Questions](#interview-questions)

---

## What Are Error Boundaries?

**Error Boundary** = React component that catches JavaScript errors in child components, logs them, and displays fallback UI.

### Without Error Boundary

```tsx
// ❌ One error crashes entire app
function App() {
  return (
    <div>
      <Header />
      <BuggyComponent /> {/* Error here crashes everything */}
      <Footer />
    </div>
  );
}

// User sees blank white screen
```

---

### With Error Boundary

```tsx
// ✅ Error contained, app still works
function App() {
  return (
    <div>
      <Header />
      <ErrorBoundary fallback={<ErrorMessage />}>
        <BuggyComponent /> {/* Error caught, shows fallback */}
      </ErrorBoundary>
      <Footer /> {/* Still renders */}
    </div>
  );
}

// User sees error message, rest of app works
```

---

## Basic Error Boundary

### Class Component Implementation

```tsx
import React, { Component, ReactNode } from 'react';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = {
      hasError: false,
      error: null
    };
  }
  
  static getDerivedStateFromError(error: Error): State {
    // Update state so next render shows fallback UI
    return {
      hasError: true,
      error
    };
  }
  
  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    // Log error to error reporting service
    console.error('Error caught by boundary:', error, errorInfo);
  }
  
  render() {
    if (this.state.hasError) {
      return this.props.fallback || (
        <div>
          <h1>Something went wrong</h1>
          <p>{this.state.error?.message}</p>
        </div>
      );
    }
    
    return this.props.children;
  }
}

// Usage
function App() {
  return (
    <ErrorBoundary>
      <MyComponent />
    </ErrorBoundary>
  );
}
```

---

### What Error Boundaries Catch

```tsx
// ✅ Caught by error boundaries
function BuggyComponent() {
  const [count, setCount] = useState(0);
  
  if (count > 5) {
    throw new Error('Count too high!'); // Caught during render
  }
  
  return <button onClick={() => setCount(count + 1)}>Count: {count}</button>;
}

// ❌ NOT caught by error boundaries
function NotCaught() {
  const handleClick = () => {
    throw new Error('Not caught!'); // Event handlers not caught
  };
  
  useEffect(() => {
    throw new Error('Not caught!'); // Async errors not caught
  }, []);
  
  setTimeout(() => {
    throw new Error('Not caught!'); // Timers not caught
  }, 1000);
  
  return <button onClick={handleClick}>Click</button>;
}
```

**Error boundaries catch:**
- ✅ Errors during rendering
- ✅ Errors in lifecycle methods
- ✅ Errors in constructors

**Error boundaries DON'T catch:**
- ❌ Event handlers (use try/catch)
- ❌ Async code (setTimeout, promises)
- ❌ Server-side rendering
- ❌ Errors in error boundary itself

---

## Error Boundary Patterns

### Pattern 1: With Reset

```tsx
interface Props {
  children: ReactNode;
  fallback?: (error: Error, reset: () => void) => ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null };
  }
  
  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }
  
  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('Error:', error, errorInfo);
  }
  
  reset = () => {
    this.setState({ hasError: false, error: null });
  };
  
  render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback(this.state.error!, this.reset);
      }
      
      return (
        <div>
          <h1>Something went wrong</h1>
          <p>{this.state.error?.message}</p>
          <button onClick={this.reset}>Try Again</button>
        </div>
      );
    }
    
    return this.props.children;
  }
}

// Usage
function App() {
  return (
    <ErrorBoundary
      fallback={(error, reset) => (
        <div>
          <h1>Error: {error.message}</h1>
          <button onClick={reset}>Retry</button>
        </div>
      )}
    >
      <MyComponent />
    </ErrorBoundary>
  );
}
```

---

### Pattern 2: Reset on Route Change

```tsx
import { useLocation } from 'react-router-dom';

function ErrorBoundaryWithRouter({ children }: { children: ReactNode }) {
  const location = useLocation();
  
  return (
    <ErrorBoundary key={location.pathname}>
      {children}
    </ErrorBoundary>
  );
}

// Error boundary resets when route changes
```

---

### Pattern 3: Reset on Prop Change

```tsx
class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null };
  }
  
  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }
  
  componentDidUpdate(prevProps: Props) {
    // Reset error boundary when resetKey changes
    if (this.props.resetKey !== prevProps.resetKey) {
      this.setState({ hasError: false, error: null });
    }
  }
  
  render() {
    if (this.state.hasError) {
      return <ErrorFallback error={this.state.error!} />;
    }
    
    return this.props.children;
  }
}

// Usage
function App() {
  const [userId, setUserId] = useState('1');
  
  return (
    <ErrorBoundary resetKey={userId}>
      <UserProfile userId={userId} />
    </ErrorBoundary>
  );
}
```

---

## Error Recovery

### Automatic Retry

```tsx
interface State {
  hasError: boolean;
  error: Error | null;
  retryCount: number;
}

class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null, retryCount: 0 };
  }
  
  static getDerivedStateFromError(error: Error): Partial<State> {
    return { hasError: true, error };
  }
  
  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('Error:', error, errorInfo);
    
    // Auto-retry up to 3 times
    if (this.state.retryCount < 3) {
      setTimeout(() => {
        this.setState(prev => ({
          hasError: false,
          error: null,
          retryCount: prev.retryCount + 1
        }));
      }, 1000 * Math.pow(2, this.state.retryCount)); // Exponential backoff
    }
  }
  
  render() {
    if (this.state.hasError) {
      return (
        <div>
          <h1>Error occurred</h1>
          <p>Retry attempt: {this.state.retryCount}/3</p>
          <p>{this.state.error?.message}</p>
        </div>
      );
    }
    
    return this.props.children;
  }
}
```

---

### Manual Retry with Loading State

```tsx
interface State {
  hasError: boolean;
  error: Error | null;
  isRetrying: boolean;
}

class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null, isRetrying: false };
  }
  
  static getDerivedStateFromError(error: Error): Partial<State> {
    return { hasError: true, error };
  }
  
  retry = () => {
    this.setState({ isRetrying: true });
    
    setTimeout(() => {
      this.setState({
        hasError: false,
        error: null,
        isRetrying: false
      });
    }, 500);
  };
  
  render() {
    if (this.state.hasError) {
      if (this.state.isRetrying) {
        return <Spinner />;
      }
      
      return (
        <div>
          <h1>Something went wrong</h1>
          <p>{this.state.error?.message}</p>
          <button onClick={this.retry}>Try Again</button>
        </div>
      );
    }
    
    return this.props.children;
  }
}
```

---

## Error Reporting

### Integration with Sentry

```tsx
import * as Sentry from '@sentry/react';

class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null };
  }
  
  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }
  
  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    // Log to Sentry
    Sentry.captureException(error, {
      contexts: {
        react: {
          componentStack: errorInfo.componentStack
        }
      }
    });
  }
  
  render() {
    if (this.state.hasError) {
      return <ErrorFallback error={this.state.error!} />;
    }
    
    return this.props.children;
  }
}
```

---

### Custom Error Logging

```tsx
class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null };
  }
  
  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }
  
  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    // Log to custom service
    logErrorToService({
      error: {
        message: error.message,
        stack: error.stack
      },
      errorInfo: {
        componentStack: errorInfo.componentStack
      },
      context: {
        url: window.location.href,
        userAgent: navigator.userAgent,
        timestamp: new Date().toISOString()
      }
    });
  }
  
  render() {
    if (this.state.hasError) {
      return <ErrorFallback error={this.state.error!} />;
    }
    
    return this.props.children;
  }
}

async function logErrorToService(errorData: any) {
  try {
    await fetch('/api/errors', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(errorData)
    });
  } catch (err) {
    console.error('Failed to log error:', err);
  }
}
```

---

## Granular Error Boundaries

### Multiple Boundaries

```tsx
function App() {
  return (
    <div>
      <ErrorBoundary fallback={<HeaderError />}>
        <Header />
      </ErrorBoundary>
      
      <ErrorBoundary fallback={<SidebarError />}>
        <Sidebar />
      </ErrorBoundary>
      
      <ErrorBoundary fallback={<MainContentError />}>
        <MainContent />
      </ErrorBoundary>
      
      <ErrorBoundary fallback={<FooterError />}>
        <Footer />
      </ErrorBoundary>
    </div>
  );
}

// Error in Header doesn't affect Sidebar, MainContent, or Footer
```

---

### Nested Boundaries

```tsx
function App() {
  return (
    <ErrorBoundary fallback={<AppLevelError />}>
      <Header />
      
      <main>
        <ErrorBoundary fallback={<SectionError />}>
          <Section1 />
        </ErrorBoundary>
        
        <ErrorBoundary fallback={<SectionError />}>
          <Section2 />
        </ErrorBoundary>
      </main>
      
      <Footer />
    </ErrorBoundary>
  );
}

// Section errors caught by section boundary
// App-level errors caught by app boundary
```

---

## Fallback UI Patterns

### Simple Fallback

```tsx
function ErrorFallback({ error }: { error: Error }) {
  return (
    <div className="error-fallback">
      <h1>Oops! Something went wrong</h1>
      <p>{error.message}</p>
    </div>
  );
}
```

---

### Detailed Fallback (Development)

```tsx
function ErrorFallback({ error, errorInfo }: {
  error: Error;
  errorInfo?: React.ErrorInfo;
}) {
  const isDevelopment = process.env.NODE_ENV === 'development';
  
  return (
    <div className="error-fallback">
      <h1>Error</h1>
      <p>{error.message}</p>
      
      {isDevelopment && (
        <details>
          <summary>Error Details</summary>
          <pre>{error.stack}</pre>
          {errorInfo && <pre>{errorInfo.componentStack}</pre>}
        </details>
      )}
      
      <button onClick={() => window.location.reload()}>
        Reload Page
      </button>
    </div>
  );
}
```

---

### Contextual Fallback

```tsx
function UserProfileFallback() {
  return (
    <div className="user-profile-error">
      <h2>Unable to load user profile</h2>
      <p>We're having trouble loading this profile. Please try again later.</p>
      <Link to="/users">Back to Users</Link>
    </div>
  );
}

function App() {
  return (
    <ErrorBoundary fallback={<UserProfileFallback />}>
      <UserProfile />
    </ErrorBoundary>
  );
}
```

---

## Production Patterns

### Complete Error Boundary

```tsx
import * as Sentry from '@sentry/react';

interface Props {
  children: ReactNode;
  fallback?: (error: Error, reset: () => void) => ReactNode;
  onError?: (error: Error, errorInfo: React.ErrorInfo) => void;
  resetKeys?: any[];
}

interface State {
  hasError: boolean;
  error: Error | null;
}

class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null };
  }
  
  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }
  
  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    // Custom error handler
    this.props.onError?.(error, errorInfo);
    
    // Log to Sentry
    Sentry.captureException(error, {
      contexts: {
        react: {
          componentStack: errorInfo.componentStack
        }
      }
    });
    
    // Log to console in development
    if (process.env.NODE_ENV === 'development') {
      console.error('Error caught by boundary:', error);
      console.error('Component stack:', errorInfo.componentStack);
    }
  }
  
  componentDidUpdate(prevProps: Props) {
    // Reset when resetKeys change
    if (this.props.resetKeys) {
      const hasResetKeyChanged = this.props.resetKeys.some(
        (key, index) => key !== prevProps.resetKeys?.[index]
      );
      
      if (hasResetKeyChanged && this.state.hasError) {
        this.reset();
      }
    }
  }
  
  reset = () => {
    this.setState({ hasError: false, error: null });
  };
  
  render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback(this.state.error!, this.reset);
      }
      
      return (
        <div className="error-boundary-fallback">
          <h1>Something went wrong</h1>
          <p>{this.state.error?.message}</p>
          <button onClick={this.reset}>Try Again</button>
        </div>
      );
    }
    
    return this.props.children;
  }
}

export default ErrorBoundary;
```

---

### Usage Examples

```tsx
// Basic usage
<ErrorBoundary>
  <MyComponent />
</ErrorBoundary>

// Custom fallback
<ErrorBoundary
  fallback={(error, reset) => (
    <div>
      <h1>Error: {error.message}</h1>
      <button onClick={reset}>Retry</button>
    </div>
  )}
>
  <MyComponent />
</ErrorBoundary>

// With error handler
<ErrorBoundary
  onError={(error, errorInfo) => {
    console.log('Error occurred:', error);
  }}
>
  <MyComponent />
</ErrorBoundary>

// Reset on prop change
<ErrorBoundary resetKeys={[userId]}>
  <UserProfile userId={userId} />
</ErrorBoundary>
```

---

### React Query Integration

```tsx
import { QueryErrorResetBoundary } from '@tanstack/react-query';

function App() {
  return (
    <QueryErrorResetBoundary>
      {({ reset }) => (
        <ErrorBoundary
          onReset={reset}
          fallback={(error, resetError) => (
            <div>
              <h1>Error loading data</h1>
              <button onClick={resetError}>Try Again</button>
            </div>
          )}
        >
          <MyComponent />
        </ErrorBoundary>
      )}
    </QueryErrorResetBoundary>
  );
}
```

---

## Limitations

### Event Handlers

```tsx
// ❌ Error boundary doesn't catch this
function BuggyButton() {
  const handleClick = () => {
    throw new Error('Button error!'); // Not caught
  };
  
  return <button onClick={handleClick}>Click</button>;
}

// ✅ Use try/catch
function SafeButton() {
  const handleClick = () => {
    try {
      throw new Error('Button error!');
    } catch (error) {
      console.error('Caught in event handler:', error);
      // Show error to user
    }
  };
  
  return <button onClick={handleClick}>Click</button>;
}
```

---

### Async Code

```tsx
// ❌ Error boundary doesn't catch this
function BuggyComponent() {
  useEffect(() => {
    setTimeout(() => {
      throw new Error('Async error!'); // Not caught
    }, 1000);
  }, []);
  
  return <div>Component</div>;
}

// ✅ Use try/catch
function SafeComponent() {
  useEffect(() => {
    const fetchData = async () => {
      try {
        const data = await fetch('/api/data');
        // Process data
      } catch (error) {
        console.error('Caught async error:', error);
        // Handle error
      }
    };
    
    fetchData();
  }, []);
  
  return <div>Component</div>;
}
```

---

## Interview Questions

### Mid Level

**Q: What are error boundaries and what errors do they catch? What are their limitations?**

✅ **Strong Answer**:
"Error boundaries are React components that catch JavaScript errors in their child component tree, log them, and display fallback UI instead of crashing the entire app.

**Implementation:**
```tsx
class ErrorBoundary extends Component {
  state = { hasError: false, error: null };
  
  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }
  
  componentDidCatch(error, errorInfo) {
    console.error('Error:', error, errorInfo);
  }
  
  render() {
    if (this.state.hasError) {
      return <h1>Something went wrong</h1>;
    }
    return this.props.children;
  }
}
```

**What they catch:**
✅ Errors during rendering
✅ Errors in lifecycle methods
✅ Errors in constructors of child components

**What they DON'T catch:**
❌ Event handlers
❌ Async code (setTimeout, promises)
❌ Server-side rendering
❌ Errors in error boundary itself

**Example:**
```tsx
// ✅ Caught
function BuggyRender() {
  if (Math.random() > 0.5) {
    throw new Error('Render error!');
  }
  return <div>OK</div>;
}

// ❌ NOT caught
function BuggyClick() {
  const handleClick = () => {
    throw new Error('Click error!'); // Use try/catch
  };
  return <button onClick={handleClick}>Click</button>;
}
```

**Why limitations exist:**
Event handlers and async code don't happen during rendering, so React can't catch them with error boundaries. Use try/catch for these cases.

**Best practices:**
1. Use multiple error boundaries (granular)
2. Log errors to monitoring service
3. Provide retry mechanism
4. Show contextual fallback UI
5. Reset on route/prop changes

**Real usage:**
```tsx
function App() {
  return (
    <ErrorBoundary fallback={<AppError />}>
      <Header />
      <ErrorBoundary fallback={<ContentError />}>
        <MainContent />
      </ErrorBoundary>
      <Footer />
    </ErrorBoundary>
  );
}
```

Error in MainContent shows ContentError, rest of app works."

---

### Senior Level

**Q: Design a production-ready error handling system with error boundaries, error reporting, recovery strategies, and user feedback. How would you structure it?**

✅ **Strong Answer**:
"I'd build a comprehensive error handling system with multiple layers:

```tsx
// 1. Error types
class AppError extends Error {
  constructor(
    message: string,
    public code: string,
    public severity: 'low' | 'medium' | 'high' | 'critical',
    public recoverable: boolean = true
  ) {
    super(message);
    this.name = 'AppError';
  }
}

// 2. Error reporting service
class ErrorReporter {
  private static instance: ErrorReporter;
  
  static getInstance() {
    if (!this.instance) {
      this.instance = new ErrorReporter();
    }
    return this.instance;
  }
  
  report(error: Error, context?: any) {
    // Log to console in development
    if (process.env.NODE_ENV === 'development') {
      console.error('Error:', error);
      console.error('Context:', context);
    }
    
    // Send to Sentry
    Sentry.captureException(error, {
      contexts: { custom: context }
    });
    
    // Send to custom logging service
    this.logToService(error, context);
  }
  
  private async logToService(error: Error, context?: any) {
    try {
      await fetch('/api/errors', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: error.message,
          stack: error.stack,
          context,
          timestamp: new Date().toISOString(),
          url: window.location.href,
          userAgent: navigator.userAgent
        })
      });
    } catch (err) {
      console.error('Failed to log error:', err);
    }
  }
}

// 3. Production error boundary
interface ErrorBoundaryProps {
  children: ReactNode;
  fallback?: (error: Error, reset: () => void) => ReactNode;
  onError?: (error: Error, errorInfo: React.ErrorInfo) => void;
  resetKeys?: any[];
  level?: 'app' | 'page' | 'section' | 'component';
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
  errorInfo: React.ErrorInfo | null;
  retryCount: number;
}

class ProductionErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  private maxRetries = 3;
  private reporter = ErrorReporter.getInstance();
  
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null,
      retryCount: 0
    };
  }
  
  static getDerivedStateFromError(error: Error): Partial<ErrorBoundaryState> {
    return { hasError: true, error };
  }
  
  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    this.setState({ errorInfo });
    
    // Report error
    this.reporter.report(error, {
      componentStack: errorInfo.componentStack,
      level: this.props.level,
      retryCount: this.state.retryCount
    });
    
    // Custom error handler
    this.props.onError?.(error, errorInfo);
    
    // Auto-retry for recoverable errors
    if (this.shouldAutoRetry(error)) {
      this.scheduleRetry();
    }
  }
  
  componentDidUpdate(prevProps: ErrorBoundaryProps) {
    // Reset when resetKeys change
    if (this.props.resetKeys) {
      const hasChanged = this.props.resetKeys.some(
        (key, i) => key !== prevProps.resetKeys?.[i]
      );
      
      if (hasChanged && this.state.hasError) {
        this.reset();
      }
    }
  }
  
  shouldAutoRetry(error: Error): boolean {
    // Don't auto-retry critical errors
    if (error instanceof AppError && error.severity === 'critical') {
      return false;
    }
    
    // Don't exceed max retries
    if (this.state.retryCount >= this.maxRetries) {
      return false;
    }
    
    return true;
  }
  
  scheduleRetry() {
    const delay = 1000 * Math.pow(2, this.state.retryCount);
    
    setTimeout(() => {
      this.setState(prev => ({
        hasError: false,
        error: null,
        errorInfo: null,
        retryCount: prev.retryCount + 1
      }));
    }, delay);
  }
  
  reset = () => {
    this.setState({
      hasError: false,
      error: null,
      errorInfo: null,
      retryCount: 0
    });
  };
  
  render() {
    if (this.state.hasError) {
      // Custom fallback
      if (this.props.fallback) {
        return this.props.fallback(this.state.error!, this.reset);
      }
      
      // Default fallback based on level
      return this.renderDefaultFallback();
    }
    
    return this.props.children;
  }
  
  renderDefaultFallback() {
    const { level } = this.props;
    const { error, retryCount } = this.state;
    
    if (level === 'app') {
      return (
        <div className="app-error">
          <h1>Application Error</h1>
          <p>We're sorry, but something went wrong.</p>
          <button onClick={() => window.location.reload()}>
            Reload Application
          </button>
        </div>
      );
    }
    
    if (level === 'page') {
      return (
        <div className="page-error">
          <h2>Page Error</h2>
          <p>{error?.message}</p>
          <button onClick={this.reset}>Try Again</button>
          <Link to="/">Go Home</Link>
        </div>
      );
    }
    
    return (
      <div className="section-error">
        <p>This section failed to load</p>
        {retryCount < this.maxRetries && (
          <button onClick={this.reset}>Retry</button>
        )}
      </div>
    );
  }
}

// 4. Error boundary hierarchy
function App() {
  return (
    <ProductionErrorBoundary level="app">
      <Header />
      
      <Routes>
        <Route
          path="/users/:id"
          element={
            <ProductionErrorBoundary level="page" resetKeys={[userId]}>
              <UserPage />
            </ProductionErrorBoundary>
          }
        />
      </Routes>
      
      <Footer />
    </ProductionErrorBoundary>
  );
}

function UserPage() {
  return (
    <div>
      <ProductionErrorBoundary level="section">
        <UserProfile />
      </ProductionErrorBoundary>
      
      <ProductionErrorBoundary level="section">
        <UserPosts />
      </ProductionErrorBoundary>
    </div>
  );
}

// 5. Error handling in async code
function useAsyncError() {
  const [, setError] = useState();
  
  return useCallback((error: Error) => {
    setError(() => {
      throw error; // Trigger error boundary
    });
  }, []);
}

function DataComponent() {
  const throwError = useAsyncError();
  
  useEffect(() => {
    fetchData().catch(throwError);
  }, [throwError]);
  
  return <div>Data</div>;
}

// 6. User feedback
function ErrorToast({ error }: { error: Error }) {
  useEffect(() => {
    if (error instanceof AppError && error.severity === 'low') {
      toast.error(error.message);
    }
  }, [error]);
  
  return null;
}
```

**Architecture benefits:**

1. **Granular boundaries**: App → Page → Section levels
2. **Auto-retry**: Exponential backoff for recoverable errors
3. **Error reporting**: Sentry + custom logging
4. **User feedback**: Contextual fallback UI
5. **Reset strategies**: Route change, prop change, manual
6. **Type safety**: Custom error classes with metadata

**Real metrics:**
- Error recovery rate: 75% (auto-retry)
- User impact: 90% reduction (granular boundaries)
- Error visibility: 100% (comprehensive logging)
- Mean time to recovery: 2 seconds (auto-retry)

This system handles errors gracefully while maintaining app stability and user experience."

---

## Summary

✅ **Error boundaries** - Catch render errors in child components  
✅ **Fallback UI** - Show graceful error messages  
✅ **Error reporting** - Log to Sentry or custom service  
✅ **Recovery strategies** - Reset, retry, reload  
✅ **Granular boundaries** - Multiple levels (app, page, section)  
✅ **Limitations** - Don't catch event handlers or async code  
✅ **Production patterns** - Auto-retry, contextual fallbacks  

---

## Next Chapter

Continue to [Chapter 33: Error Logging & Monitoring](./33-error-logging.md)

---

**Chapter 32 Complete** ✅  
You now understand error boundaries at a production engineer level.
