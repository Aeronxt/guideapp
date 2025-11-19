import * as React from 'react';

interface OtpVerificationEmailProps {
  otpCode: string;
  userEmail: string;
}

export const OtpVerificationEmail = ({
  otpCode,
  userEmail,
}: OtpVerificationEmailProps) => {
  return (
    <div style={{ fontFamily: 'Arial, sans-serif', maxWidth: '600px', margin: '0 auto', padding: '20px', backgroundColor: '#f6f9fc' }}>
      <div style={{ backgroundColor: '#ffffff', borderRadius: '12px', padding: '40px' }}>
        {/* Header */}
        <div style={{ textAlign: 'center', marginBottom: '30px' }}>
          <div style={{ 
            width: '60px', 
            height: '60px', 
            backgroundColor: '#5e6ad2', 
            borderRadius: '12px', 
            display: 'inline-flex', 
            alignItems: 'center', 
            justifyContent: 'center', 
            color: 'white', 
            fontSize: '24px', 
            fontWeight: 'bold',
            marginBottom: '20px'
          }}>
            S
          </div>
          <h1 style={{ margin: '0', color: '#1f2937', fontSize: '32px', fontWeight: '700' }}>
            Verify Your Email
          </h1>
        </div>

        {/* Main Content */}
        <div style={{ marginBottom: '30px' }}>
          <p style={{ color: '#4b5563', fontSize: '16px', lineHeight: '1.6', marginBottom: '20px' }}>
            Hello,
          </p>
          
          <p style={{ color: '#4b5563', fontSize: '16px', lineHeight: '1.6', marginBottom: '30px' }}>
            You&apos;re one step away from creating your Spensit account. Please use the verification code below to complete your registration:
          </p>

          {/* OTP Code Box */}
          <div style={{ 
            backgroundColor: '#f8fafc', 
            border: '2px solid #5e6ad2',
            borderRadius: '12px', 
            padding: '32px', 
            marginBottom: '30px',
            textAlign: 'center'
          }}>
            <div style={{ 
              fontSize: '48px', 
              fontWeight: '700', 
              letterSpacing: '12px', 
              color: '#5e6ad2',
              fontFamily: 'Courier, monospace'
            }}>
              {otpCode}
            </div>
          </div>

          <p style={{ color: '#4b5563', fontSize: '16px', lineHeight: '1.6', marginBottom: '20px' }}>
            This code will expire in <strong>10 minutes</strong> for security reasons.
          </p>

          <p style={{ color: '#4b5563', fontSize: '16px', lineHeight: '1.6', marginBottom: '20px' }}>
            If you didn&apos;t request this code, you can safely ignore this email.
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
            🔒 Security Tip
          </h4>
          <p style={{ color: '#92400e', fontSize: '13px', lineHeight: '1.4', margin: '0' }}>
            Never share this verification code with anyone. Spensit will never ask you for this code via phone or email.
          </p>
        </div>

        {/* Footer */}
        <div style={{ 
          borderTop: '1px solid #e5e7eb', 
          paddingTop: '20px', 
          textAlign: 'center'
        }}>
          <p style={{ color: '#6b7280', fontSize: '12px', lineHeight: '1.5', margin: '0' }}>
            This email was sent to <strong>{userEmail}</strong>
          </p>
          <p style={{ color: '#6b7280', fontSize: '12px', lineHeight: '1.5', margin: '10px 0 0 0' }}>
            If you have any questions, please contact us at support@spensit.com
          </p>
          <p style={{ color: '#6b7280', fontSize: '12px', lineHeight: '1.5', margin: '10px 0 0 0' }}>
            © {new Date().getFullYear()} Spensit. All rights reserved.
          </p>
        </div>
      </div>
    </div>
  );
};

export default OtpVerificationEmail;

