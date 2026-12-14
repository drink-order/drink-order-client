"use client";

import { useForm } from "react-hook-form";
import * as z from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "@/hooks/use-toast";
import Link from "next/link";
import Image from "next/image";

const phoneRegex = /^0\d{8,9}$/;

const FormSchema = z.object({
  identifier: z
    .string()
    .min(1, "Email or phone number is required")
    .refine(
      (val) =>
        z.string().email().safeParse(val).success || phoneRegex.test(val),
      "Must be a valid email or Cambodian phone number"
    ),
  password: z
    .string()
    .min(1, "Password is required")
    .min(8, "Password must have at least 8 characters"),
});

const SignInForm = () => {
  const router = useRouter();
  const { toast } = useToast();
  const { login, googleLogin } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const signInErrorShown = useRef(false);

  // A failed Google sign-in comes back here as ?error=...
  // Show one fixed message (never the text from the address),
  // then take the parameter out of the address.
  useEffect(() => {
    if (signInErrorShown.current) return;
    const params = new URLSearchParams(window.location.search);
    if (!params.has("error")) return;
    signInErrorShown.current = true;

    toast({
      title: "Google Sign In Error",
      description: "Google sign-in didn't work. Please try again.",
      variant: "destructive",
    });

    params.delete("error");
    const query = params.toString();
    window.history.replaceState(
      null,
      "",
      window.location.pathname + (query ? `?${query}` : "")
    );
  }, [toast]);

  const form = useForm({
    resolver: zodResolver(FormSchema),
    defaultValues: {
      identifier: "",
      password: "",
    },
  });

  // Helper function to check if input is email or phone
  const isEmail = (value) => {
    return z.string().email().safeParse(value).success;
  };

  // Helper function to normalize Cambodian phone number
  const normalizePhoneNumber = (phone) => {
    // Remove any spaces, dashes, or other characters except + and digits
    const cleaned = phone.replace(/[^\d+]/g, '');
    
    // If starts with 0, replace with +855
    if (cleaned.startsWith('0')) {
      return '+855' + cleaned.slice(1);
    }
    
    // If starts with +855, keep as is
    if (cleaned.startsWith('+855')) {
      return cleaned;
    }
    
    // If starts with 855, add +
    if (cleaned.startsWith('855')) {
      return '+' + cleaned;
    }
    
    // If just the number without country code, add +855
    if (cleaned.length >= 8 && cleaned.length <= 9 && !cleaned.includes('+')) {
      return '+855' + cleaned;
    }
    
    return cleaned;
  };

  const onSubmit = async (values) => {
    setIsLoading(true);
    try {
      const identifier = values.identifier.trim();
      let result;

      if (isEmail(identifier)) {
        // Email login - use the identifier field for backward compatibility
        result = await login({
          identifier: identifier.toLowerCase(),
          password: values.password
        });
      } else {
        // Phone login - normalize phone number and use identifier field
        const normalizedPhone = normalizePhoneNumber(identifier);
        result = await login({
          identifier: normalizedPhone,
          password: values.password
        });
      }

      if (result.success) {
        toast({
          title: "Success",
          description: "Logged in successfully",
          variant: "default",
        });
        router.push("/");
      } else {
        // Handle different types of errors
        if (result.errors) {
          // Handle validation errors from server
          Object.keys(result.errors).forEach((field) => {
            if (field === 'email' || field === 'phone' || field === 'identifier') {
              form.setError('identifier', {
                type: "server",
                message: Array.isArray(result.errors[field]) 
                  ? result.errors[field][0] 
                  : result.errors[field],
              });
            } else if (field === 'password') {
              form.setError('password', {
                type: "server",
                message: Array.isArray(result.errors[field]) 
                  ? result.errors[field][0] 
                  : result.errors[field],
              });
            }
          });
        } else {
          toast({
            title: "Error",
            description: result.error || "Invalid credentials",
            variant: "destructive",
          });
        }
      }
    } catch (error) {
      console.error('Login error:', error);
      toast({
        title: "Error",
        description: "Something went wrong. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setIsGoogleLoading(true);
    try {
      await googleLogin();
    } catch (error) {
      console.error('Google login error:', error);
      toast({
        title: "Google Sign In Error",
        description: "Failed to sign in with Google. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsGoogleLoading(false);
    }
  };

  return (
    <section className="min-h-screen bg-gray-50">
      <div className="flex min-h-screen flex-col items-center justify-center px-4 py-10 mx-auto">
        <div className="mb-6 flex flex-col items-center gap-2">
          <Image src="/logo-192.png" alt="" width={72} height={72} priority />
          <span className="text-xl font-bold text-secondary">One Cup</span>
        </div>
        <div className="surface w-full sm:max-w-md">
          <div className="p-6 space-y-4 md:space-y-6 sm:p-8">
            <h1 className="text-xl font-bold leading-tight tracking-tight text-gray-900 md:text-2xl">
              Sign in to your account
            </h1>
            <div className="space-y-4 md:space-y-6">
              <div>
                <label
                  htmlFor="identifier"
                  className="field-label"
                >
                  Email or Phone Number
                </label>
                <input
                  type="text"
                  {...form.register("identifier")}
                  id="identifier"
                  className="field"
                  placeholder="john@example.com or 012345678"
                />
                <p className="text-red-600 text-sm mt-1">
                  {form.formState.errors.identifier?.message}
                </p>
              </div>

              <div>
                <label
                  htmlFor="password"
                  className="field-label"
                >
                  Password
                </label>
                <input
                  type="password"
                  {...form.register("password")}
                  id="password"
                  placeholder="••••••••"
                  className="field"
                />
                <p className="text-red-600 text-sm mt-1">
                  {form.formState.errors.password?.message}
                </p>
              </div>

              <button
                onClick={form.handleSubmit(onSubmit)}
                disabled={isLoading}
                className="btn-primary w-full py-3"
              >
                {isLoading ? "Signing in..." : "Sign in"}
              </button>

              <div className="mx-auto my-4 flex w-full items-center justify-evenly before:mr-4 before:block before:h-px before:flex-grow before:bg-gray-200 after:ml-4 after:block after:h-px after:flex-grow after:bg-gray-200 text-sm text-gray-400">
                or
              </div>

              <button
                onClick={handleGoogleSignIn}
                disabled={isGoogleLoading}
                className="btn-outline w-full py-3"
              >
                {isGoogleLoading ? (
                  "Connecting..."
                ) : (
                  <>
                    <svg
                      className="w-4 h-4"
                      xmlns="http://www.w3.org/2000/svg"
                      viewBox="0 0 48 48"
                    >
                      <path
                        fill="#FFC107"
                        d="M43.611,20.083H42V20H24v8h11.303c-1.649,4.657-6.08,8-11.303,8c-6.627,0-12-5.373-12-12c0-6.627,5.373-12,12-12c3.059,0,5.842,1.154,7.961,3.039l5.657-5.657C34.046,6.053,29.268,4,24,4C12.955,4,4,12.955,4,24c0,11.045,8.955,20,20,20c11.045,0,20-8.955,20-20C44,22.659,43.862,21.35,43.611,20.083z"
                      />
                      <path
                        fill="#FF3D00"
                        d="M6.306,14.691l6.571,4.819C14.655,15.108,18.961,12,24,12c3.059,0,5.842,1.154,7.961,3.039l5.657-5.657C34.046,6.053,29.268,4,24,4C16.318,4,9.656,8.337,6.306,14.691z"
                      />
                      <path
                        fill="#4CAF50"
                        d="M24,44c5.166,0,9.86-1.977,13.409-5.192l-6.19-5.238C29.211,35.091,26.715,36,24,36c-5.202,0-9.619-3.317-11.283-7.946l-6.522,5.025C9.505,39.556,16.227,44,24,44z"
                      />
                      <path
                        fill="#1976D2"
                        d="M43.611,20.083H42V20H24v8h11.303c-0.792,2.237-2.231,4.166-4.087,5.571c0.001-0.001,0.002-0.001,0.003-0.002l6.19,5.238C36.971,39.205,44,34,44,24C44,22.659,43.862,21.35,43.611,20.083z"
                      />
                    </svg>
                    Sign in with Google
                  </>
                )}
              </button>

              <p className="text-center text-sm text-gray-500">
                Don&apos;t have an account yet?{" "}
                <Link
                  href="/sign-up"
                  className="font-semibold text-primary-ink hover:underline"
                >
                  Sign up
                </Link>
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default SignInForm;