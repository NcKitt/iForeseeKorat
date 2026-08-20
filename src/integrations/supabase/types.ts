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
    PostgrestVersion: "14.15"
  }
  public: {
    Tables: {
      analysis_methods: {
        Row: {
          academic_method: string
          algorithm_name: string | null
          assumptions: string | null
          code: string
          created_at: string
          id: string
          is_public: boolean
          limitations: string | null
          name_th: string
          purpose: string | null
          reference_url: string | null
          updated_at: string
          version: string
        }
        Insert: {
          academic_method: string
          algorithm_name?: string | null
          assumptions?: string | null
          code: string
          created_at?: string
          id?: string
          is_public?: boolean
          limitations?: string | null
          name_th: string
          purpose?: string | null
          reference_url?: string | null
          updated_at?: string
          version?: string
        }
        Update: {
          academic_method?: string
          algorithm_name?: string | null
          assumptions?: string | null
          code?: string
          created_at?: string
          id?: string
          is_public?: boolean
          limitations?: string | null
          name_th?: string
          purpose?: string | null
          reference_url?: string | null
          updated_at?: string
          version?: string
        }
        Relationships: []
      }
      app_settings: {
        Row: {
          key: string
          updated_at: string
          value: Json
        }
        Insert: {
          key: string
          updated_at?: string
          value: Json
        }
        Update: {
          key?: string
          updated_at?: string
          value?: Json
        }
        Relationships: []
      }
      audit_events: {
        Row: {
          action: string
          actor_id: string | null
          created_at: string
          entity_id: string | null
          entity_type: string
          id: string
          metadata: Json
        }
        Insert: {
          action: string
          actor_id?: string | null
          created_at?: string
          entity_id?: string | null
          entity_type: string
          id?: string
          metadata?: Json
        }
        Update: {
          action?: string
          actor_id?: string | null
          created_at?: string
          entity_id?: string | null
          entity_type?: string
          id?: string
          metadata?: Json
        }
        Relationships: []
      }
      corrections: {
        Row: {
          created_at: string
          from_version: number
          id: string
          reason: string
          report_id: string
          to_version: number
        }
        Insert: {
          created_at?: string
          from_version: number
          id?: string
          reason: string
          report_id: string
          to_version: number
        }
        Update: {
          created_at?: string
          from_version?: number
          id?: string
          reason?: string
          report_id?: string
          to_version?: number
        }
        Relationships: [
          {
            foreignKeyName: "corrections_report_id_fkey"
            columns: ["report_id"]
            isOneToOne: false
            referencedRelation: "reports"
            referencedColumns: ["id"]
          },
        ]
      }
      districts: {
        Row: {
          boundary_geojson: Json | null
          boundary_source_owner: string | null
          boundary_source_url: string | null
          boundary_status: string
          boundary_verified_at: string | null
          centroid_geojson: Json | null
          created_at: string
          id: string
          is_active: boolean
          name_en: string | null
          name_th: string
          official_code: string | null
          province_code: string
          slug: string
          sort_order: number
          updated_at: string
        }
        Insert: {
          boundary_geojson?: Json | null
          boundary_source_owner?: string | null
          boundary_source_url?: string | null
          boundary_status?: string
          boundary_verified_at?: string | null
          centroid_geojson?: Json | null
          created_at?: string
          id?: string
          is_active?: boolean
          name_en?: string | null
          name_th: string
          official_code?: string | null
          province_code?: string
          slug: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          boundary_geojson?: Json | null
          boundary_source_owner?: string | null
          boundary_source_url?: string | null
          boundary_status?: string
          boundary_verified_at?: string | null
          centroid_geojson?: Json | null
          created_at?: string
          id?: string
          is_active?: boolean
          name_en?: string | null
          name_th?: string
          official_code?: string | null
          province_code?: string
          slug?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      editions: {
        Row: {
          created_at: string
          edition_date: string
          id: string
          is_demo: boolean
          name: string
          published_at: string
          slot: string
          status: string
        }
        Insert: {
          created_at?: string
          edition_date: string
          id?: string
          is_demo?: boolean
          name: string
          published_at?: string
          slot: string
          status?: string
        }
        Update: {
          created_at?: string
          edition_date?: string
          id?: string
          is_demo?: boolean
          name?: string
          published_at?: string
          slot?: string
          status?: string
        }
        Relationships: []
      }
      indicator_observations: {
        Row: {
          as_of: string
          claim_type: string
          comparison_value: number | null
          created_at: string
          district_id: string | null
          id: string
          indicator_id: string
          lower_bound: number | null
          observation_key: string
          period_end: string
          period_start: string
          provenance: Json
          quality_note: string | null
          quality_status: string
          report_id: string | null
          retrieved_at: string | null
          source_id: string | null
          status_level: string
          target_value: number | null
          updated_at: string
          upper_bound: number | null
          value: number | null
        }
        Insert: {
          as_of?: string
          claim_type?: string
          comparison_value?: number | null
          created_at?: string
          district_id?: string | null
          id?: string
          indicator_id: string
          lower_bound?: number | null
          observation_key: string
          period_end: string
          period_start: string
          provenance?: Json
          quality_note?: string | null
          quality_status?: string
          report_id?: string | null
          retrieved_at?: string | null
          source_id?: string | null
          status_level?: string
          target_value?: number | null
          updated_at?: string
          upper_bound?: number | null
          value?: number | null
        }
        Update: {
          as_of?: string
          claim_type?: string
          comparison_value?: number | null
          created_at?: string
          district_id?: string | null
          id?: string
          indicator_id?: string
          lower_bound?: number | null
          observation_key?: string
          period_end?: string
          period_start?: string
          provenance?: Json
          quality_note?: string | null
          quality_status?: string
          report_id?: string | null
          retrieved_at?: string | null
          source_id?: string | null
          status_level?: string
          target_value?: number | null
          updated_at?: string
          upper_bound?: number | null
          value?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "indicator_observations_district_id_fkey"
            columns: ["district_id"]
            isOneToOne: false
            referencedRelation: "districts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "indicator_observations_indicator_id_fkey"
            columns: ["indicator_id"]
            isOneToOne: false
            referencedRelation: "indicators"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "indicator_observations_report_id_fkey"
            columns: ["report_id"]
            isOneToOne: false
            referencedRelation: "reports"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "indicator_observations_source_id_fkey"
            columns: ["source_id"]
            isOneToOne: false
            referencedRelation: "sources"
            referencedColumns: ["id"]
          },
        ]
      }
      indicators: {
        Row: {
          aggregation_method: string
          code: string
          created_at: string
          description_th: string | null
          id: string
          is_active: boolean
          name_th: string
          normalization_basis: string | null
          polarity: string
          preferred_visual: string
          sector_slug: string | null
          short_name_th: string | null
          source_owner: string | null
          source_url: string | null
          threshold_spec: Json
          unit: string
          updated_at: string
          value_type: string
        }
        Insert: {
          aggregation_method?: string
          code: string
          created_at?: string
          description_th?: string | null
          id?: string
          is_active?: boolean
          name_th: string
          normalization_basis?: string | null
          polarity?: string
          preferred_visual?: string
          sector_slug?: string | null
          short_name_th?: string | null
          source_owner?: string | null
          source_url?: string | null
          threshold_spec?: Json
          unit: string
          updated_at?: string
          value_type?: string
        }
        Update: {
          aggregation_method?: string
          code?: string
          created_at?: string
          description_th?: string | null
          id?: string
          is_active?: boolean
          name_th?: string
          normalization_basis?: string | null
          polarity?: string
          preferred_visual?: string
          sector_slug?: string | null
          short_name_th?: string | null
          source_owner?: string | null
          source_url?: string | null
          threshold_spec?: Json
          unit?: string
          updated_at?: string
          value_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "indicators_sector_slug_fkey"
            columns: ["sector_slug"]
            isOneToOne: false
            referencedRelation: "sectors"
            referencedColumns: ["slug"]
          },
        ]
      }
      pipeline_runs: {
        Row: {
          created_at: string
          engine_model: string | null
          engine_provider: string | null
          error_message: string | null
          finished_at: string | null
          id: string
          prompt_version: string | null
          report_count: number
          run_date: string
          run_key: string
          schema_version: string | null
          slot: string
          source_count: number
          started_at: string
          status: string
          warning_count: number
        }
        Insert: {
          created_at?: string
          engine_model?: string | null
          engine_provider?: string | null
          error_message?: string | null
          finished_at?: string | null
          id?: string
          prompt_version?: string | null
          report_count?: number
          run_date?: string
          run_key: string
          schema_version?: string | null
          slot: string
          source_count?: number
          started_at?: string
          status?: string
          warning_count?: number
        }
        Update: {
          created_at?: string
          engine_model?: string | null
          engine_provider?: string | null
          error_message?: string | null
          finished_at?: string | null
          id?: string
          prompt_version?: string | null
          report_count?: number
          run_date?: string
          run_key?: string
          schema_version?: string | null
          slot?: string
          source_count?: number
          started_at?: string
          status?: string
          warning_count?: number
        }
        Relationships: []
      }
      profiles: {
        Row: {
          created_at: string
          display_name: string | null
          email: string | null
          id: string
          is_staging: boolean
          updated_at: string
        }
        Insert: {
          created_at?: string
          display_name?: string | null
          email?: string | null
          id: string
          is_staging?: boolean
          updated_at?: string
        }
        Update: {
          created_at?: string
          display_name?: string | null
          email?: string | null
          id?: string
          is_staging?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      report_assets: {
        Row: {
          bucket_id: string
          caption: string | null
          created_at: string
          id: string
          min_tier: string
          object_path: string
          report_id: string
        }
        Insert: {
          bucket_id?: string
          caption?: string | null
          created_at?: string
          id?: string
          min_tier?: string
          object_path: string
          report_id: string
        }
        Update: {
          bucket_id?: string
          caption?: string | null
          created_at?: string
          id?: string
          min_tier?: string
          object_path?: string
          report_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "report_assets_min_tier_fkey"
            columns: ["min_tier"]
            isOneToOne: false
            referencedRelation: "subscription_tiers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "report_assets_report_id_fkey"
            columns: ["report_id"]
            isOneToOne: false
            referencedRelation: "reports"
            referencedColumns: ["id"]
          },
        ]
      }
      report_sources: {
        Row: {
          note: string | null
          report_version_id: string
          source_id: string
        }
        Insert: {
          note?: string | null
          report_version_id: string
          source_id: string
        }
        Update: {
          note?: string | null
          report_version_id?: string
          source_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "report_sources_report_version_id_fkey"
            columns: ["report_version_id"]
            isOneToOne: false
            referencedRelation: "report_versions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "report_sources_source_id_fkey"
            columns: ["source_id"]
            isOneToOne: false
            referencedRelation: "sources"
            referencedColumns: ["id"]
          },
        ]
      }
      report_versions: {
        Row: {
          body_affected: string
          body_evidence: string
          body_next: string
          body_what_changed: string
          claim_type: string
          confidence_note: string | null
          correction_note: string | null
          created_at: string
          engine_model: string | null
          engine_provider: string | null
          id: string
          is_current: boolean
          method_id: string | null
          method_note: string | null
          prompt_version: string | null
          published_at: string
          read_minutes: number
          report_id: string
          retrieved_at: string
          schema_version: string | null
          uncertainty: string | null
          validation_status: string | null
          version: number
          version_status: string
          word_count: number
        }
        Insert: {
          body_affected: string
          body_evidence: string
          body_next: string
          body_what_changed: string
          claim_type?: string
          confidence_note?: string | null
          correction_note?: string | null
          created_at?: string
          engine_model?: string | null
          engine_provider?: string | null
          id?: string
          is_current?: boolean
          method_id?: string | null
          method_note?: string | null
          prompt_version?: string | null
          published_at?: string
          read_minutes?: number
          report_id: string
          retrieved_at?: string
          schema_version?: string | null
          uncertainty?: string | null
          validation_status?: string | null
          version?: number
          version_status?: string
          word_count?: number
        }
        Update: {
          body_affected?: string
          body_evidence?: string
          body_next?: string
          body_what_changed?: string
          claim_type?: string
          confidence_note?: string | null
          correction_note?: string | null
          created_at?: string
          engine_model?: string | null
          engine_provider?: string | null
          id?: string
          is_current?: boolean
          method_id?: string | null
          method_note?: string | null
          prompt_version?: string | null
          published_at?: string
          read_minutes?: number
          report_id?: string
          retrieved_at?: string
          schema_version?: string | null
          uncertainty?: string | null
          validation_status?: string | null
          version?: number
          version_status?: string
          word_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "report_versions_method_id_fkey"
            columns: ["method_id"]
            isOneToOne: false
            referencedRelation: "analysis_methods"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "report_versions_report_id_fkey"
            columns: ["report_id"]
            isOneToOne: false
            referencedRelation: "reports"
            referencedColumns: ["id"]
          },
        ]
      }
      reports: {
        Row: {
          as_of: string
          created_at: string
          dek: string
          edition_id: string
          generated_by: string | null
          headline: string
          id: string
          impact_teaser: string | null
          is_demo: boolean
          key_figure: string | null
          key_figure_label: string | null
          kind: string
          min_tier: string
          pipeline_run_id: string | null
          review_note: string | null
          review_status: string | null
          reviewed_at: string | null
          sector_slug: string
          sort_order: number
          status: string
          status_level: string
          trend: string | null
          updated_at: string
        }
        Insert: {
          as_of?: string
          created_at?: string
          dek: string
          edition_id: string
          generated_by?: string | null
          headline: string
          id?: string
          impact_teaser?: string | null
          is_demo?: boolean
          key_figure?: string | null
          key_figure_label?: string | null
          kind?: string
          min_tier?: string
          pipeline_run_id?: string | null
          review_note?: string | null
          review_status?: string | null
          reviewed_at?: string | null
          sector_slug: string
          sort_order?: number
          status?: string
          status_level?: string
          trend?: string | null
          updated_at?: string
        }
        Update: {
          as_of?: string
          created_at?: string
          dek?: string
          edition_id?: string
          generated_by?: string | null
          headline?: string
          id?: string
          impact_teaser?: string | null
          is_demo?: boolean
          key_figure?: string | null
          key_figure_label?: string | null
          kind?: string
          min_tier?: string
          pipeline_run_id?: string | null
          review_note?: string | null
          review_status?: string | null
          reviewed_at?: string | null
          sector_slug?: string
          sort_order?: number
          status?: string
          status_level?: string
          trend?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "reports_edition_id_fkey"
            columns: ["edition_id"]
            isOneToOne: false
            referencedRelation: "editions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reports_min_tier_fkey"
            columns: ["min_tier"]
            isOneToOne: false
            referencedRelation: "subscription_tiers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reports_pipeline_run_id_fkey"
            columns: ["pipeline_run_id"]
            isOneToOne: false
            referencedRelation: "pipeline_runs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reports_sector_slug_fkey"
            columns: ["sector_slug"]
            isOneToOne: false
            referencedRelation: "sectors"
            referencedColumns: ["slug"]
          },
        ]
      }
      sectors: {
        Row: {
          created_at: string
          name: string
          short_name: string | null
          slug: string
          sort_order: number
        }
        Insert: {
          created_at?: string
          name: string
          short_name?: string | null
          slug: string
          sort_order?: number
        }
        Update: {
          created_at?: string
          name?: string
          short_name?: string | null
          slug?: string
          sort_order?: number
        }
        Relationships: []
      }
      sources: {
        Row: {
          access_note: string | null
          code: string
          created_at: string
          id: string
          is_demo: boolean
          is_primary: boolean
          last_verified_at: string | null
          licence_note: string | null
          name: string
          owner: string | null
          published_at: string | null
          reliability: string | null
          retrieved_at: string | null
          source_type: string | null
          url: string | null
        }
        Insert: {
          access_note?: string | null
          code: string
          created_at?: string
          id?: string
          is_demo?: boolean
          is_primary?: boolean
          last_verified_at?: string | null
          licence_note?: string | null
          name: string
          owner?: string | null
          published_at?: string | null
          reliability?: string | null
          retrieved_at?: string | null
          source_type?: string | null
          url?: string | null
        }
        Update: {
          access_note?: string | null
          code?: string
          created_at?: string
          id?: string
          is_demo?: boolean
          is_primary?: boolean
          last_verified_at?: string | null
          licence_note?: string | null
          name?: string
          owner?: string | null
          published_at?: string | null
          reliability?: string | null
          retrieved_at?: string | null
          source_type?: string | null
          url?: string | null
        }
        Relationships: []
      }
      subscription_tiers: {
        Row: {
          created_at: string
          description: string | null
          id: string
          name: string
          rank: number
        }
        Insert: {
          created_at?: string
          description?: string | null
          id: string
          name: string
          rank: number
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          name?: string
          rank?: number
        }
        Relationships: []
      }
      user_entitlements: {
        Row: {
          created_at: string
          ends_at: string | null
          id: string
          is_staging: boolean
          starts_at: string
          status: string
          tier_id: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          ends_at?: string | null
          id?: string
          is_staging?: boolean
          starts_at?: string
          status?: string
          tier_id?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          ends_at?: string | null
          id?: string
          is_staging?: boolean
          starts_at?: string
          status?: string
          tier_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_entitlements_tier_id_fkey"
            columns: ["tier_id"]
            isOneToOne: false
            referencedRelation: "subscription_tiers"
            referencedColumns: ["id"]
          },
        ]
      }
      user_preferences: {
        Row: {
          audience_role: string | null
          created_at: string
          onboarding_completed: boolean
          preferred_district: string | null
          preferred_sectors: string[]
          reading_mode: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          audience_role?: string | null
          created_at?: string
          onboarding_completed?: boolean
          preferred_district?: string | null
          preferred_sectors?: string[]
          reading_mode?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          audience_role?: string | null
          created_at?: string
          onboarding_completed?: boolean
          preferred_district?: string | null
          preferred_sectors?: string[]
          reading_mode?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      can_read_report: { Args: { _report_id: string }; Returns: boolean }
      current_tier_rank: { Args: never; Returns: number }
      get_public_latest_pipeline_status: {
        Args: never
        Returns: {
          engine_model: string
          engine_provider: string
          finished_at: string
          prompt_version: string
          report_count: number
          run_date: string
          schema_version: string
          slot: string
          source_count: number
          status: string
          warning_count: number
        }[]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_open_pilot: { Args: never; Returns: boolean }
    }
    Enums: {
      app_role: "system_admin"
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
      app_role: ["system_admin"],
    },
  },
} as const
