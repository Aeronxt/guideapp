import * as XLSX from 'xlsx';

export interface CustomerExportRow {
  id: string;
  customer_name: string | null;
  account_number: string | null;
  email_address: string | null;
  phone_number: string | null;
  additional_contact_name: string | null;
  additional_contact_email: string | null;
  additional_contact_phone_number: string | null;
  billing_address: string | null;
  delivery_address: string | null;
  currency: string | null;
  country: string | null;
  website: string | null;
  business_identification_number_1: string | null;
  business_identification_number_2: string | null;
  business_identification_number_3: string | null;
  credit_limit: number | null;
  due_amount: number | null;
  paid_amount: number | null;
  pending_amount: number | null;
  total_purchases: number | null;
  created_at: string | null;
}

// Currency to country mapping for export
const CURRENCY_TO_COUNTRY: { [key: string]: string } = {
  USD: 'United States',
  AUD: 'Australia',
  BDT: 'Bangladesh',
  EUR: 'European Union',
  GBP: 'United Kingdom',
  CAD: 'Canada',
  JPY: 'Japan',
  INR: 'India',
  SGD: 'Singapore',
  CNY: 'China',
  HKD: 'Hong Kong',
  NZD: 'New Zealand',
  CHF: 'Switzerland',
  SEK: 'Sweden',
  NOK: 'Norway',
  DKK: 'Denmark',
  PLN: 'Poland',
  CZK: 'Czech Republic',
  HUF: 'Hungary',
  TRY: 'Turkey',
  RUB: 'Russia',
  AED: 'United Arab Emirates',
  SAR: 'Saudi Arabia',
  QAR: 'Qatar',
  KWD: 'Kuwait',
  BHD: 'Bahrain',
  JOD: 'Jordan',
  ILS: 'Israel',
  ZAR: 'South Africa',
  EGP: 'Egypt',
  NGN: 'Nigeria',
  KES: 'Kenya',
  GHS: 'Ghana',
  MAD: 'Morocco',
  MXN: 'Mexico',
  BRL: 'Brazil',
  ARS: 'Argentina',
  CLP: 'Chile',
  COP: 'Colombia',
  PEN: 'Peru',
  PKR: 'Pakistan',
  LKR: 'Sri Lanka',
  KRW: 'South Korea',
  THB: 'Thailand',
  VND: 'Vietnam',
  IDR: 'Indonesia',
  MYR: 'Malaysia',
  PHP: 'Philippines'
};

/**
 * Transform raw customer data for export
 */
export function transformCustomerDataForExport(customers: any[]): CustomerExportRow[] {
  return customers.map(customer => ({
    id: customer.id,
    customer_name: customer.customer_name || '',
    account_number: customer.account_number || `#${customer.id.substring(0, 8)}`,
    email_address: customer.email_address || '',
    phone_number: customer.phone_number || '',
    additional_contact_name: customer.additional_contact_name || '',
    additional_contact_email: customer.additional_contact_email || '',
    additional_contact_phone_number: customer.additional_contact_phone_number || '',
    billing_address: customer.billing_address || '',
    delivery_address: customer.delivery_address || '',
    currency: customer.currency || '',
    country: customer.currency ? CURRENCY_TO_COUNTRY[customer.currency] || 'Unknown' : '',
    website: customer.website || '',
    business_identification_number_1: customer.business_identification_number_1 || '',
    business_identification_number_2: customer.business_identification_number_2 || '',
    business_identification_number_3: customer.business_identification_number_3 || '',
    credit_limit: customer.credit_limit || 0,
    due_amount: customer.due_amount || 0,
    paid_amount: customer.paid_amount || 0,
    pending_amount: customer.pending_amount || 0,
    total_purchases: customer.total_purchases || 0,
    created_at: customer.created_at ? new Date(customer.created_at).toLocaleDateString() : ''
  }));
}

/**
 * Generate Excel file from customer data
 */
export function generateCustomerExcel(customers: CustomerExportRow[], brandName?: string): ArrayBuffer {
  // Create a new workbook
  const workbook = XLSX.utils.book_new();
  
  // Define headers for the Excel sheet
  const headers = [
    'Customer ID',
    'Customer Name',
    'Account Number',
    'Email Address',
    'Phone Number',
    'Additional Contact Name',
    'Additional Contact Email',
    'Additional Contact Phone',
    'Billing Address',
    'Delivery Address',
    'Currency',
    'Country',
    'Website',
    'Business ID 1',
    'Business ID 2',
    'Business ID 3',
    'Credit Limit',
    'Due Amount',
    'Paid Amount',
    'Pending Amount',
    'Total Purchases',
    'Created Date'
  ];
  
  // Transform customer data to match headers
  const data = customers.map(customer => [
    customer.id,
    customer.customer_name,
    customer.account_number,
    customer.email_address,
    customer.phone_number,
    customer.additional_contact_name,
    customer.additional_contact_email,
    customer.additional_contact_phone_number,
    customer.billing_address,
    customer.delivery_address,
    customer.currency,
    customer.country,
    customer.website,
    customer.business_identification_number_1,
    customer.business_identification_number_2,
    customer.business_identification_number_3,
    customer.credit_limit,
    customer.due_amount,
    customer.paid_amount,
    customer.pending_amount,
    customer.total_purchases,
    customer.created_at
  ]);
  
  // Combine headers and data
  const worksheetData = [headers, ...data];
  
  // Create worksheet
  const worksheet = XLSX.utils.aoa_to_sheet(worksheetData);
  
  // Set column widths for better readability
  const columnWidths = [
    { wch: 15 }, // Customer ID
    { wch: 25 }, // Customer Name
    { wch: 15 }, // Account Number
    { wch: 30 }, // Email Address
    { wch: 15 }, // Phone Number
    { wch: 25 }, // Additional Contact Name
    { wch: 30 }, // Additional Contact Email
    { wch: 15 }, // Additional Contact Phone
    { wch: 40 }, // Billing Address
    { wch: 40 }, // Delivery Address
    { wch: 10 }, // Currency
    { wch: 20 }, // Country
    { wch: 30 }, // Website
    { wch: 15 }, // Business ID 1
    { wch: 15 }, // Business ID 2
    { wch: 15 }, // Business ID 3
    { wch: 12 }, // Credit Limit
    { wch: 12 }, // Due Amount
    { wch: 12 }, // Paid Amount
    { wch: 12 }, // Pending Amount
    { wch: 15 }, // Total Purchases
    { wch: 12 }  // Created Date
  ];
  
  worksheet['!cols'] = columnWidths;
  
  // Style the header row
  const headerRange = XLSX.utils.decode_range(worksheet['!ref'] || 'A1');
  for (let col = headerRange.s.c; col <= headerRange.e.c; col++) {
    const cellAddress = XLSX.utils.encode_cell({ r: 0, c: col });
    if (!worksheet[cellAddress]) continue;
    
    worksheet[cellAddress].s = {
      font: { bold: true, color: { rgb: "FFFFFF" } },
      fill: { fgColor: { rgb: "366092" } },
      alignment: { horizontal: "center", vertical: "center" },
      border: {
        top: { style: "thin", color: { rgb: "000000" } },
        bottom: { style: "thin", color: { rgb: "000000" } },
        left: { style: "thin", color: { rgb: "000000" } },
        right: { style: "thin", color: { rgb: "000000" } }
      }
    };
  }
  
  // Add borders to all data cells
  for (let row = 1; row <= headerRange.e.r; row++) {
    for (let col = headerRange.s.c; col <= headerRange.e.c; col++) {
      const cellAddress = XLSX.utils.encode_cell({ r: row, c: col });
      if (!worksheet[cellAddress]) continue;
      
      worksheet[cellAddress].s = {
        border: {
          top: { style: "thin", color: { rgb: "CCCCCC" } },
          bottom: { style: "thin", color: { rgb: "CCCCCC" } },
          left: { style: "thin", color: { rgb: "CCCCCC" } },
          right: { style: "thin", color: { rgb: "CCCCCC" } }
        }
      };
    }
  }
  
  // Add the worksheet to the workbook
  const sheetName = brandName ? `${brandName} Customers` : 'Customers';
  XLSX.utils.book_append_sheet(workbook, worksheet, sheetName);
  
  // Add metadata sheet with summary information
  const summaryData = [
    ['Customer Report Summary', ''],
    ['', ''],
    ['Generated Date:', new Date().toLocaleString()],
    ['Total Customers:', customers.length],
    ['Report Type:', 'Complete Customer Database'],
    ['Brand:', brandName || 'All Brands'],
    ['', ''],
    ['Financial Summary:', ''],
    ['Total Credit Limit:', customers.reduce((sum, c) => sum + (c.credit_limit || 0), 0).toLocaleString()],
    ['Total Due Amount:', customers.reduce((sum, c) => sum + (c.due_amount || 0), 0).toLocaleString()],
    ['Total Paid Amount:', customers.reduce((sum, c) => sum + (c.paid_amount || 0), 0).toLocaleString()],
    ['Total Pending Amount:', customers.reduce((sum, c) => sum + (c.pending_amount || 0), 0).toLocaleString()],
    ['Total Purchases:', customers.reduce((sum, c) => sum + (c.total_purchases || 0), 0).toLocaleString()],
    ['', ''],
    ['Currency Breakdown:', ''],
    ...getCurrencyBreakdown(customers)
  ];
  
  const summaryWorksheet = XLSX.utils.aoa_to_sheet(summaryData);
  summaryWorksheet['!cols'] = [{ wch: 25 }, { wch: 20 }];
  
  // Style the summary sheet title
  if (summaryWorksheet['A1']) {
    summaryWorksheet['A1'].s = {
      font: { bold: true, size: 16, color: { rgb: "366092" } },
      alignment: { horizontal: "left", vertical: "center" }
    };
  }
  
  XLSX.utils.book_append_sheet(workbook, summaryWorksheet, 'Summary');
  
  // Write the workbook to array buffer
  return XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
}

/**
 * Get currency breakdown for summary
 */
function getCurrencyBreakdown(customers: CustomerExportRow[]): [string, string][] {
  const currencyCount: { [key: string]: number } = {};
  
  customers.forEach(customer => {
    if (customer.currency) {
      currencyCount[customer.currency] = (currencyCount[customer.currency] || 0) + 1;
    }
  });
  
  return Object.entries(currencyCount)
    .sort(([,a], [,b]) => b - a)
    .map(([currency, count]) => [`${currency} (${CURRENCY_TO_COUNTRY[currency] || 'Unknown'})`, count.toString()]);
}

/**
 * Download Excel file
 */
export function downloadCustomerExcel(customers: CustomerExportRow[], brandName?: string, filename?: string): void {
  try {
    const excelBuffer = generateCustomerExcel(customers, brandName);
    const blob = new Blob([excelBuffer], { 
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' 
    });
    
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    
    const timestamp = new Date().toISOString().split('T')[0];
    const defaultFilename = `customer-report-${brandName ? brandName.toLowerCase().replace(/\s+/g, '-') : 'all'}-${timestamp}.xlsx`;
    link.download = filename || defaultFilename;
    
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    // Clean up the URL after a short delay
    setTimeout(() => URL.revokeObjectURL(url), 100);
  } catch (error) {
    console.error('Error generating Excel file:', error);
    throw new Error('Failed to generate Excel file. Please try again.');
  }
}