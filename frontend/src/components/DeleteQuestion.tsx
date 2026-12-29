interface DeleteQuestionProps {
  question: string;
  isDeleting: boolean;
  error: Error | null;
  onDelete: () => void;
  onKeep: () => void;
}

/** Asks once more before something is gone. */
export function DeleteQuestion(props: DeleteQuestionProps) {
  const { question, isDeleting, error, onDelete, onKeep } = props;

  return (
    <div role="group" aria-label={question} className="flex flex-wrap items-center gap-2">
      <span>{question}</span>
      <button type="button" className="button-primary" disabled={isDeleting} onClick={onDelete}>
        Delete
      </button>
      <button type="button" className="button-secondary" onClick={onKeep}>
        Keep
      </button>
      {error && (
        <p role="alert" className="w-full text-red-900">
          {error.message}
        </p>
      )}
    </div>
  );
}
