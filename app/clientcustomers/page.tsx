'use client';

import { DynamicAdminWithRefresh } from '@/app/components/DynamicComponentWithRefresh';
import { AdminLayout } from '@/app/components/layout/AdminLayout';

const ClientCustomersManagement = DynamicAdminWithRefresh(() =>
  import('@/app/components/clientcustomers/ClientCustomersManagement')
);

export default function ClientCustomersPage() {
  return (
    <AdminLayout>
      <ClientCustomersManagement />
    </AdminLayout>
  );
}





