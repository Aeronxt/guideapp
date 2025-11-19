'use client'

import { DynamicAdminWithRefresh } from '@/app/components/DynamicComponentWithRefresh';
import { AdminLayout } from '@/app/components/layout/AdminLayout';

const SettingsClient = DynamicAdminWithRefresh(() => import('./settings-client'));

export default function SettingsPage() {
  return (
    <AdminLayout>
      <SettingsClient />
    </AdminLayout>
  )
} 