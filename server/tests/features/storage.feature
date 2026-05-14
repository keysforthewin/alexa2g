Feature: Storage round-trip

  The storage module wraps MongoDB. Midjourney records can be inserted and
  retrieved by hash; missing hashes return nothing.

  Scenario: Insert and find by hash
    When a midjourney record is inserted with hash "abc123" msg_id "m1" flags 64 content "x"
    Then the midjourney record with hash "abc123" can be retrieved

  Scenario: Looking up a missing hash returns nothing
    When the midjourney collection is queried for hash "missing"
    Then no record is returned
