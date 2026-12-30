import { useNavigate } from "react-router";

import { useCreateEdition } from "../../api/raceSetup";
import { BackLink } from "../../components/BackLink";
import { RaceForm } from "./RaceForm";

export function NewRacePage() {
  const create = useCreateEdition();
  const navigate = useNavigate();

  return (
    <>
      <BackLink to="/setup">Race setup</BackLink>
      <h1 className="mt-2 mb-2 text-3xl font-semibold">New race</h1>
      <p className="mb-6 text-muted">
        The race starts as a draft that only you can see. You add its stages next.
      </p>
      <div className="card p-4 sm:p-6">
        <RaceForm
          submitLabel="Create draft"
          isSaving={create.isPending}
          error={create.error}
          onSubmit={(race) =>
            create.mutate(race, { onSuccess: ({ id }) => navigate(`/setup/${id}`) })
          }
        />
      </div>
    </>
  );
}
