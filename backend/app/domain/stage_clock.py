from dataclasses import dataclass, replace
from datetime import datetime

from app.domain.types import ClockSpeed

# At this speed a whole stage can be followed in about ten minutes.
START_SPEED = ClockSpeed.X30


@dataclass(frozen=True)
class StageClock:
    """The race time of a stage. The current time is always passed in, never read here."""

    # Race time collected up to the last start, pause or speed change.
    elapsed_seconds: int = 0
    # Empty while the clock is stopped.
    started_at: datetime | None = None
    speed: int = 1

    def race_seconds(self, now: datetime) -> int:
        if self.started_at is None:
            return self.elapsed_seconds
        # Two servers can differ by a moment, and race time must not go back.
        real_seconds = max((now - self.started_at).total_seconds(), 0)
        return self.elapsed_seconds + int(real_seconds * self.speed)

    def start(self, now: datetime) -> "StageClock":
        return self if self.started_at else replace(self, started_at=now)

    def pause(self, now: datetime) -> "StageClock":
        return replace(self, elapsed_seconds=self.race_seconds(now), started_at=None)

    def change_speed(self, speed: int, now: datetime) -> "StageClock":
        return StageClock(
            elapsed_seconds=self.race_seconds(now),
            started_at=now if self.started_at else None,
            speed=speed,
        )
