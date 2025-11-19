export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "12.2.3 (519615d)"
  }
  public: {
    Tables: {
      attribute_schemas: {
        Row: {
          attribute_key: string
          electronics_type: string
          id: string
          input_type: string
          is_required: boolean | null
          is_variant_axis: boolean | null
          options_json: Json | null
          order_index: number | null
        }
        Insert: {
          attribute_key: string
          electronics_type: string
          id?: string
          input_type: string
          is_required?: boolean | null
          is_variant_axis?: boolean | null
          options_json?: Json | null
          order_index?: number | null
        }
        Update: {
          attribute_key?: string
          electronics_type?: string
          id?: string
          input_type?: string
          is_required?: boolean | null
          is_variant_axis?: boolean | null
          options_json?: Json | null
          order_index?: number | null
        }
        Relationships: []
      }
      billing_plans: {
        Row: {
          amount: number
          billing_period: string | null
          created_at: string | null
          currency: string | null
          description: string | null
          display_name: string
          features: Json | null
          id: string
          is_active: boolean | null
          plan_name: string
          updated_at: string | null
        }
        Insert: {
          amount: number
          billing_period?: string | null
          created_at?: string | null
          currency?: string | null
          description?: string | null
          display_name: string
          features?: Json | null
          id?: string
          is_active?: boolean | null
          plan_name: string
          updated_at?: string | null
        }
        Update: {
          amount?: number
          billing_period?: string | null
          created_at?: string | null
          currency?: string | null
          description?: string | null
          display_name?: string
          features?: Json | null
          id?: string
          is_active?: boolean | null
          plan_name?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      brand_billing_transactions: {
        Row: {
          amount: number
          billing_period_end: string | null
          billing_period_start: string | null
          bkash_transaction_id: string | null
          brand_id: string | null
          created_at: string | null
          currency: string | null
          id: string
          paid_at: string | null
          payment_intent_id: string | null
          payment_method: string | null
          payment_status: string | null
          plan_id: string | null
          ssl_commerce_data: Json | null
          updated_at: string | null
        }
        Insert: {
          amount: number
          billing_period_end?: string | null
          billing_period_start?: string | null
          bkash_transaction_id?: string | null
          brand_id?: string | null
          created_at?: string | null
          currency?: string | null
          id?: string
          paid_at?: string | null
          payment_intent_id?: string | null
          payment_method?: string | null
          payment_status?: string | null
          plan_id?: string | null
          ssl_commerce_data?: Json | null
          updated_at?: string | null
        }
        Update: {
          amount?: number
          billing_period_end?: string | null
          billing_period_start?: string | null
          bkash_transaction_id?: string | null
          brand_id?: string | null
          created_at?: string | null
          currency?: string | null
          id?: string
          paid_at?: string | null
          payment_intent_id?: string | null
          payment_method?: string | null
          payment_status?: string | null
          plan_id?: string | null
          ssl_commerce_data?: Json | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "brand_billing_transactions_brand_id_fkey"
            columns: ["brand_id"]
            isOneToOne: false
            referencedRelation: "brands"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "brand_billing_transactions_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "billing_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      brands: {
        Row: {
          created_at: string | null
          default_currency: string | null
          description: string | null
          id: string
          logo_url: string | null
          name: string
          owner_user_id: string | null
          settings: Json | null
          slug: string
          spenspoints_tier: string | null
          spenspoints_total: number | null
          updated_at: string | null
          vat_reset_date: string | null
          website_url: string | null
        }
        Insert: {
          created_at?: string | null
          default_currency?: string | null
          description?: string | null
          id?: string
          logo_url?: string | null
          name: string
          owner_user_id?: string | null
          settings?: Json | null
          slug: string
          spenspoints_tier?: string | null
          spenspoints_total?: number | null
          updated_at?: string | null
          vat_reset_date?: string | null
          website_url?: string | null
        }
        Update: {
          created_at?: string | null
          default_currency?: string | null
          description?: string | null
          id?: string
          logo_url?: string | null
          name?: string
          owner_user_id?: string | null
          settings?: Json | null
          slug?: string
          spenspoints_tier?: string | null
          spenspoints_total?: number | null
          updated_at?: string | null
          vat_reset_date?: string | null
          website_url?: string | null
        }
        Relationships: []
      }
      brandwebsite: {
        Row: {
          brand_id: string
          created_at: string | null
          current_step: number | null
          domain_payment_complete: boolean | null
          domain_payment_order_id: string | null
          domain_payment_required: boolean | null
          id: string
          is_complete: boolean | null
          onboarding_data: Json | null
          payment_completion_step: number | null
          step1_created_for: string | null
          step2_website_type: string | null
          step3_category: string | null
          step4_business_name: string | null
          step5_payment_methods: Json | null
          step6_shipping_methods: Json | null
          step7_buy_domain_search: string | null
          step7_connect_domain: string | null
          step7_connection_method: string | null
          step7_domain_option: string | null
          step7_subdomain: string | null
          template_category: string | null
          template_gradient: string | null
          template_id: string | null
          template_name: string | null
          template_payment_complete: boolean | null
          template_payment_order_id: string | null
          template_payment_required: boolean | null
          template_preview: string | null
          template_price: string | null
          updated_at: string | null
        }
        Insert: {
          brand_id: string
          created_at?: string | null
          current_step?: number | null
          domain_payment_complete?: boolean | null
          domain_payment_order_id?: string | null
          domain_payment_required?: boolean | null
          id?: string
          is_complete?: boolean | null
          onboarding_data?: Json | null
          payment_completion_step?: number | null
          step1_created_for?: string | null
          step2_website_type?: string | null
          step3_category?: string | null
          step4_business_name?: string | null
          step5_payment_methods?: Json | null
          step6_shipping_methods?: Json | null
          step7_buy_domain_search?: string | null
          step7_connect_domain?: string | null
          step7_connection_method?: string | null
          step7_domain_option?: string | null
          step7_subdomain?: string | null
          template_category?: string | null
          template_gradient?: string | null
          template_id?: string | null
          template_name?: string | null
          template_payment_complete?: boolean | null
          template_payment_order_id?: string | null
          template_payment_required?: boolean | null
          template_preview?: string | null
          template_price?: string | null
          updated_at?: string | null
        }
        Update: {
          brand_id?: string
          created_at?: string | null
          current_step?: number | null
          domain_payment_complete?: boolean | null
          domain_payment_order_id?: string | null
          domain_payment_required?: boolean | null
          id?: string
          is_complete?: boolean | null
          onboarding_data?: Json | null
          payment_completion_step?: number | null
          step1_created_for?: string | null
          step2_website_type?: string | null
          step3_category?: string | null
          step4_business_name?: string | null
          step5_payment_methods?: Json | null
          step6_shipping_methods?: Json | null
          step7_buy_domain_search?: string | null
          step7_connect_domain?: string | null
          step7_connection_method?: string | null
          step7_domain_option?: string | null
          step7_subdomain?: string | null
          template_category?: string | null
          template_gradient?: string | null
          template_id?: string | null
          template_name?: string | null
          template_payment_complete?: boolean | null
          template_payment_order_id?: string | null
          template_payment_required?: boolean | null
          template_preview?: string | null
          template_price?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "brandwebsite_brand_id_fkey"
            columns: ["brand_id"]
            isOneToOne: false
            referencedRelation: "brands"
            referencedColumns: ["id"]
          },
        ]
      }
      categories: {
        Row: {
          brand_id: string
          created_at: string | null
          description: string | null
          id: string
          image_url: string | null
          is_active: boolean | null
          name: string
          order_index: number | null
          parent_id: string | null
          slug: string
          updated_at: string | null
        }
        Insert: {
          brand_id: string
          created_at?: string | null
          description?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean | null
          name: string
          order_index?: number | null
          parent_id?: string | null
          slug: string
          updated_at?: string | null
        }
        Update: {
          brand_id?: string
          created_at?: string | null
          description?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean | null
          name?: string
          order_index?: number | null
          parent_id?: string | null
          slug?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "categories_brand_id_fkey"
            columns: ["brand_id"]
            isOneToOne: false
            referencedRelation: "brands"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "categories_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
        ]
      }
      checkoutlink: {
        Row: {
          brand_id: string | null
          checkout_url: string | null
          created_at: string | null
          currency: string | null
          email: string | null
          id: string
          name: string
          order_sku: string
          payment_methods: Json | null
          phone: string | null
          product_id: string | null
          product_type: string | null
          shipping_options: Json | null
          updated_at: string | null
        }
        Insert: {
          brand_id?: string | null
          checkout_url?: string | null
          created_at?: string | null
          currency?: string | null
          email?: string | null
          id?: string
          name: string
          order_sku: string
          payment_methods?: Json | null
          phone?: string | null
          product_id?: string | null
          product_type?: string | null
          shipping_options?: Json | null
          updated_at?: string | null
        }
        Update: {
          brand_id?: string | null
          checkout_url?: string | null
          created_at?: string | null
          currency?: string | null
          email?: string | null
          id?: string
          name?: string
          order_sku?: string
          payment_methods?: Json | null
          phone?: string | null
          product_id?: string | null
          product_type?: string | null
          shipping_options?: Json | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "checkoutlink_brand_id_fkey"
            columns: ["brand_id"]
            isOneToOne: false
            referencedRelation: "brands"
            referencedColumns: ["id"]
          },
        ]
      }
      clientcustomers: {
        Row: {
          account_number: string | null
          additional_contact_email: string | null
          additional_contact_name: string | null
          additional_contact_phone_number: string | null
          billing_address: string | null
          brand_id: string | null
          business_identification_number_1: string | null
          business_identification_number_2: string | null
          business_identification_number_3: string | null
          created_at: string | null
          credit_limit: number | null
          currency: string | null
          customer_name: string | null
          delivery_address: string | null
          due_amount: number | null
          email_address: string | null
          id: string
          invoice_id: string | null
          paid_amount: number | null
          payment_links_id: string | null
          payment_links_transaction_id: string | null
          pending_amount: number | null
          phone_number: string | null
          total_purchases: number | null
          tracking_numbers: Json | null
          website: string | null
        }
        Insert: {
          account_number?: string | null
          additional_contact_email?: string | null
          additional_contact_name?: string | null
          additional_contact_phone_number?: string | null
          billing_address?: string | null
          brand_id?: string | null
          business_identification_number_1?: string | null
          business_identification_number_2?: string | null
          business_identification_number_3?: string | null
          created_at?: string | null
          credit_limit?: number | null
          currency?: string | null
          customer_name?: string | null
          delivery_address?: string | null
          due_amount?: number | null
          email_address?: string | null
          id?: string
          invoice_id?: string | null
          paid_amount?: number | null
          payment_links_id?: string | null
          payment_links_transaction_id?: string | null
          pending_amount?: number | null
          phone_number?: string | null
          total_purchases?: number | null
          tracking_numbers?: Json | null
          website?: string | null
        }
        Update: {
          account_number?: string | null
          additional_contact_email?: string | null
          additional_contact_name?: string | null
          additional_contact_phone_number?: string | null
          billing_address?: string | null
          brand_id?: string | null
          business_identification_number_1?: string | null
          business_identification_number_2?: string | null
          business_identification_number_3?: string | null
          created_at?: string | null
          credit_limit?: number | null
          currency?: string | null
          customer_name?: string | null
          delivery_address?: string | null
          due_amount?: number | null
          email_address?: string | null
          id?: string
          invoice_id?: string | null
          paid_amount?: number | null
          payment_links_id?: string | null
          payment_links_transaction_id?: string | null
          pending_amount?: number | null
          phone_number?: string | null
          total_purchases?: number | null
          tracking_numbers?: Json | null
          website?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "clientcustomers_brand_id_fkey"
            columns: ["brand_id"]
            isOneToOne: false
            referencedRelation: "brands"
            referencedColumns: ["id"]
          },
        ]
      }
      clothes: {
        Row: {
          brand: string
          brand_id: string | null
          category: string
          colors: string[]
          cost_analysis: Json | null
          created_at: string | null
          custom_variations: Json | null
          description: string | null
          discount_percentage: number | null
          gender: string | null
          id: string
          image_url: string | null
          images: string[]
          is_bestseller: boolean | null
          is_featured: boolean | null
          is_new: boolean | null
          is_on_sale: boolean | null
          item_type: string
          materials: string[]
          name: string
          original_price: number
          price: number | null
          profit_margin: number | null
          selling_price: number | null
          sizes_available: Json
          sku: string
          stock_by_color_size: Json | null
          stock_by_size: Json
          subcategory: string | null
          supplier_id: string | null
          tags: string[] | null
          trending: boolean | null
          trending_type: string | null
          updated_at: string | null
          vat: number | null
          vat_inclusive: string | null
          wholesale_price: number | null
        }
        Insert: {
          brand: string
          brand_id?: string | null
          category: string
          colors: string[]
          cost_analysis?: Json | null
          created_at?: string | null
          custom_variations?: Json | null
          description?: string | null
          discount_percentage?: number | null
          gender?: string | null
          id?: string
          image_url?: string | null
          images: string[]
          is_bestseller?: boolean | null
          is_featured?: boolean | null
          is_new?: boolean | null
          is_on_sale?: boolean | null
          item_type: string
          materials: string[]
          name: string
          original_price: number
          price?: number | null
          profit_margin?: number | null
          selling_price?: number | null
          sizes_available?: Json
          sku: string
          stock_by_color_size?: Json | null
          stock_by_size?: Json
          subcategory?: string | null
          supplier_id?: string | null
          tags?: string[] | null
          trending?: boolean | null
          trending_type?: string | null
          updated_at?: string | null
          vat?: number | null
          vat_inclusive?: string | null
          wholesale_price?: number | null
        }
        Update: {
          brand?: string
          brand_id?: string | null
          category?: string
          colors?: string[]
          cost_analysis?: Json | null
          created_at?: string | null
          custom_variations?: Json | null
          description?: string | null
          discount_percentage?: number | null
          gender?: string | null
          id?: string
          image_url?: string | null
          images?: string[]
          is_bestseller?: boolean | null
          is_featured?: boolean | null
          is_new?: boolean | null
          is_on_sale?: boolean | null
          item_type?: string
          materials?: string[]
          name?: string
          original_price?: number
          price?: number | null
          profit_margin?: number | null
          selling_price?: number | null
          sizes_available?: Json
          sku?: string
          stock_by_color_size?: Json | null
          stock_by_size?: Json
          subcategory?: string | null
          supplier_id?: string | null
          tags?: string[] | null
          trending?: boolean | null
          trending_type?: string | null
          updated_at?: string | null
          vat?: number | null
          vat_inclusive?: string | null
          wholesale_price?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "clothes_brand_id_fkey"
            columns: ["brand_id"]
            isOneToOne: false
            referencedRelation: "brands"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "clothes_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers_locations"
            referencedColumns: ["id"]
          },
        ]
      }
      coupons: {
        Row: {
          coupon_name: string
          discount_amount_percentage: number
          id: string
        }
        Insert: {
          coupon_name: string
          discount_amount_percentage: number
          id?: string
        }
        Update: {
          coupon_name?: string
          discount_amount_percentage?: number
          id?: string
        }
        Relationships: []
      }
      custom_categories: {
        Row: {
          brand_id: string
          category_name: string
          created_at: string | null
          gender: string | null
          id: string
          updated_at: string | null
        }
        Insert: {
          brand_id: string
          category_name: string
          created_at?: string | null
          gender?: string | null
          id?: string
          updated_at?: string | null
        }
        Update: {
          brand_id?: string
          category_name?: string
          created_at?: string | null
          gender?: string | null
          id?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "custom_categories_brand_id_fkey"
            columns: ["brand_id"]
            isOneToOne: false
            referencedRelation: "brands"
            referencedColumns: ["id"]
          },
        ]
      }
      custom_collection_types: {
        Row: {
          brand_id: string
          collection_type_name: string
          created_at: string | null
          id: string
          updated_at: string | null
        }
        Insert: {
          brand_id: string
          collection_type_name: string
          created_at?: string | null
          id?: string
          updated_at?: string | null
        }
        Update: {
          brand_id?: string
          collection_type_name?: string
          created_at?: string | null
          id?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "custom_collection_types_brand_id_fkey"
            columns: ["brand_id"]
            isOneToOne: false
            referencedRelation: "brands"
            referencedColumns: ["id"]
          },
        ]
      }
      device_tokens: {
        Row: {
          brand_id: string | null
          created_at: string | null
          device_info: Json | null
          device_token: string
          expiry_timestamp: string | null
          id: string
          is_active: boolean | null
          platform: string
          updated_at: string | null
          user_id: string
        }
        Insert: {
          brand_id?: string | null
          created_at?: string | null
          device_info?: Json | null
          device_token: string
          expiry_timestamp?: string | null
          id?: string
          is_active?: boolean | null
          platform: string
          updated_at?: string | null
          user_id: string
        }
        Update: {
          brand_id?: string | null
          created_at?: string | null
          device_info?: Json | null
          device_token?: string
          expiry_timestamp?: string | null
          id?: string
          is_active?: boolean | null
          platform?: string
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "device_tokens_brand_id_fkey"
            columns: ["brand_id"]
            isOneToOne: false
            referencedRelation: "brands"
            referencedColumns: ["id"]
          },
        ]
      }
      domainorder: {
        Row: {
          brand_id: string
          created_at: string | null
          currency: string
          delivered_at: string | null
          domain_delivered: boolean | null
          domain_expiry: string | null
          domain_expiry_date: string | null
          domain_name: string
          domain_provider: string | null
          id: string
          notes: string | null
          order_token: string | null
          paid_at: string | null
          payment_link: string | null
          payment_status: string
          price: number
          transaction_id: string | null
          updated_at: string | null
        }
        Insert: {
          brand_id: string
          created_at?: string | null
          currency?: string
          delivered_at?: string | null
          domain_delivered?: boolean | null
          domain_expiry?: string | null
          domain_expiry_date?: string | null
          domain_name: string
          domain_provider?: string | null
          id?: string
          notes?: string | null
          order_token?: string | null
          paid_at?: string | null
          payment_link?: string | null
          payment_status?: string
          price: number
          transaction_id?: string | null
          updated_at?: string | null
        }
        Update: {
          brand_id?: string
          created_at?: string | null
          currency?: string
          delivered_at?: string | null
          domain_delivered?: boolean | null
          domain_expiry?: string | null
          domain_expiry_date?: string | null
          domain_name?: string
          domain_provider?: string | null
          id?: string
          notes?: string | null
          order_token?: string | null
          paid_at?: string | null
          payment_link?: string | null
          payment_status?: string
          price?: number
          transaction_id?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "domainorder_brand_id_fkey"
            columns: ["brand_id"]
            isOneToOne: false
            referencedRelation: "brands"
            referencedColumns: ["id"]
          },
        ]
      }
      domainorderpayment: {
        Row: {
          amount: number | null
          brand_id: string | null
          created_at: string | null
          currency: string | null
          domain_order_id: string | null
          id: string
          metadata: Json | null
          paid_at: string | null
          payment_status: string
          transaction_id: string
        }
        Insert: {
          amount?: number | null
          brand_id?: string | null
          created_at?: string | null
          currency?: string | null
          domain_order_id?: string | null
          id?: string
          metadata?: Json | null
          paid_at?: string | null
          payment_status: string
          transaction_id: string
        }
        Update: {
          amount?: number | null
          brand_id?: string | null
          created_at?: string | null
          currency?: string | null
          domain_order_id?: string | null
          id?: string
          metadata?: Json | null
          paid_at?: string | null
          payment_status?: string
          transaction_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "domainorderpayment_brand_id_fkey"
            columns: ["brand_id"]
            isOneToOne: false
            referencedRelation: "brands"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "domainorderpayment_domain_order_id_fkey"
            columns: ["domain_order_id"]
            isOneToOne: false
            referencedRelation: "domainorder"
            referencedColumns: ["id"]
          },
        ]
      }
      inventory_logs: {
        Row: {
          change_type: string
          created_at: string | null
          id: string
          performed_by: string | null
          quantity_delta: number
          reference: string | null
          updated_at: string | null
          variant_id: string
        }
        Insert: {
          change_type: string
          created_at?: string | null
          id?: string
          performed_by?: string | null
          quantity_delta: number
          reference?: string | null
          updated_at?: string | null
          variant_id: string
        }
        Update: {
          change_type?: string
          created_at?: string | null
          id?: string
          performed_by?: string | null
          quantity_delta?: number
          reference?: string | null
          updated_at?: string | null
          variant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "inventory_logs_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "product_variants"
            referencedColumns: ["id"]
          },
        ]
      }
      invoices: {
        Row: {
          brand_id: string
          company_info: Json | null
          created_at: string | null
          currency: string | null
          custom_fields: Json | null
          customer_email: string
          customer_name: string
          customer_phone_number: string | null
          description: string | null
          due_date: string | null
          id: string
          image_attachment_url: string | null
          invoice_date: string | null
          invoice_number: string | null
          invoice_title: string
          items: Json | null
          logo_url: string | null
          notes: string | null
          payment_method: string | null
          price: number
          service_date: string | null
          status: Database["public"]["Enums"]["invoice_status"]
          subtotal: number | null
          tax_amount: number | null
          terms: string | null
          updated_at: string | null
        }
        Insert: {
          brand_id: string
          company_info?: Json | null
          created_at?: string | null
          currency?: string | null
          custom_fields?: Json | null
          customer_email: string
          customer_name: string
          customer_phone_number?: string | null
          description?: string | null
          due_date?: string | null
          id?: string
          image_attachment_url?: string | null
          invoice_date?: string | null
          invoice_number?: string | null
          invoice_title: string
          items?: Json | null
          logo_url?: string | null
          notes?: string | null
          payment_method?: string | null
          price: number
          service_date?: string | null
          status?: Database["public"]["Enums"]["invoice_status"]
          subtotal?: number | null
          tax_amount?: number | null
          terms?: string | null
          updated_at?: string | null
        }
        Update: {
          brand_id?: string
          company_info?: Json | null
          created_at?: string | null
          currency?: string | null
          custom_fields?: Json | null
          customer_email?: string
          customer_name?: string
          customer_phone_number?: string | null
          description?: string | null
          due_date?: string | null
          id?: string
          image_attachment_url?: string | null
          invoice_date?: string | null
          invoice_number?: string | null
          invoice_title?: string
          items?: Json | null
          logo_url?: string | null
          notes?: string | null
          payment_method?: string | null
          price?: number
          service_date?: string | null
          status?: Database["public"]["Enums"]["invoice_status"]
          subtotal?: number | null
          tax_amount?: number | null
          terms?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "invoices_brand_id_fkey"
            columns: ["brand_id"]
            isOneToOne: false
            referencedRelation: "brands"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          brand_id: string
          created_at: string | null
          date: string | null
          id: string
          notification_text: string
          priority: boolean | null
          user_id: string
        }
        Insert: {
          brand_id: string
          created_at?: string | null
          date?: string | null
          id?: string
          notification_text: string
          priority?: boolean | null
          user_id: string
        }
        Update: {
          brand_id?: string
          created_at?: string | null
          date?: string | null
          id?: string
          notification_text?: string
          priority?: boolean | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_brand_id_fkey"
            columns: ["brand_id"]
            isOneToOne: false
            referencedRelation: "brands"
            referencedColumns: ["id"]
          },
        ]
      }
      onboarding: {
        Row: {
          brand_id: string
          created_at: string
          id: string
          onboarding_complete: boolean
          step_1: boolean
          step_2: boolean
          step_3: boolean
          step_4: boolean
          step_5: boolean
          step_6: boolean
          updated_at: string
        }
        Insert: {
          brand_id: string
          created_at?: string
          id?: string
          onboarding_complete?: boolean
          step_1?: boolean
          step_2?: boolean
          step_3?: boolean
          step_4?: boolean
          step_5?: boolean
          step_6?: boolean
          updated_at?: string
        }
        Update: {
          brand_id?: string
          created_at?: string
          id?: string
          onboarding_complete?: boolean
          step_1?: boolean
          step_2?: boolean
          step_3?: boolean
          step_4?: boolean
          step_5?: boolean
          step_6?: boolean
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "onboarding_brand_id_fkey"
            columns: ["brand_id"]
            isOneToOne: true
            referencedRelation: "brands"
            referencedColumns: ["id"]
          },
        ]
      }
      orders: {
        Row: {
          address: string
          amount: number
          brand_id: string | null
          category: string
          color: string | null
          computed_profit: number | null
          coupon_code: string | null
          created_at: string | null
          custom_variation_data: Json | null
          customer_email: string
          customer_name: string
          discount_amount: number | null
          id: string
          notes: string | null
          order_status: string
          original_amount: number | null
          payment_method: string
          payment_status: string | null
          phone_number: string
          product_name: string
          product_sku: string
          quantity: number
          shipping_method: string | null
          size: string | null
          stripe_session_id: string | null
          tracking_number: string | null
          transaction_id: string | null
          updated_at: string | null
          websiteorder: boolean | null
          websiteordercontents: Json | null
        }
        Insert: {
          address: string
          amount: number
          brand_id?: string | null
          category: string
          color?: string | null
          computed_profit?: number | null
          coupon_code?: string | null
          created_at?: string | null
          custom_variation_data?: Json | null
          customer_email: string
          customer_name: string
          discount_amount?: number | null
          id?: string
          notes?: string | null
          order_status?: string
          original_amount?: number | null
          payment_method: string
          payment_status?: string | null
          phone_number: string
          product_name: string
          product_sku: string
          quantity: number
          shipping_method?: string | null
          size?: string | null
          stripe_session_id?: string | null
          tracking_number?: string | null
          transaction_id?: string | null
          updated_at?: string | null
          websiteorder?: boolean | null
          websiteordercontents?: Json | null
        }
        Update: {
          address?: string
          amount?: number
          brand_id?: string | null
          category?: string
          color?: string | null
          computed_profit?: number | null
          coupon_code?: string | null
          created_at?: string | null
          custom_variation_data?: Json | null
          customer_email?: string
          customer_name?: string
          discount_amount?: number | null
          id?: string
          notes?: string | null
          order_status?: string
          original_amount?: number | null
          payment_method?: string
          payment_status?: string | null
          phone_number?: string
          product_name?: string
          product_sku?: string
          quantity?: number
          shipping_method?: string | null
          size?: string | null
          stripe_session_id?: string | null
          tracking_number?: string | null
          transaction_id?: string | null
          updated_at?: string | null
          websiteorder?: boolean | null
          websiteordercontents?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "orders_brand_id_fkey"
            columns: ["brand_id"]
            isOneToOne: false
            referencedRelation: "brands"
            referencedColumns: ["id"]
          },
        ]
      }
      otheritems: {
        Row: {
          base_price: number
          brand_id: string | null
          category: string | null
          cost_analysis: Json | null
          created_at: string | null
          deleted_at: string | null
          description: string | null
          discount_percentage: number | null
          id: string
          images: string[] | null
          is_bestseller: boolean | null
          is_featured: boolean | null
          is_new: boolean | null
          is_on_sale: boolean | null
          name: string
          profit_margin: number | null
          selling_price: number | null
          sku: string
          supplier_id: string | null
          tags: string[] | null
          trending: boolean | null
          updated_at: string | null
          vat: number | null
          vat_inclusive: string | null
          wholesale_price: number | null
        }
        Insert: {
          base_price?: number
          brand_id?: string | null
          category?: string | null
          cost_analysis?: Json | null
          created_at?: string | null
          deleted_at?: string | null
          description?: string | null
          discount_percentage?: number | null
          id?: string
          images?: string[] | null
          is_bestseller?: boolean | null
          is_featured?: boolean | null
          is_new?: boolean | null
          is_on_sale?: boolean | null
          name: string
          profit_margin?: number | null
          selling_price?: number | null
          sku: string
          supplier_id?: string | null
          tags?: string[] | null
          trending?: boolean | null
          updated_at?: string | null
          vat?: number | null
          vat_inclusive?: string | null
          wholesale_price?: number | null
        }
        Update: {
          base_price?: number
          brand_id?: string | null
          category?: string | null
          cost_analysis?: Json | null
          created_at?: string | null
          deleted_at?: string | null
          description?: string | null
          discount_percentage?: number | null
          id?: string
          images?: string[] | null
          is_bestseller?: boolean | null
          is_featured?: boolean | null
          is_new?: boolean | null
          is_on_sale?: boolean | null
          name?: string
          profit_margin?: number | null
          selling_price?: number | null
          sku?: string
          supplier_id?: string | null
          tags?: string[] | null
          trending?: boolean | null
          updated_at?: string | null
          vat?: number | null
          vat_inclusive?: string | null
          wholesale_price?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "otheritems_brand_id_fkey"
            columns: ["brand_id"]
            isOneToOne: false
            referencedRelation: "brands"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "otheritems_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers_locations"
            referencedColumns: ["id"]
          },
        ]
      }
      payment_links: {
        Row: {
          allow_tips: boolean | null
          amount: number
          brand_id: string
          collect_customer_info: Json | null
          conversion_count: number | null
          created_at: string | null
          created_by: string | null
          currency: string
          current_uses: number | null
          custom_fields: Json | null
          description: string | null
          expires_at: string | null
          id: string
          is_active: boolean | null
          items: Json | null
          link_name: string
          max_uses: number | null
          payment_methods: string[] | null
          publishedinfo: Json | null
          redirect_url: string | null
          revenue_currency: string | null
          secure_token: string
          success_message: string | null
          title: string
          total_revenue: number | null
          updated_at: string | null
          view_count: number | null
        }
        Insert: {
          allow_tips?: boolean | null
          amount: number
          brand_id: string
          collect_customer_info?: Json | null
          conversion_count?: number | null
          created_at?: string | null
          created_by?: string | null
          currency?: string
          current_uses?: number | null
          custom_fields?: Json | null
          description?: string | null
          expires_at?: string | null
          id?: string
          is_active?: boolean | null
          items?: Json | null
          link_name: string
          max_uses?: number | null
          payment_methods?: string[] | null
          publishedinfo?: Json | null
          redirect_url?: string | null
          revenue_currency?: string | null
          secure_token: string
          success_message?: string | null
          title: string
          total_revenue?: number | null
          updated_at?: string | null
          view_count?: number | null
        }
        Update: {
          allow_tips?: boolean | null
          amount?: number
          brand_id?: string
          collect_customer_info?: Json | null
          conversion_count?: number | null
          created_at?: string | null
          created_by?: string | null
          currency?: string
          current_uses?: number | null
          custom_fields?: Json | null
          description?: string | null
          expires_at?: string | null
          id?: string
          is_active?: boolean | null
          items?: Json | null
          link_name?: string
          max_uses?: number | null
          payment_methods?: string[] | null
          publishedinfo?: Json | null
          redirect_url?: string | null
          revenue_currency?: string | null
          secure_token?: string
          success_message?: string | null
          title?: string
          total_revenue?: number | null
          updated_at?: string | null
          view_count?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "payment_links_brand_id_fkey"
            columns: ["brand_id"]
            isOneToOne: false
            referencedRelation: "brands"
            referencedColumns: ["id"]
          },
        ]
      }
      payment_methods: {
        Row: {
          api_keys: Json | null
          bank_details: Json | null
          bank_transfer: boolean | null
          bkash: boolean | null
          bkashsendmoneyno: string | null
          brand_id: string
          cash: boolean | null
          domain_config: Json | null
          nagad: boolean | null
          nagadsendmoneyno: string | null
          pathaopay: boolean | null
          pathaopaysendmoneyno: string | null
          payid: boolean | null
          payiddetails: Json | null
          paypal: boolean | null
          shopify: boolean | null
          ssl_commerce: boolean | null
          stripe: boolean | null
        }
        Insert: {
          api_keys?: Json | null
          bank_details?: Json | null
          bank_transfer?: boolean | null
          bkash?: boolean | null
          bkashsendmoneyno?: string | null
          brand_id: string
          cash?: boolean | null
          domain_config?: Json | null
          nagad?: boolean | null
          nagadsendmoneyno?: string | null
          pathaopay?: boolean | null
          pathaopaysendmoneyno?: string | null
          payid?: boolean | null
          payiddetails?: Json | null
          paypal?: boolean | null
          shopify?: boolean | null
          ssl_commerce?: boolean | null
          stripe?: boolean | null
        }
        Update: {
          api_keys?: Json | null
          bank_details?: Json | null
          bank_transfer?: boolean | null
          bkash?: boolean | null
          bkashsendmoneyno?: string | null
          brand_id?: string
          cash?: boolean | null
          domain_config?: Json | null
          nagad?: boolean | null
          nagadsendmoneyno?: string | null
          pathaopay?: boolean | null
          pathaopaysendmoneyno?: string | null
          payid?: boolean | null
          payiddetails?: Json | null
          paypal?: boolean | null
          shopify?: boolean | null
          ssl_commerce?: boolean | null
          stripe?: boolean | null
        }
        Relationships: [
          {
            foreignKeyName: "payment_methods_brand_id_fkey"
            columns: ["brand_id"]
            isOneToOne: true
            referencedRelation: "brands"
            referencedColumns: ["id"]
          },
        ]
      }
      paymentsubmissions: {
        Row: {
          admin: boolean | null
          amount_paid: number
          brand_id: string | null
          created_at: string | null
          currency: string
          custom_form_data: Json | null
          customer_address: Json | null
          customer_email: string | null
          customer_name: string | null
          customer_phone: string | null
          id: string
          ip_address: unknown
          original_brand_id: string | null
          paid_at: string | null
          payment_intent_id: string | null
          payment_link_id: string | null
          payment_method: string | null
          payment_status: string | null
          referrer: string | null
          total_amount: number
          updated_at: string | null
          user_agent: string | null
        }
        Insert: {
          admin?: boolean | null
          amount_paid: number
          brand_id?: string | null
          created_at?: string | null
          currency: string
          custom_form_data?: Json | null
          customer_address?: Json | null
          customer_email?: string | null
          customer_name?: string | null
          customer_phone?: string | null
          id?: string
          ip_address?: unknown
          original_brand_id?: string | null
          paid_at?: string | null
          payment_intent_id?: string | null
          payment_link_id?: string | null
          payment_method?: string | null
          payment_status?: string | null
          referrer?: string | null
          total_amount: number
          updated_at?: string | null
          user_agent?: string | null
        }
        Update: {
          admin?: boolean | null
          amount_paid?: number
          brand_id?: string | null
          created_at?: string | null
          currency?: string
          custom_form_data?: Json | null
          customer_address?: Json | null
          customer_email?: string | null
          customer_name?: string | null
          customer_phone?: string | null
          id?: string
          ip_address?: unknown
          original_brand_id?: string | null
          paid_at?: string | null
          payment_intent_id?: string | null
          payment_link_id?: string | null
          payment_method?: string | null
          payment_status?: string | null
          referrer?: string | null
          total_amount?: number
          updated_at?: string | null
          user_agent?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "paymentsubmissions_original_brand_id_fkey"
            columns: ["original_brand_id"]
            isOneToOne: false
            referencedRelation: "brands"
            referencedColumns: ["id"]
          },
        ]
      }
      product_attributes: {
        Row: {
          attribute_key: string
          id: string
          product_id: string
          value: Json
        }
        Insert: {
          attribute_key: string
          id?: string
          product_id: string
          value: Json
        }
        Update: {
          attribute_key?: string
          id?: string
          product_id?: string
          value?: Json
        }
        Relationships: [
          {
            foreignKeyName: "product_attributes_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "electronics"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "product_attributes_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      product_categories: {
        Row: {
          created_at: string | null
          description: string | null
          id: string
          name: string
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          description?: string | null
          id?: string
          name: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          description?: string | null
          id?: string
          name?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      product_details: {
        Row: {
          attribute_name: string
          attribute_value: string | null
          created_at: string | null
          id: string
          product_id: string | null
        }
        Insert: {
          attribute_name: string
          attribute_value?: string | null
          created_at?: string | null
          id?: string
          product_id?: string | null
        }
        Update: {
          attribute_name?: string
          attribute_value?: string | null
          created_at?: string | null
          id?: string
          product_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "product_details_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "electronics"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "product_details_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      product_variants: {
        Row: {
          barcode: string | null
          color: string | null
          cost_price: number | null
          created_at: string | null
          dimensions: string | null
          discount_price: number | null
          id: string
          image_url: string | null
          price: number
          product_id: string
          ram: string | null
          reorder_level: number | null
          sku_variant: string
          status: string | null
          stock_qty: number
          storage_capacity: string | null
          tax_class: string | null
          updated_at: string | null
          warehouse_location: string | null
          weight: number | null
        }
        Insert: {
          barcode?: string | null
          color?: string | null
          cost_price?: number | null
          created_at?: string | null
          dimensions?: string | null
          discount_price?: number | null
          id?: string
          image_url?: string | null
          price: number
          product_id: string
          ram?: string | null
          reorder_level?: number | null
          sku_variant: string
          status?: string | null
          stock_qty?: number
          storage_capacity?: string | null
          tax_class?: string | null
          updated_at?: string | null
          warehouse_location?: string | null
          weight?: number | null
        }
        Update: {
          barcode?: string | null
          color?: string | null
          cost_price?: number | null
          created_at?: string | null
          dimensions?: string | null
          discount_price?: number | null
          id?: string
          image_url?: string | null
          price?: number
          product_id?: string
          ram?: string | null
          reorder_level?: number | null
          sku_variant?: string
          status?: string | null
          stock_qty?: number
          storage_capacity?: string | null
          tax_class?: string | null
          updated_at?: string | null
          warehouse_location?: string | null
          weight?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "product_variants_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "electronics"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "product_variants_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      product_variations: {
        Row: {
          created_at: string | null
          extra_data: Json | null
          id: string
          price: number | null
          product_id: string
          product_type: string
          sku: string
          stock_quantity: number
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          extra_data?: Json | null
          id?: string
          price?: number | null
          product_id: string
          product_type: string
          sku: string
          stock_quantity?: number
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          extra_data?: Json | null
          id?: string
          price?: number | null
          product_id?: string
          product_type?: string
          sku?: string
          stock_quantity?: number
          updated_at?: string | null
        }
        Relationships: []
      }
      products: {
        Row: {
          barcode: string | null
          base_price: number
          brand: string
          brand_id: string | null
          category_id: string | null
          cost_analysis: Json | null
          cost_price: number | null
          created_at: string | null
          created_by: string | null
          description: string | null
          display_on_storefront: boolean | null
          electronics_type: string | null
          features: string[] | null
          id: string
          is_featured: boolean | null
          model: string | null
          name: string
          product_category: string
          product_images: Json | null
          product_name: string
          profit_margin: number | null
          provider_id: string | null
          selling_price: number | null
          shipping_dimensions: string | null
          shipping_weight: number | null
          sku: string
          special_offer: string | null
          status: string | null
          supplier_id: string | null
          tags: string[] | null
          updated_at: string | null
          vat: number | null
          vat_inclusive: string | null
          video_url: string | null
          wholesale_price: number | null
        }
        Insert: {
          barcode?: string | null
          base_price?: number
          brand?: string
          brand_id?: string | null
          category_id?: string | null
          cost_analysis?: Json | null
          cost_price?: number | null
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          display_on_storefront?: boolean | null
          electronics_type?: string | null
          features?: string[] | null
          id?: string
          is_featured?: boolean | null
          model?: string | null
          name: string
          product_category?: string
          product_images?: Json | null
          product_name?: string
          profit_margin?: number | null
          provider_id?: string | null
          selling_price?: number | null
          shipping_dimensions?: string | null
          shipping_weight?: number | null
          sku?: string
          special_offer?: string | null
          status?: string | null
          supplier_id?: string | null
          tags?: string[] | null
          updated_at?: string | null
          vat?: number | null
          vat_inclusive?: string | null
          video_url?: string | null
          wholesale_price?: number | null
        }
        Update: {
          barcode?: string | null
          base_price?: number
          brand?: string
          brand_id?: string | null
          category_id?: string | null
          cost_analysis?: Json | null
          cost_price?: number | null
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          display_on_storefront?: boolean | null
          electronics_type?: string | null
          features?: string[] | null
          id?: string
          is_featured?: boolean | null
          model?: string | null
          name?: string
          product_category?: string
          product_images?: Json | null
          product_name?: string
          profit_margin?: number | null
          provider_id?: string | null
          selling_price?: number | null
          shipping_dimensions?: string | null
          shipping_weight?: number | null
          sku?: string
          special_offer?: string | null
          status?: string | null
          supplier_id?: string | null
          tags?: string[] | null
          updated_at?: string | null
          vat?: number | null
          vat_inclusive?: string | null
          video_url?: string | null
          wholesale_price?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "products_brand_id_fkey"
            columns: ["brand_id"]
            isOneToOne: false
            referencedRelation: "brands"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "products_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "product_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "products_provider_id_fkey"
            columns: ["provider_id"]
            isOneToOne: false
            referencedRelation: "providers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "products_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers_locations"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          brand_id: string | null
          created_at: string | null
          current_plan_id: string | null
          email: string
          free_trial: boolean | null
          full_name: string | null
          id: string
          language: string | null
          role: string | null
          subscription_active: boolean | null
          subscription_type: string | null
          updated_at: string | null
        }
        Insert: {
          avatar_url?: string | null
          brand_id?: string | null
          created_at?: string | null
          current_plan_id?: string | null
          email: string
          free_trial?: boolean | null
          full_name?: string | null
          id: string
          language?: string | null
          role?: string | null
          subscription_active?: boolean | null
          subscription_type?: string | null
          updated_at?: string | null
        }
        Update: {
          avatar_url?: string | null
          brand_id?: string | null
          created_at?: string | null
          current_plan_id?: string | null
          email?: string
          free_trial?: boolean | null
          full_name?: string | null
          id?: string
          language?: string | null
          role?: string | null
          subscription_active?: boolean | null
          subscription_type?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "profiles_brand_id_fkey"
            columns: ["brand_id"]
            isOneToOne: false
            referencedRelation: "brands"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "profiles_current_plan_id_fkey"
            columns: ["current_plan_id"]
            isOneToOne: false
            referencedRelation: "billing_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      providers: {
        Row: {
          created_at: string | null
          description: string | null
          id: string
          logo_url: string | null
          name: string
          rating: number | null
          review_count: number | null
          updated_at: string | null
          website: string | null
        }
        Insert: {
          created_at?: string | null
          description?: string | null
          id?: string
          logo_url?: string | null
          name: string
          rating?: number | null
          review_count?: number | null
          updated_at?: string | null
          website?: string | null
        }
        Update: {
          created_at?: string | null
          description?: string | null
          id?: string
          logo_url?: string | null
          name?: string
          rating?: number | null
          review_count?: number | null
          updated_at?: string | null
          website?: string | null
        }
        Relationships: []
      }
      reviews: {
        Row: {
          created_at: string | null
          id: string
          product_id: string
          product_type: string
          rating: number
          review_text: string
          reviewer_email: string
          reviewer_name: string
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          id?: string
          product_id: string
          product_type: string
          rating: number
          review_text: string
          reviewer_email: string
          reviewer_name: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string
          product_id?: string
          product_type?: string
          rating?: number
          review_text?: string
          reviewer_email?: string
          reviewer_name?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      shipping: {
        Row: {
          brand_id: string
          created_at: string | null
          credentials: Json | null
          id: string
          pathao_courier: boolean | null
          steadfast: boolean | null
          steadfastapi: boolean | null
          updated_at: string | null
        }
        Insert: {
          brand_id: string
          created_at?: string | null
          credentials?: Json | null
          id?: string
          pathao_courier?: boolean | null
          steadfast?: boolean | null
          steadfastapi?: boolean | null
          updated_at?: string | null
        }
        Update: {
          brand_id?: string
          created_at?: string | null
          credentials?: Json | null
          id?: string
          pathao_courier?: boolean | null
          steadfast?: boolean | null
          steadfastapi?: boolean | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "shipping_brand_id_fkey"
            columns: ["brand_id"]
            isOneToOne: false
            referencedRelation: "brands"
            referencedColumns: ["id"]
          },
        ]
      }
      spenspoints: {
        Row: {
          brand_id: string
          brand_name: string
          created_at: string | null
          id: string
          lifetime_earned: number | null
          lifetime_redeemed: number | null
          points_available: number | null
          tier_level: Database["public"]["Enums"]["tier_level_enum"] | null
          total_points: number | null
          updated_at: string | null
          user_id: string
          user_name: string
        }
        Insert: {
          brand_id: string
          brand_name: string
          created_at?: string | null
          id?: string
          lifetime_earned?: number | null
          lifetime_redeemed?: number | null
          points_available?: number | null
          tier_level?: Database["public"]["Enums"]["tier_level_enum"] | null
          total_points?: number | null
          updated_at?: string | null
          user_id: string
          user_name: string
        }
        Update: {
          brand_id?: string
          brand_name?: string
          created_at?: string | null
          id?: string
          lifetime_earned?: number | null
          lifetime_redeemed?: number | null
          points_available?: number | null
          tier_level?: Database["public"]["Enums"]["tier_level_enum"] | null
          total_points?: number | null
          updated_at?: string | null
          user_id?: string
          user_name?: string
        }
        Relationships: []
      }
      sslpaymentstatus: {
        Row: {
          brand_id: string | null
          created_at: string | null
          id: string
          payment_link_id: string | null
          payment_status: string
          tranid: string
          updated_at: string | null
        }
        Insert: {
          brand_id?: string | null
          created_at?: string | null
          id?: string
          payment_link_id?: string | null
          payment_status: string
          tranid: string
          updated_at?: string | null
        }
        Update: {
          brand_id?: string | null
          created_at?: string | null
          id?: string
          payment_link_id?: string | null
          payment_status?: string
          tranid?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "sslpaymentstatus_brand_id_fkey"
            columns: ["brand_id"]
            isOneToOne: false
            referencedRelation: "brands"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sslpaymentstatus_payment_link_id_fkey"
            columns: ["payment_link_id"]
            isOneToOne: false
            referencedRelation: "payment_links"
            referencedColumns: ["id"]
          },
        ]
      }
      suppliers_locations: {
        Row: {
          address: string | null
          brand_id: string
          contact_person: string | null
          created_at: string | null
          email: string | null
          id: string
          location_product_ids: Json | null
          notes: string | null
          phone: string | null
          status: string | null
          stock_locations: Json | null
          supplier_data: Json | null
          supplier_name: string
          supplier_product_ids: Json | null
          supplier_type: string
          total_products_supplied: number | null
          updated_at: string | null
          website: string | null
        }
        Insert: {
          address?: string | null
          brand_id: string
          contact_person?: string | null
          created_at?: string | null
          email?: string | null
          id?: string
          location_product_ids?: Json | null
          notes?: string | null
          phone?: string | null
          status?: string | null
          stock_locations?: Json | null
          supplier_data?: Json | null
          supplier_name: string
          supplier_product_ids?: Json | null
          supplier_type: string
          total_products_supplied?: number | null
          updated_at?: string | null
          website?: string | null
        }
        Update: {
          address?: string | null
          brand_id?: string
          contact_person?: string | null
          created_at?: string | null
          email?: string | null
          id?: string
          location_product_ids?: Json | null
          notes?: string | null
          phone?: string | null
          status?: string | null
          stock_locations?: Json | null
          supplier_data?: Json | null
          supplier_name?: string
          supplier_product_ids?: Json | null
          supplier_type?: string
          total_products_supplied?: number | null
          updated_at?: string | null
          website?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "suppliers_locations_brand_id_fkey"
            columns: ["brand_id"]
            isOneToOne: false
            referencedRelation: "brands"
            referencedColumns: ["id"]
          },
        ]
      }
      tagline1: {
        Row: {
          id: string
          tagline: string | null
        }
        Insert: {
          id?: string
          tagline?: string | null
        }
        Update: {
          id?: string
          tagline?: string | null
        }
        Relationships: []
      }
      tagline2: {
        Row: {
          id: string
          tagline: string | null
        }
        Insert: {
          id?: string
          tagline?: string | null
        }
        Update: {
          id?: string
          tagline?: string | null
        }
        Relationships: []
      }
      tempcheckout: {
        Row: {
          brand_id: string
          created_at: string | null
          currency: string
          expires_at: string | null
          id: string
          link_id: string
          product_details: Json
          status: string | null
          subtotal: number
          total_price: number
          total_vat: number
        }
        Insert: {
          brand_id: string
          created_at?: string | null
          currency?: string
          expires_at?: string | null
          id?: string
          link_id: string
          product_details: Json
          status?: string | null
          subtotal: number
          total_price: number
          total_vat?: number
        }
        Update: {
          brand_id?: string
          created_at?: string | null
          currency?: string
          expires_at?: string | null
          id?: string
          link_id?: string
          product_details?: Json
          status?: string | null
          subtotal?: number
          total_price?: number
          total_vat?: number
        }
        Relationships: []
      }
      template1: {
        Row: {
          about_body: string | null
          about_body_json: Json | null
          about_cta_background_color: string | null
          about_cta_button_1_text: string | null
          about_cta_button_1_url: string | null
          about_cta_button_2_text: string | null
          about_cta_button_2_url: string | null
          about_cta_subtitle: string | null
          about_cta_title: string | null
          about_image: string | null
          about_subtitle: string | null
          about_title: string | null
          about_us_image_1: string | null
          about_us_image_2: string | null
          about_us_image_3: string | null
          about_us_text: string | null
          background_color: string | null
          bottom_video_gif: string | null
          bottom_video_image: string | null
          brand_id: string | null
          business_hours: string | null
          category_1: string | null
          category_1_image: string | null
          category_1_products: Json | null
          category_1_subtitle: string | null
          category_2: string | null
          category_2_image: string | null
          category_2_products: Json | null
          category_2_subtitle: string | null
          category_3: string | null
          category_3_image: string | null
          category_3_products: Json | null
          category_3_subtitle: string | null
          contact_address: string | null
          contact_email: string | null
          contact_phone_number: string | null
          contact_subtitle: string | null
          contact_title: string | null
          created_at: string | null
          default_currency: string | null
          delivery_returns_data: Json | null
          domain: string | null
          faq_data: Json | null
          favicon_url: string | null
          footer_address: string | null
          footer_business_number: string | null
          footer_color: string | null
          footer_page: Json | null
          footer_payment_methods_image: string | null
          footer_phone_number: string | null
          gridcollection1: string | null
          gridcollection1_button_text: string | null
          gridcollection1_description: string | null
          gridcollection1_image_url: string | null
          gridcollection2: string | null
          gridcollection2_button_text: string | null
          gridcollection2_description: string | null
          gridcollection2_image_url: string | null
          gridcollection3: string | null
          gridcollection3_button_text: string | null
          gridcollection3_description: string | null
          gridcollection3_image_url: string | null
          hero_button_link: string | null
          hero_button_text: string | null
          hero_category: string | null
          hero_image_1: string | null
          hero_image_2: string | null
          hero_image_3: string | null
          hero_subtitle: string | null
          hero_title: string | null
          icon_color: string | null
          id: string
          logo: string | null
          nav_menu_color: string | null
          newsletter_email: string | null
          newsletter_success_message: string | null
          newsletter_text: string | null
          popup_background_color: string | null
          popup_button_color: string | null
          popup_button_text: string | null
          popup_button_url: string | null
          popup_image_url: string | null
          popup_subtitle: string | null
          popup_title: string | null
          privacy_policy_data: Json | null
          recommended_products: Json | null
          refund_policy_data: Json | null
          section_2_item_type: string | null
          section_2_title: string | null
          section_4_product_ids: Json | null
          section_4_text: string | null
          seo_about_description: string | null
          seo_about_keywords: string | null
          seo_about_title: string | null
          seo_cart_description: string | null
          seo_cart_title: string | null
          seo_category_description_template: string | null
          seo_category_keywords_template: string | null
          seo_category_title_template: string | null
          seo_contact_description: string | null
          seo_contact_keywords: string | null
          seo_contact_title: string | null
          seo_default_image: string | null
          seo_facebook_app_id: string | null
          seo_home_description: string | null
          seo_home_keywords: string | null
          seo_home_title: string | null
          seo_organization_schema: Json | null
          seo_product_description_template: string | null
          seo_product_keywords_template: string | null
          seo_product_title_template: string | null
          seo_twitter_handle: string | null
          seo_website_schema: Json | null
          site_description: string | null
          site_title: string | null
          social_facebook: string | null
          social_instagram: string | null
          social_linkedin: string | null
          social_pinterest: string | null
          social_tiktok: string | null
          social_x: string | null
          social_youtube: string | null
          splash_logo: string | null
          splashscreenlogo: string | null
          submission_success_message: string | null
          terms_conditions_data: Json | null
          text_color: string | null
          weekend_hours: string | null
        }
        Insert: {
          about_body?: string | null
          about_body_json?: Json | null
          about_cta_background_color?: string | null
          about_cta_button_1_text?: string | null
          about_cta_button_1_url?: string | null
          about_cta_button_2_text?: string | null
          about_cta_button_2_url?: string | null
          about_cta_subtitle?: string | null
          about_cta_title?: string | null
          about_image?: string | null
          about_subtitle?: string | null
          about_title?: string | null
          about_us_image_1?: string | null
          about_us_image_2?: string | null
          about_us_image_3?: string | null
          about_us_text?: string | null
          background_color?: string | null
          bottom_video_gif?: string | null
          bottom_video_image?: string | null
          brand_id?: string | null
          business_hours?: string | null
          category_1?: string | null
          category_1_image?: string | null
          category_1_products?: Json | null
          category_1_subtitle?: string | null
          category_2?: string | null
          category_2_image?: string | null
          category_2_products?: Json | null
          category_2_subtitle?: string | null
          category_3?: string | null
          category_3_image?: string | null
          category_3_products?: Json | null
          category_3_subtitle?: string | null
          contact_address?: string | null
          contact_email?: string | null
          contact_phone_number?: string | null
          contact_subtitle?: string | null
          contact_title?: string | null
          created_at?: string | null
          default_currency?: string | null
          delivery_returns_data?: Json | null
          domain?: string | null
          faq_data?: Json | null
          favicon_url?: string | null
          footer_address?: string | null
          footer_business_number?: string | null
          footer_color?: string | null
          footer_page?: Json | null
          footer_payment_methods_image?: string | null
          footer_phone_number?: string | null
          gridcollection1?: string | null
          gridcollection1_button_text?: string | null
          gridcollection1_description?: string | null
          gridcollection1_image_url?: string | null
          gridcollection2?: string | null
          gridcollection2_button_text?: string | null
          gridcollection2_description?: string | null
          gridcollection2_image_url?: string | null
          gridcollection3?: string | null
          gridcollection3_button_text?: string | null
          gridcollection3_description?: string | null
          gridcollection3_image_url?: string | null
          hero_button_link?: string | null
          hero_button_text?: string | null
          hero_category?: string | null
          hero_image_1?: string | null
          hero_image_2?: string | null
          hero_image_3?: string | null
          hero_subtitle?: string | null
          hero_title?: string | null
          icon_color?: string | null
          id?: string
          logo?: string | null
          nav_menu_color?: string | null
          newsletter_email?: string | null
          newsletter_success_message?: string | null
          newsletter_text?: string | null
          popup_background_color?: string | null
          popup_button_color?: string | null
          popup_button_text?: string | null
          popup_button_url?: string | null
          popup_image_url?: string | null
          popup_subtitle?: string | null
          popup_title?: string | null
          privacy_policy_data?: Json | null
          recommended_products?: Json | null
          refund_policy_data?: Json | null
          section_2_item_type?: string | null
          section_2_title?: string | null
          section_4_product_ids?: Json | null
          section_4_text?: string | null
          seo_about_description?: string | null
          seo_about_keywords?: string | null
          seo_about_title?: string | null
          seo_cart_description?: string | null
          seo_cart_title?: string | null
          seo_category_description_template?: string | null
          seo_category_keywords_template?: string | null
          seo_category_title_template?: string | null
          seo_contact_description?: string | null
          seo_contact_keywords?: string | null
          seo_contact_title?: string | null
          seo_default_image?: string | null
          seo_facebook_app_id?: string | null
          seo_home_description?: string | null
          seo_home_keywords?: string | null
          seo_home_title?: string | null
          seo_organization_schema?: Json | null
          seo_product_description_template?: string | null
          seo_product_keywords_template?: string | null
          seo_product_title_template?: string | null
          seo_twitter_handle?: string | null
          seo_website_schema?: Json | null
          site_description?: string | null
          site_title?: string | null
          social_facebook?: string | null
          social_instagram?: string | null
          social_linkedin?: string | null
          social_pinterest?: string | null
          social_tiktok?: string | null
          social_x?: string | null
          social_youtube?: string | null
          splash_logo?: string | null
          splashscreenlogo?: string | null
          submission_success_message?: string | null
          terms_conditions_data?: Json | null
          text_color?: string | null
          weekend_hours?: string | null
        }
        Update: {
          about_body?: string | null
          about_body_json?: Json | null
          about_cta_background_color?: string | null
          about_cta_button_1_text?: string | null
          about_cta_button_1_url?: string | null
          about_cta_button_2_text?: string | null
          about_cta_button_2_url?: string | null
          about_cta_subtitle?: string | null
          about_cta_title?: string | null
          about_image?: string | null
          about_subtitle?: string | null
          about_title?: string | null
          about_us_image_1?: string | null
          about_us_image_2?: string | null
          about_us_image_3?: string | null
          about_us_text?: string | null
          background_color?: string | null
          bottom_video_gif?: string | null
          bottom_video_image?: string | null
          brand_id?: string | null
          business_hours?: string | null
          category_1?: string | null
          category_1_image?: string | null
          category_1_products?: Json | null
          category_1_subtitle?: string | null
          category_2?: string | null
          category_2_image?: string | null
          category_2_products?: Json | null
          category_2_subtitle?: string | null
          category_3?: string | null
          category_3_image?: string | null
          category_3_products?: Json | null
          category_3_subtitle?: string | null
          contact_address?: string | null
          contact_email?: string | null
          contact_phone_number?: string | null
          contact_subtitle?: string | null
          contact_title?: string | null
          created_at?: string | null
          default_currency?: string | null
          delivery_returns_data?: Json | null
          domain?: string | null
          faq_data?: Json | null
          favicon_url?: string | null
          footer_address?: string | null
          footer_business_number?: string | null
          footer_color?: string | null
          footer_page?: Json | null
          footer_payment_methods_image?: string | null
          footer_phone_number?: string | null
          gridcollection1?: string | null
          gridcollection1_button_text?: string | null
          gridcollection1_description?: string | null
          gridcollection1_image_url?: string | null
          gridcollection2?: string | null
          gridcollection2_button_text?: string | null
          gridcollection2_description?: string | null
          gridcollection2_image_url?: string | null
          gridcollection3?: string | null
          gridcollection3_button_text?: string | null
          gridcollection3_description?: string | null
          gridcollection3_image_url?: string | null
          hero_button_link?: string | null
          hero_button_text?: string | null
          hero_category?: string | null
          hero_image_1?: string | null
          hero_image_2?: string | null
          hero_image_3?: string | null
          hero_subtitle?: string | null
          hero_title?: string | null
          icon_color?: string | null
          id?: string
          logo?: string | null
          nav_menu_color?: string | null
          newsletter_email?: string | null
          newsletter_success_message?: string | null
          newsletter_text?: string | null
          popup_background_color?: string | null
          popup_button_color?: string | null
          popup_button_text?: string | null
          popup_button_url?: string | null
          popup_image_url?: string | null
          popup_subtitle?: string | null
          popup_title?: string | null
          privacy_policy_data?: Json | null
          recommended_products?: Json | null
          refund_policy_data?: Json | null
          section_2_item_type?: string | null
          section_2_title?: string | null
          section_4_product_ids?: Json | null
          section_4_text?: string | null
          seo_about_description?: string | null
          seo_about_keywords?: string | null
          seo_about_title?: string | null
          seo_cart_description?: string | null
          seo_cart_title?: string | null
          seo_category_description_template?: string | null
          seo_category_keywords_template?: string | null
          seo_category_title_template?: string | null
          seo_contact_description?: string | null
          seo_contact_keywords?: string | null
          seo_contact_title?: string | null
          seo_default_image?: string | null
          seo_facebook_app_id?: string | null
          seo_home_description?: string | null
          seo_home_keywords?: string | null
          seo_home_title?: string | null
          seo_organization_schema?: Json | null
          seo_product_description_template?: string | null
          seo_product_keywords_template?: string | null
          seo_product_title_template?: string | null
          seo_twitter_handle?: string | null
          seo_website_schema?: Json | null
          site_description?: string | null
          site_title?: string | null
          social_facebook?: string | null
          social_instagram?: string | null
          social_linkedin?: string | null
          social_pinterest?: string | null
          social_tiktok?: string | null
          social_x?: string | null
          social_youtube?: string | null
          splash_logo?: string | null
          splashscreenlogo?: string | null
          submission_success_message?: string | null
          terms_conditions_data?: Json | null
          text_color?: string | null
          weekend_hours?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "template1_brand_id_fkey"
            columns: ["brand_id"]
            isOneToOne: false
            referencedRelation: "brands"
            referencedColumns: ["id"]
          },
        ]
      }
      templatepricing: {
        Row: {
          created_at: string | null
          currency: string
          description: string | null
          id: string
          is_active: boolean | null
          price: number
          template_name: string
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          currency?: string
          description?: string | null
          id?: string
          is_active?: boolean | null
          price?: number
          template_name: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          currency?: string
          description?: string | null
          id?: string
          is_active?: boolean | null
          price?: number
          template_name?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      transactions: {
        Row: {
          amount: number | null
          brand_id: string | null
          coupon: string | null
          created_at: string | null
          currency: string | null
          custom_fields: Json | null
          customer_address: Json | null
          customer_contact: string | null
          customer_name: string | null
          customer_tax_id: string | null
          description: string | null
          frequency: string | null
          id: string
          image_url: string | null
          item: Json | null
          link: string | null
          link_name: string | null
          payment_method: string | null
          purpose: string | null
          status: string | null
          tipping: boolean | null
          title: string | null
          transaction_id: string | null
        }
        Insert: {
          amount?: number | null
          brand_id?: string | null
          coupon?: string | null
          created_at?: string | null
          currency?: string | null
          custom_fields?: Json | null
          customer_address?: Json | null
          customer_contact?: string | null
          customer_name?: string | null
          customer_tax_id?: string | null
          description?: string | null
          frequency?: string | null
          id?: string
          image_url?: string | null
          item?: Json | null
          link?: string | null
          link_name?: string | null
          payment_method?: string | null
          purpose?: string | null
          status?: string | null
          tipping?: boolean | null
          title?: string | null
          transaction_id?: string | null
        }
        Update: {
          amount?: number | null
          brand_id?: string | null
          coupon?: string | null
          created_at?: string | null
          currency?: string | null
          custom_fields?: Json | null
          customer_address?: Json | null
          customer_contact?: string | null
          customer_name?: string | null
          customer_tax_id?: string | null
          description?: string | null
          frequency?: string | null
          id?: string
          image_url?: string | null
          item?: Json | null
          link?: string | null
          link_name?: string | null
          payment_method?: string | null
          purpose?: string | null
          status?: string | null
          tipping?: boolean | null
          title?: string | null
          transaction_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "transactions_brand_id_fkey"
            columns: ["brand_id"]
            isOneToOne: false
            referencedRelation: "brands"
            referencedColumns: ["id"]
          },
        ]
      }
      userwebsubmission: {
        Row: {
          brand_id: string | null
          contact_email: string | null
          contact_message: string | null
          contact_name: string | null
          contact_phone_number: string | null
          contact_subject: string | null
          created_at: string | null
          domain: string
          id: string
          ip_address: unknown
          newsletter_email: string | null
          notes: string | null
          processed_at: string | null
          status: string | null
          submission_type: string
          user_agent: string | null
        }
        Insert: {
          brand_id?: string | null
          contact_email?: string | null
          contact_message?: string | null
          contact_name?: string | null
          contact_phone_number?: string | null
          contact_subject?: string | null
          created_at?: string | null
          domain: string
          id?: string
          ip_address?: unknown
          newsletter_email?: string | null
          notes?: string | null
          processed_at?: string | null
          status?: string | null
          submission_type: string
          user_agent?: string | null
        }
        Update: {
          brand_id?: string | null
          contact_email?: string | null
          contact_message?: string | null
          contact_name?: string | null
          contact_phone_number?: string | null
          contact_subject?: string | null
          created_at?: string | null
          domain?: string
          id?: string
          ip_address?: unknown
          newsletter_email?: string | null
          notes?: string | null
          processed_at?: string | null
          status?: string | null
          submission_type?: string
          user_agent?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "userwebsubmission_brand_id_fkey"
            columns: ["brand_id"]
            isOneToOne: false
            referencedRelation: "brands"
            referencedColumns: ["id"]
          },
        ]
      }
      variation_attributes: {
        Row: {
          created_at: string | null
          id: string
          name: string
          units: string | null
          updated_at: string | null
          value: string
          variation_id: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          name: string
          units?: string | null
          updated_at?: string | null
          value: string
          variation_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          name?: string
          units?: string | null
          updated_at?: string | null
          value?: string
          variation_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "variation_attributes_variation_id_fkey"
            columns: ["variation_id"]
            isOneToOne: false
            referencedRelation: "product_variations"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      electronics: {
        Row: {
          barcode: string | null
          base_price: number | null
          brand: string | null
          brand_id: string | null
          category_id: string | null
          cost_price: number | null
          created_at: string | null
          created_by: string | null
          description: string | null
          display_on_storefront: boolean | null
          electronics_type: string | null
          features: string[] | null
          id: string | null
          is_featured: boolean | null
          model: string | null
          name: string | null
          product_category: string | null
          product_images: Json | null
          product_name: string | null
          provider_id: string | null
          shipping_dimensions: string | null
          shipping_weight: number | null
          sku: string | null
          special_offer: string | null
          status: string | null
          tags: string[] | null
          updated_at: string | null
          video_url: string | null
        }
        Insert: {
          barcode?: string | null
          base_price?: number | null
          brand?: string | null
          brand_id?: string | null
          category_id?: string | null
          cost_price?: number | null
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          display_on_storefront?: boolean | null
          electronics_type?: string | null
          features?: string[] | null
          id?: string | null
          is_featured?: boolean | null
          model?: string | null
          name?: string | null
          product_category?: string | null
          product_images?: Json | null
          product_name?: string | null
          provider_id?: string | null
          shipping_dimensions?: string | null
          shipping_weight?: number | null
          sku?: string | null
          special_offer?: string | null
          status?: string | null
          tags?: string[] | null
          updated_at?: string | null
          video_url?: string | null
        }
        Update: {
          barcode?: string | null
          base_price?: number | null
          brand?: string | null
          brand_id?: string | null
          category_id?: string | null
          cost_price?: number | null
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          display_on_storefront?: boolean | null
          electronics_type?: string | null
          features?: string[] | null
          id?: string | null
          is_featured?: boolean | null
          model?: string | null
          name?: string | null
          product_category?: string | null
          product_images?: Json | null
          product_name?: string | null
          provider_id?: string | null
          shipping_dimensions?: string | null
          shipping_weight?: number | null
          sku?: string | null
          special_offer?: string | null
          status?: string | null
          tags?: string[] | null
          updated_at?: string | null
          video_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "products_brand_id_fkey"
            columns: ["brand_id"]
            isOneToOne: false
            referencedRelation: "brands"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "products_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "product_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "products_provider_id_fkey"
            columns: ["provider_id"]
            isOneToOne: false
            referencedRelation: "providers"
            referencedColumns: ["id"]
          },
        ]
      }
      order_analytics_view: {
        Row: {
          avg_order_value: number | null
          brand_id: string | null
          cancelled_orders: number | null
          categories_sold: string[] | null
          completed_orders: number | null
          order_date: string | null
          orders_with_discount: number | null
          paid_orders: number | null
          payment_methods_used: string[] | null
          total_discount_amount: number | null
          total_orders: number | null
          total_revenue: number | null
        }
        Relationships: [
          {
            foreignKeyName: "orders_brand_id_fkey"
            columns: ["brand_id"]
            isOneToOne: false
            referencedRelation: "brands"
            referencedColumns: ["id"]
          },
        ]
      }
      product_analytics_view: {
        Row: {
          avg_order_quantity: number | null
          brand_id: string | null
          category: string | null
          is_bestseller: boolean | null
          is_featured: boolean | null
          is_on_sale: boolean | null
          original_price: number | null
          price: number | null
          product_id: string | null
          product_name: string | null
          total_revenue: number | null
          total_sold: number | null
        }
        Relationships: [
          {
            foreignKeyName: "clothes_brand_id_fkey"
            columns: ["brand_id"]
            isOneToOne: false
            referencedRelation: "brands"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      calculate_total_quantity: { Args: { size_inv: Json }; Returns: number }
      create_payment_transaction: {
        Args: {
          p_amount_paid: number
          p_currency: string
          p_custom_form_data: Json
          p_customer_address: Json
          p_customer_email: string
          p_customer_name: string
          p_customer_phone: string
          p_payment_method: string
          p_secure_token: string
          p_tip_amount: number
          p_total_amount: number
        }
        Returns: Json
      }
      generate_domain_order_token: { Args: never; Returns: string }
      generate_payment_link_token: { Args: never; Returns: string }
      handle_transaction: { Args: { operation: string }; Returns: Json }
      update_payment_conversion: {
        Args: { p_payment_status: string; p_transaction_id: string }
        Returns: Json
      }
      update_payment_transaction_status: {
        Args: {
          p_custom_form_data?: Json
          p_paid_at?: string
          p_payment_intent_id?: string
          p_payment_status: string
          p_transaction_id: string
        }
        Returns: Json
      }
      update_stock_from_order: { Args: { p_order_id: string }; Returns: Json }
    }
    Enums: {
      invoice_status: "Pending" | "Due" | "Paid" | "Cancelled"
      tier_level_enum: "Blue" | "Silver" | "Sapphire" | "Diamond"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      invoice_status: ["Pending", "Due", "Paid", "Cancelled"],
      tier_level_enum: ["Blue", "Silver", "Sapphire", "Diamond"],
    },
  },
} as const

