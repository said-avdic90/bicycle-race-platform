"""The demo teams, riders and users. All of them are fictional (DEMO-4)."""

from dataclasses import dataclass

from app.domain.types import RiderType, Role

SPRINTER, CLIMBER, ALL_ROUNDER = RiderType.SPRINTER, RiderType.CLIMBER, RiderType.ALL_ROUNDER
# Codes of the countries that the migrations create.
BELGIUM, CZECHIA, GREAT_BRITAIN = "BE", "CZ", "GB"
ITALY, SPAIN, SWEDEN = "IT", "ES", "SE"


@dataclass(frozen=True)
class DemoRider:
    name: str
    country: str
    type: RiderType
    # The age they reach in the year of the tour, so the young riders stay young every year.
    age: int


@dataclass(frozen=True)
class DemoTeam:
    name: str
    country: str
    riders: tuple[DemoRider, ...]


# The simulator gives every rider a talent based on their place in this list. The order was
# chosen so that the tour is close, and stage 5 changes the leader.
TEAMS = (
    DemoTeam(
        "Team Aurora",
        SWEDEN,
        (
            DemoRider("Matteo Ferrand", BELGIUM, ALL_ROUNDER, 31),
            DemoRider("Ruben Castellane", BELGIUM, CLIMBER, 24),
            DemoRider("Jonas Lindqvist", SWEDEN, ALL_ROUNDER, 28),
            DemoRider("Tomas Varga", CZECHIA, SPRINTER, 27),
            DemoRider("Felix Brandauer", BELGIUM, SPRINTER, 33),
            DemoRider("Adrien Morvan", BELGIUM, ALL_ROUNDER, 26),
            DemoRider("Iker Zubiarra", SPAIN, CLIMBER, 29),
            DemoRider("Nils Overgaard", SWEDEN, CLIMBER, 22),
        ),
    ),
    DemoTeam(
        "Harbour Cycling",
        GREAT_BRITAIN,
        (
            DemoRider("Callum Thorne", GREAT_BRITAIN, SPRINTER, 30),
            DemoRider("Diego Salvatierra", SPAIN, CLIMBER, 27),
            DemoRider("Bram Oosterling", BELGIUM, SPRINTER, 26),
            DemoRider("Luca Montefalco", ITALY, ALL_ROUNDER, 29),
            DemoRider("Emil Strandvik", SWEDEN, ALL_ROUNDER, 22),
            DemoRider("Pavel Dvorsky", CZECHIA, CLIMBER, 32),
            DemoRider("Owen Fairweather", GREAT_BRITAIN, ALL_ROUNDER, 34),
            DemoRider("Mateusz Zielonka", CZECHIA, CLIMBER, 25),
        ),
    ),
    DemoTeam(
        "Northwind",
        BELGIUM,
        (
            DemoRider("Henrik Solvang", SWEDEN, ALL_ROUNDER, 30),
            DemoRider("Andres Quintanar", SPAIN, CLIMBER, 28),
            DemoRider("Stefan Albrechter", BELGIUM, CLIMBER, 31),
            DemoRider("Joris Daelmans", BELGIUM, ALL_ROUNDER, 23),
            DemoRider("Marek Sobotka", CZECHIA, SPRINTER, 29),
            DemoRider("Gonzalo Peralta", SPAIN, CLIMBER, 26),
            DemoRider("Rasmus Lykke", SWEDEN, SPRINTER, 24),
            DemoRider("Thibault Marchelle", BELGIUM, ALL_ROUNDER, 32),
        ),
    ),
    DemoTeam(
        "Granite Peak",
        ITALY,
        (
            DemoRider("Dario Bellandi", ITALY, SPRINTER, 28),
            DemoRider("Finn Achterberg", BELGIUM, SPRINTER, 21),
            DemoRider("Julen Etxarri", SPAIN, CLIMBER, 30),
            DemoRider("Lukas Steinbacher", BELGIUM, CLIMBER, 27),
            DemoRider("Miguel Tavora", SPAIN, ALL_ROUNDER, 25),
            DemoRider("Oscar Wennerholm", SWEDEN, ALL_ROUNDER, 33),
            DemoRider("Patrik Novotka", CZECHIA, ALL_ROUNDER, 29),
            DemoRider("Samuel Corrigan", GREAT_BRITAIN, CLIMBER, 26),
        ),
    ),
    DemoTeam(
        "Red Kite Racing",
        SPAIN,
        (
            DemoRider("Toby Ashgrove", GREAT_BRITAIN, SPRINTER, 25),
            DemoRider("Vincent Delacourt", BELGIUM, CLIMBER, 34),
            DemoRider("Xabier Olabarri", SPAIN, CLIMBER, 28),
            DemoRider("Anton Rydell", SWEDEN, SPRINTER, 31),
            DemoRider("Bastien Lavergne", BELGIUM, ALL_ROUNDER, 27),
            DemoRider("Carlos Medrano", SPAIN, ALL_ROUNDER, 30),
            DemoRider("Dominik Kesselring", BELGIUM, CLIMBER, 23),
            DemoRider("Erik Tofteland", SWEDEN, ALL_ROUNDER, 26),
        ),
    ),
    DemoTeam(
        "Silverline",
        CZECHIA,
        (
            DemoRider("Fabio Montereale", ITALY, CLIMBER, 29),
            DemoRider("Gregor Pintar", CZECHIA, SPRINTER, 32),
            DemoRider("Hugo Beauvallon", BELGIUM, ALL_ROUNDER, 27),
            DemoRider("Ivan Petrovar", CZECHIA, ALL_ROUNDER, 24),
            DemoRider("Jakub Wisnia", CZECHIA, CLIMBER, 30),
            DemoRider("Kristian Aabye", SWEDEN, ALL_ROUNDER, 28),
            DemoRider("Leo Winterbourne", GREAT_BRITAIN, SPRINTER, 22),
            DemoRider("Marco Vitalone", ITALY, CLIMBER, 31),
        ),
    ),
    DemoTeam(
        "Ironbridge",
        GREAT_BRITAIN,
        (
            DemoRider("Nicolas Arribal", SPAIN, CLIMBER, 26),
            DemoRider("Otto Lindhagen", SWEDEN, ALL_ROUNDER, 29),
            DemoRider("Pedro Almansa", SPAIN, CLIMBER, 24),
            DemoRider("Quentin Rousselet", BELGIUM, CLIMBER, 30),
            DemoRider("Rafael Montalvar", SPAIN, ALL_ROUNDER, 33),
            DemoRider("Simon Haldane", GREAT_BRITAIN, ALL_ROUNDER, 21),
            DemoRider("Tibor Kovarik", CZECHIA, SPRINTER, 28),
            DemoRider("Ulrik Sandmoen", SWEDEN, SPRINTER, 35),
        ),
    ),
    DemoTeam(
        "Meadowlark",
        BELGIUM,
        (
            DemoRider("Viktor Blomgren", SWEDEN, SPRINTER, 27),
            DemoRider("William Hartnoll", GREAT_BRITAIN, SPRINTER, 29),
            DemoRider("Yannick Perrodin", BELGIUM, ALL_ROUNDER, 25),
            DemoRider("Zoran Miladin", CZECHIA, CLIMBER, 31),
            DemoRider("Aidan Kilbride", GREAT_BRITAIN, ALL_ROUNDER, 23),
            DemoRider("Benoit Charlemont", BELGIUM, ALL_ROUNDER, 30),
            DemoRider("Cristian Dragosan", CZECHIA, CLIMBER, 32),
            DemoRider("David Eskelund", SWEDEN, CLIMBER, 28),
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
