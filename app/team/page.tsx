'use client'

import { DynamicAdminWithRefresh } from '@/app/components/DynamicComponentWithRefresh';
import { AdminLayout } from '@/app/components/layout/AdminLayout';

const TeamManagement = DynamicAdminWithRefresh(() => import('@/app/components/team/TeamManagement'));

export default function TeamPage() {
  return (
    <AdminLayout>
      <TeamManagement />
    </AdminLayout>
  );
}