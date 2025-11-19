/**
 * Pathao Token Debugging Utility
 * 
 * This utility helps debug Pathao token generation issues by providing
 * detailed logging and validation of credentials and API responses.
 */

import { supabase } from '@/integrations/supabase/client';
import RouteXpress from 'routexpress-bd';

export interface TokenDebugResult {
  success: boolean;
  step: string;
  error?: string;
  details?: any;
  credentials?: any;
  response?: any;
}

export class PathaoTokenDebugger {
  private brandId: string;

  constructor(brandId: string) {
    this.brandId = brandId;
  }

  /**
   * Run comprehensive token debugging
   */
  async debugTokenGeneration(): Promise<TokenDebugResult[]> {
    const results: TokenDebugResult[] = [];
    
    try {
      // Step 1: Check if brand exists
      console.log('🔍 Step 1: Checking if brand exists...');
      const brandResult = await this.checkBrandExists();
      results.push(brandResult);
      
      if (!brandResult.success) {
        return results;
      }

      // Step 2: Check shipping configuration
      console.log('🔍 Step 2: Checking shipping configuration...');
      const configResult = await this.checkShippingConfig();
      results.push(configResult);
      
      if (!configResult.success) {
        return results;
      }

      // Step 3: Validate credentials format
      console.log('🔍 Step 3: Validating credentials format...');
      const credsResult = await this.validateCredentialsFormat();
      results.push(credsResult);
      
      if (!credsResult.success) {
        return results;
      }

      // Step 4: Test RouteXpress initialization
      console.log('🔍 Step 4: Testing RouteXpress initialization...');
      const initResult = await this.testRouteXpressInit();
      results.push(initResult);
      
      if (!initResult.success) {
        return results;
      }

      // Step 5: Test token generation
      console.log('🔍 Step 5: Testing token generation...');
      const tokenResult = await this.testTokenGeneration();
      results.push(tokenResult);

      return results;
    } catch (error: any) {
      console.error('❌ Debug process failed:', error);
      results.push({
        success: false,
        step: 'debug_process',
        error: error.message
      });
      return results;
    }
  }

  /**
   * Check if brand exists in database
   */
  private async checkBrandExists(): Promise<TokenDebugResult> {
    try {
      const { data, error } = await supabase
        .from('brands')
        .select('id, name')
        .eq('id', this.brandId)
        .single();

      if (error) {
        return {
          success: false,
          step: 'check_brand',
          error: `Brand not found: ${error.message}`,
          details: { brandId: this.brandId, error }
        };
      }

      return {
        success: true,
        step: 'check_brand',
        details: { brandId: this.brandId, brandName: data.name }
      };
    } catch (error: any) {
      return {
        success: false,
        step: 'check_brand',
        error: error.message
      };
    }
  }

  /**
   * Check shipping configuration
   */
  private async checkShippingConfig(): Promise<TokenDebugResult> {
    try {
      const { data, error } = await supabase
        .from('shipping')
        .select('*')
        .eq('brand_id', this.brandId)
        .single();

      if (error) {
        return {
          success: false,
          step: 'check_shipping_config',
          error: `No shipping configuration found: ${error.message}`,
          details: { brandId: this.brandId, error }
        };
      }

      return {
        success: true,
        step: 'check_shipping_config',
        details: {
          pathaoEnabled: data.pathao_courier,
          steadfastEnabled: data.steadfast || data.steadfastapi,
          hasCredentials: !!data.credentials,
          credentialsKeys: data.credentials ? Object.keys(data.credentials) : []
        }
      };
    } catch (error: any) {
      return {
        success: false,
        step: 'check_shipping_config',
        error: error.message
      };
    }
  }

  /**
   * Validate credentials format
   */
  private async validateCredentialsFormat(): Promise<TokenDebugResult> {
    try {
      const { data, error } = await supabase
        .from('shipping')
        .select('credentials')
        .eq('brand_id', this.brandId)
        .single();

      if (error) {
        return {
          success: false,
          step: 'validate_credentials',
          error: `Failed to fetch credentials: ${error.message}`
        };
      }

      const credentials = data.credentials as any;
      if (!credentials) {
        return {
          success: false,
          step: 'validate_credentials',
          error: 'No credentials found in shipping configuration'
        };
      }

      if (!credentials.pathao) {
        return {
          success: false,
          step: 'validate_credentials',
          error: 'No Pathao credentials found in configuration'
        };
      }

      const pathaoCreds = credentials.pathao;
      const validation = {
        hasApiKey: !!pathaoCreds.api_key,
        hasApiSecret: !!pathaoCreds.api_secret,
        hasUsername: !!pathaoCreds.username,
        hasPassword: !!pathaoCreds.password,
        apiKeyLength: pathaoCreds.api_key?.length || 0,
        apiSecretLength: pathaoCreds.api_secret?.length || 0,
        usernameLength: pathaoCreds.username?.length || 0,
        passwordLength: pathaoCreds.password?.length || 0
      };

      const missingFields = [];
      if (!pathaoCreds.api_key) missingFields.push('api_key');
      if (!pathaoCreds.api_secret) missingFields.push('api_secret');
      if (!pathaoCreds.username) missingFields.push('username');
      if (!pathaoCreds.password) missingFields.push('password');

      if (missingFields.length > 0) {
        return {
          success: false,
          step: 'validate_credentials',
          error: `Missing required fields: ${missingFields.join(', ')}`,
          credentials: validation
        };
      }

      return {
        success: true,
        step: 'validate_credentials',
        credentials: validation
      };
    } catch (error: any) {
      return {
        success: false,
        step: 'validate_credentials',
        error: error.message
      };
    }
  }

  /**
   * Test RouteXpress initialization
   */
  private async testRouteXpressInit(): Promise<TokenDebugResult> {
    try {
      const { data, error } = await supabase
        .from('shipping')
        .select('credentials')
        .eq('brand_id', this.brandId)
        .single();

      if (error) throw error;

      const credentials = data.credentials as any;
      const pathaoCreds = credentials.pathao;

      // Create RouteXpress instance
      const client = new RouteXpress({
        pathao: {
          apiKey: pathaoCreds.api_key,
          apiSecret: pathaoCreds.api_secret,
          username: pathaoCreds.username,
          password: pathaoCreds.password
        }
      });

      return {
        success: true,
        step: 'test_routexpress_init',
        details: {
          clientCreated: !!client,
          clientMethods: Object.getOwnPropertyNames(Object.getPrototypeOf(client))
        }
      };
    } catch (error: any) {
      return {
        success: false,
        step: 'test_routexpress_init',
        error: error.message
    };
    }
  }

  /**
   * Test token generation
   */
  private async testTokenGeneration(): Promise<TokenDebugResult> {
    try {
      const { data, error } = await supabase
        .from('shipping')
        .select('credentials')
        .eq('brand_id', this.brandId)
        .single();

      if (error) throw error;

      const credentials = data.credentials as any;
      const pathaoCreds = credentials.pathao;

      // Create RouteXpress instance
      const client = new RouteXpress({
        pathao: {
          apiKey: pathaoCreds.api_key,
          apiSecret: pathaoCreds.api_secret,
          username: pathaoCreds.username,
          password: pathaoCreds.password
        }
      });

      console.log('📡 Attempting token generation...');
      const response = await client.createPathaoToken();

      console.log('📡 Token response:', response);

      if ((response as any)?.error) {
        return {
          success: false,
          step: 'test_token_generation',
          error: `Pathao API error: ${(response as any).error}`,
          response: response
        };
      }

      if (!(response as any)?.access_token) {
        return {
          success: false,
          step: 'test_token_generation',
          error: 'No access token in response',
          response: response
        };
      }

      return {
        success: true,
        step: 'test_token_generation',
        details: {
          tokenLength: (response as any).access_token.length,
          tokenPreview: (response as any).access_token.substring(0, 10) + '...',
          expiresIn: (response as any).expires_in,
          tokenType: (response as any).token_type
        },
        response: {
          hasAccessToken: !!(response as any).access_token,
          hasExpiresIn: !!(response as any).expires_in,
          hasTokenType: !!(response as any).token_type
        }
      };
    } catch (error: any) {
      return {
        success: false,
        step: 'test_token_generation',
        error: error.message,
        details: {
          errorType: error.constructor.name,
          errorStack: error.stack
        }
      };
    }
  }

  /**
   * Get detailed error report
   */
  async getErrorReport(): Promise<string> {
    const results = await this.debugTokenGeneration();
    
    let report = `# Pathao Token Debug Report for Brand: ${this.brandId}\n\n`;
    
    results.forEach((result, index) => {
      report += `## Step ${index + 1}: ${result.step}\n`;
      report += `**Status:** ${result.success ? '✅ SUCCESS' : '❌ FAILED'}\n`;
      
      if (result.error) {
        report += `**Error:** ${result.error}\n`;
      }
      
      if (result.details) {
        report += `**Details:**\n\`\`\`json\n${JSON.stringify(result.details, null, 2)}\n\`\`\`\n`;
      }
      
      if (result.credentials) {
        report += `**Credentials:**\n\`\`\`json\n${JSON.stringify(result.credentials, null, 2)}\n\`\`\`\n`;
      }
      
      if (result.response) {
        report += `**Response:**\n\`\`\`json\n${JSON.stringify(result.response, null, 2)}\n\`\`\`\n`;
      }
      
      report += '\n---\n\n';
    });
    
    return report;
  }
}

// Export utility function
export const createPathaoTokenDebugger = (brandId: string) => new PathaoTokenDebugger(brandId);
