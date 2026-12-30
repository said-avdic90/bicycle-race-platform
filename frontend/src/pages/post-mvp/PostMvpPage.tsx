import { EmptyMessage } from "../../components/Messages";

/** How features after the MVP could look. All data on it is written here, without a backend. */
export function PostMvpPage() {
  return (
    <>
      <div className="mb-4 rounded-2xl bg-header p-5 text-white sm:p-6">
        <h1 className="text-3xl font-semibold tracking-tight">Post-MVP</h1>
        <p className="mt-2 max-w-prose">A look at what could come after the MVP.</p>
        <p className="mt-3 text-sm text-white/75">
          Only sketches with made-up data. Nothing on this page is saved.
        </p>
      </div>
      <EmptyMessage>There are no sketches yet.</EmptyMessage>
    </>
  );
}
