import * as React from 'react';

interface TeamInvitationEmailProps {
  inviterName: string;
  brandName: string;
  userEmail: string;
  role: string;
  invitationUrl: string;
  brandLogo?: string;
}

export function TeamInvitationEmail({
  inviterName,
  brandName,
  userEmail,
  role,
  invitationUrl,
  brandLogo
}: TeamInvitationEmailProps) {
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
          You're invited to join our team!
        </h2>
        
        <p style={{ color: '#4b5563', fontSize: '16px', lineHeight: '1.6', marginBottom: '20px' }}>
          Hi there,
        </p>
        
        <p style={{ color: '#4b5563', fontSize: '16px', lineHeight: '1.6', marginBottom: '20px' }}>
          <strong>{inviterName}</strong> has invited you to join <strong>{brandName}</strong> as a <strong>{role}</strong>.
        </p>
        
        <p style={{ color: '#4b5563', fontSize: '16px', lineHeight: '1.6', marginBottom: '30px' }}>
          Click the button below to accept the invitation and join the team:
        </p>

        {/* CTA Button */}
        <div style={{ textAlign: 'center', marginBottom: '30px' }}>
          <a 
            href={invitationUrl} 
            style={{
              display: 'inline-block',
              backgroundColor: '#3b82f6',
              color: 'white',
              padding: '14px 28px',
              textDecoration: 'none',
              borderRadius: '8px',
              fontSize: '16px',
              fontWeight: '600',
              boxShadow: '0 2px 4px rgba(59, 130, 246, 0.3)'
            }}
          >
            Accept Invitation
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
          {invitationUrl}
        </p>
      </div>

      {/* Role Information */}
      <div style={{ 
        backgroundColor: '#f3f4f6', 
        padding: '20px', 
        borderRadius: '8px', 
        marginBottom: '30px'
      }}>
        <h3 style={{ color: '#1f2937', fontSize: '16px', marginBottom: '10px', marginTop: '0' }}>
          What does being a {role} mean?
        </h3>
        <div style={{ color: '#4b5563', fontSize: '14px', lineHeight: '1.5' }}>
          {role === 'admin' ? (
            <ul style={{ margin: '0', paddingLeft: '20px' }}>
              <li>Manage team members and send invitations</li>
              <li>Access all features and data</li>
              <li>Configure team settings</li>
              <li>View reports and analytics</li>
            </ul>
          ) : (
            <ul style={{ margin: '0', paddingLeft: '20px' }}>
              <li>Access team data and features</li>
              <li>Collaborate with team members</li>
              <li>View reports and analytics</li>
              <li>Contribute to team projects</li>
            </ul>
          )}
        </div>
      </div>

      {/* Footer */}
      <div style={{ 
        borderTop: '1px solid #e5e7eb', 
        paddingTop: '20px', 
        textAlign: 'center'
      }}>
        <p style={{ color: '#6b7280', fontSize: '12px', lineHeight: '1.5', margin: '0' }}>
          This invitation was sent to <strong>{userEmail}</strong>. 
          If you weren't expecting this invitation, you can safely ignore this email.
        </p>
        <p style={{ color: '#6b7280', fontSize: '12px', lineHeight: '1.5', margin: '10px 0 0 0' }}>
          © {new Date().getFullYear()} {brandName}. All rights reserved.
        </p>
      </div>
    </div>
  );
}