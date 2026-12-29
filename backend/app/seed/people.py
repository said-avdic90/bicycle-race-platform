"""The demo teams, riders and users. All of them are fictional (DEMO-4)."""

from dataclasses import dataclass

from app.domain.types import RiderType, Role

SPRINTER, CLIMBER, ALL_ROUNDER = RiderType.SPRINTER, RiderType.CLIMBER, RiderType.ALL_ROUNDER


@dataclass(frozen=True)
class DemoRider:
    name: str
    type: RiderType
    # The age they reach in the year of the tour, so the young riders stay young every year.
    age: int


@dataclass(frozen=True)
class DemoTeam:
    name: str
    riders: tuple[DemoRider, ...]


# The simulator gives every rider a talent based on their place in this list. The order was
# chosen so that the tour is close, and stage 5 changes the leader.
TEAMS = (
    DemoTeam(
        "Team Aurora",
        (
            DemoRider("Matteo Ferrand", ALL_ROUNDER, 31),
            DemoRider("Ruben Castellane", CLIMBER, 24),
            DemoRider("Jonas Lindqvist", ALL_ROUNDER, 28),
            DemoRider("Tomas Varga", SPRINTER, 27),
            DemoRider("Felix Brandauer", SPRINTER, 33),
            DemoRider("Adrien Morvan", ALL_ROUNDER, 26),
            DemoRider("Iker Zubiarra", CLIMBER, 29),
            DemoRider("Nils Overgaard", CLIMBER, 22),
        ),
    ),
    DemoTeam(
        "Harbour Cycling",
        (
            DemoRider("Callum Thorne", SPRINTER, 30),
            DemoRider("Diego Salvatierra", CLIMBER, 27),
            DemoRider("Bram Oosterling", SPRINTER, 26),
            DemoRider("Luca Montefalco", ALL_ROUNDER, 29),
            DemoRider("Emil Strandvik", ALL_ROUNDER, 22),
            DemoRider("Pavel Dvorsky", CLIMBER, 32),
            DemoRider("Owen Fairweather", ALL_ROUNDER, 34),
            DemoRider("Mateusz Zielonka", CLIMBER, 25),
        ),
    ),
    DemoTeam(
        "Northwind",
        (
            DemoRider("Henrik Solvang", ALL_ROUNDER, 30),
            DemoRider("Andres Quintanar", CLIMBER, 28),
            DemoRider("Stefan Albrechter", CLIMBER, 31),
            DemoRider("Joris Daelmans", ALL_ROUNDER, 23),
            DemoRider("Marek Sobotka", SPRINTER, 29),
            DemoRider("Gonzalo Peralta", CLIMBER, 26),
            DemoRider("Rasmus Lykke", SPRINTER, 24),
            DemoRider("Thibault Marchelle", ALL_ROUNDER, 32),
        ),
    ),
    DemoTeam(
        "Granite Peak",
        (
            DemoRider("Dario Bellandi", SPRINTER, 28),
            DemoRider("Finn Achterberg", SPRINTER, 21),
            DemoRider("Julen Etxarri", CLIMBER, 30),
            DemoRider("Lukas Steinbacher", CLIMBER, 27),
            DemoRider("Miguel Tavora", ALL_ROUNDER, 25),
            DemoRider("Oscar Wennerholm", ALL_ROUNDER, 33),
            DemoRider("Patrik Novotka", ALL_ROUNDER, 29),
            DemoRider("Samuel Corrigan", CLIMBER, 26),
        ),
    ),
    DemoTeam(
        "Red Kite Racing",
        (
            DemoRider("Toby Ashgrove", SPRINTER, 25),
            DemoRider("Vincent Delacourt", CLIMBER, 34),
            DemoRider("Xabier Olabarri", CLIMBER, 28),
            DemoRider("Anton Rydell", SPRINTER, 31),
            DemoRider("Bastien Lavergne", ALL_ROUNDER, 27),
            DemoRider("Carlos Medrano", ALL_ROUNDER, 30),
            DemoRider("Dominik Kesselring", CLIMBER, 23),
            DemoRider("Erik Tofteland", ALL_ROUNDER, 26),
        ),
    ),
    DemoTeam(
        "Silverline",
        (
            DemoRider("Fabio Montereale", CLIMBER, 29),
            DemoRider("Gregor Pintar", SPRINTER, 32),
            DemoRider("Hugo Beauvallon", ALL_ROUNDER, 27),
            DemoRider("Ivan Petrovar", ALL_ROUNDER, 24),
            DemoRider("Jakub Wisnia", CLIMBER, 30),
            DemoRider("Kristian Aabye", ALL_ROUNDER, 28),
            DemoRider("Leo Winterbourne", SPRINTER, 22),
            DemoRider("Marco Vitalone", CLIMBER, 31),
        ),
    ),
    DemoTeam(
        "Ironbridge",
        (
            DemoRider("Nicolas Arribal", CLIMBER, 26),
            DemoRider("Otto Lindhagen", ALL_ROUNDER, 29),
            DemoRider("Pedro Almansa", CLIMBER, 24),
            DemoRider("Quentin Rousselet", CLIMBER, 30),
            DemoRider("Rafael Montalvar", ALL_ROUNDER, 33),
            DemoRider("Simon Haldane", ALL_ROUNDER, 21),
            DemoRider("Tibor Kovarik", SPRINTER, 28),
            DemoRider("Ulrik Sandmoen", SPRINTER, 35),
        ),
    ),
    DemoTeam(
        "Meadowlark",
        (
            DemoRider("Viktor Blomgren", SPRINTER, 27),
            DemoRider("William Hartnoll", SPRINTER, 29),
            DemoRider("Yannick Perrodin", ALL_ROUNDER, 25),
            DemoRider("Zoran Miladin", CLIMBER, 31),
            DemoRider("Aidan Kilbride", ALL_ROUNDER, 23),
            DemoRider("Benoit Charlemont", ALL_ROUNDER, 30),
            DemoRider("Cristian Dragosan", CLIMBER, 32),
            DemoRider("David Eskelund", CLIMBER, 28),
        ),
    ),
)

ORGANISERS = ("Clara Whitmore", "Stefan Kolbe")

OTHER_USERS = (
    ("Sam Ellery", Role.FAN),
    ("Nina Ostrander", Role.MEDIA),
    ("Ingrid Sommer", Role.COMMISSAIRE),
    ("Paul Rennick", Role.COMMISSAIRE),
)

# By team name.
TEAM_STAFF = {"Team Aurora": "Laura Benning", "Harbour Cycling": "Martin Holtby"}
RIDERS_WITH_ACCOUNT = {
    "Jonas Lindqvist",
    "Tomas Varga",
    *(rider.name for rider in TEAMS[1].riders),
}

FAVOURITE_RIDER = "Luca Montefalco"
FAVOURITE_TEAM = "Team Aurora"
FAVOURITE_RACE = "Tour of the Rivers"
