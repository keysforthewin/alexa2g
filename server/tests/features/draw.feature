Feature: Drawing an image with /draw

  The /draw slash command sends a prompt to Midjourney and replies with
  the generated image, attaching the buttons Midjourney returned.

  Scenario: Successful generation
    Given Midjourney's Imagine will return image "https://cdn.example/cat.png" hash "abc123" id "m1" with standard buttons
    When the user runs the slash command "/draw" with prompt "a sleepy cat"
    Then the bot deferred its reply
    And the bot's last reply has content "**a sleepy cat**"
    And the bot's last reply has file "https://cdn.example/cat.png"
    And the bot's last reply has a button labeled "U1"
    And the bot's last reply has a button labeled "V1"
    And the bot's last reply has a button labeled "🔄"
    And the bot's last reply has a button labeled "❤️"
    And a midjourney record is stored with hash "abc123"
    And the stored record with hash "abc123" has description "a sleepy cat"

  Scenario: Midjourney returns no result
    Given Midjourney's Imagine will return no image
    When the user runs the slash command "/draw" with prompt "anything"
    Then the bot's last reply contains "no image"
    And no midjourney record is stored

  Scenario: Midjourney throws an error
    Given Midjourney's Imagine will throw an error with message "rate-limited"
    When the user runs the slash command "/draw" with prompt "anything"
    Then the bot's last reply contains "rate-limited"
    And no midjourney record is stored
