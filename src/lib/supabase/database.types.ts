
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "graphql_public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "graphql":
{ Args: { "extensions"?: Json,"operationName"?: string,"query"?: string,"variables"?: Json }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "apartados": {
                  Row: {
                    "actividad": string,"codigo": string,"id": string,"nombre": string,"norma_id": string,"orden": number,"proceso": string
                  }
                  ComputedFields: never
                  Insert: {
                    "actividad"?: string,"codigo": string,"id"?: string,"nombre": string,"norma_id": string,"orden"?: number,"proceso"?: string
                  }
                  Update: {
                    "actividad"?: string,"codigo"?: string,"id"?: string,"nombre"?: string,"norma_id"?: string,"orden"?: number,"proceso"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "apartados_norma_id_fkey"
      columns: ["norma_id"]
isOneToOne: false
      referencedRelation: "normas"
      referencedColumns: ["id"]
    }
                  ]
                },"evaluaciones": {
                  Row: {
                    "cerrada": boolean,"creado_en": string,"estado": string,"evaluador_id": string | null,"fecha": string,"id": string,"norma_id": string,"organizacion_id": string,"porcentaje": number
                  }
                  ComputedFields: never
                  Insert: {
                    "cerrada"?: boolean,"creado_en"?: string,"estado"?: string,"evaluador_id"?: string | null,"fecha"?: string,"id"?: string,"norma_id": string,"organizacion_id": string,"porcentaje"?: number
                  }
                  Update: {
                    "cerrada"?: boolean,"creado_en"?: string,"estado"?: string,"evaluador_id"?: string | null,"fecha"?: string,"id"?: string,"norma_id"?: string,"organizacion_id"?: string,"porcentaje"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "evaluaciones_evaluador_id_fkey"
      columns: ["evaluador_id"]
isOneToOne: false
      referencedRelation: "usuarios"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "evaluaciones_norma_id_fkey"
      columns: ["norma_id"]
isOneToOne: false
      referencedRelation: "normas"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "evaluaciones_organizacion_id_fkey"
      columns: ["organizacion_id"]
isOneToOne: false
      referencedRelation: "organizaciones"
      referencedColumns: ["id"]
    }
                  ]
                },"evidencias": {
                  Row: {
                    "creado_en": string,"descripcion": string,"id": string,"respuesta_id": string,"ruta": string,"tipo": string
                  }
                  ComputedFields: never
                  Insert: {
                    "creado_en"?: string,"descripcion"?: string,"id"?: string,"respuesta_id": string,"ruta": string,"tipo": string
                  }
                  Update: {
                    "creado_en"?: string,"descripcion"?: string,"id"?: string,"respuesta_id"?: string,"ruta"?: string,"tipo"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "evidencias_respuesta_id_fkey"
      columns: ["respuesta_id"]
isOneToOne: false
      referencedRelation: "respuestas"
      referencedColumns: ["id"]
    }
                  ]
                },"familias": {
                  Row: {
                    "codigo": string,"descripcion": string,"id": string,"nombre": string
                  }
                  ComputedFields: never
                  Insert: {
                    "codigo": string,"descripcion"?: string,"id"?: string,"nombre": string
                  }
                  Update: {
                    "codigo"?: string,"descripcion"?: string,"id"?: string,"nombre"?: string
                  }
                  Relationships: [
                    
                  ]
                },"items": {
                  Row: {
                    "apartado_id": string,"codigo": string,"enunciado": string,"id": string,"orden": number,"producto_esperado": string,"rol_responsable": string
                  }
                  ComputedFields: never
                  Insert: {
                    "apartado_id": string,"codigo": string,"enunciado": string,"id"?: string,"orden"?: number,"producto_esperado"?: string,"rol_responsable"?: string
                  }
                  Update: {
                    "apartado_id"?: string,"codigo"?: string,"enunciado"?: string,"id"?: string,"orden"?: number,"producto_esperado"?: string,"rol_responsable"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "items_apartado_id_fkey"
      columns: ["apartado_id"]
isOneToOne: false
      referencedRelation: "apartados"
      referencedColumns: ["id"]
    }
                  ]
                },"normas": {
                  Row: {
                    "audiencia": string,"codigo": string,"contenido_principal": (string)[],"edicion": string,"enlace_oficial": string | null,"enlace_verificado_el": string | null,"familia_id": string,"fuentes": NonNullable<Json>,"id": string,"introduccion": string,"normas_vinculadas": (string)[],"orden": number,"perfiles": (string)[],"proposito": string,"slug": string,"tipo": string,"tipo_acceso": string | null,"titulo": string
                  }
                  ComputedFields: never
                  Insert: {
                    "audiencia"?: string,"codigo": string,"contenido_principal"?: (string)[],"edicion"?: string,"enlace_oficial"?: string | null,"enlace_verificado_el"?: string | null,"familia_id": string,"fuentes"?: NonNullable<Json>,"id"?: string,"introduccion"?: string,"normas_vinculadas"?: (string)[],"orden"?: number,"perfiles"?: (string)[],"proposito"?: string,"slug": string,"tipo": string,"tipo_acceso"?: string | null,"titulo": string
                  }
                  Update: {
                    "audiencia"?: string,"codigo"?: string,"contenido_principal"?: (string)[],"edicion"?: string,"enlace_oficial"?: string | null,"enlace_verificado_el"?: string | null,"familia_id"?: string,"fuentes"?: NonNullable<Json>,"id"?: string,"introduccion"?: string,"normas_vinculadas"?: (string)[],"orden"?: number,"perfiles"?: (string)[],"proposito"?: string,"slug"?: string,"tipo"?: string,"tipo_acceso"?: string | null,"titulo"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "normas_familia_id_fkey"
      columns: ["familia_id"]
isOneToOne: false
      referencedRelation: "familias"
      referencedColumns: ["id"]
    }
                  ]
                },"organizaciones": {
                  Row: {
                    "creado_en": string,"creado_por": string | null,"id": string,"nombre": string,"num_personas": number,"perfil_objetivo": string
                  }
                  ComputedFields: never
                  Insert: {
                    "creado_en"?: string,"creado_por"?: string | null,"id"?: string,"nombre": string,"num_personas": number,"perfil_objetivo"?: string
                  }
                  Update: {
                    "creado_en"?: string,"creado_por"?: string | null,"id"?: string,"nombre"?: string,"num_personas"?: number,"perfil_objetivo"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "organizaciones_creado_por_fkey"
      columns: ["creado_por"]
isOneToOne: false
      referencedRelation: "usuarios"
      referencedColumns: ["id"]
    }
                  ]
                },"respuestas": {
                  Row: {
                    "accion_mejora": string,"evaluacion_id": string,"fecha": string | null,"id": string,"item_id": string,"observacion": string,"responsable": string,"valor": string
                  }
                  ComputedFields: never
                  Insert: {
                    "accion_mejora"?: string,"evaluacion_id": string,"fecha"?: string | null,"id"?: string,"item_id": string,"observacion"?: string,"responsable"?: string,"valor": string
                  }
                  Update: {
                    "accion_mejora"?: string,"evaluacion_id"?: string,"fecha"?: string | null,"id"?: string,"item_id"?: string,"observacion"?: string,"responsable"?: string,"valor"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "respuestas_evaluacion_id_fkey"
      columns: ["evaluacion_id"]
isOneToOne: false
      referencedRelation: "evaluaciones"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "respuestas_item_id_fkey"
      columns: ["item_id"]
isOneToOne: false
      referencedRelation: "items"
      referencedColumns: ["id"]
    }
                  ]
                },"usuarios": {
                  Row: {
                    "activo": boolean,"correo": string,"id": string,"nombre": string,"rol": string
                  }
                  ComputedFields: never
                  Insert: {
                    "activo"?: boolean,"correo": string,"id": string,"nombre": string,"rol"?: string
                  }
                  Update: {
                    "activo"?: boolean,"correo"?: string,"id"?: string,"nombre"?: string,"rol"?: string
                  }
                  Relationships: [
                    
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "latido":
{ Args: Record<PropertyKey, never>; Returns: boolean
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

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "graphql_public": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            
          }
        }
} as const
