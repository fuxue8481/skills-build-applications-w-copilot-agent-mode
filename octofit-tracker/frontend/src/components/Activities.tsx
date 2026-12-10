import { useEffect, useState } from 'react';
import { getJson } from '../api/client.js';

type Activity = {
  _id?: string;
  type: string;
  minutes: number;
  points: number;
  occurredAt?: string;
};

type ActivitiesResponse = { activities: Activity[] };

export default function Activities() {
  const [activities, setActivities] = useState<Activity[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    getJson<ActivitiesResponse>('/api/activities')
      .then((data) => {
        if (!cancelled) setActivities(data.activities ?? []);
      })
      .catch(() => {
        if (!cancelled) setError('Unable to load activities. Please try again later.');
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
        <h2 className="h4">Activities</h2>
        <p>Track student activity minutes and points.</p>
        {loading && (
          <p role="status" className="text-muted">
            Loading activities…
          </p>
        )}
        {error && (
          <p role="alert" className="alert alert-danger">
            {error}
          </p>
        )}
        {!loading && !error && activities.length === 0 && (
          <p className="text-muted">No activities recorded yet. Log the first workout to get started.</p>
        )}
        {!loading && !error && activities.length > 0 && (
          <ul className="list-group">
            {activities.map((activity, index) => (
              <li key={activity._id ?? index} className="list-group-item d-flex justify-content-between align-items-center">
                <span>
                  <strong className="text-capitalize">{activity.type}</strong>
                  {activity.occurredAt && (
                    <span className="text-muted"> · {new Date(activity.occurredAt).toLocaleDateString()}</span>
                  )}
                </span>
                <span className="badge text-bg-primary">
                  {activity.minutes} min · {activity.points} pts
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
