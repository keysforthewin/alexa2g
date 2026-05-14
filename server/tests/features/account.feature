Feature: Account and mode commands

  Slash commands that view or change the Midjourney account state:
  /info, /settings, /reset, /fast, /relax, /remix.

  Scenario: /info returns subscription summary
    Given Midjourney's Info will return subscription "Standard", fast time "8h", running jobs "0"
    When the user runs the slash command "/info" with no options
    Then the bot deferred its reply
    And the bot's last reply contains "Standard"
    And the bot's last reply contains "8h"

  Scenario: /info returns null
    Given Midjourney's Info will return null
    When the user runs the slash command "/info" with no options
    Then the bot's last reply contains "no info"

  Scenario: /info throws
    Given Midjourney's Info will throw "unauthorized"
    When the user runs the slash command "/info" with no options
    Then the bot's last reply contains "unauthorized"

  Scenario: /settings returns settings text
    Given Midjourney's Settings will return content "Midjourney Settings — Stylize medium, Fast"
    When the user runs the slash command "/settings" with no options
    Then the bot's last reply contains "Stylize medium"

  Scenario: /settings returns null
    Given Midjourney's Settings will return null
    When the user runs the slash command "/settings" with no options
    Then the bot's last reply contains "no settings"

  Scenario: /reset succeeds
    Given Midjourney's Reset will succeed
    When the user runs the slash command "/reset" with no options
    Then the bot's last reply contains "reset"

  Scenario: /reset throws
    Given Midjourney's Reset will throw "forbidden"
    When the user runs the slash command "/reset" with no options
    Then the bot's last reply contains "forbidden"

  Scenario: /fast succeeds
    Given Midjourney's Fast will succeed
    When the user runs the slash command "/fast" with no options
    Then the bot's last reply contains "fast"

  Scenario: /relax succeeds
    Given Midjourney's Relax will succeed
    When the user runs the slash command "/relax" with no options
    Then the bot's last reply contains "relax"

  Scenario: /remix returns mode string
    Given Midjourney's SwitchRemix will return "Remix Mode turned on"
    When the user runs the slash command "/remix" with no options
    Then the bot's last reply contains "Remix Mode turned on"

  Scenario: /remix returns null
    Given Midjourney's SwitchRemix will return null
    When the user runs the slash command "/remix" with no options
    Then the bot's last reply contains "no remix"
