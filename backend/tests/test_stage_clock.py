from datetime import UTC, datetime, timedelta

from app.domain.stage_clock import StageClock

NOON = datetime(2026, 6, 1, 12, 0, tzinfo=UTC)


def after(seconds: float) -> datetime:
    return NOON + timedelta(seconds=seconds)


def test_stopped_clock_does_not_move() -> None:
    assert StageClock(elapsed_seconds=500).race_seconds(after(3_600)) == 500


def test_LIVE_10_speed_multiplies_real_time() -> None:
    clock = StageClock(speed=30).start(NOON)

    assert clock.race_seconds(after(60)) == 1_800


def test_LIVE_10_pause_keeps_the_race_time() -> None:
    paused = StageClock(speed=10).start(NOON).pause(after(60))
    resumed = paused.start(after(1_000))

    assert paused.race_seconds(after(1_000)) == 600
    assert resumed.race_seconds(after(1_005)) == 650


def test_LIVE_10_new_speed_applies_only_from_the_change() -> None:
    clock = StageClock(speed=10).start(NOON).change_speed(60, after(60))

    # 60 seconds at 10 times the speed, then 10 seconds at 60 times.
    assert clock.race_seconds(after(70)) == 600 + 600


def test_LIVE_10_new_speed_does_not_start_a_paused_clock() -> None:
    clock = StageClock(elapsed_seconds=500).change_speed(60, NOON)

    assert clock.race_seconds(after(100)) == 500
    assert clock.start(after(100)).race_seconds(after(101)) == 560


def test_starting_a_running_clock_changes_nothing() -> None:
    clock = StageClock().start(NOON)

    assert clock.start(after(30)) == clock


def test_race_time_does_not_go_back_when_servers_disagree() -> None:
    clock = StageClock(elapsed_seconds=500).start(NOON)

    assert clock.race_seconds(after(-2)) == 500
