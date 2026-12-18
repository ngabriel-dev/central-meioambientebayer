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
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      analise_paineis: {
        Row: {
          atributo_id: string | null
          created_at: string
          dimensao: string
          fonte: string
          id: string
          metrica: string
          titulo: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          atributo_id?: string | null
          created_at?: string
          dimensao: string
          fonte: string
          id?: string
          metrica: string
          titulo: string
          user_id: string
        }
        Update: {
          atributo_id?: string | null
          created_at?: string
          dimensao?: string
          fonte?: string
          id?: string
          metrica?: string
          titulo?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "analise_paineis_atributo_id_fkey"
            columns: ["atributo_id"]
            isOneToOne: false
            referencedRelation: "saida_atributos"
            referencedColumns: ["id"]
          },
        ]
      }
      app_settings: {
        Row: {
          key: string
          updated_at: string
          updated_by: string | null
          value: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          key: string
          updated_at?: string
          updated_by?: string | null
          value: NonNullable<Json>
        }
        Update: {
          key?: string
          updated_at?: string
          updated_by?: string | null
          value?: NonNullable<Json>
        }
        Relationships: []
      }
      collections: {
        Row: {
          collection_date: string
          created_at: string
          id: string
          item_name: string
          notes: string | null
          period: Database["public"]["Enums"]["period_type"]
          photo_urls: string[]
          updated_at: string
          user_id: string
          weight_kg: number
        }
        ComputedFields: never
        Insert: {
          collection_date?: string
          created_at?: string
          id?: string
          item_name: string
          notes?: string | null
          period?: Database["public"]["Enums"]["period_type"]
          photo_urls?: string[]
          updated_at?: string
          user_id: string
          weight_kg?: number
        }
        Update: {
          collection_date?: string
          created_at?: string
          id?: string
          item_name?: string
          notes?: string | null
          period?: Database["public"]["Enums"]["period_type"]
          photo_urls?: string[]
          updated_at?: string
          user_id?: string
          weight_kg?: number
        }
        Relationships: []
      }
      destinacao_backups: {
        Row: {
          created_at: string
          id: string
          motivo: string
          pallets: NonNullable<Json>
          registros: NonNullable<Json>
          tratamento: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          motivo: string
          pallets?: NonNullable<Json>
          registros: NonNullable<Json>
          tratamento: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          motivo?: string
          pallets?: NonNullable<Json>
          registros?: NonNullable<Json>
          tratamento?: string
          user_id?: string | null
        }
        Relationships: []
      }
      destinacao_registros: {
        Row: {
          arquivado: boolean
          chave: string
          created_at: string
          data: string | null
          descricao: string | null
          destino: string | null
          detalhes: NonNullable<Json>
          fer: string | null
          id: string
          mtr: string | null
          origem: string
          peso_kg: number
          residuo: string
          situacao: string
          tratamento: string
          unidades: number | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          arquivado?: boolean
          chave: string
          created_at?: string
          data?: string | null
          descricao?: string | null
          destino?: string | null
          detalhes?: NonNullable<Json>
          fer?: string | null
          id?: string
          mtr?: string | null
          origem?: string
          peso_kg: number
          residuo: string
          situacao?: string
          tratamento: string
          unidades?: number | null
          user_id: string
        }
        Update: {
          arquivado?: boolean
          chave?: string
          created_at?: string
          data?: string | null
          descricao?: string | null
          destino?: string | null
          detalhes?: NonNullable<Json>
          fer?: string | null
          id?: string
          mtr?: string | null
          origem?: string
          peso_kg?: number
          residuo?: string
          situacao?: string
          tratamento?: string
          unidades?: number | null
          user_id?: string
        }
        Relationships: []
      }
      effluent_readings: {
        Row: {
          created_at: string
          id: string
          notes: string | null
          photo_urls: string[]
          point_number: number
          reading_date: string
          tank: Database["public"]["Enums"]["effluent_tank"]
          updated_at: string
          user_id: string
          volume_m3: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          notes?: string | null
          photo_urls?: string[]
          point_number: number
          reading_date?: string
          tank: Database["public"]["Enums"]["effluent_tank"]
          updated_at?: string
          user_id: string
          volume_m3?: number
        }
        Update: {
          created_at?: string
          id?: string
          notes?: string | null
          photo_urls?: string[]
          point_number?: number
          reading_date?: string
          tank?: Database["public"]["Enums"]["effluent_tank"]
          updated_at?: string
          user_id?: string
          volume_m3?: number
        }
        Relationships: []
      }
      incineracao_pallets: {
        Row: {
          liquido_kg: number | null
          pallet: number
          peso_sem_tara_kg: number | null
          solido_kg: number | null
          tara_pallet_kg: number | null
          total_kg: number | null
          volumes: number | null
        }
        ComputedFields: never
        Insert: {
          liquido_kg?: number | null
          pallet: number
          peso_sem_tara_kg?: number | null
          solido_kg?: number | null
          tara_pallet_kg?: number | null
          total_kg?: number | null
          volumes?: number | null
        }
        Update: {
          liquido_kg?: number | null
          pallet?: number
          peso_sem_tara_kg?: number | null
          solido_kg?: number | null
          tara_pallet_kg?: number | null
          total_kg?: number | null
          volumes?: number | null
        }
        Relationships: []
      }
      organicos_historico: {
        Row: {
          data: string
          id: number
          local_coleta: string | null
          observacoes: string | null
          peso_kg: number | null
          residuo: string | null
          volume_adubo: number | null
          volume_compactado: number | null
          volume_compostado: number | null
        }
        ComputedFields: never
        Insert: {
          data: string
          id?: number
          local_coleta?: string | null
          observacoes?: string | null
          peso_kg?: number | null
          residuo?: string | null
          volume_adubo?: number | null
          volume_compactado?: number | null
          volume_compostado?: number | null
        }
        Update: {
          data?: string
          id?: number
          local_coleta?: string | null
          observacoes?: string | null
          peso_kg?: number | null
          residuo?: string | null
          volume_adubo?: number | null
          volume_compactado?: number | null
          volume_compostado?: number | null
        }
        Relationships: []
      }
      residuos_mtr: {
        Row: {
          acondicionamento: string | null
          atributos: NonNullable<Json>
          categoria_residuo: string | null
          cdf: string | null
          classe: string | null
          codigo_residuo: string | null
          created_at: string
          data: string
          data_recebimento: string | null
          destino: string | null
          gerador: string | null
          id: number
          justificativa: string | null
          lote_carga: string | null
          motorista: string | null
          mtr: string
          observacao: string | null
          origem: string
          peso_indicado_kg: number | null
          peso_kg: number | null
          placa: string | null
          qtd_acondicionamento: number | null
          quantidade: number | null
          residuo: string | null
          situacao: string
          tecnologia_destinacao: string | null
          tipo_veiculo: string | null
          transportador: string | null
          unidade: string | null
          updated_at: string
          user_id: string | null
          usuario: string | null
          volume_m3: number | null
        }
        ComputedFields: never
        Insert: {
          acondicionamento?: string | null
          atributos?: NonNullable<Json>
          categoria_residuo?: string | null
          cdf?: string | null
          classe?: string | null
          codigo_residuo?: string | null
          created_at?: string
          data: string
          data_recebimento?: string | null
          destino?: string | null
          gerador?: string | null
          id?: number
          justificativa?: string | null
          lote_carga?: string | null
          motorista?: string | null
          mtr: string
          observacao?: string | null
          origem?: string
          peso_indicado_kg?: number | null
          peso_kg?: number | null
          placa?: string | null
          qtd_acondicionamento?: number | null
          quantidade?: number | null
          residuo?: string | null
          situacao?: string
          tecnologia_destinacao?: string | null
          tipo_veiculo?: string | null
          transportador?: string | null
          unidade?: string | null
          updated_at?: string
          user_id?: string | null
          usuario?: string | null
          volume_m3?: number | null
        }
        Update: {
          acondicionamento?: string | null
          atributos?: NonNullable<Json>
          categoria_residuo?: string | null
          cdf?: string | null
          classe?: string | null
          codigo_residuo?: string | null
          created_at?: string
          data?: string
          data_recebimento?: string | null
          destino?: string | null
          gerador?: string | null
          id?: number
          justificativa?: string | null
          lote_carga?: string | null
          motorista?: string | null
          mtr?: string
          observacao?: string | null
          origem?: string
          peso_indicado_kg?: number | null
          peso_kg?: number | null
          placa?: string | null
          qtd_acondicionamento?: number | null
          quantidade?: number | null
          residuo?: string | null
          situacao?: string
          tecnologia_destinacao?: string | null
          tipo_veiculo?: string | null
          transportador?: string | null
          unidade?: string | null
          updated_at?: string
          user_id?: string | null
          usuario?: string | null
          volume_m3?: number | null
        }
        Relationships: []
      }
      saida_atributos: {
        Row: {
          created_at: string
          id: string
          nome: string
          tipo: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          nome: string
          tipo: string
        }
        Update: {
          created_at?: string
          id?: string
          nome?: string
          tipo?: string
        }
        Relationships: []
      }
      sincronizacoes_planilhas: {
        Row: {
          atualizados: number
          created_at: string
          erros: number
          id: string
          ignorados: number
          inseridos: number
          nome_arquivo: string
          origem: string
          tratamento: string
          usuario_email: string
          usuario_id: string
        }
        ComputedFields: never
        Insert: {
          atualizados?: number
          created_at?: string
          erros?: number
          id?: string
          ignorados?: number
          inseridos?: number
          nome_arquivo: string
          origem?: string
          tratamento: string
          usuario_email?: string
          usuario_id: string
        }
        Update: {
          atualizados?: number
          created_at?: string
          erros?: number
          id?: string
          ignorados?: number
          inseridos?: number
          nome_arquivo?: string
          origem?: string
          tratamento?: string
          usuario_email?: string
          usuario_id?: string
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
        ComputedFields: never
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
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      import_destinacao:
        | {
            Args: {
              p_confirmacao?: boolean
              p_rows: Json
              p_substituir?: boolean
              p_tratamento: string
            }
            Returns: Json
          }
        | {
            Args: {
              p_confirmacao: boolean
              p_erros?: number
              p_nome_arquivo: string
              p_rows: Json
              p_substituir: boolean
              p_tratamento: string
            }
            Returns: Json
          }
    }
    Enums: {
      app_role: "admin" | "viewer"
      effluent_tank: "B5" | "B6"
      period_type: "daily" | "weekly" | "monthly"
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
      app_role: ["admin", "viewer"],
      effluent_tank: ["B5", "B6"],
      period_type: ["daily", "weekly", "monthly"],
    },
  },
} as const
