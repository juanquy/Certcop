import { NextAuthOptions } from 'next-auth';
import CredentialsProvider from 'next-auth/providers/credentials';
import { MongoDBAdapter } from '@auth/mongodb-adapter';
import clientPromise from '@/lib/mongodb';
import bcrypt from 'bcryptjs';
import dbConnect from '@/lib/dbConnect';
import User from '@/models/User';

export const authOptions: NextAuthOptions = {
  adapter: MongoDBAdapter(clientPromise) as any,
  // Add custom events handling to ensure proper cleanup
  events: {
    async signOut({ token }) {
      try {
        // When signOut happens, we can do cleanup here on the server side
        console.log('[NextAuth] User signed out:', token?.sub);
      } catch (error) {
        console.error('[NextAuth] Error during signOut event:', error);
      }
    }
  },
  providers: [
    CredentialsProvider({
      name: 'Credentials',
      credentials: {
        email: { label: 'Email', type: 'text' },
        password: { label: 'Password', type: 'password' },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          throw new Error('Email and password are required');
        }

        await dbConnect();

        const user = await User.findOne({ email: credentials.email.toLowerCase() });

        if (!user) {
          throw new Error('No user found with this email');
        }

        const isPasswordMatch = await bcrypt.compare(
          credentials.password,
          user.password
        );

        if (!isPasswordMatch) {
          throw new Error('Invalid password');
        }

        return {
          id: user._id ? user._id.toString() : '',
          email: user.email,
          name: user.firstName + ' ' + user.lastName,
          role: user.role,
        };
      },
    }),
  ],
  session: {
    strategy: 'jwt',
    maxAge: 30 * 24 * 60 * 60, // 30 days
  },
  events: {
    async signIn({ user }) {
      // Update lastLoginAt when user logs in
      try {
        await dbConnect();
        if (user?.id) {
          await User.findByIdAndUpdate(
            user.id,
            { lastLoginAt: new Date() },
            { new: true }
          );
          console.log(`[Auth] Updated lastLoginAt for user: ${user.id}`);
        }
      } catch (error) {
        console.error('Error updating lastLoginAt:', error);
      }
    },
    async signOut({ token }) {
      // Set lastLoginAt to null when user signs out
      try {
        await dbConnect();
        if (token?.id) {
          await User.findByIdAndUpdate(
            token.id,
            { lastLoginAt: null }
          );
          console.log(`[Auth] Updated lastLoginAt to null for user: ${token.id}`);
        }
      } catch (error) {
        console.error('[Auth] Error updating lastLoginAt during signOut:', error);
      }
    },
  },
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = user.role;
      }
      return token;
    },
    async session({ session, token }) {
      if (token) {
        session.user.id = token.id as string;
        session.user.role = token.role as string;
      }
      return session;
    },
  },
  pages: {
    signIn: '/auth/login',
    signOut: '/',
    error: '/auth/error',
  },
  secret: process.env.NEXTAUTH_SECRET,
};