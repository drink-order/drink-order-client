import Link from "next/link";
import { HiQrcode } from "react-icons/hi";

export default function SessionExpired() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-gray-50 px-4 pb-28">
      <div className="surface w-full max-w-md p-6 text-center">
        <HiQrcode className="mx-auto mb-4 h-12 w-12 text-secondary" aria-hidden="true" />
        <h1 className="page-title mb-2">Your table session has ended.</h1>
        <p className="text-gray-600">Scan the QR code on your table to order again.</p>
        <p className="mt-4 text-sm text-gray-500">
          Have an account? <Link href="/sign-in" className="font-semibold text-secondary underline">Sign in</Link>
        </p>
      </div>
    </main>
  );
}
