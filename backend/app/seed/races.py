"""The demo races. Dates count from the day of the first start, so the tour is always running."""

from dataclasses import dataclass

from app.domain.types import LiveEventKind, RaceType, StageType

FLAT, HILLY, MOUNTAIN = StageType.FLAT, StageType.HILLY, StageType.MOUNTAIN


@dataclass(frozen=True)
class DemoWaypoint:
    kilometre: float
    # Only a climb has a category. Everything else is a sprint.
    category: int | None = None


@dataclass(frozen=True)
class DemoEvent:
    kind: LiveEventKind
    kilometre: float
    riders: tuple[str, ...] = ()
    note: str | None = None


@dataclass(frozen=True)
class DemoStage:
    type: StageType
    distance_km: float
    waypoints: tuple[DemoWaypoint, ...]
    events: tuple[DemoEvent, ...] = ()
    # Only for a stage that is live at the first start: the race time since its start.
    ridden_seconds: int | None = None


@dataclass(frozen=True)
class DemoRace:
    name: str
    type: RaceType
    organiser: str
    starts_in_days: int
    stages: tuple[DemoStage, ...]
    official_stages: int
    team_count: int
    is_published: bool = True


RACES = (
    # First in the list, because the ids of its stages decide how they play out.
    DemoRace(
        name="Tour of the Rivers",
        type=RaceType.MULTI_STAGE,
        organiser="Clara Whitmore",
        # Stage 5 is today.
        starts_in_days=-4,
        official_stages=4,
        team_count=8,
        stages=(
            DemoStage(
                FLAT, 152.0, (DemoWaypoint(61.5, 3), DemoWaypoint(98.0), DemoWaypoint(131.0))
            ),
            DemoStage(
                HILLY,
                168.5,
                (
                    DemoWaypoint(48.0),
                    DemoWaypoint(72.5, 3),
                    DemoWaypoint(109.0, 2),
                    DemoWaypoint(147.5, 2),
                ),
                (
                    DemoEvent(LiveEventKind.NOTE, 90.0, note="Heavy rain before the second climb"),
                    DemoEvent(LiveEventKind.ABANDON, 104.0, ("Erik Tofteland",), "Illness"),
                ),
            ),
            DemoStage(
                MOUNTAIN,
                146.0,
                (
                    DemoWaypoint(35.0),
                    DemoWaypoint(58.0, 2),
                    DemoWaypoint(97.5, 1),
                    DemoWaypoint(139.5, 1),
                ),
                (
                    DemoEvent(LiveEventKind.ABANDON, 88.5, ("Owen Fairweather",), "Knee pain"),
                    DemoEvent(LiveEventKind.ABANDON, 118.0, ("Ulrik Sandmoen",)),
                ),
            ),
            DemoStage(
                FLAT,
                171.0,
                (DemoWaypoint(64.0), DemoWaypoint(88.0, 3), DemoWaypoint(142.0)),
                (
                    DemoEvent(
                        LiveEventKind.CRASH,
                        95.0,
                        ("Samuel Corrigan", "Leo Winterbourne"),
                        "Two riders down on a wet corner",
                    ),
                    DemoEvent(LiveEventKind.ABANDON, 95.5, ("Samuel Corrigan",), "Hurt in a crash"),
                ),
            ),
            DemoStage(
                MOUNTAIN,
                138.5,
                (
                    DemoWaypoint(28.5),
                    DemoWaypoint(51.0, 2),
                    DemoWaypoint(84.0, 1),
                    DemoWaypoint(131.0, 1),
                ),
                (
                    DemoEvent(
                        LiveEventKind.ATTACK,
                        7.0,
                        ("Joris Daelmans", "Rasmus Lykke", "Jonas Lindqvist"),
                        "Three riders leave the peloton",
                    ),
                    DemoEvent(
                        LiveEventKind.CRASH,
                        43.5,
                        ("Tibor Kovarik", "Finn Achterberg"),
                        "Both are back on their bikes",
                    ),
                    DemoEvent(LiveEventKind.NOTE, 58.0, note="Strong side wind in the valley"),
                ),
                ridden_seconds=100 * 60,
            ),
            DemoStage(FLAT, 118.0, (DemoWaypoint(55.0), DemoWaypoint(90.0))),
        ),
    ),
    DemoRace(
        name="Hill Classic",
        type=RaceType.ONE_DAY,
        organiser="Clara Whitmore",
        starts_in_days=-21,
        official_stages=1,
        team_count=6,
        stages=(
            DemoStage(
                HILLY,
                196.0,
                (
                    DemoWaypoint(57.0, 3),
                    DemoWaypoint(112.5, 2),
                    DemoWaypoint(150.0),
                    DemoWaypoint(181.0, 2),
                ),
                (DemoEvent(LiveEventKind.ABANDON, 121.0, ("Gregor Pintar",), "Broken wheel"),),
            ),
        ),
    ),
    DemoRace(
        name="Coast Classic",
        type=RaceType.ONE_DAY,
        organiser="Stefan Kolbe",
        starts_in_days=14,
        official_stages=0,
        team_count=8,
        stages=(
            DemoStage(
                FLAT, 187.5, (DemoWaypoint(74.0), DemoWaypoint(120.5, 3), DemoWaypoint(160.0))
            ),
        ),
    ),
    DemoRace(
        name="Tour of the Lakes",
        type=RaceType.MULTI_STAGE,
        organiser="Stefan Kolbe",
        starts_in_days=60,
        official_stages=0,
        team_count=6,
        is_published=False,
        stages=(
            DemoStage(FLAT, 144.0, (DemoWaypoint(70.0), DemoWaypoint(115.0))),
            DemoStage(HILLY, 159.5, (DemoWaypoint(66.0, 3), DemoWaypoint(128.0, 2))),
            DemoStage(
                MOUNTAIN, 132.0, (DemoWaypoint(40.0), DemoWaypoint(76.5, 1), DemoWaypoint(124.0, 1))
            ),
            DemoStage(FLAT, 126.5, (DemoWaypoint(83.0),)),
        ),
    ),
)
