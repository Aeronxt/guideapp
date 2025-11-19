/**
 * RouteXpress BD Shipping Service
 * Uses the routexpress-bd package for Pathao and Steadfast integration
 * Compatible with Capacitor and static export
 */

import RouteXpress from "routexpress-bd";
import { supabase } from '@/integrations/supabase/client';

export interface ShippingCredentials {
  pathao?: {
    apiKey: string;
    apiSecret: string;
    username: string;
    password: string;
  };
  steadfast?: {
    apiKey: string;
    apiSecret: string;
  };
}

export interface PathaoOrderData {
  authToken: string;
  store_id: number;
  merchant_order_id: string;
  recipient_name: string;
  recipient_phone: string;
  recipient_address: string;
  recipient_city: number;
  recipient_zone: number;
  recipient_area: number;
  delivery_type: number;
  item_type: number;
  special_instruction?: string;
  item_quantity: number;
  item_weight: number;
  item_description: string;
  amount_to_collect: number;
}

export interface SteadfastOrderData {
  invoice: string;
  recipient_name: string;
  recipient_phone: string;
  recipient_address: string;
  cod_amount: number;
}

export interface PathaoPriceData {
  store_id: number;
  item_type: number;
  recipient_city: number;
  recipient_zone: number;
  recipient_area: number;
  delivery_type: number;
  item_weight: number;
  item_quantity: number;
  amount_to_collect: number;
}

export class RouteXpressShippingService {
  private brandId: string | null = null;
  private client: RouteXpress | null = null;
  private credentials: ShippingCredentials | null = null;
  private pathaoToken: string | null = null;
  private tokenExpiry: number | null = null;

  constructor(brandId?: string) {
    this.brandId = brandId || null;
  }

  /**
   * Set the brand ID for this service instance
   */
  setBrandId(brandId: string) {
    this.brandId = brandId;
    // Clear cached data when brand changes
    this.credentials = null;
    this.pathaoToken = null;
    this.tokenExpiry = null;
    this.client = null;
  }

  /**
   * Get shipping credentials from Supabase database for the current brand
   */
  private async getCredentials(): Promise<ShippingCredentials> {
    if (!this.brandId) {
      throw new Error('Brand ID is required. Call setBrandId() first.');
    }

    if (this.credentials) {
      return this.credentials;
    }

    try {
      console.log('🔍 Fetching shipping credentials for brand_id:', this.brandId);
      
      const { data, error } = await supabase
        .from('shipping')
        .select('credentials, pathao_courier, steadfast, steadfastapi')
        .eq('brand_id', this.brandId)
        .single();

      if (error) {
        console.error('❌ Database error:', error);
        throw new Error(`Failed to fetch shipping credentials: ${error.message}`);
      }

      if (!data) {
        throw new Error('No shipping configuration found for this brand. Please configure shipping in Settings first.');
      }

      const credentials = data.credentials as any;
      const shippingCredentials: ShippingCredentials = {};

      // Extract Pathao credentials
      if (data.pathao_courier && credentials?.pathao) {
        const pathaoCreds = credentials.pathao;
        if (pathaoCreds.api_key && pathaoCreds.api_secret && pathaoCreds.username && pathaoCreds.password) {
          shippingCredentials.pathao = {
            apiKey: pathaoCreds.api_key,
            apiSecret: pathaoCreds.api_secret,
            username: pathaoCreds.username,
            password: pathaoCreds.password
          };
        }
      }

      // Extract Steadfast credentials
      if ((data.steadfast || data.steadfastapi) && credentials?.steadfast) {
        const steadfastCreds = credentials.steadfast;
        if (steadfastCreds.api_key && steadfastCreds.api_secret) {
          shippingCredentials.steadfast = {
            apiKey: steadfastCreds.api_key,
            apiSecret: steadfastCreds.api_secret
          };
        }
      }

      this.credentials = shippingCredentials;
      console.log('✅ Credentials loaded successfully');
      
      return shippingCredentials;
    } catch (error) {
      console.error('❌ Failed to get shipping credentials:', error);
      throw error;
    }
  }

  /**
   * Initialize RouteXpress client with credentials
   */
  private async initializeClient(): Promise<RouteXpress> {
    if (this.client) {
      return this.client;
    }

    const credentials = await this.getCredentials();
    
    if (!credentials.pathao && !credentials.steadfast) {
      throw new Error('No shipping credentials configured. Please configure Pathao or Steadfast in Settings.');
    }

    this.client = new RouteXpress({
      steadfast: credentials.steadfast ? {
        apiKey: credentials.steadfast.apiKey,
        apiSecret: credentials.steadfast.apiSecret,
      } : undefined,
      pathao: credentials.pathao ? {
        apiKey: credentials.pathao.apiKey,
        apiSecret: credentials.pathao.apiSecret,
        username: credentials.pathao.username,
        password: credentials.pathao.password,
      } : undefined,
    });

    return this.client;
  }

  /**
   * Get Pathao authentication token with enhanced error handling
   */
  async getPathaoToken(): Promise<string> {
    // Check if we have a valid cached token
    if (this.pathaoToken && this.tokenExpiry && Date.now() < this.tokenExpiry) {
      console.log('🔄 Using cached Pathao token');
      return this.pathaoToken;
    }

    try {
      const client = await this.initializeClient();
      console.log('🔐 Getting Pathao token...');
      
      // Validate credentials before making the request
      const credentials = await this.getCredentials();
      if (!credentials.pathao) {
        throw new Error('Pathao credentials not configured for this brand');
      }

      const pathaoCreds = credentials.pathao;
      console.log('🔑 Validating Pathao credentials:', {
        hasApiKey: !!pathaoCreds.apiKey,
        hasApiSecret: !!pathaoCreds.apiSecret,
        hasUsername: !!pathaoCreds.username,
        hasPassword: !!pathaoCreds.password,
        apiKeyLength: pathaoCreds.apiKey?.length || 0,
        usernameLength: pathaoCreds.username?.length || 0
      });

      // Check if all required credentials are present
      if (!pathaoCreds.apiKey || !pathaoCreds.apiSecret || !pathaoCreds.username || !pathaoCreds.password) {
        const missingFields = [];
        if (!pathaoCreds.apiKey) missingFields.push('api_key');
        if (!pathaoCreds.apiSecret) missingFields.push('api_secret');
        if (!pathaoCreds.username) missingFields.push('username');
        if (!pathaoCreds.password) missingFields.push('password');
        
        throw new Error(`Missing required Pathao credentials: ${missingFields.join(', ')}`);
      }

      console.log('📡 Calling routexpress-bd createPathaoToken...');
      const response = await client.createPathaoToken();
      
      console.log('📡 Token response received:', {
        hasResponse: !!response,
        responseKeys: response ? Object.keys(response) : [],
        hasAccessToken: !!(response && 'access_token' in response && response.access_token),
        hasError: !!(response && 'error' in response && response.error),
        responseType: typeof response
      });

      // Handle different response formats
      if (response && 'error' in response && response.error) {
        console.error('❌ Pathao API returned error:', response.error);
        throw new Error(`Pathao API error: ${response.error}`);
      }

      if (!response || !('access_token' in response) || !response.access_token) {
        console.error('❌ No access token in response:', response);
        throw new Error('No access token received from Pathao API. Please check your credentials.');
      }

      this.pathaoToken = response.access_token;
      this.tokenExpiry = Date.now() + (3600 * 1000) - 60000; // 1 hour with 1 minute buffer
      
      console.log('✅ Pathao token obtained successfully:', {
        tokenLength: response.access_token.length,
        tokenPreview: response.access_token.substring(0, 10) + '...',
        expiresIn: response.expires_in || 'unknown'
      });
      
      return response.access_token;
    } catch (error) {
      console.error('❌ Failed to get Pathao token:', error);
      
      // Provide more specific error messages
      if (error instanceof Error) {
        if (error.message.includes('credentials')) {
          throw new Error(`Pathao credential issue: ${error.message}. Please check your Pathao configuration in Settings.`);
        } else if (error.message.includes('network') || error.message.includes('fetch')) {
          throw new Error(`Network error connecting to Pathao: ${error.message}. Please check your internet connection.`);
        } else if (error.message.includes('401') || error.message.includes('unauthorized')) {
          throw new Error(`Pathao authentication failed: Invalid credentials. Please verify your API key, secret, username, and password.`);
        } else if (error.message.includes('403') || error.message.includes('forbidden')) {
          throw new Error(`Pathao access forbidden: Your account may not have permission to access the API.`);
        } else {
          throw new Error(`Pathao token generation failed: ${error.message}`);
        }
      }
      
      throw new Error(`Unable to authenticate with Pathao API: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Get Pathao cities
   */
  async getPathaoCities(): Promise<any[]> {
    try {
      const client = await this.initializeClient();
      const token = await this.getPathaoToken();
      
      console.log('🏙️ Fetching Pathao cities...');
      const response = await client.getPathaoCity(token);
      
      return (response as any)?.data || [];
    } catch (error) {
      console.error('❌ Failed to get Pathao cities:', error);
      throw new Error('Unable to fetch cities from Pathao API');
    }
  }

  /**
   * Get Pathao zones for a specific city
   */
  async getPathaoZones(cityId: number): Promise<any[]> {
    try {
      const client = await this.initializeClient();
      const token = await this.getPathaoToken();
      
      console.log('🏘️ Fetching Pathao zones for city:', cityId);
      const response = await client.getPathaoZone(token, cityId);
      
      return (response as any)?.data || [];
    } catch (error) {
      console.error('❌ Failed to get Pathao zones:', error);
      throw new Error('Unable to fetch zones from Pathao API');
    }
  }

  /**
   * Get Pathao areas for a specific zone
   */
  async getPathaoAreas(zoneId: number): Promise<any[]> {
    try {
      const client = await this.initializeClient();
      const token = await this.getPathaoToken();
      
      console.log('📍 Fetching Pathao areas for zone:', zoneId);
      const response = await client.getPathaoArea(token, zoneId);
      
      return (response as any)?.data || [];
    } catch (error) {
      console.error('❌ Failed to get Pathao areas:', error);
      throw new Error('Unable to fetch areas from Pathao API');
    }
  }

  /**
   * Get Pathao stores
   */
  async getPathaoStores(): Promise<any[]> {
    try {
      const client = await this.initializeClient();
      const token = await this.getPathaoToken();
      
      console.log('🏪 Fetching Pathao stores...');
      const response = await client.getAllPathaoStore(token);
      
      return (response as any)?.data || [];
    } catch (error) {
      console.error('❌ Failed to get Pathao stores:', error);
      throw new Error('Unable to fetch stores from Pathao API');
    }
  }

  /**
   * Calculate Pathao delivery price
   */
  async calculatePathaoPrice(priceData: PathaoPriceData): Promise<any> {
    try {
      const client = await this.initializeClient();
      const token = await this.getPathaoToken();
      
      console.log('💰 Calculating Pathao delivery price...');
      const response = await client.price_plane(token, priceData);
      
      return (response as any)?.data || response;
    } catch (error) {
      console.error('❌ Failed to calculate Pathao price:', error);
      throw new Error('Unable to calculate delivery price');
    }
  }

  /**
   * Create Pathao order
   */
  async createPathaoOrder(orderData: PathaoOrderData): Promise<any> {
    try {
      const client = await this.initializeClient();
      
      console.log('📦 Creating Pathao order...');
      const response = await client.createOrder("pathao", orderData);
      
      return (response as any)?.data || response;
    } catch (error) {
      console.error('❌ Failed to create Pathao order:', error);
      throw new Error('Unable to create delivery order');
    }
  }

  /**
   * Create Steadfast order
   */
  async createSteadfastOrder(orderData: SteadfastOrderData): Promise<any> {
    try {
      const client = await this.initializeClient();
      
      console.log('📦 Creating Steadfast order...');
      const response = await client.createOrder("steadfast", {
        provider: "steadfast",
        order_details: orderData
      } as any);
      
      return (response as any)?.data || response;
    } catch (error) {
      console.error('❌ Failed to create Steadfast order:', error);
      throw new Error('Unable to create delivery order');
    }
  }

  /**
   * Get order status by consignment ID
   */
  async getOrderStatus(provider: 'pathao' | 'steadfast', consignmentId: string): Promise<any> {
    try {
      const client = await this.initializeClient();
      
      console.log(`🔍 Getting ${provider} order status for:`, consignmentId);
      
      let response;
      if (provider === 'pathao') {
        const token = await this.getPathaoToken();
        response = await client.getOrderStatus({
          provider: "pathao",
          data: {
            consignment_id: consignmentId,
            authToken: token
          }
        });
      } else {
        response = await client.getOrderStatus({
          provider: "steadfast",
          data: { consignment_id: consignmentId }
        });
      }
      
      return (response as any)?.data || response;
    } catch (error) {
      console.error(`❌ Failed to get ${provider} order status:`, error);
      throw new Error(`Unable to get order status from ${provider}`);
    }
  }

  /**
   * Get Steadfast balance
   */
  async getSteadfastBalance(): Promise<any> {
    try {
      const client = await this.initializeClient();
      
      console.log('💰 Getting Steadfast balance...');
      const response = await client.getSteadFastBalance();
      
      return (response as any)?.data || response;
    } catch (error) {
      console.error('❌ Failed to get Steadfast balance:', error);
      throw new Error('Unable to get Steadfast balance');
    }
  }

  /**
   * Create Pathao store
   */
  async createPathaoStore(storeData: {
    name: string;
    contact_name: string;
    contact_number: string;
    secondary_contact?: string;
    address: string;
    city_id: number;
    zone_id: number;
    area_id: number;
  }): Promise<any> {
    try {
      const client = await this.initializeClient();
      const token = await this.getPathaoToken();
      
      console.log('🏪 Creating Pathao store...');
      const response = await client.createPathaoStore(token, storeData);
      
      return (response as any)?.data || response;
    } catch (error) {
      console.error('❌ Failed to create Pathao store:', error);
      throw new Error('Unable to create Pathao store');
    }
  }
}

// Export a factory function to create instances with brand ID
export const createRouteXpressService = (brandId: string) => new RouteXpressShippingService(brandId);
