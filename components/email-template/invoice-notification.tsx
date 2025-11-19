import * as React from 'react';

interface InvoiceItem {
  description: string;
  quantity: number;
  rate: number;
  tax: number;
  amount: number;
}

interface InvoiceNotificationEmailProps {
  brandName: string;
  customerName: string;
  customerEmail: string;
  invoiceNumber: string;
  invoiceTitle: string;
  invoiceDate: string;
  dueDate: string;
  items: InvoiceItem[];
  subtotal: number;
  taxTotal: number;
  total: number;
  currency: string;
  brandLogo?: string;
  notes?: string;
  terms?: string;
  invoiceViewUrl?: string;
}

export function InvoiceNotificationEmail({
  brandName,
  customerName,
  customerEmail,
  invoiceNumber,
  invoiceTitle,
  invoiceDate,
  dueDate,
  items,
  subtotal,
  taxTotal,
  total,
  currency,
  brandLogo,
  notes,
  terms,
  invoiceViewUrl
}: InvoiceNotificationEmailProps) {
  const currencySymbols: { [key: string]: string } = {
    'USD': '$',
    'EUR': '€',
    'GBP': '£',
    'BDT': '৳',
    'INR': '₹',
    'JPY': '¥',
    'CNY': '¥',
    'AUD': 'A$',
    'CAD': 'C$'
  };

  const currencySymbol = currencySymbols[currency] || currency;

  const formatDate = (dateString: string) => {
    const options: Intl.DateTimeFormatOptions = { year: 'numeric', month: 'short', day: 'numeric' };
    return new Date(dateString).toLocaleDateString('en-US', options);
  };

  return (
    <div style={{ fontFamily: 'Arial, sans-serif', maxWidth: '650px', margin: '0 auto', padding: '20px', backgroundColor: '#ffffff' }}>
      {/* Header */}
      <div style={{ textAlign: 'center', marginBottom: '30px', borderBottom: '2px solid #f0f0f0', paddingBottom: '20px' }}>
        {brandLogo ? (
          <img src={brandLogo} alt={brandName} style={{ height: '60px', marginBottom: '10px' }} />
        ) : (
          <div style={{ 
            width: '60px', 
            height: '60px', 
            backgroundColor: '#3b82f6', 
            borderRadius: '12px', 
            display: 'inline-flex', 
            alignItems: 'center', 
            justifyContent: 'center', 
            color: 'white', 
            fontSize: '24px', 
            fontWeight: 'bold',
            marginBottom: '10px'
          }}>
            {brandName.charAt(0).toUpperCase()}
          </div>
        )}
        <h1 style={{ margin: '0', color: '#1f2937', fontSize: '24px' }}>{brandName}</h1>
      </div>

      {/* Main Content */}
      <div style={{ marginBottom: '30px' }}>
        <h2 style={{ color: '#1f2937', fontSize: '22px', marginBottom: '10px' }}>
          Invoice from {brandName}
        </h2>
        
        <p style={{ color: '#4b5563', fontSize: '16px', lineHeight: '1.6', marginBottom: '20px' }}>
          Hi {customerName},
        </p>
        
        <p style={{ color: '#4b5563', fontSize: '16px', lineHeight: '1.6', marginBottom: '30px' }}>
          Thank you for your business! Please find your invoice details below.
        </p>

        {/* Invoice Details Card */}
        <div style={{ 
          backgroundColor: '#f8fafc', 
          border: '2px solid #e2e8f0',
          borderRadius: '12px', 
          padding: '24px', 
          marginBottom: '30px'
        }}>
          <div style={{ marginBottom: '20px' }}>
            <h3 style={{ color: '#1f2937', fontSize: '18px', marginBottom: '15px', marginTop: '0' }}>
              Invoice Details
            </h3>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <tbody>
                <tr>
                  <td style={{ padding: '8px 0', color: '#6b7280', fontSize: '14px', width: '40%' }}>Invoice Number:</td>
                  <td style={{ padding: '8px 0', color: '#1f2937', fontSize: '14px', fontWeight: '600' }}>{invoiceNumber}</td>
                </tr>
                <tr>
                  <td style={{ padding: '8px 0', color: '#6b7280', fontSize: '14px' }}>Invoice Title:</td>
                  <td style={{ padding: '8px 0', color: '#1f2937', fontSize: '14px', fontWeight: '600' }}>{invoiceTitle}</td>
                </tr>
                <tr>
                  <td style={{ padding: '8px 0', color: '#6b7280', fontSize: '14px' }}>Invoice Date:</td>
                  <td style={{ padding: '8px 0', color: '#1f2937', fontSize: '14px' }}>{formatDate(invoiceDate)}</td>
                </tr>
                <tr>
                  <td style={{ padding: '8px 0', color: '#6b7280', fontSize: '14px' }}>Due Date:</td>
                  <td style={{ padding: '8px 0', color: '#dc2626', fontSize: '14px', fontWeight: '600' }}>{formatDate(dueDate)}</td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Items Table */}
          <div style={{ marginTop: '24px' }}>
            <h4 style={{ color: '#1f2937', fontSize: '16px', marginBottom: '12px', marginTop: '0' }}>Items</h4>
            <table style={{ width: '100%', borderCollapse: 'collapse', backgroundColor: '#ffffff', borderRadius: '8px', overflow: 'hidden' }}>
              <thead>
                <tr style={{ backgroundColor: '#f1f5f9' }}>
                  <th style={{ padding: '12px', textAlign: 'left', color: '#475569', fontSize: '13px', fontWeight: '600' }}>Description</th>
                  <th style={{ padding: '12px', textAlign: 'center', color: '#475569', fontSize: '13px', fontWeight: '600' }}>Qty</th>
                  <th style={{ padding: '12px', textAlign: 'right', color: '#475569', fontSize: '13px', fontWeight: '600' }}>Rate</th>
                  <th style={{ padding: '12px', textAlign: 'right', color: '#475569', fontSize: '13px', fontWeight: '600' }}>Amount</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item, index) => (
                  <tr key={index} style={{ borderBottom: index < items.length - 1 ? '1px solid #e2e8f0' : 'none' }}>
                    <td style={{ padding: '12px', color: '#1f2937', fontSize: '14px' }}>{item.description}</td>
                    <td style={{ padding: '12px', textAlign: 'center', color: '#6b7280', fontSize: '14px' }}>{item.quantity}</td>
                    <td style={{ padding: '12px', textAlign: 'right', color: '#6b7280', fontSize: '14px' }}>
                      {currencySymbol}{item.rate.toFixed(2)}
                    </td>
                    <td style={{ padding: '12px', textAlign: 'right', color: '#1f2937', fontSize: '14px', fontWeight: '600' }}>
                      {currencySymbol}{item.amount.toFixed(2)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Totals */}
          <div style={{ marginTop: '20px', borderTop: '2px solid #e2e8f0', paddingTop: '16px' }}>
            <table style={{ width: '100%', marginLeft: 'auto' }}>
              <tbody>
                <tr>
                  <td style={{ padding: '6px 0', textAlign: 'right', color: '#6b7280', fontSize: '14px', paddingRight: '20px' }}>Subtotal:</td>
                  <td style={{ padding: '6px 0', textAlign: 'right', color: '#1f2937', fontSize: '14px', fontWeight: '600', width: '120px' }}>
                    {currencySymbol}{subtotal.toFixed(2)}
                  </td>
                </tr>
                <tr>
                  <td style={{ padding: '6px 0', textAlign: 'right', color: '#6b7280', fontSize: '14px', paddingRight: '20px' }}>Tax:</td>
                  <td style={{ padding: '6px 0', textAlign: 'right', color: '#1f2937', fontSize: '14px', fontWeight: '600' }}>
                    {currencySymbol}{taxTotal.toFixed(2)}
                  </td>
                </tr>
                <tr>
                  <td style={{ padding: '12px 0 6px', textAlign: 'right', color: '#1f2937', fontSize: '16px', fontWeight: '700', paddingRight: '20px', borderTop: '2px solid #cbd5e1' }}>
                    Total Amount Due:
                  </td>
                  <td style={{ padding: '12px 0 6px', textAlign: 'right', color: '#059669', fontSize: '20px', fontWeight: '700', borderTop: '2px solid #cbd5e1' }}>
                    {currencySymbol}{total.toFixed(2)} {currency}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* CTA Button */}
        {invoiceViewUrl && (
          <div style={{ textAlign: 'center', marginBottom: '30px' }}>
            <a 
              href={invoiceViewUrl} 
              style={{
                display: 'inline-block',
                backgroundColor: '#3b82f6',
                color: 'white',
                padding: '16px 32px',
                textDecoration: 'none',
                borderRadius: '10px',
                fontSize: '16px',
                fontWeight: '600',
                boxShadow: '0 4px 6px rgba(59, 130, 246, 0.3)'
              }}
            >
              View & Pay Invoice
            </a>
          </div>
        )}

        {/* Notes Section */}
        {notes && (
          <div style={{ 
            backgroundColor: '#fef9c3', 
            border: '1px solid #fbbf24',
            borderRadius: '8px', 
            padding: '16px', 
            marginBottom: '20px'
          }}>
            <h4 style={{ color: '#92400e', fontSize: '14px', marginBottom: '8px', marginTop: '0', fontWeight: '600' }}>
              📝 Note
            </h4>
            <p style={{ color: '#78350f', fontSize: '14px', lineHeight: '1.5', margin: '0' }}>
              {notes}
            </p>
          </div>
        )}

        {/* Terms Section */}
        {terms && (
          <div style={{ 
            backgroundColor: '#f1f5f9', 
            border: '1px solid #cbd5e1',
            borderRadius: '8px', 
            padding: '16px', 
            marginBottom: '30px'
          }}>
            <h4 style={{ color: '#1e293b', fontSize: '14px', marginBottom: '8px', marginTop: '0', fontWeight: '600' }}>
              Terms & Conditions
            </h4>
            <p style={{ color: '#475569', fontSize: '13px', lineHeight: '1.6', margin: '0' }}>
              {terms}
            </p>
          </div>
        )}
      </div>

      {/* Footer */}
      <div style={{ 
        borderTop: '1px solid #e5e7eb', 
        paddingTop: '20px', 
        textAlign: 'center'
      }}>
        <p style={{ color: '#6b7280', fontSize: '12px', lineHeight: '1.5', margin: '0' }}>
          This invoice was sent to <strong>{customerEmail}</strong> by {brandName}.
        </p>
        <p style={{ color: '#6b7280', fontSize: '12px', lineHeight: '1.5', margin: '10px 0 0 0' }}>
          If you have any questions about this invoice, please contact {brandName}.
        </p>
        <p style={{ color: '#6b7280', fontSize: '12px', lineHeight: '1.5', margin: '10px 0 0 0' }}>
          © {new Date().getFullYear()} {brandName}. All rights reserved.
        </p>
      </div>
    </div>
  );
}
