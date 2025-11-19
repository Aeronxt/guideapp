import * as React from 'react';

interface PaymentLinkNotificationEmailProps {
  brandName: string;
  paymentLinkTitle: string;
  paymentLinkUrl: string;
  amount: string;
  currency: string;
  customerEmail: string;
  brandLogo?: string;
  description?: string;
}

export function PaymentLinkNotificationEmail({
  brandName,
  paymentLinkTitle,
  paymentLinkUrl,
  amount,
  currency,
  customerEmail,
  brandLogo,
  description
}: PaymentLinkNotificationEmailProps) {
  const currencySymbols: { [key: string]: string } = {
    'USD': '$',
    'EUR': '€',
    'GBP': '£',
    'BDT': '৳',
    'INR': '₹'
  };

  const currencySymbol = currencySymbols[currency] || currency;

  return (
    <div style={{ fontFamily: 'Arial, sans-serif', maxWidth: '600px', margin: '0 auto', padding: '20px' }}>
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
        <h2 style={{ color: '#1f2937', fontSize: '20px', marginBottom: '20px' }}>
          Payment Request
        </h2>
        
        <p style={{ color: '#4b5563', fontSize: '16px', lineHeight: '1.6', marginBottom: '20px' }}>
          Hello,
        </p>
        
        <p style={{ color: '#4b5563', fontSize: '16px', lineHeight: '1.6', marginBottom: '20px' }}>
          <strong>{brandName}</strong> has sent you a payment link to complete your payment.
        </p>

        {description && (
          <p style={{ color: '#4b5563', fontSize: '16px', lineHeight: '1.6', marginBottom: '20px' }}>
            {description}
          </p>
        )}

        {/* Payment Details Box */}
        <div style={{ 
          backgroundColor: '#f8fafc', 
          border: '1px solid #e2e8f0',
          borderRadius: '8px', 
          padding: '20px', 
          marginBottom: '30px'
        }}>
          <h3 style={{ color: '#1f2937', fontSize: '18px', marginBottom: '15px', marginTop: '0' }}>
            Payment Details
          </h3>
          <div style={{ marginBottom: '10px' }}>
            <span style={{ color: '#6b7280', fontSize: '14px' }}>Payment for:</span>
            <div style={{ color: '#1f2937', fontSize: '16px', fontWeight: '600' }}>
              {paymentLinkTitle}
            </div>
          </div>
          <div>
            <span style={{ color: '#6b7280', fontSize: '14px' }}>Amount:</span>
            <div style={{ color: '#059669', fontSize: '24px', fontWeight: 'bold' }}>
              {currencySymbol}{parseFloat(amount).toFixed(2)} {currency}
            </div>
          </div>
        </div>

        <p style={{ color: '#4b5563', fontSize: '16px', lineHeight: '1.6', marginBottom: '30px' }}>
          Click the button below to complete your payment securely:
        </p>

        {/* CTA Button */}
        <div style={{ textAlign: 'center', marginBottom: '30px' }}>
          <a 
            href={paymentLinkUrl} 
            style={{
              display: 'inline-block',
              backgroundColor: '#059669',
              color: 'white',
              padding: '16px 32px',
              textDecoration: 'none',
              borderRadius: '8px',
              fontSize: '18px',
              fontWeight: '600',
              boxShadow: '0 4px 6px rgba(5, 150, 105, 0.3)'
            }}
          >
            Complete Payment
          </a>
        </div>

        {/* Alternative Link */}
        <p style={{ color: '#6b7280', fontSize: '14px', lineHeight: '1.5', marginBottom: '20px' }}>
          If the button doesn't work, you can copy and paste this link into your browser:
        </p>
        <p style={{ 
          color: '#3b82f6', 
          fontSize: '14px', 
          wordBreak: 'break-all', 
          backgroundColor: '#f9fafb', 
          padding: '10px', 
          borderRadius: '4px',
          border: '1px solid #e5e7eb'
        }}>
          {paymentLinkUrl}
        </p>
      </div>

      {/* Security Notice */}
      <div style={{ 
        backgroundColor: '#fef3c7', 
        border: '1px solid #f59e0b',
        borderRadius: '8px', 
        padding: '15px', 
        marginBottom: '30px'
      }}>
        <h4 style={{ color: '#92400e', fontSize: '14px', marginBottom: '8px', marginTop: '0' }}>
          🔒 Security Notice
        </h4>
        <p style={{ color: '#92400e', fontSize: '13px', lineHeight: '1.4', margin: '0' }}>
          This is a secure payment link. Never share this link with others, and only complete the payment if you recognize this request from {brandName}.
        </p>
      </div>

      {/* Footer */}
      <div style={{ 
        borderTop: '1px solid #e5e7eb', 
        paddingTop: '20px', 
        textAlign: 'center'
      }}>
        <p style={{ color: '#6b7280', fontSize: '12px', lineHeight: '1.5', margin: '0' }}>
          This payment link was sent to <strong>{customerEmail}</strong> by {brandName}.
        </p>
        <p style={{ color: '#6b7280', fontSize: '12px', lineHeight: '1.5', margin: '10px 0 0 0' }}>
          If you have any questions, please contact {brandName} directly.
        </p>
        <p style={{ color: '#6b7280', fontSize: '12px', lineHeight: '1.5', margin: '10px 0 0 0' }}>
          © {new Date().getFullYear()} {brandName}. All rights reserved.
        </p>
      </div>
    </div>
  );
}