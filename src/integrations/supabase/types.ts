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
    PostgrestVersion: "14.1"
  }
  public: {
    Tables: {
      faction_wins: {
        Row: {
          created_at: string
          faction: string
          id: string
          updated_at: string
          wins: number
        }
        Insert: {
          created_at?: string
          faction: string
          id?: string
          updated_at?: string
          wins?: number
        }
        Update: {
          created_at?: string
          faction?: string
          id?: string
          updated_at?: string
          wins?: number
        }
        Relationships: []
      }
      feature_flags: {
        Row: {
          enabled: boolean
          key: string
          updated_at: string
        }
        Insert: {
          enabled?: boolean
          key: string
          updated_at?: string
        }
        Update: {
          enabled?: boolean
          key?: string
          updated_at?: string
        }
        Relationships: []
      }
      game_rooms: {
        Row: {
          code: string
          created_at: string
          id: string
          player1_faction: string | null
          player1_id: string
          player1_name: string
          player2_faction: string | null
          player2_id: string | null
          player2_name: string | null
          status: string
          updated_at: string
        }
        Insert: {
          code: string
          created_at?: string
          id?: string
          player1_faction?: string | null
          player1_id: string
          player1_name: string
          player2_faction?: string | null
          player2_id?: string | null
          player2_name?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          code?: string
          created_at?: string
          id?: string
          player1_faction?: string | null
          player1_id?: string
          player1_name?: string
          player2_faction?: string | null
          player2_id?: string | null
          player2_name?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      game_states: {
        Row: {
          id: string
          room_id: string
          state: Json
          updated_at: string
        }
        Insert: {
          id?: string
          room_id: string
          state: Json
          updated_at?: string
        }
        Update: {
          id?: string
          room_id?: string
          state?: Json
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "game_states_room_id_fkey"
            columns: ["room_id"]
            isOneToOne: true
            referencedRelation: "game_rooms"
            referencedColumns: ["id"]
          },
        ]
      }
      match_card_plays: {
        Row: {
          card_id: number
          card_name: string
          created_at: string
          id: string
          match_id: string
          opp_tower_after: number | null
          opp_tower_before: number | null
          opp_wall_after: number | null
          opp_wall_before: number | null
          play_index: number
          player_faction: string | null
          player_name: string | null
          player_number: number | null
          player_won: boolean
          self_tower_after: number | null
          self_tower_before: number | null
          self_wall_after: number | null
          self_wall_before: number | null
          turn: number
        }
        Insert: {
          card_id: number
          card_name: string
          created_at?: string
          id?: string
          match_id: string
          opp_tower_after?: number | null
          opp_tower_before?: number | null
          opp_wall_after?: number | null
          opp_wall_before?: number | null
          play_index: number
          player_faction?: string | null
          player_name?: string | null
          player_number?: number | null
          player_won?: boolean
          self_tower_after?: number | null
          self_tower_before?: number | null
          self_wall_after?: number | null
          self_wall_before?: number | null
          turn: number
        }
        Update: {
          card_id?: number
          card_name?: string
          created_at?: string
          id?: string
          match_id?: string
          opp_tower_after?: number | null
          opp_tower_before?: number | null
          opp_wall_after?: number | null
          opp_wall_before?: number | null
          play_index?: number
          player_faction?: string | null
          player_name?: string | null
          player_number?: number | null
          player_won?: boolean
          self_tower_after?: number | null
          self_tower_before?: number | null
          self_wall_after?: number | null
          self_wall_before?: number | null
          turn?: number
        }
        Relationships: [
          {
            foreignKeyName: "match_card_plays_match_id_fkey"
            columns: ["match_id"]
            isOneToOne: false
            referencedRelation: "match_logs"
            referencedColumns: ["id"]
          },
        ]
      }
      match_logs: {
        Row: {
          ai_difficulty: string | null
          created_at: string
          factions_enabled: boolean
          game_key: string
          id: string
          leaders_enabled: boolean
          mode: string
          player1_faction: string | null
          player1_name: string | null
          player2_faction: string | null
          player2_name: string | null
          room_code: string | null
          turns: number | null
          win_condition: string | null
          winner: number | null
        }
        Insert: {
          ai_difficulty?: string | null
          created_at?: string
          factions_enabled?: boolean
          game_key: string
          id?: string
          leaders_enabled?: boolean
          mode: string
          player1_faction?: string | null
          player1_name?: string | null
          player2_faction?: string | null
          player2_name?: string | null
          room_code?: string | null
          turns?: number | null
          win_condition?: string | null
          winner?: number | null
        }
        Update: {
          ai_difficulty?: string | null
          created_at?: string
          factions_enabled?: boolean
          game_key?: string
          id?: string
          leaders_enabled?: boolean
          mode?: string
          player1_faction?: string | null
          player1_name?: string | null
          player2_faction?: string | null
          player2_name?: string | null
          room_code?: string | null
          turns?: number | null
          win_condition?: string | null
          winner?: number | null
        }
        Relationships: []
      }
      player_stats: {
        Row: {
          created_at: string
          games: number
          id: string
          name: string
          name_key: string
          updated_at: string
          wins: number
        }
        Insert: {
          created_at?: string
          games?: number
          id?: string
          name: string
          name_key: string
          updated_at?: string
          wins?: number
        }
        Update: {
          created_at?: string
          games?: number
          id?: string
          name?: string
          name_key?: string
          updated_at?: string
          wins?: number
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      record_match_log: {
        Args: { _match: Json; _plays: Json }
        Returns: undefined
      }
      record_player_result: {
        Args: { _name: string; _won: boolean }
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
