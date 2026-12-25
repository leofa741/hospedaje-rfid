// src/lib/auth.ts
import { NextAuthOptions } from "next-auth";
import GoogleProvider from "next-auth/providers/google";
import { JWT } from "next-auth/jwt";

// Tipos personalizados
declare module "next-auth/jwt" {
    interface JWT {
        role?: string;
        id?: string;
        name?: string;
        email?: string;
        picture?: string;
        accessToken?: string;
    }
}

declare module "next-auth" {
    interface User {
        role?: string;
        id?: string;
        accessToken?: string;
    }
    interface Session {
        user: {
            id: string;
            name: string;
            email: string;
            image: string;
            role: string;
        };
        accessToken?: string;
    }
}

// ✅ AQUÍ SÍ PUEDE LLEVAR EXPORT
export const authOptions: NextAuthOptions = {
    providers: [
        GoogleProvider({
            clientId: process.env.GOOGLE_CLIENT_ID!,
            clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
        }),
    ],

    callbacks: {
        async signIn({ user, account, profile }) {
            try {
                console.log('🔍 Iniciando signIn con backend...');
                const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/auth/google`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        email: user.email,
                        name: user.name,
                        googleId: (profile as any)?.sub,
                        image: user.image,
                    }),
                });

                const text = await res.text();

                if (!res.ok) {
                    console.error('❌ Backend error:', text);
                    return true;
                }

                const userData = JSON.parse(text);
                user.accessToken = userData.accessToken;
                user.role = userData.user.role;
                user.id = userData.user.id;

                return true;
            } catch (error) {
                console.error('❌ Error en signIn:', error);
                return false;
            }
        },

        async jwt({ token, user }) {
            if (user) {
                token.role = user.role;
                token.id = user.id;
                token.accessToken = user.accessToken;
            }
            return token;
        },

        async session({ session, token }) {
            if (session.user) {
                session.user.role = token.role as string;
                session.user.id = token.id as string;
                (session as any).accessToken = token.accessToken as string;
            }
            return session;
        },
    },
    
    pages: {
        signIn: '/auth/signin',
        error: '/auth/signin',
    },

    secret: process.env.NEXTAUTH_SECRET,
    debug: process.env.NODE_ENV === 'development',
};