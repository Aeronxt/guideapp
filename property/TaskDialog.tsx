'use client'

import React, { useState, useEffect, useRef } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/app/components/ui/dialog';
import { Button } from '@/app/components/ui/button';
import { Input } from '@/app/components/ui/input';
import { Label } from '@/app/components/ui/label';
import { Textarea } from '@/app/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/app/components/ui/select';
import { Card, CardContent } from '@/app/components/ui/card';
import { Badge } from '@/app/components/ui/badge';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useIsMobile } from '@/hooks/use-mobile';
import { useAuth } from '@/contexts/UnifiedAuthContext';
import { Tables } from '@/integrations/supabase/types';
import { 
  Home, 
  MapPin, 
  Search,
  X,
  Calendar as CalendarIcon,
  Clock,
  Sparkles,
  Refrigerator,
  KeyRound,
  Wrench,
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  FileText,
  UserCircle
} from 'lucide-react';
import Image from 'next/image';

// Property type - using any since 'properties' table may not be in generated types yet
type Property = any;
// Task type - using any since 'taskforproperty' table may not be in generated types yet
type Task = any;

interface TaskDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  task?: Task | null;
}

const taskTypeIcons: Record<string, any> = {
  cleaning: Sparkles,
  booking: CalendarIcon,
  maintenance: Wrench,
  checkin: KeyRound,
  checkup: KeyRound,
  repair: Refrigerator,
  inspection: AlertTriangle,
  other: CheckCircle2
};

const taskTypeLabels: Record<string, string> = {
  cleaning: 'Cleaning',
  booking: 'Booking',
  maintenance: 'Maintenance',
  checkin: 'Check-in',
  checkup: 'Check-up',
  repair: 'Repair',
  inspection: 'Inspection',
  other: 'Other'
};

// Modern UI Components matching create order style
const ModernCardHeader = ({ icon: Icon, title, children }: { icon: React.ComponentType<any>; title: string; children?: React.ReactNode }) => (
  <div className="flex items-center gap-3 mb-6">
    <Icon className="w-6 h-6 text-indigo-600" />
    <h3 className="text-xl font-bold text-gray-900">{title}</h3>
    <div>{children}</div>
  </div>
);

const ModernInput = ({ 
  label, 
  name, 
  type = "text", 
  placeholder, 
  value, 
  onChange, 
  required = false, 
  icon: Icon
}: { 
  label: string; 
  name: string; 
  type?: string; 
  placeholder?: string; 
  value: string; 
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void; 
  required?: boolean; 
  icon?: React.ComponentType<any>;
}) => (
  <div>
    <label htmlFor={name} className="block text-sm font-semibold text-gray-600 mb-2 ml-4">
      {label} {required && <span className="text-red-500">*</span>}
    </label>
    <div className="relative">
       {Icon && <Icon className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400 pointer-events-none"/>}
       <input
        type={type}
        id={name}
        name={name}
        placeholder={placeholder}
        value={value}
        onChange={onChange}
        className={`w-full ${Icon ? 'pl-11' : 'pl-6'} pr-6 py-3 bg-white border border-gray-200 rounded-full shadow-sm focus:ring-2 focus:ring-indigo-400 focus:border-transparent transition-all duration-300 ease-in-out`}
      />
    </div>
  </div>
);

const ModernSelect = ({ 
  label, 
  options, 
  value, 
  onValueChange,
  placeholder = "Select an option"
}: { 
  label: string; 
  options: { value: string; label: string }[]; 
  value: string;
  onValueChange: (value: string) => void;
  placeholder?: string;
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const selectedOption = options.find(option => option.value === value);

  return (
    <div className="relative" ref={dropdownRef}>
      <label className="block text-sm font-semibold text-gray-600 mb-2 ml-4">
        {label}
      </label>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="w-full pl-6 pr-11 py-3 bg-white border border-gray-200 rounded-full shadow-sm focus:ring-2 focus:ring-indigo-400 focus:border-transparent transition-all duration-300 ease-in-out text-left"
      >
        <span className="block truncate">
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400 pointer-events-none" />
      </button>
      {isOpen && (
        <div className="absolute z-50 w-full mt-1 bg-white border border-gray-200 rounded-2xl shadow-lg max-h-64 overflow-auto overscroll-contain">
          <ul className="py-2">
            {options.length > 0 ? (
              options.map((option) => (
                <li key={option.value}>
                  <button
                    type="button"
                    onClick={() => {
                      onValueChange(option.value);
                      setIsOpen(false);
                    }}
                    className="w-full px-6 py-3 text-left hover:bg-indigo-50 focus:bg-indigo-50 transition-colors"
                  >
                    {option.label}
                  </button>
                </li>
              ))
            ) : (
              <li className="px-6 py-3 text-sm text-gray-500">No options found</li>
            )}
          </ul>
        </div>
      )}
    </div>
  );
};

const ModernButton = ({ 
  children, 
  variant = "primary", 
  className = "", 
  icon: Icon,
  onClick,
  disabled = false,
  type = "button"
}: { 
  children: React.ReactNode; 
  variant?: "primary" | "secondary" | "outline"; 
  className?: string; 
  icon?: React.ComponentType<any>;
  onClick?: () => void;
  disabled?: boolean;
  type?: "button" | "submit" | "reset";
}) => {
  const baseStyles = "inline-flex items-center justify-center px-6 py-3 rounded-full font-semibold text-sm focus:outline-none focus:ring-2 focus:ring-offset-2 transition-all duration-300 ease-in-out transform hover:-translate-y-0.5 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none";
  const variants = {
    primary: "bg-indigo-600 text-white hover:bg-indigo-700 focus:ring-indigo-500 disabled:hover:bg-indigo-600",
    secondary: "bg-indigo-100 text-indigo-800 hover:bg-indigo-200 focus:ring-indigo-300 disabled:hover:bg-indigo-100",
    outline: "bg-white/80 border border-gray-300 text-gray-800 hover:bg-white hover:border-gray-400 focus:ring-indigo-500 disabled:hover:bg-white/80",
  };
  return (
    <button 
      type={type}
      className={`${baseStyles} ${variants[variant]} ${className}`} 
      onClick={onClick}
      disabled={disabled}
    >
      {Icon && <Icon className="w-5 h-5 mr-2 -ml-1" />}
      {children}
    </button>
  );
};

export const TaskDialog: React.FC<TaskDialogProps> = ({
  isOpen,
  onClose,
  onSuccess,
  task
}) => {
  const { toast } = useToast();
  const { profile } = useAuth();
  const isMobile = useIsMobile();
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState<'select-property' | 'task-form'>('select-property');
  
  // Property selection state
  const [properties, setProperties] = useState<Property[]>([]);
  const [selectedProperty, setSelectedProperty] = useState<Property | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [loadingProperties, setLoadingProperties] = useState(false);
  const [filteredProperties, setFilteredProperties] = useState<Property[]>([]);
  const [assignWithoutProperty, setAssignWithoutProperty] = useState(false);

  // Task form state
  const [formData, setFormData] = useState({
    task_type: 'cleaning',
    title: '',
    subtitle: '',
    details: '',
    due_date: '',
    due_time: '',
    status: 'pending',
    assigned_to: '',
    priority: 'normal',
    notes: ''
  });

  // Fetch properties when dialog opens
  useEffect(() => {
    if (isOpen && profile?.brand_id) {
      fetchProperties();
    }
  }, [isOpen, profile?.brand_id]);

  // Filter properties based on search
  useEffect(() => {
    if (searchTerm.trim()) {
      const filtered = properties.filter(property =>
        property.property_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        property.city?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        property.full_address_display?.toLowerCase().includes(searchTerm.toLowerCase())
      );
      setFilteredProperties(filtered);
    } else {
      setFilteredProperties(properties);
    }
  }, [searchTerm, properties]);

  // Populate form if editing
  useEffect(() => {
    if (task) {
      setFormData({
        task_type: task.task_type || 'cleaning',
        title: task.title || '',
        subtitle: task.subtitle || '',
        details: task.details || '',
        due_date: task.due_date ? new Date(task.due_date).toISOString().split('T')[0] : '',
        due_time: task.due_time || '',
        status: task.status || 'pending',
        assigned_to: task.assigned_to || '',
        priority: task.priority || 'normal',
        notes: task.notes || ''
      });
      setAssignWithoutProperty(!task.property_id);
      if (task.property_id) {
        // Fetch property details
        fetchPropertyDetails(task.property_id);
      } else {
        setStep('task-form');
      }
    } else {
      // Reset form for new task
      setFormData({
        task_type: 'cleaning',
        title: '',
        subtitle: '',
        details: '',
        due_date: '',
        due_time: '',
        status: 'pending',
        assigned_to: '',
        priority: 'normal',
        notes: ''
      });
      setAssignWithoutProperty(false);
      setStep('select-property');
      setSelectedProperty(null);
    }
  }, [task]);

  const fetchProperties = async () => {
    if (!profile?.brand_id) return;

    try {
      setLoadingProperties(true);
      let query = (supabase as any)
        .from('properties')
        .select('*')
        .order('property_name', { ascending: true });

      if (profile.id) {
        query = query.eq('user_id', profile.id);
      } else if (profile.brand_id) {
        query = query.eq('brand_id', profile.brand_id);
      }

      const { data, error } = await query;

      if (error) {
        console.error('Error fetching properties:', error);
        toast({
          title: 'Error',
          description: 'Failed to load properties',
          variant: 'destructive'
        });
        return;
      }

      setProperties(data || []);
      setFilteredProperties(data || []);
    } catch (error) {
      console.error('Unexpected error:', error);
    } finally {
      setLoadingProperties(false);
    }
  };

  const fetchPropertyDetails = async (propertyId: string) => {
    try {
      const { data, error } = await (supabase as any)
        .from('properties')
        .select('*')
        .eq('id', propertyId)
        .single();

      if (!error && data) {
        setSelectedProperty(data);
      }
    } catch (error) {
      console.error('Error fetching property details:', error);
    }
  };

  const handleSelectProperty = (property: Property) => {
    setSelectedProperty(property);
    setStep('task-form');
  };

  const handleSkipProperty = () => {
    setAssignWithoutProperty(true);
    setSelectedProperty(null);
    setStep('task-form');
  };

  const handleBackToPropertySelection = () => {
    setStep('select-property');
    setSelectedProperty(null);
    setAssignWithoutProperty(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.title.trim()) {
      toast({
        title: 'Validation Error',
        description: 'Task title is required',
        variant: 'destructive'
      });
      return;
    }

    if (!profile?.brand_id || !profile?.id) {
      toast({
        title: 'Error',
        description: 'User authentication required',
        variant: 'destructive'
      });
      return;
    }

    setLoading(true);

    try {
      const taskData: any = {
        brand_id: profile.brand_id,
        user_id: profile.id,
        property_id: assignWithoutProperty ? null : selectedProperty?.id || null,
        task_type: formData.task_type,
        title: formData.title.trim(),
        subtitle: formData.subtitle.trim() || null,
        details: formData.details.trim() || null,
        due_date: formData.due_date || null,
        due_time: formData.due_time || null,
        status: formData.status,
        assigned_to: formData.assigned_to.trim() || null,
        priority: formData.priority,
        notes: formData.notes.trim() || null
      };

      let error: any = null;
      if (task) {
        // Update existing task
        const { error: updateError } = await (supabase as any)
          .from('taskforproperty')
          .update(taskData)
          .eq('id', task.id);
        error = updateError;
      } else {
        // Insert new task
        const { error: insertError } = await (supabase as any)
          .from('taskforproperty')
          .insert([taskData]);
        error = insertError;
      }

      if (error) {
        console.error('Error saving task:', error);
        toast({
          title: 'Error',
          description: error.message || `Failed to ${task ? 'update' : 'create'} task`,
          variant: 'destructive'
        });
        return;
      }

      toast({
        title: 'Success',
        description: `Task ${task ? 'updated' : 'created'} successfully`,
      });

      onSuccess();
      onClose();
      
      // Reset form
      setStep('select-property');
      setSelectedProperty(null);
      setAssignWithoutProperty(false);
      setFormData({
        task_type: 'cleaning',
        title: '',
        subtitle: '',
        details: '',
        due_date: '',
        due_time: '',
        status: 'pending',
        assigned_to: '',
        priority: 'normal',
        notes: ''
      });
      setSearchTerm('');
    } catch (error: any) {
      console.error('Unexpected error:', error);
      toast({
        title: 'Error',
        description: error.message || 'An unexpected error occurred',
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  const TaskTypeIcon = taskTypeIcons[formData.task_type] || CheckCircle2;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent 
        className={isMobile 
          ? "fixed inset-0 !top-0 !left-0 !right-0 !bottom-0 !translate-x-0 !translate-y-0 max-w-none h-screen w-screen m-0 p-0 rounded-none overflow-y-auto bg-gray-50 border-none" 
          : "max-w-3xl max-h-[90vh] overflow-y-auto"
        }
      >
        <DialogHeader className={isMobile ? "px-4 pt-6 pb-4 bg-transparent" : ""}>
          <div className={isMobile ? "flex justify-center mb-3" : ""}>
            {isMobile && <div className="w-10 h-1 bg-gray-300 rounded-full" />}
          </div>
          <DialogTitle className={isMobile ? "text-center text-xl" : "text-2xl"}>
            {step === 'select-property' ? 'Select Property (Optional)' : (task ? 'Edit Task' : 'Create New Task')}
          </DialogTitle>
          {!isMobile && (
            <DialogDescription>
              {step === 'select-property' 
                ? 'Choose a property for this task, or skip to create a general task'
                : `Task for: ${selectedProperty?.property_name || 'General (No Property)'}`
              }
            </DialogDescription>
          )}
        </DialogHeader>

        {step === 'select-property' ? (
          // Property Selection View
          <div className={isMobile ? "px-4 pb-6 space-y-4" : "space-y-4"}>
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-600">
                You can assign this task to a specific property or create it without a property.
              </p>
            </div>

            {/* Search Bar */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
              <Input
                placeholder="Search properties by name, city, or address..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>

            {/* Skip Property Button */}
            <Button
              type="button"
              variant="outline"
              className="w-full"
              onClick={handleSkipProperty}
            >
              Create Task Without Property
            </Button>

            {/* Properties List */}
            {loadingProperties ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {[1, 2, 3, 4].map((i) => (
                  <Card key={i} className="border-0 shadow-sm">
                    <CardContent className="p-4">
                      <div className="animate-pulse space-y-3">
                        <div className="h-32 bg-gray-200 rounded-lg"></div>
                        <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                        <div className="h-3 bg-gray-200 rounded w-1/2"></div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : filteredProperties.length === 0 ? (
              <Card className="border-0 shadow-sm">
                <CardContent className="p-8 text-center">
                  <Home className="h-12 w-12 text-gray-300 mx-auto mb-3" />
                  <p className="text-gray-500 mb-4">
                    {searchTerm ? 'No properties found matching your search' : 'No properties available'}
                  </p>
                  <Button onClick={handleSkipProperty} variant="outline">
                    Create Task Without Property
                  </Button>
                </CardContent>
              </Card>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-h-[50vh] overflow-y-auto">
                {filteredProperties.map((property) => {
                  const propertyImage = property.primary_image || 
                    (Array.isArray(property.images) && property.images.length > 0 ? property.images[0] : null);
                  const locationDisplay = property.city || property.full_address_display || 'Location not specified';
                  
                  return (
                    <Card 
                      key={property.id} 
                      className="border-0 shadow-sm bg-white rounded-2xl overflow-hidden hover:shadow-md transition-shadow cursor-pointer"
                      onClick={() => handleSelectProperty(property)}
                    >
                      <div className="relative h-40 bg-gradient-to-br from-emerald-100 via-teal-50 to-blue-50 flex items-center justify-center overflow-hidden">
                        {propertyImage ? (
                          <Image
                            src={propertyImage}
                            alt={property.property_name}
                            fill
                            className="object-cover"
                            onError={(e) => {
                              e.currentTarget.style.display = 'none';
                            }}
                          />
                        ) : (
                          <Home className="h-12 w-12 text-teal-400" />
                        )}
                      </div>
                      <CardContent className="p-4">
                        <h3 className="font-semibold text-gray-900 mb-1 text-base truncate">
                          {property.property_name}
                        </h3>
                        <div className="flex items-center gap-1 text-sm text-gray-500">
                          <MapPin className="h-3.5 w-3.5 flex-shrink-0" />
                          <span className="truncate">{locationDisplay}</span>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}
          </div>
        ) : (
          // Task Form View
          <form onSubmit={handleSubmit} className={isMobile ? "space-y-6 px-4 pb-6" : "space-y-6"}>
            {/* Selected Property Banner */}
            {selectedProperty && (
              <Card className="border-0 shadow-sm bg-teal-50">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={handleBackToPropertySelection}
                        className="h-8 w-8"
                      >
                        <X className="h-4 w-4" />
                      </Button>
                      <div>
                        <h3 className="font-semibold text-gray-900">{selectedProperty.property_name}</h3>
                        <p className="text-sm text-gray-600">{selectedProperty.city || selectedProperty.full_address_display}</p>
                      </div>
                    </div>
                    <Badge className="bg-teal-600 text-white">Selected</Badge>
                  </div>
                </CardContent>
              </Card>
            )}

            {assignWithoutProperty && (
              <Card className="border-0 shadow-sm bg-blue-50">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={handleBackToPropertySelection}
                        className="h-8 w-8"
                      >
                        <X className="h-4 w-4" />
                      </Button>
                      <div>
                        <h3 className="font-semibold text-gray-900">General Task</h3>
                        <p className="text-sm text-gray-600">This task is not assigned to any property</p>
                      </div>
                    </div>
                    <Badge className="bg-blue-600 text-white">No Property</Badge>
                  </div>
                </CardContent>
              </Card>
            )}

            <div className="bg-white/80 backdrop-blur-sm rounded-3xl shadow-lg border border-gray-200 p-6 space-y-4">
              <ModernCardHeader icon={FileText} title="Task Details" />
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <ModernSelect
                    label="Task Type"
                    options={Object.entries(taskTypeLabels).map(([value, label]) => ({ value, label }))}
                    value={formData.task_type}
                    onValueChange={(value) => setFormData(prev => ({ ...prev, task_type: value }))}
                    placeholder="Select task type"
                  />
                  <ModernSelect
                    label="Priority"
                    options={[
                      { value: 'low', label: 'Low' },
                      { value: 'normal', label: 'Normal' },
                      { value: 'high', label: 'High' },
                      { value: 'urgent', label: 'Urgent' }
                    ]}
                    value={formData.priority}
                    onValueChange={(value) => setFormData(prev => ({ ...prev, priority: value }))}
                    placeholder="Select priority"
                  />
                </div>

                <ModernInput
                  label="Task Title"
                  name="title"
                  value={formData.title}
                  onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
                  required
                  placeholder="e.g., Cleaning, Maintenance, Check-up"
                  icon={FileText}
                />

                <ModernInput
                  label="Subtitle / Location"
                  name="subtitle"
                  value={formData.subtitle}
                  onChange={(e) => setFormData(prev => ({ ...prev, subtitle: e.target.value }))}
                  placeholder="e.g., Single bedroom hut W-2, Lake view cabin"
                  icon={MapPin}
                />

                <div>
                  <label htmlFor="details" className="block text-sm font-semibold text-gray-600 mb-2 ml-4">
                    Details
                  </label>
                  <Textarea
                    id="details"
                    value={formData.details}
                    onChange={(e) => setFormData(prev => ({ ...prev, details: e.target.value }))}
                    rows={3}
                    placeholder="Additional details about the task..."
                    className="w-full p-4 border border-gray-200 rounded-2xl focus:ring-2 focus:ring-indigo-400 focus:border-transparent resize-none"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <ModernInput
                    label="Due Date"
                    name="due_date"
                    type="date"
                    value={formData.due_date}
                    onChange={(e) => setFormData(prev => ({ ...prev, due_date: e.target.value }))}
                    icon={CalendarIcon}
                  />
                  <ModernInput
                    label="Due Time"
                    name="due_time"
                    type="time"
                    value={formData.due_time}
                    onChange={(e) => setFormData(prev => ({ ...prev, due_time: e.target.value }))}
                    icon={Clock}
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <ModernSelect
                    label="Status"
                    options={[
                      { value: 'pending', label: 'Pending' },
                      { value: 'assigned', label: 'Assigned' },
                      { value: 'in_progress', label: 'In Progress' },
                      { value: 'completed', label: 'Completed' },
                      { value: 'cancelled', label: 'Cancelled' }
                    ]}
                    value={formData.status}
                    onValueChange={(value) => setFormData(prev => ({ ...prev, status: value }))}
                    placeholder="Select status"
                  />
                  <ModernInput
                    label="Assigned To"
                    name="assigned_to"
                    value={formData.assigned_to}
                    onChange={(e) => setFormData(prev => ({ ...prev, assigned_to: e.target.value }))}
                    placeholder="e.g., Maria, John, Team A"
                    icon={UserCircle}
                  />
                </div>

                <div>
                  <label htmlFor="notes" className="block text-sm font-semibold text-gray-600 mb-2 ml-4">
                    Notes
                  </label>
                  <Textarea
                    id="notes"
                    value={formData.notes}
                    onChange={(e) => setFormData(prev => ({ ...prev, notes: e.target.value }))}
                    rows={3}
                    placeholder="Internal notes about this task..."
                    className="w-full p-4 border border-gray-200 rounded-2xl focus:ring-2 focus:ring-indigo-400 focus:border-transparent resize-none"
                  />
                </div>
              </div>
            </div>

            <DialogFooter className={isMobile ? "px-4 pb-4" : ""}>
              <ModernButton 
                type="button" 
                variant="outline" 
                onClick={onClose} 
                disabled={loading}
              >
                Cancel
              </ModernButton>
              <ModernButton 
                type="submit" 
                disabled={loading}
              >
                {loading ? 'Saving...' : (task ? 'Update Task' : 'Create Task')}
              </ModernButton>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
};

