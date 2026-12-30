import { Link } from "react-router";

import { LegalList, LegalPage, LegalSection } from "./LegalPage";

export function TermsPage() {
  return (
    <LegalPage
      title="Terms and conditions"
      intro="The rules for using this demo, in plain words. By using it, you accept them."
      updatedOn="2026-12-30"
      highlights={[
        {
          icon: "sprint",
          title: "Only a demo",
          text: "The races are simulated, and no result is real.",
        },
        {
          icon: "person",
          title: "Shared users",
          text: "Others can use the same demo users and see what you change.",
        },
        {
          icon: "reset",
          title: "Nothing is permanent",
          text: "Everything you add can be deleted at any moment.",
        },
      ]}
    >
      <LegalSection title="What this is">
        <p>
          Bicycle Race Platform shows how a product for creating, running and following bicycle races
          could work. All riders, teams and races are fictional. If a name is like a real one, that is
          a coincidence.
        </p>
      </LegalSection>
      <LegalSection title="Demo users">
        <p>
          There is no registration. You sign in as one of the listed users, and all of them share one
          public password. What is recorded under the name of a demo user therefore says nothing about
          the person who did it.
        </p>
      </LegalSection>
      <LegalSection title="What you can do">
        <p>
          Try everything that the role allows: create races, run a stage, record events, and correct
          and confirm results. You cannot break anything that a reset does not repair.
        </p>
      </LegalSection>
      <LegalSection title="What to leave out">
        <LegalList>
          <li>Real personal data, and passwords that you use elsewhere.</li>
          <li>Anything illegal or offensive.</li>
          <li>Attempts to overload the demo or to get around its access rules.</li>
        </LegalList>
      </LegalSection>
      <LegalSection title="Your data can disappear">
        <p>
          Any signed-in user can reset the demo. That deletes everything added since the first start,
          for all users, and there is no backup.
        </p>
      </LegalSection>
      <LegalSection title="No guarantee">
        <p>
          The demo is offered as it is. Nobody promises that it always works or that its numbers are
          right, so do not use it to run a real race.
        </p>
      </LegalSection>
      <LegalSection title="If this becomes a product">
        <p>
          A product would need other terms, with the name of the company and the law that applies, and
          a lawyer would check them.
        </p>
        <p>
          What the demo keeps about you is in the{" "}
          <Link to="/privacy" className="name-link font-medium text-primary">
            privacy policy
          </Link>
          .
        </p>
      </LegalSection>
    </LegalPage>
  );
}
