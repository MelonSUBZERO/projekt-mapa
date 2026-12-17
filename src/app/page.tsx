import StartForm from "@/components/StartForm";
import { getRanking } from "@/lib/game";

export const dynamic = "force-dynamic";

export default async function Home() {
  let ranking: Awaited<ReturnType<typeof getRanking>> = [];
  let error = "";
  try { ranking = await getRanking(); } catch (e: any) { error = e.message; }

  return (
    <main className="center">
      <h1>Zgadnij miasto</h1>
      <p>Wylosujemy polskie miasto. Kliknij na mapie, gdzie Twoim zdaniem leży. 5 rund, im bliżej, tym więcej punktów.</p>
      <StartForm />
      <h2>Top 20</h2>
      {error && <p className="err">Nie udało się wczytać rankingu: {error}</p>}
      {!error && ranking.length === 0 && <p className="muted">Brak zakończonych gier.</p>}
      <ol className="ranking">
        {ranking.map((r) => (
          <li key={r.id}><span>{r.nick}</span><b>{r.total_score}</b></li>
        ))}
      </ol>
    </main>
  );
}
