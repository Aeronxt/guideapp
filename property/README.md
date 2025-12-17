# Property Management Dashboard

## Overview
A pixel-perfect property management dashboard page accessible at `/manageproperty`. This page provides a comprehensive interface for managing property bookings, viewing statistics, and handling site management tasks.

## Features

### 1. Welcome Banner
- Gradient background with warm desert tones (#E8A87C → #C67C4A)
- Personalized greeting using user's first name
- Responsive padding and typography

### 2. Date & Location Selector
- Current date display with day of week
- Location information (Pencararn, Wales, UK)
- Week calendar with temperature indicators
- Date range selector (8-14 Aug format)
- Navigation arrows for week browsing

### 3. Booking Statistics
Four circular progress indicators showing:
- **Listings Taken**: 11/14 (Green - #10B981)
- **People on Site**: 45 (Blue - #3B82F6)
- **Online Views**: 4k (Orange - #F59E0B)
- **Earnings**: £3.2k (Orange - #F97316)

### 4. Quick Action Buttons
- New booking
- New teammate
- New task
All with teal icon accents (#14B8A6)

### 5. Booking Requests Section
Property cards displaying:
- Property image placeholder with gradient background
- "New request" badge for new bookings
- Property name and host information
- Number of nights and total cost
- Action buttons: Accept, Decline, Calendar
- Filter options: All, New requests, Urgent, This week, All listings

Sample properties:
- Single bedroom hut (3 nights, £229)
- Deserted meadow cabin (7 nights, £495)
- Lake view cabin (2 nights, £129)

### 6. Site Management Section
Task cards with icons showing:
- **Cleaning**: Single bedroom hut W-2 (Today, before 12:00)
- **Booking**: 11-17 August, Lake view cabin (6 nights, 2 guests, Pets)
- **Maintenance**: Fridge repair (Till Friday) - Assigned to Maria
- **Check-up**: Pencarran S-side pitch (Today, till 16:00)

Each task includes:
- Icon indicator (Sparkles, Calendar, Refrigerator, KeyRound)
- Task title and subtitle
- Time/date information
- Action buttons or assignment status

## Design Specifications

### Colors
- Background: #F5F5F5 (Light gray)
- Primary text: #111827 (Gray-900)
- Secondary text: #6B7280 (Gray-500/600)
- Accent: #14B8A6 (Teal-600)
- Cards: #FFFFFF (White)
- Badges: #EF4444 (Red-500)

### Typography
- Headings: Bold, 20-48px
- Body: Regular/Medium, 14-16px
- Labels: 12-14px

### Spacing
- Container max-width: 1400px
- Section gaps: 24px (1.5rem)
- Card padding: 20-24px
- Grid gaps: 16px

### Shadows
- Cards: shadow-md (medium)
- Hover: shadow-lg (large)
- Buttons: shadow-sm (small)

### Responsive Breakpoints
- Mobile: < 768px
- Tablet: 768px - 1024px
- Desktop: > 1024px

## Components Used
- `AdminLayout`: Main layout wrapper with header
- `MobileNav`: Mobile navigation component
- `Card`, `CardContent`: UI card components
- `Badge`: Status badges
- `Button`: Action buttons with variants
- Lucide React icons for all iconography

## Data Structure

### Booking Request
```typescript
{
  id: number;
  name: string;
  host: string;
  nights: number;
  total: number;
  image: string;
  status: 'new' | 'pending' | 'accepted';
}
```

### Site Task
```typescript
{
  id: number;
  type: 'cleaning' | 'booking' | 'maintenance' | 'checkin';
  icon: LucideIcon;
  title: string;
  subtitle: string;
  time?: string;
  details?: string;
  status: 'pending' | 'assigned';
  badge?: string;
  assignedTo?: string;
}
```

## Integration Points
- Authentication: Uses `UnifiedAuthContext` for user data
- Mobile detection: `useIsMobile` hook
- Routing: Next.js App Router (`/manageproperty`)

## Future Enhancements
- Connect to real property management backend
- Add booking acceptance/decline functionality
- Implement task assignment system
- Add calendar integration
- Real-time updates for bookings and tasks
- Property image uploads
- Advanced filtering and search
- Export reports functionality

## Accessibility
- Semantic HTML structure
- ARIA labels where needed
- Keyboard navigation support
- Focus states on interactive elements
- Responsive touch targets (min 44x44px)

## Performance
- Optimized image loading with Next.js Image
- Lazy loading for off-screen content
- Minimal re-renders with proper React patterns
- CSS-based animations for smooth transitions
