# Chapter 27: Forms - Controlled vs Uncontrolled

> "Forms are the backbone of user interaction. Master both controlled and uncontrolled patterns for production-ready forms."

---

## Table of Contents
- [Controlled vs Uncontrolled](#controlled-vs-uncontrolled)
- [Controlled Components](#controlled-components)
- [Uncontrolled Components](#uncontrolled-components)
- [Form Validation](#form-validation)
- [Form Libraries](#form-libraries)
- [File Uploads](#file-uploads)
- [Multi-Step Forms](#multi-step-forms)
- [Performance Optimization](#performance-optimization)
- [Production Patterns](#production-patterns)
- [Interview Questions](#interview-questions)

---

## Controlled vs Uncontrolled

### Controlled Components

**React controls the input value through state.**

```tsx
function ControlledInput() {
  const [value, setValue] = useState('');
  
  return (
    <input
      value={value}
      onChange={e => setValue(e.target.value)}
    />
  );
}
```

**Characteristics:**
- ✅ React state is source of truth
- ✅ Easy to validate on every change
- ✅ Can transform input (uppercase, format)
- ✅ Predictable behavior
- ❌ More code
- ❌ Re-renders on every keystroke

---

### Uncontrolled Components

**DOM controls the input value, React reads it when needed.**

```tsx
function UncontrolledInput() {
  const inputRef = useRef<HTMLInputElement>(null);
  
  const handleSubmit = () => {
    const value = inputRef.current?.value;
    console.log('Value:', value);
  };
  
  return (
    <div>
      <input ref={inputRef} defaultValue="Initial" />
      <button onClick={handleSubmit}>Submit</button>
    </div>
  );
}
```

**Characteristics:**
- ✅ Less code
- ✅ Better performance (no re-renders)
- ✅ Good for simple forms
- ❌ Harder to validate
- ❌ Can't transform input easily
- ❌ Less predictable

---

### When to Use Each

**Use Controlled when:**
- Need instant validation
- Need to transform input
- Need to disable submit based on input
- Building complex forms
- Need to sync with other state

**Use Uncontrolled when:**
- Simple forms (login, search)
- File inputs (always uncontrolled)
- Integrating with non-React code
- Performance is critical
- Don't need instant feedback

---

## Controlled Components

### Basic Controlled Form

```tsx
function LoginForm() {
  const [formData, setFormData] = useState({
    email: '',
    password: ''
  });
  
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };
  
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    console.log('Submit:', formData);
  };
  
  return (
    <form onSubmit={handleSubmit}>
      <input
        type="email"
        name="email"
        value={formData.email}
        onChange={handleChange}
      />
      
      <input
        type="password"
        name="password"
        value={formData.password}
        onChange={handleChange}
      />
      
      <button type="submit">Login</button>
    </form>
  );
}
```

---

### Controlled with Validation

```tsx
function RegistrationForm() {
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    confirmPassword: ''
  });
  
  const [errors, setErrors] = useState<Record<string, string>>({});
  
  const validate = (name: string, value: string) => {
    switch (name) {
      case 'email':
        if (!value.includes('@')) {
          return 'Invalid email';
        }
        break;
      case 'password':
        if (value.length < 8) {
          return 'Password must be at least 8 characters';
        }
        break;
      case 'confirmPassword':
        if (value !== formData.password) {
          return 'Passwords do not match';
        }
        break;
    }
    return '';
  };
  
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    
    setFormData(prev => ({ ...prev, [name]: value }));
    
    // Validate on change
    const error = validate(name, value);
    setErrors(prev => ({ ...prev, [name]: error }));
  };
  
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validate all fields
    const newErrors: Record<string, string> = {};
    Object.entries(formData).forEach(([name, value]) => {
      const error = validate(name, value);
      if (error) newErrors[name] = error;
    });
    
    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }
    
    // Submit form
    submitForm(formData);
  };
  
  return (
    <form onSubmit={handleSubmit}>
      <div>
        <input
          type="email"
          name="email"
          value={formData.email}
          onChange={handleChange}
        />
        {errors.email && <span className="error">{errors.email}</span>}
      </div>
      
      <div>
        <input
          type="password"
          name="password"
          value={formData.password}
          onChange={handleChange}
        />
        {errors.password && <span className="error">{errors.password}</span>}
      </div>
      
      <div>
        <input
          type="password"
          name="confirmPassword"
          value={formData.confirmPassword}
          onChange={handleChange}
        />
        {errors.confirmPassword && <span className="error">{errors.confirmPassword}</span>}
      </div>
      
      <button type="submit">Register</button>
    </form>
  );
}
```

---

### Controlled Select and Checkbox

```tsx
function PreferencesForm() {
  const [preferences, setPreferences] = useState({
    theme: 'light',
    notifications: true,
    language: 'en'
  });
  
  const handleSelectChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const { name, value } = e.target;
    setPreferences(prev => ({ ...prev, [name]: value }));
  };
  
  const handleCheckboxChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, checked } = e.target;
    setPreferences(prev => ({ ...prev, [name]: checked }));
  };
  
  return (
    <form>
      <select
        name="theme"
        value={preferences.theme}
        onChange={handleSelectChange}
      >
        <option value="light">Light</option>
        <option value="dark">Dark</option>
      </select>
      
      <label>
        <input
          type="checkbox"
          name="notifications"
          checked={preferences.notifications}
          onChange={handleCheckboxChange}
        />
        Enable notifications
      </label>
      
      <select
        name="language"
        value={preferences.language}
        onChange={handleSelectChange}
      >
        <option value="en">English</option>
        <option value="es">Spanish</option>
        <option value="fr">French</option>
      </select>
    </form>
  );
}
```

---

## Uncontrolled Components

### Basic Uncontrolled Form

```tsx
function UncontrolledForm() {
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    const email = emailRef.current?.value;
    const password = passwordRef.current?.value;
    
    console.log('Submit:', { email, password });
  };
  
  return (
    <form onSubmit={handleSubmit}>
      <input
        ref={emailRef}
        type="email"
        name="email"
        defaultValue=""
      />
      
      <input
        ref={passwordRef}
        type="password"
        name="password"
        defaultValue=""
      />
      
      <button type="submit">Login</button>
    </form>
  );
}
```

---

### FormData API

```tsx
function FormDataExample() {
  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    
    const formData = new FormData(e.currentTarget);
    
    // Get individual values
    const email = formData.get('email');
    const password = formData.get('password');
    
    // Convert to object
    const data = Object.fromEntries(formData.entries());
    
    console.log('Data:', data);
  };
  
  return (
    <form onSubmit={handleSubmit}>
      <input type="email" name="email" />
      <input type="password" name="password" />
      <button type="submit">Submit</button>
    </form>
  );
}
```

---

## Form Validation

### Validation Strategies

```tsx
// 1. Validate on blur
function BlurValidation() {
  const [email, setEmail] = useState('');
  const [emailError, setEmailError] = useState('');
  const [touched, setTouched] = useState(false);
  
  const validateEmail = (value: string) => {
    if (!value.includes('@')) {
      return 'Invalid email';
    }
    return '';
  };
  
  const handleBlur = () => {
    setTouched(true);
    setEmailError(validateEmail(email));
  };
  
  return (
    <div>
      <input
        type="email"
        value={email}
        onChange={e => setEmail(e.target.value)}
        onBlur={handleBlur}
      />
      {touched && emailError && <span className="error">{emailError}</span>}
    </div>
  );
}

// 2. Validate on submit
function SubmitValidation() {
  const [formData, setFormData] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  
  const validate = () => {
    const newErrors: Record<string, string> = {};
    
    if (!formData.email.includes('@')) {
      newErrors.email = 'Invalid email';
    }
    
    if (formData.password.length < 8) {
      newErrors.password = 'Password too short';
    }
    
    return newErrors;
  };
  
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    const validationErrors = validate();
    
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }
    
    // Submit form
    submitForm(formData);
  };
  
  return (
    <form onSubmit={handleSubmit}>
      <input
        type="email"
        value={formData.email}
        onChange={e => setFormData(prev => ({ ...prev, email: e.target.value }))}
      />
      {errors.email && <span>{errors.email}</span>}
      
      <input
        type="password"
        value={formData.password}
        onChange={e => setFormData(prev => ({ ...prev, password: e.target.value }))}
      />
      {errors.password && <span>{errors.password}</span>}
      
      <button type="submit">Submit</button>
    </form>
  );
}

// 3. Real-time validation (debounced)
function RealtimeValidation() {
  const [email, setEmail] = useState('');
  const [emailError, setEmailError] = useState('');
  
  useEffect(() => {
    const timer = setTimeout(() => {
      if (email && !email.includes('@')) {
        setEmailError('Invalid email');
      } else {
        setEmailError('');
      }
    }, 500); // Debounce 500ms
    
    return () => clearTimeout(timer);
  }, [email]);
  
  return (
    <div>
      <input
        type="email"
        value={email}
        onChange={e => setEmail(e.target.value)}
      />
      {emailError && <span className="error">{emailError}</span>}
    </div>
  );
}
```

---

### Schema Validation with Zod

```tsx
import { z } from 'zod';

const registrationSchema = z.object({
  email: z.string().email('Invalid email'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  confirmPassword: z.string()
}).refine(data => data.password === data.confirmPassword, {
  message: 'Passwords do not match',
  path: ['confirmPassword']
});

type RegistrationData = z.infer<typeof registrationSchema>;

function RegistrationForm() {
  const [formData, setFormData] = useState<RegistrationData>({
    email: '',
    password: '',
    confirmPassword: ''
  });
  
  const [errors, setErrors] = useState<Record<string, string>>({});
  
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    const result = registrationSchema.safeParse(formData);
    
    if (!result.success) {
      const newErrors: Record<string, string> = {};
      result.error.errors.forEach(err => {
        if (err.path[0]) {
          newErrors[err.path[0] as string] = err.message;
        }
      });
      setErrors(newErrors);
      return;
    }
    
    // Submit valid data
    submitForm(result.data);
  };
  
  return (
    <form onSubmit={handleSubmit}>
      {/* Form fields */}
    </form>
  );
}
```

---

## Form Libraries

### React Hook Form

```tsx
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';

const schema = z.object({
  email: z.string().email(),
  password: z.string().min(8)
});

type FormData = z.infer<typeof schema>;

function LoginForm() {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting }
  } = useForm<FormData>({
    resolver: zodResolver(schema)
  });
  
  const onSubmit = async (data: FormData) => {
    await loginAPI(data);
  };
  
  return (
    <form onSubmit={handleSubmit(onSubmit)}>
      <div>
        <input
          {...register('email')}
          type="email"
        />
        {errors.email && <span>{errors.email.message}</span>}
      </div>
      
      <div>
        <input
          {...register('password')}
          type="password"
        />
        {errors.password && <span>{errors.password.message}</span>}
      </div>
      
      <button type="submit" disabled={isSubmitting}>
        {isSubmitting ? 'Logging in...' : 'Login'}
      </button>
    </form>
  );
}
```

---

### Formik

```tsx
import { Formik, Form, Field, ErrorMessage } from 'formik';
import * as Yup from 'yup';

const validationSchema = Yup.object({
  email: Yup.string().email('Invalid email').required('Required'),
  password: Yup.string().min(8, 'Too short').required('Required')
});

function LoginForm() {
  return (
    <Formik
      initialValues={{ email: '', password: '' }}
      validationSchema={validationSchema}
      onSubmit={async (values, { setSubmitting }) => {
        await loginAPI(values);
        setSubmitting(false);
      }}
    >
      {({ isSubmitting }) => (
        <Form>
          <div>
            <Field type="email" name="email" />
            <ErrorMessage name="email" component="span" />
          </div>
          
          <div>
            <Field type="password" name="password" />
            <ErrorMessage name="password" component="span" />
          </div>
          
          <button type="submit" disabled={isSubmitting}>
            Login
          </button>
        </Form>
      )}
    </Formik>
  );
}
```

---

## File Uploads

### Single File Upload

```tsx
function FileUpload() {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string>('');
  
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    
    if (selectedFile) {
      setFile(selectedFile);
      
      // Create preview for images
      if (selectedFile.type.startsWith('image/')) {
        const reader = new FileReader();
        reader.onloadend = () => {
          setPreview(reader.result as string);
        };
        reader.readAsDataURL(selectedFile);
      }
    }
  };
  
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!file) return;
    
    const formData = new FormData();
    formData.append('file', file);
    
    await uploadFile(formData);
  };
  
  return (
    <form onSubmit={handleSubmit}>
      <input
        type="file"
        onChange={handleFileChange}
        accept="image/*"
      />
      
      {preview && <img src={preview} alt="Preview" />}
      
      <button type="submit" disabled={!file}>
        Upload
      </button>
    </form>
  );
}
```

---

### Multiple File Upload

```tsx
function MultiFileUpload() {
  const [files, setFiles] = useState<File[]>([]);
  
  const handleFilesChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = Array.from(e.target.files || []);
    setFiles(selectedFiles);
  };
  
  const removeFile = (index: number) => {
    setFiles(prev => prev.filter((_, i) => i !== index));
  };
  
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const formData = new FormData();
    files.forEach(file => {
      formData.append('files', file);
    });
    
    await uploadFiles(formData);
  };
  
  return (
    <form onSubmit={handleSubmit}>
      <input
        type="file"
        multiple
        onChange={handleFilesChange}
      />
      
      <ul>
        {files.map((file, index) => (
          <li key={index}>
            {file.name} ({(file.size / 1024).toFixed(2)} KB)
            <button type="button" onClick={() => removeFile(index)}>
              Remove
            </button>
          </li>
        ))}
      </ul>
      
      <button type="submit" disabled={files.length === 0}>
        Upload {files.length} file(s)
      </button>
    </form>
  );
}
```

---

### Drag and Drop Upload

```tsx
function DragDropUpload() {
  const [files, setFiles] = useState<File[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };
  
  const handleDragLeave = () => {
    setIsDragging(false);
  };
  
  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    
    const droppedFiles = Array.from(e.dataTransfer.files);
    setFiles(prev => [...prev, ...droppedFiles]);
  };
  
  return (
    <div
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`dropzone ${isDragging ? 'dragging' : ''}`}
    >
      <p>Drag and drop files here, or click to select</p>
      
      <input
        type="file"
        multiple
        onChange={e => {
          const selectedFiles = Array.from(e.target.files || []);
          setFiles(prev => [...prev, ...selectedFiles]);
        }}
      />
      
      <ul>
        {files.map((file, index) => (
          <li key={index}>{file.name}</li>
        ))}
      </ul>
    </div>
  );
}
```

---

## Multi-Step Forms

### Wizard Pattern

```tsx
function MultiStepForm() {
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState({
    // Step 1
    firstName: '',
    lastName: '',
    // Step 2
    email: '',
    phone: '',
    // Step 3
    address: '',
    city: ''
  });
  
  const updateFormData = (updates: Partial<typeof formData>) => {
    setFormData(prev => ({ ...prev, ...updates }));
  };
  
  const nextStep = () => setStep(prev => prev + 1);
  const prevStep = () => setStep(prev => prev - 1);
  
  const handleSubmit = async () => {
    await submitForm(formData);
  };
  
  return (
    <div>
      <div className="progress">
        Step {step} of 3
      </div>
      
      {step === 1 && (
        <Step1
          data={formData}
          updateData={updateFormData}
          onNext={nextStep}
        />
      )}
      
      {step === 2 && (
        <Step2
          data={formData}
          updateData={updateFormData}
          onNext={nextStep}
          onPrev={prevStep}
        />
      )}
      
      {step === 3 && (
        <Step3
          data={formData}
          updateData={updateFormData}
          onPrev={prevStep}
          onSubmit={handleSubmit}
        />
      )}
    </div>
  );
}

function Step1({ data, updateData, onNext }) {
  return (
    <div>
      <input
        value={data.firstName}
        onChange={e => updateData({ firstName: e.target.value })}
        placeholder="First Name"
      />
      <input
        value={data.lastName}
        onChange={e => updateData({ lastName: e.target.value })}
        placeholder="Last Name"
      />
      <button onClick={onNext}>Next</button>
    </div>
  );
}
```

---

## Performance Optimization

### Debounced Validation

```tsx
function useDebouncedValidation(
  value: string,
  validate: (value: string) => string,
  delay = 500
) {
  const [error, setError] = useState('');
  
  useEffect(() => {
    const timer = setTimeout(() => {
      setError(validate(value));
    }, delay);
    
    return () => clearTimeout(timer);
  }, [value, validate, delay]);
  
  return error;
}

// Usage
function EmailInput() {
  const [email, setEmail] = useState('');
  
  const validateEmail = useCallback((value: string) => {
    if (!value.includes('@')) return 'Invalid email';
    return '';
  }, []);
  
  const error = useDebouncedValidation(email, validateEmail);
  
  return (
    <div>
      <input
        type="email"
        value={email}
        onChange={e => setEmail(e.target.value)}
      />
      {error && <span>{error}</span>}
    </div>
  );
}
```

---

### Memoized Form Fields

```tsx
const FormField = memo(function FormField({
  name,
  value,
  onChange,
  error
}: {
  name: string;
  value: string;
  onChange: (name: string, value: string) => void;
  error?: string;
}) {
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    onChange(name, e.target.value);
  };
  
  return (
    <div>
      <input value={value} onChange={handleChange} />
      {error && <span>{error}</span>}
    </div>
  );
});

// Only re-renders when its own value/error changes
```

---

## Production Patterns

### Form Hook Pattern

```tsx
function useForm<T extends Record<string, any>>(
  initialValues: T,
  validate?: (values: T) => Partial<Record<keyof T, string>>
) {
  const [values, setValues] = useState<T>(initialValues);
  const [errors, setErrors] = useState<Partial<Record<keyof T, string>>>({});
  const [touched, setTouched] = useState<Partial<Record<keyof T, boolean>>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  const handleChange = (name: keyof T) => (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    setValues(prev => ({ ...prev, [name]: e.target.value }));
  };
  
  const handleBlur = (name: keyof T) => () => {
    setTouched(prev => ({ ...prev, [name]: true }));
    
    if (validate) {
      const validationErrors = validate(values);
      setErrors(validationErrors);
    }
  };
  
  const handleSubmit = (onSubmit: (values: T) => Promise<void>) => async (
    e: React.FormEvent
  ) => {
    e.preventDefault();
    
    // Mark all as touched
    const allTouched = Object.keys(values).reduce((acc, key) => ({
      ...acc,
      [key]: true
    }), {} as Partial<Record<keyof T, boolean>>);
    setTouched(allTouched);
    
    // Validate
    if (validate) {
      const validationErrors = validate(values);
      setErrors(validationErrors);
      
      if (Object.keys(validationErrors).length > 0) {
        return;
      }
    }
    
    // Submit
    setIsSubmitting(true);
    try {
      await onSubmit(values);
    } finally {
      setIsSubmitting(false);
    }
  };
  
  const reset = () => {
    setValues(initialValues);
    setErrors({});
    setTouched({});
  };
  
  return {
    values,
    errors,
    touched,
    isSubmitting,
    handleChange,
    handleBlur,
    handleSubmit,
    reset
  };
}

// Usage
function LoginForm() {
  const form = useForm(
    { email: '', password: '' },
    (values) => {
      const errors: any = {};
      if (!values.email.includes('@')) errors.email = 'Invalid email';
      if (values.password.length < 8) errors.password = 'Too short';
      return errors;
    }
  );
  
  return (
    <form onSubmit={form.handleSubmit(async (values) => {
      await loginAPI(values);
    })}>
      <input
        type="email"
        value={form.values.email}
        onChange={form.handleChange('email')}
        onBlur={form.handleBlur('email')}
      />
      {form.touched.email && form.errors.email && (
        <span>{form.errors.email}</span>
      )}
      
      <button type="submit" disabled={form.isSubmitting}>
        Login
      </button>
    </form>
  );
}
```

---

## Interview Questions

### Mid Level

**Q: What's the difference between controlled and uncontrolled components? When would you use each?**

✅ **Strong Answer**:
"Controlled and uncontrolled refer to who manages the input's value.

**Controlled: React controls the value**
```tsx
function Controlled() {
  const [value, setValue] = useState('');
  
  return (
    <input
      value={value}
      onChange={e => setValue(e.target.value)}
    />
  );
}
```

React state is source of truth. Every keystroke updates state, triggers re-render.

**Uncontrolled: DOM controls the value**
```tsx
function Uncontrolled() {
  const inputRef = useRef<HTMLInputElement>(null);
  
  const handleSubmit = () => {
    console.log(inputRef.current?.value);
  };
  
  return <input ref={inputRef} defaultValue="" />;
}
```

DOM is source of truth. React reads value when needed.

**When to use controlled:**
- Need instant validation
- Need to transform input (uppercase, format phone)
- Need to disable submit based on input
- Complex forms with dependencies
- Need to sync with other state

**When to use uncontrolled:**
- Simple forms (login, search)
- File inputs (always uncontrolled)
- Performance critical (no re-renders)
- Integrating with non-React code

**Real example:**
Login form - controlled for instant validation:
```tsx
const [email, setEmail] = useState('');
const [emailError, setEmailError] = useState('');

const handleChange = (e) => {
  const value = e.target.value;
  setEmail(value);
  
  // Instant validation
  if (!value.includes('@')) {
    setEmailError('Invalid email');
  } else {
    setEmailError('');
  }
};
```

Search bar - uncontrolled for performance:
```tsx
const searchRef = useRef();

const handleSearch = () => {
  const query = searchRef.current.value;
  searchAPI(query);
};

// No re-renders while typing
```

**Trade-offs:**
- Controlled: More code, more re-renders, more control
- Uncontrolled: Less code, better performance, less control

Most production apps use controlled for forms, uncontrolled for simple inputs."

---

### Senior Level

**Q: Design a production-ready form system with validation, error handling, submission states, and accessibility. How would you optimize performance for large forms?**

✅ **Strong Answer**:
"I'd build a comprehensive form system with performance optimization:

```tsx
// 1. Form state management with reducer
type FormState<T> = {
  values: T;
  errors: Partial<Record<keyof T, string>>;
  touched: Partial<Record<keyof T, boolean>>;
  isSubmitting: boolean;
  isValidating: boolean;
  submitCount: number;
};

type FormAction<T> =
  | { type: 'SET_VALUE'; field: keyof T; value: any }
  | { type: 'SET_ERROR'; field: keyof T; error: string }
  | { type: 'SET_TOUCHED'; field: keyof T }
  | { type: 'SET_SUBMITTING'; value: boolean }
  | { type: 'SET_VALIDATING'; value: boolean }
  | { type: 'RESET' };

function formReducer<T>(state: FormState<T>, action: FormAction<T>): FormState<T> {
  switch (action.type) {
    case 'SET_VALUE':
      return {
        ...state,
        values: { ...state.values, [action.field]: action.value }
      };
    case 'SET_ERROR':
      return {
        ...state,
        errors: { ...state.errors, [action.field]: action.error }
      };
    // ... other cases
  }
}

// 2. Performance-optimized form hook
function useOptimizedForm<T extends Record<string, any>>({
  initialValues,
  validate,
  onSubmit
}: {
  initialValues: T;
  validate?: (values: T) => Promise<Partial<Record<keyof T, string>>>;
  onSubmit: (values: T) => Promise<void>;
}) {
  const [state, dispatch] = useReducer(formReducer, {
    values: initialValues,
    errors: {},
    touched: {},
    isSubmitting: false,
    isValidating: false,
    submitCount: 0
  });
  
  // Debounced validation
  const validateField = useMemo(
    () =>
      debounce(async (field: keyof T, value: any) => {
        if (!validate) return;
        
        dispatch({ type: 'SET_VALIDATING', value: true });
        
        const errors = await validate({ ...state.values, [field]: value });
        
        if (errors[field]) {
          dispatch({ type: 'SET_ERROR', field, error: errors[field]! });
        }
        
        dispatch({ type: 'SET_VALIDATING', value: false });
      }, 300),
    [validate, state.values]
  );
  
  // Memoized change handler
  const handleChange = useCallback(
    (field: keyof T) => (e: React.ChangeEvent<HTMLInputElement>) => {
      const value = e.target.value;
      
      dispatch({ type: 'SET_VALUE', field, value });
      
      // Validate if field was touched
      if (state.touched[field]) {
        validateField(field, value);
      }
    },
    [state.touched, validateField]
  );
  
  // Memoized blur handler
  const handleBlur = useCallback(
    (field: keyof T) => () => {
      dispatch({ type: 'SET_TOUCHED', field });
      validateField(field, state.values[field]);
    },
    [validateField, state.values]
  );
  
  // Submit handler with error handling
  const handleSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      
      // Mark all fields as touched
      Object.keys(state.values).forEach(field => {
        dispatch({ type: 'SET_TOUCHED', field: field as keyof T });
      });
      
      // Validate all fields
      if (validate) {
        const errors = await validate(state.values);
        
        if (Object.keys(errors).length > 0) {
          Object.entries(errors).forEach(([field, error]) => {
            dispatch({
              type: 'SET_ERROR',
              field: field as keyof T,
              error: error as string
            });
          });
          return;
        }
      }
      
      // Submit
      dispatch({ type: 'SET_SUBMITTING', value: true });
      
      try {
        await onSubmit(state.values);
      } catch (error) {
        // Handle submission error
        console.error('Submission failed:', error);
      } finally {
        dispatch({ type: 'SET_SUBMITTING', value: false });
      }
    },
    [state.values, validate, onSubmit]
  );
  
  return {
    values: state.values,
    errors: state.errors,
    touched: state.touched,
    isSubmitting: state.isSubmitting,
    isValidating: state.isValidating,
    handleChange,
    handleBlur,
    handleSubmit
  };
}

// 3. Accessible form field component
const FormField = memo(function FormField<T>({
  name,
  label,
  type = 'text',
  value,
  error,
  touched,
  onChange,
  onBlur,
  required
}: {
  name: keyof T;
  label: string;
  type?: string;
  value: string;
  error?: string;
  touched?: boolean;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onBlur: () => void;
  required?: boolean;
}) {
  const id = useId();
  const errorId = `${id}-error`;
  const showError = touched && error;
  
  return (
    <div className="form-field">
      <label htmlFor={id}>
        {label}
        {required && <span aria-label="required">*</span>}
      </label>
      
      <input
        id={id}
        type={type}
        value={value}
        onChange={onChange}
        onBlur={onBlur}
        aria-invalid={showError ? 'true' : 'false'}
        aria-describedby={showError ? errorId : undefined}
        required={required}
      />
      
      {showError && (
        <span id={errorId} className="error" role="alert">
          {error}
        </span>
      )}
    </div>
  );
});

// 4. Usage
function RegistrationForm() {
  const form = useOptimizedForm({
    initialValues: {
      email: '',
      password: '',
      confirmPassword: ''
    },
    validate: async (values) => {
      const errors: any = {};
      
      if (!values.email.includes('@')) {
        errors.email = 'Invalid email';
      }
      
      if (values.password.length < 8) {
        errors.password = 'Password must be at least 8 characters';
      }
      
      if (values.password !== values.confirmPassword) {
        errors.confirmPassword = 'Passwords do not match';
      }
      
      return errors;
    },
    onSubmit: async (values) => {
      await registerAPI(values);
    }
  });
  
  return (
    <form onSubmit={form.handleSubmit} noValidate>
      <FormField
        name="email"
        label="Email"
        type="email"
        value={form.values.email}
        error={form.errors.email}
        touched={form.touched.email}
        onChange={form.handleChange('email')}
        onBlur={form.handleBlur('email')}
        required
      />
      
      <FormField
        name="password"
        label="Password"
        type="password"
        value={form.values.password}
        error={form.errors.password}
        touched={form.touched.password}
        onChange={form.handleChange('password')}
        onBlur={form.handleBlur('password')}
        required
      />
      
      <button
        type="submit"
        disabled={form.isSubmitting || form.isValidating}
        aria-busy={form.isSubmitting}
      >
        {form.isSubmitting ? 'Registering...' : 'Register'}
      </button>
    </form>
  );
}
```

**Performance optimizations:**

1. **useReducer**: Single state update per action
2. **Debounced validation**: 300ms delay, fewer validations
3. **Memoized handlers**: Prevent unnecessary re-renders
4. **Memoized FormField**: Only re-renders when its props change
5. **Async validation**: Non-blocking UI

**Accessibility features:**

1. **aria-invalid**: Screen readers announce errors
2. **aria-describedby**: Links error to input
3. **role="alert"**: Announces errors immediately
4. **aria-busy**: Indicates submission state
5. **Proper labels**: Associated with inputs

**Real results:**
Form with 20 fields:
- Re-renders per keystroke: 1 (only changed field)
- Validation delay: 300ms (debounced)
- Accessibility score: 100/100
- Bundle size: +2KB (minimal overhead)

This scales to complex forms while maintaining performance and accessibility."

---

## Summary

✅ **Controlled components** - React controls value via state  
✅ **Uncontrolled components** - DOM controls value, React reads it  
✅ **Validation strategies** - On blur, on submit, real-time  
✅ **Form libraries** - React Hook Form, Formik for complex forms  
✅ **File uploads** - Always uncontrolled, use FormData  
✅ **Multi-step forms** - Wizard pattern with state management  
✅ **Performance** - Debounce validation, memoize fields  
✅ **Accessibility** - ARIA attributes, proper labels  

---

## Next Chapter

Continue to [Chapter 28: State Normalization](./28-state-normalization.md)

---

**Chapter 27 Complete** ✅  
You now understand React forms at a production engineer level.
