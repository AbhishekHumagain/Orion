import { Suspense } from "react";
import { Outlet } from "react-router-dom";
import { APP_NAME } from "@/lib/constants";
import { Spinner } from "@/components/ui/Spinner";
import { ThemeToggle } from "./ThemeToggle";

export function AuthLayout() {
  return (
    <div className="min-h-screen flex">
      {/* Left panel — branding */}
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-primary-900 theme-fixed to-primary-700 flex-col justify-between p-12">
        <div>
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center">
              <span className="text-primary-300 font-bold text-lg">O</span>
            </div>
            <span className="text-white text-xl font-bold tracking-tight">{APP_NAME}</span>
          </div>

          <div className="mt-16">
            <h1 className="text-4xl font-bold text-white leading-snug">
              Learn Software Engineering,<br />
              <span className="text-primary-300">the right way.</span>
            </h1>
            <p className="mt-4 text-primary-200 text-lg leading-relaxed max-w-sm">
              Master OOP, SDLC artifacts, UML, SRS, WBS, and more — all in one interactive platform.
            </p>
          </div>
        </div>

        {/* Feature bullets */}
        <ul className="space-y-3">
          {[
            "Interactive OOP code playground",
            "Guided SRS, UML & WBS builders",
            "Weekly structured course content",
          ].map((f) => (
            <li key={f} className="flex items-center gap-2 text-primary-100 text-sm">
              <svg className="w-4 h-4 text-primary-300 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.857-9.809a.75.75 0 00-1.214-.882l-3.483 4.79-1.88-1.88a.75.75 0 10-1.06 1.061l2.5 2.5a.75.75 0 001.137-.089l4-5.5z" clipRule="evenodd" />
              </svg>
              {f}
            </li>
          ))}
        </ul>
      </div>

      {/* Right panel — auth form */}
      <div className="relative flex-1 flex flex-col items-center justify-center px-6 py-12 bg-surface-muted">
        {/* The sign-in pages have no header, so the theme switch sits in the corner. */}
        <ThemeToggle className="absolute top-4 right-4" />

        {/* Mobile logo */}
        <div className="lg:hidden flex items-center gap-2 mb-8">
          <div className="w-8 h-8 rounded-lg bg-primary-600 flex items-center justify-center">
            <span className="text-white font-bold">O</span>
          </div>
          <span className="text-slate-900 text-lg font-bold">{APP_NAME}</span>
        </div>

        <div className="w-full max-w-sm">
          <Suspense fallback={<div className="flex justify-center"><Spinner /></div>}>
            <Outlet />
          </Suspense>
        </div>
      </div>
    </div>
  );
}
