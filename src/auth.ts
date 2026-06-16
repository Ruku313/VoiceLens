import NextAuth from "next-auth"
import Google from "next-auth/providers/google"

import { createClient } from "@supabase/supabase-js"

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
const supabase = createClient(supabaseUrl, supabaseKey);

export const { handlers, signIn, signOut, auth } = NextAuth({
    providers: [Google({
        clientId: process.env.AUTH_GOOGLE_ID!,
        clientSecret: process.env.AUTH_GOOGLE_SECRET!,
        authorization: {
            params: {
                prompt: "consent",
                access_type: "offline",
                response_type: "code",
            },
        },
    })],
    pages: {
        signIn: "/login",
    },


callbacks: {
        // This triggers immediately after Google says "Login Successful"
        async signIn({ user }) {
            try {
                // Directly insert the user into your custom Supabase table
                const { error } = await supabase
                    .from('users')
                    .insert([
                        {
                            user_name: user.name,
                            user_email: user.email,
                        }
                    ]);

                if (error) {
                    console.error("Failed to save to Supabase:", error);
                } else {
                    console.log("Successfully saved user to Supabase!");
                }
                
                return true; 
            } catch (error) {
                console.error("Unexpected error during Supabase insert:", error);
                return true; 
            }
        }
    }
})