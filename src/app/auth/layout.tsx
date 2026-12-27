import { Link, Navigate, Outlet } from "react-router";
import { useEffect, useState } from "react";
import { Loader2, PenLine, ShieldCheck, Sparkles, Star } from "lucide-react";
import journeyImg from "../../assets/journey.jpg";
import { firebaseAuth } from "../../services/firebase";

const highlights = [
  {
    icon: Sparkles,
    title: "Organize by question",
    description: "Every workspace is centered on something you want to understand.",
  },
  {
    icon: PenLine,
    title: "Write without friction",
    description: "A focused editor that keeps your thinking moving forward.",
  },
  {
    icon: Star,
    title: "Keep key docs close",
    description: "Favorite the documents you return to and open them instantly.",
  },
];

export function AuthLayout() {
  const [user, setUser] = useState<string | null | undefined>(undefined);

  useEffect(() => {
    const unsubscribe = firebaseAuth.onAuthStateChanged((currentUser) => {
      setUser(currentUser ? currentUser.uid : null);
    });
    return unsubscribe;
  }, []);

  if (user === undefined) {
    return (
      <div className="flex h-dvh items-center justify-center bg-slate-50 text-sm text-slate-500">
        <Loader2 className="mr-2 h-5 w-5 animate-spin" />
        Checking your session...
      </div>
    );
  }

  if (user) return <Navigate to="/" replace />;

  return (
    <div className="flex min-h-dvh bg-slate-50">
      <aside className="relative hidden w-1/2 flex-col justify-between overflow-hidden bg-[#0b2a2f] p-10 lg:flex xl:p-14">
        <img
          src={journeyImg}
          alt=""
          aria-hidden="true"
          className="absolute inset-0 h-full w-full object-cover opacity-20"
        />
        <div
          className="absolute inset-0 bg-gradient-to-br from-[#0b2a2f] via-[#0b2a2f]/90 to-[#12505a]/80"
          aria-hidden="true"
        />
        <div
          className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-amber-300/10 blur-3xl"
          aria-hidden="true"
        />
        <div
          className="absolute -bottom-32 -left-16 h-80 w-80 rounded-full bg-[#ffc145]/10 blur-3xl"
          aria-hidden="true"
        />

        <Link to="/auth/login" className="relative z-10 flex w-fit items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 ring-1 ring-white/15">
            <img src="/breqq.svg" alt="" className="h-5 w-5" />
          </span>
          <span className="text-base font-semibold tracking-tight text-white">Octopus Q</span>
        </Link>

        <div className="relative z-10 max-w-lg">
          <h1 className="text-3xl font-semibold leading-tight tracking-tight text-white xl:text-4xl">
            Turn open questions into clear thinking.
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-slate-300/90 xl:text-base">
            Octopus Q is a calm, focused space for capturing notes, developing ideas, and keeping
            your most important documents within reach.
          </p>

          <div className="mt-10 space-y-5">
            {highlights.map((item) => (
              <div key={item.title} className="flex gap-3.5">
                <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/10 text-amber-200 ring-1 ring-white/10">
                  <item.icon className="h-4 w-4" />
                </span>
                <div>
                  <div className="text-sm font-medium text-white">{item.title}</div>
                  <div className="mt-0.5 text-sm text-slate-400">{item.description}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="relative z-10 text-xs text-slate-500">
          © {new Date().getFullYear()} Octopus Q · Built for focused thinking
        </div>
      </aside>

      <div className="relative flex min-h-dvh w-full flex-col bg-slate-50 lg:w-1/2">
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-72 bg-[radial-gradient(ellipse_at_top,rgba(26,75,83,0.10),transparent_65%)]"
          aria-hidden="true"
        />

        <div className="relative flex items-center gap-2.5 px-4 pt-6 sm:px-8 lg:hidden">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white shadow-sm ring-1 ring-slate-200">
            <img src="/breqq.svg" alt="" className="h-5 w-5" />
          </span>
          <span className="text-sm font-semibold tracking-tight text-slate-900">Octopus Q</span>
        </div>

        <div className="relative flex flex-1 items-center justify-center px-4 py-8 sm:px-8 lg:py-12">
          <main className="w-full max-w-md">
            <Outlet />
          </main>
        </div>

        <div className="relative flex items-center justify-center gap-1.5 pb-6 text-xs text-slate-400">
          <ShieldCheck className="h-3.5 w-3.5" />
          Protected by Firebase Authentication
        </div>
      </div>
    </div>
  );
}
