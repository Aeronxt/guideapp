'use client'

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  ArrowLeft,
  Users,
  Plus,
  Mail,
  Shield,
  Package,
  DollarSign,
  Eye,
  MoreVertical,
  Trash2,
  ChevronRight,
  X,
  Check,
  Crown
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { cn } from '@/lib/utils';
import { Tables } from '@/integrations/supabase/types';

type Profile = Tables<'profiles'>;

interface MobileTeamViewProps {
  teamMembers: Partial<Profile>[];
  currentUserId?: string;
  canManage: boolean;
  onInvite: () => void;
  onRemove: (user: Partial<Profile>) => void;
  onPermissions: (user: Partial<Profile>) => void;
  loading: boolean;
}

const swiftTransition = {
  type: "spring" as const,
  stiffness: 400,
  damping: 25,
  mass: 0.6
};

const roles = {
  owner: { label: 'Owner', color: 'bg-purple-500', icon: Crown },
  admin: { label: 'Admin', color: 'bg-blue-500', icon: Shield },
  member: { label: 'Member', color: 'bg-green-500', icon: Users },
  InventoryOnly: { label: 'Inventory', color: 'bg-orange-500', icon: Package },
  Accountant: { label: 'Accountant', color: 'bg-indigo-500', icon: DollarSign },
  Observer: { label: 'Observer', color: 'bg-gray-500', icon: Eye },
};

export const MobileTeamView: React.FC<MobileTeamViewProps> = ({
  teamMembers,
  currentUserId,
  canManage,
  onInvite,
  onRemove,
  onPermissions,
  loading
}) => {
  const router = useRouter();
  const [selectedUser, setSelectedUser] = useState<Partial<Profile> | null>(null);
  const [showActionSheet, setShowActionSheet] = useState(false);

  const getRoleInfo = (role: string) => {
    return roles[role as keyof typeof roles] || roles.member;
  };

  const handleUserClick = (user: Partial<Profile>) => {
    if (canManage && user.id !== currentUserId && user.role !== 'owner') {
      setSelectedUser(user);
      setShowActionSheet(true);
    }
  };

  return (
    <div className="fixed inset-0 bg-gray-50 flex flex-col" style={{ fontFamily: 'Aeonik Pro, sans-serif' }}>
      {/* Header */}
      <motion.div 
        className="bg-transparent px-4 pt-6 pb-4"
        initial={{ y: -100 }}
        animate={{ y: 0 }}
        transition={swiftTransition}
      >
        {/* Swipe indicator */}
        <div className="flex justify-center mb-3">
          <div className="w-10 h-1 bg-gray-300 rounded-full" />
        </div>
        
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <motion.button
              onClick={() => router.push('/dashboard')}
              className="p-2 rounded-full hover:bg-gray-100 active:bg-gray-200"
              whileTap={{ scale: 0.95 }}
            >
              <ArrowLeft className="w-6 h-6 text-gray-900" />
            </motion.button>
            <h1 className="text-2xl font-bold text-gray-900">Team</h1>
          </div>
          {canManage && (
            <motion.button
              onClick={onInvite}
              className="p-2.5 bg-black rounded-full text-white"
              whileTap={{ scale: 0.95 }}
            >
              <Plus className="w-5 h-5" />
            </motion.button>
          )}
        </div>

        <p className="text-sm text-gray-500 mb-4">
          {teamMembers.length} {teamMembers.length === 1 ? 'member' : 'members'}
        </p>
      </motion.div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto px-4 pb-6">
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="w-8 h-8 border-2 border-gray-300 border-t-black rounded-full animate-spin" />
          </div>
        ) : (
          <div className="space-y-3">
            {teamMembers.map((member, index) => {
              const roleInfo = getRoleInfo(member.role || 'member');
              const RoleIcon = roleInfo.icon;
              const isCurrentUser = member.id === currentUserId;
              const isOwner = member.role === 'owner';

              return (
                <motion.div
                  key={member.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ ...swiftTransition, delay: index * 0.05 }}
                  onClick={() => handleUserClick(member)}
                  className={cn(
                    "bg-white rounded-3xl p-4 shadow-sm transition-transform",
                    canManage && !isCurrentUser && !isOwner && "active:scale-[0.98] cursor-pointer"
                  )}
                >
                  <div className="flex items-center gap-4">
                    {/* Avatar */}
                    <div className="relative">
                      <div className="w-14 h-14 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center overflow-hidden">
                        {member.avatar_url ? (
                          <img
                            src={member.avatar_url}
                            alt={member.full_name || member.email || 'User'}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <span className="text-white font-semibold text-lg">
                            {(member.full_name || member.email || 'U').charAt(0).toUpperCase()}
                          </span>
                        )}
                      </div>
                      {isOwner && (
                        <div className="absolute -bottom-1 -right-1 w-6 h-6 bg-purple-500 rounded-full flex items-center justify-center border-2 border-white">
                          <Crown className="w-3 h-3 text-white" />
                        </div>
                      )}
                    </div>
                    
                    {/* User Info */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <h3 className="font-semibold text-gray-900 text-base truncate">
                          {member.full_name || 'No Name'}
                        </h3>
                        {isCurrentUser && (
                          <span className="text-xs text-gray-500 flex-shrink-0">(You)</span>
                        )}
                      </div>
                      <p className="text-sm text-gray-500 truncate mb-2">
                        {member.email || 'No Email'}
                      </p>
                      
                      {/* Role Badge */}
                      <div className="flex items-center gap-2">
                        <div className={cn(
                          "px-3 py-1 rounded-full flex items-center gap-1.5",
                          roleInfo.color,
                          "text-white"
                        )}>
                          <RoleIcon className="w-3 h-3" />
                          <span className="text-xs font-medium">{roleInfo.label}</span>
                        </div>
                      </div>
                    </div>

                    {/* Action Icon */}
                    {canManage && !isCurrentUser && !isOwner && (
                      <ChevronRight className="w-5 h-5 text-gray-400 flex-shrink-0" />
                    )}
                  </div>

                  {/* Contact Actions */}
                  <div className="flex gap-2 mt-4 pt-4 border-t border-gray-100">
                    <a
                      href={`mailto:${member.email}`}
                      className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-gray-50 rounded-xl text-gray-700 text-sm font-medium hover:bg-gray-100 active:bg-gray-200 transition-colors"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <Mail className="w-4 h-4" />
                      <span>Email</span>
                    </a>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}

        <div className="h-6" /> {/* Bottom spacing */}
      </div>

      {/* Action Sheet */}
      <AnimatePresence>
        {showActionSheet && selectedUser && (
          <>
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/50 z-40"
              onClick={() => setShowActionSheet(false)}
            />
            
            {/* Action Sheet */}
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={swiftTransition}
              className="fixed bottom-0 left-0 right-0 bg-white rounded-t-3xl z-50 overflow-hidden"
            >
              <div className="p-6">
                {/* User Info */}
                <div className="flex items-center gap-4 mb-6">
                  <div className="w-12 h-12 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center">
                    {selectedUser.avatar_url ? (
                      <img
                        src={selectedUser.avatar_url}
                        alt={selectedUser.full_name || selectedUser.email || 'User'}
                        className="w-full h-full object-cover rounded-full"
                      />
                    ) : (
                      <span className="text-white font-semibold">
                        {(selectedUser.full_name || selectedUser.email || 'U').charAt(0).toUpperCase()}
                      </span>
                    )}
                  </div>
                  <div className="flex-1">
                    <h3 className="font-semibold text-gray-900">{selectedUser.full_name || 'No Name'}</h3>
                    <p className="text-sm text-gray-500">{selectedUser.email}</p>
                  </div>
                  <button
                    onClick={() => setShowActionSheet(false)}
                    className="p-2 rounded-full hover:bg-gray-100"
                  >
                    <X className="w-5 h-5 text-gray-500" />
                  </button>
                </div>

                {/* Actions */}
                <div className="space-y-2">
                  <motion.button
                    onClick={() => {
                      onPermissions(selectedUser);
                      setShowActionSheet(false);
                    }}
                    className="w-full flex items-center gap-3 p-4 rounded-2xl bg-gray-50 hover:bg-gray-100 active:bg-gray-200 transition-colors"
                    whileTap={{ scale: 0.98 }}
                  >
                    <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center">
                      <Shield className="w-5 h-5 text-blue-600" />
                    </div>
                    <div className="flex-1 text-left">
                      <p className="font-medium text-gray-900">Change Permissions</p>
                      <p className="text-sm text-gray-500">Update role and access</p>
                    </div>
                  </motion.button>

                  <motion.button
                    onClick={() => {
                      onRemove(selectedUser);
                      setShowActionSheet(false);
                    }}
                    className="w-full flex items-center gap-3 p-4 rounded-2xl bg-red-50 hover:bg-red-100 active:bg-red-200 transition-colors"
                    whileTap={{ scale: 0.98 }}
                  >
                    <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center">
                      <Trash2 className="w-5 h-5 text-red-600" />
                    </div>
                    <div className="flex-1 text-left">
                      <p className="font-medium text-red-600">Remove from Team</p>
                      <p className="text-sm text-red-500">This action cannot be undone</p>
                    </div>
                  </motion.button>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
};

