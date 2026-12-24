"use client";

import { useSession } from "next-auth/react";

import { useAdminAuth } from "@/app/hooks/useAuth";
import { useEffect, useState } from "react";
import Swal from "sweetalert2";

interface User {
  id: string;
  email: string;
  name: string;
  role: 'user' | 'admin' | 'super_admin';
  isActive: boolean;
  lastLogin?: Date;
  googleId?: string;
  createdAt: Date;
  updatedAt: Date;
}

export default function UsersAdminPage() {
  const { session, status } = useAdminAuth();
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  

  useEffect(() => {
    if (status === "loading") return;
    fetchUsers();
  }, [status]);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/users/admin');
      if (!res.ok) throw new Error('Error al obtener usuarios');
      const data = await res.json();
      setUsers(data);
    } catch (error) {
      console.error('Error:', error);
      Swal.fire({
        icon: 'error',
        title: 'Error',
        text: 'No se pudieron cargar los usuarios',
        confirmButtonColor: '#dc2626',
      });
    } finally {
      setLoading(false);
    }
  };

const handleUpdateRole = async (userId: string, newRole: string) => {
  const currentUserId = session?.user?.id;

  if (userId === currentUserId) {
    Swal.fire({
      icon: 'warning',
      title: 'Acción bloqueada',
      text: 'No podés cambiar tu propio rol',
      confirmButtonColor: '#f59e0b',
    });
    return;
  }

  try {
    const res = await fetch(`/api/users/admin/${userId}/role`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ role: newRole }),
    });

    if (!res.ok) throw new Error('Error al actualizar rol');

    Swal.fire({
      icon: 'success',
      title: '¡Éxito!',
      text: 'Rol actualizado correctamente',
      confirmButtonColor: '#10b981',
    });

    fetchUsers();
  } catch (error) {
    Swal.fire({
      icon: 'error',
      title: 'Error',
      text: 'No se pudo actualizar el rol',
      confirmButtonColor: '#dc2626',
    });
  }
};

  const handleToggleActive = async (userId: string, currentStatus: boolean) => {
    try {
      const res = await fetch(`/api/users/admin/${userId}/toggle-active`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });

      if (!res.ok) throw new Error('Error al actualizar estado');

      Swal.fire({
        icon: 'success',
        title: '¡Éxito!',
        text: `Usuario ${currentStatus ? 'bloqueado' : 'activado'} correctamente`,
        confirmButtonColor: '#10b981',
      });

      fetchUsers();
    } catch (error) {
      Swal.fire({
        icon: 'error',
        title: 'Error',
        text: 'No se pudo actualizar el estado',
        confirmButtonColor: '#dc2626',
      });
    }
  };

  if (status === "loading") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-900">
        <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-gold-500"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-900 text-white p-8">
      <div className="max-w-7xl mx-auto">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-4xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-gold-400 to-gold-600">
            👥 Administración de Usuarios
          </h1>
          <span className="px-4 py-2 bg-blue-500/20 text-blue-400 rounded-full">
            {users.length} usuarios
          </span>
        </div>

        {loading ? (
          <div className="text-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-4 border-gold-500 mx-auto"></div>
          </div>
        ) : (
          <div className="space-y-4">
            {users.map((user) => (
              <div
                key={user.id}
                className="bg-gray-800/50 rounded-xl p-6 border border-gray-700/50 hover:border-gold-500/50 transition-all"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-4">
                    <div className="w-16 h-16 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center">
                      <span className="text-2xl font-bold text-white">
                        {user.name.charAt(0)}
                      </span>
                    </div>
                    <div>
                      <div className="font-bold text-xl">{user.name}</div>
                      <div className="text-gray-400">{user.email}</div>
                      {user.googleId && (
                        <div className="text-sm text-gray-500">
                          Google ID: {user.googleId.substring(0, 12)}...
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center space-x-4">
                    {/* Rol */}
                    <select
                      value={user.role}
                      onChange={(e) => handleUpdateRole(user.id, e.target.value)}
                      className={`px-4 py-2 rounded-lg font-semibold ${
                        user.role === 'admin' ? 'bg-blue-500/20 text-blue-400' :
                        user.role === 'super_admin' ? 'bg-purple-500/20 text-purple-400' :
                        'bg-green-500/20 text-green-400'
                      }`}
                    >
                      <option value="user">Usuario</option>
                      <option value="admin">Administrador</option>
                      <option value="super_admin">Super Admin</option>
                    </select>

                    {/* Estado */}
                    <button
                      onClick={() => handleToggleActive(user.id, user.isActive)}
                      className={`px-4 py-2 rounded-lg font-semibold ${
                        user.isActive
                          ? 'bg-green-500/20 text-green-400 hover:bg-green-500/30'
                          : 'bg-red-500/20 text-red-400 hover:bg-red-500/30'
                      }`}
                    >
                      {user.isActive ? '✅ Activo' : '❌ Inactivo'}
                    </button>
                  </div>
                </div>

                {/* Información adicional */}
                <div className="mt-4 pt-4 border-t border-gray-700/50 grid grid-cols-2 md:grid-cols-4 gap-4 text-sm text-gray-400">
                  <div>
                    <div className="text-xs text-gray-500">Último login</div>
                    <div>{user.lastLogin ? new Date(user.lastLogin).toLocaleDateString() : 'Nunca'}</div>
                  </div>
                  <div>
                    <div className="text-xs text-gray-500">Creado</div>
                    <div>{new Date(user.createdAt).toLocaleDateString()}</div>
                  </div>
                  <div>
                    <div className="text-xs text-gray-500">Actualizado</div>
                    <div>{new Date(user.updatedAt).toLocaleDateString()}</div>
                  </div>
                  <div>
                    <div className="text-xs text-gray-500">ID</div>
                    <div className="text-xs">{user.id.substring(0, 8)}...</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}