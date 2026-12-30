import { Link } from "react-router";

import { LegalList, LegalPage, LegalSection } from "./LegalPage";

/**
 * Describes what the code really does, so it changes together with it: the cookie (sign_in.py), the
 * theme (theme.ts), the places of the scrollbar (React Router) and the log of nginx.
 */
export function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy policy"
      intro="This is a demo and it needs no personal data. Here is everything that it keeps, and why."
      updatedOn="2026-12-30"
      highlights={[
        {
          icon: "person",
          title: "No real people",
          text: "All users, riders and teams are fictional, and nobody can register.",
        },
        {
          icon: "cookie",
          title: "One cookie",
          text: "It keeps you signed in, for 7 days at most. It does nothing else.",
        },
        {
          icon: "lock",
          title: "No tracking",
          text: "There are no ads, no analytics and nothing from other websites.",
        },
      ]}
    >
      <LegalSection title="In your browser">
        <LegalList>
          <li>
            <strong>The sign-in cookie,</strong> named bicycle_race_session. You get it when you sign
            in. It ends after 7 days or when you sign out.
          </li>
          <li>
            <strong>Your theme,</strong> if you choose another one than your device has. It never
            leaves your browser.
          </li>
          <li>
            <strong>How far you scrolled,</strong> so that “back” returns you to the same place. It
            never leaves your browser and is gone when you close the tab.
          </li>
        </LegalList>
      </LegalSection>
      <LegalSection title="In the database">
        <LegalList>
          <li>The demo users, with their roles and the password they share, which is not readable.</li>
          <li>Who is signed in, and until when.</li>
          <li>
            What you do as a demo user: favourites, races, live events, and decisions about results
            with their reasons.
          </li>
        </LegalList>
        <p>
          Demo users are shared. Whatever you type can be seen by others who use the same copy of the
          demo, so please leave out real personal data.
        </p>
      </LegalSection>
      <LegalSection title="In the server log">
        <p>
          Like most websites, the server notes every request: the IP address, the time, the address of
          the page and the kind of browser. This helps to find faults. The log is deleted together
          with the containers of the demo.
        </p>
      </LegalSection>
      <LegalSection title="Who can see it">
        <p>
          Whoever runs this copy of the demo can see its database and its log. The demo itself sends
          nothing to anyone else.
        </p>
      </LegalSection>
      <LegalSection title="How to delete it">
        <LegalList>
          <li>“Sign out” deletes the cookie.</li>
          <li>
            “Reset DB” deletes everything that was added to the demo, for all users. Everyone stays
            signed in.
          </li>
          <li>To delete the theme too, clear the data of this website in your browser.</li>
        </LegalList>
      </LegalSection>
      <LegalSection title="If this becomes a product">
        <p>
          Real riders and users would bring real personal data. This policy would then name the
          company and a contact, say how long data is kept and what rights people have, and a lawyer
          would check it.
        </p>
        <p>
          The rules for using the demo are in the{" "}
          <Link to="/terms" className="name-link font-medium text-primary">
            terms and conditions
          </Link>
          .
        </p>
      </LegalSection>
    </LegalPage>
  );
}
