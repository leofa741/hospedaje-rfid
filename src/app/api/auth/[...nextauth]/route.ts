// ruta src/app/api/auth/[...nextauth]/route.ts

import NextAuth, { NextAuthOptions } from "next-auth";
import GoogleProvider from "next-auth/providers/google";
import { JWT } from "next-auth/jwt";

declare module "next-auth/jwt" {
    interface JWT {
        role?: string;
        id?: string;
        name?: string;
        email?: string;
        picture?: string;
        accessToken?: string; // ✅ Agregar JWT token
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
        accessToken?: string; // ✅ Agregar JWT token
    }
}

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

                console.log('📡 Backend response status:', res.status);

                const text = await res.text();

                console.log('📄 Backend response text:', text);

                if (!res.ok) {
                    console.error('❌ Backend error:', text);
                    return true;
                }

                const userData = JSON.parse(text);
                console.log('✅ Backend response ', userData);


                // ✅ GUARDAR JWT TOKEN
                user.accessToken = userData.accessToken;
                user.role = userData.user.role;
                user.id = userData.user.id;

                return true;
            } catch (error) {
                console.error('❌ Error en signIn:', error);
                return false;
            }
        },

        async jwt({ token, user, account }) {
            if (user) {
                token.role = user.role;
                token.id = user.id;
                token.accessToken = user.accessToken; // ✅ Guardar token
            }
            return token;
        },

        async session({ session, token }) {
            if (session.user) {
                session.user.role = token.role as string;
                session.user.id = token.id as string;
                session.accessToken = token.accessToken as string; // ✅ Pasar token a session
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

const handler = NextAuth(authOptions);
export { handler as GET, handler as POST };