import supabase, { CallbackListener, CallbackSession } from "@/integrations/supabase/client";
import { AuthError } from "@supabase/supabase-js";

export function setupAuthState(setupListener: CallbackListener) {
  const { data: { subscription } } = supabase.auth.onAuthStateChange(setupListener);
  return subscription;
}

export async function getUserSession() {
  try {
    const { data: { session }, error: errorSession } = await supabase.auth.getSession();
    if (errorSession) throw errorSession;
    return session;
  } catch (error) {
    console.error(`Hubo un error al obtener la sesión de usuario: ${(error as Error).message}`);
  }
}

export async function login(email: string, password: string) {
  try {
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    
    if (error) {
      // Retornar el error específico de Supabase sin modificarlo
      return { error };
    }
    
    return { error: null };
  } catch (error) {
    console.error('Error inesperado en login:', error);
    return { error: error as Error };
  }
}

export async function register(email: string, password: string, firstName?: string, lastName?: string) {
  try {
    const redirectUrl = `${window.location.origin}/`;

    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: redirectUrl,
        data: {
          first_name: firstName || "",
          last_name: lastName || "",
          rol: "estudiante",
        }
      }
    });

    if (error) {
      return { error };
    }
    
    return { error: null };
  } catch (error) {
    console.error('Error inesperado en registro:', error);
    return { error: error as Error };
  }
}

export async function signOut() {
  console.log("[auth] signOut(): start");

  // SIEMPRE limpiar el almacenamiento local primero, antes de cualquier llamada al servidor
  const clearLocalAuthStorage = () => {
    try {
      const keysToRemove: string[] = [];
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (!key) continue;
        if (key.startsWith("sb-") || key.toLowerCase().includes("supabase") || key.toLowerCase().includes("auth")) {
          keysToRemove.push(key);
        }
      }
      keysToRemove.forEach((k) => localStorage.removeItem(k));
      console.log("[auth] signOut(): local storage cleared", keysToRemove);
    } catch (e) {
      console.warn("[auth] signOut(): failed to clear localStorage", e);
    }
  };

  // Limpiar almacenamiento local PRIMERO - esto garantiza que el usuario se desloguee
  clearLocalAuthStorage();

  // Intentar notificar al servidor (pero no es crítico si falla)
  try {
    await supabase.auth.signOut({ scope: "local" });
    console.log("[auth] signOut(): server notified");
  } catch (error) {
    // Ignorar errores del servidor - el usuario ya está deslogueado localmente
    console.warn("[auth] signOut(): server notification failed (ignored)", error);
  }

  // Siempre redirigir a la página de login
  window.location.replace("/auth");
}
