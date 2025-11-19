/**
 * Demonstration: How Supabase Client Queries Work with Pathao Service
 * 
 * This script demonstrates how the RouteXpress shipping service uses Supabase client
 * queries to fetch brand-specific credentials and run Pathao operations for each user.
 */

import { supabase } from '@/integrations/supabase/client';
import { createRouteXpressService } from '@/lib/services/routexpress-shipping';
import { ShippingCredentialsChecker } from '@/lib/utils/shipping-credentials-checker';

export class PathaoServiceDemo {
  /**
   * Demonstrate fetching credentials for a specific brand using Supabase client
   */
  static async demonstrateBrandCredentialsFetch(brandId: string) {
    console.log(`🔍 Demonstrating credential fetch for brand: ${brandId}`);
    
    try {
      // Step 1: Fetch shipping configuration from Supabase using client
      const { data: shippingConfig, error } = await supabase
        .from('shipping')
        .select('*')
        .eq('brand_id', brandId)
        .single();

      if (error) {
        console.error('❌ Error fetching shipping config:', error);
        throw error;
      }

      if (!shippingConfig) {
        console.log('❌ No shipping configuration found for this brand');
        return null;
      }

      console.log('✅ Shipping configuration found:', {
        brand_id: shippingConfig.brand_id,
        pathao_enabled: shippingConfig.pathao_courier,
        steadfast_enabled: shippingConfig.steadfast || shippingConfig.steadfastapi,
        has_credentials: !!shippingConfig.credentials
      });

      // Step 2: Extract and validate Pathao credentials
      if ((shippingConfig.credentials as any)?.pathao) {
        const pathaoCreds = (shippingConfig.credentials as any).pathao;
        console.log('🔐 Pathao credentials structure:', {
          has_api_key: !!pathaoCreds.api_key,
          has_api_secret: !!pathaoCreds.api_secret,
          has_username: !!pathaoCreds.username,
          has_password: !!pathaoCreds.password,
          api_key_preview: pathaoCreds.api_key ? `***${pathaoCreds.api_key.slice(-4)}` : 'Not set'
        });
      }

      return shippingConfig;
    } catch (error) {
      console.error('❌ Error in credential fetch demonstration:', error);
      throw error;
    }
  }

  /**
   * Demonstrate creating and using RouteXpress service for a brand
   */
  static async demonstratePathaoServiceUsage(brandId: string) {
    console.log(`🚀 Demonstrating Pathao service usage for brand: ${brandId}`);
    
    try {
      // Step 1: Create RouteXpress service instance
      console.log('📦 Creating RouteXpress service...');
      const shippingService = createRouteXpressService(brandId);
      
      // Step 2: The service automatically fetches credentials from Supabase
      console.log('🔐 Service will automatically fetch credentials from Supabase...');
      
      // Step 3: Test Pathao token generation
      console.log('🎫 Testing Pathao token generation...');
      const token = await shippingService.getPathaoToken();
      console.log('✅ Pathao token generated successfully');
      
      // Step 4: Test fetching cities
      console.log('🏙️ Testing cities fetch...');
      const cities = await shippingService.getPathaoCities();
      console.log(`✅ Fetched ${cities.length} cities`);
      
      // Step 5: Test fetching zones (using first city)
      if (cities.length > 0) {
        console.log('🏘️ Testing zones fetch...');
        const zones = await shippingService.getPathaoZones(cities[0].city_id || cities[0].id);
        console.log(`✅ Fetched ${zones.length} zones for city ${cities[0].city_name}`);
      }
      
      // Step 6: Test fetching stores
      console.log('🏪 Testing stores fetch...');
      const stores = await shippingService.getPathaoStores();
      console.log(`✅ Fetched ${stores.length} stores`);
      
      console.log('🎉 Pathao service demonstration completed successfully!');
      
      return {
        token: token ? 'Generated' : 'Failed',
        cities: cities.length,
        zones: cities.length > 0 ? (await shippingService.getPathaoZones(cities[0].city_id || cities[0].id)).length : 0,
        stores: stores.length
      };
    } catch (error: any) {
      console.error('❌ Error in Pathao service demonstration:', error);
      throw error;
    }
  }

  /**
   * Demonstrate checking all brands and their Pathao readiness
   */
  static async demonstrateAllBrandsCheck() {
    console.log('🔍 Demonstrating check of all brands and their Pathao readiness...');
    
    try {
      // Step 1: Get all brand shipping statuses using Supabase client
      const brandStatuses = await ShippingCredentialsChecker.getAllBrandShippingStatus();
      
      console.log(`📊 Found ${brandStatuses.length} brands`);
      
      // Step 2: Analyze Pathao readiness
      const pathaoReadyBrands = brandStatuses.filter(brand => 
        brand.pathao_enabled && brand.has_pathao_credentials && brand.pathao_credentials_valid
      );
      
      const pathaoNeedsSetup = brandStatuses.filter(brand => 
        brand.pathao_enabled && (!brand.has_pathao_credentials || !brand.pathao_credentials_valid)
      );
      
      console.log('📈 Pathao Analysis:');
      console.log(`  ✅ Ready: ${pathaoReadyBrands.length} brands`);
      console.log(`  ⚠️  Needs Setup: ${pathaoNeedsSetup.length} brands`);
      
      // Step 3: Show details for ready brands
      if (pathaoReadyBrands.length > 0) {
        console.log('🎯 Brands ready for Pathao:');
        pathaoReadyBrands.forEach(brand => {
          console.log(`  - ${brand.brand_name || brand.brand_id} (${brand.brand_id})`);
        });
      }
      
      // Step 4: Show details for brands needing setup
      if (pathaoNeedsSetup.length > 0) {
        console.log('⚠️  Brands needing Pathao setup:');
        pathaoNeedsSetup.forEach(brand => {
          const issues = [];
          if (!brand.has_pathao_credentials) issues.push('No credentials');
          if (brand.has_pathao_credentials && !brand.pathao_credentials_valid) issues.push('Invalid credentials');
          
          console.log(`  - ${brand.brand_name || brand.brand_id} (${brand.brand_id}): ${issues.join(', ')}`);
        });
      }
      
      return {
        total_brands: brandStatuses.length,
        pathao_ready: pathaoReadyBrands.length,
        pathao_needs_setup: pathaoNeedsSetup.length,
        ready_brands: pathaoReadyBrands.map(b => ({ id: b.brand_id, name: b.brand_name })),
        needs_setup_brands: pathaoNeedsSetup.map(b => ({ id: b.brand_id, name: b.brand_name }))
      };
    } catch (error) {
      console.error('❌ Error in all brands check demonstration:', error);
      throw error;
    }
  }

  /**
   * Demonstrate testing Pathao integration for a specific brand
   */
  static async demonstratePathaoTest(brandId: string) {
    console.log(`🧪 Demonstrating Pathao test for brand: ${brandId}`);
    
    try {
      // Step 1: Check if brand has valid Pathao configuration
      const brandConfig = await ShippingCredentialsChecker.getBrandShippingConfig(brandId);
      
      if (!brandConfig) {
        console.log('❌ Brand not found');
        return { success: false, error: 'Brand not found' };
      }
      
      if (!brandConfig.pathao_enabled) {
        console.log('❌ Pathao is not enabled for this brand');
        return { success: false, error: 'Pathao not enabled' };
      }
      
      if (!brandConfig.has_pathao_credentials) {
        console.log('❌ No Pathao credentials configured for this brand');
        return { success: false, error: 'No Pathao credentials' };
      }
      
      if (!brandConfig.pathao_credentials_valid) {
        console.log('❌ Pathao credentials are invalid for this brand');
        return { success: false, error: 'Invalid Pathao credentials' };
      }
      
      console.log('✅ Brand has valid Pathao configuration, proceeding with test...');
      
      // Step 2: Run Pathao integration test
      const testResult = await ShippingCredentialsChecker.testPathaoForBrand(brandId);
      
      console.log('🧪 Test completed:', testResult);
      
      return testResult;
    } catch (error: any) {
      console.error('❌ Error in Pathao test demonstration:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Run complete demonstration for all brands
   */
  static async runCompleteDemo() {
    console.log('🎬 Starting complete Pathao service demonstration...');
    console.log('=' .repeat(60));
    
    try {
      // Step 1: Check all brands
      console.log('\n📊 Step 1: Checking all brands...');
      const allBrandsResult = await this.demonstrateAllBrandsCheck();
      
      // Step 2: Test first ready brand (if any)
      if (allBrandsResult.pathao_ready > 0) {
        const firstReadyBrand = allBrandsResult.ready_brands[0];
        console.log(`\n🧪 Step 2: Testing Pathao for first ready brand (${firstReadyBrand.name})...`);
        const testResult = await this.demonstratePathaoTest(firstReadyBrand.id);
        
        console.log('\n🎉 Demonstration completed successfully!');
        console.log('=' .repeat(60));
        
        return {
          summary: allBrandsResult,
          test_result: testResult
        };
      } else {
        console.log('\n⚠️  No brands are ready for Pathao testing');
        console.log('=' .repeat(60));
        
        return {
          summary: allBrandsResult,
          test_result: null
        };
      }
    } catch (error) {
      console.error('\n❌ Demonstration failed:', error);
      console.log('=' .repeat(60));
      throw error;
    }
  }
}

// Export for easy use
export const {
  demonstrateBrandCredentialsFetch,
  demonstratePathaoServiceUsage,
  demonstrateAllBrandsCheck,
  demonstratePathaoTest,
  runCompleteDemo
} = PathaoServiceDemo;
