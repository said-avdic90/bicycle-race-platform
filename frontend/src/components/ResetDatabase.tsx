import { useRef } from "react";
import { useNavigate } from "react-router";

import { useResetDemoData } from "../api/demoData";
import { Icon } from "./Icon";

/** For trying things out: every change can be undone at once. */
export function ResetDatabase() {
  const dialog = useRef<HTMLDialogElement>(null);
  const cancelButton = useRef<HTMLButtonElement>(null);
  const navigate = useNavigate();
  const reset = useResetDemoData(() => {
    dialog.current?.close();
    // The open page can be about a race that no longer exists.
    void navigate("/");
  });

  return (
    <>
      <button
        type="button"
        className="menu-item"
        onClick={() => {
          reset.reset();
          dialog.current?.showModal();
          // Otherwise a long press on Enter would open the question and answer it too.
          cancelButton.current?.focus();
        }}
      >
        <span className="max-sm:hidden">
          <Icon name="reset" />
        </span>
        Reset DB
      </button>
      <dialog
        ref={dialog}
        aria-labelledby="reset-title"
        className="m-auto max-w-md rounded-xl bg-surface p-6 text-ink backdrop:bg-backdrop"
      >
        <h2 id="reset-title" className="text-xl font-semibold">
          Reset the database?
        </h2>
        <p className="mt-2">
          All races, results, events and favourites go back to the demo data of the first start.
          Everything added since then is deleted for all users. You stay signed in.
        </p>
        {reset.isError && (
          <p role="alert" className="mt-3 text-danger">
            {reset.error.message}
          </p>
        )}
        <div className="mt-5 flex flex-wrap gap-3">
          <button
            type="button"
            className="button-primary"
            disabled={reset.isPending}
            onClick={() => reset.mutate()}
          >
            {reset.isPending ? "Resetting…" : "Reset DB"}
          </button>
          <button
            ref={cancelButton}
            type="button"
            className="button-secondary"
            disabled={reset.isPending}
            onClick={() => dialog.current?.close()}
          >
            Cancel
          </button>
        </div>
      </dialog>
    </>
  );
}
