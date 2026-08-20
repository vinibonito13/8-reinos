export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  graphql_public: {
    Tables: {
      [_ in never]: never
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      graphql: {
        Args: {
          extensions?: Json
          operationName?: string
          query?: string
          variables?: Json
        }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
  public: {
    Tables: {
      characters: {
        Row: {
          abilities: Json
          atk: number
          def: number
          footer_badge: string | null
          id: string
          kingdom: string
          kingdom_icon: string
          mana: number
          name: string
          range: number
          vida: number
        }
        Insert: {
          abilities: Json
          atk: number
          def: number
          footer_badge?: string | null
          id: string
          kingdom: string
          kingdom_icon: string
          mana: number
          name: string
          range: number
          vida: number
        }
        Update: {
          abilities?: Json
          atk?: number
          def?: number
          footer_badge?: string | null
          id?: string
          kingdom?: string
          kingdom_icon?: string
          mana?: number
          name?: string
          range?: number
          vida?: number
        }
        Relationships: []
      }
      draft_actions: {
        Row: {
          action: string
          actor_player_id: string
          approved_at: string | null
          auto: boolean
          character_id: string
          created_at: string
          id: string
          room_id: string
          seat_index: number
          step_index: number
          team: string
          void_reason: string | null
          voided_at: string | null
          voided_by_player_id: string | null
        }
        Insert: {
          action: string
          actor_player_id: string
          approved_at?: string | null
          auto?: boolean
          character_id: string
          created_at?: string
          id?: string
          room_id: string
          seat_index: number
          step_index: number
          team: string
          void_reason?: string | null
          voided_at?: string | null
          voided_by_player_id?: string | null
        }
        Update: {
          action?: string
          actor_player_id?: string
          approved_at?: string | null
          auto?: boolean
          character_id?: string
          created_at?: string
          id?: string
          room_id?: string
          seat_index?: number
          step_index?: number
          team?: string
          void_reason?: string | null
          voided_at?: string | null
          voided_by_player_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "draft_actions_actor_player_id_fkey"
            columns: ["actor_player_id"]
            isOneToOne: false
            referencedRelation: "room_players"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "draft_actions_character_id_fkey"
            columns: ["character_id"]
            isOneToOne: false
            referencedRelation: "characters"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "draft_actions_room_id_fkey"
            columns: ["room_id"]
            isOneToOne: false
            referencedRelation: "rooms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "draft_actions_voided_by_player_id_fkey"
            columns: ["voided_by_player_id"]
            isOneToOne: false
            referencedRelation: "room_players"
            referencedColumns: ["id"]
          },
        ]
      }
      room_judge_secrets: {
        Row: {
          judge_code: string
          room_id: string
        }
        Insert: {
          judge_code: string
          room_id: string
        }
        Update: {
          judge_code?: string
          room_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "room_judge_secrets_room_id_fkey"
            columns: ["room_id"]
            isOneToOne: true
            referencedRelation: "rooms"
            referencedColumns: ["id"]
          },
        ]
      }
      room_players: {
        Row: {
          has_device: boolean
          id: string
          last_seen_at: string
          nickname: string
          role: string
          room_id: string
        }
        Insert: {
          has_device?: boolean
          id?: string
          last_seen_at?: string
          nickname: string
          role: string
          room_id: string
        }
        Update: {
          has_device?: boolean
          id?: string
          last_seen_at?: string
          nickname?: string
          role?: string
          room_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "room_players_room_id_fkey"
            columns: ["room_id"]
            isOneToOne: false
            referencedRelation: "rooms"
            referencedColumns: ["id"]
          },
        ]
      }
      room_seats: {
        Row: {
          controlled_by_player_id: string | null
          occupant_player_id: string | null
          room_id: string
          seat_index: number
          team: string
        }
        Insert: {
          controlled_by_player_id?: string | null
          occupant_player_id?: string | null
          room_id: string
          seat_index: number
          team: string
        }
        Update: {
          controlled_by_player_id?: string | null
          occupant_player_id?: string | null
          room_id?: string
          seat_index?: number
          team?: string
        }
        Relationships: [
          {
            foreignKeyName: "room_seats_controlled_by_player_id_fkey"
            columns: ["controlled_by_player_id"]
            isOneToOne: false
            referencedRelation: "room_players"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "room_seats_occupant_player_id_fkey"
            columns: ["occupant_player_id"]
            isOneToOne: false
            referencedRelation: "room_players"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "room_seats_room_id_fkey"
            columns: ["room_id"]
            isOneToOne: false
            referencedRelation: "rooms"
            referencedColumns: ["id"]
          },
        ]
      }
      rooms: {
        Row: {
          code: string
          created_at: string
          drafting_started_at: string | null
          format: Json
          id: string
          judge_mode: string
          judge_player_id: string | null
          status: string
          timer_pause_offset_seconds: number
          timer_paused_at: string | null
        }
        Insert: {
          code: string
          created_at?: string
          drafting_started_at?: string | null
          format?: Json
          id?: string
          judge_mode?: string
          judge_player_id?: string | null
          status?: string
          timer_pause_offset_seconds?: number
          timer_paused_at?: string | null
        }
        Update: {
          code?: string
          created_at?: string
          drafting_started_at?: string | null
          format?: Json
          id?: string
          judge_mode?: string
          judge_player_id?: string | null
          status?: string
          timer_pause_offset_seconds?: number
          timer_paused_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "rooms_judge_player_fk"
            columns: ["judge_player_id"]
            isOneToOne: false
            referencedRelation: "room_players"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      apply_timeout_if_expired: {
        Args: { p_room_id: string }
        Returns: boolean
      }
      assert_judge: {
        Args: { p_judge_code: string; p_room_id: string }
        Returns: undefined
      }
      claim_seat: {
        Args: {
          p_player_id: string
          p_room_id: string
          p_seat_index: number
          p_team: string
        }
        Returns: undefined
      }
      create_room: {
        Args: { p_judge_nickname: string; p_mode?: string }
        Returns: {
          code: string
          judge_code: string
          judge_player_id: string
          room_id: string
        }[]
      }
      draft_step_at: {
        Args: { p_index: number; p_team_size: number }
        Returns: {
          action: string
          seat_index: number
          team: string
        }[]
      }
      format_for_mode: { Args: { p_mode: string }; Returns: Json }
      generate_room_code: { Args: { p_length: number }; Returns: string }
      join_room_by_code: {
        Args: { p_as_spectator?: boolean; p_code: string; p_nickname: string }
        Returns: {
          player_id: string
          room_id: string
        }[]
      }
      judge_add_headless_player: {
        Args: {
          p_controlled_by_player_id: string
          p_judge_code: string
          p_nickname: string
          p_room_id: string
          p_seat_index: number
          p_team: string
        }
        Returns: string
      }
      judge_approve_action: {
        Args: { p_judge_code: string; p_room_id: string; p_step_index: number }
        Returns: undefined
      }
      judge_authenticate: {
        Args: { p_judge_code: string }
        Returns: {
          code: string
          judge_player_id: string
          room_id: string
        }[]
      }
      judge_homologate: {
        Args: { p_judge_code: string; p_room_id: string }
        Returns: undefined
      }
      judge_pause_timer: {
        Args: { p_judge_code: string; p_room_id: string }
        Returns: undefined
      }
      judge_reassign_seat: {
        Args: {
          p_controlled_by_player_id: string
          p_judge_code: string
          p_occupant_player_id: string
          p_room_id: string
          p_seat_index: number
          p_team: string
        }
        Returns: undefined
      }
      judge_release_draft: {
        Args: { p_judge_code: string; p_room_id: string }
        Returns: undefined
      }
      judge_rename_room_player: {
        Args: {
          p_judge_code: string
          p_nickname: string
          p_player_id: string
          p_room_id: string
        }
        Returns: undefined
      }
      judge_resume_timer: {
        Args: { p_judge_code: string; p_room_id: string }
        Returns: undefined
      }
      judge_set_format: {
        Args: { p_judge_code: string; p_mode: string; p_room_id: string }
        Returns: undefined
      }
      judge_set_mode: {
        Args: { p_judge_code: string; p_mode: string; p_room_id: string }
        Returns: undefined
      }
      judge_void_action: {
        Args: {
          p_judge_code: string
          p_reason: string
          p_room_id: string
          p_step_index: number
        }
        Returns: undefined
      }
      release_seat: {
        Args: { p_player_id: string; p_room_id: string }
        Returns: undefined
      }
      submit_draft_action: {
        Args: {
          p_actor_player_id: string
          p_character_id: string
          p_judge_code?: string
          p_room_id: string
          p_step_index: number
        }
        Returns: undefined
      }
      touch_player: { Args: { p_player_id: string }; Returns: undefined }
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
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {},
  },
} as const

