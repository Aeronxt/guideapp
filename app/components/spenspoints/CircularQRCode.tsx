'use client'

import React, { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';

interface CircularQRCodeProps {
  brandId: string;
  userId: string;
  size?: number;
  logoSize?: number;
}

const CircularQRCode: React.FC<CircularQRCodeProps> = ({ 
  brandId, 
  userId, 
  size = 160, 
  logoSize = 50 
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [qrDataURL, setQrDataURL] = useState<string>('');

  useEffect(() => {
    const generateQRCode = async () => {
      try {
        // Create QR code data with brandId and userId
        const qrData = JSON.stringify({ brandId, userId });
        
        // Generate QR code as data URL
        const dataUrl = await QRCode.toDataURL(qrData, {
          errorCorrectionLevel: 'H', // High error correction for logo overlay
          margin: 1,
          width: size,
          color: {
            dark: '#000000',
            light: '#FFFFFF'
          }
        });

        setQrDataURL(dataUrl);
      } catch (error) {
        console.error('Error generating QR code:', error);
      }
    };

    generateQRCode();
  }, [brandId, userId, size]);

  useEffect(() => {
    if (!qrDataURL || !canvasRef.current) return;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Set canvas size
    canvas.width = size;
    canvas.height = size;

    // Load QR code image
    const qrImage = new Image();
    qrImage.onload = () => {
      // Draw circular clipping path for QR code
      ctx.save();
      ctx.beginPath();
      ctx.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2);
      ctx.clip();
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      
      // Draw QR code
      ctx.drawImage(qrImage, 0, 0, size, size);
      ctx.restore();

      // Load and draw logo in the center
      const logo = new Image();
      logo.crossOrigin = 'anonymous';
      logo.onload = () => {
        const logoX = (size - logoSize) / 2;
        const logoY = (size - logoSize) / 2;

        // Draw white circular background for logo
        ctx.beginPath();
        ctx.arc(size / 2, size / 2, logoSize / 2 + 4, 0, Math.PI * 2);
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();

        // Draw circular clipping path for logo
        ctx.save();
        ctx.beginPath();
        ctx.arc(size / 2, size / 2, logoSize / 2, 0, Math.PI * 2);
        ctx.clip();
        ctx.drawImage(logo, logoX, logoY, logoSize, logoSize);
        ctx.restore();

        // Draw circular border around logo
        ctx.beginPath();
        ctx.arc(size / 2, size / 2, logoSize / 2 + 2, 0, Math.PI * 2);
        ctx.strokeStyle = '#E5E7EB';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Draw black circular outline around QR code (after logo is loaded)
        ctx.beginPath();
        ctx.arc(size / 2, size / 2, size / 2 - 1, 0, Math.PI * 2);
        ctx.strokeStyle = '#000000';
        ctx.lineWidth = 3;
        ctx.stroke();
      };

      logo.onerror = () => {
        console.error('Failed to load logo image');
        // Draw a fallback circle if logo fails to load
        ctx.beginPath();
        ctx.arc(size / 2, size / 2, logoSize / 2, 0, Math.PI * 2);
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();
        ctx.strokeStyle = '#E5E7EB';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Draw black circular outline around QR code (even if logo fails)
        ctx.beginPath();
        ctx.arc(size / 2, size / 2, size / 2 - 1, 0, Math.PI * 2);
        ctx.strokeStyle = '#000000';
        ctx.lineWidth = 3;
        ctx.stroke();
      };

      // Use the logo from public/fonts directory
      logo.src = '/fonts/Black and Green Typographical Green Energy Logo (1)-2.png';
    };

    qrImage.src = qrDataURL;
  }, [qrDataURL, size, logoSize]);

  return (
    <div className="flex items-center justify-center">
      <canvas 
        ref={canvasRef} 
        className="rounded-full shadow-lg"
        style={{ 
          width: size, 
          height: size,
          maxWidth: '100%',
          maxHeight: '100%'
        }}
      />
    </div>
  );
};

export default CircularQRCode;

