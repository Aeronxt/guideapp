# Circular QR Code Component - Usage Guide

## Quick Start

The `CircularQRCode` component generates a circular QR code with a centered logo that encodes user and brand information.

### Basic Usage

```tsx
import CircularQRCode from '@/app/components/spenspoints/CircularQRCode';

function MyComponent() {
  return (
    <CircularQRCode 
      brandId="brand-uuid-here"
      userId="user-uuid-here"
    />
  );
}
```

### With Custom Sizes

```tsx
<CircularQRCode 
  brandId="brand-uuid-here"
  userId="user-uuid-here"
  size={200}        // QR code size in pixels
  logoSize={60}     // Logo size in pixels
/>
```

## Props

| Prop | Type | Required | Default | Description |
|------|------|----------|---------|-------------|
| `brandId` | `string` | Yes | - | The brand identifier to encode in the QR code |
| `userId` | `string` | Yes | - | The user identifier to encode in the QR code |
| `size` | `number` | No | `160` | The diameter of the circular QR code in pixels |
| `logoSize` | `number` | No | `50` | The diameter of the centered logo in pixels |

## Data Format

The QR code encodes data in JSON format:

```json
{
  "brandId": "your-brand-id",
  "userId": "your-user-id"
}
```

When scanned, this JSON string can be parsed to retrieve the brand and user information.

## Size Recommendations

### For Vertical Cards (Blue Tier)
```tsx
<CircularQRCode 
  brandId={brandId}
  userId={userId}
  size={160}
  logoSize={50}
/>
```

### For Horizontal Cards (Silver/Gold/Diamond)
```tsx
<CircularQRCode 
  brandId={brandId}
  userId={userId}
  size={144}
  logoSize={44}
/>
```

### For Small Displays
```tsx
<CircularQRCode 
  brandId={brandId}
  userId={userId}
  size={100}
  logoSize={30}
/>
```

### For Large Displays
```tsx
<CircularQRCode 
  brandId={brandId}
  userId={userId}
  size={250}
  logoSize={75}
/>
```

## Styling

The component renders a canvas element with a circular shape. You can wrap it in a container to add additional styling:

```tsx
<div className="bg-white p-6 rounded-2xl shadow-lg">
  <CircularQRCode 
    brandId={brandId}
    userId={userId}
  />
  <p className="text-center text-sm text-gray-600 mt-4">
    Scan to verify
  </p>
</div>
```

## Integration Examples

### In a Card Flip Animation

```tsx
import { motion } from 'framer-motion';
import CircularQRCode from '@/app/components/spenspoints/CircularQRCode';

function FlippableCard({ brandId, userId }) {
  const [isFlipped, setIsFlipped] = useState(false);

  return (
    <div style={{ perspective: '1000px' }}>
      <motion.div
        animate={{ rotateY: isFlipped ? 180 : 0 }}
        style={{ transformStyle: 'preserve-3d' }}
      >
        {/* Front */}
        <div style={{ backfaceVisibility: 'hidden' }}>
          <h2>Card Front</h2>
        </div>

        {/* Back with QR Code */}
        <div 
          style={{ 
            backfaceVisibility: 'hidden',
            transform: 'rotateY(180deg)',
            position: 'absolute',
            inset: 0
          }}
        >
          <CircularQRCode 
            brandId={brandId}
            userId={userId}
          />
        </div>
      </motion.div>
      
      <button onClick={() => setIsFlipped(!isFlipped)}>
        Flip Card
      </button>
    </div>
  );
}
```

### In a Modal

```tsx
import { motion, AnimatePresence } from 'framer-motion';
import CircularQRCode from '@/app/components/spenspoints/CircularQRCode';

function QRCodeModal({ isOpen, onClose, brandId, userId }) {
  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 z-40"
            onClick={onClose}
          />
          
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.9, opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
          >
            <div className="bg-white rounded-3xl p-8 shadow-2xl">
              <h2 className="text-2xl font-bold mb-6 text-center">
                Your QR Code
              </h2>
              
              <CircularQRCode 
                brandId={brandId}
                userId={userId}
                size={200}
                logoSize={60}
              />
              
              <p className="text-center text-sm text-gray-600 mt-6">
                Scan this code to verify your membership
              </p>
              
              <button 
                onClick={onClose}
                className="w-full mt-6 px-6 py-3 bg-gray-900 text-white rounded-full"
              >
                Close
              </button>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
```

## Testing

### Development Testing

A test component is available at `/app/components/spenspoints/QRCodeTest.tsx`:

```tsx
// In any page during development
import QRCodeTest from '@/app/components/spenspoints/QRCodeTest';

export default function TestPage() {
  return <QRCodeTest />;
}
```

This test component provides:
- Interactive controls for brand ID, user ID, and sizes
- Live preview of the QR code
- Display of the encoded data
- Multiple background previews

### Manual Testing

1. **Generate a QR code** with known test data
2. **Scan with a QR scanner app** (most smartphones have built-in QR scanners in the camera app)
3. **Verify the decoded data** matches the input
4. **Test different sizes** to ensure readability
5. **Test on different backgrounds** (white, gradient, dark)

### QR Scanner Apps for Testing

- iOS: Built-in camera app
- Android: Built-in camera app or Google Lens
- Desktop: Use online QR scanner tools or browser extensions

## Scanning the QR Code

### Mobile Apps (Recommended)
```
1. Open your phone's camera app
2. Point it at the QR code
3. Tap the notification that appears
4. The JSON data will be displayed
```

### Programmatic Scanning

If you need to scan QR codes programmatically in your app:

```tsx
import { CapacitorBarcodeScanner } from '@capacitor/barcode-scanner';

async function scanQRCode() {
  try {
    const result = await CapacitorBarcodeScanner.scanBarcode({
      hint: CapacitorBarcodeScannerTypeHint.QR_CODE
    });
    
    if (result.hasContent) {
      const data = JSON.parse(result.content);
      console.log('Brand ID:', data.brandId);
      console.log('User ID:', data.userId);
      return data;
    }
  } catch (error) {
    console.error('Scan failed:', error);
  }
}
```

## Processing Scanned Data

### Validating the Scan

```typescript
interface QRCodeData {
  brandId: string;
  userId: string;
}

function validateQRCodeData(scannedText: string): QRCodeData | null {
  try {
    const data = JSON.parse(scannedText);
    
    if (!data.brandId || !data.userId) {
      console.error('Invalid QR code format');
      return null;
    }
    
    return data;
  } catch (error) {
    console.error('Failed to parse QR code:', error);
    return null;
  }
}
```

### Verifying Membership

```typescript
async function verifyMembership(qrData: QRCodeData) {
  const { data, error } = await supabase
    .from('spenspoints')
    .select('*')
    .eq('brand_id', qrData.brandId)
    .eq('user_id', qrData.userId)
    .single();
    
  if (error || !data) {
    console.error('Membership not found');
    return false;
  }
  
  console.log('Verified member:', data.user_name);
  console.log('Tier level:', data.tier_level);
  console.log('Points available:', data.points_available);
  
  return true;
}
```

## Error Handling

The component includes built-in error handling:

1. **QR Code Generation Failure**: Logged to console, component continues to render
2. **Logo Loading Failure**: Falls back to a plain circle with border
3. **Canvas Not Supported**: Component will not render anything (check browser compatibility)

## Browser Compatibility

The component uses HTML5 Canvas, which is supported in:
- ✅ Chrome/Edge 4+
- ✅ Firefox 2+
- ✅ Safari 3.1+
- ✅ Opera 9+
- ✅ iOS Safari 3.2+
- ✅ Android Browser 2.1+

## Performance Considerations

- QR codes are generated on-demand when the component mounts
- The canvas rendering is efficient and happens synchronously
- Logo image is cached by the browser after first load
- Re-rendering with same props won't regenerate the QR code (React memo optimization potential)

## Accessibility

To make the QR code accessible:

```tsx
<div role="img" aria-label="QR code for membership verification">
  <CircularQRCode 
    brandId={brandId}
    userId={userId}
  />
  <p className="sr-only">
    This QR code contains your brand ID: {brandId} and user ID: {userId}
  </p>
</div>
```

## Troubleshooting

### QR Code Not Scanning

1. **Increase the size**: Larger QR codes are easier to scan
   ```tsx
   <CircularQRCode size={200} logoSize={60} />
   ```

2. **Reduce logo size**: If the logo is too large, it may interfere with scanning
   ```tsx
   <CircularQRCode size={160} logoSize={40} />
   ```

3. **Check lighting**: Ensure good lighting conditions when scanning

4. **Clean the screen**: Smudges can interfere with scanning

### Logo Not Appearing

1. **Check the logo path**: Ensure the logo file exists at the specified path
   ```
   /public/fonts/Black and Green Typographical Green Energy Logo (1)-2.png
   ```

2. **CORS issues**: If loading from external URL, ensure CORS headers are set

3. **Check browser console**: Look for any error messages

### Blurry QR Code

1. **Increase the size**: Higher resolution = sharper QR code
2. **Check device pixel ratio**: High DPI displays may need larger sizes

## Advanced Customization

### Custom Logo

To use a different logo, modify the CircularQRCode component:

```typescript
// In CircularQRCode.tsx, line where logo.src is set:
logo.src = '/your-custom-logo.png';
```

### Custom Colors

To customize QR code colors, modify the color options:

```typescript
// In CircularQRCode.tsx, in the QRCode.toDataURL call:
color: {
  dark: '#000000',  // Change this for QR code dots
  light: '#FFFFFF'  // Change this for background
}
```

### Custom Border

To customize the border around the logo:

```typescript
// In CircularQRCode.tsx, where border is drawn:
ctx.strokeStyle = '#E5E7EB';  // Change border color
ctx.lineWidth = 2;             // Change border width
```

## Support

For issues or questions:
1. Check the console for error messages
2. Verify all props are correct
3. Test with the QRCodeTest component
4. Review the implementation in existing components (SpensPointsMobileDashboard, dashboard-client)

