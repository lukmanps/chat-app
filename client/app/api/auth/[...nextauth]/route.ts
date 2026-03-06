import NextAuth, { NextAuthOptions } from 'next-auth';
import CredentialsProvider from 'next-auth/providers/credentials';
import { AuthService } from '@/lib/api/services';
import { AuthUser } from '@/types';

export const authOptions: NextAuthOptions = {
    providers: [
        CredentialsProvider({
            name: 'Credentials',
            credentials: {
                email: { label: 'Email', type: 'email' },
                password: { label: 'Password', type: 'password' },
                username: { label: 'Username', type: 'text' },
                isSignup: { label: 'Is Signup', type: 'text' },
            },
            async authorize(credentials) {
                if (!credentials?.email || !credentials?.password) {
                    return null;
                }

                try {
                    let data;
                    if (credentials.isSignup === 'true') {
                        data = await AuthService.signup(credentials.username, credentials.email, credentials.password);
                    } else {
                        data = await AuthService.login(credentials.email, credentials.password);
                    }

                    if (data && data.user && data.token) {
                        return {
                            id: data.user.id || data.user._id || '',
                            name: data.user.username,
                            email: data.user.email,
                            accessToken: data.token,
                            user: data.user,
                        };
                    }
                    return null;
                } catch (error) {
                    const errorMessage = (error as Error).message;
                    throw new Error(errorMessage || 'Authentication failed');
                }
            },
        }),
    ],
    callbacks: {
        async jwt({ token, user }) {
            if (user) {
                token.accessToken = user.accessToken;
                token.user = user.user;
            }
            return token;
        },
        async session({ session, token }) {
            if (token) {
                session.accessToken = token.accessToken as string;
                session.user = token.user as AuthUser;
            }
            return session;
        },
    },
    pages: {
        signIn: '/login',
    },
    session: {
        strategy: 'jwt',
        maxAge: 30 * 24 * 60 * 60, // 30 days
    },
    secret: process.env.NEXTAUTH_SECRET,
};

const handler = NextAuth(authOptions);

export { handler as GET, handler as POST };
