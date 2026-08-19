const HIGHLIGHT_PATTERN = /(Você pode usar essa habilidade fora do seu turno(?:, uma vez)?\.)/g;

/**
 * Renderiza a descrição literal de uma habilidade, preservando quebras de
 * linha (`\n` no JSON = itens de lista nas fichas) e destacando a frase de
 * "fora do turno" — na ficha física ela vem em amarelo, é informação tática,
 * não decoração.
 */
export function AbilityText({ text }: { text: string }) {
  const lines = text.split("\n");
  return (
    <>
      {lines.map((line, i) => {
        const parts = line.split(HIGHLIGHT_PATTERN);
        return (
          <p key={i} className={i > 0 ? "mt-1" : undefined}>
            {parts.map((part, j) =>
              // split() com grupo capturado: índices ímpares são sempre o match
              j % 2 === 1 ? (
                <mark key={j} className="bg-gold/25 text-ink rounded px-1 py-px box-decoration-clone">
                  {part}
                </mark>
              ) : (
                <span key={j}>{part}</span>
              )
            )}
          </p>
        );
      })}
    </>
  );
}
