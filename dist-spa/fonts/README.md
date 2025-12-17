# Aeonik Pro Font Files

This folder should contain the Aeonik Pro font files for the website.

## Required Files

Please place the following Aeonik Pro font files in this directory:

1. **AeonikPro-Regular.woff2** - Regular weight (400)
2. **AeonikPro-Medium.woff2** - Medium weight (500)
3. **AeonikPro-Bold.woff2** - Bold weight (700)

## Where to Get Aeonik Pro

Aeonik Pro is a commercial font. You can obtain it from:
- [Pangram Pangram Foundry](https://pangrampangram.com/products/aeonik)
- Or from your font license provider

## Font Format

The configuration expects `.woff2` format for optimal web performance. If you have `.ttf` or `.otf` files, you can convert them to `.woff2` using online tools like:
- [CloudConvert](https://cloudconvert.com/ttf-to-woff2)
- [Font Squirrel Webfont Generator](https://www.fontsquirrel.com/tools/webfont-generator)

## Alternative Weights (Optional)

If you want to add more font weights, you can extend the configuration in `app/layout.tsx`:

```typescript
const aeonikPro = localFont({
  src: [
    {
      path: "../public/fonts/AeonikPro-Light.woff2",
      weight: "300",
      style: "normal",
    },
    {
      path: "../public/fonts/AeonikPro-Regular.woff2",
      weight: "400",
      style: "normal",
    },
    {
      path: "../public/fonts/AeonikPro-Medium.woff2",
      weight: "500",
      style: "normal",
    },
    {
      path: "../public/fonts/AeonikPro-Bold.woff2",
      weight: "700",
      style: "normal",
    },
    {
      path: "../public/fonts/AeonikPro-Black.woff2",
      weight: "900",
      style: "normal",
    },
  ],
  variable: "--font-aeonik-pro",
  display: "swap",
});
```

## Current Status

✅ Font configuration is set up in `app/layout.tsx`
✅ Global CSS updated to use Aeonik Pro in `app/globals.css`
✅ Tailwind config updated to use Aeonik Pro in `tailwind.config.ts`
⏳ **Action Required:** Add the actual font files to this directory

Once the font files are added, the website will automatically use Aeonik Pro for all text throughout the application.

