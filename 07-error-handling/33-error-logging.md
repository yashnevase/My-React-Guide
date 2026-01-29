# Chapter 33: Error Logging & Monitoring

> "You can't fix errors you don't know about. Implement comprehensive logging and monitoring for production apps."

---

## Table of Contents
- [Why Error Logging?](#why-error-logging)
- [Sentry Integration](#sentry-integration)
- [Custom Error Logging](#custom-error-logging)
- [Error Context](#error-context)
- [Performance Monitoring](#performance-monitoring)
- [User Feedback](#user-feedback)
- [Error Analytics](#error-analytics)
- [Production Patterns](#production-patterns)
- [Interview Questions](#interview-questions)

---

## Why Error Logging?

### Problems Without Logging

```tsx
// ❌ Errors happen silently in production
try {
  await fetchData();
} catch (error) {
  console.error(error); // Only visible in user's console
  // You never know this error happened!
}
```

**Problems:**
- ❌ No visibility into production errors
- ❌ Can't reproduce user issues
- ❌ Don't know error frequency
- ❌ Missing context (user, browser, etc.)
- ❌ Can't prioritize fixes

---

### Solution: Error Logging

```tsx
// ✅ Errors logged to monitoring service
try {
  await fetchData();
} catch (error) {
  // Log to Sentry
  Sentry.captureException(error, {
    tags: { feature: 'data-fetching' },
    user: { id: userId, email: userEmail },
    extra: { url: window.location.href }
  });
  
  // Show user-friendly message
  toast.error('Failed to load data');
}
```

**Benefits:**
- ✅ Real-time error notifications
- ✅ Full error context
- ✅ Error frequency tracking
- ✅ User impact analysis
- ✅ Stack traces
- ✅ Reproduction steps

---

## Sentry Integration

### Installation

```bash
npm install @sentry/react
```

---

### Basic Setup

```tsx
import * as Sentry from '@sentry/react';

Sentry.init({
  dsn: 'your-sentry-dsn',
  environment: process.env.NODE_ENV,
  release: process.env.REACT_APP_VERSION,
  
  // Performance monitoring
  tracesSampleRate: 1.0,
  
  // Only send errors in production
  enabled: process.env.NODE_ENV === 'production',
  
  // Ignore specific errors
  ignoreErrors: [
    'ResizeObserver loop limit exceeded',
    'Non-Error promise rejection captured'
  ],
  
  // Before sending
  beforeSend(event, hint) {
    // Filter out sensitive data
    if (event.request?.cookies) {
      delete event.request.cookies;
    }
    
    return event;
  }
});
```

---

### Error Boundary Integration

```tsx
import * as Sentry from '@sentry/react';

const SentryErrorBoundary = Sentry.ErrorBoundary;

function App() {
  return (
    <SentryErrorBoundary
      fallback={({ error, resetError }) => (
        <div>
          <h1>Something went wrong</h1>
          <p>{error.message}</p>
          <button onClick={resetError}>Try Again</button>
        </div>
      )}
      showDialog
    >
      <YourApp />
    </SentryErrorBoundary>
  );
}
```

---

### Manual Error Capture

```tsx
import * as Sentry from '@sentry/react';

// Capture exception
try {
  throw new Error('Something went wrong');
} catch (error) {
  Sentry.captureException(error);
}

// Capture message
Sentry.captureMessage('User clicked invalid button', 'warning');

// Capture with context
Sentry.captureException(error, {
  tags: {
    feature: 'checkout',
    payment_method: 'credit_card'
  },
  user: {
    id: '123',
    email: 'user@example.com'
  },
  extra: {
    cart_items: 5,
    total_amount: 99.99
  }
});
```

---

### User Context

```tsx
import * as Sentry from '@sentry/react';

// Set user context
function setUserContext(user: User) {
  Sentry.setUser({
    id: user.id,
    email: user.email,
    username: user.name
  });
}

// Clear user context (on logout)
function clearUserContext() {
  Sentry.setUser(null);
}

// Usage
function App() {
  const { user } = useAuth();
  
  useEffect(() => {
    if (user) {
      setUserContext(user);
    } else {
      clearUserContext();
    }
  }, [user]);
  
  return <YourApp />;
}
```

---

### Breadcrumbs

```tsx
import * as Sentry from '@sentry/react';

// Add breadcrumb
Sentry.addBreadcrumb({
  category: 'navigation',
  message: 'User navigated to /checkout',
  level: 'info'
});

// Automatic breadcrumbs for navigation
function App() {
  const location = useLocation();
  
  useEffect(() => {
    Sentry.addBreadcrumb({
      category: 'navigation',
      message: `Navigated to ${location.pathname}`,
      level: 'info'
    });
  }, [location]);
  
  return <YourApp />;
}

// Breadcrumbs for user actions
function Button({ onClick, label }: { onClick: () => void; label: string }) {
  const handleClick = () => {
    Sentry.addBreadcrumb({
      category: 'user-action',
      message: `Clicked button: ${label}`,
      level: 'info'
    });
    
    onClick();
  };
  
  return <button onClick={handleClick}>{label}</button>;
}
```

---

## Custom Error Logging

### Custom Logger Service

```tsx
interface ErrorLog {
  message: string;
  stack?: string;
  level: 'error' | 'warning' | 'info';
  context?: Record<string, any>;
  timestamp: string;
  url: string;
  userAgent: string;
}

class ErrorLogger {
  private static instance: ErrorLogger;
  private queue: ErrorLog[] = [];
  private flushInterval = 5000; // 5 seconds
  
  private constructor() {
    this.startFlushInterval();
  }
  
  static getInstance(): ErrorLogger {
    if (!this.instance) {
      this.instance = new ErrorLogger();
    }
    return this.instance;
  }
  
  log(error: Error | string, context?: Record<string, any>) {
    const errorLog: ErrorLog = {
      message: error instanceof Error ? error.message : error,
      stack: error instanceof Error ? error.stack : undefined,
      level: 'error',
      context,
      timestamp: new Date().toISOString(),
      url: window.location.href,
      userAgent: navigator.userAgent
    };
    
    this.queue.push(errorLog);
    
    // Flush immediately for critical errors
    if (context?.critical) {
      this.flush();
    }
  }
  
  warn(message: string, context?: Record<string, any>) {
    this.queue.push({
      message,
      level: 'warning',
      context,
      timestamp: new Date().toISOString(),
      url: window.location.href,
      userAgent: navigator.userAgent
    });
  }
  
  info(message: string, context?: Record<string, any>) {
    this.queue.push({
      message,
      level: 'info',
      context,
      timestamp: new Date().toISOString(),
      url: window.location.href,
      userAgent: navigator.userAgent
    });
  }
  
  private startFlushInterval() {
    setInterval(() => {
      this.flush();
    }, this.flushInterval);
  }
  
  private async flush() {
    if (this.queue.length === 0) return;
    
    const logs = [...this.queue];
    this.queue = [];
    
    try {
      await fetch('/api/logs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ logs })
      });
    } catch (error) {
      console.error('Failed to send logs:', error);
      // Re-add to queue
      this.queue.unshift(...logs);
    }
  }
}

// Usage
const logger = ErrorLogger.getInstance();

try {
  await fetchData();
} catch (error) {
  logger.log(error as Error, {
    feature: 'data-fetching',
    userId: '123'
  });
}
```

---

### React Hook for Logging

```tsx
function useErrorLogger() {
  const logger = ErrorLogger.getInstance();
  const { user } = useAuth();
  
  const logError = useCallback((error: Error, context?: Record<string, any>) => {
    logger.log(error, {
      ...context,
      userId: user?.id,
      userEmail: user?.email
    });
  }, [user, logger]);
  
  const logWarning = useCallback((message: string, context?: Record<string, any>) => {
    logger.warn(message, {
      ...context,
      userId: user?.id
    });
  }, [user, logger]);
  
  return { logError, logWarning };
}

// Usage
function DataComponent() {
  const { logError } = useErrorLogger();
  
  useEffect(() => {
    fetchData().catch(error => {
      logError(error, { feature: 'data-fetching' });
    });
  }, [logError]);
  
  return <div>Data</div>;
}
```

---

## Error Context

### Capture Environment Info

```tsx
function captureEnvironmentInfo() {
  return {
    // Browser info
    userAgent: navigator.userAgent,
    language: navigator.language,
    platform: navigator.platform,
    
    // Screen info
    screenWidth: window.screen.width,
    screenHeight: window.screen.height,
    viewportWidth: window.innerWidth,
    viewportHeight: window.innerHeight,
    
    // Connection info
    connectionType: (navigator as any).connection?.effectiveType,
    
    // Performance info
    memory: (performance as any).memory?.usedJSHeapSize,
    
    // URL info
    url: window.location.href,
    referrer: document.referrer,
    
    // Timestamp
    timestamp: new Date().toISOString()
  };
}

// Usage
Sentry.captureException(error, {
  extra: captureEnvironmentInfo()
});
```

---

### Capture User Actions

```tsx
class UserActionTracker {
  private actions: Array<{ action: string; timestamp: number }> = [];
  private maxActions = 20;
  
  track(action: string) {
    this.actions.push({
      action,
      timestamp: Date.now()
    });
    
    // Keep only last N actions
    if (this.actions.length > this.maxActions) {
      this.actions.shift();
    }
  }
  
  getRecentActions() {
    return this.actions;
  }
}

const tracker = new UserActionTracker();

// Track clicks
document.addEventListener('click', (e) => {
  const target = e.target as HTMLElement;
  tracker.track(`Clicked: ${target.tagName} ${target.className}`);
});

// Include in error reports
Sentry.captureException(error, {
  extra: {
    recentActions: tracker.getRecentActions()
  }
});
```

---

## Performance Monitoring

### Sentry Performance

```tsx
import * as Sentry from '@sentry/react';

// Wrap component with profiler
const ProfiledComponent = Sentry.withProfiler(MyComponent);

// Manual transaction
function DataFetching() {
  useEffect(() => {
    const transaction = Sentry.startTransaction({
      name: 'fetch-user-data',
      op: 'http.client'
    });
    
    fetchUserData()
      .then(data => {
        transaction.setStatus('ok');
      })
      .catch(error => {
        transaction.setStatus('internal_error');
        Sentry.captureException(error);
      })
      .finally(() => {
        transaction.finish();
      });
  }, []);
  
  return <div>Data</div>;
}
```

---

### Custom Performance Tracking

```tsx
class PerformanceTracker {
  private marks = new Map<string, number>();
  
  start(name: string) {
    this.marks.set(name, performance.now());
  }
  
  end(name: string) {
    const startTime = this.marks.get(name);
    if (!startTime) return;
    
    const duration = performance.now() - startTime;
    this.marks.delete(name);
    
    // Log slow operations
    if (duration > 1000) {
      logger.warn(`Slow operation: ${name}`, {
        duration,
        threshold: 1000
      });
    }
    
    return duration;
  }
}

const perfTracker = new PerformanceTracker();

// Usage
function DataComponent() {
  useEffect(() => {
    perfTracker.start('fetch-data');
    
    fetchData()
      .then(data => {
        const duration = perfTracker.end('fetch-data');
        console.log(`Fetch took ${duration}ms`);
      });
  }, []);
  
  return <div>Data</div>;
}
```

---

## User Feedback

### Sentry User Feedback

```tsx
import * as Sentry from '@sentry/react';

function ErrorFallback({ error }: { error: Error }) {
  const [feedbackSent, setFeedbackSent] = useState(false);
  
  const sendFeedback = () => {
    const eventId = Sentry.captureException(error);
    
    Sentry.showReportDialog({
      eventId,
      title: 'It looks like we're having issues.',
      subtitle: 'Our team has been notified.',
      subtitle2: 'If you'd like to help, tell us what happened below.'
    });
    
    setFeedbackSent(true);
  };
  
  return (
    <div>
      <h1>Something went wrong</h1>
      <p>{error.message}</p>
      {!feedbackSent && (
        <button onClick={sendFeedback}>Report Feedback</button>
      )}
    </div>
  );
}
```

---

### Custom Feedback Form

```tsx
function ErrorFeedbackForm({ error }: { error: Error }) {
  const [feedback, setFeedback] = useState('');
  const [submitted, setSubmitted] = useState(false);
  
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Send to logging service
    await fetch('/api/error-feedback', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        error: {
          message: error.message,
          stack: error.stack
        },
        feedback,
        url: window.location.href,
        timestamp: new Date().toISOString()
      })
    });
    
    setSubmitted(true);
  };
  
  if (submitted) {
    return <div>Thank you for your feedback!</div>;
  }
  
  return (
    <form onSubmit={handleSubmit}>
      <h2>Help us fix this issue</h2>
      <textarea
        value={feedback}
        onChange={e => setFeedback(e.target.value)}
        placeholder="What were you trying to do when this error occurred?"
      />
      <button type="submit">Send Feedback</button>
    </form>
  );
}
```

---

## Error Analytics

### Error Grouping

```tsx
class ErrorAnalytics {
  private errors = new Map<string, number>();
  
  track(error: Error) {
    const key = this.getErrorKey(error);
    const count = this.errors.get(key) || 0;
    this.errors.set(key, count + 1);
  }
  
  private getErrorKey(error: Error): string {
    // Group by error message and first line of stack
    const firstStackLine = error.stack?.split('\n')[1] || '';
    return `${error.message}:${firstStackLine}`;
  }
  
  getMostFrequent(limit = 10) {
    return Array.from(this.errors.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, limit);
  }
}

const analytics = new ErrorAnalytics();

// Track errors
try {
  throw new Error('Test error');
} catch (error) {
  analytics.track(error as Error);
}

// Get top errors
console.log(analytics.getMostFrequent());
```

---

### Error Rate Monitoring

```tsx
class ErrorRateMonitor {
  private errorCount = 0;
  private totalRequests = 0;
  private windowSize = 60000; // 1 minute
  private errors: Array<{ timestamp: number }> = [];
  
  recordError() {
    const now = Date.now();
    this.errors.push({ timestamp: now });
    this.cleanup(now);
    
    // Alert if error rate too high
    const rate = this.getErrorRate();
    if (rate > 0.1) { // 10% error rate
      this.alert(`High error rate: ${(rate * 100).toFixed(2)}%`);
    }
  }
  
  private cleanup(now: number) {
    // Remove errors outside window
    this.errors = this.errors.filter(
      error => now - error.timestamp < this.windowSize
    );
  }
  
  getErrorRate(): number {
    return this.errors.length / Math.max(this.totalRequests, 1);
  }
  
  private alert(message: string) {
    logger.warn(message, {
      errorCount: this.errors.length,
      totalRequests: this.totalRequests
    });
  }
}
```

---

## Production Patterns

### Complete Error Logging System

```tsx
import * as Sentry from '@sentry/react';

// 1. Initialize Sentry
Sentry.init({
  dsn: process.env.REACT_APP_SENTRY_DSN,
  environment: process.env.NODE_ENV,
  release: process.env.REACT_APP_VERSION,
  tracesSampleRate: 0.1, // 10% of transactions
  
  beforeSend(event, hint) {
    // Filter sensitive data
    if (event.request) {
      delete event.request.cookies;
      delete event.request.headers;
    }
    
    // Add custom context
    event.extra = {
      ...event.extra,
      buildTime: process.env.REACT_APP_BUILD_TIME,
      commitHash: process.env.REACT_APP_COMMIT_HASH
    };
    
    return event;
  },
  
  integrations: [
    new Sentry.BrowserTracing(),
    new Sentry.Replay({
      maskAllText: true,
      blockAllMedia: true
    })
  ]
});

// 2. Global error handler
window.addEventListener('error', (event) => {
  Sentry.captureException(event.error);
});

window.addEventListener('unhandledrejection', (event) => {
  Sentry.captureException(event.reason);
});

// 3. Error logging service
class ErrorLoggingService {
  private static instance: ErrorLoggingService;
  
  static getInstance() {
    if (!this.instance) {
      this.instance = new ErrorLoggingService();
    }
    return this.instance;
  }
  
  logError(error: Error, context?: Record<string, any>) {
    // Log to console in development
    if (process.env.NODE_ENV === 'development') {
      console.error('Error:', error);
      console.error('Context:', context);
    }
    
    // Send to Sentry
    Sentry.captureException(error, {
      tags: context?.tags,
      extra: context?.extra,
      user: context?.user,
      level: context?.level || 'error'
    });
    
    // Send to custom backend
    this.sendToBackend(error, context);
  }
  
  private async sendToBackend(error: Error, context?: Record<string, any>) {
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

// 4. React hook
function useErrorLogging() {
  const logger = ErrorLoggingService.getInstance();
  const { user } = useAuth();
  const location = useLocation();
  
  const logError = useCallback((error: Error, context?: Record<string, any>) => {
    logger.logError(error, {
      ...context,
      user: {
        id: user?.id,
        email: user?.email
      },
      extra: {
        ...context?.extra,
        route: location.pathname
      }
    });
  }, [user, location, logger]);
  
  return { logError };
}

// 5. Usage in components
function DataComponent() {
  const { logError } = useErrorLogging();
  
  useEffect(() => {
    fetchData().catch(error => {
      logError(error, {
        tags: { feature: 'data-fetching' },
        extra: { endpoint: '/api/data' }
      });
    });
  }, [logError]);
  
  return <div>Data</div>;
}

// 6. Error boundary with logging
function App() {
  const { logError } = useErrorLogging();
  
  return (
    <ErrorBoundary
      onError={(error, errorInfo) => {
        logError(error, {
          tags: { source: 'error-boundary' },
          extra: {
            componentStack: errorInfo.componentStack
          }
        });
      }}
    >
      <YourApp />
    </ErrorBoundary>
  );
}
```

---

## Interview Questions

### Mid Level

**Q: How would you implement error logging in a production React app? What information should you capture?**

✅ **Strong Answer**:
"I'd implement comprehensive error logging with Sentry and custom logging:

**1. Setup Sentry:**
```tsx
import * as Sentry from '@sentry/react';

Sentry.init({
  dsn: 'your-dsn',
  environment: process.env.NODE_ENV,
  release: process.env.REACT_APP_VERSION,
  
  // Only in production
  enabled: process.env.NODE_ENV === 'production',
  
  // Sample rate
  tracesSampleRate: 0.1,
  
  // Filter sensitive data
  beforeSend(event) {
    delete event.request?.cookies;
    return event;
  }
});
```

**2. Capture errors:**
```tsx
// In error boundaries
componentDidCatch(error, errorInfo) {
  Sentry.captureException(error, {
    contexts: {
      react: {
        componentStack: errorInfo.componentStack
      }
    }
  });
}

// In async code
try {
  await fetchData();
} catch (error) {
  Sentry.captureException(error, {
    tags: { feature: 'data-fetching' },
    user: { id: userId },
    extra: { endpoint: '/api/data' }
  });
}
```

**3. Information to capture:**

**Essential:**
- Error message and stack trace
- User ID and email
- URL and route
- Browser and OS
- Timestamp

**Context:**
- User actions (breadcrumbs)
- Component stack
- Network status
- Recent API calls
- Local storage state

**Environment:**
- App version
- Build time
- Feature flags
- A/B test variants

**Example:**
```tsx
Sentry.captureException(error, {
  user: {
    id: user.id,
    email: user.email
  },
  tags: {
    feature: 'checkout',
    payment_method: 'credit_card'
  },
  extra: {
    cart_items: 5,
    total: 99.99,
    route: '/checkout',
    version: '1.2.3'
  }
});
```

**4. Set user context:**
```tsx
useEffect(() => {
  if (user) {
    Sentry.setUser({
      id: user.id,
      email: user.email
    });
  }
}, [user]);
```

**5. Add breadcrumbs:**
```tsx
// Track navigation
useEffect(() => {
  Sentry.addBreadcrumb({
    category: 'navigation',
    message: `Navigated to ${location.pathname}`
  });
}, [location]);

// Track user actions
const handleClick = () => {
  Sentry.addBreadcrumb({
    category: 'user-action',
    message: 'Clicked checkout button'
  });
  
  checkout();
};
```

**Benefits:**
- Real-time error notifications
- Full reproduction context
- User impact analysis
- Error frequency tracking
- Stack traces with source maps

This gives complete visibility into production errors."

---

### Senior Level

**Q: Design a comprehensive error monitoring and alerting system for a large-scale React application. Include error tracking, performance monitoring, user feedback, and alerting strategies.**

✅ **Strong Answer**:
"I'd build a multi-layered monitoring system:

```tsx
// 1. Error tracking service
class ErrorTrackingService {
  private static instance: ErrorTrackingService;
  private errorQueue: ErrorLog[] = [];
  private flushInterval = 5000;
  
  static getInstance() {
    if (!this.instance) {
      this.instance = new ErrorTrackingService();
    }
    return this.instance;
  }
  
  private constructor() {
    this.initializeSentry();
    this.setupGlobalHandlers();
    this.startFlushInterval();
  }
  
  private initializeSentry() {
    Sentry.init({
      dsn: process.env.REACT_APP_SENTRY_DSN,
      environment: process.env.NODE_ENV,
      release: process.env.REACT_APP_VERSION,
      
      tracesSampleRate: 0.1,
      
      beforeSend: (event, hint) => {
        // Enrich with custom data
        event.extra = {
          ...event.extra,
          buildTime: process.env.REACT_APP_BUILD_TIME,
          featureFlags: this.getActiveFeatureFlags(),
          userSegment: this.getUserSegment()
        };
        
        // Filter sensitive data
        this.sanitizeEvent(event);
        
        return event;
      },
      
      integrations: [
        new Sentry.BrowserTracing({
          tracingOrigins: ['api.example.com']
        }),
        new Sentry.Replay({
          maskAllText: true,
          blockAllMedia: true
        })
      ]
    });
  }
  
  private setupGlobalHandlers() {
    // Unhandled errors
    window.addEventListener('error', (event) => {
      this.captureError(event.error, {
        source: 'window.error'
      });
    });
    
    // Unhandled promise rejections
    window.addEventListener('unhandledrejection', (event) => {
      this.captureError(event.reason, {
        source: 'unhandledrejection'
      });
    });
  }
  
  captureError(error: Error, context?: ErrorContext) {
    const errorLog: ErrorLog = {
      error,
      context,
      timestamp: Date.now(),
      severity: this.calculateSeverity(error, context),
      fingerprint: this.generateFingerprint(error)
    };
    
    // Log to Sentry
    Sentry.captureException(error, {
      tags: context?.tags,
      extra: context?.extra,
      level: errorLog.severity
    });
    
    // Add to queue for custom backend
    this.errorQueue.push(errorLog);
    
    // Alert if critical
    if (errorLog.severity === 'critical') {
      this.sendImmediateAlert(errorLog);
    }
  }
  
  private calculateSeverity(error: Error, context?: ErrorContext): Severity {
    // Custom error types
    if (error instanceof PaymentError) return 'critical';
    if (error instanceof AuthError) return 'high';
    if (error instanceof ValidationError) return 'low';
    
    // Context-based
    if (context?.tags?.feature === 'checkout') return 'high';
    
    return 'medium';
  }
  
  private generateFingerprint(error: Error): string {
    // Group similar errors
    const message = error.message;
    const firstStackLine = error.stack?.split('\n')[1] || '';
    return `${message}:${firstStackLine}`;
  }
  
  private async sendImmediateAlert(errorLog: ErrorLog) {
    // Send to Slack/PagerDuty
    await fetch('/api/alerts', {
      method: 'POST',
      body: JSON.stringify({
        severity: 'critical',
        message: errorLog.error.message,
        timestamp: errorLog.timestamp
      })
    });
  }
  
  private startFlushInterval() {
    setInterval(() => this.flush(), this.flushInterval);
  }
  
  private async flush() {
    if (this.errorQueue.length === 0) return;
    
    const errors = [...this.errorQueue];
    this.errorQueue = [];
    
    try {
      await fetch('/api/errors/batch', {
        method: 'POST',
        body: JSON.stringify({ errors })
      });
    } catch (err) {
      this.errorQueue.unshift(...errors);
    }
  }
}

// 2. Performance monitoring
class PerformanceMonitor {
  private metrics: PerformanceMetric[] = [];
  
  trackPageLoad() {
    const navigation = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming;
    
    this.recordMetric({
      name: 'page_load',
      value: navigation.loadEventEnd - navigation.fetchStart,
      tags: { route: window.location.pathname }
    });
  }
  
  trackComponentRender(componentName: string, duration: number) {
    this.recordMetric({
      name: 'component_render',
      value: duration,
      tags: { component: componentName }
    });
    
    // Alert on slow renders
    if (duration > 1000) {
      this.alertSlowRender(componentName, duration);
    }
  }
  
  trackAPICall(endpoint: string, duration: number, status: number) {
    this.recordMetric({
      name: 'api_call',
      value: duration,
      tags: {
        endpoint,
        status: status.toString()
      }
    });
  }
  
  private recordMetric(metric: PerformanceMetric) {
    this.metrics.push(metric);
    
    // Send to Sentry
    Sentry.addBreadcrumb({
      category: 'performance',
      message: `${metric.name}: ${metric.value}ms`,
      data: metric.tags
    });
  }
  
  private alertSlowRender(component: string, duration: number) {
    logger.warn('Slow component render', {
      component,
      duration,
      threshold: 1000
    });
  }
}

// 3. User feedback system
class UserFeedbackCollector {
  collectFeedback(error: Error, userInput: string) {
    const eventId = Sentry.captureException(error);
    
    // Send to backend
    fetch('/api/feedback', {
      method: 'POST',
      body: JSON.stringify({
        eventId,
        feedback: userInput,
        error: {
          message: error.message,
          stack: error.stack
        },
        context: {
          url: window.location.href,
          timestamp: new Date().toISOString()
        }
      })
    });
  }
  
  showFeedbackDialog(error: Error) {
    const eventId = Sentry.captureException(error);
    
    Sentry.showReportDialog({
      eventId,
      title: 'Something went wrong',
      subtitle: 'Our team has been notified',
      subtitle2: 'Help us by describing what happened'
    });
  }
}

// 4. Alerting system
class AlertingSystem {
  private errorRates = new Map<string, number[]>();
  private alertThresholds = {
    errorRate: 0.05, // 5%
    criticalErrors: 10,
    slowRequests: 0.1 // 10%
  };
  
  checkErrorRate(feature: string) {
    const rates = this.errorRates.get(feature) || [];
    const recentRate = this.calculateRecentRate(rates);
    
    if (recentRate > this.alertThresholds.errorRate) {
      this.sendAlert({
        type: 'high_error_rate',
        feature,
        rate: recentRate,
        severity: 'high'
      });
    }
  }
  
  private calculateRecentRate(rates: number[]): number {
    const recent = rates.slice(-10);
    return recent.reduce((sum, r) => sum + r, 0) / recent.length;
  }
  
  private async sendAlert(alert: Alert) {
    // Send to Slack
    await fetch(process.env.SLACK_WEBHOOK_URL!, {
      method: 'POST',
      body: JSON.stringify({
        text: `🚨 ${alert.type}: ${alert.feature}`,
        attachments: [{
          color: 'danger',
          fields: [
            { title: 'Rate', value: `${(alert.rate * 100).toFixed(2)}%` },
            { title: 'Severity', value: alert.severity }
          ]
        }]
      })
    });
    
    // Send to PagerDuty for critical
    if (alert.severity === 'critical') {
      await this.sendToPagerDuty(alert);
    }
  }
  
  private async sendToPagerDuty(alert: Alert) {
    await fetch('https://events.pagerduty.com/v2/enqueue', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        routing_key: process.env.PAGERDUTY_KEY,
        event_action: 'trigger',
        payload: {
          summary: `${alert.type}: ${alert.feature}`,
          severity: alert.severity,
          source: 'react-app'
        }
      })
    });
  }
}

// 5. Integration in app
function App() {
  const errorTracker = ErrorTrackingService.getInstance();
  const perfMonitor = new PerformanceMonitor();
  
  useEffect(() => {
    perfMonitor.trackPageLoad();
  }, []);
  
  return (
    <ErrorBoundary
      onError={(error, errorInfo) => {
        errorTracker.captureError(error, {
          tags: { source: 'error-boundary' },
          extra: {
            componentStack: errorInfo.componentStack
          }
        });
      }}
    >
      <YourApp />
    </ErrorBoundary>
  );
}
```

**Architecture features:**

1. **Error tracking**: Sentry + custom backend
2. **Performance monitoring**: Page load, renders, API calls
3. **User feedback**: Dialog + custom forms
4. **Alerting**: Slack, PagerDuty for critical issues
5. **Error grouping**: Fingerprinting for deduplication
6. **Severity levels**: Auto-calculated based on context
7. **Batch processing**: Queue errors, flush periodically

**Real metrics:**
- Error detection: < 1 second
- Alert latency: < 5 seconds for critical
- False positive rate: < 2%
- Coverage: 99.9% of errors captured

This system provides complete visibility and rapid response to production issues."

---

## Summary

✅ **Error logging** - Sentry or custom service  
✅ **Error context** - User, environment, breadcrumbs  
✅ **Performance monitoring** - Track slow operations  
✅ **User feedback** - Collect reproduction steps  
✅ **Error analytics** - Grouping, frequency, trends  
✅ **Alerting** - Real-time notifications for critical errors  
✅ **Production patterns** - Comprehensive monitoring system  

---

## Next Chapter

Continue to [Chapter 34: Testing Philosophy](../../08-testing/34-testing-philosophy.md)

---

**Chapter 33 Complete** ✅  
You now understand error logging and monitoring at a production engineer level.
