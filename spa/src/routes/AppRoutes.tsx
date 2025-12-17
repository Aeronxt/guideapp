import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { ProtectedRoute } from '../components/ProtectedRoute';

import HomePage from '@/app/page';
import SignInPage from '@/app/auth/signin/page';
import DashboardPage from '@/app/dashboard/page';
import ItemsPage from '@/app/items/page';
import ItemsAddPage from '@/app/items/add/page';
import OrdersPage from '@/app/orders/page';
import OrdersCreatePage from '@/app/orders/create/page';
import CustomersPage from '@/app/customers/page';
import ReportsPage from '@/app/reports/page';
import SettingsPage from '@/app/settings/page';
import ProfilePage from '@/app/profile/page';
import SpenspointsPage from '@/app/spenspoints/page';
import SuppliersPage from '@/app/suppliers/page';
import TeamPage from '@/app/team/page';
import TeamDemoPage from '@/app/team-demo/page';
import JoinTeamPage from '@/app/join-team/page';
import ClientCustomersPage from '@/app/clientcustomers/page';
import AdminTemplateSettingsPage from '@/app/admin/template-settings/page';
import AdminShippingCredentialsPage from '@/app/admin/shipping-credentials/page';
import DebugPathaoTokenPage from '@/app/debug/pathao-token/page';
import InvoicingPage from '@/app/invoicing/page';
import PayTokenPage from '@/app/pay/[token]/page';
import PayTokenFailedPage from '@/app/pay/[token]/failed/page';
import PayTokenDebugPage from '@/app/pay/[token]/debug/page';
import PayErrorPage from '@/app/pay/error/page';
import PaymentErrorPage from '@/app/payment-error/page';
import PaymentSuccessPage from '@/app/payment-success/[transId]/page';
import TestBillingPage from '@/app/test-billing/page';
import TestPathaoPage from '@/app/test-pathao/page';
import TestPaymentPage from '@/app/test-payment/page';
import TestRoutexpressPage from '@/app/test-routexpress/page';
import TestSimplePaymentPage from '@/app/test-simple-payment/page';
import TestToastPage from '@/app/test-toast/page';
import MyListingsPage from '@/app/my-listings/page';
import CalendarPage from '@/app/calendar/page';
import AppleInAppPlaygroundPage from '@/app/appleinapp/page';
import SubscriptionsPage from '@/app/subscriptions/page';

export const AppRoutes: React.FC = () => {
  return (
    <Routes>
      {/* Root: mirror Next.js behaviour of redirecting to /auth/signin */}
      <Route path="/" element={<HomePage />} />

      {/* Auth - Public routes */}
      <Route path="/auth/signin" element={<SignInPage />} />
      <Route path="/join-team" element={<JoinTeamPage />} />

      {/* Core app routes - Protected */}
      <Route 
        path="/dashboard" 
        element={
          <ProtectedRoute>
            <DashboardPage />
          </ProtectedRoute>
        } 
      />
      <Route 
        path="/items" 
        element={
          <ProtectedRoute>
            <ItemsPage />
          </ProtectedRoute>
        } 
      />
      <Route 
        path="/items/add" 
        element={
          <ProtectedRoute>
            <ItemsAddPage />
          </ProtectedRoute>
        } 
      />
      <Route 
        path="/orders" 
        element={
          <ProtectedRoute>
            <OrdersPage />
          </ProtectedRoute>
        } 
      />
      <Route 
        path="/orders/create" 
        element={
          <ProtectedRoute>
            <OrdersCreatePage />
          </ProtectedRoute>
        } 
      />
      <Route 
        path="/customers" 
        element={
          <ProtectedRoute>
            <CustomersPage />
          </ProtectedRoute>
        } 
      />
      <Route 
        path="/reports" 
        element={
          <ProtectedRoute>
            <ReportsPage />
          </ProtectedRoute>
        } 
      />
      <Route 
        path="/settings" 
        element={
          <ProtectedRoute>
            <SettingsPage />
          </ProtectedRoute>
        } 
      />
      <Route 
        path="/profile" 
        element={
          <ProtectedRoute>
            <ProfilePage />
          </ProtectedRoute>
        } 
      />
      <Route 
        path="/spenspoints" 
        element={
          <ProtectedRoute>
            <SpenspointsPage />
          </ProtectedRoute>
        } 
      />
      <Route 
        path="/suppliers" 
        element={
          <ProtectedRoute>
            <SuppliersPage />
          </ProtectedRoute>
        } 
      />
      <Route 
        path="/team" 
        element={
          <ProtectedRoute>
            <TeamPage />
          </ProtectedRoute>
        } 
      />
      <Route 
        path="/clientcustomers" 
        element={
          <ProtectedRoute>
            <ClientCustomersPage />
          </ProtectedRoute>
        } 
      />
      <Route 
        path="/team-demo" 
        element={
          <ProtectedRoute>
            <TeamDemoPage />
          </ProtectedRoute>
        } 
      />
      <Route
        path="/my-listings"
        element={
          <ProtectedRoute>
            <MyListingsPage />
          </ProtectedRoute>
        }
      />

      {/* Admin - Protected */}
      <Route 
        path="/admin/template-settings" 
        element={
          <ProtectedRoute>
            <AdminTemplateSettingsPage />
          </ProtectedRoute>
        } 
      />
      <Route 
        path="/calendar" 
        element={
          <ProtectedRoute>
            <CalendarPage />
          </ProtectedRoute>
        } 
      />
      <Route 
        path="/admin/shipping-credentials" 
        element={
          <ProtectedRoute>
            <AdminShippingCredentialsPage />
          </ProtectedRoute>
        } 
      />

      {/* Invoicing and debug - Protected */}
      <Route 
        path="/invoicing" 
        element={
          <ProtectedRoute>
            <InvoicingPage />
          </ProtectedRoute>
        } 
      />
      <Route 
        path="/debug/pathao-token" 
        element={
          <ProtectedRoute>
            <DebugPathaoTokenPage />
          </ProtectedRoute>
        } 
      />

      {/* Payment flows */}
      <Route path="/pay/error" element={<PayErrorPage />} />
      <Route path="/pay/:token" element={<PayTokenPage />} />
      <Route path="/pay/:token/failed" element={<PayTokenFailedPage />} />
      <Route path="/pay/:token/debug" element={<PayTokenDebugPage />} />
      <Route path="/payment-error" element={<PaymentErrorPage />} />
      <Route path="/payment-success/:transId" element={<PaymentSuccessPage />} />

      {/* Test and demo routes - Protected */}
      <Route 
        path="/test-billing" 
        element={
          <ProtectedRoute>
            <TestBillingPage />
          </ProtectedRoute>
        } 
      />
      <Route 
        path="/test-pathao" 
        element={
          <ProtectedRoute>
            <TestPathaoPage />
          </ProtectedRoute>
        } 
      />
      <Route 
        path="/test-payment" 
        element={
          <ProtectedRoute>
            <TestPaymentPage />
          </ProtectedRoute>
        } 
      />
      <Route 
        path="/test-routexpress" 
        element={
          <ProtectedRoute>
            <TestRoutexpressPage />
          </ProtectedRoute>
        } 
      />
      <Route 
        path="/test-simple-payment" 
        element={
          <ProtectedRoute>
            <TestSimplePaymentPage />
          </ProtectedRoute>
        } 
      />
      <Route 
        path="/test-toast" 
        element={
          <ProtectedRoute>
            <TestToastPage />
          </ProtectedRoute>
        } 
      />
      <Route 
        path="/appleinapp" 
        element={
          <ProtectedRoute>
            <AppleInAppPlaygroundPage />
          </ProtectedRoute>
        } 
      />
      <Route 
        path="/subscriptions" 
        element={
          <ProtectedRoute>
            <SubscriptionsPage />
          </ProtectedRoute>
        } 
      />

      {/* Fallback */}
      <Route path="*" element={<Navigate to="/auth/signin" replace />} />
    </Routes>
  );
};
