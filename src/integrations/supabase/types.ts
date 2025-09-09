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
    PostgrestVersion: "13.0.4"
  }
  public: {
    Tables: {
      beneficiaries: {
        Row: {
          created_at: string | null
          eligibility_verified: boolean | null
          family_size: number
          id: string
          income_category: string | null
          monthly_quota: Json | null
          preferred_center_id: string | null
          ration_card_number: string
          user_id: string | null
        }
        Insert: {
          created_at?: string | null
          eligibility_verified?: boolean | null
          family_size: number
          id?: string
          income_category?: string | null
          monthly_quota?: Json | null
          preferred_center_id?: string | null
          ration_card_number: string
          user_id?: string | null
        }
        Update: {
          created_at?: string | null
          eligibility_verified?: boolean | null
          family_size?: number
          id?: string
          income_category?: string | null
          monthly_quota?: Json | null
          preferred_center_id?: string | null
          ration_card_number?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "beneficiaries_preferred_center_id_fkey"
            columns: ["preferred_center_id"]
            isOneToOne: false
            referencedRelation: "distribution_centers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "beneficiaries_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      distribution_centers: {
        Row: {
          address: string
          capacity: number | null
          contact_phone: string | null
          created_at: string | null
          id: string
          is_active: boolean | null
          latitude: number | null
          longitude: number | null
          manager_id: string | null
          name: string
          operating_hours: string | null
        }
        Insert: {
          address: string
          capacity?: number | null
          contact_phone?: string | null
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          latitude?: number | null
          longitude?: number | null
          manager_id?: string | null
          name: string
          operating_hours?: string | null
        }
        Update: {
          address?: string
          capacity?: number | null
          contact_phone?: string | null
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          latitude?: number | null
          longitude?: number | null
          manager_id?: string | null
          name?: string
          operating_hours?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "distribution_centers_manager_id_fkey"
            columns: ["manager_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      distributions: {
        Row: {
          allocation_id: string | null
          completed_at: string | null
          created_at: string | null
          distribution_status:
            | Database["public"]["Enums"]["distribution_status"]
            | null
          distributor_id: string | null
          id: string
          items_distributed: Json
          notes: string | null
          total_amount: number | null
        }
        Insert: {
          allocation_id?: string | null
          completed_at?: string | null
          created_at?: string | null
          distribution_status?:
            | Database["public"]["Enums"]["distribution_status"]
            | null
          distributor_id?: string | null
          id?: string
          items_distributed: Json
          notes?: string | null
          total_amount?: number | null
        }
        Update: {
          allocation_id?: string | null
          completed_at?: string | null
          created_at?: string | null
          distribution_status?:
            | Database["public"]["Enums"]["distribution_status"]
            | null
          distributor_id?: string | null
          id?: string
          items_distributed?: Json
          notes?: string | null
          total_amount?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "distributions_allocation_id_fkey"
            columns: ["allocation_id"]
            isOneToOne: false
            referencedRelation: "slot_allocations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "distributions_distributor_id_fkey"
            columns: ["distributor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      inventory: {
        Row: {
          batch_number: string | null
          center_id: string | null
          current_stock: number
          expiry_date: string | null
          id: string
          item_id: string | null
          last_restocked_at: string | null
          maximum_capacity: number | null
          minimum_threshold: number | null
          supplier_info: Json | null
          updated_at: string | null
        }
        Insert: {
          batch_number?: string | null
          center_id?: string | null
          current_stock?: number
          expiry_date?: string | null
          id?: string
          item_id?: string | null
          last_restocked_at?: string | null
          maximum_capacity?: number | null
          minimum_threshold?: number | null
          supplier_info?: Json | null
          updated_at?: string | null
        }
        Update: {
          batch_number?: string | null
          center_id?: string | null
          current_stock?: number
          expiry_date?: string | null
          id?: string
          item_id?: string | null
          last_restocked_at?: string | null
          maximum_capacity?: number | null
          minimum_threshold?: number | null
          supplier_info?: Json | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "inventory_center_id_fkey"
            columns: ["center_id"]
            isOneToOne: false
            referencedRelation: "distribution_centers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inventory_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "ration_items"
            referencedColumns: ["id"]
          },
        ]
      }
      iot_sensors: {
        Row: {
          calibration_data: Json | null
          center_id: string | null
          created_at: string | null
          id: string
          is_active: boolean | null
          last_reading: Json | null
          last_reading_at: string | null
          location_description: string | null
          sensor_id: string
          sensor_type: string
        }
        Insert: {
          calibration_data?: Json | null
          center_id?: string | null
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          last_reading?: Json | null
          last_reading_at?: string | null
          location_description?: string | null
          sensor_id: string
          sensor_type: string
        }
        Update: {
          calibration_data?: Json | null
          center_id?: string | null
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          last_reading?: Json | null
          last_reading_at?: string | null
          location_description?: string | null
          sensor_id?: string
          sensor_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "iot_sensors_center_id_fkey"
            columns: ["center_id"]
            isOneToOne: false
            referencedRelation: "distribution_centers"
            referencedColumns: ["id"]
          },
        ]
      }
      ngos: {
        Row: {
          address: string
          capacity_per_month: number | null
          contact_person: string
          created_at: string | null
          email: string
          id: string
          name: string
          phone: string
          registration_number: string | null
          specialization: string[] | null
          verification_status: boolean | null
        }
        Insert: {
          address: string
          capacity_per_month?: number | null
          contact_person: string
          created_at?: string | null
          email: string
          id?: string
          name: string
          phone: string
          registration_number?: string | null
          specialization?: string[] | null
          verification_status?: boolean | null
        }
        Update: {
          address?: string
          capacity_per_month?: number | null
          contact_person?: string
          created_at?: string | null
          email?: string
          id?: string
          name?: string
          phone?: string
          registration_number?: string | null
          specialization?: string[] | null
          verification_status?: boolean | null
        }
        Relationships: []
      }
      profiles: {
        Row: {
          address: string | null
          created_at: string | null
          email: string
          full_name: string
          id: string
          phone: string | null
          role: Database["public"]["Enums"]["user_role"]
          updated_at: string | null
        }
        Insert: {
          address?: string | null
          created_at?: string | null
          email: string
          full_name: string
          id: string
          phone?: string | null
          role?: Database["public"]["Enums"]["user_role"]
          updated_at?: string | null
        }
        Update: {
          address?: string | null
          created_at?: string | null
          email?: string
          full_name?: string
          id?: string
          phone?: string | null
          role?: Database["public"]["Enums"]["user_role"]
          updated_at?: string | null
        }
        Relationships: []
      }
      ration_items: {
        Row: {
          category: Database["public"]["Enums"]["ration_category"]
          created_at: string | null
          description: string | null
          id: string
          is_active: boolean | null
          name: string
          nutritional_info: Json | null
          price_per_unit: number | null
          unit: string
        }
        Insert: {
          category: Database["public"]["Enums"]["ration_category"]
          created_at?: string | null
          description?: string | null
          id?: string
          is_active?: boolean | null
          name: string
          nutritional_info?: Json | null
          price_per_unit?: number | null
          unit: string
        }
        Update: {
          category?: Database["public"]["Enums"]["ration_category"]
          created_at?: string | null
          description?: string | null
          id?: string
          is_active?: boolean | null
          name?: string
          nutritional_info?: Json | null
          price_per_unit?: number | null
          unit?: string
        }
        Relationships: []
      }
      slot_allocations: {
        Row: {
          allocation_date: string
          beneficiary_id: string | null
          center_id: string | null
          collected_at: string | null
          confirmed_at: string | null
          created_at: string | null
          created_by: string | null
          estimated_duration: number | null
          id: string
          priority_score: number | null
          status: Database["public"]["Enums"]["allocation_status"] | null
          time_slot: string
        }
        Insert: {
          allocation_date: string
          beneficiary_id?: string | null
          center_id?: string | null
          collected_at?: string | null
          confirmed_at?: string | null
          created_at?: string | null
          created_by?: string | null
          estimated_duration?: number | null
          id?: string
          priority_score?: number | null
          status?: Database["public"]["Enums"]["allocation_status"] | null
          time_slot: string
        }
        Update: {
          allocation_date?: string
          beneficiary_id?: string | null
          center_id?: string | null
          collected_at?: string | null
          confirmed_at?: string | null
          created_at?: string | null
          created_by?: string | null
          estimated_duration?: number | null
          id?: string
          priority_score?: number | null
          status?: Database["public"]["Enums"]["allocation_status"] | null
          time_slot?: string
        }
        Relationships: [
          {
            foreignKeyName: "slot_allocations_beneficiary_id_fkey"
            columns: ["beneficiary_id"]
            isOneToOne: false
            referencedRelation: "beneficiaries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "slot_allocations_center_id_fkey"
            columns: ["center_id"]
            isOneToOne: false
            referencedRelation: "distribution_centers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "slot_allocations_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      surplus_redistributions: {
        Row: {
          center_id: string | null
          completed_at: string | null
          created_at: string | null
          id: string
          items: Json
          ngo_id: string | null
          pickup_notes: string | null
          scheduled_pickup_date: string | null
          status: string | null
        }
        Insert: {
          center_id?: string | null
          completed_at?: string | null
          created_at?: string | null
          id?: string
          items: Json
          ngo_id?: string | null
          pickup_notes?: string | null
          scheduled_pickup_date?: string | null
          status?: string | null
        }
        Update: {
          center_id?: string | null
          completed_at?: string | null
          created_at?: string | null
          id?: string
          items?: Json
          ngo_id?: string | null
          pickup_notes?: string | null
          scheduled_pickup_date?: string | null
          status?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "surplus_redistributions_center_id_fkey"
            columns: ["center_id"]
            isOneToOne: false
            referencedRelation: "distribution_centers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "surplus_redistributions_ngo_id_fkey"
            columns: ["ngo_id"]
            isOneToOne: false
            referencedRelation: "ngos"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      allocation_status: "allocated" | "confirmed" | "collected" | "missed"
      distribution_status: "pending" | "in_progress" | "completed" | "cancelled"
      ration_category: "grain" | "oil" | "sugar" | "pulses" | "other"
      user_role: "admin" | "distributor" | "beneficiary"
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
      allocation_status: ["allocated", "confirmed", "collected", "missed"],
      distribution_status: ["pending", "in_progress", "completed", "cancelled"],
      ration_category: ["grain", "oil", "sugar", "pulses", "other"],
      user_role: ["admin", "distributor", "beneficiary"],
    },
  },
} as const
