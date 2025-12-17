# ManageProperty Page - Database Schema & Implementation Plan

## Executive Summary

This document outlines the complete database schema design and implementation plan for the ManageProperty page (`/manageproperty`). The page is a comprehensive property management dashboard that requires robust database support for properties, bookings, tasks, metrics, and financial tracking.

---

## Page Features Analysis

### 1. **Welcome Banner**
- Displays personalized greeting using user's first name
- Quick action buttons: "New booking", "New task"
- **Data Required**: User profile (already exists in `profiles` table)

### 2. **Date & Location Selector**
- Week calendar view with date navigation
- Date range picker (from-to dates)
- Location/city selector (Pencararn, Wales, UK, etc.)
- **Data Required**: 
  - Location data per property
  - Bookings organized by date

### 3. **Metrics Dashboard** (16 Metrics)
- **Revenue**: Total revenue from bookings
- **Total Bookings**: Count of all bookings
- **Need Cleaning**: Properties requiring cleaning
- **Upcoming Bookings**: Future bookings count
- **Cancelled Bookings**: Cancelled bookings count
- **Host Payout**: Amount paid to hosts
- **Average PAR**: Average price per available room
- **Occupancy**: Percentage of occupied properties
- **Total Nights**: Total nights booked
- **Upkeep**: Maintenance costs
- **Need Repair**: Properties needing repair
- **Damages**: Damage costs
- **Electric Bill**: Electricity expenses
- **Gas Bill**: Gas expenses
- **Internet Bill**: Internet expenses
- **Other Bills**: Miscellaneous expenses
- **Service Charges**: Service fees

### 4. **Properties Carousel**
- Property cards with:
  - Name, city/location
  - Fee per night
  - Total revenue
  - Property image
- **Data Required**: Properties table with financial data

### 5. **Booking Requests Section**
- New booking requests with:
  - Property name
  - Host/guest name
  - Number of nights
  - Total cost
  - Status (new, pending, accepted, declined)
  - Accept/Decline actions
- Filter options: All, New requests, Urgent, This week, All listings
- **Data Required**: Bookings table with request status

### 6. **Bookings by Date**
- Calendar view showing bookings for selected dates
- Booking details:
  - Property name
  - Guest name
  - Check-in time
  - Check-out time
  - Number of nights
  - Number of guests
  - Property image
- **Data Required**: Bookings table with date ranges

### 7. **Site Management Tasks**
- Task types:
  - **Cleaning**: Property cleaning tasks
  - **Booking**: Booking-related tasks
  - **Maintenance**: Repair/maintenance tasks
  - **Check-in/Check-up**: Guest check-in tasks
- Task details:
  - Title, subtitle
  - Time/deadline
  - Status (pending, assigned, completed)
  - Assigned to (team member)
  - Badge (New, Urgent, etc.)
- Filter options: All, Regular, Cleaning, Check-up, Bookings, Status
- **Data Required**: Tasks table with assignments

---

## Database Schema Design

### Core Tables

#### 1. **properties**
Stores all property information.

```sql
CREATE TABLE properties (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  
  -- Ownership & Branding
  owner_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  brand_id UUID REFERENCES brands(id) ON DELETE CASCADE,
  
  -- Basic Information
  name TEXT NOT NULL,
  description TEXT,
  property_type TEXT, -- 'hut', 'cabin', 'retreat', 'pitch', etc.
  
  -- Location
  address_line1 TEXT,
  address_line2 TEXT,
  city TEXT NOT NULL,
  state_province TEXT,
  country TEXT NOT NULL DEFAULT 'UK',
  postal_code TEXT,
  latitude DECIMAL(10, 8),
  longitude DECIMAL(11, 8),
  location_display TEXT, -- e.g., "Pencararn, Wales, UK"
  
  -- Pricing
  fee_per_night DECIMAL(10, 2) NOT NULL,
  currency TEXT DEFAULT 'GBP',
  cleaning_fee DECIMAL(10, 2) DEFAULT 0,
  service_fee DECIMAL(10, 2) DEFAULT 0,
  security_deposit DECIMAL(10, 2) DEFAULT 0,
  
  -- Property Details
  bedrooms INTEGER DEFAULT 0,
  bathrooms INTEGER DEFAULT 0,
  max_guests INTEGER NOT NULL DEFAULT 2,
  square_feet INTEGER,
  
  -- Amenities & Features (stored as JSON array)
  amenities JSONB DEFAULT '[]'::jsonb, -- ['wifi', 'parking', 'pets_allowed', etc.]
  features JSONB DEFAULT '[]'::jsonb,
  
  -- Images
  primary_image_url TEXT,
  image_urls JSONB DEFAULT '[]'::jsonb, -- Array of image URLs
  
  -- Status & Availability
  status TEXT DEFAULT 'active', -- 'active', 'inactive', 'maintenance', 'suspended'
  is_listed BOOLEAN DEFAULT true,
  is_featured BOOLEAN DEFAULT false,
  
  -- Operational
  check_in_time TIME DEFAULT '14:00:00',
  check_out_time TIME DEFAULT '11:00:00',
  
  -- Metadata
  metadata JSONB DEFAULT '{}'::jsonb, -- Additional flexible data
  
  CONSTRAINT properties_name_check CHECK (char_length(name) > 0),
  CONSTRAINT properties_fee_check CHECK (fee_per_night >= 0)
);

-- Indexes
CREATE INDEX idx_properties_owner_id ON properties(owner_id);
CREATE INDEX idx_properties_brand_id ON properties(brand_id);
CREATE INDEX idx_properties_city ON properties(city);
CREATE INDEX idx_properties_status ON properties(status);
CREATE INDEX idx_properties_location_display ON properties(location_display);
CREATE INDEX idx_properties_created_at ON properties(created_at DESC);

-- Updated_at trigger
CREATE TRIGGER update_properties_updated_at
  BEFORE UPDATE ON properties
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();
```

#### 2. **bookings**
Stores all booking requests and confirmed bookings.

```sql
CREATE TABLE bookings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  
  -- Relationships
  property_id UUID NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
  guest_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  host_id UUID REFERENCES auth.users(id) ON DELETE SET NULL, -- Property owner/host
  
  -- Booking Details
  booking_number TEXT UNIQUE NOT NULL, -- Human-readable booking reference
  status TEXT NOT NULL DEFAULT 'pending', -- 'pending', 'accepted', 'declined', 'cancelled', 'completed', 'checked_in', 'checked_out'
  
  -- Dates & Times
  check_in_date DATE NOT NULL,
  check_out_date DATE NOT NULL,
  check_in_time TIME, -- Override property default
  check_out_time TIME, -- Override property default
  nights INTEGER GENERATED ALWAYS AS (check_out_date - check_in_date) STORED,
  
  -- Guests
  number_of_guests INTEGER NOT NULL DEFAULT 1,
  guest_name TEXT NOT NULL, -- Name of primary guest
  guest_email TEXT,
  guest_phone TEXT,
  special_requests TEXT,
  
  -- Pricing
  base_price DECIMAL(10, 2) NOT NULL, -- Property fee_per_night * nights
  cleaning_fee DECIMAL(10, 2) DEFAULT 0,
  service_fee DECIMAL(10, 2) DEFAULT 0,
  security_deposit DECIMAL(10, 2) DEFAULT 0,
  discount_amount DECIMAL(10, 2) DEFAULT 0,
  total_amount DECIMAL(10, 2) NOT NULL, -- Total after all fees and discounts
  currency TEXT DEFAULT 'GBP',
  
  -- Payment
  payment_status TEXT DEFAULT 'pending', -- 'pending', 'partial', 'paid', 'refunded', 'failed'
  payment_method TEXT,
  payment_intent_id TEXT,
  paid_amount DECIMAL(10, 2) DEFAULT 0,
  paid_at TIMESTAMPTZ,
  
  -- Host Payout
  host_payout_amount DECIMAL(10, 2), -- Amount to be paid to host
  host_payout_status TEXT DEFAULT 'pending', -- 'pending', 'paid', 'cancelled'
  host_paid_at TIMESTAMPTZ,
  
  -- Flags
  is_urgent BOOLEAN DEFAULT false,
  is_new_request BOOLEAN DEFAULT true,
  pets_allowed BOOLEAN DEFAULT false,
  
  -- Cancellation
  cancelled_at TIMESTAMPTZ,
  cancellation_reason TEXT,
  refund_amount DECIMAL(10, 2) DEFAULT 0,
  
  -- Metadata
  metadata JSONB DEFAULT '{}'::jsonb,
  
  CONSTRAINT bookings_dates_check CHECK (check_out_date > check_in_date),
  CONSTRAINT bookings_guests_check CHECK (number_of_guests > 0),
  CONSTRAINT bookings_total_check CHECK (total_amount >= 0),
  CONSTRAINT bookings_status_check CHECK (status IN ('pending', 'accepted', 'declined', 'cancelled', 'completed', 'checked_in', 'checked_out'))
);

-- Indexes
CREATE INDEX idx_bookings_property_id ON bookings(property_id);
CREATE INDEX idx_bookings_guest_id ON bookings(guest_id);
CREATE INDEX idx_bookings_host_id ON bookings(host_id);
CREATE INDEX idx_bookings_status ON bookings(status);
CREATE INDEX idx_bookings_check_in_date ON bookings(check_in_date);
CREATE INDEX idx_bookings_check_out_date ON bookings(check_out_date);
CREATE INDEX idx_bookings_created_at ON bookings(created_at DESC);
CREATE INDEX idx_bookings_is_new_request ON bookings(is_new_request) WHERE is_new_request = true;
CREATE INDEX idx_bookings_is_urgent ON bookings(is_urgent) WHERE is_urgent = true;
CREATE INDEX idx_bookings_dates_range ON bookings USING GIST (daterange(check_in_date, check_out_date));

-- Function to generate booking number
CREATE OR REPLACE FUNCTION generate_booking_number()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.booking_number IS NULL OR NEW.booking_number = '' THEN
    NEW.booking_number := 'BK-' || TO_CHAR(NOW(), 'YYYYMMDD') || '-' || SUBSTRING(REPLACE(NEW.id::TEXT, '-', ''), 1, 8);
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER set_booking_number
  BEFORE INSERT ON bookings
  FOR EACH ROW
  EXECUTE FUNCTION generate_booking_number();

-- Updated_at trigger
CREATE TRIGGER update_bookings_updated_at
  BEFORE UPDATE ON bookings
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();
```

#### 3. **site_tasks**
Stores all site management tasks (cleaning, maintenance, check-in, etc.).

```sql
CREATE TABLE site_tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  
  -- Relationships
  property_id UUID REFERENCES properties(id) ON DELETE CASCADE,
  booking_id UUID REFERENCES bookings(id) ON DELETE SET NULL, -- If task is related to a booking
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  assigned_to UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  
  -- Task Details
  task_type TEXT NOT NULL, -- 'cleaning', 'maintenance', 'checkin', 'checkup', 'booking', 'other'
  title TEXT NOT NULL,
  subtitle TEXT, -- e.g., "Single bedroom hut W-2"
  description TEXT,
  details TEXT, -- Additional details like "6 nights - 2 guests - Pets"
  
  -- Scheduling
  due_date DATE,
  due_time TIME,
  due_datetime TIMESTAMPTZ, -- Combined due date and time
  completed_at TIMESTAMPTZ,
  
  -- Status
  status TEXT NOT NULL DEFAULT 'pending', -- 'pending', 'assigned', 'in_progress', 'completed', 'cancelled'
  priority TEXT DEFAULT 'normal', -- 'low', 'normal', 'high', 'urgent'
  
  -- Badge/Flags
  badge TEXT, -- 'New', 'Urgent', etc.
  is_new BOOLEAN DEFAULT true,
  is_urgent BOOLEAN DEFAULT false,
  
  -- Assignment
  assignment_notes TEXT,
  
  -- Metadata
  metadata JSONB DEFAULT '{}'::jsonb,
  
  CONSTRAINT site_tasks_type_check CHECK (task_type IN ('cleaning', 'maintenance', 'checkin', 'checkup', 'booking', 'other')),
  CONSTRAINT site_tasks_status_check CHECK (status IN ('pending', 'assigned', 'in_progress', 'completed', 'cancelled')),
  CONSTRAINT site_tasks_priority_check CHECK (priority IN ('low', 'normal', 'high', 'urgent'))
);

-- Indexes
CREATE INDEX idx_site_tasks_property_id ON site_tasks(property_id);
CREATE INDEX idx_site_tasks_booking_id ON site_tasks(booking_id);
CREATE INDEX idx_site_tasks_assigned_to ON site_tasks(assigned_to);
CREATE INDEX idx_site_tasks_status ON site_tasks(status);
CREATE INDEX idx_site_tasks_task_type ON site_tasks(task_type);
CREATE INDEX idx_site_tasks_due_datetime ON site_tasks(due_datetime);
CREATE INDEX idx_site_tasks_is_new ON site_tasks(is_new) WHERE is_new = true;
CREATE INDEX idx_site_tasks_is_urgent ON site_tasks(is_urgent) WHERE is_urgent = true;
CREATE INDEX idx_site_tasks_created_at ON site_tasks(created_at DESC);

-- Updated_at trigger
CREATE TRIGGER update_site_tasks_updated_at
  BEFORE UPDATE ON site_tasks
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();
```

#### 4. **property_expenses**
Stores all expenses related to properties (bills, upkeep, damages, etc.).

```sql
CREATE TABLE property_expenses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  
  -- Relationships
  property_id UUID REFERENCES properties(id) ON DELETE CASCADE,
  booking_id UUID REFERENCES bookings(id) ON DELETE SET NULL, -- If expense is related to a booking
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  
  -- Expense Details
  expense_type TEXT NOT NULL, -- 'electric', 'gas', 'internet', 'upkeep', 'damage', 'repair', 'service_charge', 'other'
  category TEXT, -- For grouping similar expenses
  description TEXT NOT NULL,
  
  -- Financial
  amount DECIMAL(10, 2) NOT NULL,
  currency TEXT DEFAULT 'GBP',
  tax_amount DECIMAL(10, 2) DEFAULT 0,
  total_amount DECIMAL(10, 2) GENERATED ALWAYS AS (amount + tax_amount) STORED,
  
  -- Dates
  expense_date DATE NOT NULL,
  due_date DATE,
  paid_date DATE,
  
  -- Payment
  payment_status TEXT DEFAULT 'unpaid', -- 'unpaid', 'paid', 'overdue'
  payment_method TEXT,
  payment_reference TEXT,
  
  -- Metadata
  receipt_url TEXT,
  notes TEXT,
  metadata JSONB DEFAULT '{}'::jsonb,
  
  CONSTRAINT property_expenses_amount_check CHECK (amount >= 0),
  CONSTRAINT property_expenses_type_check CHECK (expense_type IN ('electric', 'gas', 'internet', 'upkeep', 'damage', 'repair', 'service_charge', 'other'))
);

-- Indexes
CREATE INDEX idx_property_expenses_property_id ON property_expenses(property_id);
CREATE INDEX idx_property_expenses_booking_id ON property_expenses(booking_id);
CREATE INDEX idx_property_expenses_expense_type ON property_expenses(expense_type);
CREATE INDEX idx_property_expenses_expense_date ON property_expenses(expense_date);
CREATE INDEX idx_property_expenses_payment_status ON property_expenses(payment_status);
CREATE INDEX idx_property_expenses_created_at ON property_expenses(created_at DESC);

-- Updated_at trigger
CREATE TRIGGER update_property_expenses_updated_at
  BEFORE UPDATE ON property_expenses
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();
```

#### 5. **property_repairs**
Stores repair/maintenance requests and history.

```sql
CREATE TABLE property_repairs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  
  -- Relationships
  property_id UUID NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
  booking_id UUID REFERENCES bookings(id) ON DELETE SET NULL,
  reported_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  assigned_to UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  
  -- Repair Details
  title TEXT NOT NULL, -- e.g., "Fridge repair"
  description TEXT,
  repair_type TEXT, -- 'maintenance', 'repair', 'replacement', 'inspection'
  priority TEXT DEFAULT 'normal', -- 'low', 'normal', 'high', 'urgent'
  
  -- Status
  status TEXT NOT NULL DEFAULT 'reported', -- 'reported', 'assigned', 'in_progress', 'completed', 'cancelled'
  
  -- Scheduling
  reported_date DATE NOT NULL DEFAULT CURRENT_DATE,
  scheduled_date DATE,
  completed_date DATE,
  
  -- Financial
  estimated_cost DECIMAL(10, 2),
  actual_cost DECIMAL(10, 2),
  currency TEXT DEFAULT 'GBP',
  
  -- Assignment
  assignment_notes TEXT,
  completion_notes TEXT,
  
  -- Metadata
  images JSONB DEFAULT '[]'::jsonb, -- Array of image URLs
  metadata JSONB DEFAULT '{}'::jsonb,
  
  CONSTRAINT property_repairs_status_check CHECK (status IN ('reported', 'assigned', 'in_progress', 'completed', 'cancelled')),
  CONSTRAINT property_repairs_priority_check CHECK (priority IN ('low', 'normal', 'high', 'urgent'))
);

-- Indexes
CREATE INDEX idx_property_repairs_property_id ON property_repairs(property_id);
CREATE INDEX idx_property_repairs_status ON property_repairs(status);
CREATE INDEX idx_property_repairs_priority ON property_repairs(priority);
CREATE INDEX idx_property_repairs_reported_date ON property_repairs(reported_date);
CREATE INDEX idx_property_repairs_assigned_to ON property_repairs(assigned_to);

-- Updated_at trigger
CREATE TRIGGER update_property_repairs_updated_at
  BEFORE UPDATE ON property_repairs
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();
```

#### 6. **property_availability**
Stores property availability calendar (blocks, maintenance windows, etc.).

```sql
CREATE TABLE property_availability (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at TIMESTAMPTZ DEFAULT now(),
  
  -- Relationships
  property_id UUID NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
  
  -- Availability Block
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  reason TEXT, -- 'maintenance', 'blocked', 'owner_use', etc.
  
  -- Status
  is_available BOOLEAN DEFAULT false, -- false = blocked/unavailable
  
  -- Metadata
  notes TEXT,
  metadata JSONB DEFAULT '{}'::jsonb,
  
  CONSTRAINT property_availability_dates_check CHECK (end_date >= start_date)
);

-- Indexes
CREATE INDEX idx_property_availability_property_id ON property_availability(property_id);
CREATE INDEX idx_property_availability_dates ON property_availability USING GIST (daterange(start_date, end_date, '[]'));
CREATE INDEX idx_property_availability_is_available ON property_availability(is_available);

-- Ensure no overlapping availability blocks for same property
CREATE UNIQUE INDEX idx_property_availability_no_overlap 
ON property_availability(property_id, daterange(start_date, end_date, '[]'))
WHERE is_available = false;
```

#### 7. **property_metrics_cache** (Optional - for performance)
Caches calculated metrics for faster dashboard loading.

```sql
CREATE TABLE property_metrics_cache (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  
  -- Scope
  property_id UUID REFERENCES properties(id) ON DELETE CASCADE,
  brand_id UUID REFERENCES brands(id) ON DELETE CASCADE,
  owner_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  
  -- Date Range
  period_start DATE NOT NULL,
  period_end DATE NOT NULL,
  period_type TEXT NOT NULL, -- 'day', 'week', 'month', 'year', 'all_time'
  
  -- Metrics (stored as JSON for flexibility)
  metrics JSONB NOT NULL DEFAULT '{}'::jsonb,
  -- Example structure:
  -- {
  --   "revenue": 3200.00,
  --   "total_bookings": 11,
  --   "need_cleaning": 3,
  --   "upcoming_bookings": 5,
  --   "cancelled_bookings": 2,
  --   "host_payout": 2400.00,
  --   "average_par": 76.50,
  --   "occupancy": 78.5,
  --   "total_nights": 45,
  --   "upkeep": 450.00,
  --   "need_repair": 2,
  --   "damages": 120.00,
  --   "electric_bill": 85.00,
  --   "gas_bill": 65.00,
  --   "internet_bill": 35.00,
  --   "other_bills": 150.00,
  --   "service_charges": 320.00
  -- }
  
  CONSTRAINT property_metrics_cache_period_check CHECK (period_end >= period_start),
  CONSTRAINT property_metrics_cache_type_check CHECK (period_type IN ('day', 'week', 'month', 'year', 'all_time'))
);

-- Indexes
CREATE INDEX idx_property_metrics_cache_property_id ON property_metrics_cache(property_id);
CREATE INDEX idx_property_metrics_cache_brand_id ON property_metrics_cache(brand_id);
CREATE INDEX idx_property_metrics_cache_owner_id ON property_metrics_cache(owner_id);
CREATE INDEX idx_property_metrics_cache_period ON property_metrics_cache(period_start, period_end);
CREATE INDEX idx_property_metrics_cache_updated_at ON property_metrics_cache(updated_at DESC);
```

---

## Helper Functions & Views

### 1. **Function: update_updated_at_column()**
Standard function to update the `updated_at` timestamp.

```sql
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;
```

### 2. **View: bookings_with_details**
Comprehensive view for booking listings with property and guest info.

```sql
CREATE OR REPLACE VIEW bookings_with_details AS
SELECT 
  b.*,
  p.name AS property_name,
  p.location_display AS property_location,
  p.primary_image_url AS property_image,
  p.fee_per_night,
  guest_profile.full_name AS guest_full_name,
  guest_profile.email AS guest_email,
  host_profile.full_name AS host_full_name
FROM bookings b
LEFT JOIN properties p ON b.property_id = p.id
LEFT JOIN profiles guest_profile ON b.guest_id = guest_profile.id
LEFT JOIN profiles host_profile ON b.host_id = host_profile.id;
```

### 3. **View: property_metrics_view**
Real-time metrics calculation view.

```sql
CREATE OR REPLACE VIEW property_metrics_view AS
SELECT 
  p.id AS property_id,
  p.owner_id,
  p.brand_id,
  COUNT(DISTINCT b.id) FILTER (WHERE b.status IN ('accepted', 'completed', 'checked_in', 'checked_out')) AS total_bookings,
  COALESCE(SUM(b.total_amount) FILTER (WHERE b.status IN ('accepted', 'completed', 'checked_in', 'checked_out')), 0) AS revenue,
  COALESCE(SUM(b.nights) FILTER (WHERE b.status IN ('accepted', 'completed', 'checked_in', 'checked_out')), 0) AS total_nights,
  COUNT(DISTINCT b.id) FILTER (WHERE b.status = 'pending' AND b.is_new_request = true) AS pending_new_requests,
  COUNT(DISTINCT b.id) FILTER (WHERE b.status = 'cancelled') AS cancelled_bookings,
  COUNT(DISTINCT b.id) FILTER (WHERE b.check_in_date > CURRENT_DATE AND b.status IN ('accepted', 'checked_in')) AS upcoming_bookings,
  COALESCE(SUM(b.host_payout_amount) FILTER (WHERE b.host_payout_status = 'paid'), 0) AS host_payout,
  COUNT(DISTINCT st.id) FILTER (WHERE st.task_type = 'cleaning' AND st.status IN ('pending', 'assigned')) AS need_cleaning,
  COUNT(DISTINCT pr.id) FILTER (WHERE pr.status IN ('reported', 'assigned', 'in_progress')) AS need_repair,
  COALESCE(SUM(pe.amount) FILTER (WHERE pe.expense_type = 'upkeep'), 0) AS upkeep,
  COALESCE(SUM(pe.amount) FILTER (WHERE pe.expense_type = 'damage'), 0) AS damages,
  COALESCE(SUM(pe.amount) FILTER (WHERE pe.expense_type = 'electric'), 0) AS electric_bill,
  COALESCE(SUM(pe.amount) FILTER (WHERE pe.expense_type = 'gas'), 0) AS gas_bill,
  COALESCE(SUM(pe.amount) FILTER (WHERE pe.expense_type = 'internet'), 0) AS internet_bill,
  COALESCE(SUM(pe.amount) FILTER (WHERE pe.expense_type = 'other'), 0) AS other_bills,
  COALESCE(SUM(pe.amount) FILTER (WHERE pe.expense_type = 'service_charge'), 0) AS service_charges
FROM properties p
LEFT JOIN bookings b ON p.id = b.property_id
LEFT JOIN site_tasks st ON p.id = st.property_id
LEFT JOIN property_repairs pr ON p.id = pr.property_id
LEFT JOIN property_expenses pe ON p.id = pe.property_id
GROUP BY p.id, p.owner_id, p.brand_id;
```

---

## Row Level Security (RLS) Policies

### Properties
```sql
-- Enable RLS
ALTER TABLE properties ENABLE ROW LEVEL SECURITY;

-- Owners can manage their own properties
CREATE POLICY "Owners can manage their properties"
  ON properties
  FOR ALL
  USING (auth.uid() = owner_id);

-- Brand members can view properties in their brand
CREATE POLICY "Brand members can view properties"
  ON properties
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.brand_id = properties.brand_id
    )
  );
```

### Bookings
```sql
-- Enable RLS
ALTER TABLE bookings ENABLE ROW LEVEL SECURITY;

-- Property owners can manage bookings for their properties
CREATE POLICY "Property owners can manage bookings"
  ON bookings
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM properties
      WHERE properties.id = bookings.property_id
      AND properties.owner_id = auth.uid()
    )
  );

-- Guests can view their own bookings
CREATE POLICY "Guests can view their bookings"
  ON bookings
  FOR SELECT
  USING (auth.uid() = guest_id);
```

### Site Tasks
```sql
-- Enable RLS
ALTER TABLE site_tasks ENABLE ROW LEVEL SECURITY;

-- Property owners and assigned users can manage tasks
CREATE POLICY "Property owners can manage tasks"
  ON site_tasks
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM properties
      WHERE properties.id = site_tasks.property_id
      AND properties.owner_id = auth.uid()
    )
  );

-- Assigned users can view and update their tasks
CREATE POLICY "Assigned users can manage their tasks"
  ON site_tasks
  FOR ALL
  USING (auth.uid() = assigned_to);
```

### Property Expenses
```sql
-- Enable RLS
ALTER TABLE property_expenses ENABLE ROW LEVEL SECURITY;

-- Property owners can manage expenses
CREATE POLICY "Property owners can manage expenses"
  ON property_expenses
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM properties
      WHERE properties.id = property_expenses.property_id
      AND properties.owner_id = auth.uid()
    )
  );
```

---

## Implementation Plan

### Phase 1: Core Tables Setup
1. Create `properties` table
2. Create `bookings` table
3. Create basic indexes and constraints
4. Set up RLS policies
5. Test basic CRUD operations

### Phase 2: Task Management
1. Create `site_tasks` table
2. Create `property_repairs` table
3. Set up RLS policies
4. Test task creation and assignment

### Phase 3: Financial Tracking
1. Create `property_expenses` table
2. Create `property_availability` table
3. Set up expense categorization
4. Test expense tracking

### Phase 4: Metrics & Views
1. Create `property_metrics_view`
2. Create `bookings_with_details` view
3. Create `property_metrics_cache` table (optional)
4. Test metrics calculations

### Phase 5: Integration
1. Update frontend to use real data
2. Implement API endpoints/queries
3. Add real-time subscriptions (if needed)
4. Test end-to-end functionality

### Phase 6: Optimization
1. Add database indexes for performance
2. Implement caching strategy
3. Optimize queries
4. Add database functions for complex calculations

---

## Data Relationships Diagram

```
auth.users (Supabase Auth)
  ├── profiles (existing)
  │
  ├── properties (owner_id)
  │   ├── bookings (property_id)
  │   │   └── site_tasks (booking_id)
  │   ├── site_tasks (property_id)
  │   ├── property_expenses (property_id)
  │   ├── property_repairs (property_id)
  │   └── property_availability (property_id)
  │
  └── bookings (guest_id, host_id)
      └── property_expenses (booking_id)
```

---

## Key Considerations

### 1. **Date Range Queries**
- Use `daterange` type and GIST indexes for efficient date range queries
- Consider timezone handling for international properties

### 2. **Financial Calculations**
- Use `DECIMAL` type for all monetary values to avoid floating-point errors
- Store currency with each transaction
- Consider exchange rate handling for multi-currency support

### 3. **Performance**
- Index all foreign keys and frequently queried columns
- Use materialized views or cache tables for complex metrics
- Consider partitioning large tables by date ranges

### 4. **Data Integrity**
- Use foreign key constraints with appropriate CASCADE/SET NULL actions
- Add CHECK constraints for status enums and business rules
- Use triggers for automatic calculations (booking numbers, nights, etc.)

### 5. **Scalability**
- Design for multi-tenant (brand_id separation)
- Consider soft deletes for historical data
- Plan for archiving old bookings and tasks

### 6. **Security**
- Implement comprehensive RLS policies
- Validate user permissions at application level
- Audit sensitive operations (financial transactions)

---

## Migration Strategy

1. **Create tables in order of dependencies**:
   - properties (no dependencies on other new tables)
   - bookings (depends on properties)
   - site_tasks (depends on properties, bookings)
   - property_expenses (depends on properties, bookings)
   - property_repairs (depends on properties, bookings)
   - property_availability (depends on properties)
   - property_metrics_cache (depends on all above)

2. **Add indexes after table creation** (for faster migration)

3. **Add RLS policies after data structure is complete**

4. **Create views and functions last**

5. **Test with sample data before production deployment**

---

## Next Steps

1. Review and approve this schema design
2. Create migration SQL files
3. Set up test environment
4. Implement Phase 1 (Core Tables)
5. Test with sample data
6. Proceed with remaining phases

---

## Notes

- All timestamps use `TIMESTAMPTZ` for timezone awareness
- All monetary values use `DECIMAL(10, 2)` for precision
- UUIDs are used for all primary keys for better distribution and security
- JSONB is used for flexible metadata storage
- Generated columns are used where appropriate for calculated fields
- Consider adding audit logging for sensitive operations







