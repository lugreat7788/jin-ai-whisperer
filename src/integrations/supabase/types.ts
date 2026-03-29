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
    PostgrestVersion: "14.4"
  }
  public: {
    Tables: {
      conversations: {
        Row: {
          created_at: string
          id: string
          title: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          title?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      import_logs: {
        Row: {
          article_date: string | null
          article_title: string | null
          changes: Json | null
          created_at: string
          id: string
          import_type: string
          is_undone: boolean | null
          source_filename: string | null
          stats_conflict: number | null
          stats_new: number | null
          stats_skipped: number | null
          stats_updated: number | null
          undo_at: string | null
          user_id: string
        }
        Insert: {
          article_date?: string | null
          article_title?: string | null
          changes?: Json | null
          created_at?: string
          id?: string
          import_type?: string
          is_undone?: boolean | null
          source_filename?: string | null
          stats_conflict?: number | null
          stats_new?: number | null
          stats_skipped?: number | null
          stats_updated?: number | null
          undo_at?: string | null
          user_id: string
        }
        Update: {
          article_date?: string | null
          article_title?: string | null
          changes?: Json | null
          created_at?: string
          id?: string
          import_type?: string
          is_undone?: boolean | null
          source_filename?: string | null
          stats_conflict?: number | null
          stats_new?: number | null
          stats_skipped?: number | null
          stats_updated?: number | null
          undo_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      messages: {
        Row: {
          content: string
          conversation_id: string
          created_at: string
          id: string
          role: string
        }
        Insert: {
          content: string
          conversation_id: string
          created_at?: string
          id?: string
          role: string
        }
        Update: {
          content?: string
          conversation_id?: string
          created_at?: string
          id?: string
          role?: string
        }
        Relationships: [
          {
            foreignKeyName: "messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      parsed_notes: {
        Row: {
          created_at: string
          id: string
          parsed_json: Json | null
          parsed_markdown: string
          source_filename: string | null
          title: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          parsed_json?: Json | null
          parsed_markdown: string
          source_filename?: string | null
          title?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          parsed_json?: Json | null
          parsed_markdown?: string
          source_filename?: string | null
          title?: string
          user_id?: string
        }
        Relationships: []
      }
      parsed_orders: {
        Row: {
          created_at: string
          id: string
          note_id: string
          notes: string | null
          order_id: string
          side: string
          status: string
          symbol: string
          trigger_price: number
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          note_id: string
          notes?: string | null
          order_id: string
          side: string
          status?: string
          symbol: string
          trigger_price: number
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          note_id?: string
          notes?: string | null
          order_id?: string
          side?: string
          status?: string
          symbol?: string
          trigger_price?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "parsed_orders_note_id_fkey"
            columns: ["note_id"]
            isOneToOne: false
            referencedRelation: "parsed_notes"
            referencedColumns: ["id"]
          },
        ]
      }
      portfolio_holdings: {
        Row: {
          account_name: string
          account_type: string
          buy_nodes: Json | null
          category: string | null
          confidence_level: string | null
          cost_basis: string | null
          cost_history: Json | null
          cost_status: string | null
          created_at: string | null
          data_type: string | null
          holding_logic: string | null
          id: string
          is_negative_cost: boolean | null
          manual_note: string | null
          manual_override: boolean | null
          name: string
          notes: string | null
          position_pct_range: Json | null
          sell_nodes: Json | null
          source_article_index: number | null
          source_date: string | null
          source_text: string | null
          status: string | null
          ticker: string
          updated_at: string | null
          user_id: string
          weight_pct: number | null
          weight_range: string | null
        }
        Insert: {
          account_name: string
          account_type: string
          buy_nodes?: Json | null
          category?: string | null
          confidence_level?: string | null
          cost_basis?: string | null
          cost_history?: Json | null
          cost_status?: string | null
          created_at?: string | null
          data_type?: string | null
          holding_logic?: string | null
          id?: string
          is_negative_cost?: boolean | null
          manual_note?: string | null
          manual_override?: boolean | null
          name: string
          notes?: string | null
          position_pct_range?: Json | null
          sell_nodes?: Json | null
          source_article_index?: number | null
          source_date?: string | null
          source_text?: string | null
          status?: string | null
          ticker: string
          updated_at?: string | null
          user_id: string
          weight_pct?: number | null
          weight_range?: string | null
        }
        Update: {
          account_name?: string
          account_type?: string
          buy_nodes?: Json | null
          category?: string | null
          confidence_level?: string | null
          cost_basis?: string | null
          cost_history?: Json | null
          cost_status?: string | null
          created_at?: string | null
          data_type?: string | null
          holding_logic?: string | null
          id?: string
          is_negative_cost?: boolean | null
          manual_note?: string | null
          manual_override?: boolean | null
          name?: string
          notes?: string | null
          position_pct_range?: Json | null
          sell_nodes?: Json | null
          source_article_index?: number | null
          source_date?: string | null
          source_text?: string | null
          status?: string | null
          ticker?: string
          updated_at?: string | null
          user_id?: string
          weight_pct?: number | null
          weight_range?: string | null
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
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
    Enums: {},
  },
} as const
