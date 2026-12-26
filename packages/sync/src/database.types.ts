export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  public: {
    Tables: {
      ask_usage: {
        Row: {
          calls: number;
          day: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          calls?: number;
          day: string;
          user_id: string;
        };
        Update: {
          calls?: number;
          day?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      bill_periods: {
        Row: {
          amount_centavos: number | null;
          bill_id: string;
          deleted_at: string | null;
          due_on: string;
          household_id: string;
          id: string;
          last_mutation_id: string | null;
          rev: number;
          updated_at: string;
          usage_quantity: number | null;
          usage_unit: string | null;
        };
        ComputedFields: never;
        Insert: {
          amount_centavos?: number | null;
          bill_id: string;
          deleted_at?: string | null;
          due_on: string;
          household_id: string;
          id: string;
          last_mutation_id?: string | null;
          rev?: number;
          updated_at?: string;
          usage_quantity?: number | null;
          usage_unit?: string | null;
        };
        Update: {
          amount_centavos?: number | null;
          bill_id?: string;
          deleted_at?: string | null;
          due_on?: string;
          household_id?: string;
          id?: string;
          last_mutation_id?: string | null;
          rev?: number;
          updated_at?: string;
          usage_quantity?: number | null;
          usage_unit?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "bill_periods_household_id_bill_id_fkey";
            columns: ["household_id", "bill_id"];
            isOneToOne: false;
            referencedRelation: "bills";
            referencedColumns: ["household_id", "id"];
          },
          {
            foreignKeyName: "bill_periods_household_id_fkey";
            columns: ["household_id"];
            isOneToOne: false;
            referencedRelation: "households";
            referencedColumns: ["id"];
          },
        ];
      };
      bills: {
        Row: {
          account_label: string | null;
          category_id: string;
          default_amount_centavos: number | null;
          deleted_at: string | null;
          first_due_on: string;
          frequency: string;
          household_id: string;
          id: string;
          last_due_on: string | null;
          last_mutation_id: string | null;
          name: string;
          notes: string;
          provider: string | null;
          reminder_days: number[];
          rev: number;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          account_label?: string | null;
          category_id: string;
          default_amount_centavos?: number | null;
          deleted_at?: string | null;
          first_due_on: string;
          frequency: string;
          household_id: string;
          id: string;
          last_due_on?: string | null;
          last_mutation_id?: string | null;
          name: string;
          notes?: string;
          provider?: string | null;
          reminder_days?: number[];
          rev?: number;
          updated_at?: string;
        };
        Update: {
          account_label?: string | null;
          category_id?: string;
          default_amount_centavos?: number | null;
          deleted_at?: string | null;
          first_due_on?: string;
          frequency?: string;
          household_id?: string;
          id?: string;
          last_due_on?: string | null;
          last_mutation_id?: string | null;
          name?: string;
          notes?: string;
          provider?: string | null;
          reminder_days?: number[];
          rev?: number;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "bills_household_id_fkey";
            columns: ["household_id"];
            isOneToOne: false;
            referencedRelation: "households";
            referencedColumns: ["id"];
          },
        ];
      };
      budgets: {
        Row: {
          amount_centavos: number;
          category_id: string | null;
          deleted_at: string | null;
          from_month: string;
          household_id: string;
          id: string;
          last_mutation_id: string | null;
          rev: number;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          amount_centavos: number;
          category_id?: string | null;
          deleted_at?: string | null;
          from_month: string;
          household_id: string;
          id: string;
          last_mutation_id?: string | null;
          rev?: number;
          updated_at?: string;
        };
        Update: {
          amount_centavos?: number;
          category_id?: string | null;
          deleted_at?: string | null;
          from_month?: string;
          household_id?: string;
          id?: string;
          last_mutation_id?: string | null;
          rev?: number;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "budgets_household_id_fkey";
            columns: ["household_id"];
            isOneToOne: false;
            referencedRelation: "households";
            referencedColumns: ["id"];
          },
        ];
      };
      category_preferences: {
        Row: {
          built_in_id: string;
          deleted_at: string | null;
          hidden: boolean;
          household_id: string;
          id: string;
          last_mutation_id: string | null;
          renamed_to: string | null;
          rev: number;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          built_in_id: string;
          deleted_at?: string | null;
          hidden?: boolean;
          household_id: string;
          id: string;
          last_mutation_id?: string | null;
          renamed_to?: string | null;
          rev?: number;
          updated_at?: string;
        };
        Update: {
          built_in_id?: string;
          deleted_at?: string | null;
          hidden?: boolean;
          household_id?: string;
          id?: string;
          last_mutation_id?: string | null;
          renamed_to?: string | null;
          rev?: number;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "category_preferences_household_id_fkey";
            columns: ["household_id"];
            isOneToOne: false;
            referencedRelation: "households";
            referencedColumns: ["id"];
          },
        ];
      };
      custom_categories: {
        Row: {
          deleted_at: string | null;
          hidden: boolean;
          household_id: string;
          icon: string;
          id: string;
          kind: string;
          last_mutation_id: string | null;
          name: string;
          rev: number;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          deleted_at?: string | null;
          hidden?: boolean;
          household_id: string;
          icon: string;
          id: string;
          kind: string;
          last_mutation_id?: string | null;
          name: string;
          rev?: number;
          updated_at?: string;
        };
        Update: {
          deleted_at?: string | null;
          hidden?: boolean;
          household_id?: string;
          icon?: string;
          id?: string;
          kind?: string;
          last_mutation_id?: string | null;
          name?: string;
          rev?: number;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "custom_categories_household_id_fkey";
            columns: ["household_id"];
            isOneToOne: false;
            referencedRelation: "households";
            referencedColumns: ["id"];
          },
        ];
      };
      expenses: {
        Row: {
          amount_centavos: number;
          category_id: string;
          deleted_at: string | null;
          household_id: string;
          id: string;
          last_mutation_id: string | null;
          merchant: string;
          method: string;
          note: string;
          paid_by: string | null;
          rev: number;
          spent_on: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          amount_centavos: number;
          category_id: string;
          deleted_at?: string | null;
          household_id: string;
          id: string;
          last_mutation_id?: string | null;
          merchant?: string;
          method?: string;
          note?: string;
          paid_by?: string | null;
          rev?: number;
          spent_on: string;
          updated_at?: string;
        };
        Update: {
          amount_centavos?: number;
          category_id?: string;
          deleted_at?: string | null;
          household_id?: string;
          id?: string;
          last_mutation_id?: string | null;
          merchant?: string;
          method?: string;
          note?: string;
          paid_by?: string | null;
          rev?: number;
          spent_on?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "expenses_household_id_fkey";
            columns: ["household_id"];
            isOneToOne: false;
            referencedRelation: "households";
            referencedColumns: ["id"];
          },
        ];
      };
      household_invites: {
        Row: {
          code: string;
          created_by: string;
          expires_at: string;
          household_id: string;
          used_by: string | null;
        };
        ComputedFields: never;
        Insert: {
          code: string;
          created_by: string;
          expires_at?: string;
          household_id: string;
          used_by?: string | null;
        };
        Update: {
          code?: string;
          created_by?: string;
          expires_at?: string;
          household_id?: string;
          used_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "household_invites_household_id_fkey";
            columns: ["household_id"];
            isOneToOne: false;
            referencedRelation: "households";
            referencedColumns: ["id"];
          },
        ];
      };
      household_members: {
        Row: {
          display_name: string;
          household_id: string;
          joined_at: string;
          role: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          display_name: string;
          household_id: string;
          joined_at?: string;
          role: string;
          user_id: string;
        };
        Update: {
          display_name?: string;
          household_id?: string;
          joined_at?: string;
          role?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "household_members_household_id_fkey";
            columns: ["household_id"];
            isOneToOne: false;
            referencedRelation: "households";
            referencedColumns: ["id"];
          },
        ];
      };
      households: {
        Row: {
          created_at: string;
          created_by: string;
          currency: string;
          id: string;
          name: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          created_by: string;
          currency?: string;
          id: string;
          name: string;
        };
        Update: {
          created_at?: string;
          created_by?: string;
          currency?: string;
          id?: string;
          name?: string;
        };
        Relationships: [];
      };
      payments: {
        Row: {
          amount_centavos: number;
          bill_period_id: string;
          deleted_at: string | null;
          household_id: string;
          id: string;
          last_mutation_id: string | null;
          method: string;
          note: string;
          paid_by: string | null;
          paid_on: string;
          reference: string | null;
          rev: number;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          amount_centavos: number;
          bill_period_id: string;
          deleted_at?: string | null;
          household_id: string;
          id: string;
          last_mutation_id?: string | null;
          method?: string;
          note?: string;
          paid_by?: string | null;
          paid_on: string;
          reference?: string | null;
          rev?: number;
          updated_at?: string;
        };
        Update: {
          amount_centavos?: number;
          bill_period_id?: string;
          deleted_at?: string | null;
          household_id?: string;
          id?: string;
          last_mutation_id?: string | null;
          method?: string;
          note?: string;
          paid_by?: string | null;
          paid_on?: string;
          reference?: string | null;
          rev?: number;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "payments_household_id_bill_period_id_fkey";
            columns: ["household_id", "bill_period_id"];
            isOneToOne: false;
            referencedRelation: "bill_periods";
            referencedColumns: ["household_id", "id"];
          },
          {
            foreignKeyName: "payments_household_id_fkey";
            columns: ["household_id"];
            isOneToOne: false;
            referencedRelation: "households";
            referencedColumns: ["id"];
          },
        ];
      };
      receipts: {
        Row: {
          captured_at: string;
          deleted_at: string | null;
          height: number | null;
          household_id: string;
          id: string;
          kind: string;
          last_mutation_id: string | null;
          linked_entity: string | null;
          linked_id: string | null;
          mime_type: string;
          rev: number;
          size_bytes: number;
          updated_at: string;
          width: number | null;
        };
        ComputedFields: never;
        Insert: {
          captured_at: string;
          deleted_at?: string | null;
          height?: number | null;
          household_id: string;
          id: string;
          kind: string;
          last_mutation_id?: string | null;
          linked_entity?: string | null;
          linked_id?: string | null;
          mime_type: string;
          rev?: number;
          size_bytes: number;
          updated_at?: string;
          width?: number | null;
        };
        Update: {
          captured_at?: string;
          deleted_at?: string | null;
          height?: number | null;
          household_id?: string;
          id?: string;
          kind?: string;
          last_mutation_id?: string | null;
          linked_entity?: string | null;
          linked_id?: string | null;
          mime_type?: string;
          rev?: number;
          size_bytes?: number;
          updated_at?: string;
          width?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: "receipts_household_id_fkey";
            columns: ["household_id"];
            isOneToOne: false;
            referencedRelation: "households";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      create_household: { Args: { p_display_name: string; p_id: string; p_name: string }; Returns: undefined };
      create_invite: { Args: { p_household_id: string }; Returns: string };
      join_household: { Args: { p_code: string; p_display_name: string }; Returns: string };
      remove_member: { Args: { p_household_id: string; p_user_id: string }; Returns: undefined };
      set_member_role: { Args: { p_household_id: string; p_role: string; p_user_id: string }; Returns: undefined };
      use_ask_quota: { Args: Record<PropertyKey, never>; Returns: boolean };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {},
  },
} as const;
