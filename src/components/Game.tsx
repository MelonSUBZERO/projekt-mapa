"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import MapLoader from "./MapLoader";
import type { LatLng } from "./LeafletMap";

type PublicRound = {
  roundId: string; number: number; city: string;
  startedAt: string; serverNow: string; timeLimitSec: number;
};
type State = {
  game: { id: string; nick: string; totalScore: number; roundsPlayed: number; finished: boolean; totalRounds: number };
  round: PublicRound | null;
  history: { number: number; city: string; score: number }[];
};
type Result = {
  roundNumber: number; city: string; actual: LatLng; guess: LatLng | null;
  distanceKm: number | null; baseScore: number; timeFactor: number;
  score: number; totalScore: number; finished: boolean;
};

export default function Game({ gameId }: { gameId: string }) {
  const [state, setState] = useState<State | null>(null);
  const [round, setRound] = useState<PublicRound | null>(null);
  const [guess, setGuess] = useState<LatLng | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [history, setHistory] = useState<State["history"]>([]);
  const [total, setTotal] = useState(0);
  const [finished, setFinished] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [left, setLeft] = useState<number | null>(null);
  const offsetRef = useRef(0); // serwer - klient (ms)
  const submittedRef = useRef(false);

  const applyRound = useCallback((r: PublicRound) => {
    offsetRef.current = new Date(r.serverNow).getTime() - Date.now();
    submittedRef.current = false;
    setRound(r);
    setGuess(null);
    setResult(null);
  }, []);

  const startNext = useCallback(async () => {
    setBusy(true); setError("");
    try {
      const res = await fetch(`/api/games/${gameId}/next`, { method: "POST" });
      const j = await res.json();
      if (!res.ok) throw new Error(j.error);
      applyRound(j.round);
    } catch (e: any) { setError(e.message); }
    setBusy(false);
  }, [gameId, applyRound]);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch(`/api/games/${gameId}`, { cache: "no-store" });
        const j: State = await res.json();
        if (!res.ok) throw new Error((j as any).error);
        setState(j); setTotal(j.game.totalScore); setHistory(j.history);
        setFinished(j.game.finished);
        if (j.round) applyRound(j.round);
        else if (!j.game.finished) await startNext();
      } catch (e: any) { setError(e.message); }
    })();
  }, [gameId, applyRound, startNext]);

  const submit = useCallback(async (timeout = false) => {
    if (submittedRef.current || !round) return;
    if (!timeout && !guess) return;
    submittedRef.current = true;
    setBusy(true); setError("");
    try {
      const res = await fetch(`/api/games/${gameId}/guess`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(guess ? { lat: guess.lat, lng: guess.lng, timeout } : { timeout: true }),
      });
      const j = await res.json();
      if (!res.ok) throw new Error(j.error);
      setResult(j);
      setTotal(j.totalScore);
      setHistory((h) => [...h, { number: j.roundNumber, city: j.city, score: j.score }]);
      if (j.finished) setFinished(true);
    } catch (e: any) { setError(e.message); submittedRef.current = false; }
    setBusy(false);
  }, [gameId, guess, round]);

  // Odliczanie czasu rundy
  useEffect(() => {
    if (!round || result) { setLeft(null); return; }
    const tick = () => {
      const elapsed = (Date.now() + offsetRef.current - new Date(round.startedAt).getTime()) / 1000;
      const remaining = Math.max(0, Math.ceil(round.timeLimitSec - elapsed));
      setLeft(remaining);
      if (remaining === 0) submit(true);
    };
    tick();
    const t = setInterval(tick, 500);
    return () => clearInterval(t);
  }, [round, result, submit]);

  if (error && !state && !round) {
    return <main className="center"><p className="err">{error}</p><Link href="/">Wróć</Link></main>;
  }

  const totalRounds = state?.game.totalRounds ?? 5;
  const roundNo = result?.roundNumber ?? round?.number ?? history.length;

  return (
    <GameView
      nick={state?.game.nick ?? ""}
      roundNo={roundNo} totalRounds={totalRounds} total={total}
      round={round} guess={guess} setGuess={setGuess}
      result={result} finished={finished} history={history}
      busy={busy} error={error} left={left}
      onSubmit={() => submit(false)} onNext={startNext}
    />
  );
}

function GameView(p: {
  nick: string; roundNo: number; totalRounds: number; total: number;
  round: PublicRound | null; guess: LatLng | null; setGuess: (g: LatLng) => void;
  result: Result | null; finished: boolean; history: State["history"];
  busy: boolean; error: string; left: number | null;
  onSubmit: () => void; onNext: () => void;
}) {
  const [summary, setSummary] = useState(false);
  const { result } = p;
  const gameOver = p.finished && (!result || summary);

  if (gameOver) {
    return (
      <main className="center">
        <h1>Koniec gry!</h1>
        <p className="big">{p.nick}: {p.total} pkt</p>
        <ol className="history">
          {p.history.map((h) => (
            <li key={h.number}>Runda {h.number}: {h.city} – <b>{h.score}</b> pkt</li>
          ))}
        </ol>
        <Link className="btn" href="/">Zagraj ponownie / ranking</Link>
      </main>
    );
  }

  const canPick = !!p.round && !result && !p.busy;
  return (
    <div className="game">
      <header className="bar">
        <div>Runda <b>{p.roundNo}/{p.totalRounds}</b></div>
        <div>Suma: <b>{p.total}</b> pkt</div>
        {p.left !== null && <div className={p.left <= 10 ? "warn" : ""}>⏱ {p.left}s</div>}
      </header>

      <div className="prompt">
        {result ? (
          <>
            <b>{result.city}</b>:{" "}
            {result.distanceKm === null
              ? "brak strzału (czas minął) – 0 pkt"
              : <>{result.distanceKm} km – <b>{result.score} pkt</b>
                  {result.timeFactor < 1 && <span className="muted"> ({result.baseScore} × {result.timeFactor} za czas)</span>}</>}
          </>
        ) : (
          <>Gdzie leży: <b className="city">{p.round?.city ?? "..."}</b>?</>
        )}
      </div>

      <div className="map">
        <MapLoader
          guess={result ? result.guess : p.guess}
          actual={result ? result.actual : null}
          actualLabel={result?.city}
          canPick={canPick}
          onPick={p.setGuess}
        />
      </div>

      <footer className="actions">
        {p.error && <span className="err">{p.error}</span>}
        {!result ? (
          <button className="btn" disabled={!p.guess || p.busy} onClick={p.onSubmit}>Zatwierdź</button>
        ) : p.finished ? (
          <button className="btn" onClick={() => setSummary(true)}>Zobacz podsumowanie</button>
        ) : (
          <button className="btn" disabled={p.busy} onClick={p.onNext}>Następne miasto</button>
        )}
      </footer>
    </div>
  );
}
