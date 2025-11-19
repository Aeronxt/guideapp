'use client';

import { AdminLayout } from '@/app/components/layout/AdminLayout';
import { MobileTemplateSettingsClient } from './mobile-template-settings-client';

export default function TemplateSettingsPage() {
  return (
    <AdminLayout>
      <MobileTemplateSettingsClient />
    </AdminLayout>
  );
}

