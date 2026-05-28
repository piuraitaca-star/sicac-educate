import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useToast } from '@/hooks/use-toast';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Eye, EyeClosed, Loader2 } from 'lucide-react';
import * as userService from '@/services/user.service';
import { useTheme } from '@/hooks/useTheme';

const Auth = () => {
  const { user, signIn, signUp } = useAuth();
  const { toast } = useToast();
  const { effectiveTheme } = useTheme();

  // Login
  const [loading, setLoading] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Registro
  const [loadingRegister, setLoadingRegister] = useState(false);
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');
  const [regFirstName, setRegFirstName] = useState('');
  const [regLastName, setRegLastName] = useState('');
  const [showRegPassword, setShowRegPassword] = useState(false);
  const [registerSuccess, setRegisterSuccess] = useState(false);

  // Reset password
  const [showResetDialog, setShowResetDialog] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [loadingReset, setLoadingReset] = useState(false);

  if (user) return <Navigate to="/" replace />;

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const result = await signIn(email, password);
      if (result?.error) {
        const msg = result.error.message?.toLowerCase() || '';
        let errorMessage = 'Ha ocurrido un error al iniciar sesión';
        if (msg.includes('invalid login credentials') || msg.includes('invalid_credentials')) {
          errorMessage = 'Credenciales incorrectas. Verifica tu correo y contraseña.';
        } else if (msg.includes('email not confirmed')) {
          errorMessage = 'Debes confirmar tu correo electrónico antes de iniciar sesión.';
        } else if (msg.includes('user not found')) {
          errorMessage = 'No existe una cuenta con este correo electrónico.';
        } else if (result.error.message) {
          errorMessage = result.error.message;
        }
        toast({ title: 'Error de Autenticación', description: errorMessage, variant: 'destructive' });
      }
    } catch {
      toast({ title: 'Error', description: 'Ha ocurrido un error inesperado.', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (regPassword !== regConfirmPassword) {
      toast({ title: 'Error', description: 'Las contraseñas no coinciden.', variant: 'destructive' });
      return;
    }
    if (regPassword.length < 6) {
      toast({ title: 'Error', description: 'La contraseña debe tener al menos 6 caracteres.', variant: 'destructive' });
      return;
    }
    setLoadingRegister(true);
    try {
      const result = await signUp(regEmail, regPassword, regFirstName, regLastName);
      if (result?.error) {
        const msg = result.error.message?.toLowerCase() || '';
        let errorMessage = 'No se pudo crear la cuenta.';
        if (msg.includes('already registered') || msg.includes('already exists')) {
          errorMessage = 'Ya existe una cuenta con este correo electrónico.';
        } else if (result.error.message) {
          errorMessage = result.error.message;
        }
        toast({ title: 'Error de Registro', description: errorMessage, variant: 'destructive' });
      } else {
        setRegisterSuccess(true);
      }
    } catch {
      toast({ title: 'Error', description: 'Ha ocurrido un error inesperado.', variant: 'destructive' });
    } finally {
      setLoadingRegister(false);
    }
  };

  const handlePasswordReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetEmail) {
      toast({ title: 'Error', description: 'Por favor ingresa tu correo electrónico', variant: 'destructive' });
      return;
    }
    setLoadingReset(true);
    try {
      await userService.sendPasswordResetEmail(resetEmail);
      toast({ title: 'Correo Enviado', description: 'Revisa tu correo para restablecer tu contraseña' });
      setShowResetDialog(false);
      setResetEmail('');
    } catch (error: any) {
      toast({ title: 'Error', description: error.message || 'No se pudo enviar el correo de recuperación', variant: 'destructive' });
    } finally {
      setLoadingReset(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="space-y-1 text-center">
          <div className="mx-auto mb-4 flex justify-center">
            <img
              src={effectiveTheme === 'light' ? '/lovable-uploads/logo-color.png' : '/lovable-uploads/logo-white.png'}
              alt="Club Arte & Cultura Logo"
              className="h-16 w-auto"
            />
          </div>
          <CardTitle className="text-2xl text-foreground">SICAC</CardTitle>
          <CardDescription>Sistema Integral de Control Académico</CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="login">
            <TabsList className="grid w-full grid-cols-2 mb-6">
              <TabsTrigger value="login">Iniciar sesión</TabsTrigger>
              <TabsTrigger value="register">Registrarse</TabsTrigger>
            </TabsList>

            {/* LOGIN */}
            <TabsContent value="login">
              <form onSubmit={handleLogin} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="email">Correo electrónico</Label>
                  <Input id="email" type="email" placeholder="tu@email.com" value={email} onChange={(e) => setEmail(e.target.value)} required />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="password">Contraseña</Label>
                  <div className="relative">
                    <Input
                      id="password"
                      type={showPassword ? 'text' : 'password'}
                      placeholder="••••••••"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                    />
                    <span
                      className="absolute right-2 top-1/2 -translate-y-1/2 cursor-pointer text-muted-foreground hover:text-foreground"
                      onClick={() => setShowPassword(!showPassword)}
                    >
                      {showPassword ? <EyeClosed className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </span>
                  </div>
                </div>
                <Button type="submit" className="w-full text-white" disabled={loading}>
                  {loading ? 'Procesando...' : 'Iniciar sesión'}
                </Button>
                <div className="text-center">
                  <Dialog open={showResetDialog} onOpenChange={setShowResetDialog}>
                    <DialogTrigger asChild>
                      <Button variant="link" className="text-sm text-primary">¿Olvidaste tu contraseña?</Button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>Recuperar Contraseña</DialogTitle>
                        <DialogDescription>Ingresa tu correo y te enviaremos un enlace para restablecer tu contraseña.</DialogDescription>
                      </DialogHeader>
                      <form onSubmit={handlePasswordReset} className="space-y-4">
                        <div className="space-y-2">
                          <Label htmlFor="reset-email">Correo electrónico</Label>
                          <Input id="reset-email" type="email" placeholder="tu@email.com" value={resetEmail} onChange={(e) => setResetEmail(e.target.value)} required />
                        </div>
                        <div className="flex gap-2 justify-end">
                          <Button type="button" variant="outline" onClick={() => setShowResetDialog(false)} disabled={loadingReset}>Cancelar</Button>
                          <Button type="submit" disabled={loadingReset}>
                            {loadingReset ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Enviando...</> : 'Enviar Enlace'}
                          </Button>
                        </div>
                      </form>
                    </DialogContent>
                  </Dialog>
                </div>
              </form>
            </TabsContent>

            {/* REGISTRO */}
            <TabsContent value="register">
              {registerSuccess ? (
                <div className="text-center py-6 space-y-3">
                  <div className="text-4xl">📬</div>
                  <h3 className="font-semibold text-lg">¡Cuenta creada!</h3>
                  <p className="text-muted-foreground text-sm">
                    Revisa tu correo <strong>{regEmail}</strong> y confirma tu cuenta para poder ingresar.
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Tu cuenta será activada por un administrador una vez confirmada.
                  </p>
                </div>
              ) : (
                <form onSubmit={handleRegister} className="space-y-4">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-2">
                      <Label htmlFor="firstName">Nombres</Label>
                      <Input id="firstName" placeholder="Juan" value={regFirstName} onChange={(e) => setRegFirstName(e.target.value)} required />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="lastName">Apellidos</Label>
                      <Input id="lastName" placeholder="Pérez" value={regLastName} onChange={(e) => setRegLastName(e.target.value)} required />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="regEmail">Correo electrónico</Label>
                    <Input id="regEmail" type="email" placeholder="tu@email.com" value={regEmail} onChange={(e) => setRegEmail(e.target.value)} required />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="regPassword">Contraseña</Label>
                    <div className="relative">
                      <Input
                        id="regPassword"
                        type={showRegPassword ? 'text' : 'password'}
                        placeholder="Mínimo 6 caracteres"
                        value={regPassword}
                        onChange={(e) => setRegPassword(e.target.value)}
                        required
                      />
                      <span
                        className="absolute right-2 top-1/2 -translate-y-1/2 cursor-pointer text-muted-foreground hover:text-foreground"
                        onClick={() => setShowRegPassword(!showRegPassword)}
                      >
                        {showRegPassword ? <EyeClosed className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </span>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="confirmPassword">Confirmar contraseña</Label>
                    <Input
                      id="confirmPassword"
                      type="password"
                      placeholder="Repite la contraseña"
                      value={regConfirmPassword}
                      onChange={(e) => setRegConfirmPassword(e.target.value)}
                      required
                    />
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Al registrarte, tu cuenta quedará pendiente de activación por un administrador.
                  </p>
                  <Button type="submit" className="w-full text-white" disabled={loadingRegister}>
                    {loadingRegister ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Creando cuenta...</> : 'Crear cuenta'}
                  </Button>
                </form>
              )}
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
};

export default Auth;
