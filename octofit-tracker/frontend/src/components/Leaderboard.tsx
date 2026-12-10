import { useEffect, useState } from 'react';
import { getJson } from '../api/client.js';

type LeaderboardEntry = {
  teamName: string;
  totalPoints: number;
  rank: number;
};

type LeaderboardResponse = { leaderboard: LeaderboardEntry[] };

export default function Leaderboard() {
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    getJson<LeaderboardResponse>('/api/leaderboard')
      .then((data) => {
        if (!cancelled) setEntries(data.leaderboard ?? []);
      })
      .catch(() => {
        if (!cancelled) setError('Unable to load the leaderboard. Please try again later.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <section className="card h-100">
      <div className="card-body">
        <h2 className="h4">Leaderboard</h2>
        <p>Compare team point totals.</p>
        {loading && (
          <p role="status" className="text-muted">
            Loading leaderboard…
          </p>
        )}
        {error && (
          <p role="alert" className="alert alert-danger">
            {error}
          </p>
        )}
        {!loading && !error && entries.length === 0 && (
          <p className="text-muted">No leaderboard rankings yet. Points will appear once activities are logged.</p>
        )}
        {!loading && !error && entries.length > 0 && (
          <ol className="list-group list-group-numbered">
            {entries.map((entry) => (
              <li key={entry.rank} className="list-group-item d-flex justify-content-between align-items-center">
                <span>
                  <span className="badge text-bg-warning me-2">#{entry.rank}</span>
                  {entry.teamName}
                </span>
                <span className="badge text-bg-primary">{entry.totalPoints} pts</span>
              </li>
            ))}
          </ol>
        )}
      </div>
    </section>
  );
}
