Feature: Describing an image with /describe

  The /describe slash command takes an image (URL or Discord attachment) and asks
  Midjourney to produce prompt suggestions that could have generated it.

  Scenario: Describe by URL
    Given Midjourney's Describe will return descriptions "a cat on a mat", "fluffy feline portrait", "watercolor cat painting", "minimalist cat illustration" for uri "https://cdn.example/cat.png"
    When the user runs the slash command "/describe" with image_url "https://cdn.example/cat.png"
    Then the bot deferred its reply
    And the bot's last reply contains "a cat on a mat"
    And the bot's last reply contains "fluffy feline portrait"
    And the bot's last reply contains "watercolor cat painting"
    And the bot's last reply contains "minimalist cat illustration"

  Scenario: Describe by attachment
    Given Midjourney's Describe will return descriptions "an abstract painting", "swirling colors on canvas", "modern art piece", "vibrant abstract composition" for uri "https://cdn.discordapp.com/attachments/123/456/art.png"
    When the user runs the slash command "/describe" with attachment "image" url "https://cdn.discordapp.com/attachments/123/456/art.png"
    Then the bot's last reply contains "an abstract painting"

  Scenario: Describe with neither URL nor attachment
    When the user runs the slash command "/describe" with no options
    Then the bot's last reply contains "image_url"
    And the bot's last reply uses ephemeral flag

  Scenario: Describe with attachment overrides URL
    Given Midjourney's Describe will return descriptions "from attachment" for uri "https://cdn.discordapp.com/a.png"
    When the user runs the slash command "/describe" with image_url "https://example.com/ignored.png" and attachment "image" url "https://cdn.discordapp.com/a.png"
    Then the bot's last reply contains "from attachment"

  Scenario: Midjourney returns no description
    Given Midjourney's Describe will return null for uri "https://cdn.example/cat.png"
    When the user runs the slash command "/describe" with image_url "https://cdn.example/cat.png"
    Then the bot's last reply contains "no description"

  Scenario: Midjourney throws while describing
    Given Midjourney's Describe will throw "rate-limited" for uri "https://cdn.example/cat.png"
    When the user runs the slash command "/describe" with image_url "https://cdn.example/cat.png"
    Then the bot's last reply contains "rate-limited"
