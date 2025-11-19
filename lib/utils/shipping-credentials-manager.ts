/**
 * Shipping Credentials Management Utility
 * 
 * This utility helps manage shipping credentials for each brand ID
 * and ensures the Pathao service is properly configured for each user.
 */

import { supabase } from '@/integrations/supabase/client';
import { createRouteXpressService } from '@/lib/services/routexpress-shipping';

export interface BrandShippingInfo {
  brand_id: string;
  brand_name?: string;
  pathao_enabled: boolean;
  steadfast_enabled: boolean;
  has_pathao_credentials: boolean;
  has_steadfast_credentials: boolean;
  pathao_credentials?: {
    api_key: string;
    api_secret: string;
    username: string;
    password: string;
  };
  steadfast_credentials?: {
    api_key: string;
    api_secret: string;
  };
}

export class ShippingCredentialsManager {
  /**
   * Get all brands with their shipping configurations
   */
  static async getAllBrandShippingConfigs(): Promise<BrandShippingInfo[]> {
    try {
      // Fetch all brands
      const { data: brandsData, error: brandsError } = await supabase
        .from('brands')
        .select('id, name')
        .order('name');

      if (brandsError) throw brandsError;

      // Fetch all shipping configurations
      const { data: shippingData, error: shippingError } = await supabase
        .from('shipping')
        .select('*')
        .order('brand_id');

      if (shippingError) throw shippingError;

      // Combine and analyze data
      return (brandsData || []).map(brand => {
        const shippingConfig = shippingData?.find(s => s.brand_id === brand.id);
        
        let hasPathaoCreds = false;
        let hasSteadfastCreds = false;
        let pathaoCredentials;
        let steadfastCredentials;

        if (shippingConfig?.credentials) {
          const creds = shippingConfig.credentials as any;
          
          // Check Pathao credentials
          if (creds.pathao) {
            hasPathaoCreds = !!(
              creds.pathao.api_key && 
              creds.pathao.api_secret && 
              creds.pathao.username && 
              creds.pathao.password
            );
            
            if (hasPathaoCreds) {
              pathaoCredentials = {
                api_key: creds.pathao.api_key,
                api_secret: creds.pathao.api_secret,
                username: creds.pathao.username,
                password: creds.pathao.password
              };
            }
          }
          
          // Check Steadfast credentials
          if (creds.steadfast) {
            hasSteadfastCreds = !!(
              creds.steadfast.api_key && 
              creds.steadfast.api_secret
            );
            
            if (hasSteadfastCreds) {
              steadfastCredentials = {
                api_key: creds.steadfast.api_key,
                api_secret: creds.steadfast.api_secret
              };
            }
          }
        }

        return {
          brand_id: brand.id,
          brand_name: brand.name,
          pathao_enabled: shippingConfig?.pathao_courier || false,
          steadfast_enabled: (shippingConfig?.steadfast || shippingConfig?.steadfastapi) || false,
          has_pathao_credentials: hasPathaoCreds,
          has_steadfast_credentials: hasSteadfastCreds,
          pathao_credentials: pathaoCredentials,
          steadfast_credentials: steadfastCredentials
        };
      });
    } catch (error) {
      console.error('Error fetching brand shipping configurations:', error);
      throw error;
    }
  }

  /**
   * Test Pathao integration for a specific brand
   */
  static async testPathaoForBrand(brandId: string): Promise<{
    success: boolean;
    token?: string;
    cities?: number;
    zones?: number;
    stores?: number;
    error?: string;
  }> {
    try {
      const shippingService = createRouteXpressService(brandId);
      
      // Test token generation
      const token = await shippingService.getPathaoToken();
      
      // Test getting cities
      const cities = await shippingService.getPathaoCities();
      
      // Test getting zones (using first city if available)
      let zones = 0;
      if (cities.length > 0) {
        const zonesData = await shippingService.getPathaoZones(cities[0].city_id || cities[0].id);
        zones = zonesData.length;
      }
      
      // Test getting stores
      const stores = await shippingService.getPathaoStores();
      
      return {
        success: true,
        token: token ? 'Generated successfully' : 'Failed to generate',
        cities: cities.length,
        zones,
        stores: stores.length
      };
    } catch (error: any) {
      return {
        success: false,
        error: error.message || 'Unknown error'
      };
    }
  }

  /**
   * Test Steadfast integration for a specific brand
   */
  static async testSteadfastForBrand(brandId: string): Promise<{
    success: boolean;
    balance?: any;
    error?: string;
  }> {
    try {
      const shippingService = createRouteXpressService(brandId);
      
      // Test balance check
      const balance = await shippingService.getSteadfastBalance();
      
      return {
        success: true,
        balance
      };
    } catch (error: any) {
      return {
        success: false,
        error: error.message || 'Unknown error'
      };
    }
  }

  /**
   * Update shipping credentials for a brand
   */
  static async updateBrandCredentials(
    brandId: string, 
    credentials: {
      pathao?: {
        api_key: string;
        api_secret: string;
        username: string;
        password: string;
      };
      steadfast?: {
        api_key: string;
        api_secret: string;
      };
    },
    enabledServices: {
      pathao_courier?: boolean;
      steadfast?: boolean;
      steadfastapi?: boolean;
    }
  ): Promise<void> {
    try {
      // Check if shipping config exists
      const { data: existingConfig, error: fetchError } = await supabase
        .from('shipping')
        .select('id')
        .eq('brand_id', brandId)
        .single();

      if (fetchError && fetchError.code !== 'PGRST116') {
        throw fetchError;
      }

      const configData = {
        brand_id: brandId,
        credentials,
        ...enabledServices,
        updated_at: new Date().toISOString()
      };

      if (existingConfig) {
        // Update existing config
        const { error: updateError } = await supabase
          .from('shipping')
          .update(configData)
          .eq('brand_id', brandId);

        if (updateError) throw updateError;
      } else {
        // Create new config
        const { error: insertError } = await supabase
          .from('shipping')
          .insert({
            ...configData,
            created_at: new Date().toISOString()
          });

        if (insertError) throw insertError;
      }
    } catch (error) {
      console.error('Error updating brand credentials:', error);
      throw error;
    }
  }

  /**
   * Get shipping configuration for a specific brand
   */
  static async getBrandShippingConfig(brandId: string): Promise<BrandShippingInfo | null> {
    try {
      const configs = await this.getAllBrandShippingConfigs();
      return configs.find(config => config.brand_id === brandId) || null;
    } catch (error) {
      console.error('Error getting brand shipping config:', error);
      throw error;
    }
  }

  /**
   * Validate credentials format
   */
  static validateCredentials(credentials: any): {
    valid: boolean;
    errors: string[];
  } {
    const errors: string[] = [];

    if (credentials.pathao) {
      const pathao = credentials.pathao;
      if (!pathao.api_key) errors.push('Pathao API key is required');
      if (!pathao.api_secret) errors.push('Pathao API secret is required');
      if (!pathao.username) errors.push('Pathao username is required');
      if (!pathao.password) errors.push('Pathao password is required');
    }

    if (credentials.steadfast) {
      const steadfast = credentials.steadfast;
      if (!steadfast.api_key) errors.push('Steadfast API key is required');
      if (!steadfast.api_secret) errors.push('Steadfast API secret is required');
    }

    return {
      valid: errors.length === 0,
      errors
    };
  }

  /**
   * Get summary of all brand shipping configurations
   */
  static async getShippingSummary(): Promise<{
    total_brands: number;
    pathao_enabled: number;
    steadfast_enabled: number;
    pathao_with_credentials: number;
    steadfast_with_credentials: number;
    brands_needing_setup: string[];
  }> {
    try {
      const configs = await this.getAllBrandShippingConfigs();
      
      const summary = {
        total_brands: configs.length,
        pathao_enabled: configs.filter(c => c.pathao_enabled).length,
        steadfast_enabled: configs.filter(c => c.steadfast_enabled).length,
        pathao_with_credentials: configs.filter(c => c.pathao_enabled && c.has_pathao_credentials).length,
        steadfast_with_credentials: configs.filter(c => c.steadfast_enabled && c.has_steadfast_credentials).length,
        brands_needing_setup: configs
          .filter(c => (c.pathao_enabled && !c.has_pathao_credentials) || (c.steadfast_enabled && !c.has_steadfast_credentials))
          .map(c => c.brand_name || c.brand_id)
      };

      return summary;
    } catch (error) {
      console.error('Error getting shipping summary:', error);
      throw error;
    }
  }
}

// Export utility functions for easy use
export const {
  getAllBrandShippingConfigs,
  testPathaoForBrand,
  testSteadfastForBrand,
  updateBrandCredentials,
  getBrandShippingConfig,
  validateCredentials,
  getShippingSummary
} = ShippingCredentialsManager;
