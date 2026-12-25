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
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      cart_items: {
        Row: {
          cart_id: string
          created_at: string
          id: string
          quantity: number
          updated_at: string
          variant_id: string
        }
        ComputedFields: never
        Insert: {
          cart_id: string
          created_at?: string
          id?: string
          quantity: number
          updated_at?: string
          variant_id: string
        }
        Update: {
          cart_id?: string
          created_at?: string
          id?: string
          quantity?: number
          updated_at?: string
          variant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "cart_items_cart_id_fkey"
            columns: ["cart_id"]
            isOneToOne: false
            referencedRelation: "carts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cart_items_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "product_variants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cart_items_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "v_low_stock"
            referencedColumns: ["variant_id"]
          },
          {
            foreignKeyName: "cart_items_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "v_product_availability"
            referencedColumns: ["variant_id"]
          },
          {
            foreignKeyName: "cart_items_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "v_product_catalog"
            referencedColumns: ["variant_id"]
          },
        ]
      }
      carts: {
        Row: {
          created_at: string
          id: string
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "carts_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      categories: {
        Row: {
          created_at: string
          description: string | null
          id: string
          image_path: string | null
          is_active: boolean
          name: string
          parent_id: string | null
          slug: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          image_path?: string | null
          is_active?: boolean
          name: string
          parent_id?: string | null
          slug: string
          sort_order?: number
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          image_path?: string | null
          is_active?: boolean
          name?: string
          parent_id?: string | null
          slug?: string
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "categories_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "categories_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "v_sales_by_category"
            referencedColumns: ["category_id"]
          },
        ]
      }
      customer_addresses: {
        Row: {
          address_line: string
          city: string
          country_code: string
          created_at: string
          digital_address: string | null
          id: string
          is_default: boolean
          phone: string
          recipient_name: string
          region: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          address_line: string
          city: string
          country_code?: string
          created_at?: string
          digital_address?: string | null
          id?: string
          is_default?: boolean
          phone: string
          recipient_name: string
          region: string
          user_id: string
        }
        Update: {
          address_line?: string
          city?: string
          country_code?: string
          created_at?: string
          digital_address?: string | null
          id?: string
          is_default?: boolean
          phone?: string
          recipient_name?: string
          region?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "customer_addresses_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      inventory_movements: {
        Row: {
          created_at: string
          id: string
          idempotency_key: string
          movement_type: string
          performed_by: string | null
          quantity_delta: number
          reason: string | null
          reference_id: string | null
          variant_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          idempotency_key: string
          movement_type: string
          performed_by?: string | null
          quantity_delta: number
          reason?: string | null
          reference_id?: string | null
          variant_id: string
        }
        Update: {
          created_at?: string
          id?: string
          idempotency_key?: string
          movement_type?: string
          performed_by?: string | null
          quantity_delta?: number
          reason?: string | null
          reference_id?: string | null
          variant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "inventory_movements_performed_by_fkey"
            columns: ["performed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inventory_movements_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "product_variants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inventory_movements_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "v_low_stock"
            referencedColumns: ["variant_id"]
          },
          {
            foreignKeyName: "inventory_movements_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "v_product_availability"
            referencedColumns: ["variant_id"]
          },
          {
            foreignKeyName: "inventory_movements_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "v_product_catalog"
            referencedColumns: ["variant_id"]
          },
        ]
      }
      marketing_contacts: {
        Row: {
          email: string | null
          cart_summary: Json | null
          checkout_started_at: string | null
          consented_at: string
          created_at: string
          id: string
          last_contacted_at: string | null
          name: string | null
          phone: string | null
          source: string
          unsubscribed_at: string | null
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          email?: string | null
          cart_summary?: Json | null
          checkout_started_at?: string | null
          consented_at?: string
          created_at?: string
          id?: string
          last_contacted_at?: string | null
          name?: string | null
          phone?: string | null
          source: string
          unsubscribed_at?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          email?: string | null
          cart_summary?: Json | null
          checkout_started_at?: string | null
          consented_at?: string
          created_at?: string
          id?: string
          last_contacted_at?: string | null
          name?: string | null
          phone?: string | null
          source?: string
          unsubscribed_at?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Relationships: []
      }
      order_events: {
        Row: {
          created_at: string
          customer_visible: boolean
          description: string | null
          id: string
          order_id: string
          performed_by: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          customer_visible?: boolean
          description?: string | null
          id?: string
          order_id: string
          performed_by?: string | null
          status: string
        }
        Update: {
          created_at?: string
          customer_visible?: boolean
          description?: string | null
          id?: string
          order_id?: string
          performed_by?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "order_events_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_events_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "v_customer_history"
            referencedColumns: ["order_id"]
          },
          {
            foreignKeyName: "order_events_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "v_order_receipt"
            referencedColumns: ["order_id"]
          },
          {
            foreignKeyName: "order_events_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "v_order_tracking"
            referencedColumns: ["order_id"]
          },
          {
            foreignKeyName: "order_events_performed_by_fkey"
            columns: ["performed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      order_item_costs: {
        Row: { order_item_id: string; unit_cost_pesewas: number; recorded_at: string }
        Insert: { order_item_id: string; unit_cost_pesewas: number; recorded_at?: string }
        Update: { order_item_id?: string; unit_cost_pesewas?: number; recorded_at?: string }
        Relationships: []
      }
      order_items: {
        Row: {
          created_at: string
          id: string
          line_total_pesewas: number | null
          order_id: string
          product_name: string
          quantity: number
          sku: string
          unit_price_pesewas: number
          variant_id: string
          variant_name: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          line_total_pesewas?: never
          order_id: string
          product_name: string
          quantity: number
          sku: string
          unit_price_pesewas: number
          variant_id: string
          variant_name: string
        }
        Update: {
          created_at?: string
          id?: string
          line_total_pesewas?: never
          order_id?: string
          product_name?: string
          quantity?: number
          sku?: string
          unit_price_pesewas?: number
          variant_id?: string
          variant_name?: string
        }
        Relationships: [
          {
            foreignKeyName: "order_items_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "v_customer_history"
            referencedColumns: ["order_id"]
          },
          {
            foreignKeyName: "order_items_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "v_order_receipt"
            referencedColumns: ["order_id"]
          },
          {
            foreignKeyName: "order_items_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "v_order_tracking"
            referencedColumns: ["order_id"]
          },
          {
            foreignKeyName: "order_items_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "product_variants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "v_low_stock"
            referencedColumns: ["variant_id"]
          },
          {
            foreignKeyName: "order_items_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "v_product_availability"
            referencedColumns: ["variant_id"]
          },
          {
            foreignKeyName: "order_items_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "v_product_catalog"
            referencedColumns: ["variant_id"]
          },
        ]
      }
      orders: {
        Row: {
          cart_id: string | null
          carrier: string | null
          checkout_key: string
          created_at: string
          currency: string
          customer_note: string | null
          delivery_address: NonNullable<Json>
          delivery_fee_pesewas: number
          discount_pesewas: number
          id: string
          is_simulated: boolean
          order_number: number
          review_requested_at: string | null
          status: string
          subtotal_pesewas: number
          tax_pesewas: number
          recycling_fee_pesewas: number
          total_pesewas: number | null
          tracking_number: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          cart_id?: string | null
          carrier?: string | null
          checkout_key: string
          created_at?: string
          currency?: string
          customer_note?: string | null
          delivery_address: NonNullable<Json>
          delivery_fee_pesewas?: number
          discount_pesewas?: number
          id?: string
          is_simulated?: boolean
          order_number?: never
          review_requested_at?: string | null
          status?: string
          subtotal_pesewas: number
          tax_pesewas?: number
          recycling_fee_pesewas?: number
          total_pesewas?: never
          tracking_number?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          cart_id?: string | null
          carrier?: string | null
          checkout_key?: string
          created_at?: string
          currency?: string
          customer_note?: string | null
          delivery_address?: NonNullable<Json>
          delivery_fee_pesewas?: number
          discount_pesewas?: number
          id?: string
          is_simulated?: boolean
          order_number?: never
          review_requested_at?: string | null
          status?: string
          subtotal_pesewas?: number
          tax_pesewas?: number
          recycling_fee_pesewas?: number
          total_pesewas?: never
          tracking_number?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "orders_cart_id_fkey"
            columns: ["cart_id"]
            isOneToOne: true
            referencedRelation: "carts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      payment_transactions: {
        Row: {
          amount_pesewas: number
          confirmed_at: string | null
          created_at: string
          currency: string
          id: string
          idempotency_key: string
          order_id: string
          parent_transaction_id: string | null
          payment_method: string
          provider: string
          provider_reference: string | null
          status: string
          transaction_type: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount_pesewas: number
          confirmed_at?: string | null
          created_at?: string
          currency?: string
          id?: string
          idempotency_key: string
          order_id: string
          parent_transaction_id?: string | null
          payment_method: string
          provider: string
          provider_reference?: string | null
          status?: string
          transaction_type?: string
          updated_at?: string
        }
        Update: {
          amount_pesewas?: number
          confirmed_at?: string | null
          created_at?: string
          currency?: string
          id?: string
          idempotency_key?: string
          order_id?: string
          parent_transaction_id?: string | null
          payment_method?: string
          provider?: string
          provider_reference?: string | null
          status?: string
          transaction_type?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "payment_transactions_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payment_transactions_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "v_customer_history"
            referencedColumns: ["order_id"]
          },
          {
            foreignKeyName: "payment_transactions_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "v_order_receipt"
            referencedColumns: ["order_id"]
          },
          {
            foreignKeyName: "payment_transactions_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "v_order_tracking"
            referencedColumns: ["order_id"]
          },
          {
            foreignKeyName: "payment_transactions_parent_transaction_id_fkey"
            columns: ["parent_transaction_id"]
            isOneToOne: false
            referencedRelation: "payment_transactions"
            referencedColumns: ["id"]
          },
        ]
      }
      product_images: {
        Row: {
          alt_text: string | null
          source_url: string | null
          rights_confirmed_at: string | null
          rights_confirmed_by: string | null
          created_at: string
          id: string
          is_primary: boolean
          product_id: string
          sort_order: number
          storage_path: string
        }
        ComputedFields: never
        Insert: {
          alt_text?: string | null
          source_url?: string | null
          rights_confirmed_at?: string | null
          rights_confirmed_by?: string | null
          created_at?: string
          id?: string
          is_primary?: boolean
          product_id: string
          sort_order?: number
          storage_path: string
        }
        Update: {
          alt_text?: string | null
          source_url?: string | null
          rights_confirmed_at?: string | null
          rights_confirmed_by?: string | null
          created_at?: string
          id?: string
          is_primary?: boolean
          product_id?: string
          sort_order?: number
          storage_path?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_images_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "product_images_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "v_inventory_summary"
            referencedColumns: ["product_id"]
          },
          {
            foreignKeyName: "product_images_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "v_low_stock"
            referencedColumns: ["product_id"]
          },
          {
            foreignKeyName: "product_images_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "v_product_availability"
            referencedColumns: ["product_id"]
          },
          {
            foreignKeyName: "product_images_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "v_product_catalog"
            referencedColumns: ["product_id"]
          },
        ]
      }
      product_reviews: {
        Row: {
          author_name: string
          body: string
          created_at: string
          id: string
          is_example: boolean
          is_hidden: boolean
          product_id: string
          rating: number
          title: string
          updated_at: string
          user_id: string | null
          verified_purchase: boolean
        }
        ComputedFields: never
        Insert: {
          author_name: string
          body: string
          created_at?: string
          id?: string
          is_example?: boolean
          is_hidden?: boolean
          product_id: string
          rating: number
          title: string
          updated_at?: string
          user_id?: string | null
          verified_purchase?: boolean
        }
        Update: {
          author_name?: string
          body?: string
          created_at?: string
          id?: string
          is_example?: boolean
          is_hidden?: boolean
          product_id?: string
          rating?: number
          title?: string
          updated_at?: string
          user_id?: string | null
          verified_purchase?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "product_reviews_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "product_reviews_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "v_inventory_summary"
            referencedColumns: ["product_id"]
          },
          {
            foreignKeyName: "product_reviews_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "v_low_stock"
            referencedColumns: ["product_id"]
          },
          {
            foreignKeyName: "product_reviews_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "v_product_availability"
            referencedColumns: ["product_id"]
          },
          {
            foreignKeyName: "product_reviews_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "v_product_catalog"
            referencedColumns: ["product_id"]
          },
        ]
      }
      product_variants: {
        Row: {
          attributes: NonNullable<Json>
          barcode: string | null
          compare_at_price_pesewas: number | null
          created_at: string
          currency: string
          id: string
          is_active: boolean
          low_stock_threshold: number
          name: string
          price_pesewas: number
          product_id: string
          sku: string
          stock_quantity: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          attributes?: NonNullable<Json>
          barcode?: string | null
          compare_at_price_pesewas?: number | null
          created_at?: string
          currency?: string
          id?: string
          is_active?: boolean
          low_stock_threshold?: number
          name?: string
          price_pesewas: number
          product_id: string
          sku: string
          stock_quantity?: number
          updated_at?: string
        }
        Update: {
          attributes?: NonNullable<Json>
          barcode?: string | null
          compare_at_price_pesewas?: number | null
          created_at?: string
          currency?: string
          id?: string
          is_active?: boolean
          low_stock_threshold?: number
          name?: string
          price_pesewas?: number
          product_id?: string
          sku?: string
          stock_quantity?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_variants_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "product_variants_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "v_inventory_summary"
            referencedColumns: ["product_id"]
          },
          {
            foreignKeyName: "product_variants_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "v_low_stock"
            referencedColumns: ["product_id"]
          },
          {
            foreignKeyName: "product_variants_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "v_product_availability"
            referencedColumns: ["product_id"]
          },
          {
            foreignKeyName: "product_variants_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "v_product_catalog"
            referencedColumns: ["product_id"]
          },
        ]
      }
      variant_costs: {
        Row: { id: number; variant_id: string; unit_cost_pesewas: number; set_at: string; set_by: string | null }
        Insert: { id?: never; variant_id: string; unit_cost_pesewas: number; set_at?: string; set_by?: string | null }
        Update: { id?: never; variant_id?: string; unit_cost_pesewas?: number; set_at?: string; set_by?: string | null }
        Relationships: []
      }
      products: {
        Row: {
          brand: string | null
          category_id: string
          created_at: string
          description: string | null
          source_url: string | null
          key_features: string[]
          specifications: Json
          weight_grams: number | null
          package_length_mm: number | null
          package_width_mm: number | null
          package_height_mm: number | null
          id: string
          is_starter: boolean
          name: string
          slug: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          brand?: string | null
          category_id: string
          created_at?: string
          description?: string | null
          source_url?: string | null
          key_features?: string[]
          specifications?: Json
          weight_grams?: number | null
          package_length_mm?: number | null
          package_width_mm?: number | null
          package_height_mm?: number | null
          id?: string
          is_starter?: boolean
          name: string
          slug: string
          status?: string
          updated_at?: string
        }
        Update: {
          brand?: string | null
          category_id?: string
          created_at?: string
          description?: string | null
          source_url?: string | null
          key_features?: string[]
          specifications?: Json
          weight_grams?: number | null
          package_length_mm?: number | null
          package_width_mm?: number | null
          package_height_mm?: number | null
          id?: string
          is_starter?: boolean
          name?: string
          slug?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "products_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "products_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "v_sales_by_category"
            referencedColumns: ["category_id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          full_name: string
          id: string
          phone: string | null
          review_emails_opt_out_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          full_name?: string
          id: string
          phone?: string | null
          review_emails_opt_out_at?: string | null
        }
        Update: {
          created_at?: string
          full_name?: string
          id?: string
          phone?: string | null
          review_emails_opt_out_at?: string | null
        }
        Relationships: []
      }
      store_settings: {
        Row: {
          description: string | null
          is_public: boolean
          key: string
          updated_at: string
          value: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          description?: string | null
          is_public?: boolean
          key: string
          updated_at?: string
          value: NonNullable<Json>
        }
        Update: {
          description?: string | null
          is_public?: boolean
          key?: string
          updated_at?: string
          value?: NonNullable<Json>
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          role: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          role: string
          user_id: string
        }
        Update: {
          created_at?: string
          role?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_roles_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      v_ai_sales_metrics: {
        Row: {
          gross_collections_pesewas: number | null
          net_collections_pesewas: number | null
          paid_order_count: number | null
          refunds_pesewas: number | null
          rolling_7_day_collections_pesewas: number | null
          sales_date: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      v_business_overview: {
        Row: {
          active_products: number | null
          delivered_orders: number | null
          low_stock_variants: number | null
          net_collections_pesewas: number | null
          pending_orders: number | null
          purchasing_customers: number | null
          total_orders: number | null
        }
        ComputedFields: never
        Relationships: []
      }
      v_customer_history: {
        Row: {
          created_at: string | null
          currency: string | null
          order_id: string | null
          order_number: number | null
          status: string | null
          total_pesewas: number | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          currency?: string | null
          order_id?: string | null
          order_number?: number | null
          status?: string | null
          total_pesewas?: number | null
          user_id?: string | null
        }
        Update: {
          created_at?: string | null
          currency?: string | null
          order_id?: string | null
          order_number?: number | null
          status?: string | null
          total_pesewas?: number | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "orders_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      v_customer_insights: {
        Row: {
          average_order_value_pesewas: number | null
          delivered_order_value_pesewas: number | null
          delivered_orders: number | null
          first_order_at: string | null
          latest_order_at: string | null
          user_id: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "orders_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      v_daily_sales: {
        Row: {
          gross_collections_pesewas: number | null
          net_collections_pesewas: number | null
          paid_order_count: number | null
          refunds_pesewas: number | null
          sales_date: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      v_inventory_summary: {
        Row: {
          product_id: string | null
          product_name: string | null
          retail_stock_value_pesewas: number | null
          total_stock: number | null
          variant_count: number | null
        }
        ComputedFields: never
        Relationships: []
      }
      v_low_stock: {
        Row: {
          low_stock_threshold: number | null
          product_id: string | null
          product_name: string | null
          sku: string | null
          stock_quantity: number | null
          variant_id: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      v_monthly_sales: {
        Row: {
          gross_collections_pesewas: number | null
          net_collections_pesewas: number | null
          refunds_pesewas: number | null
          sales_month: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      v_order_receipt: {
        Row: {
          created_at: string | null
          currency: string | null
          delivery_address: Json | null
          delivery_fee_pesewas: number | null
          discount_pesewas: number | null
          line_total_pesewas: number | null
          order_id: string | null
          order_number: number | null
          product_name: string | null
          quantity: number | null
          sku: string | null
          status: string | null
          subtotal_pesewas: number | null
          tax_pesewas: number | null
          recycling_fee_pesewas: number | null
          total_pesewas: number | null
          unit_price_pesewas: number | null
          user_id: string | null
          variant_name: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "orders_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      v_order_tracking: {
        Row: {
          current_status: string | null
          description: string | null
          event_status: string | null
          event_time: string | null
          order_id: string | null
          order_number: number | null
          tracking_number: string | null
          user_id: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "orders_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      v_payment_summary: {
        Row: {
          net_paid_pesewas: number | null
          order_id: string | null
          paid_pesewas: number | null
          refunded_pesewas: number | null
          transaction_count: number | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "payment_transactions_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payment_transactions_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "v_customer_history"
            referencedColumns: ["order_id"]
          },
          {
            foreignKeyName: "payment_transactions_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "v_order_receipt"
            referencedColumns: ["order_id"]
          },
          {
            foreignKeyName: "payment_transactions_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "v_order_tracking"
            referencedColumns: ["order_id"]
          },
        ]
      }
      v_product_availability: {
        Row: {
          in_stock: boolean | null
          product_id: string | null
          sku: string | null
          variant_id: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      v_product_catalog: {
        Row: {
          attributes: Json | null
          brand: string | null
          category_name: string | null
          compare_at_price_pesewas: number | null
          currency: string | null
          description: string | null
          in_stock: boolean | null
          name: string | null
          price_pesewas: number | null
          primary_image: string | null
          product_id: string | null
          sku: string | null
          slug: string | null
          variant_id: string | null
          variant_name: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      v_product_ratings: {
        Row: {
          average_rating: number | null
          product_id: string | null
          review_count: number | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "product_reviews_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "product_reviews_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "v_inventory_summary"
            referencedColumns: ["product_id"]
          },
          {
            foreignKeyName: "product_reviews_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "v_low_stock"
            referencedColumns: ["product_id"]
          },
          {
            foreignKeyName: "product_reviews_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "v_product_availability"
            referencedColumns: ["product_id"]
          },
          {
            foreignKeyName: "product_reviews_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "v_product_catalog"
            referencedColumns: ["product_id"]
          },
        ]
      }
      v_sales_by_category: {
        Row: {
          category_id: string | null
          category_name: string | null
          delivered_merchandise_value_pesewas: number | null
          units_sold: number | null
        }
        ComputedFields: never
        Relationships: []
      }
      v_top_selling_products: {
        Row: {
          delivered_merchandise_value_pesewas: number | null
          product_id: string | null
          product_name: string | null
          units_sold: number | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "product_variants_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "product_variants_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "v_inventory_summary"
            referencedColumns: ["product_id"]
          },
          {
            foreignKeyName: "product_variants_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "v_low_stock"
            referencedColumns: ["product_id"]
          },
          {
            foreignKeyName: "product_variants_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "v_product_availability"
            referencedColumns: ["product_id"]
          },
          {
            foreignKeyName: "product_variants_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "v_product_catalog"
            referencedColumns: ["product_id"]
          },
        ]
      }
    }
    Functions: {
      adjust_inventory: {
        Args: {
          p_idempotency_key: string
          p_movement_type: string
          p_quantity_delta: number
          p_reason: string
          p_variant_id: string
        }
        Returns: string
      }
      admin_fulfil_order: {
        Args: { p_carrier?: string; p_order_id: string; p_status: string; p_tracking?: string }
        Returns: string
      }
      admin_note_order: {
        Args: { p_note: string; p_order_id: string }
        Returns: undefined
      }
      admin_refund_order: {
        Args: { p_order_id: string; p_reason: string; p_restock?: boolean }
        Returns: number
      }
      accept_admin_invite: { Args: { p_secret: string }; Returns: string }
      admin_invite_info: {
        Args: { p_secret: string }
        Returns: { email: string; role: string; status: string }[]
      }
      admin_invites_open: {
        Args: Record<PropertyKey, never>
        Returns: { created_at: string; email: string; expires_at: string; id: string; role: string }[]
      }
      admin_team: {
        Args: Record<PropertyKey, never>
        Returns: { added_at: string; email: string; full_name: string; role: string; user_id: string }[]
      }
      admin_team_history: {
        Args: { p_limit?: number; p_user_id?: string | null }
        Returns: { action: string; actor_email: string | null; id: number; occurred_at: string; previous_role: string | null; role: string | null; subject_email: string | null; subject_user_id: string | null }[]
      }
      admin_sales_period: {
        Args: { p_from: string; p_to: string }
        Returns: { gross_collections_pesewas: number; refunds_pesewas: number; net_collections_pesewas: number; paid_orders: number; average_order_value_pesewas: number; customers_who_bought: number; new_customers: number; returning_customers: number; items_sold: number }[]
      }
      admin_product_sales: {
        Args: { p_from: string; p_to: string }
        Returns: { product_id: string | null; product_name: string; units_sold: number; merchandise_value_pesewas: number }[]
      }
      admin_category_sales: {
        Args: { p_from: string; p_to: string }
        Returns: { category_id: string | null; category_name: string | null; units_sold: number; merchandise_value_pesewas: number }[]
      }
      admin_sales_by_state: {
        Args: { p_from: string; p_to: string }
        Returns: { state: string | null; paid_orders: number; order_value_pesewas: number }[]
      }
      admin_fulfilment_stats: {
        Args: { p_from: string; p_to: string }
        Returns: { paid_orders: number; confirmed: number; processing: number; shipped: number; delivered: number; cancelled: number; avg_hours_to_ship: number | null; avg_hours_to_deliver: number | null }[]
      }
      admin_customer_sales: {
        Args: { p_from: string; p_to: string; p_limit?: number }
        Returns: { user_id: string; paid_orders: number; order_value_pesewas: number | null; first_order_at: string; is_new: boolean }[]
      }
      admin_profit_period: {
        Args: { p_from: string; p_to: string }
        Returns: { merchandise_pesewas: number; costed_merchandise_pesewas: number; cost_pesewas: number; gross_profit_pesewas: number; lines: number; costed_lines: number }[]
      }
      admin_product_profit: {
        Args: { p_from: string; p_to: string; p_limit?: number }
        Returns: { product_id: string | null; product_name: string; units_sold: number; merchandise_pesewas: number; cost_pesewas: number; gross_profit_pesewas: number }[]
      }
      cancel_my_order: { Args: { p_order_id: string }; Returns: undefined }
      create_admin_invite: { Args: { p_email: string; p_role: string }; Returns: string }
      espr_unsubscribe_marketing: { Args: { p_contact_id: string }; Returns: boolean }
      espr_attach_stripe_intent: {
        Args: { p_intent_id: string; p_order_id: string }
        Returns: undefined
      }
      espr_cancel_paid_order: {
        Args: { p_order_id: string; p_refund_id: string; p_user_id: string }
        Returns: undefined
      }
      espr_claim_review_request: {
        Args: { p_order_id: string }
        Returns: boolean
      }
      espr_confirm_stripe_payment: {
        Args: { p_amount: number; p_currency: string; p_intent_id: string }
        Returns: string
      }
      espr_expire_unpaid_orders: {
        Args: { p_older_than: string }
        Returns: {
          intent_id: string
          order_id: string
        }[]
      }
      espr_opt_out_review_emails: {
        Args: { p_user_id: string }
        Returns: undefined
      }
      espr_place_stripe_order: {
        Args: {
          p_address: Json
          p_checkout_key: string
          p_items: Json
          p_test_mode: boolean
          p_user_id: string
        }
        Returns: {
          currency: string
          intent_id: string
          order_id: string
          order_number: number
          provider: string
          status: string
          total: number
        }[]
      }
      espr_record_stripe_refund: {
        Args: { p_order_id: string; p_refund_id: string }
        Returns: undefined
      }
      espr_release_review_request: {
        Args: { p_order_id: string }
        Returns: undefined
      }
      espr_review_requests_due: {
        Args: { p_limit: number; p_max_age: string; p_min_age: string }
        Returns: {
          delivered_at: string
          email: string
          full_name: string
          items: Json
          order_id: string
          order_number: string
          user_id: string
        }[]
      }
      place_order: {
        Args: {
          p_address: Json
          p_checkout_key: string
          p_items: Json
          p_payment_method: string
        }
        Returns: string
      }
      progress_my_orders: { Args: Record<PropertyKey, never>; Returns: number }
      quote_order: { Args: { p_address: Json; p_items: Json }; Returns: Json }
      revoke_admin_invite: { Args: { p_id: string }; Returns: undefined }
      remove_admin: { Args: { p_user_id: string }; Returns: undefined }
      remove_starter_data: { Args: Record<PropertyKey, never>; Returns: Json }
      save_email_consent: {
        Args: { p_cart: Json; p_email: string; p_name: string; p_source: string; p_subscribe: boolean }
        Returns: undefined
      }
      save_marketing_consent: {
        Args: {
          p_cart: Json
          p_name: string
          p_phone: string
          p_source: string
          p_subscribe: boolean
        }
        Returns: undefined
      }
      set_admin_role: { Args: { p_email: string; p_role: string }; Returns: string }
    }
    Enums: {
      [_ in never]: never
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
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
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const

