from enum import IntEnum, StrEnum


class RaceType(StrEnum):
    MULTI_STAGE = "multi_stage"
    ONE_DAY = "one_day"


class StageType(StrEnum):
    FLAT = "flat"
    HILLY = "hilly"
    MOUNTAIN = "mountain"


class StageState(StrEnum):
    SCHEDULED = "scheduled"
    LIVE = "live"
    PROVISIONAL = "provisional"
    OFFICIAL = "official"


class ClockSpeed(IntEnum):
    X1 = 1
    X10 = 10
    X30 = 30
    X60 = 60


class FavouriteKind(StrEnum):
    RIDER = "rider"
    TEAM = "team"
    RACE = "race"


class WaypointKind(StrEnum):
    SPRINT = "sprint"
    CLIMB = "climb"


class ResultStatus(StrEnum):
    FINISHED = "FINISHED"
    DNS = "DNS"
    DNF = "DNF"
    OTL = "OTL"
    DSQ = "DSQ"


class LiveEventKind(StrEnum):
    ATTACK = "attack"
    CRASH = "crash"
    ABANDON = "abandon"
    NOTE = "note"


class RiderType(StrEnum):
    SPRINTER = "sprinter"
    CLIMBER = "climber"
    ALL_ROUNDER = "all_rounder"


class Role(StrEnum):
    FAN = "fan"
    RIDER = "rider"
    TEAM_STAFF = "team_staff"
    MEDIA = "media"
    ORGANISER = "organiser"
    COMMISSAIRE = "commissaire"
