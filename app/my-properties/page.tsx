'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/UnifiedAuthContext';
import { 
  Search, 
  LayoutGrid, 
  Plus, 
  Bookmark, 
  Calendar, 
  MessageSquare, 
  Menu as MenuIcon 
} from 'lucide-react';

type PropertyRow = {
  id: string;
  name?: string;
  status?: string;
  primary_image_url?: string;
  city?: string;
  location_display?: string;
  created_at?: string;
  owner_id?: string;
  brand_id?: string;
};

const placeholderCard = (key: number) => (
  <div
    key={key}
    className="bg-gray-300/80 rounded-[28px] overflow-hidden border border-white/5 animate-pulse"
  >
    <div className="px-5 pt-4">
      <div className="inline-flex items-center gap-2 bg-white/90 text-gray-900 rounded-full px-4 py-2 text-sm font-semibold shadow-sm">
        <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
        <span className="leading-none">Loading</span>
      </div>
    </div>
    <div className="h-64 bg-gray-200" />
    <div className="px-5 py-5 space-y-2">
      <div className="h-5 bg-white/60 rounded-full w-1/2" />
      <div className="h-4 bg-white/50 rounded-full w-1/3" />
    </div>
  </div>
);

export default function MyPropertiesPage() {
  const router = useRouter();
  const { user, profile } = useAuth();
  const [properties, setProperties] = useState<PropertyRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchProperties = async () => {
      if (!user && !profile) {
        setLoading(false);
        setProperties([]);
        return;
      }

      try {
        setLoading(true);
        let query = supabase.from('properties').select('*').order('created_at', { ascending: false }).limit(25);

        if (profile?.brand_id) {
          query = query.eq('brand_id', profile.brand_id);
        } else if (user?.id) {
          query = query.eq('owner_id', user.id);
        }

        const { data, error } = await query;

        if (error) {
          console.error('Failed to load properties', error);
          setProperties([]);
        } else {
          setProperties((data as PropertyRow[]) || []);
        }
      } finally {
        setLoading(false);
      }
    };

    fetchProperties();
  }, [user, profile]);

  const timeLabel = useMemo(
    () =>
      new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit' }).format(
        new Date()
      ),
    []
  );

  const renderCard = (property: PropertyRow) => {
    const statusLabel = property.status || 'In progress';
    const subtitle = property.location_display || property.city;

    return (
      <div
        key={property.id}
        className="bg-gray-200 rounded-[28px] overflow-hidden border border-white/5 shadow-lg"
      >
        <div className="px-5 pt-4">
          <div className="inline-flex items-center gap-2 bg-white text-gray-900 rounded-full px-4 py-2 text-sm font-semibold shadow-sm">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
            <span className="leading-none">{statusLabel}</span>
          </div>
        </div>
        <div className="h-64 bg-gradient-to-br from-gray-300 to-gray-200" />
        <div className="px-5 py-5">
          <p className="text-xl font-semibold text-white">{property.name || 'Untitled property'}</p>
          {subtitle && <p className="text-sm text-gray-400 mt-1">{subtitle}</p>}
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-black text-white pb-28">
      <div className="px-6 pt-10">
        <div className="flex items-center justify-between">
          <span className="text-lg font-semibold tracking-wide">{timeLabel}</span>
          <div className="flex items-center gap-3">
            <button className="p-3 bg-white/10 border border-white/10 rounded-full">
              <Search className="w-5 h-5 text-white" />
            </button>
            <button className="p-3 bg-white/10 border border-white/10 rounded-full">
              <LayoutGrid className="w-5 h-5 text-white" />
            </button>
            <button className="p-3 bg-white/10 border border-white/10 rounded-full">
              <Plus className="w-5 h-5 text-white" />
            </button>
          </div>
        </div>

        <div className="mt-8">
          <h1 className="text-4xl font-bold">Your listings</h1>
        </div>

        <div className="mt-6 space-y-8">
          {loading && (
            <>
              {placeholderCard(1)}
              {placeholderCard(2)}
            </>
          )}

          {!loading && properties.length === 0 && (
            <div className="text-center text-gray-400 py-10">
              No properties yet. Add your first listing to get started.
            </div>
          )}

          {!loading && properties.map(renderCard)}
        </div>
      </div>

      {/* Simple bottom nav to mirror the reference layout */}
      <div className="fixed bottom-0 left-0 right-0 bg-black border-t border-white/10 px-6 pb-4 pt-3">
        <div className="flex items-center justify-between text-sm">
          <button className="flex flex-col items-center gap-1 text-gray-400">
            <Bookmark className="w-5 h-5" />
            <span>Today</span>
          </button>
          <button className="flex flex-col items-center gap-1 text-gray-400">
            <Calendar className="w-5 h-5" />
            <span>Calendar</span>
          </button>
          <button className="flex flex-col items-center gap-1 text-rose-500">
            <LayoutGrid className="w-5 h-5" />
            <span className="font-semibold">Listings</span>
          </button>
          <button className="flex flex-col items-center gap-1 text-gray-400">
            <MessageSquare className="w-5 h-5" />
            <span>Messages</span>
          </button>
          <button
            className="flex flex-col items-center gap-1 text-gray-400"
            onClick={() => router.push('/dashboard')}
          >
            <MenuIcon className="w-5 h-5" />
            <span>Menu</span>
          </button>
        </div>
      </div>
    </div>
  );
}







