"""ESPR electronics catalogue for Hug Choice US (ADR 0003). Prices in US cents, one national price.

Prices sit in the lower half of the typical US retail range for comparable value-brand products
(general market ranges, not a live price check) and end in .99. Specifications are TARGET specs:
confirm every line with the manufacturer before card payments go live.
"""
CATS = [
  ("espr-tvs", "ESPR TVs", "ESPR smart TVs in HD, 4K UHD and QLED, from 32 to 75 inches."),
  ("espr-audio", "ESPR Audio", "ESPR soundbars, headphones, earbuds and Bluetooth speakers."),
  ("espr-tv-accessories", "ESPR TV Accessories", "ESPR wall mounts, HDMI cables and surge protection for your TV setup."),
  ("espr-charging", "ESPR Charging", "ESPR fast chargers, cables and power banks."),
]

TV_4K = ("Specs: 4K UHD (3840 x 2160), HDR10 and HLG, 60 Hz panel, Dolby Audio, 3 HDMI (1 with eARC), "
         "2 USB, Wi-Fi 5, Bluetooth, Ethernet, built-in streaming apps, voice remote. VESA wall-mount ready. "
         "Includes remote, batteries, stand legs and power cord. Warranty: 1 year parts and labor.")
TV_QLED = ("Specs: QLED quantum-dot color, 4K UHD (3840 x 2160), Dolby Vision, HDR10+ and HLG, 60 Hz panel with "
           "motion smoothing, Dolby Atmos, 4 HDMI (1 with eARC), game mode with auto low latency, Wi-Fi 5, "
           "Bluetooth, built-in streaming apps, voice remote. VESA wall-mount ready. Warranty: 1 year parts and labor.")
TV_HD = ("Specs: LED panel, 60 Hz, 2 HDMI, 1 USB, Wi-Fi, built-in streaming apps, remote included. "
         "VESA wall-mount ready. Warranty: 1 year parts and labor.")

# (category, name, price_cents | [(variant name, attrs, price_cents)], options or None, description)
P = [
 ("espr-tvs", "ESPR 4K UHD Smart TV",
  [('43"', {"Screen size": '43"'}, 21999), ('50"', {"Screen size": '50"'}, 26999),
   ('55"', {"Screen size": '55"'}, 29999), ('65"', {"Screen size": '65"'}, 42999),
   ('75"', {"Screen size": '75"'}, 59999)], None,
  "Sharp 4K picture with HDR and all your favorite streaming apps built in. " + TV_4K),
 ("espr-tvs", "ESPR QLED 4K Smart TV",
  [('55"', {"Screen size": '55"'}, 37999), ('65"', {"Screen size": '65"'}, 49999),
   ('75"', {"Screen size": '75"'}, 69999)], None,
  "Richer, brighter color from quantum-dot technology, with Dolby Vision and Dolby Atmos. " + TV_QLED),
 ("espr-tvs", "ESPR HD and Full HD Smart TV",
  [('32" HD 720p', {"Screen size": '32"', "Resolution": "HD 720p"}, 11999),
   ('40" Full HD 1080p', {"Screen size": '40"', "Resolution": "Full HD 1080p"}, 15999)], None,
  "A compact smart TV for bedrooms, kitchens and dorm rooms. " + TV_HD),

 ("espr-audio", "ESPR 2.1 Soundbar with Wireless Subwoofer", 12999, None,
  "Bigger, clearer TV sound with deep bass. Specs: 2.1 channel, 200 W peak, wireless subwoofer, HDMI eARC, "
  "optical and Bluetooth 5.3, dialogue and night modes, remote and wall-mount kit included. Warranty: 1 year."),
 ("espr-audio", "ESPR Compact 2.0 Soundbar", 5999, None,
  "Slim soundbar that fits under most TVs. Specs: 2.0 channel, 80 W peak, HDMI ARC, optical, AUX and "
  "Bluetooth 5.3, remote included. Warranty: 1 year."),
 ("espr-audio", "ESPR Wireless Noise-Cancelling Headphones", 6999, {"Color": ["Black", "White"]},
  "Over-ear headphones with active noise cancelling. Specs: up to 40 hours playback, USB-C fast charging, "
  "Bluetooth 5.3, built-in microphone, foldable with carry case. Warranty: 1 year."),
 ("espr-audio", "ESPR True Wireless Earbuds with ANC", 4999, {"Color": ["Black", "White"]},
  "Compact earbuds with active noise cancelling and a transparency mode. Specs: up to 8 hours playback "
  "(30 with case), IPX4 splash resistance, USB-C charging case, touch controls. Warranty: 1 year."),
 ("espr-audio", "ESPR Portable Waterproof Bluetooth Speaker", 4499, {"Color": ["Black", "Blue", "Red"]},
  "Rugged speaker for the backyard, beach or pool. Specs: 20 W output, IPX7 waterproof, up to 15 hours "
  "playback, USB-C charging, pairs with a second speaker for stereo. Warranty: 1 year."),

 ("espr-tv-accessories", "ESPR Full-Motion TV Wall Mount", 3999, None,
  "Swivel, tilt and extend your TV for the best view. Fits most 37 to 75 inch TVs up to 99 lb, VESA up to "
  "600 x 400. Mounting hardware and template included. Warranty: 1 year."),
 ("espr-tv-accessories", "ESPR Tilting TV Wall Mount", 2499, None,
  "Low-profile mount that tilts to cut glare. Fits most 32 to 86 inch TVs up to 132 lb, VESA up to 600 x 400. "
  "Hardware included. Warranty: 1 year."),
 ("espr-tv-accessories", "ESPR Ultra High Speed HDMI 2.1 Cable (2-Pack)",
  [("6 ft", {"Length": "6 ft"}, 1499), ("10 ft", {"Length": "10 ft"}, 1999)], None,
  "Two HDMI 2.1 cables for 4K at 120 Hz, 8K, HDR and eARC. Braided jacket. Warranty: 1 year."),
 ("espr-tv-accessories", "ESPR Surge Protector Power Strip (8 Outlets, 2 USB)", 2499, None,
  "Protects your TV and electronics from power surges. Specs: 8 outlets, 1 USB-C and 1 USB-A, 2,700 joules, "
  "6 ft cord, flat plug. Warranty: 1 year."),

 ("espr-charging", "ESPR 65W USB-C GaN Fast Charger", 3299, None,
  "Compact wall charger for laptops, tablets and phones. Specs: 65 W total, 2 USB-C and 1 USB-A, foldable "
  "prongs. Warranty: 1 year."),
 ("espr-charging", "ESPR Braided USB-C to USB-C Cable (2-Pack)",
  [("3 ft", {"Length": "3 ft"}, 1299), ("6 ft", {"Length": "6 ft"}, 1499)], None,
  "Durable braided cables rated for 60 W fast charging and data. Warranty: 1 year."),
 ("espr-charging", "ESPR 10,000 mAh Portable Power Bank", 2199, {"Color": ["Black", "White"]},
  "Slim power bank that charges a phone about twice. Specs: 10,000 mAh, 20 W USB-C in/out, USB-A out, "
  "battery level display. Warranty: 1 year."),
]
