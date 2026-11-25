import React, { useEffect, useState } from "react";

export default function PlatformSubscriptionsPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/v1/platform/subscriptions?page=1&limit=20")
      .then((r) => r.json())
      .then(setData)
      .catch((e) => setError(String(e)))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div>Loading...</div>;
  if (error) return <div>Error: {error}</div>;
  return (
    <div>
      <h1>Platform Subscriptions</h1>
      <ul>
        {(data?.items || []).map((s: any) => (
          <li key={s.id}>{s.id} - {s.status}</li>
        ))}
      </ul>
    </div>
  );
}
