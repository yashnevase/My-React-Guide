# Chapter 45: Production Build & Deployment

> "Deploy React applications to production with confidence. Learn build optimization, deployment strategies, and best practices."

---

## Table of Contents
- [Build Optimization](#build-optimization)
- [Environment Configuration](#environment-configuration)
- [Deployment Platforms](#deployment-platforms)
- [CI/CD Pipelines](#cicd-pipelines)
- [Performance Monitoring](#performance-monitoring)
- [Security Best Practices](#security-best-practices)
- [Scaling Strategies](#scaling-strategies)
- [Interview Questions](#interview-questions)

---

## Build Optimization

### Bundle Analysis

```tsx
// Analyze bundle size
npm install --save-dev webpack-bundle-analyzer

// package.json
{
  "scripts": {
    "analyze": "npm run build && npx webpack-bundle-analyzer build/static/js/*.js"
  }
}

// Run analysis
npm run analyze
```

---

### Code Splitting

```tsx
// Route-based splitting
import { lazy, Suspense } from 'react';

const Home = lazy(() => import('./pages/Home'));
const About = lazy(() => import('./pages/About'));
const Contact = lazy(() => import('./pages/Contact'));

function App() {
  return (
    <Router>
      <Suspense fallback={<div>Loading...</div>}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/about" element={<About />} />
          <Route path="/contact" element={<Contact />} />
        </Routes>
      </Suspense>
    </Router>
  );
}
```

---

### Component-based Splitting

```tsx
// Split heavy components
const HeavyChart = lazy(() => import('./components/HeavyChart'));

function Dashboard() {
  const [showChart, setShowChart] = useState(false);
  
  return (
    <div>
      <button onClick={() => setShowChart(true)}>
        Show Chart
      </button>
      
      {showChart && (
        <Suspense fallback={<div>Loading chart...</div>}>
          <HeavyChart />
        </Suspense>
      )}
    </div>
  );
}
```

---

### Tree Shaking

```tsx
// ✅ Good: Import specific functions
import { debounce, throttle } from 'lodash-es';

// ❌ Bad: Import entire library
import _ from 'lodash';

// ✅ Good: Use tree-shakable packages
import { format } from 'date-fns';

// ❌ Bad: Non-tree-shakable
import moment from 'moment';
```

---

### Image Optimization

```tsx
// Next.js automatic optimization
import Image from 'next/image';

function Avatar({ src, alt }) {
  return (
    <Image
      src={src}
      alt={alt}
      width={40}
      height={40}
      placeholder="blur"
      blurDataURL="data:image/jpeg;base64,..."
    />
  );
}

// CRA: Use react-image-file-resizer
import imageFileResizer from 'react-image-file-resizer';

const resizeFile = (file) =>
  new Promise((resolve) => {
    imageFileResizer(
      file,
      300, // maxWidth
      300, // maxHeight
      'JPEG', // compressFormat
      100, // quality
      0, // rotation
      (uri) => resolve(uri)
    );
  });
```

---

### Webpack Optimization

```tsx
// webpack.config.js (ejected CRA or custom)
module.exports = {
  optimization: {
    splitChunks: {
      chunks: 'all',
      cacheGroups: {
        vendor: {
          test: /[\\/]node_modules[\\/]/,
          name: 'vendors',
          chunks: 'all',
        },
        common: {
          name: 'common',
          minChunks: 2,
          chunks: 'all',
          enforce: true
        }
      }
    },
    usedExports: true,
    sideEffects: false
  },
  
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src'),
    }
  }
};
```

---

## Environment Configuration

### Environment Variables

```tsx
// .env.local (gitignored)
REACT_APP_API_URL=https://api.example.com
REACT_APP_ENV=production
REACT_APP_SENTRY_DSN=https://your-sentry-dsn

// .env.production
REACT_APP_API_URL=https://api.example.com
REACT_APP_ENV=production

// .env.development
REACT_APP_API_URL=http://localhost:3001
REACT_APP_ENV=development
```

---

### Using Environment Variables

```tsx
// config.js
const config = {
  apiUrl: process.env.REACT_APP_API_URL,
  environment: process.env.REACT_APP_ENV,
  isDevelopment: process.env.REACT_APP_ENV === 'development',
  isProduction: process.env.REACT_APP_ENV === 'production',
  sentryDsn: process.env.REACT_APP_SENTRY_DSN
};

export default config;

// Component usage
import config from './config';

function App() {
  useEffect(() => {
    if (config.isProduction && config.sentryDsn) {
      Sentry.init({ dsn: config.sentryDsn });
    }
  }, []);
  
  return <div>App</div>;
}
```

---

### Multi-Environment Setup

```tsx
// environments/production.js
export const production = {
  apiUrl: 'https://api.example.com',
  enableLogging: false,
  enableAnalytics: true,
  cacheStrategy: 'aggressive'
};

// environments/staging.js
export const staging = {
  apiUrl: 'https://staging-api.example.com',
  enableLogging: true,
  enableAnalytics: false,
  cacheStrategy: 'moderate'
};

// environments/development.js
export const development = {
  apiUrl: 'http://localhost:3001',
  enableLogging: true,
  enableAnalytics: false,
  cacheStrategy: 'minimal'
};

// config/index.js
import { production } from './production';
import { staging } from './staging';
import { development } from './development';

const environments = {
  production,
  staging,
  development
};

const env = process.env.REACT_APP_ENV || 'development';

export default environments[env];
```

---

## Deployment Platforms

### Vercel (Recommended for Next.js)

```yaml
# vercel.json
{
  "version": 2,
  "builds": [
    {
      "src": "package.json",
      "use": "@vercel/next"
    }
  ],
  "env": {
    "NEXT_PUBLIC_API_URL": "@api-url",
    "NEXT_PUBLIC_ENV": "@environment"
  },
  "functions": {
    "pages/api/**/*.js": {
      "maxDuration": 10
    }
  }
}
```

---

### Netlify (Recommended for CRA/Vite)

```toml
# netlify.toml
[build]
  publish = "build"
  command = "npm run build"

[build.environment]
  NODE_VERSION = "18"

[[redirects]]
  from = "/*"
  to = "/index.html"
  status = 200

[[headers]]
  for = "/static/*"
  [headers.values]
    Cache-Control = "public, max-age=31536000, immutable"

[context.production.environment]
  REACT_APP_ENV = "production"

[context.deploy-preview.environment]
  REACT_APP_ENV = "staging"
```

---

### AWS S3 + CloudFront

```yaml
# aws-deploy.yml
version: 0.2

phases:
  install:
    runtime-versions:
      nodejs: 18
  pre_build:
    commands:
      - npm ci
  build:
    commands:
      - npm run build
  post_build:
    commands:
      - aws s3 sync build/ s3://your-bucket --delete
      - aws cloudfront create-invalidation --distribution-id YOUR_DISTRIBUTION_ID --paths "/*"

artifacts:
  files:
    - '**/*'
  base-directory: build
```

---

### Docker Deployment

```dockerfile
# Dockerfile
FROM node:18-alpine as builder

WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production

COPY . .
RUN npm run build

FROM nginx:alpine
COPY --from=builder /app/build /usr/share/nginx/html
COPY nginx.conf /etc/nginx/nginx.conf

EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
```

```nginx
# nginx.conf
server {
  listen 80;
  server_name localhost;
  root /usr/share/nginx/html;
  index index.html;

  location / {
    try_files $uri $uri/ /index.html;
  }

  location /static/ {
    expires 1y;
    add_header Cache-Control "public, immutable";
  }
}
```

---

## CI/CD Pipelines

### GitHub Actions

```yaml
# .github/workflows/deploy.yml
name: Deploy to Production

on:
  push:
    branches: [main]
  pull_request:
    branches: [main]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: '18'
          cache: 'npm'
      
      - run: npm ci
      - run: npm run test:ci
      - run: npm run lint
      - run: npm run type-check

  build:
    needs: test
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: '18'
          cache: 'npm'
      
      - run: npm ci
      - run: npm run build
      
      - name: Upload build artifacts
        uses: actions/upload-artifact@v3
        with:
          name: build
          path: build/

  deploy:
    if: github.ref == 'refs/heads/main'
    needs: build
    runs-on: ubuntu-latest
    steps:
      - name: Download build artifacts
        uses: actions/download-artifact@v3
        with:
          name: build
          path: build/
      
      - name: Deploy to Netlify
        uses: nwtgck/actions-netlify@v2
        with:
          publish-dir: './build'
          production-branch: main
          github-token: ${{ secrets.GITHUB_TOKEN }}
          deploy-message: "Deploy from GitHub Actions"
          enable-pull-request-comment: false
          enable-commit-comment: false
          overwrites-pull-request-comment: false
        env:
          NETLIFY_AUTH_TOKEN: ${{ secrets.NETLIFY_AUTH_TOKEN }}
          NETLIFY_SITE_ID: ${{ secrets.NETLIFY_SITE_ID }}
```

---

### GitLab CI

```yaml
# .gitlab-ci.yml
stages:
  - test
  - build
  - deploy

variables:
  NODE_VERSION: "18"

test:
  stage: test
  image: node:${NODE_VERSION}
  cache:
    paths:
      - node_modules/
  script:
    - npm ci
    - npm run test:ci
    - npm run lint
  artifacts:
    reports:
      junit: junit.xml

build:
  stage: build
  image: node:${NODE_VERSION}
  cache:
    paths:
      - node_modules/
  script:
    - npm ci
    - npm run build
  artifacts:
    paths:
      - build/
    expire_in: 1 hour

deploy_production:
  stage: deploy
  image: alpine:latest
  dependencies:
    - build
  script:
    - apk add --no-cache rsync openssh
    - rsync -avz --delete build/ user@server:/var/www/html/
  only:
    - main
```

---

### Azure DevOps

```yaml
# azure-pipelines.yml
trigger:
  - main

pool:
  vmImage: 'ubuntu-latest'

steps:
  - task: NodeTool@0
    inputs:
      versionSpec: '18'
    displayName: 'Install Node.js'

  - script: npm ci
    displayName: 'Install dependencies'

  - script: npm run test:ci
    displayName: 'Run tests'

  - script: npm run build
    displayName: 'Build application'

  - task: PublishBuildArtifacts@1
    inputs:
      PathtoPublish: 'build'
      ArtifactName: 'build'
    displayName: 'Publish build artifacts'

  - task: AzureWebApp@1
    inputs:
      azureSubscription: 'YourAzureSubscription'
      appName: 'your-app-name'
      package: '$(System.ArtifactsDirectory)/build'
    displayName: 'Deploy to Azure'
    condition: and(succeeded(), eq(variables['Build.SourceBranch'], 'refs/heads/main'))
```

---

## Performance Monitoring

### Core Web Vitals

```tsx
// web-vitals monitoring
import { getCLS, getFID, getFCP, getLCP, getTTFB } from 'web-vitals';

function sendToAnalytics(metric) {
  // Send to your analytics service
  fetch('/api/web-vitals', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(metric)
  });
}

getCLS(sendToAnalytics);
getFID(sendToAnalytics);
getFCP(sendToAnalytics);
getLCP(sendToAnalytics);
getTTFB(sendToAnalytics);
```

---

### Sentry Integration

```tsx
// sentry.js
import * as Sentry from '@sentry/react';
import { BrowserTracing } from '@sentry/tracing';

Sentry.init({
  dsn: process.env.REACT_APP_SENTRY_DSN,
  environment: process.env.REACT_APP_ENV,
  
  integrations: [
    new BrowserTracing(),
  ],
  
  tracesSampleRate: 0.1,
  
  beforeSend(event) {
    // Filter out certain errors
    if (event.exception?.values?.[0]?.value?.includes('Network request failed')) {
      return null;
    }
    return event;
  }
});

// Error boundary
export const ErrorBoundary = Sentry.ErrorBoundary;

// Performance monitoring
export const withSentryRouting = Sentry.withSentryRouting;
```

---

### Custom Performance Tracking

```tsx
// performance-tracker.js
class PerformanceTracker {
  constructor() {
    this.metrics = [];
  }
  
  startTimer(name) {
    performance.mark(`${name}-start`);
  }
  
  endTimer(name) {
    performance.mark(`${name}-end`);
    performance.measure(name, `${name}-start`, `${name}-end`);
    
    const measure = performance.getEntriesByName(name)[0];
    this.recordMetric(name, measure.duration);
  }
  
  recordMetric(name, value) {
    this.metrics.push({ name, value, timestamp: Date.now() });
    
    // Send to analytics
    if (value > 100) { // Slow operation
      this.sendAlert(name, value);
    }
  }
  
  sendAlert(name, value) {
    console.warn(`Slow operation: ${name} took ${value}ms`);
    
    // Send to monitoring service
    fetch('/api/performance-alert', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, value })
    });
  }
}

export const tracker = new PerformanceTracker();
```

---

## Security Best Practices

### Environment Variable Security

```tsx
// Never expose secrets in client-side code
// ❌ Bad
REACT_APP_SECRET_KEY=your-secret-key

// ✅ Good
REACT_APP_PUBLIC_KEY=your-public-key
SECRET_KEY=your-secret-key // Server-side only

// Use backend for sensitive operations
// ❌ Bad - Client-side API call with secret
const response = await fetch('/api/data', {
  headers: { 'Authorization': `Bearer ${process.env.REACT_APP_SECRET_KEY}` }
});

// ✅ Good - Server handles secrets
const response = await fetch('/api/data'); // Server adds auth
```

---

### Content Security Policy

```html
<!-- index.html -->
<meta http-equiv="Content-Security-Policy" 
      content="default-src 'self';
               script-src 'self' 'unsafe-inline' https://cdn.example.com;
               style-src 'self' 'unsafe-inline';
               img-src 'self' data: https://images.example.com;
               connect-src 'self' https://api.example.com;
               font-src 'self' https://fonts.googleapis.com;">
```

---

### HTTPS and Security Headers

```nginx
# nginx.conf
server {
    listen 443 ssl http2;
    server_name your-domain.com;
    
    ssl_certificate /path/to/cert.pem;
    ssl_certificate_key /path/to/key.pem;
    
    # Security headers
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-XSS-Protection "1; mode=block" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header Referrer-Policy "no-referrer-when-downgrade" always;
    add_header Content-Security-Policy "default-src 'self' http: https: data: blob: 'unsafe-inline'" always;
    
    location / {
        try_files $uri $uri/ /index.html;
    }
}

# HTTP to HTTPS redirect
server {
    listen 80;
    server_name your-domain.com;
    return 301 https://$server_name$request_uri;
}
```

---

### Dependency Security

```bash
# Audit dependencies
npm audit

# Fix vulnerabilities
npm audit fix

# Automated security scanning
npm install --save-dev audit-ci

# package.json
{
  "scripts": {
    "audit-ci": "audit-ci --moderate"
  }
}
```

---

## Scaling Strategies

### CDN Configuration

```yaml
# CloudFront distribution
Resources:
  MyDistribution:
    Type: AWS::CloudFront::Distribution
    Properties:
      DistributionConfig:
        Origins:
          - DomainName: my-bucket.s3.amazonaws.com
            Id: S3-my-bucket
            S3OriginConfig:
              OriginAccessIdentity: origin-access-identity/cloudfront/E1234567890
        DefaultCacheBehavior:
          TargetOriginId: S3-my-bucket
          ViewerProtocolPolicy: redirect-to-https
          CachePolicyId: 4135ea2d-6df8-44a3-9df3-4b5a84be39ad # Managed-CachingOptimized
        Enabled: true
        HttpVersion: http2
        PriceClass: PriceClass_100
```

---

### Load Balancing

```yaml
# Application Load Balancer
Resources:
  LoadBalancer:
    Type: AWS::ElasticLoadBalancingV2::LoadBalancer
    Properties:
      Scheme: internet-facing
      Type: application
      Subnets:
        - subnet-12345
        - subnet-67890
      SecurityGroups:
        - sg-12345
      
  TargetGroup:
    Type: AWS::ElasticLoadBalancingV2::TargetGroup
    Properties:
      TargetType: ip
      Port: 80
      Protocol: HTTP
      VpcId: vpc-12345
      HealthCheckPath: /
      HealthCheckIntervalSeconds: 30
      HealthCheckTimeoutSeconds: 5
      HealthyThresholdCount: 2
      UnhealthyThresholdCount: 2
```

---

### Auto Scaling

```yaml
# ECS Auto Scaling
Resources:
  TaskDefinition:
    Type: AWS::ECS::TaskDefinition
    Properties:
      Family: my-app
      Cpu: 256
      Memory: 512
      NetworkMode: awsvpc
      RequiresCompatibilities:
        - FARGATE
      ExecutionRoleArn: arn:aws:iam::123456789012:role/ecsTaskExecutionRole
      ContainerDefinitions:
        - Name: my-app
          Image: 123456789012.dkr.ecr.us-west-2.amazonaws.com/my-app:latest
          PortMappings:
            - ContainerPort: 80
          Memory: 512
          Cpu: 256
  
  Service:
    Type: AWS::ECS::Service
    Properties:
      ServiceName: my-app-service
      Cluster: my-cluster
      TaskDefinition: !Ref TaskDefinition
      DesiredCount: 2
      LaunchType: FARGATE
      NetworkConfiguration:
        AwsvpcConfiguration:
          Subnets:
            - subnet-12345
            - subnet-67890
          SecurityGroups:
            - sg-12345
          AssignPublicIp: ENABLED
```

---

### Database Scaling

```tsx
// Connection pooling
import { Pool } from 'pg';

const pool = new Pool({
  user: process.env.DB_USER,
  host: process.env.DB_HOST,
  database: process.env.DB_NAME,
  password: process.env.DB_PASSWORD,
  port: 5432,
  max: 20, // Maximum number of connections
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
});

// Read replicas for scaling reads
const readPool = new Pool({
  host: process.env.DB_READ_REPLICA_HOST,
  // ... other config
});

// Route read queries to replicas
async function query(sql, params, useReadReplica = false) {
  const poolToUse = useReadReplica ? readPool : pool;
  const client = await poolToUse.connect();
  
  try {
    const result = await client.query(sql, params);
    return result.rows;
  } finally {
    client.release();
  }
}
```

---

## Interview Questions

### Mid Level

**Q: What are the key steps to optimize a React application for production deployment?**

✅ **Strong Answer**:
"Production optimization involves multiple layers:

**1. Build Optimization:**

```tsx
// Code splitting
const Home = lazy(() => import('./pages/Home'));
const About = lazy(() => import('./pages/About'));

// Tree shaking
import { debounce } from 'lodash-es'; // ✅ Specific import
import _ from 'lodash'; // ❌ Entire library

// Bundle analysis
npm run analyze // webpack-bundle-analyzer
```

**2. Asset Optimization:**

```tsx
// Image optimization (Next.js)
<Image
  src="/hero.jpg"
  alt="Hero"
  width={1200}
  height={600}
  priority
/>

// Font optimization
// Use font-display: swap
@import url('https://fonts.googleapis.com/css2?family=Inter&display=swap');
```

**3. Environment Configuration:**

```tsx
// .env.production
REACT_APP_API_URL=https://api.example.com
REACT_APP_ENV=production

// config.js
const config = {
  apiUrl: process.env.REACT_APP_API_URL,
  isProduction: process.env.REACT_APP_ENV === 'production'
};
```

**4. Performance Monitoring:**

```tsx
// Web vitals
import { getCLS, getFID, getLCP } from 'web-vitals';

getCLS(metric => sendToAnalytics(metric));
getFID(metric => sendToAnalytics(metric));
getLCP(metric => sendToAnalytics(metric));
```

**5. Security:**

```tsx
// CSP headers
<meta http-equiv="Content-Security-Policy" 
      content="default-src 'self'; script-src 'self' 'unsafe-inline'">

// HTTPS only
server {
    listen 443 ssl;
    # SSL config
}
```

**6. Deployment Strategy:**

```yaml
# CI/CD pipeline
jobs:
  test:
    - npm run test:ci
    - npm run lint
  
  build:
    - npm run build
    - upload artifacts
  
  deploy:
    - deploy to production
```

**Key metrics to track:**
- Bundle size: < 200KB gzipped
- First Contentful Paint: < 1.8s
- Largest Contentful Paint: < 2.5s
- Cumulative Layout Shift: < 0.1

This ensures fast, secure, and maintainable production deployments."

---

### Senior Level

**Q: Design a complete deployment strategy for a high-traffic React application serving 1M+ users. Include CI/CD, scaling, monitoring, and disaster recovery.**

✅ **Strong Answer**:
"For high-traffic applications, I'd design a comprehensive strategy:

**1. Multi-Environment Setup:**

```yaml
# Environments
environments:
  - development: Local testing
  - staging: Pre-production testing
  - production: Live traffic
  - disaster-recovery: Backup environment

# Environment-specific configs
config/
  development.yml
  staging.yml
  production.yml
  disaster-recovery.yml
```

**2. CI/CD Pipeline:**

```yaml
# GitHub Actions workflow
name: Production Deployment

on:
  push:
    branches: [main]

jobs:
  # Quality gates
  quality:
    runs-on: ubuntu-latest
    steps:
      - name: Unit tests
        run: npm run test:ci -- --coverage
      
      - name: E2E tests
        run: npm run test:e2e
      
      - name: Security audit
        run: npm audit --audit-level high
      
      - name: Bundle analysis
        run: npm run analyze
      
      - name: Performance budget
        run: npm run check-bundle-size

  # Build and deploy
  deploy:
    needs: quality
    runs-on: ubuntu-latest
    strategy:
      matrix:
        environment: [staging, production]
    
    steps:
      - name: Build
        run: npm run build:${{ matrix.environment }}
      
      - name: Deploy to ${{ matrix.environment }}
        run: npm run deploy:${{ matrix.environment }}
      
      - name: Run smoke tests
        run: npm run test:smoke:${{ matrix.environment }}
      
      - name: Health check
        run: npm run health-check:${{ matrix.environment }}
```

**3. Infrastructure Architecture:**

```yaml
# AWS infrastructure
Resources:
  # CDN Layer
  CloudFrontDistribution:
    Type: AWS::CloudFront::Distribution
    Properties:
      DistributionConfig:
        Origins:
          - DomainName: !Sub "${LoadBalancer}.elb.amazonaws.com"
            Id: ALB
            CustomOriginConfig:
              HTTPPort: 80
              HTTPSPort: 443
              OriginProtocolPolicy: https-only
        DefaultCacheBehavior:
          TargetOriginId: ALB
          ViewerProtocolPolicy: redirect-to-https
          CachePolicyId: 4135ea2d-6df8-44a3-9df3-4b5a84be39ad
        Enabled: true
        PriceClass: PriceClass_All

  # Load Balancer Layer
  ApplicationLoadBalancer:
    Type: AWS::ElasticLoadBalancingV2::LoadBalancer
    Properties:
      Scheme: internet-facing
      Type: application
      Subnets: [!Ref PublicSubnet1, !Ref PublicSubnet2]
      SecurityGroups: [!Ref ALBSecurityGroup]

  # Auto Scaling Group
  AutoScalingGroup:
    Type: AWS::AutoScaling::AutoScalingGroup
    Properties:
      VPCZoneIdentifier: [!Ref PrivateSubnet1, !Ref PrivateSubnet2]
      LaunchTemplate:
        LaunchTemplateId: !Ref LaunchTemplate
        Version: !GetAtt LaunchTemplate.LatestVersionNumber
      MinSize: 3
      MaxSize: 20
      DesiredCapacity: 5
      TargetGroupARNs:
        - !Ref TargetGroup

  # Database Layer
  RDSInstance:
    Type: AWS::RDS::DBInstance
    Properties:
      DBInstanceClass: db.r5.large
      Engine: postgres
      MultiAZ: true
      StorageType: gp2
      AllocatedStorage: 500
      StorageEncrypted: true
      BackupRetentionPeriod: 7
      DeletionProtection: true
```

**4. Container Orchestration:**

```dockerfile
# Multi-stage Dockerfile
FROM node:18-alpine as builder

WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production && npm cache clean --force

COPY . .
RUN npm run build

FROM nginx:alpine
COPY --from=builder /app/build /usr/share/nginx/html
COPY nginx.conf /etc/nginx/nginx.conf

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD curl -f http://localhost/ || exit 1
```

```yaml
# Kubernetes deployment
apiVersion: apps/v1
kind: Deployment
metadata:
  name: react-app
spec:
  replicas: 5
  selector:
    matchLabels:
      app: react-app
  template:
    metadata:
      labels:
        app: react-app
    spec:
      containers:
      - name: react-app
        image: my-registry/react-app:latest
        ports:
        - containerPort: 80
        resources:
          requests:
            memory: "128Mi"
            cpu: "100m"
          limits:
            memory: "256Mi"
            cpu: "200m"
        livenessProbe:
          httpGet:
            path: /
            port: 80
          initialDelaySeconds: 30
          periodSeconds: 10
        readinessProbe:
          httpGet:
            path: /
            port: 80
          initialDelaySeconds: 5
          periodSeconds: 5
```

**5. Monitoring and Observability:**

```tsx
// Comprehensive monitoring setup
import * as Sentry from '@sentry/react';
import { BrowserTracing } from '@sentry/tracing';

// Error tracking
Sentry.init({
  dsn: process.env.REACT_APP_SENTRY_DSN,
  environment: process.env.REACT_APP_ENV,
  tracesSampleRate: 0.1,
  integrations: [new BrowserTracing()]
});

// Performance monitoring
import { getCLS, getFID, getFCP, getLCP, getTTFB } from 'web-vitals';

const vitals = {
  CLS: getCLS,
  FID: getFID,
  FCP: getFCP,
  LCP: getLCP,
  TTFB: getTTFB
};

Object.entries(vitals).forEach(([name, getMetric]) => {
  getMetric(metric => {
    // Send to multiple monitoring services
    sendToSentry(name, metric);
    sendToDataDog(name, metric);
    sendToCustomDashboard(name, metric);
    
    // Alert on poor performance
    if (metric.value > getThreshold(name)) {
      sendAlert(name, metric.value);
    }
  });
});

// Custom business metrics
class BusinessMetrics {
  trackUserAction(action, properties) {
    // Track user interactions
    analytics.track(action, properties);
    
    // Track performance impact
    const start = performance.now();
    
    return () => {
      const duration = performance.now() - start;
      this.recordActionDuration(action, duration);
    };
  }
  
  recordActionDuration(action, duration) {
    if (duration > 1000) {
      // Slow action detected
      this.sendSlowActionAlert(action, duration);
    }
    
    // Send to monitoring
    this.sendMetric('action_duration', { action, duration });
  }
}
```

**6. Scaling Strategy:**

```yaml
# Auto Scaling policies
AutoScalingPolicy:
  Type: AWS::AutoScaling::ScalingPolicy
  Properties:
    AutoScalingGroupName: !Ref AutoScalingGroup
    PolicyType: TargetTrackingScaling
    TargetTrackingConfiguration:
      PredefinedMetricSpecification:
        PredefinedMetricType: ASGAverageCPUUtilization
      TargetValue: 70
      ScaleOutCooldown: 300
      ScaleInCooldown: 300

# Database scaling
ReadReplica:
  Type: AWS::RDS::DBInstance
  Properties:
    SourceDBInstanceIdentifier: !Ref RDSInstance
    DBInstanceClass: db.r5.large
    PubliclyAccessible: false

# Redis for caching
ElastiCache:
  Type: AWS::ElastiCache::CacheCluster
  Properties:
    CacheNodeType: cache.r5.large
    NumCacheNodes: 3
    Engine: redis
    AutomaticFailoverEnabled: true
    MultiAZEnabled: true
```

**7. Disaster Recovery:**

```yaml
# Multi-region setup
PrimaryRegion: us-east-1
BackupRegion: us-west-2

# Database replication
CrossRegionReplication:
  Type: AWS::RDS::GlobalCluster
  Properties:
    DeletionProtection: true

# Route 53 failover
HealthCheck:
  Type: AWS::Route53::HealthCheck
  Properties:
    FailureThreshold: 3
    IPAddress: !Ref PrimaryLoadBalancerIP
    Port: 80
    Type: HTTP
    ResourcePath: /health
    FullyQualifiedDomainName: !Sub "${PrimaryDomain}"

FailoverRecord:
  Type: AWS::Route53::RecordSet
  Properties:
    HostedZoneName: my-domain.com.
    Name: my-domain.com.
    Type: A
    SetIdentifier: primary
    AliasTarget:
      DNSName: !GetAtt PrimaryDistribution.DomainName
      HostedZoneId: Z2FDTNDATAQYW2
    HealthCheckId: !Ref HealthCheck
    Failover: PRIMARY
```

**8. Security Hardening:**

```yaml
# Security groups
ALBSecurityGroup:
  Type: AWS::EC2::SecurityGroup
  Properties:
    GroupDescription: ALB security group
    SecurityGroupIngress:
      - IpProtocol: tcp
        FromPort: 80
        ToPort: 80
        CidrIp: 0.0.0.0/0
      - IpProtocol: tcp
        FromPort: 443
        ToPort: 443
        CidrIp: 0.0.0.0/0

# WAF for DDoS protection
WebACL:
  Type: AWS::WAFv2::WebACL
  Properties:
    Name: react-app-waf
    Scope: CLOUDFRONT
    DefaultAction:
      Allow: {}
    Rules:
      - Name: RateLimitRule
        Priority: 1
        Statement:
          RateBasedStatement:
            Limit: 5000
            AggregateKeyType: IP
        Action:
          Block: {}
```

**9. Cost Optimization:**

```yaml
# Scheduled scaling
ScheduledAction:
  Type: AWS::AutoScaling::ScheduledAction
  Properties:
    AutoScalingGroupName: !Ref AutoScalingGroup
    MaxSize: 20
    MinSize: 10
    DesiredCapacity: 15
    Recurrence: "0 8 * * *" # Scale up at 8 AM
    StartTime: "2024-01-01T08:00:00Z"

# Instance types
LaunchTemplate:
  Type: AWS::EC2::LaunchTemplate
  Properties:
    LaunchTemplateData:
      InstanceType: t4g.large # ARM instances cheaper
      UserData:
        Fn::Base64: |
          #!/bin/bash
          # Optimize for cost
          echo 'net.ipv4.tcp_tw_reuse = 1' >> /etc/sysctl.conf
```

**10. Monitoring Dashboard:**

```tsx
// Real-time dashboard
const Dashboard = () => {
  const [metrics, setMetrics] = useState({
    requests: 0,
    errors: 0,
    latency: 0,
    cpu: 0,
    memory: 0
  });
  
  useEffect(() => {
    const ws = new WebSocket('wss://monitoring.example.com');
    
    ws.onmessage = (event) => {
      const data = JSON.parse(event.data);
      setMetrics(prev => ({ ...prev, ...data }));
    };
    
    return () => ws.close();
  }, []);
  
  return (
    <div>
      <MetricCard title="Requests/sec" value={metrics.requests} />
      <MetricCard title="Error Rate" value={`${metrics.errors}%`} />
      <MetricCard title="Latency" value={`${metrics.latency}ms`} />
      <MetricCard title="CPU Usage" value={`${metrics.cpu}%`} />
      <MetricCard title="Memory Usage" value={`${metrics.memory}%`} />
    </div>
  );
};
```

**Key Performance Indicators:**
- Availability: 99.99% uptime
- Response time: < 200ms p95
- Error rate: < 0.1%
- Scalability: Handle 10x traffic spikes
- Recovery time: < 5 minutes

This comprehensive strategy ensures reliability, scalability, and maintainability for high-traffic applications."

---

## Summary

✅ **Build Optimization** - Code splitting, tree shaking, bundle analysis  
✅ **Environment Configuration** - Multi-env setup, security  
✅ **Deployment Platforms** - Vercel, Netlify, AWS, Docker  
✅ **CI/CD** - Automated testing, building, deployment  
✅ **Performance Monitoring** - Web vitals, Sentry, custom tracking  
✅ **Security** - HTTPS, CSP, dependency audits  
✅ **Scaling** - CDN, load balancing, auto-scaling, database scaling  

---

## Next Chapter

Continue to [Chapter 46: Project Structure & Organization](../11-architecture/46-project-structure.md)

---

**Chapter 45 Complete** ✅  
You now understand production build and deployment at a production engineer level.
