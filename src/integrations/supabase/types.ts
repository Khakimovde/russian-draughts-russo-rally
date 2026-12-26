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
    PostgrestVersion: "17.2"
  }
  public: {
    Tables: {
      app_settings: {
        Row: {
          bot_texts: NonNullable<Json>
          channel: string
          id: number
          limit_bronze: number
          limit_gold: number
          limit_none: number
          limit_silver: number
          min_withdraw_som: number
          play_bronze: number
          play_gold: number
          play_none: number
          play_silver: number
          referral_bonus: number
          som_per_1000_coins: number
          start_coins: number
          webapp_url: string
          win_reward: number
        }
        ComputedFields: never
        Insert: {
          bot_texts?: NonNullable<Json>
          channel?: string
          id?: number
          limit_bronze?: number
          limit_gold?: number
          limit_none?: number
          limit_silver?: number
          min_withdraw_som?: number
          play_bronze?: number
          play_gold?: number
          play_none?: number
          play_silver?: number
          referral_bonus?: number
          som_per_1000_coins?: number
          start_coins?: number
          webapp_url?: string
          win_reward?: number
        }
        Update: {
          bot_texts?: NonNullable<Json>
          channel?: string
          id?: number
          limit_bronze?: number
          limit_gold?: number
          limit_none?: number
          limit_silver?: number
          min_withdraw_som?: number
          play_bronze?: number
          play_gold?: number
          play_none?: number
          play_silver?: number
          referral_bonus?: number
          som_per_1000_coins?: number
          start_coins?: number
          webapp_url?: string
          win_reward?: number
        }
        Relationships: []
      }
      game_players: {
        Row: {
          coins: number
          difficulty: string
          games: number
          last_spin: string | null
          name: string
          user_id: string
          vip: string
          wins: number
        }
        ComputedFields: never
        Insert: {
          coins?: number
          difficulty?: string
          games?: number
          last_spin?: string | null
          name?: string
          user_id: string
          vip?: string
          wins?: number
        }
        Update: {
          coins?: number
          difficulty?: string
          games?: number
          last_spin?: string | null
          name?: string
          user_id?: string
          vip?: string
          wins?: number
        }
        Relationships: []
      }
      tg_admins: {
        Row: {
          telegram_id: number
        }
        ComputedFields: never
        Insert: {
          telegram_id: number
        }
        Update: {
          telegram_id?: number
        }
        Relationships: []
      }
      tg_users: {
        Row: {
          coins: number
          created_at: string
          difficulty: string
          first_name: string
          game_open: boolean
          games: number
          gift_som: number | null
          last_name: string
          last_result_at: string | null
          last_spin: string | null
          phone: string | null
          photo_url: string | null
          plays_count: number
          plays_day: string | null
          referral_paid: boolean
          referred_by: number | null
          subscribed: boolean
          telegram_id: number
          username: string | null
          vip: string
          vip_until: string | null
          wins: number
        }
        ComputedFields: never
        Insert: {
          coins?: number
          created_at?: string
          difficulty?: string
          first_name?: string
          game_open?: boolean
          games?: number
          gift_som?: number | null
          last_name?: string
          last_result_at?: string | null
          last_spin?: string | null
          phone?: string | null
          photo_url?: string | null
          plays_count?: number
          plays_day?: string | null
          referral_paid?: boolean
          referred_by?: number | null
          subscribed?: boolean
          telegram_id: number
          username?: string | null
          vip?: string
          vip_until?: string | null
          wins?: number
        }
        Update: {
          coins?: number
          created_at?: string
          difficulty?: string
          first_name?: string
          game_open?: boolean
          games?: number
          gift_som?: number | null
          last_name?: string
          last_result_at?: string | null
          last_spin?: string | null
          phone?: string | null
          photo_url?: string | null
          plays_count?: number
          plays_day?: string | null
          referral_paid?: boolean
          referred_by?: number | null
          subscribed?: boolean
          telegram_id?: number
          username?: string | null
          vip?: string
          vip_until?: string | null
          wins?: number
        }
        Relationships: []
      }
      withdrawals: {
        Row: {
          card: string
          coins: number
          created_at: string
          id: string
          processed_at: string | null
          som: number
          status: string
          telegram_id: number
        }
        ComputedFields: never
        Insert: {
          card: string
          coins: number
          created_at?: string
          id?: string
          processed_at?: string | null
          som: number
          status?: string
          telegram_id: number
        }
        Update: {
          card?: string
          coins?: number
          created_at?: string
          id?: string
          processed_at?: string | null
          som?: number
          status?: string
          telegram_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "withdrawals_telegram_id_fkey"
            columns: ["telegram_id"]
            isOneToOne: false
            referencedRelation: "tg_users"
            referencedColumns: ["telegram_id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      spin_daily: { Args: Record<PropertyKey, never>; Returns: number }
      tg_game_result: { Args: { _id: number; _won: boolean }; Returns: number }
      tg_game_start: { Args: { _id: number }; Returns: number }
      tg_referral_pay: { Args: { _id: number }; Returns: number }
      tg_spin: { Args: { _id: number }; Returns: number }
      tg_week_limit: { Args: { _vip: string }; Returns: number }
      tg_week_start: { Args: Record<PropertyKey, never>; Returns: string }
      tg_week_used: { Args: { _id: number }; Returns: number }
      tg_withdraw: {
        Args: { _card: string; _coins: number; _id: number }
        Returns: string
      }
      tg_withdraw_process: {
        Args: { _approve: boolean; _wid: string }
        Returns: undefined
      }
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
