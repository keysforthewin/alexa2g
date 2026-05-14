Feature: AntiIdle pulls users back from the AFK channel

  Scenario: user moved from antiidle channel into AFK channel is pulled back
    When a voice state update fires with old channel "ANTIIDLE_A", new channel "AFK", and guild AFK channel "AFK"
    Then the bot moves the user to "ANTIIDLE_A"

  Scenario: user from a different antiidle channel is returned to their own channel
    When a voice state update fires with old channel "ANTIIDLE_B", new channel "AFK", and guild AFK channel "AFK"
    Then the bot moves the user to "ANTIIDLE_B"

  Scenario: user moved into AFK from a non-antiidle channel is left alone
    When a voice state update fires with old channel "RANDOM", new channel "AFK", and guild AFK channel "AFK"
    Then the bot does not move the user

  Scenario: user disconnecting from antiidle channel is left alone
    When a voice state update fires with old channel "ANTIIDLE_A", new channel "null", and guild AFK channel "AFK"
    Then the bot does not move the user

  Scenario: user moved into a non-AFK channel is left alone
    When a voice state update fires with old channel "ANTIIDLE_A", new channel "OTHER", and guild AFK channel "AFK"
    Then the bot does not move the user

  Scenario: guild has no AFK channel configured
    When a voice state update fires with old channel "ANTIIDLE_A", new channel "AFK", and guild AFK channel "null"
    Then the bot does not move the user
