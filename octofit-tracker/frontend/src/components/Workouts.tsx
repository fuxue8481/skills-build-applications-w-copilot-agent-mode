import { useEffect, useState } from 'react';
import { getJson } from '../api/client.js';

type Suggestion = {
  title: string;
  focus?: string;
  minutes?: number;
  difficulty?: string;
  reason?: string;
};

type SuggestionsResponse = { suggestions: Suggestion[] };

export default function Workouts() {
  const [email, setEmail] = useState('mona@example.com');
  const [submittedEmail, setSubmittedEmail] = useState('mona@example.com');
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    getJson<SuggestionsResponse>(`/api/workouts/suggestions/${encodeURIComponent(submittedEmail)}`)
      .then((data) => {
        if (!cancelled) setSuggestions(data.suggestions ?? []);
      })
      .catch(() => {
        if (!cancelled) {
          setSuggestions([]);
          setError('Unable to load workout suggestions. Please try again later.');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [submittedEmail]);

  return (
    <section className="card h-100">
      <div className="card-body">
        <h2 className="h4">Workout suggestions</h2>
        <p>Recommend workouts from activity patterns.</p>
        <form
          className="d-flex gap-2 mb-3"
          onSubmit={(event) => {
            event.preventDefault();
            setSubmittedEmail(email.trim());
          }}
        >
          <label className="visually-hidden" htmlFor="workout-email">
            Student email
          </label>
          <input
            id="workout-email"
            type="email"
            className="form-control"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="student@example.com"
          />
          <button type="submit" className="btn btn-primary">
            Suggest
          </button>
        </form>
        {loading && (
          <p role="status" className="text-muted">
            Loading workout suggestions…
          </p>
        )}
        {error && (
          <p role="alert" className="alert alert-danger">
            {error}
          </p>
        )}
        {!loading && !error && suggestions.length === 0 && (
          <p className="text-muted">No workout suggestions available for this student yet.</p>
        )}
        {!loading && !error && suggestions.length > 0 && (
          <ul className="list-group">
            {suggestions.map((suggestion, index) => (
              <li key={`${suggestion.title}-${index}`} className="list-group-item">
                <div className="d-flex justify-content-between align-items-center">
                  <strong>{suggestion.title}</strong>
                  {suggestion.focus && <span className="badge text-bg-success">{suggestion.focus}</span>}
                </div>
                {(suggestion.minutes || suggestion.difficulty) && (
                  <p className="mb-1 text-muted">
                    {[suggestion.minutes ? `${suggestion.minutes} minutes` : null, suggestion.difficulty]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                )}
                {suggestion.reason && <p className="mb-0">{suggestion.reason}</p>}
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
