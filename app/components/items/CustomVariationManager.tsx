'use client'

import React, { useState } from 'react';
import { Button } from '@/app/components/ui/button';
import { Input } from '@/app/components/ui/input';
import { Label } from '@/app/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/app/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle } from '@/app/components/ui/card';
import { Trash2, Plus } from 'lucide-react';
import { Badge } from '@/app/components/ui/badge';

// Standard size options
const STANDARD_SIZES = ["XS", "S", "M", "L", "XL", "XXL"];
const NUMERIC_SIZES = ["36", "38", "40", "42", "44", "46"];
const SHOE_SIZES = ["6", "7", "8", "9", "10", "11", "12"];
const KIDS_SIZES = ["2Y", "3Y", "4Y", "5Y", "6Y", "7Y", "8Y", "9Y", "10Y"];

// Standard secondary options
const COLOR_OPTIONS = ["Black", "White", "Navy", "Grey", "Red", "Blue", "Green", "Yellow", "Pink", "Purple"];
const YEAR_OPTIONS = Array.from({ length: 30 }, (_, i) => (new Date().getFullYear() - i).toString());
const MODEL_OPTIONS = ["Basic", "Pro", "Premium", "Limited Edition", "Classic", "Modern"];

export interface CustomVariation {
  id: string;
  variation_type: 'Size' | 'Version' | string; // Size, Version, or custom
  variation_value: string; // The actual value (e.g., "Large", "v2.0", custom)
  secondary_type: 'Color' | 'Year' | 'Model' | string; // Color, Year, Model, or custom
  secondary_value: string; // The actual secondary value
  quantity: number;
  price: number;
  use_standard_size?: boolean;
  use_standard_secondary?: boolean;
}

interface CustomVariationManagerProps {
  variations: CustomVariation[];
  onChange: (variations: CustomVariation[]) => void;
  isMobile?: boolean;
}

export const CustomVariationManager: React.FC<CustomVariationManagerProps> = ({ 
  variations, 
  onChange,
  isMobile = false 
}) => {
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [newVariation, setNewVariation] = useState<Partial<CustomVariation>>({
    variation_type: 'Size',
    variation_value: '',
    secondary_type: 'Color',
    secondary_value: '',
    quantity: 0,
    price: 0,
    use_standard_size: true,
    use_standard_secondary: true
  });

  const addVariation = () => {
    if (!newVariation.variation_value || !newVariation.secondary_value || 
        !newVariation.quantity || !newVariation.price) {
      return;
    }

    const variation: CustomVariation = {
      id: `var-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`,
      variation_type: newVariation.variation_type || 'Size',
      variation_value: newVariation.variation_value,
      secondary_type: newVariation.secondary_type || 'Color',
      secondary_value: newVariation.secondary_value,
      quantity: newVariation.quantity || 0,
      price: newVariation.price || 0,
      use_standard_size: newVariation.use_standard_size,
      use_standard_secondary: newVariation.use_standard_secondary
    };

    onChange([...variations, variation]);
    
    // Reset form
    setNewVariation({
      variation_type: 'Size',
      variation_value: '',
      secondary_type: 'Color',
      secondary_value: '',
      quantity: 0,
      price: 0,
      use_standard_size: true,
      use_standard_secondary: true
    });
  };

  const removeVariation = (index: number) => {
    onChange(variations.filter((_, i) => i !== index));
  };

  const getSizeOptions = () => {
    switch (newVariation.variation_type) {
      case 'Size':
        return STANDARD_SIZES;
      default:
        return [];
    }
  };

  const getSecondaryOptions = () => {
    switch (newVariation.secondary_type) {
      case 'Color':
        return COLOR_OPTIONS;
      case 'Year':
        return YEAR_OPTIONS;
      case 'Model':
        return MODEL_OPTIONS;
      default:
        return [];
    }
  };

  if (isMobile) {
    // Mobile Revolut-style UI
    return (
      <div className="space-y-4" style={{ fontFamily: 'Aeonik Pro, sans-serif' }}>
        <div className="bg-white rounded-2xl p-4 shadow-sm space-y-4">
          {/* Variation Type */}
          <div className="space-y-2">
            <Label className="text-sm font-medium text-gray-700">Variation Type</Label>
            <Select 
              value={newVariation.variation_type} 
              onValueChange={(value) => setNewVariation(prev => ({ 
                ...prev, 
                variation_type: value,
                variation_value: '',
                use_standard_size: value === 'Size'
              }))}
            >
              <SelectTrigger className="h-12 rounded-xl border-gray-200">
                <SelectValue placeholder="Select type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Size">Size</SelectItem>
                <SelectItem value="Version">Version</SelectItem>
                <SelectItem value="Custom">Custom Type</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Variation Value */}
          {newVariation.variation_type === 'Size' ? (
            <div className="space-y-2">
              <Label className="text-sm font-medium text-gray-700">Size</Label>
              <div className="space-y-2">
                <div className="flex items-center gap-2 mb-2">
                  <Button
                    type="button"
                    variant={newVariation.use_standard_size ? "default" : "outline"}
                    size="sm"
                    onClick={() => setNewVariation(prev => ({ ...prev, use_standard_size: true, variation_value: '' }))}
                    className="flex-1 rounded-lg"
                  >
                    Standard
                  </Button>
                  <Button
                    type="button"
                    variant={!newVariation.use_standard_size ? "default" : "outline"}
                    size="sm"
                    onClick={() => setNewVariation(prev => ({ ...prev, use_standard_size: false, variation_value: '' }))}
                    className="flex-1 rounded-lg"
                  >
                    Custom
                  </Button>
                </div>
                {newVariation.use_standard_size ? (
                  <Select 
                    value={newVariation.variation_value} 
                    onValueChange={(value) => setNewVariation(prev => ({ ...prev, variation_value: value }))}
                  >
                    <SelectTrigger className="h-12 rounded-xl border-gray-200">
                      <SelectValue placeholder="Select size" />
                    </SelectTrigger>
                    <SelectContent>
                      {STANDARD_SIZES.map(size => (
                        <SelectItem key={size} value={size}>{size}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                ) : (
                  <Input
                    value={newVariation.variation_value}
                    onChange={(e) => setNewVariation(prev => ({ ...prev, variation_value: e.target.value }))}
                    placeholder="Enter custom size"
                    className="h-12 rounded-xl border-gray-200"
                  />
                )}
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              <Label className="text-sm font-medium text-gray-700">
                {newVariation.variation_type === 'Version' ? 'Version' : 'Custom Value'}
              </Label>
              <Input
                value={newVariation.variation_value}
                onChange={(e) => setNewVariation(prev => ({ ...prev, variation_value: e.target.value }))}
                placeholder={newVariation.variation_type === 'Version' ? 'e.g., v2.0' : 'Enter value'}
                className="h-12 rounded-xl border-gray-200"
              />
            </div>
          )}

          {/* Secondary Type */}
          <div className="space-y-2">
            <Label className="text-sm font-medium text-gray-700">Secondary Attribute</Label>
            <Select 
              value={newVariation.secondary_type} 
              onValueChange={(value) => setNewVariation(prev => ({ 
                ...prev, 
                secondary_type: value,
                secondary_value: '',
                use_standard_secondary: ['Color', 'Year', 'Model'].includes(value)
              }))}
            >
              <SelectTrigger className="h-12 rounded-xl border-gray-200">
                <SelectValue placeholder="Select type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Color">Color</SelectItem>
                <SelectItem value="Year">Year</SelectItem>
                <SelectItem value="Model">Model</SelectItem>
                <SelectItem value="Custom">Custom</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Secondary Value */}
          {['Color', 'Year', 'Model'].includes(newVariation.secondary_type || '') ? (
            <div className="space-y-2">
              <Label className="text-sm font-medium text-gray-700">{newVariation.secondary_type}</Label>
              <div className="space-y-2">
                <div className="flex items-center gap-2 mb-2">
                  <Button
                    type="button"
                    variant={newVariation.use_standard_secondary ? "default" : "outline"}
                    size="sm"
                    onClick={() => setNewVariation(prev => ({ ...prev, use_standard_secondary: true, secondary_value: '' }))}
                    className="flex-1 rounded-lg"
                  >
                    Standard
                  </Button>
                  <Button
                    type="button"
                    variant={!newVariation.use_standard_secondary ? "default" : "outline"}
                    size="sm"
                    onClick={() => setNewVariation(prev => ({ ...prev, use_standard_secondary: false, secondary_value: '' }))}
                    className="flex-1 rounded-lg"
                  >
                    Custom
                  </Button>
                </div>
                {newVariation.use_standard_secondary ? (
                  <Select 
                    value={newVariation.secondary_value} 
                    onValueChange={(value) => setNewVariation(prev => ({ ...prev, secondary_value: value }))}
                  >
                    <SelectTrigger className="h-12 rounded-xl border-gray-200">
                      <SelectValue placeholder={`Select ${newVariation.secondary_type?.toLowerCase()}`} />
                    </SelectTrigger>
                    <SelectContent>
                      {getSecondaryOptions().map(opt => (
                        <SelectItem key={opt} value={opt}>{opt}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                ) : (
                  <Input
                    value={newVariation.secondary_value}
                    onChange={(e) => setNewVariation(prev => ({ ...prev, secondary_value: e.target.value }))}
                    placeholder={`Enter custom ${newVariation.secondary_type?.toLowerCase()}`}
                    className="h-12 rounded-xl border-gray-200"
                  />
                )}
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              <Label className="text-sm font-medium text-gray-700">Custom Attribute Value</Label>
              <Input
                value={newVariation.secondary_value}
                onChange={(e) => setNewVariation(prev => ({ ...prev, secondary_value: e.target.value }))}
                placeholder="Enter value"
                className="h-12 rounded-xl border-gray-200"
              />
            </div>
          )}

          {/* Quantity and Price */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label className="text-sm font-medium text-gray-700">Quantity</Label>
              <Input
                type="number"
                min="0"
                value={newVariation.quantity || ''}
                onChange={(e) => setNewVariation(prev => ({ ...prev, quantity: parseInt(e.target.value) || 0 }))}
                placeholder="0"
                className="h-12 rounded-xl border-gray-200"
              />
            </div>
            <div className="space-y-2">
              <Label className="text-sm font-medium text-gray-700">Price</Label>
              <Input
                type="number"
                step="0.01"
                min="0"
                value={newVariation.price || ''}
                onChange={(e) => setNewVariation(prev => ({ ...prev, price: parseFloat(e.target.value) || 0 }))}
                placeholder="0.00"
                className="h-12 rounded-xl border-gray-200"
              />
            </div>
          </div>

          {/* Add Button */}
          <Button 
            type="button"
            onClick={addVariation}
            className="w-full h-12 rounded-xl bg-black hover:bg-gray-800 text-white font-medium"
            disabled={!newVariation.variation_value || !newVariation.secondary_value || !newVariation.quantity || !newVariation.price}
          >
            <Plus className="w-5 h-5 mr-2" />
            Add Variation
          </Button>
        </div>

        {/* Variation List */}
        {variations.length > 0 && (
          <div className="space-y-2">
            <Label className="text-sm font-medium text-gray-700">Added Variations</Label>
            {variations.map((variation, index) => (
              <div 
                key={variation.id} 
                className="bg-white rounded-2xl p-4 shadow-sm flex items-center justify-between"
              >
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <Badge variant="outline" className="text-xs">
                      {variation.variation_type}: {variation.variation_value}
                    </Badge>
                    <Badge variant="outline" className="text-xs">
                      {variation.secondary_type}: {variation.secondary_value}
                    </Badge>
                  </div>
                  <div className="flex items-center gap-4 text-sm text-gray-600">
                    <span>Qty: {variation.quantity}</span>
                    <span className="font-semibold text-gray-900">${variation.price.toFixed(2)}</span>
                  </div>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => removeVariation(index)}
                  className="rounded-full"
                >
                  <Trash2 className="w-4 h-4 text-red-500" />
                </Button>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  // Desktop UI
  return (
    <Card>
      <CardHeader>
        <CardTitle>Custom Variations</CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Add New Variation */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-4">
          {/* Variation Type */}
          <div className="space-y-2">
            <Label>Variation Type</Label>
            <Select 
              value={newVariation.variation_type} 
              onValueChange={(value) => setNewVariation(prev => ({ 
                ...prev, 
                variation_type: value,
                variation_value: '',
                use_standard_size: value === 'Size'
              }))}
            >
              <SelectTrigger>
                <SelectValue placeholder="Type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Size">Size</SelectItem>
                <SelectItem value="Version">Version</SelectItem>
                <SelectItem value="Custom">Custom</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Variation Value */}
          <div className="space-y-2">
            <Label>Value</Label>
            {newVariation.variation_type === 'Size' && newVariation.use_standard_size ? (
              <Select 
                value={newVariation.variation_value} 
                onValueChange={(value) => setNewVariation(prev => ({ ...prev, variation_value: value }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Size" />
                </SelectTrigger>
                <SelectContent>
                  {STANDARD_SIZES.map(size => (
                    <SelectItem key={size} value={size}>{size}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ) : (
              <Input
                value={newVariation.variation_value}
                onChange={(e) => setNewVariation(prev => ({ ...prev, variation_value: e.target.value }))}
                placeholder="Enter value"
              />
            )}
          </div>

          {/* Secondary Type */}
          <div className="space-y-2">
            <Label>Attribute</Label>
            <Select 
              value={newVariation.secondary_type} 
              onValueChange={(value) => setNewVariation(prev => ({ 
                ...prev, 
                secondary_type: value,
                secondary_value: '',
                use_standard_secondary: ['Color', 'Year', 'Model'].includes(value)
              }))}
            >
              <SelectTrigger>
                <SelectValue placeholder="Attribute" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Color">Color</SelectItem>
                <SelectItem value="Year">Year</SelectItem>
                <SelectItem value="Model">Model</SelectItem>
                <SelectItem value="Custom">Custom</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Secondary Value */}
          <div className="space-y-2">
            <Label>Attribute Value</Label>
            {['Color', 'Year', 'Model'].includes(newVariation.secondary_type || '') && newVariation.use_standard_secondary ? (
              <Select 
                value={newVariation.secondary_value} 
                onValueChange={(value) => setNewVariation(prev => ({ ...prev, secondary_value: value }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select" />
                </SelectTrigger>
                <SelectContent>
                  {getSecondaryOptions().map(opt => (
                    <SelectItem key={opt} value={opt}>{opt}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ) : (
              <Input
                value={newVariation.secondary_value}
                onChange={(e) => setNewVariation(prev => ({ ...prev, secondary_value: e.target.value }))}
                placeholder="Enter value"
              />
            )}
          </div>

          {/* Quantity */}
          <div className="space-y-2">
            <Label>Quantity</Label>
            <Input
              type="number"
              min="0"
              value={newVariation.quantity || ''}
              onChange={(e) => setNewVariation(prev => ({ ...prev, quantity: parseInt(e.target.value) || 0 }))}
              placeholder="0"
            />
          </div>

          {/* Price */}
          <div className="space-y-2">
            <Label>Price</Label>
            <Input
              type="number"
              step="0.01"
              min="0"
              value={newVariation.price || ''}
              onChange={(e) => setNewVariation(prev => ({ ...prev, price: parseFloat(e.target.value) || 0 }))}
              placeholder="0.00"
            />
          </div>
        </div>

        {/* Toggle buttons for Size and Secondary */}
        <div className="flex gap-4 text-sm">
          {newVariation.variation_type === 'Size' && (
            <div className="flex items-center gap-2">
              <span className="text-gray-600">Size Type:</span>
              <Button
                type="button"
                variant={newVariation.use_standard_size ? "default" : "outline"}
                size="sm"
                onClick={() => setNewVariation(prev => ({ ...prev, use_standard_size: true, variation_value: '' }))}
              >
                Standard
              </Button>
              <Button
                type="button"
                variant={!newVariation.use_standard_size ? "default" : "outline"}
                size="sm"
                onClick={() => setNewVariation(prev => ({ ...prev, use_standard_size: false, variation_value: '' }))}
              >
                Custom
              </Button>
            </div>
          )}
          {['Color', 'Year', 'Model'].includes(newVariation.secondary_type || '') && (
            <div className="flex items-center gap-2">
              <span className="text-gray-600">{newVariation.secondary_type} Type:</span>
              <Button
                type="button"
                variant={newVariation.use_standard_secondary ? "default" : "outline"}
                size="sm"
                onClick={() => setNewVariation(prev => ({ ...prev, use_standard_secondary: true, secondary_value: '' }))}
              >
                Standard
              </Button>
              <Button
                type="button"
                variant={!newVariation.use_standard_secondary ? "default" : "outline"}
                size="sm"
                onClick={() => setNewVariation(prev => ({ ...prev, use_standard_secondary: false, secondary_value: '' }))}
              >
                Custom
              </Button>
            </div>
          )}
        </div>

        {/* Add Button */}
        <Button 
          type="button"
          onClick={addVariation}
          disabled={!newVariation.variation_value || !newVariation.secondary_value || !newVariation.quantity || !newVariation.price}
        >
          <Plus className="w-4 h-4 mr-2" />
          Add Variation
        </Button>

        {/* Variations List */}
        {variations.length > 0 && (
          <div className="space-y-2">
            <Label>Added Variations ({variations.length})</Label>
            <div className="border rounded-lg divide-y">
              {variations.map((variation, index) => (
                <div key={variation.id} className="p-3 flex items-center justify-between hover:bg-gray-50">
                  <div className="flex items-center gap-3">
                    <Badge variant="secondary">
                      {variation.variation_type}: {variation.variation_value}
                    </Badge>
                    <Badge variant="secondary">
                      {variation.secondary_type}: {variation.secondary_value}
                    </Badge>
                    <span className="text-sm text-gray-600">Qty: {variation.quantity}</span>
                    <span className="text-sm font-semibold">${variation.price.toFixed(2)}</span>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => removeVariation(index)}
                  >
                    <Trash2 className="w-4 h-4 text-red-500" />
                  </Button>
                </div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};


