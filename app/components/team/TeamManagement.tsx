"use client";

import React, { useState, useRef, useEffect } from 'react';
import { useAuth } from '@/contexts/UnifiedAuthContext';
import { useToast } from '@/hooks/use-toast';
import { useIsMobile } from '@/hooks/use-mobile';
import { MobileTeamView } from './MobileTeamView';
import { MoreHorizontal, Edit, Trash2, MessageSquare, Phone, Plus, Settings, X, Shield, Users, Package, DollarSign, Eye, MapPin, Mail, Briefcase, ChevronDown, ChevronUp } from 'lucide-react';
import { Tables } from '@/integrations/supabase/types';
import { supabase } from '@/integrations/supabase/client';
import { Browser } from '@capacitor/browser';
import { Capacitor } from '@capacitor/core';

type Profile = Tables<'profiles'>;

// Role definitions matching our existing system
const roles = {
  owner: {
    description: "Full access to all features and settings. Can manage team members and billing.",
    icon: Shield,
  },
  admin: {
    description: "Full access to all features and settings. Can manage team members and billing.",
    icon: Shield,
  },
  member: {
    description: "Can access most features. Cannot manage team settings or invite users.",
    icon: Users,
  },
  InventoryOnly: {
    description: "Can view and manage inventory. Cannot access financial or team settings.",
    icon: Package,
  },
  Accountant: {
    description: "Can view financial data and reports. Cannot manage inventory or team settings.",
    icon: DollarSign,
  },
  Observer: {
    description: "View-only access to all sections. Cannot make any changes or manage settings.",
    icon: Eye,
  },
};

// Components
const DropdownMenu = ({ onSelect, canManage }: { onSelect: (action: string) => void, canManage: boolean }) => (
  <div className="absolute top-8 right-0 w-40 bg-white rounded-lg shadow-xl border border-gray-100 z-10 animate-fade-in-up">
    <ul>
      {canManage && (
        <>
          <li className="flex items-center px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 cursor-pointer" onClick={() => onSelect('permissions')}>
            <Shield size={16} className="mr-3" /> Permissions
          </li>
          <li className="flex items-center px-4 py-2 text-sm text-red-600 hover:bg-red-50 cursor-pointer" onClick={() => onSelect('delete')}>
            <Trash2 size={16} className="mr-3" /> Remove
          </li>
        </>
      )}
    </ul>
  </div>
);

const UserCard = ({ user, onPermissions, onRemove, canManage, isOwner, currentUserId }: { 
  user: Partial<Profile>, 
  onPermissions: (user: Partial<Profile>) => void, 
  onRemove: (user: Partial<Profile>) => void, 
  canManage: boolean,
  isOwner: boolean,
  currentUserId?: string
}) => {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event: any) => {
      if (dropdownRef.current && !(dropdownRef.current as any).contains(event.target)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [dropdownRef]);

  const getRoleBadgeColor = (role: string) => {
    switch (role) {
      case 'owner':
        return 'bg-purple-100 text-purple-800';
      case 'admin':
        return 'bg-blue-100 text-blue-800';
      case 'member':
        return 'bg-green-100 text-green-800';
      case 'InventoryOnly':
        return 'bg-orange-100 text-orange-800';
      case 'Accountant':
        return 'bg-indigo-100 text-indigo-800';
      case 'Observer':
        return 'bg-gray-100 text-gray-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const canShowActions = canManage && user.id !== currentUserId && !isOwner;

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6 flex flex-col transition-all duration-300 hover:shadow-lg hover:-translate-y-1">
      <div className="flex items-start justify-between">
        <div className="flex items-center space-x-4">
          <div className="h-14 w-14 bg-gray-200 rounded-full flex items-center justify-center">
            {user.avatar_url ? (
              <img 
                className="h-14 w-14 rounded-full object-cover" 
                src={user.avatar_url} 
                alt={user.full_name || user.email || 'User'} 
              />
            ) : (
              <span className="text-gray-600 font-medium text-lg">
                {(user.full_name || user.email || 'U').charAt(0).toUpperCase()}
              </span>
            )}
          </div>
          <div>
            <p className="font-semibold text-lg text-gray-900">{user.full_name || 'No Name'}</p>
            <p className="text-sm text-gray-500">{user.email || 'No Email'}</p>
          </div>
        </div>
        {canShowActions && (
          <div className="relative" ref={dropdownRef}>
            <button 
              onClick={() => setDropdownOpen(!dropdownOpen)} 
              className="p-2 text-gray-500 hover:bg-gray-100 rounded-full transition-colors"
            >
              <MoreHorizontal size={20} />
            </button>
            {dropdownOpen && (
              <DropdownMenu 
                canManage={canManage}
                onSelect={(action) => {
                  if (action === 'permissions') onPermissions(user);
                  if (action === 'delete') onRemove(user);
                  setDropdownOpen(false);
                }} 
              />
            )}
          </div>
        )}
      </div>
      
      <div className="flex items-center space-x-3 my-5">
        <a 
          href={`mailto:${user.email}`}
          className="p-2.5 bg-gray-100 text-gray-600 rounded-full hover:bg-gray-200 transition-colors"
          title={`Send email to ${user.email}`}
        >
          <Mail size={18} />
        </a>
        <button className="ml-auto p-2.5 bg-gray-100 text-gray-600 rounded-full hover:bg-gray-200 transition-colors">
          <MessageSquare size={18} />
        </button>
      </div>
      
      <div className="space-y-4 mt-auto">
        <div>
          <p className="text-xs font-medium text-gray-500 tracking-wider uppercase">Member Since</p>
          <p className="text-md font-medium text-gray-800 mt-1">
            {user.created_at ? new Date(user.created_at).toLocaleDateString() : 'Unknown'}
          </p>
        </div>
        <div>
          <p className="text-xs font-medium text-gray-500 tracking-wider uppercase">Permission</p>
          <div className="mt-1">
            <span className={`px-2.5 py-1 text-xs font-medium rounded-full ${getRoleBadgeColor(user.role || 'member')}`}>
              {(user.role || 'member').replace(/([A-Z])/g, ' $1').trim()}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

const PermissionsModal = ({ user, onClose, onSave }: { 
  user: Partial<Profile>, 
  onClose: () => void, 
  onSave: (user: Partial<Profile>) => void 
}) => {
  const [selectedRole, setSelectedRole] = useState(user.role || 'member');
  const modalRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event: any) => {
      if (modalRef.current && !(modalRef.current as any).contains(event.target)) {
        onClose();
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [onClose]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({ ...user, role: selectedRole });
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-30 flex justify-center items-center z-50">
      <div ref={modalRef} className="bg-gray-50 rounded-2xl shadow-2xl w-full max-w-lg m-4 animate-fade-in-up overflow-hidden">
        <div className="p-6">
          <div className="flex justify-between items-start">
            <div>
              <h2 className="text-xl font-semibold text-gray-800 flex items-center">
                <Users size={24} className="mr-3 text-blue-600" /> Manage permission
              </h2>
              <p className="text-sm text-gray-500 mt-1">Set team member permissions to view and manage settings.</p>
            </div>
            <button onClick={onClose} className="p-2 text-gray-400 hover:text-gray-600">
              <X size={24} />
            </button>
          </div>
        </div>

        <div className="bg-white p-6">
          <div className="flex items-center justify-between p-4 rounded-lg bg-white border border-gray-200">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-gray-200 rounded-full flex items-center justify-center">
                {user.avatar_url ? (
                  <img src={user.avatar_url} alt={user.full_name || user.email || 'User'} className="w-10 h-10 rounded-full object-cover" />
                ) : (
                  <span className="text-gray-600 font-medium">
                    {(user.full_name || user.email || 'U').charAt(0).toUpperCase()}
                  </span>
                )}
              </div>
              <div>
                <p className="font-medium text-gray-900">{user.full_name || 'No Name'}</p>
                <p className="text-sm text-gray-500">{user.email || 'No Email'}</p>
              </div>
            </div>
            <span className="text-xs font-medium bg-green-100 text-green-800 px-2.5 py-1 rounded-full">Active</span>
          </div>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="bg-white p-6 space-y-4">
            {Object.entries(roles).map(([roleKey, roleDetails]) => {
              const isSelected = selectedRole === roleKey;
              const RoleIcon = roleDetails.icon;
              return (
                <div
                  key={roleKey}
                  onClick={() => setSelectedRole(roleKey)}
                  className={`p-4 rounded-lg border-2 cursor-pointer transition-all ${
                    isSelected ? 'border-blue-600 bg-blue-50' : 'border-gray-200 bg-white hover:border-gray-300'
                  }`}
                >
                  <div className="flex items-center">
                    <RoleIcon className={`mr-3 ${isSelected ? 'text-blue-600' : 'text-gray-500'}`} size={20} />
                    <h3 className={`font-semibold ${isSelected ? 'text-blue-700' : 'text-gray-800'}`}>
                      {roleKey.replace(/([A-Z])/g, ' $1').trim()}
                    </h3>
                  </div>
                  <p className="text-sm text-gray-500 mt-1 ml-8">{roleDetails.description}</p>
                </div>
              );
            })}
          </div>
          <div className="bg-gray-50 p-6 flex justify-end space-x-3 border-t border-gray-200">
            <button 
              type="button" 
              onClick={onClose} 
              className="px-4 py-2 bg-white text-gray-800 rounded-lg border border-gray-300 hover:bg-gray-100 font-semibold shadow-sm"
            >
              Cancel
            </button>
            <button 
              type="submit" 
              className="px-4 py-2 bg-gray-800 text-white rounded-lg hover:bg-gray-900 font-semibold shadow-sm"
            >
              Update
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

const CustomSelect = ({ options, value, onChange, placeholder }: {
  options: string[],
  value: string,
  onChange: (value: string) => void,
  placeholder: string
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const selectRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event: any) => {
      if (selectRef.current && !(selectRef.current as any).contains(event.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSelect = (optionValue: string) => {
    onChange(optionValue);
    setIsOpen(false);
  };

  return (
    <div className="relative" ref={selectRef}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="w-full px-3 py-2 text-left bg-white border border-gray-300 rounded-md shadow-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 flex justify-between items-center"
      >
        <span>{value ? value.replace(/([A-Z])/g, ' $1').trim() : placeholder}</span>
        {isOpen ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
      </button>
      {isOpen && (
        <div className="absolute z-10 w-full mt-1 bg-white border border-gray-200 rounded-md shadow-lg">
          <ul className="py-1">
            {options.map(option => (
              <li
                key={option}
                onClick={() => handleSelect(option)}
                className="px-4 py-2 text-sm text-gray-700 hover:bg-blue-50 hover:text-blue-600 cursor-pointer"
              >
                {option.replace(/([A-Z])/g, ' $1').trim()}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};

const AddTeamModal = ({ onClose, onAdd }: { onClose: () => void, onAdd: (data: any) => void }) => {
  const modalRef = useRef(null);
  const [formData, setFormData] = useState({
    email: '', 
    role: 'member'
  });

  useEffect(() => {
    const handleClickOutside = (event: any) => {
      if (modalRef.current && !(modalRef.current as any).contains(event.target)) {
        onClose();
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [onClose]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({...prev, [name]: value}));
  };
  
  const handleSelectChange = (name: string, value: string) => {
    setFormData(prev => ({...prev, [name]: value}));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onAdd(formData);
  };

  const availableRoles = Object.keys(roles).filter(role => role !== 'owner'); // Don't allow inviting as owner

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50">
      <div ref={modalRef} className="bg-white rounded-2xl shadow-2xl w-full max-w-lg m-4 animate-fade-in-up overflow-hidden">
        <form onSubmit={handleSubmit}>
          <div className="p-8">
            <div className="flex justify-between items-start">
              <div>
                <h2 className="text-2xl font-bold text-gray-800">Add Team Member</h2>
                <p className="text-sm text-gray-500 mt-1">Invite a new member by email and assign a role.</p>
              </div>
              <button type="button" onClick={onClose} className="p-2 text-gray-400 hover:text-gray-600">
                <X size={24} />
              </button>
            </div>
            <div className="mt-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                <input 
                  type="email" 
                  name="email" 
                  placeholder="you@example.com" 
                  onChange={handleChange} 
                  className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500" 
                  required 
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Permission Role</label>
                <CustomSelect 
                  options={availableRoles}
                  value={formData.role}
                  onChange={(value) => handleSelectChange('role', value)}
                  placeholder="Select a role"
                />
              </div>
            </div>
          </div>
          <div className="bg-gray-50 p-6 flex justify-end space-x-3 border-t border-gray-200">
            <button 
              type="button" 
              onClick={onClose} 
              className="px-4 py-2 bg-white text-gray-800 rounded-lg border border-gray-300 hover:bg-gray-100 font-semibold shadow-sm"
            >
              Cancel
            </button>
            <button 
              type="submit" 
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-semibold shadow-sm"
            >
              Add Member
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default function TeamManagement() {
  const { profile, brand, inviteUserToBrand, getTeamMembers, removeUserFromBrand, updateProfile } = useAuth();
  const { toast } = useToast();
  const isMobile = useIsMobile();
  
  const [teamMembers, setTeamMembers] = useState<Partial<Profile>[]>([]);
  const [loading, setLoading] = useState(false);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isPermissionsModalOpen, setIsPermissionsModalOpen] = useState(false);
  const [currentUser, setCurrentUser] = useState<Partial<Profile> | null>(null);

  // Check if current user can manage team (invite/remove users)
  const canManageTeam = profile?.role === 'owner' || profile?.role === 'admin';
  
  // Check if user can view team (all roles can view)
  const canViewTeam = profile?.brand_id;

  useEffect(() => {
    fetchTeamMembers();
  }, []);

  const fetchTeamMembers = async () => {
    setLoading(true);
    try {
      const { data, error } = await getTeamMembers();
      
      if (error) {
        toast({
          title: "Error",
          description: error.message,
          variant: "destructive",
        });
      } else {
        setTeamMembers(data || []);
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to fetch team members",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleOpenPermissionsModal = (user: Partial<Profile>) => {
    setCurrentUser(user);
    setIsPermissionsModalOpen(true);
  };

  const handleCloseModals = () => {
    setIsAddModalOpen(false);
    setIsPermissionsModalOpen(false);
    setCurrentUser(null);
  };

  const handleAddDeviceToken = async () => {
    try {
      if (!profile?.id || !profile?.brand_id) {
        toast({
          title: "Error",
          description: "User ID or Brand ID is missing",
          variant: "destructive",
        });
        return;
      }

      const { data, error } = await supabase
        .from('device_tokens')
        .insert({
          user_id: profile.id,
          brand_id: profile.brand_id,
        })
        .select()
        .single();

      if (error) {
        toast({
          title: "Error",
          description: error.message || "Failed to create device token entry",
          variant: "destructive",
        });
      } else {
        toast({
          title: "Success",
          description: "Device token entry created successfully",
        });
        
        // Open the link with brand_id, user_id, and the new entry's id
        if (data?.id) {
          const link = `https://my.spensit.com/team/${profile.brand_id}/${profile.id}/${data.id}`;
          
          // Use Capacitor Browser for native platforms (iOS/Android) with slide-up style
          if (Capacitor.isNativePlatform()) {
            await Browser.open({
              url: link,
              presentationStyle: 'popover',
              toolbarColor: '#ffffff',
            });
          } else {
            // Fallback for web - open in new tab
            window.open(link, '_blank');
          }
        }
      }
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to create device token entry",
        variant: "destructive",
      });
    }
  };

  const handleAddUser = async (newUserData: { email: string, role: string }) => {
    try {
      const { data, error } = await inviteUserToBrand(newUserData.email.trim(), newUserData.role);
      
      if (error) {
        let errorMessage = error.message;
        
        // Provide more helpful error messages
        if (errorMessage.includes('Missing service role key')) {
          errorMessage = 'Server configuration error: Please set up the SUPABASE_SERVICE_ROLE_KEY environment variable.';
        } else if (errorMessage.includes('Email service not configured')) {
          errorMessage = 'Email service not configured: Please set up RESEND_API_KEY environment variable.';
        } else if (errorMessage.includes('Failed to send invitation email')) {
          errorMessage = 'Email sending failed: There was an issue with the email service. Please try again.';
        } else if (errorMessage === 'Failed to fetch') {
          errorMessage = 'Network error: Could not connect to the server. Please check your internet connection.';
        }
        
        toast({
          title: "Error",
          description: errorMessage,
          variant: "destructive",
        });
      } else {
        toast({
          title: "Success",
          description: data.userExists 
            ? "User successfully added to the team!" 
            : "Invitation email sent successfully!",
        });
        
        if (data.userExists) {
          fetchTeamMembers();
        }
        
        handleCloseModals();
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to invite user",
        variant: "destructive",
      });
    }
  };

  const handleSaveUser = async (updatedUser: Partial<Profile>) => {
    try {
      // For now, we'll just update the local state since we need a proper API to update other users' roles
      // This would typically require an admin API endpoint
      toast({
        title: "Info",
        description: "Role permission updates are coming soon. This feature requires admin privileges.",
        variant: "default",
      });
      
      // Update local state for demonstration
      setTeamMembers(prevMembers =>
        prevMembers.map(member =>
          member.id === updatedUser.id ? { ...member, role: updatedUser.role } : member
        )
      );
      
      handleCloseModals();
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to update user permissions",
        variant: "destructive",
      });
    }
  };

  const handleRemoveUser = async (user: Partial<Profile>) => {
    if (!confirm(`Are you sure you want to remove ${user.full_name || user.email} from the team?`)) {
      return;
    }

    try {
      const { error } = await removeUserFromBrand(user.id!);
      
      if (error) {
        toast({
          title: "Error",
          description: error.message,
          variant: "destructive",
        });
      } else {
        toast({
          title: "Success",
          description: `${user.full_name || user.email} has been removed from the team`,
        });
        fetchTeamMembers();
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to remove user",
        variant: "destructive",
      });
    }
  };

  if (!canViewTeam) {
    return (
      <div className="bg-gray-50 min-h-screen flex items-center justify-center">
        <div className="text-center">
          <Users className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <p className="text-gray-600">You need to be part of a brand to view team members.</p>
        </div>
      </div>
    );
  }

  // Mobile View
  if (isMobile) {
    return (
      <>
        <MobileTeamView
          teamMembers={teamMembers}
          currentUserId={profile?.id}
          canManage={canManageTeam}
          onInvite={handleAddDeviceToken}
          onRemove={handleRemoveUser}
          onPermissions={handleOpenPermissionsModal}
          loading={loading}
        />
        
        {/* Keep the modals */}
        {isAddModalOpen && (
          <AddTeamModal
            onClose={handleCloseModals}
            onAdd={handleAddUser}
          />
        )}

        {isPermissionsModalOpen && currentUser && (
          <PermissionsModal
            user={currentUser}
            onClose={handleCloseModals}
            onSave={handleSaveUser}
          />
        )}
      </>
    );
  }

  // Desktop View
  return (
    <div className="bg-gray-50 min-h-screen font-sans">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <header className="flex flex-col sm:flex-row items-start sm:items-center sm:justify-between mb-10">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Team Information</h1>
            <p className="text-gray-600 mt-2">
              {canManageTeam 
                ? "Manage your team members and their roles." 
                : "View your team members and their roles."}
            </p>
          </div>
          <div className="flex items-center space-x-3 mt-4 sm:mt-0">
            {canManageTeam && (
              <button 
                onClick={handleAddDeviceToken} 
                className="flex items-center justify-center bg-blue-600 text-white font-semibold px-5 py-2.5 rounded-full hover:bg-blue-700 transition-all duration-200 ease-in-out shadow-sm hover:shadow-md"
              >
                <Plus size={18} className="mr-2" />
                Add
              </button>
            )}
          </div>
        </header>

        <main>
          {loading ? (
            <div className="text-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900 mx-auto"></div>
              <p className="mt-2 text-gray-600">Loading team members...</p>
            </div>
          ) : teamMembers.length === 0 ? (
            <div className="text-center py-8">
              <Users className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-600">No team members yet. Invite someone to get started!</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {teamMembers.map(user => (
                <UserCard 
                  key={user.id} 
                  user={user} 
                  onPermissions={handleOpenPermissionsModal} 
                  onRemove={handleRemoveUser}
                  canManage={canManageTeam}
                  isOwner={user.id === brand?.owner_user_id}
                  currentUserId={profile?.id}
                />
              ))}
            </div>
          )}
        </main>
      </div>

      {isAddModalOpen && <AddTeamModal onClose={handleCloseModals} onAdd={handleAddUser} />}
      {isPermissionsModalOpen && currentUser && (
        <PermissionsModal user={currentUser} onClose={handleCloseModals} onSave={handleSaveUser} />
      )}

      <style>{`
        @keyframes fade-in-up {
          0% {
            opacity: 0;
            transform: translateY(20px) scale(0.95);
          }
          100% {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }
        .animate-fade-in-up {
          animation: fade-in-up 0.3s ease-out forwards;
        }
      `}</style>
    </div>
  );
}