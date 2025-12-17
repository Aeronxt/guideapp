'use client'

import React, { useState, useEffect } from 'react';
import { Search, Filter, ArrowUpDown, MoreVertical, Plus, ChevronUp, ChevronDown, FileText, Eye, Edit, Download, Loader2 } from 'lucide-react';
import { useAuth } from '@/contexts/UnifiedAuthContext';
import { supabase } from '@/integrations/supabase/client';
import { CustomerModal } from '@/app/components/customers/CustomerModal';
import { CustomerViewEditModal } from '@/app/components/customers/CustomerViewEditModal';
import { MobileNav } from '@/app/components/layout/MobileNav';
import { useIsMobile } from '@/hooks/use-mobile';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/app/components/ui/dropdown-menu';
import { Button } from '@/app/components/ui/button';
import { useCurrency } from '@/contexts/CurrencyContext';
import { useTheme } from '@/contexts/ThemeContext';
import { transformCustomerDataForExport, downloadCustomerExcel } from '@/lib/customer-export';
import { toast } from 'sonner';

interface Customer {
  id: string;
  customer_name: string | null;
  account_number: string | null;
  email_address: string | null;
  phone_number: string | null;
  additional_contact_name: string | null;
  additional_contact_email: string | null;
  additional_contact_phone_number: string | null;
  billing_address: string | null;
  delivery_address: string | null;
  currency: string | null;
  brand_id: string | null;
  invoice_id: string | null;
  payment_links_id: string | null;
  payment_links_transaction_id: string | null;
  website: string | null;
  business_identification_number_1: string | null;
  business_identification_number_2: string | null;
  business_identification_number_3: string | null;
  credit_limit: number | null;
  due_amount: number | null;
  paid_amount: number | null;
  pending_amount: number | null;
  total_purchases: number | null;
  tracking_numbers: any | null;
  created_at: string | null;
}

// Currency to country mapping
const CURRENCY_TO_COUNTRY: { [key: string]: string } = {
  USD: 'United States',
  AUD: 'Australia',
  BDT: 'Bangladesh',
  EUR: 'European Union',
  GBP: 'United Kingdom',
  CAD: 'Canada',
  JPY: 'Japan',
  INR: 'India',
  SGD: 'Singapore',
  CNY: 'China',
  HKD: 'Hong Kong',
  NZD: 'New Zealand',
  CHF: 'Switzerland',
  SEK: 'Sweden',
  NOK: 'Norway',
  DKK: 'Denmark',
  PLN: 'Poland',
  CZK: 'Czech Republic',
  HUF: 'Hungary',
  TRY: 'Turkey',
  RUB: 'Russia',
  AED: 'United Arab Emirates',
  SAR: 'Saudi Arabia',
  QAR: 'Qatar',
  KWD: 'Kuwait',
  BHD: 'Bahrain',
  JOD: 'Jordan',
  ILS: 'Israel',
  ZAR: 'South Africa',
  EGP: 'Egypt',
  NGN: 'Nigeria',
  KES: 'Kenya',
  GHS: 'Ghana',
  MAD: 'Morocco',
  MXN: 'Mexico',
  BRL: 'Brazil',
  ARS: 'Argentina',
  CLP: 'Chile',
  COP: 'Colombia',
  PEN: 'Peru',
  PKR: 'Pakistan',
  LKR: 'Sri Lanka',
  KRW: 'South Korea',
  THB: 'Thailand',
  VND: 'Vietnam',
  IDR: 'Indonesia',
  MYR: 'Malaysia',
  PHP: 'Philippines'
};

// Currency to country code mapping for flags
const CURRENCY_TO_COUNTRY_CODE: { [key: string]: string } = {
  USD: 'us',
  AUD: 'au',
  BDT: 'bd',
  EUR: 'eu',
  GBP: 'gb',
  CAD: 'ca',
  JPY: 'jp',
  INR: 'in',
  SGD: 'sg',
  CNY: 'cn',
  HKD: 'hk',
  NZD: 'nz',
  CHF: 'ch',
  SEK: 'se',
  NOK: 'no',
  DKK: 'dk',
  PLN: 'pl',
  CZK: 'cz',
  HUF: 'hu',
  TRY: 'tr',
  RUB: 'ru',
  AED: 'ae',
  SAR: 'sa',
  QAR: 'qa',
  KWD: 'kw',
  BHD: 'bh',
  JOD: 'jo',
  ILS: 'il',
  ZAR: 'za',
  EGP: 'eg',
  NGN: 'ng',
  KES: 'ke',
  GHS: 'gh',
  MAD: 'ma',
  MXN: 'mx',
  BRL: 'br',
  ARS: 'ar',
  CLP: 'cl',
  COP: 'co',
  PEN: 'pe',
  PKR: 'pk',
  LKR: 'lk',
  KRW: 'kr',
  THB: 'th',
  VND: 'vn',
  IDR: 'id',
  MYR: 'my',
  PHP: 'ph'
};

// Reusable component for the statistics cards
const StatCard = ({ title, value, percentage, period, isPositive }: {
  title: string;
  value: string;
  percentage: string;
  period: string;
  isPositive: boolean;
}) => {
  const changeColor = isPositive ? 'text-green-500' : 'text-red-500';
  const ChangeIcon = isPositive ? ChevronUp : ChevronDown;

  return (
    <div className="bg-white p-4 rounded-2xl shadow-sm flex-1">
      <div className="flex justify-between items-center">
        <p className="text-sm text-gray-500">{title}</p>
        <div className={`flex items-center text-sm ${changeColor}`}>
          <ChangeIcon size={16} className="mr-1" />
          <span>{percentage}%</span>
        </div>
      </div>
      <p className="text-3xl font-bold mt-2">{value}</p>
      <p className="text-xs text-gray-400 mt-1">{period}</p>
    </div>
  );
};

// Reusable component for status pills
const StatusPill = ({ status }: { status: string }) => {
  const isActive = status === 'Active';
  const bgColor = isActive ? 'bg-green-100' : 'bg-red-100';
  const textColor = isActive ? 'text-green-700' : 'text-red-700';
  const dotColor = isActive ? 'bg-green-500' : 'bg-red-500';

  return (
    <div className={`px-3 py-1 rounded-full text-xs font-medium flex items-center justify-center ${bgColor} ${textColor}`}>
      <span className={`w-2 h-2 rounded-full mr-2 ${dotColor}`}></span>
      {status}
    </div>
  );
};

// Component for country flag and name based on currency
const CountryDisplay = ({ currency }: { currency: string | null }) => {
    const countryName = currency ? CURRENCY_TO_COUNTRY[currency] : 'Unknown';
    const countryCode = currency ? CURRENCY_TO_COUNTRY_CODE[currency] : 'us';
    
    if (!currency || !countryName) {
        return (
            <div className="flex items-center">
                <div className="w-5 h-5 bg-gray-200 rounded-sm mr-2 flex items-center justify-center">
                    <span className="text-xs text-gray-400">?</span>
                </div>
                <span className="text-gray-400">Unknown</span>
            </div>
        );
    }
    
    const flagUrl = `https://flagcdn.com/w20/${countryCode?.toLowerCase()}.png`;
    return (
        <div className="flex items-center">
            <img 
                src={flagUrl} 
                alt={`${countryName} flag`} 
                className="w-5 h-auto mr-2 rounded-sm" 
                onError={(e) => {
                    (e.target as HTMLImageElement).style.display='none';
                    // Show fallback div
                    const fallback = document.createElement('div');
                    fallback.className = 'w-5 h-5 bg-gray-200 rounded-sm mr-2 flex items-center justify-center';
                    fallback.innerHTML = '<span class="text-xs text-gray-400">?</span>';
                    const target = e.target as HTMLImageElement;
                    target.parentNode?.insertBefore(fallback, target);
                }}
            />
            <span>{countryName}</span>
        </div>
    );
};

// Main App Component
export default function CustomersPage() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [reportLoading, setReportLoading] = useState(false);
  const [selectedRows, setSelectedRows] = useState<string[]>([]);
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [isViewEditModalOpen, setIsViewEditModalOpen] = useState(false);
  const [stats, setStats] = useState({
    totalCustomers: 0,
    totalPending: 0,
    totalDue: 0,
    totalPaid: 0,
    churnRate: 0
  });
  const { user, brand } = useAuth();
  const isMobile = useIsMobile();
  const { getCurrencySymbol, formatAmount } = useCurrency();
  const { theme, getThemeVideoPath } = useTheme();
  
  // Check if theme video is active on mobile
  const videoPath = getThemeVideoPath(theme);
  const hasThemeBackground = isMobile && videoPath && theme !== 'none';
  
  const handleSelectAll = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.checked) {
      const allCustomerIds = customers.map(c => c.id);
      setSelectedRows(allCustomerIds);
    } else {
      setSelectedRows([]);
    }
  };

  const handleSelectRow = (id: string) => {
    setSelectedRows(prev => 
      prev.includes(id) ? prev.filter(rowId => rowId !== id) : [...prev, id]
    );
  };

  const handleViewCustomer = (customer: Customer) => {
    console.log('Opening modal for customer:', customer);
    setSelectedCustomer(customer);
    setIsViewEditModalOpen(true);
  };

  const handleCloseViewEditModal = () => {
    setIsViewEditModalOpen(false);
    setSelectedCustomer(null);
  };

  const handleCustomerUpdated = () => {
    fetchCustomers(); // Refresh the customer list
  };

  const generateCustomerReport = async () => {
    if (!brand?.id) {
      toast.error('Brand not found. Please try logging in again.');
      return;
    }

    if (customers.length === 0) {
      toast.error('No customer data available to export.');
      return;
    }

    try {
      setReportLoading(true);
      toast.info('Generating customer report...');

      // Transform customer data for export
      const exportData = transformCustomerDataForExport(customers);

      // Generate and download Excel file
      downloadCustomerExcel(exportData, brand.name || 'Your Brand');

      toast.success(`Successfully generated report for ${customers.length} customers!`);
    } catch (error) {
      console.error('Error generating customer report:', error);
      toast.error('Failed to generate report. Please try again.');
    } finally {
      setReportLoading(false);
    }
  };

  const fetchCustomers = async () => {
    if (!brand?.id) return;
    
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('clientcustomers')
        .select('*')
        .eq('brand_id', brand.id);

      if (error) {
        console.error('Error fetching customers:', error);
        return;
      }

      setCustomers((data || []) as any);
      
      // Calculate stats
      const totalCustomers = data?.length || 0;
      const totalPending = data?.reduce((sum, customer) => sum + (customer.pending_amount || 0), 0) || 0;
      const totalDue = data?.reduce((sum, customer) => sum + (customer.due_amount || 0), 0) || 0;
      const totalPaid = data?.reduce((sum, customer) => sum + (customer.paid_amount || 0), 0) || 0;
      const churnRate = 0; // This would need more complex logic based on last activity
      
      setStats({
        totalCustomers,
        totalPending,
        totalDue,
        totalPaid,
        churnRate
      });
      
    } catch (error) {
      console.error('Error fetching customers:', error);
    } finally {
      setLoading(false);
    }
  };

  // CRITICAL FIX: Wait for profile to be loaded before fetching data
  useEffect(() => {
    if (brand?.id) {
      console.log('👥 Customers: Fetching data for brand:', brand.id);
      fetchCustomers();
    } else {
      console.log('⏳ Customers: Waiting for brand data...');
      setLoading(false);
    }
  }, [brand?.id]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Header />
        <MobileNav />
        <main className={`flex-1 overflow-auto pb-20 md:pb-0 ${isMobile ? 'pt-0' : 'pt-20'}`}>
          <div className="p-4 sm:p-6 lg:p-8 font-sans">
            <div className="max-w-7xl mx-auto">
              <div className="text-center py-10">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
                <p className="mt-4 text-gray-500">Loading customers...</p>
                      </div>
      </div>
        </div>
      </main>

      {/* Customer View/Edit Modal */}
      <CustomerViewEditModal
        customer={selectedCustomer}
        isOpen={isViewEditModalOpen}
        onClose={handleCloseViewEditModal}
        onCustomerUpdated={handleCustomerUpdated}
      />
    </div>
  );
}

  return (
    <div className={`min-h-screen ${hasThemeBackground ? 'bg-transparent' : 'bg-gray-50'}`}>
      <MobileNav />
      <main className={`flex-1 overflow-auto pb-20 md:pb-0 ${isMobile ? 'pt-0' : 'pt-20'}`}>
        <div className="p-4 sm:p-6 lg:p-8 font-sans">
          <div className="max-w-7xl mx-auto">
        
        {/* Header */}
        <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-800">Customers</h1>
          </div>
          <div className="flex items-center space-x-2 mt-4 sm:mt-0 w-full sm:w-auto">
            <div className="relative flex-grow sm:flex-grow-0">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
              <input type="text" placeholder="Quick search..." className="pl-11 pr-4 py-2 w-full sm:w-48 border rounded-full focus:ring-2 focus:ring-blue-500 focus:outline-none" />
            </div>
            <button 
              onClick={generateCustomerReport}
              disabled={reportLoading || loading || customers.length === 0}
              className="flex items-center px-4 py-2 border rounded-full bg-white text-gray-700 hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200"
            >
              {reportLoading ? (
                <>
                  <Loader2 size={16} className="mr-2 animate-spin" />
                  Generating...
                </>
              ) : (
                <>
                  <Download size={16} className="mr-2" />
                  Generate Report
                </>
              )}
            </button>
            <CustomerModal onCustomerAdded={fetchCustomers} />
          </div>
        </header>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <StatCard title="Total Customers" value={stats.totalCustomers.toString()} percentage="0.0" period="All registered users" isPositive={true} />
          <StatCard title="Pending Orders" value={formatAmount(stats.totalPending)} percentage="0.0" period="Orders awaiting payment" isPositive={false} />
          <StatCard title="Total Due" value={formatAmount(stats.totalDue)} percentage="0.0" period="Outstanding balance" isPositive={false} />
          <StatCard title="Total Paid" value={formatAmount(stats.totalPaid)} percentage="0.0" period="Successfully paid orders" isPositive={true} />
        </div>

        {/* Customer List Section */}
        <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
          <div className="p-4 flex justify-between items-center border-b">
            <h2 className="text-lg font-semibold text-gray-800">Customer List</h2>
            <div className="flex items-center space-x-2">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                <input type="text" placeholder="Search..." className="pl-10 pr-4 py-1.5 border rounded-full text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none" />
              </div>
              <button className="flex items-center px-3 py-1.5 border rounded-full bg-white text-gray-600 hover:bg-gray-100 text-sm">
                <Filter size={14} className="mr-2" />
                Filter
              </button>
              <button className="flex items-center px-3 py-1.5 border rounded-full bg-white text-gray-600 hover:bg-gray-100 text-sm">
                <ArrowUpDown size={14} className="mr-2" />
                Sort By
              </button>
            </div>
          </div>
          
          {/* Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left text-gray-500">
              <thead className="bg-gray-50 text-xs text-gray-700 uppercase">
                <tr>
                  <th scope="col" className="p-4">
                    <input 
                      type="checkbox" 
                      className="form-checkbox h-4 w-4 text-blue-600 rounded"
                      onChange={handleSelectAll}
                      checked={selectedRows.length === customers.length && customers.length > 0}
                      disabled={customers.length === 0}
                    />
                  </th>
                  <th scope="col" className="px-6 py-3">Customer ID</th>
                  <th scope="col" className="px-6 py-3">Customer Information</th>
                  <th scope="col" className="px-6 py-3">Country</th>
                  <th scope="col" className="px-6 py-3">Total Purchases</th>
                  <th scope="col" className="px-6 py-3">Pending Orders</th>
                  <th scope="col" className="px-6 py-3">Total Due</th>
                  <th scope="col" className="px-6 py-3">Total Paid</th>
                  <th scope="col" className="px-6 py-3">Status</th>
                  <th scope="col" className="px-6 py-3"></th>
                </tr>
              </thead>
              <tbody>
                {customers.length > 0 ? (
                  customers.map((customer) => (
                    <tr key={customer.id} className="bg-white border-b hover:bg-gray-50">
                      <td className="p-4">
                        <input 
                          type="checkbox" 
                          className="form-checkbox h-4 w-4 text-blue-600 rounded"
                          checked={selectedRows.includes(customer.id)}
                          onChange={() => handleSelectRow(customer.id)}
                        />
                      </td>
                      <td className="px-6 py-4 font-medium text-gray-900 whitespace-nowrap">
                        {customer.account_number || `#${customer.id.substring(0, 8)}`}
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center">
                          <div>
                            <div className="text-base font-semibold text-gray-800">{customer.customer_name}</div>
                            <div className="font-normal text-gray-500">{customer.email_address}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <CountryDisplay currency={customer.currency} />
                      </td>
                      <td className="px-6 py-4">
                        <span className="font-medium">
                          {formatAmount(customer.total_purchases || 0)}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`font-medium ${(customer.pending_amount || 0) > 0 ? 'text-orange-600' : 'text-gray-500'}`}>
                          {formatAmount(customer.pending_amount || 0)}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`font-medium ${(customer.due_amount || 0) > 0 ? 'text-red-600' : 'text-gray-500'}`}>
                          {formatAmount(customer.due_amount || 0)}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`font-medium ${(customer.paid_amount || 0) > 0 ? 'text-green-600' : 'text-gray-500'}`}>
                          {formatAmount(customer.paid_amount || 0)}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <StatusPill status="Active" />
                      </td>
                      <td className="px-6 py-4">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                              <MoreVertical className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => handleViewCustomer(customer)}>
                              <Eye className="mr-2 h-4 w-4" />
                              View Details
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => handleViewCustomer(customer)}>
                              <Edit className="mr-2 h-4 w-4" />
                              Edit Customer
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={9} className="text-center py-10 text-gray-500">
                      No customer data available.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
        </div>
      </main>

      {/* Customer View/Edit Modal */}
      <CustomerViewEditModal
        customer={selectedCustomer}
        isOpen={isViewEditModalOpen}
        onClose={handleCloseViewEditModal}
        onCustomerUpdated={handleCustomerUpdated}
      />
    </div>
  );
} 