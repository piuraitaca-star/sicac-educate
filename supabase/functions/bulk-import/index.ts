import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";
import { Resend } from "https://esm.sh/resend@2.0.0";
import { z } from "https://deno.land/x/zod@v3.22.4/mod.ts";

const resend = new Resend(Deno.env.get("RESEND_API_KEY"));

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

// Input validation schema for bulk import data
const BulkImportDataSchema = z.object({
  nombre: z.string().min(1, "Nombre requerido").max(100, "Nombre demasiado largo").regex(/^[a-zA-ZáéíóúÁÉÍÓÚñÑüÜ\s'-.]+$/, "Nombre contiene caracteres inválidos"),
  apellido: z.string().min(1, "Apellido requerido").max(100, "Apellido demasiado largo").regex(/^[a-zA-ZáéíóúÁÉÍÓÚñÑüÜ\s'-.]+$/, "Apellido contiene caracteres inválidos"),
  email: z.string().email("Email inválido").max(255, "Email demasiado largo"),
  dni: z.string().regex(/^\d{7,12}$/, "DNI debe tener entre 7 y 12 dígitos").optional().nullable(),
  fecha_nacimiento: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Fecha debe tener formato YYYY-MM-DD").optional().nullable(),
  telefono: z.string().max(20, "Teléfono demasiado largo").optional().nullable(),
  direccion: z.string().max(500, "Dirección demasiado larga").optional().nullable(),
  año_ciclo: z.string().regex(/^\d{4}-(I|II|III|IV|V)$/, "Formato de período inválido (ej: 2025-I)").optional().nullable(),
});

const BulkImportRequestSchema = z.object({
  type: z.enum(["estudiante", "profesor"], { errorMap: () => ({ message: "Tipo debe ser 'estudiante' o 'profesor'" }) }),
  data: BulkImportDataSchema,
});


function capitalizeNames(text: string): string {
  if (!text) return text;
  return text
    .toLowerCase()
    .split(' ')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

function getRoleDisplayName(role: string): string {
  switch (role) {
    case "profesor": return "Profesor";
    case "estudiante": return "Estudiante";
    case "gestion_academica": return "Gestión Académica";
    default: return role;
  }
}

function getWelcomeEmailHtml(
  nombre: string,
  apellido: string,
  email: string,
  password: string,
  role: string,
  loginUrl: string
): string {
  const roleDisplay = getRoleDisplayName(role);
  const primaryColor = "#FB4141";
  const primaryDark = "#E03131";
  const secondaryColor = "#212121";
  const accentColor = "#FAF7F3";
  
  return `
<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Bienvenido a SICAC - Club Arte & Cultura</title>
</head>
<body style="margin: 0; padding: 0; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #f4f4f5;">
  <table role="presentation" style="width: 100%; border-collapse: collapse;">
    <tr>
      <td align="center" style="padding: 40px 0;">
        <table role="presentation" style="width: 600px; max-width: 100%; border-collapse: collapse; background-color: #ffffff; border-radius: 12px; box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);">
          <tr>
            <td style="background: linear-gradient(135deg, ${secondaryColor} 0%, #16213e 100%); padding: 40px 40px 30px; border-radius: 12px 12px 0 0; text-align: center;">
              <div style="width: 60px; height: 60px; margin: 0 auto 15px; background-color: ${primaryColor}; border-radius: 50%; display: flex; align-items: center; justify-content: center;">
                <span style="font-size: 30px;">🎓</span>
              </div>
              <h1 style="margin: 0; color: ${primaryColor}; font-size: 32px; font-weight: 700; letter-spacing: 1px;">SICAC</h1>
              <p style="margin: 8px 0 0; color: #ffffff; font-size: 14px; font-weight: 500;">Club Arte & Cultura</p>
              <p style="margin: 4px 0 0; color: #9ca3af; font-size: 12px;">Sistema de Gestión Académica</p>
            </td>
          </tr>
          <tr>
            <td style="padding: 40px;">
              <h2 style="margin: 0 0 20px; color: ${secondaryColor}; font-size: 24px; font-weight: 600;">
                ¡Bienvenido/a, ${nombre} ${apellido}! 👋
              </h2>
              <p style="margin: 0 0 20px; color: #4b5563; font-size: 16px; line-height: 1.6;">
                Tu cuenta de <strong style="color: ${primaryColor};">${roleDisplay}</strong> ha sido creada exitosamente en el sistema SICAC del Club Arte & Cultura. 
                A continuación encontrarás tus credenciales de acceso:
              </p>
              <table role="presentation" style="width: 100%; border-collapse: collapse; margin: 30px 0;">
                <tr>
                  <td style="background-color: ${accentColor}; border: 2px solid ${primaryColor}; border-radius: 12px; padding: 24px;">
                    <table role="presentation" style="width: 100%; border-collapse: collapse;">
                      <tr>
                        <td style="padding: 12px 0;">
                          <span style="color: #6b7280; font-size: 14px; font-weight: 500;">📧 Correo electrónico:</span><br>
                          <strong style="color: ${secondaryColor}; font-size: 16px;">${email}</strong>
                        </td>
                      </tr>
                      <tr>
                        <td style="padding: 12px 0; border-top: 1px solid ${primaryColor}40;">
                          <span style="color: #6b7280; font-size: 14px; font-weight: 500;">🔐 Contraseña:</span><br>
                          <code style="background-color: ${secondaryColor}; color: ${primaryColor}; padding: 8px 16px; border-radius: 6px; font-size: 18px; font-family: monospace; font-weight: bold; display: inline-block; margin-top: 4px;">${password}</code>
                        </td>
                      </tr>
                      <tr>
                        <td style="padding: 12px 0; border-top: 1px solid ${primaryColor}40;">
                          <span style="color: #6b7280; font-size: 14px; font-weight: 500;">👤 Rol asignado:</span><br>
                          <span style="background-color: ${primaryColor}; color: #ffffff; padding: 6px 16px; border-radius: 20px; font-size: 14px; font-weight: 600; display: inline-block; margin-top: 4px;">${roleDisplay}</span>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>
              <table role="presentation" style="width: 100%; border-collapse: collapse; margin: 30px 0;">
                <tr>
                  <td align="center">
                    <a href="${loginUrl}" style="display: inline-block; background: linear-gradient(135deg, ${primaryColor} 0%, ${primaryDark} 100%); color: #ffffff; text-decoration: none; padding: 16px 40px; border-radius: 8px; font-size: 16px; font-weight: 600; box-shadow: 0 4px 12px rgba(251, 65, 65, 0.4);">
                      Iniciar Sesión →
                    </a>
                  </td>
                </tr>
              </table>
              <table role="presentation" style="width: 100%; border-collapse: collapse; margin: 20px 0;">
                <tr>
                  <td style="background-color: #FEF2F2; border-left: 4px solid ${primaryColor}; padding: 16px; border-radius: 0 8px 8px 0;">
                    <p style="margin: 0; color: #991B1B; font-size: 14px;">
                      <strong>⚠️ Importante:</strong> Por tu seguridad, te recomendamos cambiar tu contraseña después de iniciar sesión por primera vez.
                    </p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="background-color: ${secondaryColor}; padding: 24px 40px; border-radius: 0 0 12px 12px;">
              <p style="margin: 0; color: #9ca3af; font-size: 12px; text-align: center;">
                Este correo fue enviado automáticamente por SICAC.<br>Por favor, no respondas a este mensaje.
              </p>
              <p style="margin: 10px 0 0; color: ${primaryColor}; font-size: 12px; text-align: center; font-weight: 500;">
                © ${new Date().getFullYear()} Club Arte & Cultura - SICAC
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `;
}

// Verify JWT and check user role
async function verifyAuthAndRole(req: Request, supabaseAdmin: any): Promise<{ user: any; error?: string; status?: number }> {
  const authHeader = req.headers.get('Authorization');
  
  if (!authHeader) {
    console.error("[AUTH] No authorization header provided");
    return { user: null, error: 'No autorizado: Token de autenticación requerido', status: 401 };
  }

  const token = authHeader.replace('Bearer ', '');
  
  if (!token) {
    console.error("[AUTH] Empty token");
    return { user: null, error: 'No autorizado: Token vacío', status: 401 };
  }

  // Verify the JWT token
  const { data: { user }, error: authError } = await supabaseAdmin.auth.getUser(token);
  
  if (authError || !user) {
    console.error("[AUTH] Invalid token:", authError);
    return { user: null, error: 'No autorizado: Token inválido o expirado', status: 401 };
  }

  console.log(`[AUTH] User verified: ${user.id} (${user.email})`);

  // Check if user has gestion_academica role using has_role function
  const { data: hasRole, error: roleError } = await supabaseAdmin.rpc('has_role', {
    _user_id: user.id,
    _role: 'gestion_academica'
  });

  if (roleError) {
    console.error("[AUTH] Error checking role:", roleError);
    return { user: null, error: 'Error al verificar permisos', status: 500 };
  }

  if (!hasRole) {
    console.error(`[AUTH] User ${user.email} does not have gestion_academica role`);
    return { user: null, error: 'Permisos insuficientes: Se requiere rol de Gestión Académica', status: 403 };
  }

  console.log(`[AUTH] User ${user.email} has gestion_academica role - authorized`);
  return { user };
}

const handler = async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    
    const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    // Verify authentication and role
    const authResult = await verifyAuthAndRole(req, supabaseAdmin);
    if (authResult.error) {
      return new Response(
        JSON.stringify({ success: false, error: authResult.error }),
        { status: authResult.status, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    console.log(`[BULK-IMPORT] Request authorized by: ${authResult.user.email}`);

    // Parse and validate input
    let rawData;
    try {
      rawData = await req.json();
    } catch (e) {
      console.error("[VALIDATION] Invalid JSON:", e);
      return new Response(
        JSON.stringify({ success: false, error: 'Datos de entrada inválidos' }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const validationResult = BulkImportRequestSchema.safeParse(rawData);
    if (!validationResult.success) {
      const errorMessages = validationResult.error.errors.map(e => e.message).join(', ');
      console.error("[VALIDATION] Input validation failed:", errorMessages);
      return new Response(
        JSON.stringify({ success: false, error: `Datos inválidos: ${errorMessages}` }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const { type, data } = validationResult.data;

    // Capitalize names
    const nombre = capitalizeNames(data.nombre);
    const apellido = capitalizeNames(data.apellido);
    const email = data.email.toLowerCase().trim();
    const role = type === "estudiante" ? "estudiante" : "profesor";

    console.log(`[BULK-IMPORT] Creating ${role}: ${email}`);

    // Check if email already exists
    const { data: existingUsers, error: listError } = await supabaseAdmin.auth.admin.listUsers();
    if (!listError) {
      const userExists = existingUsers.users.some(u => u.email?.toLowerCase() === email);
      if (userExists) {
        console.log(`[BULK-IMPORT] Email already exists: ${email}`);
        return new Response(
          JSON.stringify({ success: false, error: `El email ${email} ya está registrado` }),
          { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
    }

    // Check if DNI already exists (if provided)
    if (data.dni) {
      if (type === "estudiante") {
        const { data: existingStudent } = await supabaseAdmin
          .from("estudiantes")
          .select("id")
          .eq("dni", data.dni)
          .maybeSingle();
        
        if (existingStudent) {
          return new Response(
            JSON.stringify({ success: false, error: `El DNI ${data.dni} ya está registrado` }),
            { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }
      } else {
        const { data: existingTeacher } = await supabaseAdmin
          .from("usuarios")
          .select("id")
          .eq("dni", data.dni)
          .eq("rol", "profesor")
          .maybeSingle();
        
        if (existingTeacher) {
          return new Response(
            JSON.stringify({ success: false, error: `El DNI ${data.dni} ya está registrado` }),
            { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }
      }
    }

    // Validate periodo if estudiante
    if (type === "estudiante" && data.año_ciclo) {
      const [añoStr, ciclo] = data.año_ciclo.split('-');
      const año = parseInt(añoStr, 10);
      
      if (isNaN(año) || !ciclo) {
        return new Response(
          JSON.stringify({ success: false, error: `Formato de período inválido: ${data.año_ciclo}. Use YYYY-C (ej: 2025-I)` }),
          { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      // Check if period exists
      const { data: cicloData } = await supabaseAdmin
        .from("ciclos_academicos")
        .select("id")
        .eq("año", año)
        .eq("numero_ciclo", ciclo)
        .maybeSingle();

      if (!cicloData) {
        return new Response(
          JSON.stringify({ success: false, error: `El período ${data.año_ciclo} no existe en el sistema` }),
          { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
    }

    // Use fixed password from environment or fallback
    const password = Deno.env.get("USER_NEW_PASSWORD") || "SicacItaca2026!";
    
    const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { nombre, apellido, rol: role },
    });

    if (authError) {
      console.error("[BULK-IMPORT] Auth error:", authError);
      if (authError.message?.includes("already been registered")) {
        return new Response(
          JSON.stringify({ success: false, error: `El email ${email} ya está registrado` }),
          { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      throw new Error(`Error al crear usuario: ${authError.message}`);
    }

    const userId = authData.user.id;
    console.log(`[BULK-IMPORT] Auth user created: ${userId}`);

    await new Promise(resolve => setTimeout(resolve, 200));

    // Create usuarios record
    const { data: existingUsuario } = await supabaseAdmin
      .from("usuarios")
      .select("id")
      .eq("user_id", userId)
      .maybeSingle();

    if (!existingUsuario) {
      const { error: insertUsuarioError } = await supabaseAdmin
        .from("usuarios")
        .insert({
          user_id: userId,
          email,
          nombre,
          apellido,
          rol: role,
          dni: data.dni || null,
          fecha_nacimiento: data.fecha_nacimiento || null,
          telefono: data.telefono || null,
          direccion: data.direccion || null,
          ocupacion: (data as any).ocupacion || null,
        });

      if (insertUsuarioError) {
        console.error("[BULK-IMPORT] Failed to insert usuarios:", insertUsuarioError);
        throw new Error(`Error al crear registro de usuario: ${insertUsuarioError.message}`);
      }
    }

    // Create user_roles record
    const { data: existingRole } = await supabaseAdmin
      .from("user_roles")
      .select("id")
      .eq("user_id", userId)
      .maybeSingle();

    if (!existingRole) {
      const { error: insertRoleError } = await supabaseAdmin
        .from("user_roles")
        .insert({ user_id: userId, role: role });

      if (insertRoleError) {
        console.error("[BULK-IMPORT] Failed to insert user_roles:", insertRoleError);
        throw new Error(`Error al asignar rol: ${insertRoleError.message}`);
      }
    }

    // Create estudiantes record and matricula if student
    if (type === "estudiante") {
      const { data: existingStudent } = await supabaseAdmin
        .from("estudiantes")
        .select("id")
        .eq("user_id", userId)
        .maybeSingle();

      if (!existingStudent) {
        const { data: insertedStudent, error: insertStudentError } = await supabaseAdmin
          .from("estudiantes")
          .insert({
            user_id: userId,
            nombre,
            apellido,
            email,
            dni: data.dni || null,
            fecha_nacimiento: data.fecha_nacimiento || null,
            telefono: data.telefono || null,
            direccion: data.direccion || null,
            ocupacion: (data as any).ocupacion || null,
            estado: "activo",
          })
          .select("id")
          .single();

        if (insertStudentError) {
          console.error("[BULK-IMPORT] Failed to insert estudiantes:", insertStudentError);
          throw new Error(`Error al crear registro de estudiante: ${insertStudentError.message}`);
        }

        // Create matricula if año_ciclo provided
        if (data.año_ciclo) {
          const [añoStr, ciclo] = data.año_ciclo.split('-');
          const año = parseInt(añoStr, 10);

          if (!isNaN(año) && ciclo) {
            const now = new Date();
            const fechaMatricula = `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}-${String(now.getUTCDate()).padStart(2, '0')}`;
            
            const { error: matriculaError } = await supabaseAdmin
              .from("matriculas")
              .insert({
                id_estudiante: insertedStudent.id,
                año,
                ciclo_academico: ciclo,
                estado: "activo",
                fecha_matricula: fechaMatricula,
                id_curso: [],
              });

            if (matriculaError) {
              console.error("[BULK-IMPORT] Failed to insert matricula:", matriculaError);
              // Don't fail the whole operation for matricula errors
            }
          }
        }
      }
    }

    // Send welcome email (don't wait for it)
    const origin = req.headers.get("origin") || "https://sicac.com";
    const loginUrl = `${origin}/auth`;

    try {
      const emailHtml = getWelcomeEmailHtml(nombre, apellido, email, password, role, loginUrl);
      await resend.emails.send({
        from: "Club Arte & Cultura <onboarding@resend.dev>",
        to: [email],
        subject: `🎓 Bienvenido a SICAC - Club Arte & Cultura - Tus credenciales de acceso`,
        html: emailHtml,
      });
      console.log(`[BULK-IMPORT] Welcome email sent to ${email}`);
    } catch (emailError) {
      console.error("[BULK-IMPORT] Failed to send email:", emailError);
      // Don't fail the operation for email errors
    }

    console.log(`[BULK-IMPORT] Successfully created ${role}: ${email}`);
    
    return new Response(
      JSON.stringify({ 
        success: true, 
        userId,
        email,
        role
      }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );

  } catch (error: any) {
    console.error("[BULK-IMPORT] Error:", error);
    return new Response(
      JSON.stringify({ success: false, error: error.message || "Error interno" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
};

serve(handler);
