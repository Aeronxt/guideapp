'use client'

import React, { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/UnifiedAuthContext';
import { supabase } from '@/integrations/supabase/client';
import { Loader2, Copy, Check, Eye, MoreVertical, Send } from 'lucide-react';
import { Badge } from '@/app/components/ui/badge';
import { Button } from '@/app/components/ui/button';
import { toast } from '@/hooks/use-toast';
import { useCurrency } from '@/contexts/CurrencyContext';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/app/components/ui/dropdown-menu';

interface CheckoutLink {
  id: string;
  product_id: string | null;
  brand_id: string | null;
  order_sku: string;
  name: string;
  phone: string | null;
  email: string | null;
  payment_methods: any;
  shipping_options: any;
  checkout_url: string | null;
  currency: string | null;
  created_at: string | null;
  updated_at: string | null;
}

interface Product {
  id: string;
  name: string;
  sku: string;
  price: number | null;
  selling_price: number | null;
  image_url: string | null;
}

interface EnhancedCheckoutLinksTableProps {
  refresh?: boolean;
  onRefresh?: () => void;
  onViewDetails?: (link: CheckoutLink & { product?: Product }) => void;
}

export function EnhancedCheckoutLinksTable({ 
  refresh, 
  onRefresh, 
  onViewDetails 
}: EnhancedCheckoutLinksTableProps) {
  const { profile, brand } = useAuth();
  const { formatAmount } = useCurrency();
  const [checkoutLinks, setCheckoutLinks] = useState<(CheckoutLink & { product?: Product })[]>([]);
  const [loading, setLoading] = useState(true);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const fetchCheckoutLinks = async () => {
    if (!profile?.brand_id) return;

    try {
      setLoading(true);
      
      // Fetch checkout links
      const { data: links, error: linksError } = await supabase
        .from('checkoutlink')
        .select('*')
        .eq('brand_id', profile.brand_id)
        .order('created_at', { ascending: false });

      if (linksError) throw linksError;

      // Fetch product details for each link
      const linksWithProducts = await Promise.all(
        (links || []).map(async (link) => {
          if (link.product_id) {
            // Check product_type to determine which table to query
            const linkWithType = link as any;
            const productType = linkWithType.product_type || 'clothes';
            
            // Determine table name and select fields based on product type
            let tableName: string;
            let selectFields: string;
            
            if (productType === 'electronics') {
              tableName = 'products';
              selectFields = 'id, product_name, name, sku, selling_price, base_price, product_images';
            } else if (productType === 'other' || productType === 'otheritems') {
              tableName = 'otheritems';
              selectFields = 'id, name, sku, selling_price, base_price, images';
            } else {
              // Default to clothes
              tableName = 'clothes';
              selectFields = 'id, name, sku, price, selling_price, image_url';
            }
            
            const { data: product, error: productError } = await supabase
              .from(tableName)
              .select(selectFields)
              .eq('id', link.product_id)
              .single();

            if (!productError && product) {
              // Format product for consistent display
              const productData = product as any;
              let formattedProduct: any;
              
              if (productType === 'electronics') {
                formattedProduct = {
                  id: productData.id,
                  name: productData.product_name || productData.name || 'Unnamed Product',
                  sku: productData.sku || '',
                  price: productData.selling_price || productData.base_price || 0,
                  image_url: productData.product_images && productData.product_images.length > 0
                    ? (typeof productData.product_images[0] === 'string' 
                        ? productData.product_images[0] 
                        : productData.product_images[0]?.url || productData.product_images[0]?.image_url)
                    : null
                };
              } else if (productType === 'other' || productType === 'otheritems') {
                formattedProduct = {
                  id: productData.id,
                  name: productData.name || 'Unnamed Product',
                  sku: productData.sku || '',
                  price: productData.selling_price || productData.base_price || 0,
                  image_url: productData.images && productData.images.length > 0
                    ? (typeof productData.images[0] === 'string' ? productData.images[0] : null)
                    : null
                };
              } else {
                // Default to clothes format
                formattedProduct = productData;
              }
              
              console.log('Product image URL for', formattedProduct.name, ':', formattedProduct.image_url);
              
              return { ...link, product: formattedProduct };
            } else if (productError) {
              console.error(`Error fetching product for checkout link ${link.id}:`, productError);
            }
          }
          return link;
        })
      );

      setCheckoutLinks(linksWithProducts);
    } catch (error) {
      console.error('Error fetching checkout links:', error);
      toast({
        title: 'Error',
        description: 'Failed to load checkout links',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
      if (onRefresh) onRefresh();
    }
  };

  useEffect(() => {
    fetchCheckoutLinks();
  }, [profile?.brand_id, refresh]);

  const getCheckoutUrl = (link: CheckoutLink) => {
    // Use the saved checkout_url from database if available
    if (link.checkout_url) {
      return link.checkout_url;
    }
    // Fallback: Generate URL with correct format
    return `https://spenspay.spensit.com/checkout/${link.brand_id}/${link.product_id}`;
  };

  const copyToClipboard = async (link: CheckoutLink) => {
    const url = getCheckoutUrl(link);
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(link.id);
      toast({
        title: 'Copied!',
        description: 'Checkout link copied to clipboard',
      });
      setTimeout(() => setCopiedId(null), 2000);
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to copy link',
        variant: 'destructive',
      });
    }
  };

  const handleShareLink = async (link: CheckoutLink) => {
    const url = getCheckoutUrl(link);
    const message = `Dear Customer,\n\nPlease place your order through my Spensit checkout link below:\n\n${url}`;

    try {
      // Use Web Share API if available (mobile browsers, some desktop browsers)
      if (navigator.share) {
        await navigator.share({
          title: 'Spensit Checkout Link',
          text: message,
          url: url
        });
      } else {
        // Fallback: Copy to clipboard
        await navigator.clipboard.writeText(message);
        toast({
          title: 'Copied!',
          description: 'Message copied to clipboard',
        });
      }
    } catch (error) {
      // User cancelled or error occurred
      if (error instanceof Error && error.name !== 'AbortError') {
        toast({
          title: 'Error',
          description: 'Failed to share link',
          variant: 'destructive',
        });
      }
    }
  };

  const formatDate = (dateString: string | null) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  const getPrice = (link: CheckoutLink & { product?: Product }) => {
    if (link.product) {
      return link.product.selling_price || link.product.price || 0;
    }
    return 0;
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center py-12">
        <Loader2 className="animate-spin text-gray-400" size={32} />
      </div>
    );
  }

  if (checkoutLinks.length === 0) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-500">No checkout links found</p>
        <p className="text-sm text-gray-400 mt-2">Create your first checkout link to get started</p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full">
        <thead>
          <tr className="border-b border-gray-200">
            <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Product</th>
            <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Product ID</th>
            <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Price</th>
            <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Created</th>
            <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Link</th>
            <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">Actions</th>
          </tr>
        </thead>
        <tbody>
          {checkoutLinks.map((link) => (
            <tr 
              key={link.id} 
              className="border-b border-gray-100 hover:bg-gray-50 transition-colors"
            >
              <td className="py-4 px-4">
                <div className="flex items-center gap-3">
                  {link.product?.image_url ? (
                    <img
                      src={link.product.image_url}
                      alt={link.product.name}
                      className="w-10 h-10 rounded-lg object-cover"
                      onError={(e) => {
                        const target = e.target as HTMLImageElement;
                        target.style.display = 'none';
                        const parent = target.parentElement;
                        if (parent) {
                          const fallback = document.createElement('div');
                          fallback.className = 'w-10 h-10 rounded-lg bg-gray-200 flex items-center justify-center';
                          fallback.innerHTML = '<svg class="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"></path></svg>';
                          parent.insertBefore(fallback, target);
                        }
                      }}
                    />
                  ) : (
                    <div className="w-10 h-10 rounded-lg bg-gray-200 flex items-center justify-center">
                      <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"></path>
                      </svg>
                    </div>
                  )}
                  <div>
                    <p className="font-semibold text-gray-900">
                      {link.product?.name || 'Product Not Found'}
                    </p>
                    <p className="text-sm text-gray-500">
                      SKU: {link.product?.sku || link.order_sku}
                    </p>
                  </div>
                </div>
              </td>
              <td className="py-4 px-4">
                <p className="text-sm text-gray-600 font-mono">
                  {link.product_id?.slice(0, 8)}...
                </p>
              </td>
              <td className="py-4 px-4">
                <p className="font-semibold text-gray-900">
                  {formatAmount(getPrice(link))}
                </p>
              </td>
              <td className="py-4 px-4">
                <p className="text-sm text-gray-600">
                  {formatDate(link.created_at)}
                </p>
              </td>
              <td className="py-4 px-4">
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => copyToClipboard(link)}
                    className="flex items-center gap-2"
                  >
                    {copiedId === link.id ? (
                      <>
                        <Check size={14} className="text-green-600" />
                        <span className="text-green-600">Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy size={14} />
                        <span>Copy Link</span>
                      </>
                    )}
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleShareLink(link)}
                    className="flex items-center gap-2"
                    title="Share checkout link"
                  >
                    <Send size={14} />
                    <span className="hidden sm:inline">Share</span>
                  </Button>
                </div>
              </td>
              <td className="py-4 px-4">
                <div className="flex justify-end gap-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => onViewDetails && onViewDetails(link)}
                    className="flex items-center gap-2"
                  >
                    <Eye size={16} />
                    <span>View</span>
                  </Button>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="sm">
                        <MoreVertical size={16} />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => copyToClipboard(link)}>
                        <Copy size={14} className="mr-2" />
                        Copy Link
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => onViewDetails && onViewDetails(link)}>
                        <Eye size={14} className="mr-2" />
                        View Details
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

