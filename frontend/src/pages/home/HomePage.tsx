import { useQuery } from "@tanstack/react-query";

import { fetchHealth } from "../../api/health";

export function HomePage() {
  return (
    <main className="mx-auto max-w-2xl px-4 py-12">
      <h1 className="text-2xl font-semibold">Bicycle Race Platform</h1>
      <SystemStatus />
    </main>
  );
}

function SystemStatus() {
  const health = useQuery({ queryKey: ["health"], queryFn: fetchHealth });

  if (health.isPending) {
    return <p role="status" className="mt-4 text-gray-600">Connecting to the server…</p>;
  }
  if (health.isError) {
    return (
      <div role="alert" className="mt-4">
        <p className="text-red-700">The server is not available.</p>
        <button
          type="button"
          className="mt-3 rounded border border-gray-400 px-4 py-2"
          onClick={() => health.refetch()}
        >
          Try again
        </button>
      </div>
    );
  }
  return <p role="status" className="mt-4 text-green-800">The server and the database are ready.</p>;
}
