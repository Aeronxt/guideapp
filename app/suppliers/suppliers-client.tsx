'use client'

import React, { useState, useEffect, useRef } from 'react';
import { AdminLayout } from '@/app/components/layout/AdminLayout';
import { Button } from '@/app/components/ui/button';
import { Input } from '@/app/components/ui/input';
import { Textarea } from '@/app/components/ui/textarea';
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from '@/app/components/ui/table';
import { Card, CardContent, CardHeader, CardTitle } from '@/app/components/ui/card';
import { Badge } from '@/app/components/ui/badge';
import { Label } from '@/app/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/app/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/app/components/ui/dialog';
import { Plus, Search, Edit, Trash2, Package, MapPin, Phone, Mail, Globe, User, Factory, Building, Truck, AlertCircle, X, ChevronLeft, Check } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { Tables } from '@/integrations/supabase/types';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/UnifiedAuthContext';
import { useCurrency } from '@/contexts/CurrencyContext';
import { useTheme } from '@/contexts/ThemeContext';
import { MobileSuppliersView } from '@/app/components/suppliers/MobileSuppliersView';
import { MobileSupplierModal } from '@/app/components/suppliers/MobileSupplierModal';

type Supplier = Tables<'suppliers_locations'>;

const supplierTypes = [
  'Manufacturer',
  'Wholesaler',
  'Distributor',
  'Raw Material Supplier',
  'Packaging Supplier',
  'Logistics Partner',
  'Drop Shipper',
  'Private Label',
  'Importer',
  'Exporter',
  'Local Vendor',
  'International Supplier'
];

const statusOptions = [
  { value: 'active', label: 'Active', color: 'bg-green-100 text-green-800' },
  { value: 'inactive', label: 'Inactive', color: 'bg-gray-100 text-gray-800' },
  { value: 'pending', label: 'Pending', color: 'bg-yellow-100 text-yellow-800' }
];

const SuppliersClient = () => {
  const { profile } = useAuth();
  const { currency } = useCurrency();
  const { toast } = useToast();
  const { theme, getThemeVideoPath } = useTheme();
  
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState<Supplier | null>(null);
  const [isMobile, setIsMobile] = useState(false);
  
  // Check if theme video is active on mobile
  const videoPath = getThemeVideoPath(theme);
  const hasThemeBackground = isMobile && videoPath && theme !== 'none';
  
  const [formData, setFormData] = useState({
    supplier_name: '',
    supplier_type: '',
    contact_person: '',
    email: '',
    phone: '',
    address: '',
    website: '',
    notes: '',
    status: 'active'
  });

  // Detect mobile viewport
  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };
    
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  // Fetch suppliers for the current brand
  const fetchSuppliers = async () => {
    if (!profile?.brand_id) return;

    try {
      const { data, error } = await supabase
        .from('suppliers_locations')
        .select('*')
        .eq('brand_id', profile.brand_id)
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error fetching suppliers:', error);
        return;
      }

      setSuppliers(data || []);
      
      // Update product counts for all suppliers
      await updateSupplierProductCounts(data || []);
    } catch (error) {
      console.error('Error in fetchSuppliers:', error);
    } finally {
      setLoading(false);
    }
  };

  // Update supplier product counts based on actual products in clothes table
  const updateSupplierProductCounts = async (suppliersToUpdate: Supplier[]) => {
    if (!profile?.brand_id) return;

    try {
      for (const supplier of suppliersToUpdate) {
        const { count, error } = await supabase
          .from('clothes')
          .select('*', { count: 'exact', head: true })
          .eq('brand_id', profile.brand_id)
          .eq('supplier_id', supplier.id);

        if (!error && count !== null && count !== supplier.total_products_supplied) {
          await supabase
            .from('suppliers_locations')
            .update({ 
              total_products_supplied: count,
              updated_at: new Date().toISOString()
            })
            .eq('id', supplier.id);
        }
      }
    } catch (error) {
      console.error('Error updating supplier product counts:', error);
    }
  };

  // CRITICAL FIX: Wait for profile to be loaded before fetching data
  useEffect(() => {
    if (profile?.brand_id) {
      console.log('🏭 Suppliers: Fetching data for brand:', profile.brand_id);
      fetchSuppliers();
    } else {
      console.log('⏳ Suppliers: Waiting for profile data...');
      setLoading(false);
    }
  }, [profile?.brand_id]);

  // Handle form submission
  const handleSubmit = async () => {
    if (!profile?.brand_id) {
      toast({
        title: "Error",
        description: "Brand information not found.",
        variant: "destructive",
      });
      return;
    }

    if (!formData.supplier_name.trim() || !formData.supplier_type) {
      toast({
        title: "Error",
        description: "Please fill in supplier name and type.",
        variant: "destructive",
      });
      return;
    }

    try {
      if (editingSupplier) {
        // Update existing supplier
        const { data, error } = await supabase
          .from('suppliers_locations')
          .update({
            supplier_name: formData.supplier_name.trim(),
            supplier_type: formData.supplier_type,
            contact_person: formData.contact_person.trim() || null,
            email: formData.email.trim() || null,
            phone: formData.phone.trim() || null,
            address: formData.address.trim() || null,
            website: formData.website.trim() || null,
            notes: formData.notes.trim() || null,
            status: formData.status,
            updated_at: new Date().toISOString()
          })
          .eq('id', editingSupplier.id)
          .select()
          .single();

        if (error) throw error;

        setSuppliers(prev => prev.map(supplier => 
          supplier.id === editingSupplier.id ? data : supplier
        ));

        toast({
          title: "Supplier Updated",
          description: `"${formData.supplier_name}" has been updated successfully.`,
        });
      } else {
        // Add new supplier
        const { data, error } = await supabase
          .from('suppliers_locations')
          .insert({
            brand_id: profile.brand_id,
            supplier_name: formData.supplier_name.trim(),
            supplier_type: formData.supplier_type,
            contact_person: formData.contact_person.trim() || null,
            email: formData.email.trim() || null,
            phone: formData.phone.trim() || null,
            address: formData.address.trim() || null,
            website: formData.website.trim() || null,
            notes: formData.notes.trim() || null,
            status: formData.status,
            total_products_supplied: 0
          })
          .select()
          .single();

        if (error) {
          if (error.code === '23505') { // Unique constraint violation
            toast({
              title: "Supplier Already Exists",
              description: `A supplier named "${formData.supplier_name}" already exists.`,
              variant: "destructive",
            });
            return;
          }
          throw error;
        }

        setSuppliers(prev => [data, ...prev]);

        toast({
          title: "Supplier Added",
          description: `"${formData.supplier_name}" has been added successfully.`,
        });
      }

      resetForm();
    } catch (error) {
      console.error('Error saving supplier:', error);
      toast({
        title: "Error",
        description: "Failed to save supplier. Please try again.",
        variant: "destructive",
      });
    }
  };

  // Handle supplier deletion
  const handleDelete = async (supplier: Supplier) => {
    if (!confirm(`Are you sure you want to delete "${supplier.supplier_name}"? This action cannot be undone.`)) {
      return;
    }

    try {
      const { error } = await supabase
        .from('suppliers_locations')
        .delete()
        .eq('id', supplier.id);

      if (error) throw error;

      setSuppliers(prev => prev.filter(s => s.id !== supplier.id));

      toast({
        title: "Supplier Deleted",
        description: `"${supplier.supplier_name}" has been deleted.`,
      });
    } catch (error) {
      console.error('Error deleting supplier:', error);
      toast({
        title: "Error",
        description: "Failed to delete supplier. Please try again.",
        variant: "destructive",
      });
    }
  };

  // Reset form
  const resetForm = () => {
    setFormData({
      supplier_name: '',
      supplier_type: '',
      contact_person: '',
      email: '',
      phone: '',
      address: '',
      website: '',
      notes: '',
      status: 'active'
    });
    setEditingSupplier(null);
    setShowAddDialog(false);
  };

  // Start editing
  const startEdit = (supplier: Supplier) => {
    setFormData({
      supplier_name: supplier.supplier_name,
      supplier_type: supplier.supplier_type,
      contact_person: supplier.contact_person || '',
      email: supplier.email || '',
      phone: supplier.phone || '',
      address: supplier.address || '',
      website: supplier.website || '',
      notes: supplier.notes || '',
      status: supplier.status || 'active'
    });
    setEditingSupplier(supplier);
    setShowAddDialog(true);
  };

  // Filter suppliers
  const filteredSuppliers = suppliers.filter(supplier =>
    supplier.supplier_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    supplier.supplier_type.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (supplier.contact_person && supplier.contact_person.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  // Calculate statistics
  const stats = {
    total: suppliers.length,
    active: suppliers.filter(s => s.status === 'active').length,
    inactive: suppliers.filter(s => s.status === 'inactive').length,
    pending: suppliers.filter(s => s.status === 'pending').length,
    totalProducts: suppliers.reduce((sum, s) => sum + (s.total_products_supplied || 0), 0)
  };

  // Mobile View
  if (isMobile) {
    return (
      <AdminLayout>
        <MobileSuppliersView
          suppliers={filteredSuppliers}
          loading={loading}
          searchTerm={searchTerm}
          setSearchTerm={setSearchTerm}
          stats={stats}
          onEdit={startEdit}
          onDelete={handleDelete}
          onAddNew={() => setShowAddDialog(true)}
        />
        <MobileSupplierModal
          isOpen={showAddDialog}
          onClose={resetForm}
          onSubmit={handleSubmit}
          formData={formData}
          setFormData={setFormData}
          editingSupplier={editingSupplier}
          supplierTypes={supplierTypes}
          statusOptions={statusOptions}
        />
      </AdminLayout>
    );
  }

  // Desktop View
  return (
    <AdminLayout>
      <div className={`p-4 sm:p-6 lg:p-8 font-sans min-h-screen ${hasThemeBackground ? 'bg-transparent' : 'bg-gray-50'}`}>
        <div className="max-w-7xl mx-auto">
        
          {/* Header Section */}
          <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6">
            <div>
              <h1 className="text-2xl font-bold text-gray-800">Suppliers</h1>
            </div>
            <div className="flex items-center space-x-2 mt-4 sm:mt-0 w-full sm:w-auto">
              <div className="relative flex-grow sm:flex-grow-0">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
                <input 
                  type="text" 
                  placeholder="Quick search..." 
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-11 pr-4 py-2 w-full sm:w-48 border rounded-full focus:ring-2 focus:ring-blue-500 focus:outline-none" 
                />
              </div>
              <Button 
                onClick={() => setShowAddDialog(true)}
                className="flex items-center px-4 py-2 rounded-full bg-blue-600 text-white hover:bg-blue-700"
              >
                <Plus size={16} className="mr-2" />
                Add New Supplier
              </Button>
            </div>
          </header>

          {/* Stats Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 mb-6">
            <div className="bg-white p-4 rounded-2xl shadow-sm flex-1">
              <div className="flex justify-between items-center">
                <p className="text-sm text-gray-500">Total Suppliers</p>
              </div>
              <p className="text-3xl font-bold mt-2">{stats.total}</p>
              <p className="text-xs text-gray-400 mt-1">All registered suppliers</p>
            </div>

            <div className="bg-white p-4 rounded-2xl shadow-sm flex-1">
              <div className="flex justify-between items-center">
                <p className="text-sm text-gray-500">Active</p>
              </div>
              <p className="text-3xl font-bold mt-2">{stats.active}</p>
              <p className="text-xs text-gray-400 mt-1">Currently active</p>
            </div>

            <div className="bg-white p-4 rounded-2xl shadow-sm flex-1">
              <div className="flex justify-between items-center">
                <p className="text-sm text-gray-500">Pending</p>
              </div>
              <p className="text-3xl font-bold mt-2">{stats.pending}</p>
              <p className="text-xs text-gray-400 mt-1">Awaiting approval</p>
            </div>

            <div className="bg-white p-4 rounded-2xl shadow-sm flex-1">
              <div className="flex justify-between items-center">
                <p className="text-sm text-gray-500">Inactive</p>
              </div>
              <p className="text-3xl font-bold mt-2">{stats.inactive}</p>
              <p className="text-xs text-gray-400 mt-1">Not currently active</p>
            </div>

            <div className="bg-white p-4 rounded-2xl shadow-sm flex-1">
              <div className="flex justify-between items-center">
                <p className="text-sm text-gray-500">Products</p>
              </div>
              <p className="text-3xl font-bold mt-2">{stats.totalProducts}</p>
              <p className="text-xs text-gray-400 mt-1">Total products supplied</p>
            </div>
          </div>

          {/* Suppliers List Section */}
          <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
            <div className="p-4 flex justify-between items-center border-b">
              <h2 className="text-lg font-semibold text-gray-800">Supplier List</h2>
              <div className="flex items-center space-x-2">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                  <input 
                    type="text" 
                    placeholder="Search..." 
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10 pr-4 py-1.5 border rounded-full text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none" 
                  />
                </div>
              </div>
            </div>
          
            {/* Table */}
            <div className="overflow-x-auto">
              {loading ? (
                <div className="text-center py-10">
                  <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
                  <p className="mt-4 text-gray-500">Loading suppliers...</p>
                </div>
              ) : filteredSuppliers.length === 0 ? (
                <div className="text-center py-10 text-gray-500">
                  No suppliers found.
                </div>
              ) : (
                <table className="w-full text-sm text-left text-gray-500">
                  <thead className="bg-gray-50 text-xs text-gray-700 uppercase">
                    <tr>
                      <th scope="col" className="px-6 py-3">Supplier Name</th>
                      <th scope="col" className="px-6 py-3">Type</th>
                      <th scope="col" className="px-6 py-3">Contact Information</th>
                      <th scope="col" className="px-6 py-3">Location</th>
                      <th scope="col" className="px-6 py-3">Products</th>
                      <th scope="col" className="px-6 py-3">Status</th>
                      <th scope="col" className="px-6 py-3"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredSuppliers.map((supplier) => {
                      const statusInfo = statusOptions.find(s => s.value === supplier.status) || statusOptions[0];
                      
                      return (
                        <tr key={supplier.id} className="bg-white border-b hover:bg-gray-50">
                          <td className="px-6 py-4">
                            <div className="flex items-center">
                              <div>
                                <div className="text-base font-semibold text-gray-800">{supplier.supplier_name}</div>
                                {supplier.contact_person && (
                                  <div className="font-normal text-gray-500 flex items-center gap-1 mt-0.5">
                                    <User className="w-3 h-3" />
                                    {supplier.contact_person}
                                  </div>
                                )}
                              </div>
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <span className="text-sm text-gray-900">{supplier.supplier_type}</span>
                          </td>
                          <td className="px-6 py-4">
                            <div className="space-y-1">
                              {supplier.email && (
                                <div className="text-sm text-gray-600 flex items-center gap-1">
                                  <Mail className="w-3 h-3" />
                                  {supplier.email}
                                </div>
                              )}
                              {supplier.phone && (
                                <div className="text-sm text-gray-600 flex items-center gap-1">
                                  <Phone className="w-3 h-3" />
                                  {supplier.phone}
                                </div>
                              )}
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            {supplier.address ? (
                              <div className="text-sm text-gray-600 flex items-center gap-1">
                                <MapPin className="w-3 h-3" />
                                <span>{supplier.address.length > 30 
                                  ? `${supplier.address.substring(0, 30)}...` 
                                  : supplier.address}</span>
                              </div>
                            ) : (
                              <span className="text-gray-400 text-sm">No address</span>
                            )}
                          </td>
                          <td className="px-6 py-4">
                            <span className="font-medium text-gray-900">{supplier.total_products_supplied || 0}</span>
                          </td>
                          <td className="px-6 py-4">
                            <div className={`px-3 py-1 rounded-full text-xs font-medium flex items-center justify-center w-fit ${statusInfo.color}`}>
                              <span className={`w-2 h-2 rounded-full mr-2 ${
                                supplier.status === 'active' ? 'bg-green-500' : 
                                supplier.status === 'pending' ? 'bg-yellow-500' : 
                                'bg-gray-500'
                              }`}></span>
                              {statusInfo.label}
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-2">
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => startEdit(supplier)}
                                className="h-8 w-8 p-0"
                              >
                                <Edit className="w-4 h-4" />
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => handleDelete(supplier)}
                                className="h-8 w-8 p-0 text-red-600 hover:text-red-700 hover:bg-red-50"
                              >
                                <Trash2 className="w-4 h-4" />
                              </Button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Add/Edit Supplier Dialog */}
      <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
          <DialogContent className="sm:max-w-2xl">
            <DialogHeader>
              <DialogTitle>
                {editingSupplier ? 'Edit Supplier' : 'Add New Supplier'}
              </DialogTitle>
            </DialogHeader>
            
            <div className="grid gap-6 py-4">
              {/* Basic Information */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="supplier_name">Supplier Name *</Label>
                  <Input
                    id="supplier_name"
                    value={formData.supplier_name}
                    onChange={(e) => setFormData(prev => ({ ...prev, supplier_name: e.target.value }))}
                    placeholder="Enter supplier name"
                  />
                </div>
                
                <div>
                  <Label htmlFor="supplier_type">Supplier Type *</Label>
                  <Select 
                    value={formData.supplier_type} 
                    onValueChange={(value) => setFormData(prev => ({ ...prev, supplier_type: value }))}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select supplier type" />
                    </SelectTrigger>
                    <SelectContent>
                      {supplierTypes.map((type) => (
                        <SelectItem key={type} value={type}>
                          {type}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Contact Information */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="contact_person">Contact Person</Label>
                  <Input
                    id="contact_person"
                    value={formData.contact_person}
                    onChange={(e) => setFormData(prev => ({ ...prev, contact_person: e.target.value }))}
                    placeholder="Contact person name"
                  />
                </div>
                
                <div>
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
                    placeholder="supplier@example.com"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="phone">Phone</Label>
                  <Input
                    id="phone"
                    value={formData.phone}
                    onChange={(e) => setFormData(prev => ({ ...prev, phone: e.target.value }))}
                    placeholder="Phone number"
                  />
                </div>
                
                <div>
                  <Label htmlFor="website">Website</Label>
                  <Input
                    id="website"
                    value={formData.website}
                    onChange={(e) => setFormData(prev => ({ ...prev, website: e.target.value }))}
                    placeholder="https://supplier-website.com"
                  />
                </div>
              </div>

              {/* Address */}
              <div>
                <Label htmlFor="address">Address</Label>
                <Textarea
                  id="address"
                  value={formData.address}
                  onChange={(e) => setFormData(prev => ({ ...prev, address: e.target.value }))}
                  placeholder="Supplier address"
                  rows={2}
                />
              </div>

              {/* Status */}
              <div>
                <Label htmlFor="status">Status</Label>
                <Select 
                  value={formData.status} 
                  onValueChange={(value) => setFormData(prev => ({ ...prev, status: value }))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {statusOptions.map((status) => (
                      <SelectItem key={status.value} value={status.value}>
                        {status.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Notes */}
              <div>
                <Label htmlFor="notes">Notes</Label>
                <Textarea
                  id="notes"
                  value={formData.notes}
                  onChange={(e) => setFormData(prev => ({ ...prev, notes: e.target.value }))}
                  placeholder="Additional notes about this supplier"
                  rows={3}
                />
              </div>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={resetForm}>
                Cancel
              </Button>
              <Button 
                type="button" 
                onClick={handleSubmit}
                disabled={!formData.supplier_name.trim() || !formData.supplier_type}
              >
                {editingSupplier ? 'Update Supplier' : 'Add Supplier'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
    </AdminLayout>
  );
};

export default SuppliersClient;
