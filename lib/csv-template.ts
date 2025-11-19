/**
 * Modern CSV Template Generation and Processing for Orders
 * Enhanced with better UX, colors, and interactivity
 */

export interface OrderCSVRow {
  product_name: string;
  category: string;
  customer_name: string;
  customer_email: string;
  phone_number: string;
  address: string;
  quantity: number;
  payment_method: 'cash_on_delivery' | 'credit_card' | 'bkash' | 'nagad' | 'rocket';
  amount: number;
  product_sku: string;
  original_amount?: number;
  coupon_code?: string;
  size?: string;
  color?: string;
  notes?: string;
}

// Modern CSV template structure with enhanced categorization
export const CSV_FIELD_GROUPS = {
  product: {
    title: '🛍️ PRODUCT INFORMATION',
    color: '#3B82F6',
    fields: ['product_name', 'category', 'product_sku', 'size', 'color']
  },
  customer: {
    title: '👤 CUSTOMER DETAILS', 
    color: '#10B981',
    fields: ['customer_name', 'customer_email', 'phone_number', 'address']
  },
  order: {
    title: '📦 ORDER DETAILS',
    color: '#8B5CF6', 
    fields: ['quantity', 'payment_method', 'amount', 'original_amount', 'coupon_code']
  },
  additional: {
    title: '📝 ADDITIONAL INFO',
    color: '#F59E0B',
    fields: ['notes']
  }
};

export const CSV_HEADERS = [
  'product_name', 'category', 'product_sku', 'size', 'color',
  'customer_name', 'customer_email', 'phone_number', 'address', 
  'quantity', 'payment_method', 'amount', 'original_amount', 'coupon_code',
  'notes'
];

// Enhanced field descriptions with emojis and better formatting
export const FIELD_DESCRIPTIONS = {
  // Product Information
  product_name: '🏷️ Product name (REQUIRED) - Full product title',
  category: '📂 Product category (REQUIRED) - T-Shirts, Jeans, Dresses, etc.',
  product_sku: '🔖 Product SKU/code (REQUIRED) - Unique product identifier',
  size: '📏 Product size (Optional) - S, M, L, XL, 32, 34, etc.',
  color: '🎨 Product color (Optional) - Red, Blue, Black, etc.',
  
  // Customer Details  
  customer_name: '👤 Customer full name (REQUIRED) - First and last name',
  customer_email: '📧 Customer email (REQUIRED) - Valid email address',
  phone_number: '📱 Customer phone (REQUIRED) - Include country code (+880...)',
  address: '🏠 Customer address (REQUIRED) - Complete delivery address',
  
  // Order Details
  quantity: '🔢 Order quantity (REQUIRED) - Must be greater than 0',
  payment_method: '💳 Payment method (REQUIRED) - cash_on_delivery, credit_card, bkash, nagad, rocket',
  amount: '💰 Final amount (REQUIRED) - Amount after discounts in BDT',
  original_amount: '🏷️ Original amount (Optional) - Price before discounts',
  coupon_code: '🎫 Coupon code (Optional) - Discount code if applied',
  
  // Additional Information
  notes: '📝 Order notes (Optional) - Special instructions or comments'
};

// Enhanced sample data with modern examples and better variety
export const SAMPLE_DATA = [
  {
    product_name: 'Premium Cotton T-Shirt',
    category: 'T-Shirts', 
    product_sku: 'TSH-2024-001',
    size: 'L',
    color: 'Midnight Blue',
    customer_name: 'Ahmed Rahman',
    customer_email: 'ahmed.rahman@gmail.com',
    phone_number: '+8801712345678',
    address: 'House 123, Road 45, Dhanmondi, Dhaka 1205',
    quantity: 2,
    payment_method: 'bkash',
    amount: 1800,
    original_amount: 2000,
    coupon_code: 'NEWUSER20',
    notes: 'Customer prefers morning delivery between 9-11 AM'
  },
  {
    product_name: 'Slim Fit Denim Jeans',
    category: 'Jeans',
    product_sku: 'JNS-2024-087',
    size: '32',
    color: 'Dark Indigo',
    customer_name: 'Fatima Khatun',
    customer_email: 'fatima.k@outlook.com', 
    phone_number: '+8801887654321',
    address: 'Apartment 5B, Green View Heights, Gulshan 2, Dhaka 1212',
    quantity: 1,
    payment_method: 'cash_on_delivery',
    amount: 3200,
    original_amount: '',
    coupon_code: '',
    notes: 'Gift wrapping requested'
  },
  {
    product_name: 'Floral Summer Dress',
    category: 'Dresses',
    product_sku: 'DRS-2024-045',
    size: 'M',
    color: 'Coral Pink',
    customer_name: 'Nadia Islam',
    customer_email: 'nadia.islam@yahoo.com',
    phone_number: '+8801556789012',
    address: 'Villa 67, Bashundhara R/A, Block J, Dhaka 1229',
    quantity: 1,
    payment_method: 'nagad',
    amount: 2750,
    original_amount: 3000,
    coupon_code: 'SUMMER15',
    notes: 'Please call before delivery'
  }
];

/**
 * Generate modern CSV template with enhanced structure and instructions
 */
export function generateCSVTemplate(): string {
  const lines: string[] = [];
  
  // Header: Modern template title and instructions
  lines.push('📋 BULK ORDERS TEMPLATE - ENHANCED FOR EASY EDITING');
  lines.push('🚀 Instructions: Fill in your order data below. Required fields marked with ⭐');
  lines.push('💡 Tip: Use Excel/Google Sheets for better editing experience with colors!');
  lines.push('⚠️  Warning: Do not delete header rows. Keep the format exactly as shown.');
  lines.push('');
  
  // Group headers with color coding instructions
  Object.entries(CSV_FIELD_GROUPS).forEach(([key, group]) => {
    lines.push(`${group.title} (Suggested Excel Color: ${group.color})`);
  });
  lines.push('');
  
  // Column headers
  const headers = CSV_HEADERS.join(',');
  lines.push('COLUMN HEADERS - DO NOT EDIT THIS ROW');
  lines.push(headers);
  
  // Field descriptions with enhanced formatting
  lines.push('FIELD DESCRIPTIONS - DO NOT EDIT THIS ROW');
  const descriptions = CSV_HEADERS.map(header => 
    `"${FIELD_DESCRIPTIONS[header as keyof typeof FIELD_DESCRIPTIONS]}"`
  ).join(',');
  lines.push(descriptions);
  
  // Sample data section
  lines.push('');
  lines.push('📝 SAMPLE DATA - You can delete these rows and add your own orders');
  lines.push('💡 Each row below represents one order. Add more rows as needed.');
  
  // Enhanced sample rows with better formatting
  const sampleRows = SAMPLE_DATA.map((row, index) => 
    CSV_HEADERS.map(header => {
      const value = row[header as keyof typeof row];
      // Handle empty values and wrap strings in quotes if they contain commas
      if (value === undefined || value === null || value === '') return '';
      if (typeof value === 'string' && (value.includes(',') || value.includes('"'))) {
        return `"${value.replace(/"/g, '""')}"`;
      }
      return value;
    }).join(',')
  );
  
  sampleRows.forEach((row, index) => {
    lines.push(`Sample Order ${index + 1},${row.substring(row.indexOf(',') + 1)}`);
  });
  
  // Footer with helpful tips
  lines.push('');
  lines.push('✅ HELPFUL TIPS FOR EDITING:');
  lines.push('• Use Excel or Google Sheets for better editing experience');
  lines.push('• Required fields: Product Name, Category, SKU, Customer Name, Email, Phone, Address, Quantity, Payment Method, Amount');
  lines.push('• Payment methods: cash_on_delivery, credit_card, bkash, nagad, rocket');
  lines.push('• Phone format: +8801XXXXXXXXX (include country code)');
  lines.push('• Save as CSV format when done editing');
  lines.push('');
  lines.push('🎨 EXCEL COLOR CODING SUGGESTION:');
  lines.push('• Product columns (A-E): Light Blue background');
  lines.push('• Customer columns (F-I): Light Green background'); 
  lines.push('• Order columns (J-N): Light Purple background');
  lines.push('• Notes column (O): Light Orange background');
  
  return lines.join('\n');
}

/**
 * Download enhanced CSV template file with modern formatting
 */
export function downloadCSVTemplate(): void {
  const csvContent = generateCSVTemplate();
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  
  if (link.download !== undefined) {
    const url = URL.createObjectURL(blob);
    const timestamp = new Date().toISOString().split('T')[0]; // YYYY-MM-DD format
    link.setAttribute('href', url);
    link.setAttribute('download', `bulk-orders-template-${timestamp}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    // Cleanup the URL object
    setTimeout(() => URL.revokeObjectURL(url), 100);
  }
}

/**
 * Generate Excel-friendly template with color coding suggestions
 */
export function generateExcelTemplate(): string {
  const lines: string[] = [];
  
  // Enhanced instructions for Excel users
  lines.push('📊 EXCEL BULK ORDERS TEMPLATE - COLOR CODED FOR EASY EDITING');
  lines.push('');
  lines.push('🎨 RECOMMENDED EXCEL SETUP:');
  lines.push('1. Open this file in Excel or Google Sheets');
  lines.push('2. Apply the color coding suggested below for better organization');
  lines.push('3. Use Data Validation for dropdown menus (Payment Methods, Categories)');
  lines.push('4. Freeze the header rows for easier scrolling');
  lines.push('');
  
  // Color coding guide
  lines.push('🌈 COLOR CODING GUIDE:');
  Object.entries(CSV_FIELD_GROUPS).forEach(([key, group]) => {
    const columns = group.fields.map(field => {
      const index = CSV_HEADERS.indexOf(field);
      return String.fromCharCode(65 + index); // Convert to Excel column letters
    }).join(', ');
    lines.push(`${group.title} - Columns ${columns} - Background Color: ${group.color}`);
  });
  lines.push('');
  
  // Data validation suggestions
  lines.push('📋 EXCEL DATA VALIDATION SUGGESTIONS:');
  lines.push('• Payment Method column: Create dropdown with: cash_on_delivery, credit_card, bkash, nagad, rocket');
  lines.push('• Category column: Create dropdown with: T-Shirts, Jeans, Dresses, Hoodies, Jackets, etc.');
  lines.push('• Size column: Create dropdown with: XS, S, M, L, XL, XXL, 28, 30, 32, 34, 36, 38, 40, 42');
  lines.push('• Quantity column: Set minimum value = 1');
  lines.push('• Amount columns: Format as currency (BDT)');
  lines.push('');
  
  // Headers and data
  lines.push('COLUMN HEADERS');
  lines.push(CSV_HEADERS.join(','));
  lines.push('');
  
  // Sample data with Excel formulas suggestion
  lines.push('SAMPLE DATA (Replace with your orders)');
  SAMPLE_DATA.forEach((row, index) => {
    const rowData = CSV_HEADERS.map(header => {
      const value = row[header as keyof typeof row];
      if (value === undefined || value === null || value === '') return '';
      if (typeof value === 'string' && (value.includes(',') || value.includes('"'))) {
        return `"${value.replace(/"/g, '""')}"`;
      }
      return value;
    }).join(',');
    lines.push(rowData);
  });
  
  return lines.join('\n');
}

/**
 * Parse CSV content into order rows
 */
export function parseCSV(csvContent: string): OrderCSVRow[] {
  const lines = csvContent.trim().split('\n');
  if (lines.length < 3) {
    throw new Error('CSV file must contain at least header row and description row');
  }

  // Skip header and description rows
  const dataLines = lines.slice(2);
  const orders: OrderCSVRow[] = [];

  for (let i = 0; i < dataLines.length; i++) {
    const line = dataLines[i].trim();
    if (!line) continue; // Skip empty lines

    const values = parseCSVLine(line);
    if (values.length < CSV_HEADERS.length) {
      throw new Error(`Row ${i + 3}: Insufficient columns. Expected ${CSV_HEADERS.length}, got ${values.length}`);
    }

    const order: any = {};
    CSV_HEADERS.forEach((header, index) => {
      const value = values[index]?.trim();
      
      // Convert to appropriate types
      if (header === 'quantity') {
        order[header] = value ? parseInt(value) : undefined;
      } else if (header === 'amount' || header === 'original_amount') {
        order[header] = value ? parseFloat(value) : undefined;
      } else {
        order[header] = value || undefined;
      }
    });

    // Validate required fields
    const requiredFields = ['product_name', 'category', 'customer_name', 'customer_email', 'phone_number', 'address', 'quantity', 'payment_method', 'amount', 'product_sku'];
    for (const field of requiredFields) {
      if (!order[field]) {
        throw new Error(`Row ${i + 3}: Missing required field '${field}'`);
      }
    }

    // Validate payment method
    const validPaymentMethods = ['cash_on_delivery', 'credit_card', 'bkash', 'nagad', 'rocket'];
    if (!validPaymentMethods.includes(order.payment_method)) {
      throw new Error(`Row ${i + 3}: Invalid payment method '${order.payment_method}'. Must be one of: ${validPaymentMethods.join(', ')}`);
    }

    // Validate quantity
    if (order.quantity <= 0) {
      throw new Error(`Row ${i + 3}: Quantity must be greater than 0`);
    }

    // Validate amount
    if (order.amount <= 0) {
      throw new Error(`Row ${i + 3}: Amount must be greater than 0`);
    }

    orders.push(order as OrderCSVRow);
  }

  return orders;
}

/**
 * Parse a single CSV line handling quoted values
 */
function parseCSVLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;
  let i = 0;

  while (i < line.length) {
    const char = line[i];
    
    if (char === '"' && !inQuotes) {
      inQuotes = true;
    } else if (char === '"' && inQuotes) {
      if (i + 1 < line.length && line[i + 1] === '"') {
        // Escaped quote
        current += '"';
        i++; // Skip next quote
      } else {
        inQuotes = false;
      }
    } else if (char === ',' && !inQuotes) {
      result.push(current);
      current = '';
    } else {
      current += char;
    }
    
    i++;
  }
  
  result.push(current); // Add the last field
  return result;
}

/**
 * Validate CSV file before processing
 */
export function validateCSVFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file) {
      reject(new Error('No file selected'));
      return;
    }

    if (file.type !== 'text/csv' && !file.name.endsWith('.csv')) {
      reject(new Error('Please select a CSV file'));
      return;
    }

    if (file.size > 5 * 1024 * 1024) { // 5MB limit
      reject(new Error('File size must be less than 5MB'));
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      const content = e.target?.result as string;
      resolve(content);
    };
    reader.onerror = () => {
      reject(new Error('Failed to read file'));
    };
    reader.readAsText(file);
  });
}