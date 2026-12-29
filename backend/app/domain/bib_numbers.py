"""How riders get their bib numbers (RACE-8)."""

from collections.abc import Mapping
from itertools import count

# Every team has its own ten, for example 11 to 20.
NUMBERS_PER_TEAM = 10


def next_bib_number(team_by_number: Mapping[int, int], team_id: int) -> int:
    """The lowest free number in the ten of the team, or the start of the next free ten."""
    tens_of_team = {ten_of(number) for number, team in team_by_number.items() if team == team_id}
    for ten in sorted(tens_of_team):
        for number in numbers_in(ten):
            if number not in team_by_number:
                return number
    used_tens = {ten_of(number) for number in team_by_number}
    return numbers_in(next(ten for ten in count() if ten not in used_tens))[0]


def numbers_in(ten: int) -> range:
    first = ten * NUMBERS_PER_TEAM + 1
    return range(first, first + NUMBERS_PER_TEAM)


def ten_of(number: int) -> int:
    return (number - 1) // NUMBERS_PER_TEAM
