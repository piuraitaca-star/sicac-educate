import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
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
  const { user, signIn } = useAuth();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const { effectiveTheme } = useTheme();

  const [showPassword, setShowPassword] = useState(false);
  const [showResetDialog, setShowResetDialog] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [loadingReset, setLoadingReset] = useState(false);

  // Redirect if already authenticated
  if (user) {
    return <Navigate to="/" replace />;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const result = await signIn(email, password);

      if (result?.error) {
        let errorMessage = 'Ha ocurrido un error al iniciar sesión';

        // Mensajes específicos según el código de error de Supabase
        const errorMsg = result.error.message?.toLowerCase() || '';
        
        if (errorMsg.includes('invalid login credentials') || errorMsg.includes('invalid_credentials')) {
          errorMessage = 'Credenciales incorrectas. Verifica tu correo y contraseña.';
        } else if (errorMsg.includes('email not confirmed')) {
          errorMessage = 'Debes confirmar tu correo electrónico antes de iniciar sesión.';
        } else if (errorMsg.includes('user not found')) {
          errorMessage = 'No existe una cuenta con este correo electrónico.';
        } else if (errorMsg.includes('network')) {
          errorMessage = 'Error de conexión. Verifica tu conexión a internet.';
        } else if (result.error.message) {
          errorMessage = result.error.message;
        }

        toast({
          title: "Error de Autenticación",
          description: errorMessage,
          variant: "destructive",
        });
      } else {
        // Éxito - no mostrar toast aquí porque la redirección será automática
        // El usuario será redirigido por el useEffect en useAuth
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Ha ocurrido un error inesperado. Por favor, intenta nuevamente.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordReset = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!resetEmail) {
      toast({
        title: "Error",
        description: "Por favor ingresa tu correo electrónico",
        variant: "destructive",
      });
      return;
    }

    setLoadingReset(true);

    try {
      await userService.sendPasswordResetEmail(resetEmail);
      
      toast({
        title: "Correo Enviado",
        description: "Revisa tu correo para restablecer tu contraseña",
      });
      
      setShowResetDialog(false);
      setResetEmail('');
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "No se pudo enviar el correo de recuperación",
        variant: "destructive",
      });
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
              src={effectiveTheme === 'light' 
                ? "/lovable-uploads/logo-color.png"
                : "/lovable-uploads/logo-white.png" 
              }
              alt="Club Arte & Cultura Logo"
              className="h-16 w-auto"
            />
          </div>
          <CardTitle className="text-2xl text-foreground">
            SICAC - Acceso al Sistema
          </CardTitle>
          <CardDescription>
            Sistema Integral de Control Académico<br />
            Ingresa con tus credenciales autorizadas
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">Correo electrónico</Label>
              <Input
                id="email"
                type="email"
                placeholder="tu@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">Contraseña</Label>
              <div className='relative'>
                <Input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <span
                  className='absolute right-2 top-1/2 -translate-y-1/2 cursor-pointer text-muted-foreground hover:text-foreground'
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                >
                  {showPassword ? <EyeClosed className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </span>
              </div>
            </div>

            <Button
              type="submit"
              className="w-full text-white"
              disabled={loading}
            >
              {loading ? 'Procesando...' : 'Iniciar sesión'}
            </Button>

            <div className="text-center mt-4">
              <Dialog open={showResetDialog} onOpenChange={setShowResetDialog}>
                <DialogTrigger asChild>
                  <Button variant="link" className="text-sm text-primary">
                    ¿Olvidaste tu contraseña?
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Recuperar Contraseña</DialogTitle>
                    <DialogDescription>
                      Ingresa tu correo electrónico y te enviaremos un enlace para restablecer tu contraseña.
                    </DialogDescription>
                  </DialogHeader>
                  <form onSubmit={handlePasswordReset} className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="reset-email">Correo electrónico</Label>
                      <Input
                        id="reset-email"
                        type="email"
                        placeholder="tu@email.com"
                        value={resetEmail}
                        onChange={(e) => setResetEmail(e.target.value)}
                        required
                      />
                    </div>
                    <div className="flex gap-2 justify-end">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => setShowResetDialog(false)}
                        disabled={loadingReset}
                      >
                        Cancelar
                      </Button>
                      <Button type="submit" disabled={loadingReset}>
                        {loadingReset ? (
                          <>
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            Enviando...
                          </>
                        ) : (
                          'Enviar Enlace'
                        )}
                      </Button>
                    </div>
                  </form>
                </DialogContent>
              </Dialog>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
};

export default Auth;