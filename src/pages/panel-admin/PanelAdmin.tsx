import { useState, useEffect } from 'react';
import { DashboardLayout } from '@/components/DashboardLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/use-toast";
import { Shield, Users, Lock, Loader2 } from "lucide-react";
import * as rbacService from '@/services/rbac.service';

export default function PanelAdmin() {
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  
  const [usuarios, setUsuarios] = useState<rbacService.Usuario[]>([]);
  const [roles, setRoles] = useState<rbacService.Rol[]>([]);
  const [permisos, setPermisos] = useState<rbacService.Permiso[]>([]);
  
  const [selectedRoleForPerms, setSelectedRoleForPerms] = useState<string>('');
  const [rolePermissions, setRolePermissions] = useState<string[]>([]);
  const [savingPerms, setSavingPerms] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const [u, r, p] = await Promise.all([
        rbacService.getUsuarios(),
        rbacService.getRoles(),
        rbacService.getPermisos()
      ]);
      setUsuarios(u);
      setRoles(r);
      setPermisos(p);
      if (r.length > 0) {
        setSelectedRoleForPerms(r[0].id);
        loadRolePermissions(r[0].id);
      }
    } catch (error: any) {
      toast({
        title: "Error al cargar datos",
        description: error.message,
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const loadRolePermissions = async (rolId: string) => {
    try {
      const perms = await rbacService.getRolPermisos(rolId);
      setRolePermissions(perms.map(p => p.permiso_id));
    } catch (error) {
      console.error(error);
    }
  };

  const handleRoleSelect = (rolId: string) => {
    setSelectedRoleForPerms(rolId);
    loadRolePermissions(rolId);
  };

  const handleUserRoleChange = async (userId: string, rolId: string) => {
    try {
      await rbacService.asignarRol(userId, rolId);
      toast({
        title: "Rol asignado",
        description: "Se ha actualizado el rol del usuario."
      });
      // Actualizar localmente
      setUsuarios(prev => prev.map(u => {
        if (u.id === userId) {
          const newRole = roles.find(r => r.id === rolId);
          return { ...u, rol: { id: rolId, nombre: newRole ? newRole.nombre : 'sin_rol' } };
        }
        return u;
      }));
    } catch (error: any) {
      toast({
        title: "Error al asignar rol",
        description: error.message,
        variant: "destructive"
      });
    }
  };

  const handlePermissionToggle = (permisoId: string, checked: boolean) => {
    if (checked) {
      setRolePermissions(prev => [...prev, permisoId]);
    } else {
      setRolePermissions(prev => prev.filter(id => id !== permisoId));
    }
  };

  const savePermissions = async () => {
    if (!selectedRoleForPerms) return;
    try {
      setSavingPerms(true);
      await rbacService.asignarPermisos(selectedRoleForPerms, rolePermissions);
      toast({
        title: "Permisos guardados",
        description: "Se ha actualizado la matriz de seguridad del rol."
      });
    } catch (error: any) {
      toast({
        title: "Error al guardar permisos",
        description: error.message,
        variant: "destructive"
      });
    } finally {
      setSavingPerms(false);
    }
  };

  // Agrupar permisos por módulo
  const permisosPorModulo = permisos.reduce((acc, p) => {
    if (!acc[p.modulo]) acc[p.modulo] = [];
    acc[p.modulo].push(p);
    return acc;
  }, {} as Record<string, rbacService.Permiso[]>);

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex flex-col items-center justify-center min-h-[60vh]">
          <Loader2 className="h-8 w-8 animate-spin mb-4 text-primary" />
          <p className="text-muted-foreground">Cargando módulo de seguridad...</p>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-foreground flex items-center gap-3">
            <Shield className="h-8 w-8 text-primary" />
            Administración del Sistema
          </h1>
          <p className="text-muted-foreground mt-2">
            Gestión centralizada de control de acceso, roles y asignaciones de usuarios.
          </p>
        </div>

        <Tabs defaultValue="usuarios" className="w-full">
          <TabsList className="mb-4">
            <TabsTrigger value="usuarios" className="flex gap-2">
              <Users className="h-4 w-4" /> Usuarios
            </TabsTrigger>
            <TabsTrigger value="roles" className="flex gap-2">
              <Lock className="h-4 w-4" /> Roles y Permisos
            </TabsTrigger>
          </TabsList>

          {/* TAB USUARIOS */}
          <TabsContent value="usuarios">
            <Card>
              <CardHeader>
                <CardTitle>Gestión de Usuarios</CardTitle>
                <CardDescription>
                  Lista de todos los usuarios registrados en el sistema y sus roles asignados.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="rounded-md border border-border overflow-hidden">
                  <Table>
                    <TableHeader className="bg-muted/50">
                      <TableRow>
                        <TableHead>Email</TableHead>
                        <TableHead>Fecha Registro</TableHead>
                        <TableHead>Último Acceso</TableHead>
                        <TableHead className="w-[200px]">Rol Asignado</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {usuarios.map(user => (
                        <TableRow key={user.id}>
                          <TableCell className="font-medium">{user.email}</TableCell>
                          <TableCell className="text-muted-foreground">
                            {new Date(user.created_at).toLocaleDateString()}
                          </TableCell>
                          <TableCell className="text-muted-foreground">
                            {user.last_sign_in_at ? new Date(user.last_sign_in_at).toLocaleDateString() : 'Nunca'}
                          </TableCell>
                          <TableCell>
                            <Select 
                              value={user.rol.id || "sin_rol"} 
                              onValueChange={(val) => handleUserRoleChange(user.id, val)}
                            >
                              <SelectTrigger className="w-[180px]">
                                <SelectValue placeholder="Asignar rol..." />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="sin_rol" disabled>Sin Rol</SelectItem>
                                {roles.map(r => (
                                  <SelectItem key={r.id} value={r.id}>{r.nombre}</SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* TAB ROLES Y PERMISOS */}
          <TabsContent value="roles">
            <div className="grid grid-cols-1 md:grid-cols-[300px_1fr] gap-6">
              {/* Selector de Roles */}
              <Card>
                <CardHeader>
                  <CardTitle>Roles</CardTitle>
                  <CardDescription>Selecciona un rol para ver y editar sus permisos.</CardDescription>
                </CardHeader>
                <CardContent className="p-0">
                  <div className="flex flex-col">
                    {roles.map(role => (
                      <button
                        key={role.id}
                        onClick={() => handleRoleSelect(role.id)}
                        className={`p-4 text-left flex flex-col gap-1 border-b border-border transition-colors hover:bg-muted/50 ${
                          selectedRoleForPerms === role.id ? 'bg-primary/5 border-l-4 border-l-primary' : 'border-l-4 border-l-transparent'
                        }`}
                      >
                        <span className="font-semibold text-foreground capitalize">{role.nombre.replace('_', ' ')}</span>
                        <span className="text-xs text-muted-foreground">{role.descripcion}</span>
                      </button>
                    ))}
                  </div>
                </CardContent>
              </Card>

              {/* Matriz de Permisos */}
              <Card>
                <CardHeader className="flex flex-row items-center justify-between">
                  <div>
                    <CardTitle>Matriz de Permisos</CardTitle>
                    <CardDescription>
                      Habilita o deshabilita los accesos para el rol seleccionado.
                    </CardDescription>
                  </div>
                  <Button onClick={savePermissions} disabled={savingPerms || !selectedRoleForPerms}>
                    {savingPerms && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    Guardar Cambios
                  </Button>
                </CardHeader>
                <CardContent>
                  {!selectedRoleForPerms ? (
                    <div className="p-8 text-center text-muted-foreground border-2 border-dashed rounded-lg">
                      Selecciona un rol de la lista para gestionar sus permisos.
                    </div>
                  ) : (
                    <div className="space-y-8">
                      {Object.entries(permisosPorModulo).map(([modulo, perms]) => (
                        <div key={modulo}>
                          <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground border-b border-border pb-2 mb-4">
                            {modulo}
                          </h3>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            {perms.map(perm => (
                              <div key={perm.id} className="flex items-start space-x-3 bg-muted/30 p-3 rounded-lg border border-border/50">
                                <Checkbox 
                                  id={perm.id} 
                                  checked={rolePermissions.includes(perm.id)}
                                  onCheckedChange={(checked) => handlePermissionToggle(perm.id, !!checked)}
                                  className="mt-1"
                                />
                                <div className="space-y-1 leading-none">
                                  <label 
                                    htmlFor={perm.id} 
                                    className="text-sm font-medium leading-none cursor-pointer peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                                  >
                                    {perm.codigo}
                                  </label>
                                  <p className="text-xs text-muted-foreground">
                                    {perm.descripcion}
                                  </p>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  );
}
