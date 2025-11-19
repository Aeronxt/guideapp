/**
 * Enhanced Shipping Credentials Checker
 * Uses Supabase client queries directly to fetch and validate credentials
 */

import { supabase } from '@/integrations/supabase/client';
import { createRouteXpressService } from '@/lib/services/routexpress-shipping';

export interface BrandShippingStatus {
  brand_id: string;
  brand_name?: string;
  pathao_enabled: boolean;
  steadfast_enabled: boolean;
  has_pathao_credentials: boolean;
  has_steadfast_credentials: boolean;
  pathao_credentials_valid: boolean;
  steadfast_credentials_valid: boolean;
  pathao_test_result?: {
    success: boolean;
    token?: string;
    cities?: number;
    zones?: number;
    stores?: number;
    error?: string;
    timestamp: string;
  };
  steadfast_test_result?: {
    success: boolean;
    balance?: any;
    error?: string;
    timestamp: string;
  };
}

export class ShippingCredentialsChecker {
  /**
   * Get all brands with their shipping configurations using Supabase client
   */
  static async getAllBrandShippingStatus(): Promise<BrandShippingStatus[]> {
    try {
      console.log('🔍 Fetching all brand shipping configurations...');
      
      // Fetch all brands
      const { data: brandsData, error: brandsError } = await supabase
        .from('brands')
        .select('id, name')
        .order('name');

      if (brandsError) {
        console.error('❌ Error fetching brands:', brandsError);
        throw brandsError;
      }

      console.log(`📊 Found ${brandsData?.length || 0} brands`);

      // Fetch all shipping configurations
      const { data: shippingData, error: shippingError } = await supabase
        .from('shipping')
        .select('*')
        .order('brand_id');

      if (shippingError) {
        console.error('❌ Error fetching shipping configs:', shippingError);
        throw shippingError;
      }

      console.log(`📦 Found ${shippingData?.length || 0} shipping configurations`);

      // Process each brand
      const results: BrandShippingStatus[] = [];
      
      for (const brand of brandsData || []) {
        const shippingConfig = shippingData?.find(s => s.brand_id === brand.id);
        
        let hasPathaoCreds = false;
        let hasSteadfastCreds = false;
        let pathaoCredsValid = false;
        let steadfastCredsValid = false;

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
            
            // Additional validation for Pathao credentials
            if (hasPathaoCreds) {
              pathaoCredsValid = this.validatePathaoCredentials(creds.pathao);
            }
          }
          
          // Check Steadfast credentials
          if (creds.steadfast) {
            hasSteadfastCreds = !!(
              creds.steadfast.api_key && 
              creds.steadfast.api_secret
            );
            
            // Additional validation for Steadfast credentials
            if (hasSteadfastCreds) {
              steadfastCredsValid = this.validateSteadfastCredentials(creds.steadfast);
            }
          }
        }

        results.push({
          brand_id: brand.id,
          brand_name: brand.name,
          pathao_enabled: shippingConfig?.pathao_courier || false,
          steadfast_enabled: (shippingConfig?.steadfast || shippingConfig?.steadfastapi) || false,
          has_pathao_credentials: hasPathaoCreds,
          has_steadfast_credentials: hasSteadfastCreds,
          pathao_credentials_valid: pathaoCredsValid,
          steadfast_credentials_valid: steadfastCredsValid
        });
      }

      console.log(`✅ Processed ${results.length} brand configurations`);
      return results;
    } catch (error) {
      console.error('❌ Error in getAllBrandShippingStatus:', error);
      throw error;
    }
  }

  /**
   * Test Pathao integration for a specific brand using Supabase client
   */
  static async testPathaoForBrand(brandId: string): Promise<BrandShippingStatus['pathao_test_result']> {
    try {
      console.log(`🧪 Testing Pathao integration for brand: ${brandId}`);
      
      const shippingService = createRouteXpressService(brandId);
      
      // Test token generation with enhanced error handling
      console.log('🔐 Testing token generation...');
      let tokenResult;
      try {
        const token = await shippingService.getPathaoToken();
        tokenResult = {
          success: true,
          token: token ? 'Generated successfully' : 'Failed to generate',
          tokenLength: token?.length || 0,
          tokenPreview: token ? token.substring(0, 10) + '...' : 'N/A'
        };
      } catch (tokenError: any) {
        console.error('❌ Token generation failed:', tokenError);
        tokenResult = {
          success: false,
          error: tokenError.message,
          errorType: tokenError.constructor.name
        };
      }
      
      // Only proceed with other tests if token generation succeeded
      if (!tokenResult.success) {
        return {
          success: false,
          error: `Token generation failed: ${tokenResult.error}`,
          timestamp: new Date().toISOString()
        };
      }
      
      // Test getting cities
      console.log('🏙️ Testing cities fetch...');
      let citiesResult: { success: boolean; count?: number; error?: string };
      try {
        const cities = await shippingService.getPathaoCities();
        citiesResult = { success: true, count: cities.length };
      } catch (citiesError: any) {
        console.error('❌ Cities fetch failed:', citiesError);
        citiesResult = { success: false, error: citiesError.message };
      }
      
      // Test getting zones (using first city if available)
      let zonesResult: { success: boolean; count?: number; error?: string } = { success: false };
      if (citiesResult.success && citiesResult.count && citiesResult.count > 0) {
        console.log('🏘️ Testing zones fetch...');
        try {
          const cities = await shippingService.getPathaoCities();
          const zones = await shippingService.getPathaoZones(cities[0].city_id || cities[0].id);
          zonesResult = { success: true, count: zones.length };
        } catch (zonesError: any) {
          console.error('❌ Zones fetch failed:', zonesError);
          zonesResult = { success: false, error: zonesError.message };
        }
      }
      
      // Test getting stores
      console.log('🏪 Testing stores fetch...');
      let storesResult;
      try {
        const stores = await shippingService.getPathaoStores();
        storesResult = { success: true, count: stores.length };
      } catch (storesError: any) {
        console.error('❌ Stores fetch failed:', storesError);
        storesResult = { success: false, error: storesError.message };
      }
      
      const result = {
        success: true,
        tokenResult,
        citiesResult,
        zonesResult,
        storesResult,
        timestamp: new Date().toISOString()
      };

      console.log(`✅ Pathao test completed for brand ${brandId}:`, result);
      return result;
    } catch (error: any) {
      const result = {
        success: false,
        error: error.message || 'Unknown error',
        timestamp: new Date().toISOString()
      };
      
      console.error(`❌ Pathao test failed for brand ${brandId}:`, error);
      return result;
    }
  }

  /**
   * Test Steadfast integration for a specific brand using Supabase client
   */
  static async testSteadfastForBrand(brandId: string): Promise<BrandShippingStatus['steadfast_test_result']> {
    try {
      console.log(`🧪 Testing Steadfast integration for brand: ${brandId}`);
      
      const shippingService = createRouteXpressService(brandId);
      
      // Test balance check
      console.log('💰 Testing balance check...');
      const balance = await shippingService.getSteadfastBalance();
      
      const result = {
        success: true,
        balance,
        timestamp: new Date().toISOString()
      };

      console.log(`✅ Steadfast test successful for brand ${brandId}:`, result);
      return result;
    } catch (error: any) {
      const result = {
        success: false,
        error: error.message || 'Unknown error',
        timestamp: new Date().toISOString()
      };
      
      console.error(`❌ Steadfast test failed for brand ${brandId}:`, error);
      return result;
    }
  }

  /**
   * Validate Pathao credentials format
   */
  private static validatePathaoCredentials(creds: any): boolean {
    try {
      // Check if all required fields exist and are not empty
      const requiredFields = ['api_key', 'api_secret', 'username', 'password'];
      
      for (const field of requiredFields) {
        if (!creds[field] || typeof creds[field] !== 'string' || creds[field].trim() === '') {
          console.log(`❌ Pathao credential validation failed: ${field} is missing or empty`);
          return false;
        }
      }

      // Additional format validations
      if (creds.api_key.length < 10) {
        console.log('❌ Pathao API key seems too short');
        return false;
      }

      if (creds.api_secret.length < 10) {
        console.log('❌ Pathao API secret seems too short');
        return false;
      }

      if (!creds.username.includes('@') && creds.username.length < 3) {
        console.log('❌ Pathao username seems invalid');
        return false;
      }

      if (creds.password.length < 6) {
        console.log('❌ Pathao password seems too short');
        return false;
      }

      console.log('✅ Pathao credentials format validation passed');
      return true;
    } catch (error) {
      console.error('❌ Error validating Pathao credentials:', error);
      return false;
    }
  }

  /**
   * Validate Steadfast credentials format
   */
  private static validateSteadfastCredentials(creds: any): boolean {
    try {
      // Check if all required fields exist and are not empty
      const requiredFields = ['api_key', 'api_secret'];
      
      for (const field of requiredFields) {
        if (!creds[field] || typeof creds[field] !== 'string' || creds[field].trim() === '') {
          console.log(`❌ Steadfast credential validation failed: ${field} is missing or empty`);
          return false;
        }
      }

      // Additional format validations
      if (creds.api_key.length < 10) {
        console.log('❌ Steadfast API key seems too short');
        return false;
      }

      if (creds.api_secret.length < 10) {
        console.log('❌ Steadfast API secret seems too short');
        return false;
      }

      console.log('✅ Steadfast credentials format validation passed');
      return true;
    } catch (error) {
      console.error('❌ Error validating Steadfast credentials:', error);
      return false;
    }
  }

  /**
   * Get shipping configuration for a specific brand using Supabase client
   */
  static async getBrandShippingConfig(brandId: string): Promise<BrandShippingStatus | null> {
    try {
      console.log(`🔍 Fetching shipping config for brand: ${brandId}`);
      
      // Fetch brand info
      const { data: brandData, error: brandError } = await supabase
        .from('brands')
        .select('id, name')
        .eq('id', brandId)
        .single();

      if (brandError) {
        console.error('❌ Error fetching brand:', brandError);
        throw brandError;
      }

      if (!brandData) {
        console.log(`❌ Brand not found: ${brandId}`);
        return null;
      }

      // Fetch shipping config
      const { data: shippingData, error: shippingError } = await supabase
        .from('shipping')
        .select('*')
        .eq('brand_id', brandId)
        .single();

      if (shippingError && shippingError.code !== 'PGRST116') {
        console.error('❌ Error fetching shipping config:', shippingError);
        throw shippingError;
      }

      let hasPathaoCreds = false;
      let hasSteadfastCreds = false;
      let pathaoCredsValid = false;
      let steadfastCredsValid = false;

      if (shippingData?.credentials) {
        const creds = shippingData.credentials as any;
        
        // Check Pathao credentials
        if (creds.pathao) {
          hasPathaoCreds = !!(
            creds.pathao.api_key && 
            creds.pathao.api_secret && 
            creds.pathao.username && 
            creds.pathao.password
          );
          
          if (hasPathaoCreds) {
            pathaoCredsValid = this.validatePathaoCredentials(creds.pathao);
          }
        }
        
        // Check Steadfast credentials
        if (creds.steadfast) {
          hasSteadfastCreds = !!(
            creds.steadfast.api_key && 
            creds.steadfast.api_secret
          );
          
          if (hasSteadfastCreds) {
            steadfastCredsValid = this.validateSteadfastCredentials(creds.steadfast);
          }
        }
      }

      const result = {
        brand_id: brandId,
        brand_name: brandData.name,
        pathao_enabled: shippingData?.pathao_courier || false,
        steadfast_enabled: (shippingData?.steadfast || shippingData?.steadfastapi) || false,
        has_pathao_credentials: hasPathaoCreds,
        has_steadfast_credentials: hasSteadfastCreds,
        pathao_credentials_valid: pathaoCredsValid,
        steadfast_credentials_valid: steadfastCredsValid
      };

      console.log(`✅ Retrieved shipping config for brand ${brandId}:`, result);
      return result;
    } catch (error) {
      console.error(`❌ Error getting brand shipping config for ${brandId}:`, error);
      throw error;
    }
  }

  /**
   * Get summary of all brand shipping configurations using Supabase client
   */
  static async getShippingSummary(): Promise<{
    total_brands: number;
    pathao_enabled: number;
    steadfast_enabled: number;
    pathao_with_valid_credentials: number;
    steadfast_with_valid_credentials: number;
    brands_needing_setup: string[];
    brands_with_invalid_credentials: string[];
  }> {
    try {
      const configs = await this.getAllBrandShippingStatus();
      
      const summary = {
        total_brands: configs.length,
        pathao_enabled: configs.filter(c => c.pathao_enabled).length,
        steadfast_enabled: configs.filter(c => c.steadfast_enabled).length,
        pathao_with_valid_credentials: configs.filter(c => c.pathao_enabled && c.pathao_credentials_valid).length,
        steadfast_with_valid_credentials: configs.filter(c => c.steadfast_enabled && c.steadfast_credentials_valid).length,
        brands_needing_setup: configs
          .filter(c => (c.pathao_enabled && !c.has_pathao_credentials) || (c.steadfast_enabled && !c.has_steadfast_credentials))
          .map(c => c.brand_name || c.brand_id),
        brands_with_invalid_credentials: configs
          .filter(c => (c.pathao_enabled && c.has_pathao_credentials && !c.pathao_credentials_valid) || 
                      (c.steadfast_enabled && c.has_steadfast_credentials && !c.steadfast_credentials_valid))
          .map(c => c.brand_name || c.brand_id)
      };

      console.log('📊 Shipping summary:', summary);
      return summary;
    } catch (error) {
      console.error('❌ Error getting shipping summary:', error);
      throw error;
    }
  }
}

// Export utility functions for easy use
export const {
  getAllBrandShippingStatus,
  testPathaoForBrand,
  testSteadfastForBrand,
  getBrandShippingConfig,
  getShippingSummary
} = ShippingCredentialsChecker;
