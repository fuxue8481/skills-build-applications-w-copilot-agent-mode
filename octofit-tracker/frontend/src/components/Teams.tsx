import { useEffect, useState } from 'react';
import { getJson } from '../api/client.js';

type Team = {
  _id?: string;
  name: string;
  mascot?: string;
  members?: Array<string | { _id?: string; name?: string }>;
};

type TeamsResponse = { teams: Team[] };

function memberLabel(member: string | { _id?: string; name?: string }): string {
  return typeof member === 'string' ? member : member.name ?? member._id ?? 'Member';
}

export default function Teams() {
  const [teams, setTeams] = useState<Team[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    getJson<TeamsResponse>('/api/teams')
      .then((data) => {
        if (!cancelled) setTeams(data.teams ?? []);
      })
      .catch(() => {
        if (!cancelled) setError('Unable to load teams. Please try again later.');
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
        <h2 className="h4">Teams</h2>
        <p>Manage teams and members.</p>
        {loading && (
          <p role="status" className="text-muted">
            Loading teams…
          </p>
        )}
        {error && (
          <p role="alert" className="alert alert-danger">
            {error}
          </p>
        )}
        {!loading && !error && teams.length === 0 && (
          <p className="text-muted">No teams created yet. Create the first team to start competing.</p>
        )}
        {!loading && !error && teams.length > 0 && (
          <ul className="list-group">
            {teams.map((team, index) => (
              <li key={team._id ?? index} className="list-group-item">
                <div className="d-flex justify-content-between align-items-center">
                  <strong>{team.name}</strong>
                  {team.mascot && <span className="badge text-bg-secondary">{team.mascot}</span>}
                </div>
                <p className="mb-0 text-muted">
                  {team.members && team.members.length > 0
                    ? `Members: ${team.members.map(memberLabel).join(', ')}`
                    : 'No members yet'}
                </p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
