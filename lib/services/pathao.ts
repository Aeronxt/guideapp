/**
 * Pathao API Service - Direct API Implementation
 * Compatible with Capacitor and static export
 * Uses dynamic credentials from Supabase database per brand
 * Bypasses routexpress-bd package due to incorrect API endpoints
 */

import { supabase } from '@/integrations/supabase/client';

export interface PathaoCredentials {
  type: 'api' | 'manual';
  api_key: string;
  api_secret: string;
  username: string;
  password: string;
  store_id: string;
  base_url?: string;
  grant_type?: string;
}

export interface PathaoCity {
  city_id: number;
  city_name: string;
  zone: string;
}

export interface PathaoZone {
  zone_id: number;
  zone_name: string;
  city_id: number;
}

export interface PathaoArea {
  area_id: number;
  area_name: string;
  zone_id: number;
}

export interface PathaoStore {
  store_id: number;
  store_name: string;
  contact_number: string;
  address: string;
  zone_id: number;
}

export interface PathaoPriceRequest {
  item_type: number;
  delivery_type: number;
  item_weight: number;
  item_quantity: number;
  price_to_collect: number;
  item_description: string;
  recipient_city: string;
  recipient_zone: string;
  recipient_area: string;
  recipient_name: string;
  recipient_phone: string;
  recipient_address: string;
  recipient_landmark?: string;
  item_category: string;
}

export interface PathaoPriceResponse {
  type: string;
  delivery_type: number;
  item_type: number;
  delivery_charge: number;
  cod_charge: number;
  total_charge: number;
  cod_amount: number;
  cod_charge_amount: number;
  delivery_charge_amount: number;
  total_amount: number;
}

export interface PathaoOrderRequest {
  store_id: number;
  merchant_order_id: string;
  sender_name: string;
  sender_phone: string;
  recipient_name: string;
  recipient_phone: string;
  recipient_city: string;
  recipient_zone: string;
  recipient_area: string;
  recipient_address: string;
  recipient_landmark?: string;
  item_type: number;
  item_quantity: number;
  item_weight: number;
  item_description: string;
  item_category: string;
  delivery_type: number;
  price_to_collect: number;
  special_instruction?: string;
}

export interface PathaoOrderResponse {
  type: string;
  order_id: string;
  merchant_order_id: string;
  store_id: number;
  delivery_type: number;
  item_type: number;
  item_quantity: number;
  item_weight: number;
  item_description: string;
  item_category: string;
  price_to_collect: number;
  delivery_charge: number;
  cod_charge: number;
  total_charge: number;
  cod_amount: number;
  cod_charge_amount: number;
  delivery_charge_amount: number;
  total_amount: number;
  status: string;
  created_at: string;
  updated_at: string;
}

export class PathaoService {
  private brandId: string | null = null;
  private token: string | null = null;
  private tokenExpiry: number | null = null;
  private baseUrl = 'https://api-hermes.pathao.com/api/v1';

  constructor(brandId?: string) {
    this.brandId = brandId || null;
  }

  /**
   * Set the brand ID for this service instance
   */
  setBrandId(brandId: string) {
    this.brandId = brandId;
    // Clear cached token when brand changes
    this.token = null;
    this.tokenExpiry = null;
  }

  /**
   * Get Pathao credentials from Supabase database for the current brand
   */
  private async getCredentials(): Promise<PathaoCredentials> {
    if (!this.brandId) {
      throw new Error('Brand ID is required. Call setBrandId() first.');
    }

    try {
      console.log('🔍 Fetching Pathao credentials for brand_id:', this.brandId);
      
      const { data, error } = await supabase
        .from('shipping')
        .select('credentials, pathao_courier')
        .eq('brand_id', this.brandId)
        .single();

      if (error) {
        console.error('❌ Database error:', error);
        throw new Error(`Failed to fetch shipping credentials: ${error.message}`);
      }

      if (!data) {
        console.error('❌ No shipping configuration found for brand_id:', this.brandId);
        throw new Error('No shipping configuration found for this brand. Please configure Pathao in Settings first.');
      }

      console.log('📦 Raw shipping data:', {
        hasCredentials: !!data.credentials,
        pathao_courier: data.pathao_courier,
        credentialsType: typeof data.credentials
      });

      if (!data.pathao_courier) {
        console.error('❌ Pathao courier not enabled for brand_id:', this.brandId);
        throw new Error('Pathao courier is not enabled for this brand. Please enable it in Settings.');
      }

      if (!data.credentials) {
        console.error('❌ No credentials found for brand_id:', this.brandId);
        throw new Error('No Pathao credentials found. Please configure Pathao in Settings.');
      }

      const credentials = data.credentials as any;
      
      // Check if credentials are nested under 'pathao' key
      const pathaoCredentials = credentials.pathao || credentials;
      
      console.log('🔑 Credential structure:', {
        hasPathaoKey: !!credentials.pathao,
        directCredentials: !!credentials.type,
        pathaoCredentialsType: pathaoCredentials.type,
        hasApiKey: !!pathaoCredentials.api_key,
        hasApiSecret: !!pathaoCredentials.api_secret,
        hasUsername: !!pathaoCredentials.username,
        hasPassword: !!pathaoCredentials.password
      });
      
      if (pathaoCredentials.type !== 'api') {
        console.error('❌ Invalid credential type:', pathaoCredentials.type);
        throw new Error('Only API integration is supported for Pathao');
      }

      if (!pathaoCredentials.api_key || !pathaoCredentials.api_secret || !pathaoCredentials.username || !pathaoCredentials.password) {
        console.error('❌ Incomplete credentials:', {
          hasApiKey: !!pathaoCredentials.api_key,
          hasApiSecret: !!pathaoCredentials.api_secret,
          hasUsername: !!pathaoCredentials.username,
          hasPassword: !!pathaoCredentials.password
        });
        throw new Error('Incomplete Pathao credentials. Please check your configuration in Settings.');
      }

      console.log('✅ Credentials validated successfully');
      
      return {
        type: pathaoCredentials.type,
        api_key: pathaoCredentials.api_key,
        api_secret: pathaoCredentials.api_secret,
        username: pathaoCredentials.username,
        password: pathaoCredentials.password,
        store_id: pathaoCredentials.store_id || '',
        base_url: pathaoCredentials.base_url,
        grant_type: pathaoCredentials.grant_type || 'password'
      };
    } catch (error) {
      console.error('❌ Failed to get Pathao credentials:', error);
      throw error;
    }
  }


  /**
   * Get authentication token for Pathao API using brand-specific credentials
   */
  async getToken(): Promise<string> {
    // Check if we have a valid cached token
    if (this.token && this.tokenExpiry && Date.now() < this.tokenExpiry) {
      console.log('🔄 Using cached token');
      return this.token;
    }

    try {
      console.log('🔐 Getting Pathao token...');
      const credentials = await this.getCredentials();
      
      console.log('📡 Making token request to:', `${this.baseUrl}/issue-token`);
      console.log('🔑 Using credentials:', {
        client_id: credentials.api_key,
        username: credentials.username,
        hasPassword: !!credentials.password
      });

      const response = await fetch(`${this.baseUrl}/issue-token`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          client_id: credentials.api_key,
          client_secret: credentials.api_secret,
          username: credentials.username,
          password: credentials.password,
          grant_type: credentials.grant_type || 'password'
        })
      });

      console.log('📡 Response status:', response.status, response.statusText);

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        console.error('❌ Token request failed:', {
          status: response.status,
          statusText: response.statusText,
          errorData
        });
        throw new Error(`Token request failed: ${response.status} ${response.statusText} - ${errorData.message || 'Unknown error'}`);
      }

      const tokenData = await response.json();
      console.log('📡 Token response:', {
        hasAccessToken: !!tokenData.access_token,
        tokenType: tokenData.token_type,
        expiresIn: tokenData.expires_in
      });

      if (!tokenData.access_token) {
        throw new Error('No access token received from Pathao API');
      }

      this.token = tokenData.access_token;
      this.tokenExpiry = Date.now() + (tokenData.expires_in * 1000) - 60000; // 1 minute buffer
      
      console.log('✅ Token obtained successfully');
      return tokenData.access_token;
    } catch (error) {
      console.error('❌ Failed to get Pathao token:', error);
      throw new Error(`Unable to authenticate with Pathao API: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Get list of cities
   */
  async getCities(): Promise<PathaoCity[]> {
    try {
      const token = await this.getToken();
      
      console.log('🏙️ Fetching cities...');
      const response = await fetch(`${this.baseUrl}/cities`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      console.log('📡 Cities response status:', response.status, response.statusText);

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        console.error('❌ Cities request failed:', {
          status: response.status,
          statusText: response.statusText,
          errorData
        });
        throw new Error(`Cities request failed: ${response.status} ${response.statusText}`);
      }

      const data = await response.json();
      console.log('📡 Cities response:', {
        hasData: !!data.data,
        citiesCount: data.data?.length || 0
      });

      return data.data || [];
    } catch (error) {
      console.error('❌ Failed to get cities:', error);
      throw new Error('Unable to fetch cities from Pathao API');
    }
  }

  /**
   * Get zones for a specific city
   */
  async getZones(cityId: number): Promise<PathaoZone[]> {
    try {
      const token = await this.getToken();
      
      const response = await fetch(`${this.baseUrl}/zones`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error(`Zones request failed: ${response.status} ${response.statusText}`);
      }

      const data = await response.json();
      return (data.data || []).filter((zone: PathaoZone) => zone.city_id === cityId);
    } catch (error) {
      console.error('Failed to get zones:', error);
      throw new Error('Unable to fetch zones from Pathao API');
    }
  }

  /**
   * Get areas for a specific zone
   */
  async getAreas(zoneId: number): Promise<PathaoArea[]> {
    try {
      const token = await this.getToken();
      
      const response = await fetch(`${this.baseUrl}/areas`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error(`Areas request failed: ${response.status} ${response.statusText}`);
      }

      const data = await response.json();
      return (data.data || []).filter((area: PathaoArea) => area.zone_id === zoneId);
    } catch (error) {
      console.error('Failed to get areas:', error);
      throw new Error('Unable to fetch areas from Pathao API');
    }
  }

  /**
   * Get stores for a specific zone
   */
  async getStores(zoneId: number): Promise<PathaoStore[]> {
    try {
      const token = await this.getToken();
      
      const response = await fetch(`${this.baseUrl}/stores`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error(`Stores request failed: ${response.status} ${response.statusText}`);
      }

      const data = await response.json();
      return (data.data || []).filter((store: PathaoStore) => store.zone_id === zoneId);
    } catch (error) {
      console.error('Failed to get stores:', error);
      throw new Error('Unable to fetch stores from Pathao API');
    }
  }

  /**
   * Calculate delivery price
   */
  async calculatePrice(priceData: PathaoPriceRequest): Promise<PathaoPriceResponse> {
    try {
      const token = await this.getToken();
      
      const response = await fetch(`${this.baseUrl}/merchant/price-calculation`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(priceData)
      });

      if (!response.ok) {
        throw new Error(`Price calculation failed: ${response.status} ${response.statusText}`);
      }

      const data = await response.json();
      return data.data;
    } catch (error) {
      console.error('Failed to calculate price:', error);
      throw new Error('Unable to calculate delivery price');
    }
  }

  /**
   * Create a new order
   */
  async createOrder(orderData: PathaoOrderRequest): Promise<PathaoOrderResponse> {
    try {
      const token = await this.getToken();
      
      const response = await fetch(`${this.baseUrl}/orders`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(orderData)
      });

      if (!response.ok) {
        throw new Error(`Order creation failed: ${response.status} ${response.statusText}`);
      }

      const data = await response.json();
      return data.data;
    } catch (error) {
      console.error('Failed to create order:', error);
      throw new Error('Unable to create delivery order');
    }
  }

  /**
   * Track order status
   */
  async trackOrder(orderId: string): Promise<any> {
    try {
      const token = await this.getToken();
      
      const response = await fetch(`${this.baseUrl}/orders/${orderId}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error(`Order tracking failed: ${response.status} ${response.statusText}`);
      }

      const data = await response.json();
      return data.data;
    } catch (error) {
      console.error('Failed to track order:', error);
      throw new Error('Unable to track order status');
    }
  }

  /**
   * Get order status by merchant order ID
   */
  async getOrderStatus(merchantOrderId: string): Promise<any> {
    try {
      const token = await this.getToken();
      
      const response = await fetch(`${this.baseUrl}/orders/merchant-order-id/${merchantOrderId}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error(`Order status request failed: ${response.status} ${response.statusText}`);
      }

      const data = await response.json();
      return data.data;
    } catch (error) {
      console.error('Failed to get order status:', error);
      throw new Error('Unable to get order status');
    }
  }
}

// Export a factory function to create instances with brand ID
export const createPathaoService = (brandId: string) => new PathaoService(brandId);
