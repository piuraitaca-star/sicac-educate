import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";
import { Resend } from "https://esm.sh/resend@2.0.0";
import { z } from "https://deno.land/x/zod@v3.22.4/mod.ts";

const resend = new Resend(Deno.env.get("RESEND_API_KEY"));

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

// Input validation schema - DNI is optional for professors
const CreateAccountSchema = z.object({
  email: z.string().email("Email inválido").max(255, "Email demasiado largo"),
  nombre: z.string().min(1, "Nombre requerido").max(100, "Nombre demasiado largo").regex(/^[a-zA-ZáéíóúÁÉÍÓÚñÑüÜ\s'-]+$/, "Nombre contiene caracteres inválidos"),
  apellido: z.string().min(1, "Apellido requerido").max(100, "Apellido demasiado largo").regex(/^[a-zA-ZáéíóúÁÉÍÓÚñÑüÜ\s'-]+$/, "Apellido contiene caracteres inválidos"),
  role: z.enum(["profesor", "estudiante"], { errorMap: () => ({ message: "Rol debe ser 'profesor' o 'estudiante'" }) }),
  // DNI: empty string or null allowed, if provided must be 8-12 digits
  dni: z.union([
    z.literal(""),
    z.literal(null),
    z.undefined(),
    z.string().regex(/^\d{8,12}$/, "DNI debe tener entre 8 y 12 dígitos")
  ]).optional().nullable(),
  fecha_nacimiento: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Fecha debe tener formato YYYY-MM-DD").optional().nullable().or(z.literal("")),
  telefono: z.string().max(20, "Teléfono demasiado largo").optional().nullable().or(z.literal("")),
  direccion: z.string().max(255, "Dirección demasiado larga").optional().nullable().or(z.literal("")),
  ocupacion: z.string().max(100, "Ocupación demasiado larga").optional().nullable().or(z.literal("")),
  año_ciclo: z.string().regex(/^\d{4}-(I|II|III|IV|V)$/, "Formato de período inválido (ej: 2025-I)").optional().nullable().or(z.literal("")),
  cursos: z.array(z.string().uuid("ID de curso inválido")).optional().nullable(),
});

// Capitalize first letter of each word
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
              <p style="margin: 20px 0 0; color: #6b7280; font-size: 14px; line-height: 1.6;">
                Si tienes alguna pregunta o necesitas ayuda, no dudes en contactar al equipo de gestión académica del Club Arte & Cultura.
              </p>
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

// Send email with retry logic
async function sendEmailWithRetry(
  to: string,
  nombre: string,
  apellido: string,
  email: string,
  password: string,
  role: string,
  loginUrl: string,
  maxRetries: number = 3
): Promise<{ success: boolean; error?: string }> {
  const emailHtml = getWelcomeEmailHtml(nombre, apellido, email, password, role, loginUrl);
  const fromEmail = "Club Arte & Cultura <onboarding@resend.dev>";
  
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      console.log(`[EMAIL] Attempt ${attempt}/${maxRetries} - Sending to ${to}`);
      
      const { data, error } = await resend.emails.send({
        from: fromEmail,
        to: [to],
        subject: `🎓 Bienvenido a SICAC - Club Arte & Cultura - Tus credenciales de acceso`,
        html: emailHtml,
      });

      if (error) {
        console.error(`[EMAIL] Attempt ${attempt} failed:`, error);
        
        // If it's a rate limit error, wait before retrying
        if (error.message?.includes("rate") || (error as any).statusCode === 429) {
          const waitTime = attempt * 2000; // 2s, 4s, 6s
          console.log(`[EMAIL] Rate limited, waiting ${waitTime}ms before retry...`);
          await new Promise(resolve => setTimeout(resolve, waitTime));
          continue;
        }
        
        // For other errors, retry with exponential backoff
        if (attempt < maxRetries) {
          const waitTime = attempt * 1000;
          await new Promise(resolve => setTimeout(resolve, waitTime));
          continue;
        }
        
        return { success: false, error: error.message || "Error desconocido" };
      }

      console.log(`[EMAIL] Successfully sent to ${to}`, data);
      return { success: true };
    } catch (err: any) {
      console.error(`[EMAIL] Attempt ${attempt} exception:`, err);
      
      if (attempt < maxRetries) {
        const waitTime = attempt * 1000;
        await new Promise(resolve => setTimeout(resolve, waitTime));
        continue;
      }
      
      return { success: false, error: err.message || "Excepción al enviar email" };
    }
  }
  
  return { success: false, error: "Se agotaron los reintentos" };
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
    
    console.log("=== CREATE ACCOUNT FUNCTION START ===");
    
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

    console.log(`[AUTH] Request authorized by: ${authResult.user.email}`);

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

    const validationResult = CreateAccountSchema.safeParse(rawData);
    if (!validationResult.success) {
      const errorMessages = validationResult.error.errors.map(e => e.message).join(', ');
      console.error("[VALIDATION] Input validation failed:", errorMessages);
      return new Response(
        JSON.stringify({ success: false, error: `Datos inválidos: ${errorMessages}` }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const requestData = validationResult.data;
    
    // Capitalize names before processing
    const nombre = capitalizeNames(requestData.nombre);
    const apellido = capitalizeNames(requestData.apellido);
    const email = requestData.email.toLowerCase().trim();
    const { role, dni, fecha_nacimiento, telefono, direccion, ocupacion, año_ciclo, cursos } = requestData;

    console.log(`[1/8] Creating account for: ${email}, role: ${role}, nombre: ${nombre} ${apellido}`);

    // Check if user already exists
    const { data: existingUsers, error: listError } = await supabaseAdmin.auth.admin.listUsers();
    if (!listError) {
      const userExists = existingUsers.users.some(u => u.email?.toLowerCase() === email.toLowerCase());
      if (userExists) {
        console.log(`[BLOCKED] User with email ${email} already exists`);
        return new Response(
          JSON.stringify({
            success: false,
            error: `Ya existe una cuenta registrada con el correo ${email}. Por favor, utiliza otro correo electrónico.`,
          }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
    }

    const password = Deno.env.get("USER_NEW_PASSWORD") || "SicacItaca2026!";

    // Create auth user
    console.log(`[2/8] Creating auth user...`);
    const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { nombre, apellido, rol: role },
    });

    if (authError) {
      console.error("[ERROR] Auth error:", authError);
      if (authError.message?.includes("already been registered") || authError.code === "email_exists") {
        return new Response(
          JSON.stringify({
            success: false,
            error: `Ya existe una cuenta registrada con el correo ${email}.`,
          }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      throw new Error(`Error al crear usuario: ${authError.message}`);
    }

    const userId = authData.user.id;
    console.log(`[SUCCESS] Auth user created with ID: ${userId}`);

    const createdRecords = { auth: true, usuarios: false, user_roles: false, estudiantes: false, matriculas: false };

    await new Promise(resolve => setTimeout(resolve, 300));

    // Create usuarios record
    console.log(`[3/8] Creating usuarios record...`);
    const { data: existingUsuario } = await supabaseAdmin
      .from("usuarios")
      .select("id")
      .eq("user_id", userId)
      .maybeSingle();

    if (!existingUsuario) {
      const { data: insertedUsuario, error: insertUsuarioError } = await supabaseAdmin
        .from("usuarios")
        .insert({
          user_id: userId,
          email,
          nombre,
          apellido,
          rol: role,
          dni: dni || null,
          fecha_nacimiento: fecha_nacimiento || null,
          telefono: telefono || null,
          direccion: direccion || null,
          ocupacion: ocupacion || null,
        })
        .select("id")
        .single();

      if (insertUsuarioError) {
        console.error("[ERROR] Failed to insert usuarios:", insertUsuarioError);
        throw new Error(`Error al crear registro de usuario: ${insertUsuarioError.message}`);
      }
      console.log(`[SUCCESS] Usuario record created: ${insertedUsuario.id}`);
      createdRecords.usuarios = true;
    } else {
      createdRecords.usuarios = true;
    }

    // Create user_roles record
    console.log(`[4/8] Creating user_roles record...`);
    const { data: existingRole } = await supabaseAdmin
      .from("user_roles")
      .select("id")
      .eq("user_id", userId)
      .maybeSingle();

    if (!existingRole) {
      const { data: insertedRole, error: insertRoleError } = await supabaseAdmin
        .from("user_roles")
        .insert({ user_id: userId, role: role })
        .select("id")
        .single();

      if (insertRoleError) {
        console.error("[ERROR] Failed to insert user_roles:", insertRoleError);
        throw new Error(`Error al asignar rol: ${insertRoleError.message}`);
      }
      console.log(`[SUCCESS] User role created: ${insertedRole.id}`);
      createdRecords.user_roles = true;
    } else {
      createdRecords.user_roles = true;
    }

    // Create estudiantes record if role is estudiante
    if (role === "estudiante") {
      console.log(`[5/8] Creating estudiantes record...`);
      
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
            dni: dni || null,
            fecha_nacimiento: fecha_nacimiento || null,
            telefono: telefono || null,
            direccion: direccion || null,
            ocupacion: ocupacion || null,
            estado: "activo",
          })
          .select("id")
          .single();

        if (insertStudentError) {
          console.error("[ERROR] Failed to insert estudiantes:", insertStudentError);
          throw new Error(`Error al crear registro de estudiante: ${insertStudentError.message}`);
        }
        console.log(`[SUCCESS] Student record created: ${insertedStudent.id}`);
        createdRecords.estudiantes = true;

        // Create matricula if año_ciclo provided
        if (año_ciclo) {
          console.log(`[6/8] Creating matricula with año_ciclo: ${año_ciclo}`);
          const [añoStr, ciclo] = año_ciclo.split('-');
          const año = parseInt(añoStr, 10);

          if (!isNaN(año) && ciclo) {
            // Create date in local timezone format (YYYY-MM-DD) without timezone offset issues
            const now = new Date();
            const fechaMatricula = `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}-${String(now.getUTCDate()).padStart(2, '0')}`;
            
            const { data: insertedMatricula, error: matriculaError } = await supabaseAdmin
              .from("matriculas")
              .insert({
                id_estudiante: insertedStudent.id,
                año,
                ciclo_academico: ciclo,
                estado: "activo",
                fecha_matricula: fechaMatricula,
                id_curso: cursos || [],
              })
              .select("id")
              .single();

            if (matriculaError) {
              console.error("[ERROR] Failed to insert matricula:", matriculaError);
            } else {
              console.log(`[SUCCESS] Matricula created: ${insertedMatricula.id}`);
              createdRecords.matriculas = true;
            }
          }
        }
      } else {
        createdRecords.estudiantes = true;
      }
    }

    // Send welcome email
    console.log(`[7/8] Sending welcome email...`);
    const origin = req.headers.get("origin") || "https://sicac.com";
    const loginUrl = `${origin}/auth`;
    
    const emailResult = await sendEmailWithRetry(email, nombre, apellido, email, password, role, loginUrl);
    
    if (!emailResult.success) {
      console.error(`[WARNING] Failed to send welcome email: ${emailResult.error}`);
    } else {
      console.log(`[SUCCESS] Welcome email sent to ${email}`);
    }

    console.log(`[8/8] Account creation completed successfully!`);
    console.log(`Created records:`, createdRecords);

    return new Response(
      JSON.stringify({
        success: true,
        userId,
        email,
        role,
        nombre,
        apellido,
        emailSent: emailResult.success,
        createdRecords,
      }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );

  } catch (error: any) {
    console.error("[FATAL ERROR]:", error);
    return new Response(
      JSON.stringify({ success: false, error: error.message || "Error interno del servidor" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
};

serve(handler);
