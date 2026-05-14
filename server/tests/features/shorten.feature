Feature: Shortening a prompt with /shorten

  The /shorten slash command takes a verbose prompt and asks Midjourney for
  shorter alternate prompts.

  Scenario: Successful shorten
    Given Midjourney's Shorten will return prompts "short cat", "tiny cat", "cat" with description "shortened from input"
    When the user runs the slash command "/shorten" with prompt "a very long and elaborate description of a cat"
    Then the bot deferred its reply
    And the bot's last reply contains "short cat"
    And the bot's last reply contains "tiny cat"

  Scenario: Midjourney returns no shorten result
    Given Midjourney's Shorten will return null
    When the user runs the slash command "/shorten" with prompt "anything"
    Then the bot's last reply contains "no shorten"

  Scenario: Midjourney throws while shortening
    Given Midjourney's Shorten will throw "service-down"
    When the user runs the slash command "/shorten" with prompt "anything"
    Then the bot's last reply contains "service-down"
