// Generate static params for static export
export async function generateStaticParams() {
  return [
    { transId: 'sample' },
    { transId: 'test' },
    { transId: 'demo' }
  ];
}

export default function TransIdLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
