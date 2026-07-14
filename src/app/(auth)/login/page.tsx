"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { signInWithPopup, GoogleAuthProvider } from "firebase/auth";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { auth, db } from "@/lib/firebase";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Loader2 } from "lucide-react";

export default function LoginPage() {
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleGoogleSignIn = async () => {
    setError("");
    setLoading(true);

    try {
      const provider = new GoogleAuthProvider();
      const result = await signInWithPopup(auth, provider);
      const user = result.user;

      // Check if user document exists in Firestore
      const userDocRef = doc(db, "users", user.uid);
      const userDoc = await getDoc(userDocRef);

      if (!userDoc.exists()) {
        // Create user document with default role 'agent'
        await setDoc(userDocRef, {
          email: user.email,
          role: "agent",
          created_at: new Date(),
        });
      }

      router.push("/"); // Redirect to dashboard after successful login
    } catch (err: any) {
      console.error(err);
      setError(err.message || "Failed to authenticate with Google.");
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4 py-12 sm:px-6 lg:px-8">
      <Card className="w-full max-w-md shadow-lg border border-border">
        <CardHeader className="space-y-2 text-center pb-6">
          <CardTitle className="text-3xl font-extrabold tracking-tight">
            Black ERP
          </CardTitle>
          <CardDescription>
            Authenticate with Google to access the ERP dashboard
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          {error && (
            <div className="rounded-md bg-destructive/10 p-3 text-sm text-destructive font-medium">
              ERR: {error}
            </div>
          )}

          <Button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={loading}
            className="w-full py-6 flex items-center justify-center gap-3 cursor-pointer text-base font-semibold shadow-sm transition-all hover:scale-[1.01]"
          >
            {loading ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin" />
                Signing in...
              </>
            ) : (
              <>
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 18 18"
                  className="mr-1"
                >
                  <path
                    fill="currentColor"
                    d="M17.64 9.2c0-.63-.06-1.25-.16-1.84H9v3.47h4.84c-.21 1.12-.84 2.07-1.79 2.7v2.24h2.9c1.7-1.57 2.69-3.88 2.69-6.57z"
                  />
                  <path
                    fill="currentColor"
                    d="M9 18c2.43 0 4.47-.8 5.96-2.23l-2.9-2.24c-.8.54-1.84.87-3.06.87-2.35 0-4.33-1.59-5.04-3.73H.95v2.3C2.43 15.89 5.5 18 9 18z"
                  />
                  <path
                    fill="currentColor"
                    d="M3.96 10.67A5.4 5.4 0 0 1 3.6 9c0-.58.1-1.15.27-1.67V5.03H.95A8.99 8.99 0 0 0 0 9c0 1.48.36 2.9 1 4.17l2.96-2.5z"
                  />
                  <path
                    fill="currentColor"
                    d="M9 3.6c1.32 0 2.5.45 3.44 1.35l2.58-2.58C13.46.8 11.43 0 9 0 5.5 0 2.43 2.1 1 5.03l2.96 2.3c.71-2.14 2.69-3.73 5.04-3.73z"
                  />
                </svg>
                Sign in with Google
              </>
            )}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
