import Image from "next/image";
import Link from "next/link";

export default function Home() {
  return (
    <div className="relative flex flex-1 flex-col overflow-hidden">
      <div className="absolute inset-0 -z-10">
        <Image
          src="/mapa-8-reinos.jpg"
          alt=""
          fill
          priority
          className="object-cover opacity-35"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse 900px 600px at 50% 30%, transparent, var(--color-bg) 78%), linear-gradient(180deg, color-mix(in srgb, var(--color-bg) 55%, transparent), var(--color-bg) 88%)",
          }}
        />
      </div>

      <main className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center px-6 py-16 text-center">
        <Image src="/logo-8-reinos.png" alt="8 Reinos" width={168} height={168} priority className="drop-shadow-[0_8px_24px_rgba(63,169,245,0.35)]" />

        <p className="mt-6 max-w-[38ch] text-[15px] text-muted">
          O draft do 8 Reinos é uma decisão informada, não um reflexo. Estude as 16 fichas antes da mesa se sentar.
        </p>

        <Link
          href="/compendio"
          className="mt-8 inline-flex items-center gap-2 rounded-full bg-gold px-7 py-3 text-[14.5px] font-semibold text-bg transition-transform hover:scale-[1.02]"
        >
          Ver compêndio
        </Link>

        <div className="mt-10 w-full rounded-xl border border-border bg-surface/70 p-5 backdrop-blur-sm">
          <p className="text-[11px] font-semibold uppercase tracking-widest text-muted">Sala de draft</p>
          <div className="mt-3 flex gap-2">
            <input
              disabled
              placeholder="Código da sala"
              className="w-full rounded-lg border border-border bg-surface-2 px-3 py-2 text-sm text-ink placeholder:text-muted/70 disabled:opacity-50"
            />
            <button
              disabled
              type="button"
              className="shrink-0 rounded-lg border border-border px-4 py-2 text-sm font-medium text-muted disabled:opacity-50"
            >
              Entrar
            </button>
          </div>
          <p className="mt-2 text-[11.5px] text-muted">Chega no próximo sprint — por enquanto, o compêndio já está de pé.</p>
        </div>
      </main>
    </div>
  );
}
