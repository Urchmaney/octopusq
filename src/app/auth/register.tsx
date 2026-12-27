import { Link } from "react-router";
import { AlertCircle, Loader2, Mail, User, UserPlus } from "lucide-react";
import { Input, PasswordInput } from "../../components";
import { useFetcherSumbit } from "../../hooks/useFetcherSubmit";

export function Register() {
  const { fetcher, errors, busy } = useFetcherSumbit();
  const errorList = Array.isArray(errors) ? errors : errors ? [String(errors)] : [];

  return (
    <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xl shadow-slate-900/5 sm:p-8">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#1a4b53]">Get started</p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-slate-900">Create your account</h1>
        <p className="mt-1.5 text-sm text-slate-500">
          A focused workspace for your notes and ideas.
        </p>
      </div>

      {errorList.length > 0 && (
        <div
          role="alert"
          className="mt-5 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm text-rose-700"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <ul className="list-disc space-y-1 pl-1">
            {errorList.map((error, index) => (
              <li key={`register_error_${index}`}>{error}</li>
            ))}
          </ul>
        </div>
      )}

      <fetcher.Form className="mt-6 space-y-5" action="/auth/register" method="post">
        <div className="space-y-1.5">
          <label htmlFor="register_full_name" className="text-sm font-medium text-slate-700">
            Full name
          </label>
          <div className="relative">
            <User
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <Input
              id="register_full_name"
              name="full_name"
              type="text"
              placeholder="Ada Lovelace"
              autoComplete="name"
              required
              className="h-11 rounded-xl border-slate-200 bg-white pl-10 text-slate-900 placeholder:text-slate-400 focus-visible:border-[#1a4b53] focus-visible:ring-[#1a4b53]/20"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="register_email" className="text-sm font-medium text-slate-700">
            Email address
          </label>
          <div className="relative">
            <Mail
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <Input
              id="register_email"
              name="email"
              type="email"
              placeholder="you@example.com"
              autoComplete="email"
              required
              className="h-11 rounded-xl border-slate-200 bg-white pl-10 text-slate-900 placeholder:text-slate-400 focus-visible:border-[#1a4b53] focus-visible:ring-[#1a4b53]/20"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="register_password" className="text-sm font-medium text-slate-700">
            Password
          </label>
          <PasswordInput
            id="register_password"
            placeholder="Create a password"
            autoComplete="new-password"
          />
        </div>

        <button
          type="submit"
          disabled={busy}
          className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#1a4b53] text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#15393f] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1a4b53]/40 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <UserPlus className="h-4 w-4" />}
          {busy ? "Creating account..." : "Create account"}
        </button>
      </fetcher.Form>

      <div className="mt-6 flex items-center gap-3">
        <div className="h-px flex-1 bg-slate-200" />
        <span className="text-xs font-medium uppercase tracking-wider text-slate-400">
          Already a member?
        </span>
        <div className="h-px flex-1 bg-slate-200" />
      </div>

      <p className="mt-4 text-center text-sm text-slate-600">
        <Link
          to="/auth/login"
          className="font-semibold text-[#1a4b53] hover:text-[#15393f] hover:underline"
        >
          Sign in instead
        </Link>
      </p>
    </div>
  );
}
