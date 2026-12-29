"""Who can do and see what. It mirrors the tables in BUSINESS_RULES.md, section 1."""

from enum import StrEnum, auto

from app.domain.types import Role

# Someone who has not signed in.
GUEST = None


class Permission(StrEnum):
    SAVE_FAVOURITES = auto()
    MANAGE_OWN_RACES = auto()
    RUN_STAGES = auto()
    RECORD_LIVE_EVENTS = auto()
    CORRECT_RESULTS = auto()
    CONFIRM_AND_REOPEN_STAGES = auto()
    RESET_DEMO_DATA = auto()

    SEE_HOME = auto()
    SEE_RACES = auto()
    SEE_PROFILES = auto()
    SEE_FULL_LIVE_STAGE = auto()
    SEE_PROVISIONAL_RESULT = auto()
    SEE_DECISION_LOG = auto()
    SEE_EFFECT_OF_CORRECTIONS = auto()
    SEE_MY_RACES = auto()
    SEE_MY_TEAM = auto()


EVERYONE: frozenset[Role | None] = frozenset({GUEST, *Role})
SIGNED_IN: frozenset[Role | None] = frozenset(Role)
COMMISSAIRE_ONLY: frozenset[Role | None] = frozenset({Role.COMMISSAIRE})
MEDIA_AND_COMMISSAIRE: frozenset[Role | None] = frozenset({Role.MEDIA, Role.COMMISSAIRE})

ROLES_BY_PERMISSION: dict[Permission, frozenset[Role | None]] = {
    Permission.SAVE_FAVOURITES: frozenset({Role.FAN}),
    Permission.MANAGE_OWN_RACES: frozenset({Role.ORGANISER}),
    Permission.RUN_STAGES: COMMISSAIRE_ONLY,
    Permission.RECORD_LIVE_EVENTS: COMMISSAIRE_ONLY,
    Permission.CORRECT_RESULTS: COMMISSAIRE_ONLY,
    Permission.CONFIRM_AND_REOPEN_STAGES: COMMISSAIRE_ONLY,
    Permission.RESET_DEMO_DATA: SIGNED_IN,
    Permission.SEE_HOME: EVERYONE,
    Permission.SEE_RACES: SIGNED_IN,
    Permission.SEE_PROFILES: SIGNED_IN,
    Permission.SEE_FULL_LIVE_STAGE: SIGNED_IN,
    Permission.SEE_PROVISIONAL_RESULT: MEDIA_AND_COMMISSAIRE,
    Permission.SEE_DECISION_LOG: MEDIA_AND_COMMISSAIRE,
    Permission.SEE_EFFECT_OF_CORRECTIONS: COMMISSAIRE_ONLY,
    Permission.SEE_MY_RACES: frozenset({Role.RIDER}),
    Permission.SEE_MY_TEAM: frozenset({Role.TEAM_STAFF}),
}


def is_allowed(role: Role | None, permission: Permission) -> bool:
    return role in ROLES_BY_PERMISSION[permission]
