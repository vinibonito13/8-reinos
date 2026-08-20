import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-md flex-1 flex-col items-center justify-center px-6 text-center">
      <p className="text-[11px] font-semibold uppercase tracking-widest text-gold-strong">404</p>
      <p className="mt-1 font-display text-xl text-ink">Essa página não existe em nenhum dos 8 reinos</p>
      <p className="mt-2 text-sm text-muted">Confira o link — ou volte pra um caminho conhecido.</p>
      <div className="mt-6 flex gap-5">
        <Link href="/" className="text-[12.5px] font-medium text-gold-strong hover:text-gold">
          ← início
        </Link>
        <Link href="/compendio" className="text-[12.5px] font-medium text-muted hover:text-ink">
          compêndio
        </Link>
      </div>
    </div>
  );
}
