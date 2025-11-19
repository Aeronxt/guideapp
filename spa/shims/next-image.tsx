import React, { useState } from 'react';
import { CSSProperties } from 'react';

export interface NextImageProps extends Omit<React.ImgHTMLAttributes<HTMLImageElement>, 'width' | 'height'> {
  fill?: boolean;
  priority?: boolean;
  width?: number | string;
  height?: number | string;
  onError?: (e: React.SyntheticEvent<HTMLImageElement, Event>) => void;
  onLoad?: (e: React.SyntheticEvent<HTMLImageElement, Event>) => void;
}

const Image: React.FC<NextImageProps> = ({ 
  fill, 
  priority, 
  width,
  height,
  style, 
  onError,
  onLoad,
  src,
  alt,
  className,
  ...rest 
}) => {
  const [hasError, setHasError] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  const finalStyle: CSSProperties = React.useMemo(() => {
    const baseStyle: CSSProperties = fill
      ? { position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' as const }
      : {};
    
    if (width && !fill) {
      baseStyle.width = typeof width === 'number' ? `${width}px` : width;
    }
    if (height && !fill) {
      baseStyle.height = typeof height === 'number' ? `${height}px` : height;
    }
    
    return { ...baseStyle, ...style };
  }, [fill, width, height, style]);

  const handleError = (e: React.SyntheticEvent<HTMLImageElement, Event>) => {
    console.error('Image failed to load:', { src, alt });
    setHasError(true);
    setIsLoading(false);
    if (onError) {
      onError(e);
    }
  };

  const handleLoad = (e: React.SyntheticEvent<HTMLImageElement, Event>) => {
    console.log('Image loaded successfully:', { src, alt });
    setIsLoading(false);
    if (onLoad) {
      onLoad(e);
    }
  };

  if (hasError) {
    return (
      <div 
        className={className}
        style={{
          ...finalStyle,
          backgroundColor: '#f3f4f6',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: '#6b7280',
          fontSize: '14px',
          border: '1px dashed #d1d5db'
        }}
      >
        <svg 
          width="24" 
          height="24" 
          fill="none" 
          stroke="currentColor" 
          viewBox="0 0 24 24"
        >
          <path 
            strokeLinecap="round" 
            strokeLinejoin="round" 
            strokeWidth="2" 
            d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" 
          />
        </svg>
      </div>
    );
  }

  return (
    <>
      {isLoading && (
        <div 
          className={className}
          style={{
            ...finalStyle,
            backgroundColor: '#f3f4f6',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            animation: 'pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite'
          }}
        >
          <div 
            style={{
              width: '20px',
              height: '20px',
              border: '2px solid #e5e7eb',
              borderTop: '2px solid #3b82f6',
              borderRadius: '50%',
              animation: 'spin 1s linear infinite'
            }}
          />
        </div>
      )}
      <img 
        src={src}
        alt={alt}
        className={className}
        style={{
          ...finalStyle,
          display: isLoading ? 'none' : 'block'
        }}
        onError={handleError}
        onLoad={handleLoad}
        {...rest} 
      />
    </>
  );
};

export default Image;
