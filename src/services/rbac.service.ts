const API_URL = 'http://localhost:3000/api/rbac';

const getAuthToken = () => {
  return localStorage.getItem('sicac_token');
};

const getHeaders = () => {
  const token = getAuthToken();
  return {
    'Content-Type': 'application/json',
    ...(token ? { 'Authorization': `Bearer ${token}` } : {})
  };
};

export interface Usuario {
  id: string;
  email: string;
  created_at: string;
  last_sign_in_at: string;
  rol: {
    id: string | null;
    nombre: string;
  };
}

export interface Rol {
  id: string;
  nombre: string;
  descripcion: string;
}

export interface Permiso {
  id: string;
  codigo: string;
  descripcion: string;
  modulo: string;
}

export const getUsuarios = async (): Promise<Usuario[]> => {
  const response = await fetch(`${API_URL}/usuarios`, { headers: getHeaders() });
  if (!response.ok) throw new Error('Error al obtener usuarios');
  return response.json();
};

export const getRoles = async (): Promise<Rol[]> => {
  const response = await fetch(`${API_URL}/roles`, { headers: getHeaders() });
  if (!response.ok) throw new Error('Error al obtener roles');
  return response.json();
};

export const getPermisos = async (): Promise<Permiso[]> => {
  const response = await fetch(`${API_URL}/permisos`, { headers: getHeaders() });
  if (!response.ok) throw new Error('Error al obtener permisos');
  return response.json();
};

export const getRolPermisos = async (rolId: string): Promise<any[]> => {
  const response = await fetch(`${API_URL}/roles/${rolId}/permisos`, { headers: getHeaders() });
  if (!response.ok) throw new Error('Error al obtener permisos del rol');
  return response.json();
};

export const asignarRol = async (userId: string, rolId: string): Promise<any> => {
  const response = await fetch(`${API_URL}/usuarios/${userId}/rol`, {
    method: 'PUT',
    headers: getHeaders(),
    body: JSON.stringify({ rolId })
  });
  if (!response.ok) throw new Error('Error al asignar rol');
  return response.json();
};

export const asignarPermisos = async (rolId: string, permisosIds: string[]): Promise<any> => {
  const response = await fetch(`${API_URL}/roles/${rolId}/permisos`, {
    method: 'PUT',
    headers: getHeaders(),
    body: JSON.stringify({ permisosIds })
  });
  if (!response.ok) throw new Error('Error al asignar permisos');
  return response.json();
};
