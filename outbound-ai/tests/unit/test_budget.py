"""The spend guard. A total it can't read is a total it must not guess."""
import json

import pytest

from agent.budget import Budget

DAMAGED = ["", "{", "not json", "[]", "12", "null", "{}", '{"spent": "a lot"}', '{"spent": null}', '{"spent": true}', '{"spent": NaN}',
           '{"spent": Infinity}', '{"spent": -4}']


@pytest.fixture
def path(tmp_path):
    return tmp_path / "spend.json"


def test_no_file_yet_means_nothing_was_spent(path):
    b = Budget(path=str(path), ceiling=5)
    assert b.spent() == 0.0
    assert b.can_start(1.0) == (True, "")


@pytest.mark.parametrize("text", DAMAGED)
def test_a_damaged_file_stops_everything_and_is_left_for_someone_to_look_at(path, text):
    path.write_text(text)
    b = Budget(path=str(path), ceiling=5)
    ok, why = b.can_start(0.001)
    assert not ok
    assert str(path) in why
    assert b.remaining() == 0.0
    b.add(0.25)  # something that was already under way still finishes
    assert path.read_text() == text
    assert json.loads(json.dumps(b.snapshot(), allow_nan=False)) == {"spent": 5.0, "remaining": 0.0, "ceiling": 5.0}


def test_a_file_that_may_not_be_read_stops_everything_too(tmp_path):
    folder = tmp_path / "spend.json"
    folder.mkdir()
    ok, _ = Budget(path=str(folder), ceiling=5).can_start(0.001)
    assert not ok


def test_mending_the_file_starts_it_again(path):
    path.write_text("{")
    b = Budget(path=str(path), ceiling=5)
    assert not b.can_start(1.0)[0]
    path.write_text('{"spent": 1.5}')
    assert b.can_start(1.0)[0]
    assert b.add(0.5) == 2.0


def test_setting_money_aside_and_giving_back_what_was_not_used(path):
    b = Budget(path=str(path), ceiling=1)
    assert b.reserve(0.6) == (True, "")
    assert b.spent() == 0.6
    ok, why = b.reserve(0.6)
    assert not ok and "exceeds remaining" in why
    b.settle(0.6, 0.1)
    assert b.spent() == pytest.approx(0.1)
    assert b.reserve(0.6)[0]


def test_many_at_once_never_pass_the_ceiling(path):
    from concurrent.futures import ThreadPoolExecutor
    won = list(ThreadPoolExecutor(16).map(lambda _: Budget(path=str(path), ceiling=1).reserve(0.09)[0], range(64)))
    assert won.count(True) == 11
    assert Budget(path=str(path), ceiling=1).spent() == pytest.approx(0.99)


def test_nothing_can_be_set_aside_from_a_damaged_file(path):
    path.write_text("{")
    b = Budget(path=str(path), ceiling=5)
    assert not b.reserve(0.01)[0]
    b.settle(1.0, 0.0)
    assert path.read_text() == "{"
