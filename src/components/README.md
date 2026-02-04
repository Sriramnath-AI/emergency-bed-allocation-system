# Reusable UI Components

This directory contains reusable UI components for the Hospital Management System.

## Components

### Button
A versatile button component with multiple variants, sizes, and loading states.

```tsx
import { Button } from '@/components';

// Basic usage
<Button>Click me</Button>

// With variants
<Button variant="primary">Primary</Button>
<Button variant="secondary">Secondary</Button>
<Button variant="danger">Danger</Button>
<Button variant="outline">Outline</Button>
<Button variant="ghost">Ghost</Button>

// With sizes
<Button size="sm">Small</Button>
<Button size="md">Medium</Button>
<Button size="lg">Large</Button>

// With loading state
<Button loading>Loading...</Button>

// Full width
<Button fullWidth>Full Width Button</Button>
```

### Card
A card component with glass effect support and customizable styling.

```tsx
import { Card } from '@/components';

// Basic card
<Card>
  <h3>Card Title</h3>
  <p>Card content</p>
</Card>

// Glass effect card
<Card glass>
  <p>This card has a glass effect</p>
</Card>

// With hover effect
<Card hover>
  <p>This card lifts on hover</p>
</Card>

// Custom padding and shadow
<Card padding="lg" shadow="xl">
  <p>Large padding, extra shadow</p>
</Card>
```

### Modal
A modal component with animations and keyboard/click-outside handling.

```tsx
import { Modal } from '@/components';
import { useState } from 'react';

const [isOpen, setIsOpen] = useState(false);

<Modal
  isOpen={isOpen}
  onClose={() => setIsOpen(false)}
  title="Modal Title"
  size="md"
>
  <p>Modal content goes here</p>
</Modal>

// Trigger modal
<Button onClick={() => setIsOpen(true)}>Open Modal</Button>
```

### Input
An input component with validation, icons, and various states.

```tsx
import { Input } from '@/components';

// Basic input
<Input placeholder="Enter your name" />

// With label and validation
<Input
  label="Email"
  type="email"
  validationRules={[
    { test: (value) => value.includes('@'), message: 'Must contain @' },
    { test: (value) => value.length > 5, message: 'Must be longer than 5 characters' }
  ]}
/>

// Password input with show/hide
<Input
  label="Password"
  type="password"
  helperText="Password must be at least 8 characters"
/>

// With icons
<Input
  leftIcon={<User />}
  rightIcon={<CheckCircle />}
  placeholder="Username"
/>
```

### Skeleton
Skeleton loading components for better UX during loading states.

```tsx
import { Skeleton, SkeletonCard, SkeletonList } from '@/components';

// Basic skeleton
<Skeleton width={200} height={20} />

// Text skeleton
<SkeletonText width="80%" />

// Avatar skeleton
<SkeletonAvatar />

// Button skeleton
<SkeletonButton />

// Pre-built card skeleton
<SkeletonCard />

// List skeleton
<SkeletonList count={5} />
```

### Toast
Enhanced toast notification system with consistent styling.

```tsx
import { showToast } from '@/components';

// Success toast
showToast.success('Operation completed successfully!');

// Error toast
showToast.error('Something went wrong', 'Error');

// Warning toast
showToast.warning('Please check your input', 'Warning');

// Info toast
showToast.info('New message received');

// Promise toast
showToast.promise(
  apiCall(),
  {
    loading: 'Saving...',
    success: 'Saved successfully!',
    error: 'Failed to save'
  }
);

// Dismiss toasts
showToast.dismiss(); // Dismiss current
showToast.dismissAll(); // Dismiss all
```

## Usage

Import components from the index file:

```tsx
import {
  Button,
  Card,
  Modal,
  Input,
  Skeleton,
  SkeletonCard,
  showToast
} from '@/components';
```

## Features

- **TypeScript Support**: All components are fully typed
- **Dark Mode**: Components support dark mode via Tailwind CSS
- **Animations**: Smooth animations using Framer Motion
- **Accessibility**: Proper ARIA attributes and keyboard navigation
- **Responsive**: Mobile-friendly responsive design
- **Consistent Styling**: Unified design system across all components