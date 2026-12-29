import { Link, useNavigate } from "react-router";

import { useCreateEdition } from "../../api/raceSetup";
import { ControlPanel } from "../../components/ControlPanel";
import { RaceForm } from "./RaceForm";

export function NewRacePage() {
  const create = useCreateEdition();
  const navigate = useNavigate();

  return (
    <>
      <p>
        <Link to="/setup" className="underline underline-offset-4">
          Race setup
        </Link>
      </p>
      <h1 className="mt-2 mb-2 text-3xl font-semibold">New race</h1>
      <p className="mb-6 text-slate-700">
        The race starts as a draft that only you can see. You add its stages next.
      </p>
      <ControlPanel title="Name and type">
        <RaceForm
          submitLabel="Create draft"
          isSaving={create.isPending}
          error={create.error}
          onSubmit={(race) =>
            create.mutate(race, { onSuccess: ({ id }) => navigate(`/setup/${id}`) })
          }
        />
      </ControlPanel>
    </>
  );
}
