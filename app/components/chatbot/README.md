# SpensAI - AI Accounting Assistant

SpensAI is a sophisticated AI-powered chatbot designed specifically for accounting and financial management within your SaaS application. It provides intelligent assistance for financial data analysis, payment management, and business insights.

## Features

### 🤖 Core Capabilities

- **Financial Data Analysis**: Revenue summaries, growth metrics, and cash flow analysis
- **Payment Link Creation**: Guided creation of secure payment links with custom parameters
- **Invoice Management**: Track invoices, payment status, and outstanding amounts
- **Customer Analytics**: Customer insights, top customers, and retention metrics
- **Business Intelligence**: AI-powered insights and optimization recommendations
- **Data Export**: CSV export functionality for financial and customer data
- **Knowledge Base**: Comprehensive understanding of application features

### 🛡️ Security & Brand Context

- **Brand Isolation**: All data queries are strictly scoped to the authenticated user's brandId
- **Session Awareness**: Respects user authentication and brand context at all times
- **Secure Operations**: All database operations use Supabase RLS policies
- **Privacy First**: Never logs or exposes sensitive credentials

## Components

### 1. SpensAI (Main Chat Interface)
The core chatbot component with a full-featured chat interface.

```tsx
import { SpensAI } from '@/app/components/chatbot';

<SpensAI isOpen={isOpen} onClose={() => setIsOpen(false)} />
```

### 2. SpensAIManager (Button Controller)
Manages the chatbot state and provides different button variants.

```tsx
import { SpensAIManager } from '@/app/components/chatbot';

// Different variants
<SpensAIManager variant="button" size="md" />    // Standard button
<SpensAIManager variant="icon" size="sm" />      // Icon button for headers
<SpensAIManager variant="fab" size="lg" />       // Floating action button
```

### 3. SpensAIFAB (Floating Action Button)
A convenient floating action button for global access.

```tsx
import { SpensAIFAB } from '@/app/components/chatbot';

<SpensAIFAB />
```

## Supported Queries

### Financial Analysis
- "Show me this month's revenue"
- "What's my detailed financial breakdown?"
- "How is my business performing?"
- "Show quarterly revenue trends"

### Customer Management
- "Who are my top customers?"
- "Show customer analytics"
- "What's my customer retention rate?"
- "Export customer data"

### Payment & Invoicing
- "Create a payment link"
- "List outstanding invoices"
- "Show top invoices"
- "What payments are overdue?"

### Business Intelligence
- "Give me business insights"
- "How can I optimize my revenue?"
- "Show cash flow analysis"
- "What are my growth metrics?"

### Data Export
- "Export customer data"
- "Download revenue data"
- "Export financial analysis"

## Integration

### 1. Add to Layout
```tsx
// In your AdminLayout or main layout
import { SpensAIFAB } from '@/app/components/chatbot';

export function Layout({ children }) {
  return (
    <div>
      {children}
      <SpensAIFAB />
    </div>
  );
}
```

### 2. Add to Header
```tsx
// In your header component
import { SpensAIManager } from '@/app/components/chatbot';

<SpensAIManager variant="icon" size="sm" />
```

## Knowledge Base

The chatbot includes a comprehensive knowledge base that understands:

- **Dashboard & Analytics**: Overview, metrics, KPIs
- **Financial Tracking**: Revenue, income, earnings, profit
- **Order Management**: Customer orders, status, fulfillment
- **Invoicing System**: Bill creation, tracking, payments
- **Payment Links**: Secure payment creation and management
- **Customer Management**: Analytics, history, relationships
- **Product Catalog**: Inventory, stock, performance
- **Reports & Analytics**: Business insights, performance metrics
- **Business Optimization**: Tips, recommendations, best practices

## Advanced Features

### 1. Customer Analytics
```typescript
const analytics = await SpensAIHelpers.getCustomerAnalytics(brandId);
// Returns: total customers, top customers, growth metrics, retention rates
```

### 2. Financial Analysis
```typescript
const summary = await SpensAIHelpers.getAdvancedFinancialSummary(brandId, 12);
// Returns: revenue breakdown, growth metrics, cash flow analysis
```

### 3. Business Insights
```typescript
const insights = await SpensAIHelpers.getBusinessInsights(brandId);
// Returns: AI-generated insights and recommendations
```

### 4. Data Export
```typescript
SpensAIHelpers.generateCSVExport(data, filename);
// Exports data as CSV file for download
```

## Customization

### Styling
The chatbot uses Tailwind CSS and can be customized through:
- CSS classes in component props
- Tailwind configuration
- Custom CSS overrides

### Features
Add new capabilities by:
1. Extending the knowledge base in `KnowledgeBase.ts`
2. Adding new query handlers in `SpensAI.tsx`
3. Creating new helper functions in `SpensAIHelpers.ts`

### Brand Integration
The chatbot automatically adapts to:
- Brand name and context
- Currency settings
- Brand-specific data
- User permissions

## Performance

- **Lazy Loading**: Components are loaded only when needed
- **Efficient Queries**: Optimized database queries with proper indexing
- **Caching**: Knowledge base and common queries are cached
- **Responsive**: Works seamlessly on desktop and mobile

## Security Considerations

1. **Data Isolation**: All queries are scoped to user's brandId
2. **Authentication**: Requires valid user session
3. **Authorization**: Respects user permissions and roles
4. **Input Validation**: All user inputs are sanitized
5. **Rate Limiting**: Prevents abuse through query throttling

## Development

### Adding New Features
1. Update knowledge base entries
2. Add query processing logic
3. Create helper functions if needed
4. Update suggestions and responses
5. Test with various user scenarios

### Debugging
- Check browser console for errors
- Verify user authentication state
- Ensure brandId is properly set
- Test database connectivity

## Best Practices

1. **Keep Responses Concise**: 2-4 sentences unless detailed explanation requested
2. **Provide Action Suggestions**: Always offer relevant next steps
3. **Maintain Context**: Remember brand and user context in all responses
4. **Confirm Actions**: Ask for confirmation before performing write operations
5. **Handle Errors Gracefully**: Provide helpful error messages and alternatives

## Support

For issues or feature requests:
1. Check the browser console for errors
2. Verify user authentication and brand setup
3. Test with sample data
4. Contact development team with specific error details

---

**SpensAI** - Your trusted accounting co-pilot, designed to make financial management intelligent and efficient. 