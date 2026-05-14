Feature: Upscale and variation buttons

  Buttons returned by /draw let the user upscale, vary, or pan. Each click
  looks up the original record by hash, calls Midjourney.Custom, and replies
  with the new image.

  Background:
    Given a midjourney record exists with hash "abc123" msg_id "m1" flags 64 content "a cat --v 6"

  Scenario: Upscale button (U1) calls Custom and persists the result
    Given Midjourney's Custom will return image "https://cdn.example/up.png" hash "u1" id "m2"
    When the user clicks the button "MJ::JOB::upsample::1::abc123"
    Then Midjourney.Custom was called with customId "MJ::JOB::upsample::1::abc123"
    And Midjourney.Custom was called with msgId "m1" and flags 64
    And the bot's last reply has file "https://cdn.example/up.png"
    And a midjourney record is stored with hash "u1"

  Scenario: High-variation button calls Custom via the variation path
    Given Midjourney's Custom will return image "https://cdn.example/hv.png" hash "hv1" id "m3"
    When the user clicks the button "MJ::JOB::high_variation::1::abc123"
    Then Midjourney.Custom was called with customId "MJ::JOB::high_variation::1::abc123"
    And the bot's last reply has file "https://cdn.example/hv.png"

  Scenario: Clicking a button for a missing hash replies with an error
    When the user clicks the button "MJ::JOB::upsample::1::doesnotexist"
    Then the bot's last reply contains "original generation was not found"
    And Midjourney.Custom was not called
