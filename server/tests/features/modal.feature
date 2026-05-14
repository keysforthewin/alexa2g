Feature: Zoom modal

  Clicking the CustomZoom button opens a modal. Submitting a valid value runs
  Custom with the zoom appended to the prompt; submitting an out-of-range
  value replies with an error.

  Background:
    Given a midjourney record exists with hash "abc123" msg_id "m1" flags 64 content "**a cat --v 6** --ar 1:1"

  Scenario: Clicking zoom shows a modal
    When the user clicks the button "MJ::CustomZoom::abc123"
    Then a modal was shown with title "Zoom"
    And the shown modal has a text input "zoom-value"

  Scenario: Submitting a valid zoom value runs Custom with the appended zoom
    Given Midjourney's Custom will return image "https://cdn.example/z.png" hash "z1" id "m4"
    When the user clicks the button "MJ::CustomZoom::abc123"
    And the user submits the zoom modal with value "1.5"
    Then Midjourney.Custom was called with content containing "--zoom 1.5"
    And the bot's last reply has file "https://cdn.example/z.png"
    And a midjourney record is stored with hash "z1"

  Scenario: Submitting an out-of-range zoom value replies with an error
    When the user clicks the button "MJ::CustomZoom::abc123"
    And the user submits the zoom modal with value "3.0"
    Then the bot's last reply contains "between 1 and 2"
    And Midjourney.Custom was not called
