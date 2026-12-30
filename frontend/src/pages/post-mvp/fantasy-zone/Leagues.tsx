import { type FormEvent, useState } from "react";

import { Icon } from "../../../components/Icon";
import {
  createLeague,
  type League,
  OTHER_GLOBAL_LEAGUES,
  YOUR_LEAGUES,
  yourRow,
} from "./standings";
import { LeagueTable } from "./LeagueTable";
import { formatCount, formatOrdinal } from "../numbers";

/** Leagues of friends and global ones. A new or a joined league is gone when the page is left. */
export function Leagues({ roundPoints }: { roundPoints: number | null }) {
  const [leagues, setLeagues] = useState(YOUR_LEAGUES);
  const [chosenId, setChosenId] = useState(YOUR_LEAGUES[0]?.id);
  const chosen = leagues.find(({ id }) => id === chosenId);
  const others = OTHER_GLOBAL_LEAGUES.filter((league) => !leagues.includes(league));

  function enter(league: League) {
    setLeagues([...leagues, league]);
    setChosenId(league.id);
  }

  return (
    <section aria-labelledby="leagues" className="mt-8">
      <h2 id="leagues" className="mb-3 text-xl font-semibold">
        Leagues
      </h2>
      {/* The table comes right after the choice of a league, also on a phone. */}
      <div className="grid items-start gap-4 lg:grid-cols-[2fr_3fr] lg:grid-rows-[auto_auto_1fr]">
        <div className="card overflow-hidden">
          <h3 className="px-4 pt-4 pb-2 font-semibold">Your leagues</h3>
          <ul className="divide-y divide-line border-t border-line">
            {leagues.map((league) => (
              <li key={league.id}>
                <LeagueButton
                  league={league}
                  place={yourRow(league, roundPoints)?.place ?? 1}
                  isChosen={league.id === chosenId}
                  onChoose={() => setChosenId(league.id)}
                />
              </li>
            ))}
          </ul>
        </div>
        {chosen && <LeagueTable league={chosen} roundPoints={roundPoints} />}
        <NewLeague onCreate={(name) => enter(createLeague(name, leagues.length))} />
        {others.length > 0 && <GlobalLeagues leagues={others} onJoin={enter} />}
      </div>
    </section>
  );
}

function LeagueName({ league }: { league: League }) {
  return (
    <>
      <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary">
        <Icon name={league.isGlobal ? "globe" : "lock"} />
      </span>
      <span className="min-w-0 grow leading-tight">
        <span className="block font-medium wrap-break-word">{league.name}</span>{" "}
        <span className="block text-sm text-muted">
          {league.isGlobal ? "Global" : "Private"} · {formatCount(league.memberCount)}{" "}
          {league.memberCount === 1 ? "member" : "members"}
        </span>
      </span>
    </>
  );
}

interface LeagueButtonProps {
  league: League;
  place: number;
  isChosen: boolean;
  onChoose: () => void;
}

function LeagueButton({ league, place, isChosen, onChoose }: LeagueButtonProps) {
  return (
    <button
      type="button"
      aria-pressed={isChosen}
      onClick={onChoose}
      className="flex w-full cursor-pointer items-center gap-3 border-l-4 border-transparent py-3 pr-4 pl-3 text-left transition-colors -outline-offset-2 hover:bg-primary-soft aria-pressed:border-primary aria-pressed:bg-primary-soft"
    >
      <LeagueName league={league} />
      <span className="font-semibold tabular-nums">{formatOrdinal(place)}</span>
    </button>
  );
}

interface GlobalLeaguesProps {
  leagues: League[];
  onJoin: (league: League) => void;
}

function GlobalLeagues({ leagues, onJoin }: GlobalLeaguesProps) {
  return (
    <div className="card overflow-hidden">
      <h3 className="px-4 pt-4 pb-2 font-semibold">Join a global league</h3>
      <ul className="divide-y divide-line border-t border-line">
        {leagues.map((league) => (
          <li key={league.id} className="flex items-center gap-3 px-4 py-2">
            <LeagueName league={league} />
            <button
              type="button"
              className="button-secondary"
              aria-label={`Join ${league.name}`}
              onClick={() => onJoin(league)}
            >
              Join
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

function NewLeague({ onCreate }: { onCreate: (name: string) => void }) {
  const [name, setName] = useState("");

  function create(event: FormEvent) {
    event.preventDefault();
    if (name.trim()) {
      onCreate(name.trim());
      setName("");
    }
  }

  return (
    <form className="card p-4" onSubmit={create}>
      <label className="grid gap-2 font-semibold">
        Create your own league
        <input
          className="text-field w-full"
          placeholder="Name of the league"
          value={name}
          maxLength={30}
          required
          onChange={(event) => setName(event.target.value)}
        />
      </label>
      <button type="submit" className="button-primary mt-3 w-full">
        Create league
      </button>
    </form>
  );
}
