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
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      application_timeline: {
        Row: {
          application_id: string
          client_id: string | null
          created_at: string
          event_date: string
          id: string
          notes: string | null
          stage: string
          updated_by: string | null
        }
        Insert: {
          application_id: string
          client_id?: string | null
          created_at?: string
          event_date?: string
          id?: string
          notes?: string | null
          stage: string
          updated_by?: string | null
        }
        Update: {
          application_id?: string
          client_id?: string | null
          created_at?: string
          event_date?: string
          id?: string
          notes?: string | null
          stage?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "application_timeline_application_id_fkey"
            columns: ["application_id"]
            isOneToOne: false
            referencedRelation: "applications"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "application_timeline_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      applications: {
        Row: {
          applied_date: string
          candidate_id: string | null
          client_id: string | null
          company_name: string | null
          created_at: string
          ctc_offered: string | null
          experience: string | null
          id: string
          industry: string | null
          job_title: string
          location: string | null
          next_followup: string | null
          notes: string | null
          recruiter: string | null
          salary_max: number | null
          salary_min: number | null
          source: string | null
          status: string
          updated_at: string
          work_mode: string | null
        }
        Insert: {
          applied_date?: string
          candidate_id?: string | null
          client_id?: string | null
          company_name?: string | null
          created_at?: string
          ctc_offered?: string | null
          experience?: string | null
          id?: string
          industry?: string | null
          job_title: string
          location?: string | null
          next_followup?: string | null
          notes?: string | null
          recruiter?: string | null
          salary_max?: number | null
          salary_min?: number | null
          source?: string | null
          status?: string
          updated_at?: string
          work_mode?: string | null
        }
        Update: {
          applied_date?: string
          candidate_id?: string | null
          client_id?: string | null
          company_name?: string | null
          created_at?: string
          ctc_offered?: string | null
          experience?: string | null
          id?: string
          industry?: string | null
          job_title?: string
          location?: string | null
          next_followup?: string | null
          notes?: string | null
          recruiter?: string | null
          salary_max?: number | null
          salary_min?: number | null
          source?: string | null
          status?: string
          updated_at?: string
          work_mode?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "applications_candidate_id_fkey"
            columns: ["candidate_id"]
            isOneToOne: false
            referencedRelation: "candidates"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "applications_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_logs: {
        Row: {
          action: string
          actor_user_id: string | null
          created_at: string
          details: Json | null
          id: string
          target_id: string | null
          target_type: string | null
        }
        Insert: {
          action: string
          actor_user_id?: string | null
          created_at?: string
          details?: Json | null
          id?: string
          target_id?: string | null
          target_type?: string | null
        }
        Update: {
          action?: string
          actor_user_id?: string | null
          created_at?: string
          details?: Json | null
          id?: string
          target_id?: string | null
          target_type?: string | null
        }
        Relationships: []
      }
      calendar_events: {
        Row: {
          agenda: string | null
          client_id: string | null
          created_at: string
          created_by: string | null
          description: string | null
          duration_minutes: number | null
          end_time: string | null
          event_date: string
          event_time: string | null
          hr_contact_id: string | null
          id: string
          location: string | null
          meeting_link: string | null
          meeting_type: string | null
          notes: string | null
          recurrence: string | null
          reminder_minutes: number | null
          status: string | null
          title: string
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          agenda?: string | null
          client_id?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          duration_minutes?: number | null
          end_time?: string | null
          event_date: string
          event_time?: string | null
          hr_contact_id?: string | null
          id?: string
          location?: string | null
          meeting_link?: string | null
          meeting_type?: string | null
          notes?: string | null
          recurrence?: string | null
          reminder_minutes?: number | null
          status?: string | null
          title: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          agenda?: string | null
          client_id?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          duration_minutes?: number | null
          end_time?: string | null
          event_date?: string
          event_time?: string | null
          hr_contact_id?: string | null
          id?: string
          location?: string | null
          meeting_link?: string | null
          meeting_type?: string | null
          notes?: string | null
          recurrence?: string | null
          reminder_minutes?: number | null
          status?: string | null
          title?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "calendar_events_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "calendar_events_hr_contact_id_fkey"
            columns: ["hr_contact_id"]
            isOneToOne: false
            referencedRelation: "hr_communications"
            referencedColumns: ["id"]
          },
        ]
      }
      candidates: {
        Row: {
          avatar_url: string | null
          client_id: string | null
          created_at: string
          current_company: string | null
          email: string | null
          full_name: string
          id: string
          location: string | null
          phone: string | null
          skills: string | null
          source: string | null
        }
        Insert: {
          avatar_url?: string | null
          client_id?: string | null
          created_at?: string
          current_company?: string | null
          email?: string | null
          full_name: string
          id?: string
          location?: string | null
          phone?: string | null
          skills?: string | null
          source?: string | null
        }
        Update: {
          avatar_url?: string | null
          client_id?: string | null
          created_at?: string
          current_company?: string | null
          email?: string | null
          full_name?: string
          id?: string
          location?: string | null
          phone?: string | null
          skills?: string | null
          source?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "candidates_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      clients: {
        Row: {
          contact_person: string | null
          created_at: string
          email: string | null
          id: string
          industry: string | null
          location: string | null
          logo_url: string | null
          name: string
          notes: string | null
          owner_user_id: string | null
          phone: string | null
          status: string
          updated_at: string
          website: string | null
        }
        Insert: {
          contact_person?: string | null
          created_at?: string
          email?: string | null
          id?: string
          industry?: string | null
          location?: string | null
          logo_url?: string | null
          name: string
          notes?: string | null
          owner_user_id?: string | null
          phone?: string | null
          status?: string
          updated_at?: string
          website?: string | null
        }
        Update: {
          contact_person?: string | null
          created_at?: string
          email?: string | null
          id?: string
          industry?: string | null
          location?: string | null
          logo_url?: string | null
          name?: string
          notes?: string | null
          owner_user_id?: string | null
          phone?: string | null
          status?: string
          updated_at?: string
          website?: string | null
        }
        Relationships: []
      }
      follow_ups: {
        Row: {
          channel: string
          client_id: string | null
          contact_name: string
          created_at: string
          done: boolean
          id: string
          notes: string | null
          scheduled_date: string
        }
        Insert: {
          channel: string
          client_id?: string | null
          contact_name: string
          created_at?: string
          done?: boolean
          id?: string
          notes?: string | null
          scheduled_date: string
        }
        Update: {
          channel?: string
          client_id?: string | null
          contact_name?: string
          created_at?: string
          done?: boolean
          id?: string
          notes?: string | null
          scheduled_date?: string
        }
        Relationships: [
          {
            foreignKeyName: "follow_ups_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      hr_communications: {
        Row: {
          channel: string
          client_id: string | null
          company: string | null
          connection_status: string | null
          created_at: string
          designation: string | null
          email: string | null
          hr_name: string
          id: string
          last_contact: string | null
          linkedin: string | null
          next_follow_up: string | null
          notes: string | null
          phone: string | null
          remarks: string | null
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          channel: string
          client_id?: string | null
          company?: string | null
          connection_status?: string | null
          created_at?: string
          designation?: string | null
          email?: string | null
          hr_name: string
          id?: string
          last_contact?: string | null
          linkedin?: string | null
          next_follow_up?: string | null
          notes?: string | null
          phone?: string | null
          remarks?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          channel?: string
          client_id?: string | null
          company?: string | null
          connection_status?: string | null
          created_at?: string
          designation?: string | null
          email?: string | null
          hr_name?: string
          id?: string
          last_contact?: string | null
          linkedin?: string | null
          next_follow_up?: string | null
          notes?: string | null
          phone?: string | null
          remarks?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "hr_communications_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      impersonation_logs: {
        Row: {
          action: string
          admin_email: string | null
          admin_user_id: string
          client_id: string
          client_name: string | null
          created_at: string
          id: string
        }
        Insert: {
          action: string
          admin_email?: string | null
          admin_user_id: string
          client_id: string
          client_name?: string | null
          created_at?: string
          id?: string
        }
        Update: {
          action?: string
          admin_email?: string | null
          admin_user_id?: string
          client_id?: string
          client_name?: string | null
          created_at?: string
          id?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          client_id: string | null
          created_at: string
          current_company: string | null
          current_ctc: string | null
          doj: string | null
          email: string | null
          full_name: string | null
          id: string
          must_change_password: boolean
          phone: string | null
          status: string
          updated_at: string
        }
        Insert: {
          avatar_url?: string | null
          client_id?: string | null
          created_at?: string
          current_company?: string | null
          current_ctc?: string | null
          doj?: string | null
          email?: string | null
          full_name?: string | null
          id: string
          must_change_password?: boolean
          phone?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          client_id?: string | null
          created_at?: string
          current_company?: string | null
          current_ctc?: string | null
          doj?: string | null
          email?: string | null
          full_name?: string | null
          id?: string
          must_change_password?: boolean
          phone?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "profiles_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      sub_admin_clients: {
        Row: {
          assigned_at: string
          assigned_by: string | null
          client_id: string
          id: string
          sub_admin_user_id: string
        }
        Insert: {
          assigned_at?: string
          assigned_by?: string | null
          client_id: string
          id?: string
          sub_admin_user_id: string
        }
        Update: {
          assigned_at?: string
          assigned_by?: string | null
          client_id?: string
          id?: string
          sub_admin_user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "sub_admin_clients_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      target_companies: {
        Row: {
          client_id: string | null
          company_name: string
          country: string | null
          created_at: string
          current_stage: string | null
          hiring_status: string | null
          id: string
          industry: string | null
          last_activity: string | null
          location: string | null
          remarks: string | null
          updated_at: string
          website: string | null
        }
        Insert: {
          client_id?: string | null
          company_name: string
          country?: string | null
          created_at?: string
          current_stage?: string | null
          hiring_status?: string | null
          id?: string
          industry?: string | null
          last_activity?: string | null
          location?: string | null
          remarks?: string | null
          updated_at?: string
          website?: string | null
        }
        Update: {
          client_id?: string | null
          company_name?: string
          country?: string | null
          created_at?: string
          current_stage?: string | null
          hiring_status?: string | null
          id?: string
          industry?: string | null
          last_activity?: string | null
          location?: string | null
          remarks?: string | null
          updated_at?: string
          website?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "target_companies_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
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
      can_access_client: {
        Args: { _client_id: string; _user_id: string }
        Returns: boolean
      }
      can_write_client: {
        Args: { _client_id: string; _user_id: string }
        Returns: boolean
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      sub_admin_has_client: {
        Args: { _client_id: string; _user_id: string }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "admin" | "client" | "sub_admin"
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
      app_role: ["admin", "client", "sub_admin"],
    },
  },
} as const
