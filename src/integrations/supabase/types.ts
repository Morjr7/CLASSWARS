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
      admin_audit_log: {
        Row: {
          action: string
          actor_id: string | null
          actor_role: string
          created_at: string
          details: NonNullable<Json>
          id: number
          target_id: string | null
          target_type: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id?: string | null
          actor_role?: string
          created_at?: string
          details?: NonNullable<Json>
          id?: never
          target_id?: string | null
          target_type?: string | null
        }
        Update: {
          action?: string
          actor_id?: string | null
          actor_role?: string
          created_at?: string
          details?: NonNullable<Json>
          id?: never
          target_id?: string | null
          target_type?: string | null
        }
        Relationships: []
      }
      avatars: {
        Row: {
          active: boolean | null
          file_path: string
          id: string
          unlock_rule: string | null
        }
        ComputedFields: never
        Insert: {
          active?: boolean | null
          file_path: string
          id: string
          unlock_rule?: string | null
        }
        Update: {
          active?: boolean | null
          file_path?: string
          id?: string
          unlock_rule?: string | null
        }
        Relationships: []
      }
      blocks: {
        Row: {
          blocked_id: string
          blocker_id: string
          created_at: string | null
        }
        ComputedFields: never
        Insert: {
          blocked_id: string
          blocker_id: string
          created_at?: string | null
        }
        Update: {
          blocked_id?: string
          blocker_id?: string
          created_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "blocks_blocked_id_fkey"
            columns: ["blocked_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "blocks_blocked_id_fkey"
            columns: ["blocked_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "blocks_blocker_id_fkey"
            columns: ["blocker_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "blocks_blocker_id_fkey"
            columns: ["blocker_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      cities: {
        Row: {
          country_code: string | null
          created_at: string | null
          ibge_code: string | null
          id: string
          name: string
          search_name: string | null
          state_code: string | null
        }
        ComputedFields: never
        Insert: {
          country_code?: string | null
          created_at?: string | null
          ibge_code?: string | null
          id?: string
          name: string
          search_name?: never
          state_code?: string | null
        }
        Update: {
          country_code?: string | null
          created_at?: string | null
          ibge_code?: string | null
          id?: string
          name?: string
          search_name?: never
          state_code?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "cities_state_code_fkey"
            columns: ["state_code"]
            isOneToOne: false
            referencedRelation: "states"
            referencedColumns: ["code"]
          },
        ]
      }
      countries: {
        Row: {
          code: string
          name: string
        }
        ComputedFields: never
        Insert: {
          code: string
          name: string
        }
        Update: {
          code?: string
          name?: string
        }
        Relationships: []
      }
      friend_request_events: {
        Row: {
          created_at: string | null
          id: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string
          user_id?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "friend_request_events_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "friend_request_events_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      friendships: {
        Row: {
          addressee_id: string | null
          created_at: string | null
          id: string
          requester_id: string | null
          responded_at: string | null
          status: string | null
        }
        ComputedFields: never
        Insert: {
          addressee_id?: string | null
          created_at?: string | null
          id?: string
          requester_id?: string | null
          responded_at?: string | null
          status?: string | null
        }
        Update: {
          addressee_id?: string | null
          created_at?: string | null
          id?: string
          requester_id?: string | null
          responded_at?: string | null
          status?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "friendships_addressee_id_fkey"
            columns: ["addressee_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "friendships_addressee_id_fkey"
            columns: ["addressee_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "friendships_requester_id_fkey"
            columns: ["requester_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "friendships_requester_id_fkey"
            columns: ["requester_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      games: {
        Row: {
          active: boolean | null
          id: string
          luck_factor: number
          name_key: string
          players: number | null
          sort_order: number | null
        }
        ComputedFields: never
        Insert: {
          active?: boolean | null
          id: string
          luck_factor: number
          name_key: string
          players?: number | null
          sort_order?: number | null
        }
        Update: {
          active?: boolean | null
          id?: string
          luck_factor?: number
          name_key?: string
          players?: number | null
          sort_order?: number | null
        }
        Relationships: []
      }
      match_challenges: {
        Row: {
          accepted_by: string | null
          code: string
          created_at: string
          creator_id: string
          expires_at: string
          game_id: string
          match_id: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          accepted_by?: string | null
          code: string
          created_at?: string
          creator_id: string
          expires_at?: string
          game_id: string
          match_id?: string | null
          status?: string
        }
        Update: {
          accepted_by?: string | null
          code?: string
          created_at?: string
          creator_id?: string
          expires_at?: string
          game_id?: string
          match_id?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "match_challenges_accepted_by_fkey"
            columns: ["accepted_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "match_challenges_accepted_by_fkey"
            columns: ["accepted_by"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "match_challenges_creator_id_fkey"
            columns: ["creator_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "match_challenges_creator_id_fkey"
            columns: ["creator_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "match_challenges_game_id_fkey"
            columns: ["game_id"]
            isOneToOne: false
            referencedRelation: "games"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "match_challenges_match_id_fkey"
            columns: ["match_id"]
            isOneToOne: false
            referencedRelation: "matches"
            referencedColumns: ["id"]
          },
        ]
      }
      match_moves: {
        Row: {
          created_at: string
          id: number
          kind: string
          match_id: string
          move: Json | null
          seat: number | null
          version: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: never
          kind?: string
          match_id: string
          move?: Json | null
          seat?: number | null
          version: number
        }
        Update: {
          created_at?: string
          id?: never
          kind?: string
          match_id?: string
          move?: Json | null
          seat?: number | null
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "match_moves_match_id_fkey"
            columns: ["match_id"]
            isOneToOne: false
            referencedRelation: "matches"
            referencedColumns: ["id"]
          },
        ]
      }
      match_states: {
        Row: {
          clock_kind: string
          clocks_ms: number[] | null
          created_at: string
          disconnects: number[]
          finalized: boolean
          game_id: string
          last_seen_at: string[]
          match_id: string
          pending_seats: number[]
          phase_started_at: string
          rematch_match_id: string | null
          rematch_offers: number[]
          seed: string
          seed_hash: string
          state: NonNullable<Json>
          turn_deadline: string | null
          turn_seat: number | null
          turn_started_at: string
          updated_at: string
          version: number
        }
        ComputedFields: never
        Insert: {
          clock_kind: string
          clocks_ms?: number[] | null
          created_at?: string
          disconnects?: number[]
          finalized?: boolean
          game_id: string
          last_seen_at?: string[]
          match_id: string
          pending_seats?: number[]
          phase_started_at?: string
          rematch_match_id?: string | null
          rematch_offers?: number[]
          seed: string
          seed_hash: string
          state: NonNullable<Json>
          turn_deadline?: string | null
          turn_seat?: number | null
          turn_started_at?: string
          updated_at?: string
          version?: number
        }
        Update: {
          clock_kind?: string
          clocks_ms?: number[] | null
          created_at?: string
          disconnects?: number[]
          finalized?: boolean
          game_id?: string
          last_seen_at?: string[]
          match_id?: string
          pending_seats?: number[]
          phase_started_at?: string
          rematch_match_id?: string | null
          rematch_offers?: number[]
          seed?: string
          seed_hash?: string
          state?: NonNullable<Json>
          turn_deadline?: string | null
          turn_seat?: number | null
          turn_started_at?: string
          updated_at?: string
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "match_states_game_id_fkey"
            columns: ["game_id"]
            isOneToOne: false
            referencedRelation: "games"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "match_states_match_id_fkey"
            columns: ["match_id"]
            isOneToOne: true
            referencedRelation: "matches"
            referencedColumns: ["id"]
          },
        ]
      }
      match_views: {
        Row: {
          clocks_ms: number[] | null
          game_id: string
          match_id: string
          mode: string
          pending_seats: number[]
          rating_delta: number | null
          rematch_match_id: string | null
          rematch_offers: number[]
          result: Json | null
          seat: number
          status: string
          turn_deadline: string | null
          turn_seat: number | null
          updated_at: string
          user_id: string | null
          version: number
          view: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          clocks_ms?: number[] | null
          game_id: string
          match_id: string
          mode: string
          pending_seats?: number[]
          rating_delta?: number | null
          rematch_match_id?: string | null
          rematch_offers?: number[]
          result?: Json | null
          seat: number
          status?: string
          turn_deadline?: string | null
          turn_seat?: number | null
          updated_at?: string
          user_id?: string | null
          version?: number
          view: NonNullable<Json>
        }
        Update: {
          clocks_ms?: number[] | null
          game_id?: string
          match_id?: string
          mode?: string
          pending_seats?: number[]
          rating_delta?: number | null
          rematch_match_id?: string | null
          rematch_offers?: number[]
          result?: Json | null
          seat?: number
          status?: string
          turn_deadline?: string | null
          turn_seat?: number | null
          updated_at?: string
          user_id?: string | null
          version?: number
          view?: NonNullable<Json>
        }
        Relationships: [
          {
            foreignKeyName: "match_views_game_id_fkey"
            columns: ["game_id"]
            isOneToOne: false
            referencedRelation: "games"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "match_views_match_id_fkey"
            columns: ["match_id"]
            isOneToOne: false
            referencedRelation: "matches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "match_views_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "match_views_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      matches: {
        Row: {
          bot_level: string | null
          created_at: string | null
          ended_at: string | null
          game_id: string | null
          id: string
          mode: string | null
          p1_class_key: string | null
          p1_rating_after: number | null
          p1_rating_before: number | null
          p1_school_id: string | null
          p2_class_key: string | null
          p2_rating_after: number | null
          p2_rating_before: number | null
          p2_school_id: string | null
          player1_id: string | null
          player2_id: string | null
          points_p1: number | null
          points_p2: number | null
          rated: boolean
          rematch_of: string | null
          result: string | null
          result_reason: string | null
          seed_hash: string | null
          seed_revealed: string | null
          started_at: string | null
          status: string
          turn_deadline: string | null
          version: number
          winner_id: string | null
        }
        ComputedFields: never
        Insert: {
          bot_level?: string | null
          created_at?: string | null
          ended_at?: string | null
          game_id?: string | null
          id?: string
          mode?: string | null
          p1_class_key?: string | null
          p1_rating_after?: number | null
          p1_rating_before?: number | null
          p1_school_id?: string | null
          p2_class_key?: string | null
          p2_rating_after?: number | null
          p2_rating_before?: number | null
          p2_school_id?: string | null
          player1_id?: string | null
          player2_id?: string | null
          points_p1?: number | null
          points_p2?: number | null
          rated?: boolean
          rematch_of?: string | null
          result?: string | null
          result_reason?: string | null
          seed_hash?: string | null
          seed_revealed?: string | null
          started_at?: string | null
          status?: string
          turn_deadline?: string | null
          version?: number
          winner_id?: string | null
        }
        Update: {
          bot_level?: string | null
          created_at?: string | null
          ended_at?: string | null
          game_id?: string | null
          id?: string
          mode?: string | null
          p1_class_key?: string | null
          p1_rating_after?: number | null
          p1_rating_before?: number | null
          p1_school_id?: string | null
          p2_class_key?: string | null
          p2_rating_after?: number | null
          p2_rating_before?: number | null
          p2_school_id?: string | null
          player1_id?: string | null
          player2_id?: string | null
          points_p1?: number | null
          points_p2?: number | null
          rated?: boolean
          rematch_of?: string | null
          result?: string | null
          result_reason?: string | null
          seed_hash?: string | null
          seed_revealed?: string | null
          started_at?: string | null
          status?: string
          turn_deadline?: string | null
          version?: number
          winner_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "matches_game_id_fkey"
            columns: ["game_id"]
            isOneToOne: false
            referencedRelation: "games"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "matches_p1_school_id_fkey"
            columns: ["p1_school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "matches_p2_school_id_fkey"
            columns: ["p2_school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "matches_player1_id_fkey"
            columns: ["player1_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "matches_player1_id_fkey"
            columns: ["player1_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "matches_player2_id_fkey"
            columns: ["player2_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "matches_player2_id_fkey"
            columns: ["player2_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "matches_rematch_of_fkey"
            columns: ["rematch_of"]
            isOneToOne: false
            referencedRelation: "matches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "matches_winner_id_fkey"
            columns: ["winner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "matches_winner_id_fkey"
            columns: ["winner_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      matchmaking_queue: {
        Row: {
          game_id: string
          joined_at: string
          last_poll_at: string
          match_id: string | null
          matched_at: string | null
          rating: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          game_id: string
          joined_at?: string
          last_poll_at?: string
          match_id?: string | null
          matched_at?: string | null
          rating: number
          user_id: string
        }
        Update: {
          game_id?: string
          joined_at?: string
          last_poll_at?: string
          match_id?: string | null
          matched_at?: string | null
          rating?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "matchmaking_queue_game_id_fkey"
            columns: ["game_id"]
            isOneToOne: false
            referencedRelation: "games"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "matchmaking_queue_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "matchmaking_queue_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      medals: {
        Row: {
          criteria: Json | null
          description_key: string | null
          icon: string | null
          id: string
          name_key: string | null
          rarity: string | null
        }
        ComputedFields: never
        Insert: {
          criteria?: Json | null
          description_key?: string | null
          icon?: string | null
          id: string
          name_key?: string | null
          rarity?: string | null
        }
        Update: {
          criteria?: Json | null
          description_key?: string | null
          icon?: string | null
          id?: string
          name_key?: string | null
          rarity?: string | null
        }
        Relationships: []
      }
      notifications: {
        Row: {
          created_at: string | null
          id: string
          payload: Json | null
          read_at: string | null
          type: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string
          payload?: Json | null
          read_at?: string | null
          type?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string
          payload?: Json | null
          read_at?: string | null
          type?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "notifications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_id: string | null
          birth_date: string | null
          blocked_underage: boolean | null
          city_id: string | null
          class_changed_at: string | null
          class_letter: string | null
          country_code: string | null
          created_at: string | null
          friend_requests_policy: string | null
          full_name: string | null
          grade: string | null
          hide_surname: boolean | null
          id: string
          is_adult: boolean | null
          last_seen_at: string | null
          level: number | null
          locale: string | null
          notification_preferences: Json | null
          onboarding_completed: boolean | null
          onboarding_step: number | null
          phone: string | null
          public_name: string | null
          school_id: string | null
          school_locked_until: string | null
          shift: string | null
          state_code: string | null
          status: string | null
          suspended_until: string | null
          theme: string | null
          updated_at: string | null
          user_code: string | null
          user_code_slug: string | null
          xp: number | null
        }
        ComputedFields: never
        Insert: {
          avatar_id?: string | null
          birth_date?: string | null
          blocked_underage?: boolean | null
          city_id?: string | null
          class_changed_at?: string | null
          class_letter?: string | null
          country_code?: string | null
          created_at?: string | null
          friend_requests_policy?: string | null
          full_name?: string | null
          grade?: string | null
          hide_surname?: boolean | null
          id: string
          is_adult?: boolean | null
          last_seen_at?: string | null
          level?: number | null
          locale?: string | null
          notification_preferences?: Json | null
          onboarding_completed?: boolean | null
          onboarding_step?: number | null
          phone?: string | null
          public_name?: string | null
          school_id?: string | null
          school_locked_until?: string | null
          shift?: string | null
          state_code?: string | null
          status?: string | null
          suspended_until?: string | null
          theme?: string | null
          updated_at?: string | null
          user_code?: string | null
          user_code_slug?: string | null
          xp?: number | null
        }
        Update: {
          avatar_id?: string | null
          birth_date?: string | null
          blocked_underage?: boolean | null
          city_id?: string | null
          class_changed_at?: string | null
          class_letter?: string | null
          country_code?: string | null
          created_at?: string | null
          friend_requests_policy?: string | null
          full_name?: string | null
          grade?: string | null
          hide_surname?: boolean | null
          id?: string
          is_adult?: boolean | null
          last_seen_at?: string | null
          level?: number | null
          locale?: string | null
          notification_preferences?: Json | null
          onboarding_completed?: boolean | null
          onboarding_step?: number | null
          phone?: string | null
          public_name?: string | null
          school_id?: string | null
          school_locked_until?: string | null
          shift?: string | null
          state_code?: string | null
          status?: string | null
          suspended_until?: string | null
          theme?: string | null
          updated_at?: string | null
          user_code?: string | null
          user_code_slug?: string | null
          xp?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "profiles_avatar_id_fkey"
            columns: ["avatar_id"]
            isOneToOne: false
            referencedRelation: "avatars"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "profiles_city_id_fkey"
            columns: ["city_id"]
            isOneToOne: false
            referencedRelation: "cities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "profiles_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      ratings: {
        Row: {
          draws: number | null
          game_id: string
          games_played: number | null
          losses: number | null
          peak_rating: number | null
          placement_games_left: number | null
          rating: number | null
          user_id: string
          wins: number | null
        }
        ComputedFields: never
        Insert: {
          draws?: number | null
          game_id: string
          games_played?: number | null
          losses?: number | null
          peak_rating?: number | null
          placement_games_left?: number | null
          rating?: number | null
          user_id: string
          wins?: number | null
        }
        Update: {
          draws?: number | null
          game_id?: string
          games_played?: number | null
          losses?: number | null
          peak_rating?: number | null
          placement_games_left?: number | null
          rating?: number | null
          user_id?: string
          wins?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "ratings_game_id_fkey"
            columns: ["game_id"]
            isOneToOne: false
            referencedRelation: "games"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ratings_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ratings_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      reports: {
        Row: {
          context: Json | null
          counts_for_automatic_action: boolean | null
          created_at: string | null
          details: string | null
          id: string
          reason: string | null
          reported_user_id: string | null
          reporter_id: string | null
          resolution: string | null
          review_note: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          status: string | null
        }
        ComputedFields: never
        Insert: {
          context?: Json | null
          counts_for_automatic_action?: boolean | null
          created_at?: string | null
          details?: string | null
          id?: string
          reason?: string | null
          reported_user_id?: string | null
          reporter_id?: string | null
          resolution?: string | null
          review_note?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string | null
        }
        Update: {
          context?: Json | null
          counts_for_automatic_action?: boolean | null
          created_at?: string | null
          details?: string | null
          id?: string
          reason?: string | null
          reported_user_id?: string | null
          reporter_id?: string | null
          resolution?: string | null
          review_note?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "reports_reported_user_id_fkey"
            columns: ["reported_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reports_reported_user_id_fkey"
            columns: ["reported_user_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reports_reporter_id_fkey"
            columns: ["reporter_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reports_reporter_id_fkey"
            columns: ["reporter_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      school_change_requests: {
        Row: {
          created_at: string | null
          from_school_id: string | null
          id: string
          reason: string | null
          review_note: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          status: string | null
          to_school_id: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          from_school_id?: string | null
          id?: string
          reason?: string | null
          review_note?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string | null
          to_school_id?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string | null
          from_school_id?: string | null
          id?: string
          reason?: string | null
          review_note?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string | null
          to_school_id?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "school_change_requests_from_school_id_fkey"
            columns: ["from_school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "school_change_requests_to_school_id_fkey"
            columns: ["to_school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "school_change_requests_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "school_change_requests_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      school_suggestions: {
        Row: {
          city_id: string | null
          created_at: string | null
          created_school_id: string | null
          id: string
          merged_into: string | null
          name: string
          neighborhood: string | null
          network: string | null
          review_note: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          status: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          city_id?: string | null
          created_at?: string | null
          created_school_id?: string | null
          id?: string
          merged_into?: string | null
          name: string
          neighborhood?: string | null
          network?: string | null
          review_note?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string | null
          user_id?: string | null
        }
        Update: {
          city_id?: string | null
          created_at?: string | null
          created_school_id?: string | null
          id?: string
          merged_into?: string | null
          name?: string
          neighborhood?: string | null
          network?: string | null
          review_note?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "school_suggestions_city_id_fkey"
            columns: ["city_id"]
            isOneToOne: false
            referencedRelation: "cities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "school_suggestions_created_school_id_fkey"
            columns: ["created_school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "school_suggestions_merged_into_fkey"
            columns: ["merged_into"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "school_suggestions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "school_suggestions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      schools: {
        Row: {
          active: boolean
          approved: boolean | null
          city_id: string | null
          country_code: string | null
          created_at: string | null
          created_by: string | null
          crest_seed: string | null
          dependency: string | null
          id: string
          inep_code: string | null
          inep_year: number | null
          name: string
          neighborhood: string | null
          network: string | null
          search_name: string | null
          short_name: string | null
          source: string
          state_code: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          approved?: boolean | null
          city_id?: string | null
          country_code?: string | null
          created_at?: string | null
          created_by?: string | null
          crest_seed?: string | null
          dependency?: string | null
          id?: string
          inep_code?: string | null
          inep_year?: number | null
          name: string
          neighborhood?: string | null
          network?: string | null
          search_name?: never
          short_name?: string | null
          source?: string
          state_code?: string | null
          updated_at?: string | null
        }
        Update: {
          active?: boolean
          approved?: boolean | null
          city_id?: string | null
          country_code?: string | null
          created_at?: string | null
          created_by?: string | null
          crest_seed?: string | null
          dependency?: string | null
          id?: string
          inep_code?: string | null
          inep_year?: number | null
          name?: string
          neighborhood?: string | null
          network?: string | null
          search_name?: never
          short_name?: string | null
          source?: string
          state_code?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "schools_city_id_fkey"
            columns: ["city_id"]
            isOneToOne: false
            referencedRelation: "cities"
            referencedColumns: ["id"]
          },
        ]
      }
      states: {
        Row: {
          code: string
          country_code: string | null
          name: string
        }
        ComputedFields: never
        Insert: {
          code: string
          country_code?: string | null
          name: string
        }
        Update: {
          code?: string
          country_code?: string | null
          name?: string
        }
        Relationships: [
          {
            foreignKeyName: "states_country_code_fkey"
            columns: ["country_code"]
            isOneToOne: false
            referencedRelation: "countries"
            referencedColumns: ["code"]
          },
        ]
      }
      support_replies: {
        Row: {
          author_id: string | null
          body: string
          created_at: string
          from_staff: boolean
          id: string
          ticket_id: string
        }
        ComputedFields: never
        Insert: {
          author_id?: string | null
          body: string
          created_at?: string
          from_staff?: boolean
          id?: string
          ticket_id: string
        }
        Update: {
          author_id?: string | null
          body?: string
          created_at?: string
          from_staff?: boolean
          id?: string
          ticket_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "support_replies_ticket_id_fkey"
            columns: ["ticket_id"]
            isOneToOne: false
            referencedRelation: "support_tickets"
            referencedColumns: ["id"]
          },
        ]
      }
      support_tickets: {
        Row: {
          admin_notes: string | null
          created_at: string | null
          id: string
          message: string | null
          status: string | null
          subject: string | null
          updated_at: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          admin_notes?: string | null
          created_at?: string | null
          id?: string
          message?: string | null
          status?: string | null
          subject?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          admin_notes?: string | null
          created_at?: string | null
          id?: string
          message?: string | null
          status?: string | null
          subject?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "support_tickets_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "support_tickets_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      titles: {
        Row: {
          class_key: string | null
          created_at: string | null
          game_id: string | null
          id: string
          position: number | null
          school_id: string | null
          scope: string | null
          season_key: string | null
          season_type: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          class_key?: string | null
          created_at?: string | null
          game_id?: string | null
          id?: string
          position?: number | null
          school_id?: string | null
          scope?: string | null
          season_key?: string | null
          season_type?: string | null
          user_id?: string | null
        }
        Update: {
          class_key?: string | null
          created_at?: string | null
          game_id?: string | null
          id?: string
          position?: number | null
          school_id?: string | null
          scope?: string | null
          season_key?: string | null
          season_type?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "titles_game_id_fkey"
            columns: ["game_id"]
            isOneToOne: false
            referencedRelation: "games"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "titles_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "titles_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "titles_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      user_medals: {
        Row: {
          awarded_at: string | null
          context: NonNullable<Json>
          medal_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          awarded_at?: string | null
          context?: NonNullable<Json>
          medal_id: string
          user_id: string
        }
        Update: {
          awarded_at?: string | null
          context?: NonNullable<Json>
          medal_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_medals_medal_id_fkey"
            columns: ["medal_id"]
            isOneToOne: false
            referencedRelation: "medals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_medals_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_medals_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"] | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"] | null
          user_id?: string | null
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"] | null
          user_id?: string | null
        }
        Relationships: []
      }
      user_sanctions: {
        Row: {
          created_at: string
          created_by: string | null
          ends_at: string | null
          id: string
          kind: string
          reason: string
          report_ids: string[]
          revoked_at: string | null
          revoked_by: string | null
          starts_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          ends_at?: string | null
          id?: string
          kind: string
          reason: string
          report_ids?: string[]
          revoked_at?: string | null
          revoked_by?: string | null
          starts_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          ends_at?: string | null
          id?: string
          kind?: string
          reason?: string
          report_ids?: string[]
          revoked_at?: string | null
          revoked_by?: string | null
          starts_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_sanctions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_sanctions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      xp_events: {
        Row: {
          amount: number | null
          created_at: string | null
          id: string
          reason: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          amount?: number | null
          created_at?: string | null
          id?: string
          reason?: string | null
          user_id?: string | null
        }
        Update: {
          amount?: number | null
          created_at?: string | null
          id?: string
          reason?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "xp_events_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "xp_events_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      public_player_medals: {
        Row: {
          awarded_at: string | null
          medal_id: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          awarded_at?: string | null
          medal_id?: string | null
          user_id?: string | null
        }
        Update: {
          awarded_at?: string | null
          medal_id?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "user_medals_medal_id_fkey"
            columns: ["medal_id"]
            isOneToOne: false
            referencedRelation: "medals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_medals_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_medals_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      public_player_ratings: {
        Row: {
          draws: number | null
          game_id: string | null
          games_played: number | null
          losses: number | null
          peak_rating: number | null
          rating: number | null
          user_id: string | null
          wins: number | null
        }
        ComputedFields: never
        Insert: {
          draws?: number | null
          game_id?: string | null
          games_played?: number | null
          losses?: number | null
          peak_rating?: number | null
          rating?: number | null
          user_id?: string | null
          wins?: number | null
        }
        Update: {
          draws?: number | null
          game_id?: string | null
          games_played?: number | null
          losses?: number | null
          peak_rating?: number | null
          rating?: number | null
          user_id?: string | null
          wins?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "ratings_game_id_fkey"
            columns: ["game_id"]
            isOneToOne: false
            referencedRelation: "games"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ratings_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ratings_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      public_player_titles: {
        Row: {
          game_id: string | null
          id: string | null
          position: number | null
          scope: string | null
          season_key: string | null
          season_type: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          game_id?: string | null
          id?: string | null
          position?: number | null
          scope?: string | null
          season_key?: string | null
          season_type?: string | null
          user_id?: string | null
        }
        Update: {
          game_id?: string | null
          id?: string | null
          position?: number | null
          scope?: string | null
          season_key?: string | null
          season_type?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "titles_game_id_fkey"
            columns: ["game_id"]
            isOneToOne: false
            referencedRelation: "games"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "titles_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "titles_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      public_profiles: {
        Row: {
          avatar_id: string | null
          class_letter: string | null
          grade: string | null
          id: string | null
          last_seen_at: string | null
          level: number | null
          public_name: string | null
          school_id: string | null
          shift: string | null
          user_code: string | null
          user_code_slug: string | null
        }
        ComputedFields: never
        Insert: {
          avatar_id?: string | null
          class_letter?: never
          grade?: string | null
          id?: string | null
          last_seen_at?: never
          level?: number | null
          public_name?: string | null
          school_id?: string | null
          shift?: never
          user_code?: string | null
          user_code_slug?: string | null
        }
        Update: {
          avatar_id?: string | null
          class_letter?: never
          grade?: string | null
          id?: string | null
          last_seen_at?: never
          level?: number | null
          public_name?: string | null
          school_id?: string | null
          shift?: never
          user_code?: string | null
          user_code_slug?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "profiles_avatar_id_fkey"
            columns: ["avatar_id"]
            isOneToOne: false
            referencedRelation: "avatars"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "profiles_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      admin_find_user: {
        Args: { _code: string; _include_private?: boolean }
        Returns: Json
      }
      admin_list_audit: {
        Args: { _before?: number; _limit?: number }
        Returns: Json
      }
      admin_list_report_groups: {
        Args: { _limit?: number; _status?: string }
        Returns: Json
      }
      admin_list_school_changes: {
        Args: { _limit?: number; _status?: string }
        Returns: Json
      }
      admin_list_school_suggestions: {
        Args: { _limit?: number; _status?: string }
        Returns: Json
      }
      admin_list_tickets: {
        Args: { _limit?: number; _status?: string }
        Returns: Json
      }
      admin_log: {
        Args: {
          _action: string
          _details?: Json
          _target_id: string
          _target_type: string
        }
        Returns: undefined
      }
      admin_moderate: {
        Args: {
          _action: string
          _reason: string
          _report_ids?: string[]
          _user: string
        }
        Returns: Json
      }
      admin_overview: { Args: Record<PropertyKey, never>; Returns: Json }
      admin_inbox: {
        Args: { _before?: string; _limit?: number }
        Returns: Json
      }
      admin_mark_read: { Args: { _id?: string; _kind: string }; Returns: Json }
      admin_set_role: {
        Args: { _on: boolean; _role: string; _target: string }
        Returns: Json
      }
      admin_set_staff_school: {
        Args: { _on: boolean; _target: string }
        Returns: Json
      }
      admin_unread_count: { Args: Record<PropertyKey, never>; Returns: number }
      admin_user_flags: { Args: { _user: string }; Returns: Json }
      is_staff_school: { Args: { _school: string }; Returns: boolean }
      staff_school_id: { Args: Record<PropertyKey, never>; Returns: string }
      admin_reply_ticket: {
        Args: { _body: string; _status?: string; _ticket: string }
        Returns: Json
      }
      admin_review_school_change: {
        Args: { _action: string; _note?: string; _request: string }
        Returns: Json
      }
      admin_review_school_suggestion: {
        Args: { _action: string; _fields?: Json; _suggestion: string }
        Returns: Json
      }
      admin_ticket_thread: { Args: { _ticket: string }; Returns: Json }
      admin_update_ticket: {
        Args: { _notes?: string; _status: string; _ticket: string }
        Returns: Json
      }
      admin_user_reports: { Args: { _user: string }; Returns: Json }
      award_medal: {
        Args: { p_context?: Json; p_medal: string; p_user: string }
        Returns: boolean
      }
      award_season_champions: { Args: { p_season: string }; Returns: number }
      block_player: { Args: { target: string }; Returns: undefined }
      delete_my_account: { Args: { confirmation: string }; Returns: undefined }
      friend_action: {
        Args: { action: string; friendship: string }
        Returns: undefined
      }
      get_ranking: {
        Args: {
          category: string
          game_id?: string
          scope?: string
          season_type?: string
        }
        Returns: {
          avatar_id: string
          entity_id: string
          name: string
          points: number
          position: number
          school_id: string
        }[]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      lift_expired_suspensions: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      make_public_name: { Args: { hide?: boolean; n: string }; Returns: string }
      match_commit: {
        Args: {
          p_clocks: Json
          p_deadline: string
          p_expected_version: number
          p_match_id: string
          p_move: Json
          p_move_kind: string
          p_move_seat: number
          p_pending: Json
          p_phase_started_at: string
          p_result: Json
          p_state: Json
          p_status: string
          p_turn_seat: number
          p_turn_started_at: string
          p_view0: Json
          p_view1: Json
        }
        Returns: number
      }
      match_create: {
        Args: {
          p_bot_level: string
          p_clock_kind: string
          p_clocks: Json
          p_deadline: string
          p_game_id: string
          p_match_id: string
          p_mode: string
          p_pending: Json
          p_player1: string
          p_player2: string
          p_rated: boolean
          p_rematch_of: string
          p_seed: string
          p_seed_hash: string
          p_state: Json
          p_turn_seat: number
          p_view0: Json
          p_view1: Json
        }
        Returns: string
      }
      match_finalize: {
        Args: {
          p_count_stats: boolean
          p_match_id: string
          p_points0: number
          p_points1: number
          p_r0_after: number
          p_r0_before: number
          p_r1_after: number
          p_r1_before: number
          p_rated: boolean
          p_reason: string
          p_result: string
          p_status: string
          p_winner_seat: number
          p_xp0: number
          p_xp1: number
        }
        Returns: boolean
      }
      match_heartbeat: {
        Args: { p_match: string; p_seat: number }
        Returns: undefined
      }
      match_offer_rematch: {
        Args: { p_match: string; p_seat: number }
        Returns: Json
      }
      matchmaking_claim: {
        Args: { p_a: string; p_b: string; p_game: string; p_match: string }
        Returns: boolean
      }
      my_staff_role: { Args: Record<PropertyKey, never>; Returns: string }
      next_sanction: { Args: { _user: string }; Returns: string }
      normalize_search: { Args: { t: string }; Returns: string }
      read_notification: { Args: { notification: string }; Returns: undefined }
      refresh_my_status: { Args: Record<PropertyKey, never>; Returns: Json }
      reply_support_ticket: {
        Args: { _body: string; _ticket: string }
        Returns: undefined
      }
      report_player: {
        Args: { details: string; reason: string; target: string }
        Returns: undefined
      }
      reporter_weight: {
        Args: { _counts: boolean; _reporter: string }
        Returns: number
      }
      require_player: {
        Args: { complete?: boolean }
        Returns: {
          avatar_id: string | null
          birth_date: string | null
          blocked_underage: boolean | null
          city_id: string | null
          class_changed_at: string | null
          class_letter: string | null
          country_code: string | null
          created_at: string | null
          friend_requests_policy: string | null
          full_name: string | null
          grade: string | null
          hide_surname: boolean | null
          id: string
          is_adult: boolean | null
          last_seen_at: string | null
          level: number | null
          locale: string | null
          notification_preferences: Json | null
          onboarding_completed: boolean | null
          onboarding_step: number | null
          phone: string | null
          public_name: string | null
          school_id: string | null
          school_locked_until: string | null
          shift: string | null
          state_code: string | null
          status: string | null
          suspended_until: string | null
          theme: string | null
          updated_at: string | null
          user_code: string | null
          user_code_slug: string | null
          xp: number | null
        }
        SetofOptions: {
          from: "*"
          to: "profiles"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      require_staff: { Args: { admin_only?: boolean }; Returns: string }
      save_onboarding: { Args: { fields: Json; step: number }; Returns: Json }
      search_cities: {
        Args: { query: string; state?: string }
        Returns: {
          country_code: string | null
          created_at: string | null
          ibge_code: string | null
          id: string
          name: string
          search_name: string | null
          state_code: string | null
        }[]
        SetofOptions: {
          from: "*"
          to: "cities"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      search_schools: {
        Args: { city?: string; query: string; state?: string }
        Returns: {
          active: boolean
          approved: boolean | null
          city_id: string | null
          country_code: string | null
          created_at: string | null
          created_by: string | null
          crest_seed: string | null
          dependency: string | null
          id: string
          inep_code: string | null
          inep_year: number | null
          name: string
          neighborhood: string | null
          network: string | null
          search_name: string | null
          short_name: string | null
          source: string
          state_code: string | null
          updated_at: string | null
        }[]
        SetofOptions: {
          from: "*"
          to: "schools"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      send_friend_request: { Args: { code: string }; Returns: Json }
      submit_support: {
        Args: { message: string; new_school?: string; subject: string }
        Returns: string
      }
      update_settings: { Args: { fields: Json }; Returns: undefined }
    }
    Enums: {
      app_role: "user" | "moderator" | "admin"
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
    Enums: {
      app_role: ["user", "moderator", "admin"],
    },
  },
} as const
