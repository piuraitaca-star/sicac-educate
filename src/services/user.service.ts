import supabase from "@/integrations/supabase/client";
import { UserRole } from "@/models/types/enums";
import { Profile } from "@/models/interfaces/users";

export async function deleteUserAccount(userId: string): Promise<{ success: boolean; error?: string }> {
  try {
    const { data, error } = await supabase.functions.invoke("delete-account", {
      body: { user_id: userId },
    });

    if (error) {
      console.error("Error calling delete-account function:", error);
      return { success: false, error: error.message };
    }

    if (data?.error) {
      console.error("Delete account error:", data.error);
      return { success: false, error: data.error };
    }

    return { success: true };
  } catch (error) {
    console.error("Error deleting user account:", error);
    return { success: false, error: error instanceof Error ? error.message : "Unknown error" };
  }
}

export async function getUserRole(userId: string) {
  try {
    const { data, error } = await supabase
      .from("usuarios")
      .select("rol")
      .eq("user_id", userId)
      .single();

    if (!error) return { role: data.rol }
  } catch (error) {
    console.error(`Error fetching user role: ${error}`);
    return { error };
  }
}

export async function getUserInfo(userId: string) {
  try {
    const { data, error } = await supabase
      .from("usuarios")
      .select("*")
      .eq("user_id", userId)
      .single();

    if (!error) return { user: data };
    return { error };
  } catch (error) {
    console.error(`Error fetching user info: ${error}`);
    return { error };
  }
}

export async function getUsersByRole(role: UserRole) {
  try {
    const { data: users, error } = await supabase
      .from("usuarios")
      .select("*")
      .eq("rol", role)
      .order("apellido");
    
    if (error) {
      console.error(`Error fetching users by role: ${error.message}`);
      return { users: [], error };
    }
    
    return { users: users || [] };
  } catch (error) {
    console.error(`Error fetching users: ${error}`);
    return { users: [], error };
  }
}

export async function updateUserProfile(userId: string, updates: { telefono?: string; bio?: string; avatar_url?: string }) {
  try {
    const { data, error } = await supabase
      .from("usuarios")
      .update(updates as any) // Type assertion temporal
      .eq("user_id", userId)
      .select()
      .single();

    if (error) throw error;
    return data;
  } catch (error) {
    console.error("Error updating profile:", error);
    throw error;
  }
}

export async function updateUserInfo(userId: string, nombre: string, apellido: string) {
  try {
    const { data, error } = await supabase
      .from("usuarios")
      .update({ nombre, apellido })
      .eq("user_id", userId)
      .select()
      .single();

    if (error) throw error;
    return data;
  } catch (error) {
    console.error("Error updating user info:", error);
    throw error;
  }
}

export async function uploadUserAvatar(userId: string, file: File) {
  try {
    const fileExt = file.name.split('.').pop();
    const fileName = `${userId}/${Date.now()}.${fileExt}`;

    // Eliminar avatar anterior si existe
    const { data: existingFiles } = await supabase.storage
      .from('avatars')
      .list(userId);

    if (existingFiles && existingFiles.length > 0) {
      const filesToRemove = existingFiles.map(x => `${userId}/${x.name}`);
      await supabase.storage.from('avatars').remove(filesToRemove);
    }

    // Subir nuevo avatar
    const { data, error } = await supabase.storage
      .from('avatars')
      .upload(fileName, file, {
        cacheControl: '3600',
        upsert: true
      });

    if (error) throw error;

    // Obtener URL pública
    const { data: { publicUrl } } = supabase.storage
      .from('avatars')
      .getPublicUrl(fileName);

    // Actualizar usuario con nueva URL
    await updateUserProfile(userId, { avatar_url: publicUrl });

    return publicUrl;
  } catch (error) {
    console.error("Error uploading avatar:", error);
    throw error;
  }
}

export async function changeUserPassword(currentPassword: string, newPassword: string) {
  try {
    // Primero verificar la contraseña actual intentando re-autenticar
    const { data: { user } } = await supabase.auth.getUser();
    
    if (!user?.email) {
      throw new Error('No se pudo obtener el email del usuario');
    }

    // Verificar contraseña actual
    const { error: signInError } = await supabase.auth.signInWithPassword({
      email: user.email,
      password: currentPassword,
    });

    if (signInError) {
      throw new Error('La contraseña actual es incorrecta');
    }

    // Cambiar a la nueva contraseña
    await resetPassword(newPassword);

    return { success: true };
  } catch (error) {
    console.error("Error changing password:", error);
    throw error;
  }
}

export async function resetPassword(newPassword: string) {
  try {
    const { error: updateError } = await supabase.auth.updateUser({
      password: newPassword,
    });
    if (updateError) throw `Error al reiniciar la contraseña: ${updateError.message}`;
  } catch (error) {
    return error;
  }
}

export async function sendPasswordResetEmail(email: string) {
  try {
    const redirectUrl = `${window.location.origin}/reset-password`;
    
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: redirectUrl
    });

    if (error) throw error;
    return { success: true };
  } catch (error) {
    console.error("Error sending password reset email:", error);
    throw error;
  }
}
