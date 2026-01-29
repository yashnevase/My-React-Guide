# Chapter 46: Project Structure & Organization

> "Structure your React applications for maintainability and scalability. Learn proven patterns for organizing code at scale."

---

## Table of Contents
- [Folder Structure Patterns](#folder-structure-patterns)
- [Feature-Based Architecture](#feature-based-architecture)
- [Domain-Driven Design](#domain-driven-design)
- [Module Organization](#module-organization)
- [Naming Conventions](#naming-conventions)
- [Import Strategies](#import-strategies)
- [Code Co-location](#code-co-location)
- [Scaling Patterns](#scaling-patterns)
- [Interview Questions](#interview-questions)

---

## Folder Structure Patterns

### Traditional Structure

```
src/
├── components/          # Reusable UI components
│   ├── common/         # Generic components
│   │   ├── Button/
│   │   ├── Input/
│   │   └── Modal/
│   └── layout/         # Layout components
│       ├── Header/
│       ├── Sidebar/
│       └── Footer/
├── pages/              # Page components
│   ├── Home/
│   ├── About/
│   └── Dashboard/
├── hooks/              # Custom hooks
├── services/           # API services
├── utils/              # Utility functions
├── constants/          # Constants
├── types/              # TypeScript types
├── styles/             # Global styles
└── assets/             # Static assets
```

---

### Feature-Based Structure

```
src/
├── features/           # Feature modules
│   ├── auth/          # Authentication feature
│   │   ├── components/
│   │   │   ├── LoginForm/
│   │   │   ├── SignupForm/
│   │   │   └── ProtectedRoute/
│   │   ├── hooks/
│   │   │   ├── useAuth.ts
│   │   │   └── usePermissions.ts
│   │   ├── services/
│   │   │   └── authService.ts
│   │   ├── types/
│   │   │   └── auth.types.ts
│   │   ├── constants/
│   │   │   └── auth.constants.ts
│   │   └── index.ts   # Public exports
│   ├── dashboard/     # Dashboard feature
│   │   ├── components/
│   │   ├── hooks/
│   │   ├── services/
│   │   └── types/
│   └── products/      # Products feature
│       ├── components/
│       ├── hooks/
│       ├── services/
│       └── types/
├── shared/            # Shared code
│   ├── components/    # Common UI components
│   ├── hooks/         # Shared hooks
│   ├── utils/         # Utility functions
│   └── types/         # Shared types
└── app/               # App-level code
    ├── router/
    ├── providers/
    └── config/
```

---

### Hybrid Structure

```
src/
├── app/                    # App configuration
│   ├── App.tsx
│   ├── index.tsx
│   ├── router.tsx
│   └── providers.tsx
├── components/             # UI components
│   ├── ui/                # Basic components
│   │   ├── Button/
│   │   ├── Input/
│   │   └── Modal/
│   └── layout/            # Layout components
│       ├── Header/
│       └── Sidebar/
├── features/              # Feature modules
│   ├── user-management/
│   │   ├── components/
│   │   ├── hooks/
│   │   ├── services/
│   │   └── types/
│   └── reporting/
│       ├── components/
│       ├── hooks/
│       ├── services/
│       └── types/
├── lib/                   # External integrations
│   ├── api/
│   ├── auth/
│   └── storage/
├── shared/                # Shared utilities
│   ├── constants/
│   ├── utils/
│   └── types/
└── styles/               # Global styles
    ├── globals.css
    └── theme.ts
```

---

## Feature-Based Architecture

### Feature Module Structure

```tsx
// features/auth/index.ts
// Public API for auth feature

export { LoginForm } from './components/LoginForm';
export { SignupForm } from './components/SignupForm';
export { useAuth } from './hooks/useAuth';
export { authService } from './services/authService';
export type { User, AuthState } from './types/auth.types';
```

---

### Feature Components

```tsx
// features/auth/components/LoginForm/LoginForm.tsx
import { useState } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { User } from '../../types/auth.types';

interface LoginFormProps {
  onSuccess?: (user: User) => void;
}

export const LoginForm: React.FC<LoginFormProps> = ({ onSuccess }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const { login, isLoading, error } = useAuth();
  
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      const user = await login({ email, password });
      onSuccess?.(user);
    } catch (err) {
      // Error handled by hook
    }
  };
  
  return (
    <form onSubmit={handleSubmit}>
      <Input
        type="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="Email"
      />
      <Input
        type="password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        placeholder="Password"
      />
      <Button type="submit" disabled={isLoading}>
        {isLoading ? 'Logging in...' : 'Login'}
      </Button>
      {error && <ErrorMessage>{error}</ErrorMessage>}
    </form>
  );
};
```

---

### Feature Hooks

```tsx
// features/auth/hooks/useAuth.ts
import { useState, useEffect, useCallback } from 'react';
import { authService } from '../services/authService';
import { User, LoginCredentials, AuthState } from '../types/auth.types';

export const useAuth = () => {
  const [state, setState] = useState<AuthState>({
    user: null,
    isLoading: true,
    error: null
  });
  
  const login = useCallback(async (credentials: LoginCredentials) => {
    setState(prev => ({ ...prev, isLoading: true, error: null }));
    
    try {
      const user = await authService.login(credentials);
      setState({ user, isLoading: false, error: null });
      return user;
    } catch (error) {
      setState(prev => ({
        ...prev,
        isLoading: false,
        error: error.message
      }));
      throw error;
    }
  }, []);
  
  const logout = useCallback(async () => {
    await authService.logout();
    setState({ user: null, isLoading: false, error: null });
  }, []);
  
  useEffect(() => {
    const initAuth = async () => {
      try {
        const user = await authService.getCurrentUser();
        setState({ user, isLoading: false, error: null });
      } catch (error) {
        setState({ user: null, isLoading: false, error: null });
      }
    };
    
    initAuth();
  }, []);
  
  return {
    ...state,
    login,
    logout
  };
};
```

---

### Feature Services

```tsx
// features/auth/services/authService.ts
import { apiClient } from '../../../lib/api/client';
import { User, LoginCredentials, RegisterData } from '../types/auth.types';

class AuthService {
  private readonly endpoint = '/auth';
  
  async login(credentials: LoginCredentials): Promise<User> {
    const response = await apiClient.post(`${this.endpoint}/login`, credentials);
    return response.data;
  }
  
  async register(data: RegisterData): Promise<User> {
    const response = await apiClient.post(`${this.endpoint}/register`, data);
    return response.data;
  }
  
  async logout(): Promise<void> {
    await apiClient.post(`${this.endpoint}/logout`);
  }
  
  async getCurrentUser(): Promise<User> {
    const response = await apiClient.get(`${this.endpoint}/me`);
    return response.data;
  }
  
  async refreshToken(): Promise<string> {
    const response = await apiClient.post(`${this.endpoint}/refresh`);
    return response.data.token;
  }
}

export const authService = new AuthService();
```

---

## Domain-Driven Design

### Domain Entities

```tsx
// shared/domain/entities/User.ts
export class User {
  constructor(
    public readonly id: string,
    public readonly email: string,
    public readonly name: string,
    public readonly role: UserRole,
    public readonly createdAt: Date,
    public readonly updatedAt: Date
  ) {}
  
  canAccess(resource: string): boolean {
    return this.role.permissions.includes(resource);
  }
  
  isAdmin(): boolean {
    return this.role.name === 'admin';
  }
}

// shared/domain/entities/UserRole.ts
export class UserRole {
  constructor(
    public readonly id: string,
    public readonly name: string,
    public readonly permissions: string[]
  ) {}
}
```

---

### Domain Services

```tsx
// features/user-management/domain/UserDomainService.ts
import { User } from '../../../shared/domain/entities/User';
import { UserRepository } from '../repositories/UserRepository';

export class UserDomainService {
  constructor(private userRepository: UserRepository) {}
  
  async createUser(userData: CreateUserData): Promise<User> {
    // Domain logic
    if (await this.userRepository.emailExists(userData.email)) {
      throw new Error('Email already exists');
    }
    
    const user = new User(
      generateId(),
      userData.email,
      userData.name,
      userData.role,
      new Date(),
      new Date()
    );
    
    return this.userRepository.save(user);
  }
  
  async promoteToAdmin(userId: string): Promise<User> {
    const user = await this.userRepository.findById(userId);
    if (!user) {
      throw new Error('User not found');
    }
    
    if (user.isAdmin()) {
      throw new Error('User is already admin');
    }
    
    const adminRole = await this.userRepository.getRoleByName('admin');
    const updatedUser = user.withRole(adminRole);
    
    return this.userRepository.save(updatedUser);
  }
}
```

---

### Repository Pattern

```tsx
// features/user-management/repositories/UserRepository.ts
import { User } from '../../../shared/domain/entities/User';

export interface UserRepository {
  findById(id: string): Promise<User | null>;
  findByEmail(email: string): Promise<User | null>;
  emailExists(email: string): Promise<boolean>;
  save(user: User): Promise<User>;
  delete(id: string): Promise<void>;
  getRoleByName(name: string): Promise<UserRole>;
}

// features/user-management/repositories/ApiUserRepository.ts
import { apiClient } from '../../../lib/api/client';

export class ApiUserRepository implements UserRepository {
  async findById(id: string): Promise<User | null> {
    try {
      const response = await apiClient.get(`/users/${id}`);
      return User.fromDTO(response.data);
    } catch (error) {
      if (error.status === 404) return null;
      throw error;
    }
  }
  
  async findByEmail(email: string): Promise<User | null> {
    const response = await apiClient.get(`/users?email=${email}`);
    const users = response.data.map(User.fromDTO);
    return users[0] || null;
  }
  
  async emailExists(email: string): Promise<boolean> {
    const user = await this.findByEmail(email);
    return !!user;
  }
  
  async save(user: User): Promise<User> {
    const response = await apiClient.post('/users', user.toDTO());
    return User.fromDTO(response.data);
  }
  
  async delete(id: string): Promise<void> {
    await apiClient.delete(`/users/${id}`);
  }
  
  async getRoleByName(name: string): Promise<UserRole> {
    const response = await apiClient.get(`/roles/${name}`);
    return UserRole.fromDTO(response.data);
  }
}
```

---

## Module Organization

### Barrel Exports

```tsx
// components/ui/index.ts
export { Button } from './Button';
export { Input } from './Input';
export { Modal } from './Modal';
export { Select } from './Select';
export { Checkbox } from './Checkbox';

export type { ButtonProps } from './Button';
export type { InputProps } from './Input';
export type { ModalProps } from './Modal';

// Re-export styled components
export * from './styles';
```

---

### Lazy Loading Modules

```tsx
// app/lazy-features.ts
import { lazy } from 'react';

export const AdminDashboard = lazy(() => 
  import('../features/admin').then(module => ({
    default: module.AdminDashboard
  }))
);

export const UserManagement = lazy(() => 
  import('../features/user-management').then(module => ({
    default: module.UserManagement
  }))
);

export const Reports = lazy(() => 
  import('../features/reports').then(module => ({
    default: module.Reports
  }))
);
```

---

### Module Dependencies

```tsx
// shared/deps.ts
// Explicit dependency management

export const DEPENDENCIES = {
  // Core dependencies
  react: '18.2.0',
  'react-dom': '18.2.0',
  
  // Routing
  'react-router-dom': '6.8.0',
  
  // State management
  '@reduxjs/toolkit': '1.9.1',
  'react-redux': '8.0.5',
  
  // UI
  '@mui/material': '5.11.0',
  '@emotion/react': '11.10.5',
  '@emotion/styled': '11.10.5',
  
  // Utilities
  lodash: '4.17.21',
  'date-fns': '2.29.3',
  
  // Development
  typescript: '4.9.4',
  '@types/react': '18.0.26',
  '@types/react-dom': '18.0.10',
} as const;

export type Dependency = keyof typeof DEPENDENCIES;
```

---

## Naming Conventions

### File Naming

```tsx
// Components: PascalCase
Button.tsx
UserProfile.tsx
DataTable.tsx

// Hooks: camelCase with 'use' prefix
useAuth.ts
useLocalStorage.ts
useDebounce.ts

// Services: camelCase
authService.ts
apiClient.ts
storageService.ts

// Utilities: camelCase
formatDate.ts
validateEmail.ts
calculateTotal.ts

// Types: camelCase
user.types.ts
api.types.ts
common.types.ts

// Constants: UPPER_SNAKE_CASE
API_ENDPOINTS.ts
ERROR_MESSAGES.ts
VALIDATION_RULES.ts
```

---

### Component Naming

```tsx
// ✅ Good: Descriptive names
<UserProfileCard />
<DataTableWithPagination />
<SearchInputWithSuggestions />

// ❌ Bad: Generic names
<Card />
<Table />
<Input />

// ✅ Good: Feature-specific names
<LoginForm />
<RegistrationSteps />
<InvoicePreview />

// ❌ Bad: Non-descriptive names
<Form />
<Steps />
<Preview />
```

---

### Variable Naming

```tsx
// ✅ Good: Clear and descriptive
const isAuthenticated = useAuth();
const isLoadingUserData = useUserData();
const hasPermissionToEdit = usePermissions();

// ❌ Bad: Ambiguous names
const auth = useAuth();
const data = useUserData();
const canEdit = usePermissions();

// ✅ Good: Boolean prefixes
const isVisible = true;
const hasError = false;
const shouldShowModal = true;
const canSubmit = true;

// ✅ Good: Event handlers
const handleFormSubmit = (e: React.FormEvent) => {};
const handleInputChange = (value: string) => {};
const handleModalClose = () => {};
```

---

## Import Strategies

### Absolute Imports

```tsx
// tsconfig.json
{
  "compilerOptions": {
    "baseUrl": "src",
    "paths": {
      "@/*": ["*"],
      "@/components/*": ["components/*"],
      "@/features/*": ["features/*"],
      "@/shared/*": ["shared/*"],
      "@/hooks/*": ["hooks/*"],
      "@/utils/*": ["utils/*"]
    }
  }
}

// Usage
import { Button } from '@/components/ui';
import { useAuth } from '@/hooks';
import { User } from '@/shared/types';
import { LoginForm } from '@/features/auth';
```

---

### Import Organization

```tsx
// 1. React imports
import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';

// 2. Third-party libraries
import axios from 'axios';
import { debounce } from 'lodash';
import { format } from 'date-fns';

// 3. Internal imports (absolute)
import { Button, Input } from '@/components/ui';
import { useAuth } from '@/hooks';
import { User, AuthState } from '@/shared/types';

// 4. Feature-specific imports (relative)
import { LoginForm } from './components/LoginForm';
import { authStyles } from './styles';

// 5. Types (if separate)
import type { LoginProps } from './Login.types';
```

---

### Dynamic Imports

```tsx
// Code splitting with dynamic imports
const loadAdminFeatures = () => import('@/features/admin');
const loadReports = () => import('@/features/reports');

// Conditional loading
const AdminPanel = React.lazy(() => 
  import('@/features/admin').then(module => ({
    default: module.AdminPanel
  }))
);

// Usage with error boundary
const App = () => {
  const { isAdmin } = useAuth();
  
  return (
    <div>
      <Navigation />
      <Routes>
        <Route path="/" element={<Home />} />
        {isAdmin && (
          <Route 
            path="/admin/*" 
            element={
              <React.Suspense fallback={<Loading />}>
                <AdminPanel />
              </React.Suspense>
            } 
          />
        )}
      </Routes>
    </div>
  );
};
```

---

## Code Co-location

### Component Co-location

```
components/
└── DataTable/
    ├── index.ts              # Public export
    ├── DataTable.tsx         # Main component
    ├── DataTable.styles.ts   # Styles
    ├── DataTable.types.ts    # Types
    ├── DataTable.test.tsx    # Tests
    ├── hooks/
    │   └── useDataTable.ts   # Component-specific hook
    ├── components/
    │   ├── TableHeader/
    │   ├── TableRow/
    │   └── TableFooter/
    └── utils/
        └── sortData.ts       # Component-specific utility
```

---

### Co-located Example

```tsx
// components/DataTable/DataTable.tsx
import React, { useState, useMemo } from 'react';
import { useDataTable } from './hooks/useDataTable';
import { TableHeader } from './components/TableHeader';
import { TableRow } from './components/TableRow';
import { sortData } from './utils/sortData';
import { DataTableProps, SortConfig } from './DataTable.types';
import styles from './DataTable.styles';

export const DataTable: React.FC<DataTableProps> = ({
  data,
  columns,
  onRowClick,
  sortable = true
}) => {
  const [sortConfig, setSortConfig] = useState<SortConfig | null>(null);
  const { selectedRows, toggleRowSelection } = useDataTable();
  
  const sortedData = useMemo(() => {
    if (!sortConfig || !sortable) return data;
    return sortData(data, sortConfig);
  }, [data, sortConfig, sortable]);
  
  const handleSort = (key: string) => {
    setSortConfig(current => ({
      key,
      direction: current?.key === key && current?.direction === 'asc' 
        ? 'desc' 
        : 'asc'
    }));
  };
  
  return (
    <div className={styles.container}>
      <table className={styles.table}>
        <TableHeader
          columns={columns}
          sortConfig={sortConfig}
          onSort={sortable ? handleSort : undefined}
        />
        <tbody>
          {sortedData.map((row, index) => (
            <TableRow
              key={row.id}
              row={row}
              columns={columns}
              selected={selectedRows.has(row.id)}
              onClick={() => onRowClick?.(row)}
              onSelect={() => toggleRowSelection(row.id)}
            />
          ))}
        </tbody>
      </table>
    </div>
  );
};
```

---

### Feature Co-location

```
features/
└── user-management/
    ├── index.ts              # Feature exports
    ├── components/           # UI components
    │   ├── UserList/
    │   ├── UserForm/
    │   └── UserCard/
    ├── hooks/                # Feature hooks
    │   ├── useUsers.ts
    │   └── useUserPermissions.ts
    ├── services/             # API services
    │   └── userService.ts
    ├── types/                # TypeScript types
    │   └── user.types.ts
    ├── constants/            # Constants
    │   └── user.constants.ts
    ├── utils/                # Utilities
    │   └── userUtils.ts
    ├── stores/               # State stores
    │   └── userStore.ts
    └── __tests__/            # Tests
        ├── components/
        ├── hooks/
        └── services/
```

---

## Scaling Patterns

### Micro-Frontend Architecture

```tsx
// app/App.tsx
import React, { Suspense } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';

// Lazy loaded micro-frontends
const AuthApp = React.lazy(() => import('auth/App'));
const DashboardApp = React.lazy(() => import('dashboard/App'));
const AdminApp = React.lazy(() => import('admin/App'));

export const App: React.FC = () => {
  return (
    <BrowserRouter>
      <div className="app">
        <Suspense fallback={<div>Loading...</div>}>
          <Routes>
            <Route path="/auth/*" element={<AuthApp />} />
            <Route path="/dashboard/*" element={<DashboardApp />} />
            <Route path="/admin/*" element={<AdminApp />} />
          </Routes>
        </Suspense>
      </div>
    </BrowserRouter>
  );
};
```

---

### Plugin Architecture

```tsx
// shared/plugins/PluginManager.ts
interface Plugin {
  name: string;
  version: string;
  initialize(): void;
  destroy(): void;
}

interface PluginAPI {
  registerComponent(name: string, component: React.ComponentType): void;
  registerRoute(path: string, component: React.ComponentType): void;
  registerHook(name: string, hook: Function): void;
}

class PluginManager {
  private plugins = new Map<string, Plugin>();
  private components = new Map<string, React.ComponentType>();
  private routes = new Map<string, React.ComponentType>();
  private hooks = new Map<string, Function[]>();
  
  register(plugin: Plugin): void {
    if (this.plugins.has(plugin.name)) {
      throw new Error(`Plugin ${plugin.name} already registered`);
    }
    
    this.plugins.set(plugin.name, plugin);
    
    const api: PluginAPI = {
      registerComponent: (name, component) => {
        this.components.set(name, component);
      },
      registerRoute: (path, component) => {
        this.routes.set(path, component);
      },
      registerHook: (name, hook) => {
        if (!this.hooks.has(name)) {
          this.hooks.set(name, []);
        }
        this.hooks.get(name)!.push(hook);
      }
    };
    
    plugin.initialize();
  }
  
  getComponent(name: string): React.ComponentType | undefined {
    return this.components.get(name);
  }
  
  getRoutes(): Map<string, React.ComponentType> {
    return this.routes;
  }
  
  async executeHook(name: string, ...args: any[]): Promise<any[]> {
    const hooks = this.hooks.get(name) || [];
    return Promise.all(hooks.map(hook => hook(...args)));
  }
}

export const pluginManager = new PluginManager();
```

---

### Module Federation

```tsx
// webpack.config.js
const { ModuleFederationPlugin } = require('webpack').container;

module.exports = {
  plugins: [
    new ModuleFederationPlugin({
      name: 'shell',
      remotes: {
        auth: 'auth@http://localhost:3001/remoteEntry.js',
        dashboard: 'dashboard@http://localhost:3002/remoteEntry.js',
      },
      shared: {
        react: { singleton: true, requiredVersion: deps.react },
        'react-dom': { singleton: true, requiredVersion: deps['react-dom'] },
      },
    }),
  ],
};

// app/App.tsx
import React from 'react';

const AuthApp = React.lazy(() => import('auth/App'));
const DashboardApp = React.lazy(() => import('dashboard/App'));

export const App = () => {
  return (
    <div>
      <React.Suspense fallback="Loading Auth">
        <AuthApp />
      </React.Suspense>
      <React.Suspense fallback="Loading Dashboard">
        <DashboardApp />
      </React.Suspense>
    </div>
  );
};
```

---

### Monorepo Structure

```
my-react-app/
├── packages/
│   ├── app/                 # Main application
│   │   ├── src/
│   │   ├── package.json
│   │   └── webpack.config.js
│   ├── shared/              # Shared libraries
│   │   ├── ui/              # UI components
│   │   ├── utils/           # Utilities
│   │   ├── types/           # TypeScript types
│   │   └── api/             # API client
│   ├── auth/                # Auth micro-frontend
│   │   ├── src/
│   │   └── package.json
│   └── dashboard/           # Dashboard micro-frontend
│       ├── src/
│       └── package.json
├── tools/                   # Build tools and scripts
├── docs/                    # Documentation
├── package.json             # Root package.json
├── lerna.json               # Lerna config
└── tsconfig.json            # TypeScript config
```

---

## Interview Questions

### Mid Level

**Q: How do you organize a large React application and why is it important?**

✅ **Strong Answer**:
"I organize large React applications using feature-based architecture:

**1. Feature-Based Structure:**

```
src/
├── features/
│   ├── auth/
│   │   ├── components/
│   │   ├── hooks/
│   │   ├── services/
│   │   └── types/
│   ├── dashboard/
│   └── user-management/
├── shared/
│   ├── components/
│   ├── hooks/
│   └── utils/
└── app/
    ├── router/
    └── providers/
```

**2. Benefits:**

```tsx
// ✅ Co-location - related code together
features/auth/
├── components/LoginForm/
├── hooks/useAuth.ts
├── services/authService.ts
└── types/auth.types.ts

// ✅ Clear boundaries
import { LoginForm } from '@/features/auth';
import { Button } from '@/shared/components';

// ✅ Feature exports
// features/auth/index.ts
export { LoginForm } from './components/LoginForm';
export { useAuth } from './hooks/useAuth';
```

**3. Naming Conventions:**

```tsx
// Components: PascalCase
UserProfile.tsx

// Hooks: camelCase with use
useUserProfile.ts

// Services: camelCase
userService.ts

// Files: descriptive
UserProfileCard.tsx // ✅
Card.tsx // ❌ Too generic
```

**4. Import Strategy:**

```tsx
// tsconfig.json
{
  "compilerOptions": {
    "baseUrl": "src",
    "paths": {
      "@/*": ["*"],
      "@/features/*": ["features/*"],
      "@/shared/*": ["shared/*"]
    }
  }
}

// Usage
import { useAuth } from '@/features/auth';
import { Button } from '@/shared/components';
```

**5. Why Important:**
- **Maintainability**: Easy to find and modify code
- **Scalability**: New features can be added independently
- **Team Collaboration**: Teams can work on different features
- **Reusability**: Shared code is clearly separated
- **Testing**: Each feature can be tested in isolation

This structure keeps the codebase organized as it grows."

---

### Senior Level

**Q: Design a scalable project structure for a React application with multiple teams working on different features. Include module federation, code sharing, and independent deployments.**

✅ **Strong Answer**:
"For multi-team environments, I'd design a micro-frontend architecture with module federation:

**1. Monorepo Structure:**

```
my-enterprise-app/
├── packages/
│   ├── shell/               # Main application container
│   │   ├── src/
│   │   │   ├── app/
│   │   │   ├── shared/
│   │   │   └── plugins/
│   │   └── webpack.config.js
│   ├── features/            # Feature modules
│   │   ├── auth/           # Team A
│   │   ├── dashboard/      # Team B
│   │   ├── analytics/      # Team C
│   │   └── settings/       # Team D
│   ├── shared/             # Shared libraries
│   │   ├── ui-kit/         # Design system
│   │   ├── utils/          # Common utilities
│   │   ├── api-client/     # API abstraction
│   │   └── types/          # TypeScript definitions
│   └── tools/              # Build tools
├── apps/
│   ├── web/                # Web application
│   └── mobile/             # React Native (if needed)
├── docs/
└── scripts/
```

**2. Module Federation Setup:**

```javascript
// packages/shell/webpack.config.js
const { ModuleFederationPlugin } = require('webpack').container;
const deps = require('./package.json').dependencies;

module.exports = {
  plugins: [
    new ModuleFederationPlugin({
      name: 'shell',
      remotes: {
        auth: 'auth@https://auth.myapp.com/remoteEntry.js',
        dashboard: 'dashboard@https://dashboard.myapp.com/remoteEntry.js',
        analytics: 'analytics@https://analytics.myapp.com/remoteEntry.js',
      },
      shared: {
        ...deps,
        react: { singleton: true, requiredVersion: deps.react },
        'react-dom': { singleton: true, requiredVersion: deps['react-dom'] },
        '@shared/ui-kit': { singleton: true },
        '@shared/utils': { singleton: true },
      },
    }),
  ],
};
```

**3. Feature Module Structure:**

```javascript
// packages/features/auth/webpack.config.js
module.exports = {
  plugins: [
    new ModuleFederationPlugin({
      name: 'auth',
      filename: 'remoteEntry.js',
      exposes: {
        './App': './src/App',
        './components': './src/components',
        './hooks': './src/hooks',
      },
      shared: {
        // Shared dependencies
        react: { singleton: true },
        'react-dom': { singleton: true },
        '@shared/ui-kit': { singleton: true },
      },
    }),
  ],
};
```

**4. Shell Application:**

```tsx
// packages/shell/src/app/App.tsx
import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { pluginManager } from './plugins/pluginManager';
import { ErrorBoundary } from '@shared/components/ErrorBoundary';

// Dynamic imports for micro-frontends
const AuthApp = lazy(() => import('auth/App'));
const DashboardApp = lazy(() => import('dashboard/App'));
const AnalyticsApp = lazy(() => import('analytics/App'));

const App: React.FC = () => {
  const [plugins, setPlugins] = useState([]);

  useEffect(() => {
    // Load plugins dynamically
    pluginManager.loadPlugins().then(setPlugins);
  }, []);

  return (
    <ErrorBoundary>
      <BrowserRouter>
        <div className="app">
          <GlobalHeader plugins={plugins} />
          
          <main className="main-content">
            <Suspense fallback={<PageLoader />}>
              <Routes>
                <Route path="/auth/*" element={<AuthApp />} />
                <Route path="/dashboard/*" element={<DashboardApp />} />
                <Route path="/analytics/*" element={<AnalyticsApp />} />
                {plugins.map(plugin => (
                  plugin.routes.map(route => (
                    <Route 
                      key={route.path}
                      path={route.path}
                      element={route.component}
                    />
                  ))
                ))}
              </Routes>
            </Suspense>
          </main>
          
          <GlobalFooter />
        </div>
      </BrowserRouter>
    </ErrorBoundary>
  );
};
```

**5. Shared Libraries:**

```tsx
// packages/shared/ui-kit/index.ts
// Design system components
export { Button, Input, Modal, DataTable } from './components';
export { theme, ThemeProvider } from './theme';
export { createGlobalStyle } from './styles';

// packages/shared/utils/index.ts
export { formatDate, debounce, throttle } from './date';
export { validateEmail, validatePassword } from './validation';
export { apiClient } from './api';

// packages/shared/types/index.ts
export type { User, Role, Permission } from './auth';
export type { ApiResponse, PaginatedResponse } from './api';
```

**6. Independent Deployment Pipeline:**

```yaml
# .github/workflows/deploy-feature.yml
name: Deploy Feature

on:
  push:
    paths:
      - 'packages/features/**'
      - 'packages/shared/**'

jobs:
  detect-changes:
    runs-on: ubuntu-latest
    outputs:
      auth: ${{ steps.changes.outputs.auth }}
      dashboard: ${{ steps.changes.outputs.dashboard }}
      shared: ${{ steps.changes.outputs.shared }}
    steps:
      - uses: actions/checkout@v3
      - uses: dorny/paths-filter@v2
        id: changes
        with:
          filters: |
            auth:
              - 'packages/features/auth/**'
            dashboard:
              - 'packages/features/dashboard/**'
            shared:
              - 'packages/shared/**'

  deploy-auth:
    needs: detect-changes
    if: needs.detect-changes.outputs.auth == 'true'
    runs-on: ubuntu-latest
    steps:
      - name: Deploy Auth Service
        run: |
          npm run build:auth
          npm run deploy:auth

  deploy-dashboard:
    needs: detect-changes
    if: needs.detect-changes.outputs.dashboard == 'true'
    runs-on: ubuntu-latest
    steps:
      - name: Deploy Dashboard Service
        run: |
          npm run build:dashboard
          npm run deploy:dashboard

  deploy-shared:
    needs: detect-changes
    if: needs.detect-changes.outputs.shared == 'true'
    runs-on: ubuntu-latest
    steps:
      - name: Deploy Shared Libraries
        run: |
          npm run build:shared
          npm run publish:shared
```

**7. Plugin System for Extensibility:**

```tsx
// packages/shell/src/plugins/PluginManager.ts
interface Plugin {
  name: string;
  version: string;
  routes: RouteConfig[];
  components: ComponentConfig[];
  permissions?: string[];
}

class PluginManager {
  private plugins = new Map<string, Plugin>();
  
  async loadPlugins(): Promise<Plugin[]> {
    const pluginList = await this.fetchPluginConfig();
    
    for (const config of pluginList) {
      try {
        const plugin = await this.loadPlugin(config);
        this.plugins.set(plugin.name, plugin);
      } catch (error) {
        console.error(`Failed to load plugin ${config.name}:`, error);
      }
    }
    
    return Array.from(this.plugins.values());
  }
  
  private async loadPlugin(config: PluginConfig): Promise<Plugin> {
    const module = await import(config.url);
    return module.createPlugin(config.options);
  }
  
  hasPermission(plugin: string, permission: string): boolean {
    const p = this.plugins.get(plugin);
    return p?.permissions?.includes(permission) ?? false;
  }
}
```

**8. Type Safety Across Boundaries:**

```typescript
// packages/shared/types/contracts.ts
export interface AuthContract {
  login(credentials: LoginCredentials): Promise<AuthResult>;
  logout(): Promise<void>;
  getCurrentUser(): Promise<User>;
}

export interface DashboardContract {
  getWidgets(): Promise<Widget[]>;
  updateWidget(id: string, data: Partial<Widget>): Promise<Widget>;
}

// Runtime type checking
export const isAuthContract = (obj: any): obj is AuthContract => {
  return typeof obj?.login === 'function' &&
         typeof obj?.logout === 'function' &&
         typeof obj?.getCurrentUser === 'function';
};
```

**9. Error Boundaries and Communication:**

```tsx
// packages/shared/components/MicroFrontendWrapper.tsx
interface MicroFrontendWrapperProps {
  url: string;
  scope: string;
  module: string;
  fallback?: React.ComponentType;
}

export const MicroFrontendWrapper: React.FC<MicroFrontendWrapperProps> = ({
  url,
  scope,
  module,
  fallback: Fallback = ErrorFallback
}) => {
  const [Component, setComponent] = useState<React.ComponentType | null>(null);
  const [error, setError] = useState<Error | null>(null);
  
  useEffect(() => {
    const loadComponent = async () => {
      try {
        await loadScript(url);
        const factory = await (window as any)[scope].get(module);
        setComponent(() => factory());
      } catch (err) {
        setError(err as Error);
      }
    };
    
    loadComponent();
  }, [url, scope, module]);
  
  if (error) {
    return <Fallback error={error} />;
  }
  
  if (!Component) {
    return <div>Loading...</div>;
  }
  
  return <Component />;
};
```

**10. Performance Optimization:**

```typescript
// packages/shell/src/performance/ResourceOptimizer.ts
class ResourceOptimizer {
  private loadedScripts = new Set<string>();
  private loadingPromises = new Map<string, Promise<void>>();
  
  async loadScript(url: string): Promise<void> {
    if (this.loadedScripts.has(url)) {
      return;
    }
    
    if (this.loadingPromises.has(url)) {
      return this.loadingPromises.get(url);
    }
    
    const promise = new Promise<void>((resolve, reject) => {
      const script = document.createElement('script');
      script.src = url;
      script.async = true;
      
      script.onload = () => {
        this.loadedScripts.add(url);
        resolve();
      };
      
      script.onerror = reject;
      document.head.appendChild(script);
    });
    
    this.loadingPromises.set(url, promise);
    return promise;
  }
  
  preloadFeature(featureName: string): void {
    const config = this.getFeatureConfig(featureName);
    if (config) {
      this.loadScript(config.url);
    }
  }
}
```

**Key Benefits:**
- **Team Autonomy**: Each team owns their feature end-to-end
- **Independent Deployments**: Features can be deployed separately
- **Code Sharing**: Shared libraries prevent duplication
- **Type Safety**: TypeScript contracts ensure compatibility
- **Performance**: Lazy loading and resource optimization
- **Scalability**: New features can be added without affecting others

This architecture enables large teams to work independently while maintaining a cohesive user experience."

---

## Summary

✅ **Folder Structure** - Traditional, feature-based, hybrid patterns  
✅ **Feature-Based Architecture** - Modular, self-contained features  
✅ **Domain-Driven Design** - Entities, services, repositories  
✅ **Module Organization** - Barrel exports, lazy loading  
✅ **Naming Conventions** - Consistent, descriptive naming  
✅ **Import Strategies** - Absolute imports, organization  
✅ **Code Co-location** - Related code together  
✅ **Scaling Patterns** - Micro-frontends, plugins, module federation  

---

## Next Chapter

Continue to [Chapter 47: Design Patterns in React](../11-architecture/47-design-patterns.md)

---

**Chapter 46 Complete** ✅  
You now understand project structure and organization at a production engineer level.
