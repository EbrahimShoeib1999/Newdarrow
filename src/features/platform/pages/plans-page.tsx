import React, { useEffect, useState } from "react";

export default function PlatformPlansPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/v1/platform/plans")
      .then((r) => r.json())
      .then(setData)
      .catch((e) => setError(String(e)))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div>Loading...</div>;
  if (error) return <div>Error: {error}</div>;
  return (
    <div>
      <h1>Platform Plans</h1>
      <ul>
        {(Array.isArray(data) ? data : []).map((p: any) => (
          <li key={p.id}>{p.code}</li>
        ))}
      </ul>
    </div>
  );
}
