import type { SupabaseClient } from "@supabase/supabase-js"
import type { Database } from "./database.generated"

export interface Category {
  id: string
  name: string
  slug: string
  created_at: string
  image_url: string | null
}

export interface Product {
  id: string
  sku: string | null
  description: string | null
  category_id: string | null
  name: string
  brand: string | null
  unit_measure: string | null
  location: string | null
  stock: number
  min_stock: number
  price: number
  image_urls: string[]
  is_active: boolean
  created_at: string
  category?: Category
  slug: string
}

export type OrderStatus = "pendiente" | "completado" | "cancelado"

export interface OrderItemRow {
  id: string
  qty: number
}

export interface Order {
  id: string
  customer_name: string
  customer_phone: string
  customer_address: string | null
  ruc: string | null
  company_name: string | null
  total_amount: number
  items: OrderItemRow[]
  status: OrderStatus
  created_at: string
}

export type { Database, Json } from "./database.generated"

export type TypedSupabaseClient = SupabaseClient<Database>
