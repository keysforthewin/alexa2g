Feature: Face-swapping with /face_swap

  The /face_swap slash command takes a target image and a source image and asks
  Midjourney to produce a face-swapped result.

  Scenario: Successful face swap with URLs
    Given Midjourney's FaceSwap for target "https://cdn.example/target.png" and source "https://cdn.example/source.png" will return image "https://cdn.example/swapped.png"
    When the user runs the slash command "/face_swap" with target_url "https://cdn.example/target.png" and source_url "https://cdn.example/source.png"
    Then the bot deferred its reply
    And the bot's last reply has file "https://cdn.example/swapped.png"

  Scenario: Successful face swap with attachments
    Given Midjourney's FaceSwap for target "https://cdn.discordapp.com/t.png" and source "https://cdn.discordapp.com/s.png" will return image "https://cdn.example/swapped2.png"
    When the user runs the slash command "/face_swap" with attachment "target" url "https://cdn.discordapp.com/t.png" and attachment "source" url "https://cdn.discordapp.com/s.png"
    Then the bot's last reply has file "https://cdn.example/swapped2.png"

  Scenario: Missing target
    When the user runs the slash command "/face_swap" with source_url "https://cdn.example/source.png"
    Then the bot's last reply contains "target"
    And the bot's last reply uses ephemeral flag

  Scenario: Missing source
    When the user runs the slash command "/face_swap" with target_url "https://cdn.example/target.png"
    Then the bot's last reply contains "source"
    And the bot's last reply uses ephemeral flag

  Scenario: Face swap returns null
    Given Midjourney's FaceSwap for target "https://cdn.example/target.png" and source "https://cdn.example/source.png" will return null
    When the user runs the slash command "/face_swap" with target_url "https://cdn.example/target.png" and source_url "https://cdn.example/source.png"
    Then the bot's last reply contains "no image"

  Scenario: Face swap throws
    Given Midjourney's FaceSwap for target "https://cdn.example/target.png" and source "https://cdn.example/source.png" will throw "service-unavailable"
    When the user runs the slash command "/face_swap" with target_url "https://cdn.example/target.png" and source_url "https://cdn.example/source.png"
    Then the bot's last reply contains "service-unavailable"
