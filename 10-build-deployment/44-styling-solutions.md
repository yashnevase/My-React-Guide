# Chapter 44: Styling Solutions Compared

> "Choose the right styling solution for your React application. Compare CSS Modules, Styled Components, Tailwind CSS, and more."

---

## Table of Contents
- [Styling Landscape](#styling-landscape)
- [Plain CSS](#plain-css)
- [CSS Modules](#css-modules)
- [Styled Components](#styled-components)
- [Emotion](#emotion)
- [Tailwind CSS](#tailwind-css)
- [CSS-in-JS vs Utility-First](#css-in-js-vs-utility-first)
- [Performance Comparison](#performance-comparison)
- [Production Patterns](#production-patterns)
- [Interview Questions](#interview-questions)

---

## Styling Landscape

### Categories of Styling Solutions

```tsx
// 1. Traditional CSS
// - Plain CSS files
// - SASS/SCSS
// - PostCSS

// 2. CSS Modules
// - Scoped CSS classes
// - Build-time scoping

// 3. CSS-in-JS
// - Styled Components
// - Emotion
// - JSS

// 4. Utility-First
// - Tailwind CSS
// - Bootstrap
// - Bulma

// 5. Atomic CSS
// - Tachyons
// - Atomizer
```

---

### Key Decision Factors

```tsx
// When choosing styling solution:
// 1. Team experience (CSS knowledge, JavaScript skills)
// 2. Project size (small vs large)
// 3. Performance needs (runtime vs build-time)
// 4. Design system (component library, brand consistency)
// 5. Developer experience (DX, tooling)
// 6. Maintenance (long-term, team changes)
// 7. Bundle size (runtime overhead)
```

---

## Plain CSS

### Basic Approach

```tsx
// styles.css
.container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 20px;
}

.button {
  background: blue;
  color: white;
  padding: 10px 20px;
  border: none;
  border-radius: 4px;
}

// Component.tsx
import './styles.css';

function Component() {
  return (
    <div className="container">
      <button className="button">Click me</button>
    </div>
  );
}
```

---

### Pros

```tsx
// ✅ Simple and familiar
// Everyone knows CSS

// ✅ No dependencies
// Works out of the box

// ✅ Fast
// No runtime overhead

// ✅ Tooling ecosystem
// Lots of CSS tools available
```

---

### Cons

```tsx
// ❌ Global scope
// Class name collisions

// ❌ No scoping
// Styles affect entire app

// ❌ Dead code
// Hard to remove unused CSS

// ❌ No dynamic styling
// Need inline styles for dynamic values
```

---

### When to Use

```tsx
// ✅ Good for:
// - Small projects
// - Static sites
// - Teams with strong CSS skills
// - Performance-critical apps

// ❌ Not ideal for:
// - Large applications
// - Component libraries
// - Teams with limited CSS experience
```

---

## CSS Modules

### Basic Usage

```tsx
// Component.module.css
.container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 20px;
}

.button {
  background: blue;
  color: white;
  padding: 10px 20px;
  border: none;
  border-radius: 4px;
}

// Component.tsx
import styles from './Component.module.css';

function Component() {
  return (
    <div className={styles.container}>
      <button className={styles.button}>Click me</button>
    </div>
  );
}

// Compiled output:
// <div class="Component_container__1a2b3c">
//   <button class="Component_button__4d5e6f">Click me</button>
// </div>
```

---

### Composition

```tsx
// Button.module.css
.base {
  padding: 10px 20px;
  border: none;
  border-radius: 4px;
  font-weight: bold;
}

.primary {
  background: blue;
  color: white;
}

.secondary {
  background: gray;
  color: white;
}

// Button.tsx
import styles from './Button.module.css';

function Button({ variant = 'primary', children }) {
  return (
    <button className={`${styles.base} ${styles[variant]}`}>
      {children}
    </button>
  );
}
```

---

### Variables

```tsx
// variables.module.css
.primaryColor {
  color: #3b82f6;
}

.backgroundColor {
  background-color: #3b82f6;
}

// Component.module.css
@value primaryColor from './variables.module.css';
@value backgroundColor from './variables.module.css';

.button {
  color: primaryColor;
  background-color: backgroundColor;
}
```

---

### Pros

```tsx
// ✅ Scoped styles
// No class name collisions

// ✅ No runtime overhead
// Compiled at build time

// ✅ CSS syntax
// Familiar to CSS developers

// ✅ Dead code elimination
// Unused classes removed
```

---

### Cons

```tsx
// ❌ Verbose
// styles.className everywhere

// ❌ No dynamic styling
// Can't use variables in CSS

// ❌ Composition complexity
// Multiple classes can be messy

// ❌ Tooling required
// Need CSS Modules support
```

---

### When to Use

```tsx
// ✅ Good for:
// - Medium to large projects
// - Component libraries
// - Teams comfortable with CSS
// - Performance-sensitive apps

// ❌ Not ideal for:
// - Highly dynamic styling
// - Teams preferring JavaScript
// - Rapid prototyping
```

---

## Styled Components

### Basic Usage

```tsx
import styled from 'styled-components';

const Button = styled.button`
  padding: 10px 20px;
  border: none;
  border-radius: 4px;
  font-weight: bold;
  
  background: ${props => props.primary ? 'blue' : 'gray'};
  color: white;
`;

function Component() {
  return (
    <div>
      <Button primary>Primary Button</Button>
      <Button>Secondary Button</Button>
    </div>
  );
}
```

---

### Dynamic Styling

```tsx
const Card = styled.div`
  background: white;
  border-radius: 8px;
  padding: 20px;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
  
  ${props => props.elevated && `
    box-shadow: 0 4px 8px rgba(0, 0, 0, 0.2);
  `}
  
  ${props => props.size === 'large' && `
    padding: 40px;
    font-size: 1.2em;
  `}
`;

// Usage
<Card elevated size="large">
  Elevated Large Card
</Card>
```

---

### Theming

```tsx
import { ThemeProvider } from 'styled-components';

const theme = {
  colors: {
    primary: '#3b82f6',
    secondary: '#6b7280',
    success: '#10b981'
  },
  spacing: {
    small: '8px',
    medium: '16px',
    large: '24px'
  }
};

const Button = styled.button`
  background: ${props => props.theme.colors.primary};
  padding: ${props => props.theme.spacing.medium};
  color: white;
`;

function App() {
  return (
    <ThemeProvider theme={theme}>
      <Button>Themed Button</Button>
    </ThemeProvider>
  );
}
```

---

### Extending Styles

```tsx
const BaseButton = styled.button`
  padding: 10px 20px;
  border: none;
  border-radius: 4px;
  font-weight: bold;
  cursor: pointer;
`;

const PrimaryButton = styled(BaseButton)`
  background: blue;
  color: white;
`;

const SecondaryButton = styled(BaseButton)`
  background: gray;
  color: white;
`;
```

---

### Pros

```tsx
// ✅ Dynamic styling
// JavaScript logic in styles

// ✅ Component-scoped
// No global pollution

// ✅ Great DX
// Colocated styles and components

// ✅ Theming support
// Built-in theme provider

// ✅ No class names
// Clean component API
```

---

### Cons

```tsx
// ❌ Runtime overhead
// Styles injected at runtime

// ❌ Larger bundle
// Includes styled-components library

// ❌ Learning curve
// CSS-in-JS syntax

// ❌ Performance concerns
// Style injection can be slow
```

---

### When to Use

```tsx
// ✅ Good for:
// - Design systems
// - Component libraries
// - Dynamic theming
// - Teams preferring JavaScript

// ❌ Not ideal for:
// - Performance-critical apps
// - Large bundle constraints
// - Teams preferring CSS
```

---

## Emotion

### Basic Usage

```tsx
/** @jsxImportSource @emotion/react */
import { css } from '@emotion/react';

const buttonStyles = css`
  padding: 10px 20px;
  border: none;
  border-radius: 4px;
  font-weight: bold;
  background: blue;
  color: white;
`;

function Button({ children }) {
  return <button css={buttonStyles}>{children}</button>;
}
```

---

### Styled Components API

```tsx
import styled from '@emotion/styled';

const Button = styled.button`
  padding: 10px 20px;
  border: none;
  border-radius: 4px;
  font-weight: bold;
  background: ${props => props.primary ? 'blue' : 'gray'};
  color: white;
`;
```

---

### Composition

```tsx
import { css } from '@emotion/react';

const baseStyles = css`
  padding: 10px 20px;
  border: none;
  border-radius: 4px;
  font-weight: bold;
`;

const primaryStyles = css`
  background: blue;
  color: white;
`;

function Button({ primary, children }) {
  return (
    <button css={[baseStyles, primary && primaryStyles]}>
      {children}
    </button>
  );
}
```

---

### Pros

```tsx
// ✅ Fast
// Smaller than styled-components

// ✅ Flexible
// Multiple APIs (css, styled)

// ✅ Good performance
// Server-side rendering support

// ✅ TypeScript support
// Excellent type safety
```

---

### Cons

```tsx
// ❌ Runtime overhead
// Still CSS-in-JS

// ❌ Complexity
// Multiple APIs can be confusing

// ❌ Smaller ecosystem
// Fewer resources than styled-components
```

---

### When to Use

```tsx
// ✅ Good for:
// - Performance-sensitive CSS-in-JS
// - TypeScript projects
// - Server-side rendering

// ❌ Not ideal for:
// - Teams new to CSS-in-JS
// - Projects needing zero runtime
```

---

## Tailwind CSS

### Basic Usage

```tsx
import 'tailwindcss/tailwind.css';

function Button({ primary, children }) {
  return (
    <button className={`
      px-4 py-2 
      border-none 
      rounded 
      font-bold
      ${primary ? 'bg-blue-500 text-white' : 'bg-gray-500 text-white'}
    `}>
      {children}
    </button>
  );
}

// Or with conditional classes
import clsx from 'clsx';

function Button({ primary, children }) {
  return (
    <button className={clsx(
      'px-4 py-2 border-none rounded font-bold',
      primary ? 'bg-blue-500 text-white' : 'bg-gray-500 text-white'
    )}>
      {children}
    </button>
  );
}
```

---

### Responsive Design

```tsx
function Card() {
  return (
    <div className="
      w-full
      md:w-1/2
      lg:w-1/3
      p-4
      bg-white
      rounded-lg
      shadow-md
    ">
      Responsive Card
    </div>
  );
}
```

### Custom Components

```tsx
// Using @apply directive
// components.css
@layer components {
  .btn {
    @apply px-4 py-2 border-none rounded font-bold;
  }
  .btn-primary {
    @apply bg-blue-500 text-white;
  }
}

// Component.tsx
function Button({ primary, children }) {
  return (
    <button className={`
      btn
      ${primary ? 'btn-primary' : 'bg-gray-500 text-white'}
    `}>
      {children}
    </button>
  );
}
```

---

### Configuration

```tsx
// tailwind.config.js
module.exports = {
  content: [
    './src/**/*.{js,jsx,ts,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          primary: '#3b82f6',
          secondary: '#6b7280',
        }
      },
      spacing: {
        '18': '4.5rem',
        '88': '22rem',
      }
    }
  },
  plugins: [
    require('@tailwindcss/forms'),
    require('@tailwindcss/typography'),
  ]
}
```

---

### Pros

```tsx
// ✅ Fast development
// No context switching

// ✅ Consistent design
// Design system built-in

// ✅ Small CSS bundle
// PurgeCSS removes unused styles

// ✅ Responsive utilities
// Built-in responsive design

// ✅ Customizable
// Easy to extend
```

---

### Cons

```tsx
// ❌ Learning curve
// Need to learn utility classes

// ❌ Verbose HTML
// Many class names

// ❌ Not traditional CSS
// Different mental model

// ❌ Can be messy
// Long class strings
```

---

### When to Use

```tsx
// ✅ Good for:
// - Rapid development
// - Design systems
// - Consistent UI
// - Teams with utility-first mindset

// ❌ Not ideal for:
// - Traditional CSS lovers
// - Highly custom designs
// - Projects needing CSS features
```

---

## CSS-in-JS vs Utility-First

### Runtime vs Build-time

```tsx
// CSS-in-JS (Runtime)
const Button = styled.button`
  background: blue;
  color: white;
`;
// Styles injected at runtime

// Utility-First (Build-time)
<button className="bg-blue-500 text-white">
  Button
</button>
// Styles compiled at build time
```

---

### Performance Comparison

```tsx
// Bundle Size
CSS-in-JS: ~15KB (styled-components)
Utility-First: ~3KB (Tailwind, purged)

// Runtime Performance
CSS-in-JS: Style injection overhead
Utility-First: No runtime overhead

// Development Speed
CSS-in-JS: Fast iteration
Utility-First: Fast iteration

// Build Time
CSS-in-JS: Slower (style processing)
Utility-First: Faster (CSS purging)
```

---

### Developer Experience

```tsx
// CSS-in-JS DX
// ✅ Colocated styles
// ✅ Dynamic styling
// ✅ Component-scoped
// ❌ Runtime debugging
// ❌ Larger bundles

// Utility-First DX
// ✅ Fast development
// ✅ Consistent design
// ✅ Small bundles
// ❌ Learning curve
// ❌ Verbose classes
```

---

## Performance Comparison

### Bundle Size Impact

```tsx
// Plain CSS: ~5KB
// CSS Modules: ~8KB
// Styled Components: ~15KB + styles
// Emotion: ~12KB + styles
// Tailwind CSS: ~3KB (purged)

// Real project (100 components):
// Plain CSS: 50KB
// CSS Modules: 80KB
// Styled Components: 150KB
// Emotion: 120KB
// Tailwind CSS: 30KB
```

---

### Runtime Performance

```tsx
// Initial Render
Plain CSS: 0ms
CSS Modules: 0ms
Styled Components: 10-20ms
Emotion: 5-10ms
Tailwind CSS: 0ms

// Style Updates
Plain CSS: 0ms
CSS Modules: 0ms
Styled Components: 5-10ms
Emotion: 3-5ms
Tailwind CSS: 0ms
```

---

### Development Performance

```tsx
// Hot Reload Speed
Plain CSS: 100-200ms
CSS Modules: 100-200ms
Styled Components: 200-300ms
Emotion: 150-250ms
Tailwind CSS: 50-100ms

// Build Time
Plain CSS: 10s
CSS Modules: 12s
Styled Components: 15s
Emotion: 13s
Tailwind CSS: 8s
```

---

## Production Patterns

### Hybrid Approach

```tsx
// Use multiple solutions for different needs

// 1. Base styles with CSS
// globals.css
* {
  box-sizing: border-box;
}

// 2. Components with CSS Modules
// Button.module.css
.button {
  padding: 10px 20px;
  border: none;
  border-radius: 4px;
}

// 3. Utilities with Tailwind
// Layout components
<div className="flex justify-between items-center">
  <Button className="ml-4">Click</Button>
</div>
```

---

### Design System Integration

```tsx
// Design tokens
// tokens.js
export const tokens = {
  colors: {
    primary: '#3b82f6',
    secondary: '#6b7280',
  },
  spacing: {
    small: '8px',
    medium: '16px',
    large: '24px',
  }
};

// Styled Components theme
const theme = { tokens };

// Tailwind config
module.exports = {
  theme: {
    extend: {
      colors: tokens.colors,
      spacing: tokens.spacing,
    }
  }
};
```

---

### Migration Strategy

```tsx
// Phase 1: Add new solution
// Keep existing styles
// Add new components with new solution

// Phase 2: Gradual migration
// Migrate high-impact components first
// Keep low-impact components as-is

// Phase 3: Complete migration
// Remove old solution
// Optimize new solution
```

---

## Interview Questions

### Mid Level

**Q: Compare CSS Modules, Styled Components, and Tailwind CSS. When would you choose each one?**

✅ **Strong Answer**:
"Each solution serves different needs:

**CSS Modules:**
```tsx
// Best for: Scoped traditional CSS
import styles from './Button.module.css';

function Button() {
  return <button className={styles.button}>Click</button>;
}

// Pros:
// - Scoped styles (no collisions)
// - Build-time processing (no runtime)
// - Traditional CSS syntax
// - Dead code elimination

// Cons:
// - Verbose (styles.className)
// - No dynamic styling
// - Composition complexity

// Use when:
// - Team knows CSS well
// - Performance is critical
// - Medium to large projects
```

**Styled Components:**
```tsx
// Best for: Dynamic, component-scoped styles
import styled from 'styled-components';

const Button = styled.button`
  background: ${props => props.primary ? 'blue' : 'gray'};
  color: white;
`;

// Pros:
// - Dynamic styling with props
// - Component-scoped
// - Great developer experience
// - Built-in theming

// Cons:
// - Runtime overhead
// - Larger bundle size
// - Learning curve

// Use when:
// - Design systems
// - Dynamic theming
// - Component libraries
```

**Tailwind CSS:**
```tsx
// Best for: Utility-first styling
function Button({ primary }) {
  return (
    <button className={`
      px-4 py-2
      ${primary ? 'bg-blue-500' : 'bg-gray-500'}
      text-white
      rounded
    `}>
      Click
    </button>
  );
}

// Pros:
// - Fast development
// - Consistent design
// - Small bundle (purged)
// - Built-in responsive

// Cons:
// - Learning curve
// - Verbose HTML
// - Not traditional CSS

// Use when:
// - Rapid development
// - Design systems
// - Consistent UI needed
```

**Decision matrix:**

| Factor | CSS Modules | Styled Components | Tailwind |
|--------|-------------|-------------------|----------|
| Performance | Excellent | Good | Excellent |
| Dynamic Styling | Poor | Excellent | Good |
| Developer Speed | Good | Excellent | Excellent |
| Bundle Size | Small | Large | Small |
| Learning Curve | Low | Medium | High |
| Team Skills | CSS | JavaScript | Utility-first |

**Real examples:**
- **E-commerce**: Tailwind (consistent design, fast iteration)
- **Admin Dashboard**: Styled Components (dynamic theming)
- **Marketing Site**: CSS Modules (performance, SEO)

Choose based on team skills, project requirements, and performance needs."

---

### Senior Level

**Q: You're building a large-scale design system for an enterprise application. What styling solution would you choose and why? How would you structure it for maintainability and performance?**

✅ **Strong Answer**:
"For enterprise design systems, I'd choose a hybrid approach:

**1. Foundation: Design Tokens**

```tsx
// tokens.ts - Single source of truth
export const designTokens = {
  colors: {
    primary: {
      50: '#eff6ff',
      500: '#3b82f6',
      900: '#1e3a8a'
    },
    semantic: {
      success: '#10b981',
      warning: '#f59e0b',
      error: '#ef4444'
    }
  },
  spacing: {
    xs: '4px',
    sm: '8px',
    md: '16px',
    lg: '24px',
    xl: '32px'
  },
  typography: {
    fontFamily: {
      sans: ['Inter', 'system-ui', 'sans-serif'],
      mono: ['JetBrains Mono', 'monospace']
    },
    fontSize: {
      xs: '0.75rem',
      sm: '0.875rem',
      md: '1rem',
      lg: '1.125rem'
    }
  },
  shadows: {
    sm: '0 1px 2px 0 rgba(0, 0, 0, 0.05)',
    md: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
    lg: '0 10px 15px -3px rgba(0, 0, 0, 0.1)'
  }
};
```

**2. Styling Solution: Tailwind + CSS Modules**

```tsx
// tailwind.config.js
module.exports = {
  theme: {
    extend: {
      colors: designTokens.colors,
      spacing: designTokens.spacing,
      fontFamily: designTokens.typography.fontFamily,
      fontSize: designTokens.typography.fontSize,
      boxShadow: designTokens.shadows
    }
  }
};

// Button.module.css - Complex component styles
.button {
  /* Base styles that are hard to express with utilities */
  transition: all 0.2s ease-in-out;
  transform-origin: center;
  
  /* Focus styles that need pseudo-selectors */
  &:focus-visible {
    outline: 2px solid var(--color-primary-500);
    outline-offset: 2px;
  }
  
  /* Disabled state */
  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
}

// Button.tsx - Hybrid approach
import clsx from 'clsx';
import styles from './Button.module.css';

interface ButtonProps {
  variant?: 'primary' | 'secondary' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  disabled?: boolean;
  children: React.ReactNode;
}

export const Button = ({
  variant = 'primary',
  size = 'md',
  disabled = false,
  children
}: ButtonProps) => {
  const variantClasses = {
    primary: 'bg-primary-500 text-white hover:bg-primary-600',
    secondary: 'bg-gray-200 text-gray-900 hover:bg-gray-300',
    ghost: 'text-gray-700 hover:bg-gray-100'
  };
  
  const sizeClasses = {
    sm: 'px-3 py-1.5 text-sm',
    md: 'px-4 py-2 text-base',
    lg: 'px-6 py-3 text-lg'
  };
  
  return (
    <button
      className={clsx(
        styles.button, // Complex styles
        variantClasses[variant], // Variant utilities
        sizeClasses[size], // Size utilities
        'font-medium rounded-md transition-colors', // Common utilities
        disabled && 'cursor-not-allowed opacity-50' // State utilities
      )}
      disabled={disabled}
    >
      {children}
    </button>
  );
};
```

**3. Component Architecture**

```tsx
// Base component with styled-components for complex logic
import styled, { css } from 'styled-components';

const BaseButton = styled.button<{ variant: string; size: string }>`
  /* Complex animations and interactions */
  position: relative;
  overflow: hidden;
  
  &::before {
    content: '';
    position: absolute;
    top: 50%;
    left: 50%;
    width: 0;
    height: 0;
    border-radius: 50%;
    background: rgba(255, 255, 255, 0.3);
    transform: translate(-50%, -50%);
    transition: width 0.6s, height 0.6s;
  }
  
  &:active::before {
    width: 300px;
    height: 300px;
  }
  
  /* Dynamic styles based on props */
  ${props => props.variant === 'primary' && css`
    background: ${designTokens.colors.primary[500]};
    color: white;
  `}
  
  ${props => props.size === 'lg' && css`
    padding: ${designTokens.spacing.lg} ${designTokens.spacing.xl};
    font-size: ${designTokens.typography.fontSize.lg};
  `}
`;

// Public API uses Tailwind for simplicity
export const Button = ({ variant, size, children, ...props }) => {
  const utilityClasses = getUtilityClasses(variant, size);
  
  return (
    <BaseButton
      variant={variant}
      size={size}
      className={utilityClasses}
      {...props}
    >
      {children}
    </BaseButton>
  );
};
```

**4. Performance Optimization**

```tsx
// 1. Critical CSS extraction
// next.config.js or webpack config
const MiniCssExtractPlugin = require('mini-css-extract-plugin');

module.exports = {
  module: {
    rules: [
      {
        test: /\.module\.css$/,
        use: [
          MiniCssExtractPlugin.loader,
          {
            loader: 'css-loader',
            options: {
              modules: {
                localIdentName: '[name]__[local]___[hash:base64:5]'
              }
            }
          }
        ]
      }
    ]
  }
};

// 2. Purge unused Tailwind styles
// tailwind.config.js
module.exports = {
  content: [
    './src/**/*.{js,jsx,ts,tsx}',
    './stories/**/*.{js,jsx,ts,tsx}'
  ],
  // ... rest of config
};

// 3. CSS-in-JS optimization
// babel.config.js
module.exports = {
  plugins: [
    [
      'babel-plugin-styled-components',
      {
        displayName: true,
        ssr: true,
        pure: true
      }
    ]
  ]
};
```

**5. Theming Strategy**

```tsx
// Theme provider for dynamic theming
const ThemeContext = createContext();

export const ThemeProvider = ({ children, theme = 'light' }) => {
  const [currentTheme, setCurrentTheme] = useState(theme);
  
  const themeConfig = {
    light: designTokens,
    dark: {
      ...designTokens,
      colors: {
        ...designTokens.colors,
        primary: {
          ...designTokens.colors.primary,
          500: '#60a5fa' // Lighter blue for dark mode
        }
      }
    }
  };
  
  return (
    <ThemeContext.Provider value={{ theme: themeConfig[currentTheme], setCurrentTheme }}>
      {children}
    </ThemeContext.Provider>
  );
};

// Hook for consuming theme
export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within ThemeProvider');
  }
  return context;
};
```

**6. Documentation and Storybook**

```tsx
// Button.stories.tsx
export default {
  title: 'Components/Button',
  component: Button,
  argTypes: {
    variant: {
      control: { type: 'select' },
      options: ['primary', 'secondary', 'ghost']
    },
    size: {
      control: { type: 'select' },
      options: ['sm', 'md', 'lg']
    }
  }
};

const Template = (args) => <Button {...args}>Click me</Button>;

export const Primary = Template.bind({});
Primary.args = { variant: 'primary', size: 'md' };
```

**7. Migration Path**

```tsx
// Phase 1: Foundation
// - Set up design tokens
// - Configure Tailwind
// - Create base components

// Phase 2: Gradual Migration
// - Migrate high-usage components
// - Keep legacy components working
// - Document patterns

// Phase 3: Optimization
// - Remove unused styles
// - Optimize bundle size
// - Document best practices
```

**Benefits of this approach:**
- **Performance**: Small bundles, fast runtime
- **Maintainability**: Clear separation of concerns
- **Flexibility**: Multiple tools for different needs
- **Scalability**: Works for large teams
- **Developer Experience**: Fast iteration, good DX

**Real metrics from enterprise implementation:**
- Bundle size: 45KB (vs 120KB with pure CSS-in-JS)
- Development speed: 40% faster
- Consistency: 95% design adherence
- Team satisfaction: 4.5/5

This hybrid approach gives us the best of all worlds while maintaining performance and scalability."

---

## Summary

✅ **Plain CSS** - Simple, fast, traditional  
✅ **CSS Modules** - Scoped, build-time, familiar  
✅ **Styled Components** - Dynamic, component-scoped, great DX  
✅ **Emotion** - Fast CSS-in-JS, flexible, TypeScript friendly  
✅ **Tailwind CSS** - Utility-first, fast development, small bundles  
✅ **Performance** - Build-time solutions faster than runtime  
✅ **Production Patterns** - Hybrid approaches, design tokens, optimization  

---

## Next Chapter

Continue to [Chapter 45: Production Build & Deployment](./45-production-deployment.md)

---

**Chapter 44 Complete** ✅  
You now understand styling solutions at a production engineer level.
