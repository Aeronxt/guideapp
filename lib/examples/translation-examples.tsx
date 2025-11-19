// Example component showing how to use translations in any component
'use client'

import React from 'react';
import { useLanguage } from '@/contexts/LanguageContext';
import { Button } from '@/app/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/app/components/ui/card';

export function TranslationExample() {
  const { t, language, isBengali } = useLanguage();

  return (
    <div className="p-6 space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>{t('dashboard.title')}</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="mb-4">{t('dashboard.welcome')}</p>
          
          <div className="grid grid-cols-2 gap-4 mb-4">
            <div className="bg-blue-50 p-4 rounded-lg">
              <h3 className="font-semibold">{t('dashboard.totalOrders')}</h3>
              <p className="text-2xl font-bold text-blue-600">1,234</p>
            </div>
            <div className="bg-green-50 p-4 rounded-lg">
              <h3 className="font-semibold">{t('dashboard.totalRevenue')}</h3>
              <p className="text-2xl font-bold text-green-600">$12,345</p>
            </div>
          </div>

          <div className="space-y-2">
            <Button className="w-full">
              {t('common.save')}
            </Button>
            <Button variant="outline" className="w-full">
              {t('common.cancel')}
            </Button>
          </div>

          <div className="mt-4 p-4 bg-gray-50 rounded-lg">
            <p className="text-sm text-gray-600">
              {t('common.loading')} - {language} - {isBengali ? 'Bengali' : 'English'}
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Example with interpolation */}
      <Card>
        <CardHeader>
          <CardTitle>{t('orders.title')}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            <p>{t('orders.customerName')}: John Doe</p>
            <p>{t('orders.orderStatus')}: {t('orders.pending')}</p>
            <p>{t('orders.paymentMethod')}: {t('orders.cash')}</p>
          </div>
        </CardContent>
      </Card>

      {/* Example with error messages */}
      <Card>
        <CardHeader>
          <CardTitle>{t('errors.title', 'Error Messages')}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2 text-red-600">
            <p>{t('errors.required')}</p>
            <p>{t('errors.invalidEmail')}</p>
            <p>{t('errors.networkError')}</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

// Example of how to use translations in a modal
export function ExampleModal() {
  const { t } = useLanguage();

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-lg p-6 max-w-md w-full">
        <h2 className="text-lg font-semibold mb-4">{t('modals.confirm')}</h2>
        <p className="text-gray-600 mb-6">{t('modals.areYouSure')}</p>
        <div className="flex space-x-3">
          <Button className="flex-1">
            {t('common.yes')}
          </Button>
          <Button variant="outline" className="flex-1">
            {t('common.no')}
          </Button>
        </div>
      </div>
    </div>
  );
}

// Example of how to use translations in forms
export function ExampleForm() {
  const { t } = useLanguage();

  return (
    <form className="space-y-4">
      <div>
        <label className="block text-sm font-medium mb-2">
          {t('profile.fullName')}
        </label>
        <input 
          type="text" 
          className="w-full p-2 border rounded-lg"
          placeholder={t('profile.fullName')}
        />
      </div>
      
      <div>
        <label className="block text-sm font-medium mb-2">
          {t('profile.email')}
        </label>
        <input 
          type="email" 
          className="w-full p-2 border rounded-lg"
          placeholder={t('profile.email')}
        />
      </div>

      <Button type="submit" className="w-full">
        {t('common.submit')}
      </Button>
    </form>
  );
}
