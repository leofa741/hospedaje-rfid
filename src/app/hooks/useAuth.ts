import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

export function useAuth(requiredRole?: 'user' | 'admin' | 'super_admin') {
  const { data: session, status } = useSession();
  const router = useRouter();

  console.log('🔍 useAuth session:', session);

  useEffect(() => {
    if (status === "loading") return;

    // Si no está autenticado, redirigir al login
    if (!session) {
      router.push("/auth/signin");
      return;
    }

    // Si requiere rol específico y no lo tiene
    if (requiredRole && session.user?.role !== requiredRole) {
      // Si es admin o super_admin, permitir acceso
      if (requiredRole === 'admin' && session.user?.role === 'super_admin') {
        return;
      }
      router.push("/unauthorized");
    }
  }, [session, status, router, requiredRole]);

  return { session, status, isAuthenticated: !!session };
}

// Hook específico para admin
export function useAdminAuth() {
  return useAuth('admin');
}

// Hook específico para super admin
export function useSuperAdminAuth() {
  return useAuth('super_admin');
}

// Hook para verificar rol
export function useUserRole() {
  const { data: session } = useSession();
  return session?.user?.role || 'guest';
}