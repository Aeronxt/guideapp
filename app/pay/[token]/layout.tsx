// Generate static params for static export
export async function generateStaticParams() {
  return [
    { token: 'sample' },
    { token: 'test' },
    { token: 'demo' }
  ];
}

export default function TokenLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
