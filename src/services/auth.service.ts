// src/services/auth.service.ts
const API_URL = 'http://localhost:3000/api';

export async function login(email: string, password: string) {
  try {
    const res = await fetch(`${API_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    
    if (!res.ok) {
      const errorData = await res.json();
      return { error: new Error(errorData.error || errorData.message || 'Error en login') };
    }

    const data = await res.json();
    // Guardamos el token devuelto por nuestro backend Fastify
    localStorage.setItem('sicac_token', data.session.access_token);
    return { error: null, data };
  } catch (error) {
    console.error('Error inesperado en login:', error);
    return { error: error as Error };
  }
}

export async function getUserProfile() {
  const token = localStorage.getItem('sicac_token');
  if (!token) return { data: null, error: new Error('No hay sesión activa') };

  try {
    const res = await fetch(`${API_URL}/auth/me`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    
    if (!res.ok) {
      localStorage.removeItem('sicac_token');
      throw new Error('Token inválido o expirado');
    }
    
    const data = await res.json();
    return { data, error: null };
  } catch (error) {
    return { data: null, error: error as Error };
  }
}

export async function signOut() {
  localStorage.removeItem('sicac_token');
  window.location.replace("/auth");
}

// Ya no usamos el signUp directo desde el frontend para mantener la integridad,
// pero dejamos el stub por si acaso.
export async function register(email: string, password: string, firstName?: string, lastName?: string) {
  console.warn("El registro directo ha sido deshabilitado. Debe hacerse por un admin.");
  return { error: new Error("Registro deshabilitado") };
}
