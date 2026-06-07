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
    PostgrestVersion: "13.0.5"
  }
  public: {
    Tables: {
      asistencias: {
        Row: {
          created_at: string | null
          estado: Database["public"]["Enums"]["attendance_status"]
          fecha: string
          id: string
          id_curso: string | null
          id_estudiante: string | null
          observaciones: string | null
          profesor_id: string | null
        }
        Insert: {
          created_at?: string | null
          estado?: Database["public"]["Enums"]["attendance_status"]
          fecha: string
          id?: string
          id_curso?: string | null
          id_estudiante?: string | null
          observaciones?: string | null
          profesor_id?: string | null
        }
        Update: {
          created_at?: string | null
          estado?: Database["public"]["Enums"]["attendance_status"]
          fecha?: string
          id?: string
          id_curso?: string | null
          id_estudiante?: string | null
          observaciones?: string | null
          profesor_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "asistencias_id_estudiante_fkey"
            columns: ["id_estudiante"]
            isOneToOne: false
            referencedRelation: "estudiantes"
            referencedColumns: ["id"]
          },
        ]
      }
      ciclos_academicos: {
        Row: {
          activo: boolean
          año: number
          created_at: string
          fecha_fin: string | null
          fecha_inicio: string | null
          id: string
          nombre: string
          numero_ciclo: string
          updated_at: string
        }
        Insert: {
          activo?: boolean
          año: number
          created_at?: string
          fecha_fin?: string | null
          fecha_inicio?: string | null
          id?: string
          nombre: string
          numero_ciclo: string
          updated_at?: string
        }
        Update: {
          activo?: boolean
          año?: number
          created_at?: string
          fecha_fin?: string | null
          fecha_inicio?: string | null
          id?: string
          nombre?: string
          numero_ciclo?: string
          updated_at?: string
        }
        Relationships: []
      }
      cursos: {
        Row: {
          ciclo: string | null
          codigo: string
          created_at: string | null
          descripcion: string | null
          id: string
          nombre: string
          ocupacion: string | null
          profesor_id: string | null
          sesiones_programadas: number | null
          updated_at: string | null
        }
        Insert: {
          ciclo?: string | null
          codigo: string
          created_at?: string | null
          descripcion?: string | null
          id?: string
          nombre: string
          ocupacion?: string | null
          profesor_id?: string | null
          sesiones_programadas?: number | null
          updated_at?: string | null
        }
        Update: {
          ciclo?: string | null
          codigo?: string
          created_at?: string | null
          descripcion?: string | null
          id?: string
          nombre?: string
          ocupacion?: string | null
          profesor_id?: string | null
          sesiones_programadas?: number | null
          updated_at?: string | null
        }
        Relationships: []
      }
      estudiantes: {
        Row: {
          apellido: string
          created_at: string | null
          direccion: string | null
          dni: string | null
          email: string | null
          estado: Database["public"]["Enums"]["student_status"] | null
          fecha_nacimiento: string | null
          id: string
          nombre: string
          ocupacion: string | null
          telefono: string | null
          updated_at: string | null
          user_id: string | null
        }
        Insert: {
          apellido: string
          created_at?: string | null
          direccion?: string | null
          dni?: string | null
          email?: string | null
          estado?: Database["public"]["Enums"]["student_status"] | null
          fecha_nacimiento?: string | null
          id?: string
          nombre: string
          ocupacion?: string | null
          telefono?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          apellido?: string
          created_at?: string | null
          direccion?: string | null
          dni?: string | null
          email?: string | null
          estado?: Database["public"]["Enums"]["student_status"] | null
          fecha_nacimiento?: string | null
          id?: string
          nombre?: string
          ocupacion?: string | null
          telefono?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      evaluaciones_detalle: {
        Row: {
          created_at: string | null
          descripcion: string | null
          es_parcial: boolean | null
          historial_nota_id: string
          id: string
          nombre_campo: string
          nota: number | null
          orden: number | null
          peso: number
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          descripcion?: string | null
          es_parcial?: boolean | null
          historial_nota_id: string
          id?: string
          nombre_campo: string
          nota?: number | null
          orden?: number | null
          peso: number
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          descripcion?: string | null
          es_parcial?: boolean | null
          historial_nota_id?: string
          id?: string
          nombre_campo?: string
          nota?: number | null
          orden?: number | null
          peso?: number
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "evaluaciones_detalle_historial_nota_id_fkey"
            columns: ["historial_nota_id"]
            isOneToOne: false
            referencedRelation: "historial_notas"
            referencedColumns: ["id"]
          },
        ]
      }
      historial_notas: {
        Row: {
          año: number
          apellidos_estudiante: string
          ciclo: string
          condicion: Database["public"]["Enums"]["grade_condition"] | null
          created_at: string | null
          curso_nombre: string
          estado: Database["public"]["Enums"]["student_status"] | null
          id: string
          id_curso: string | null
          id_estudiante: string | null
          nombre_estudiante: string
          nota: number | null
          profesor_id: string | null
          temporada: string
          updated_at: string | null
        }
        Insert: {
          año: number
          apellidos_estudiante: string
          ciclo: string
          condicion?: Database["public"]["Enums"]["grade_condition"] | null
          created_at?: string | null
          curso_nombre: string
          estado?: Database["public"]["Enums"]["student_status"] | null
          id?: string
          id_curso?: string | null
          id_estudiante?: string | null
          nombre_estudiante: string
          nota?: number | null
          profesor_id?: string | null
          temporada: string
          updated_at?: string | null
        }
        Update: {
          año?: number
          apellidos_estudiante?: string
          ciclo?: string
          condicion?: Database["public"]["Enums"]["grade_condition"] | null
          created_at?: string | null
          curso_nombre?: string
          estado?: Database["public"]["Enums"]["student_status"] | null
          id?: string
          id_curso?: string | null
          id_estudiante?: string | null
          nombre_estudiante?: string
          nota?: number | null
          profesor_id?: string | null
          temporada?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "historial_notas_id_estudiante_fkey"
            columns: ["id_estudiante"]
            isOneToOne: false
            referencedRelation: "estudiantes"
            referencedColumns: ["id"]
          },
        ]
      }
      matriculas: {
        Row: {
          año: number
          ciclo_academico: string
          created_at: string | null
          estado: string | null
          fecha_matricula: string | null
          id: string
          id_curso: string[] | null
          id_estudiante: string | null
        }
        Insert: {
          año: number
          ciclo_academico: string
          created_at?: string | null
          estado?: string | null
          fecha_matricula?: string | null
          id?: string
          id_curso?: string[] | null
          id_estudiante?: string | null
        }
        Update: {
          año?: number
          ciclo_academico?: string
          created_at?: string | null
          estado?: string | null
          fecha_matricula?: string | null
          id?: string
          id_curso?: string[] | null
          id_estudiante?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "matriculas_id_estudiante_fkey"
            columns: ["id_estudiante"]
            isOneToOne: false
            referencedRelation: "estudiantes"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string | null
          id: string
          role: Database["public"]["Enums"]["user_role"]
          user_id: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          role: Database["public"]["Enums"]["user_role"]
          user_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          role?: Database["public"]["Enums"]["user_role"]
          user_id?: string
        }
        Relationships: []
      }
      usuarios: {
        Row: {
          apellido: string
          avatar_url: string | null
          bio: string | null
          created_at: string | null
          direccion: string | null
          dni: string | null
          email: string
          fecha_nacimiento: string | null
          id: string
          nombre: string
          ocupacion: string | null
          rol: Database["public"]["Enums"]["user_role"]
          telefono: string | null
          updated_at: string | null
          user_id: string | null
        }
        Insert: {
          apellido: string
          avatar_url?: string | null
          bio?: string | null
          created_at?: string | null
          direccion?: string | null
          dni?: string | null
          email: string
          fecha_nacimiento?: string | null
          id?: string
          nombre: string
          ocupacion?: string | null
          rol?: Database["public"]["Enums"]["user_role"]
          telefono?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          apellido?: string
          avatar_url?: string | null
          bio?: string | null
          created_at?: string | null
          direccion?: string | null
          dni?: string | null
          email?: string
          fecha_nacimiento?: string | null
          id?: string
          nombre?: string
          ocupacion?: string | null
          rol?: Database["public"]["Enums"]["user_role"]
          telefono?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      add_course_to_matricula: {
        Args: { p_curso: string; p_matricula: string }
        Returns: {
          año: number
          ciclo_academico: string
          created_at: string | null
          estado: string | null
          fecha_matricula: string | null
          id: string
          id_curso: string[] | null
          id_estudiante: string | null
        }[]
        SetofOptions: {
          from: "*"
          to: "matriculas"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      get_attendance_average: { Args: { teacher_id: string }; Returns: number }
      get_teacher_courses: {
        Args: { teacher_id: string }
        Returns: {
          curso_codigo: string
          curso_id: string
          curso_nombre: string
          estudiantes_count: number
        }[]
      }
      get_user_role: {
        Args: { user_uuid: string }
        Returns: Database["public"]["Enums"]["user_role"]
      }
      get_user_role_v2: {
        Args: { user_uuid: string }
        Returns: Database["public"]["Enums"]["user_role"]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["user_role"]
          _user_id: string
        }
        Returns: boolean
      }
    }
    Enums: {
      attendance_status:
        | "presente"
        | "ausente"
        | "ausente_justificado"
        | "ausente_injustificado"
      grade_condition:
        | "aprobado"
        | "desaprobado"
        | "en proceso"
        | "sobresaliente"
        | "retirado"
      student_status:
        | "activo"
        | "reserva de matricula"
        | "en pausa"
        | "retirado"
        | "graduado"
      user_role: "gestion_academica" | "profesor" | "estudiante"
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
      attendance_status: [
        "presente",
        "ausente",
        "ausente_justificado",
        "ausente_injustificado",
      ],
      grade_condition: [
        "aprobado",
        "desaprobado",
        "en proceso",
        "sobresaliente",
        "retirado",
      ],
      student_status: [
        "activo",
        "reserva de matricula",
        "en pausa",
        "retirado",
        "graduado",
      ],
      user_role: ["gestion_academica", "profesor", "estudiante"],
    },
  },
} as const
