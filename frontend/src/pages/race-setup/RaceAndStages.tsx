import { Link } from "react-router";

import { type OwnEditionDetails, useChangeEdition } from "../../api/raceSetup";
import { ControlPanel } from "../../components/ControlPanel";
import { Icon } from "../../components/Icon";
import { RaceForm } from "./RaceForm";
import { useOwnRace } from "./RaceSetupPage";
import { StageSetup } from "./StageSetup";

export function RaceAndStages() {
  const edition = useOwnRace();

  return (
    <>
      {edition.can_edit && <NameAndType edition={edition} />}
      <StageSetup edition={edition} />
      {!edition.is_published && edition.stages.length > 0 && (
        <Link to="start-list" className="button-primary">
          Next: start list
          <Icon name="arrow-right" />
        </Link>
      )}
    </>
  );
}

function NameAndType({ edition }: { edition: OwnEditionDetails }) {
  const change = useChangeEdition(edition.id);

  return (
    <ControlPanel title="Name and type">
      <RaceForm
        race={edition}
        submitLabel="Save"
        isSaving={change.isPending}
        error={change.error}
        onSubmit={(race) => change.mutate(race)}
        onEdit={change.reset}
      >
        {change.isSuccess && <span role="status">Saved.</span>}
      </RaceForm>
    </ControlPanel>
  );
}
